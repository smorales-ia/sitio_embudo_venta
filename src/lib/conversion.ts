/**
 * POST /api/conversion (Spec §6.7 · RF-55): el SaaS «Escritura en un clic» avisa que alguien creó su cuenta, contrató
 * un plan o canceló, y el embudo lo registra en Supabase sin que nadie intervenga.
 *
 * Orden fijo: secreto (503) → firma sobre el cuerpo crudo, con 5 minutos de tolerancia (401) → Supabase (503) →
 * JSON (400) → zod (un cuerpo desconocido se acusa con 200 sin escribir) → lo demás. La conversión repetida
 * (`saas + evento + idExterno` ya en `conversiones`) responde 200 sin ningún efecto; la fila de `conversiones` se
 * inserta al final, así que un fallo a mitad de camino responde 502, el SaaS reintenta y nada se duplica (la etapa solo
 * avanza, RN-18; las salidas son idempotentes por su clave; la secuencia solo saca a un lead `activo`).
 *
 * El lead se busca por su token `l` (uso `saas`, firmado con `N8N_HMAC_SECRET`, Spec RF-54) y, si no, por email con
 * `lead_por_email` (el email va en el cuerpo, nunca en una URL). Si no existe se crea con la oferta del SaaS y la
 * privacidad que el SaaS informa; sin ella no se guarda nada (RN-05, 422). La fila del historial (`lead_eventos`) y la
 * copia del contacto al CRM las dejan los triggers de `leads`: aquí solo se escribe la etapa, el plan, el negocio del
 * CRM por la cola (RF-51) y la salida de la secuencia (RN-19).
 *
 * El embudo solo recibe (RN-21): no llama al SaaS ni a un medio de pago, no guarda lo que el SaaS mande de más y no le
 * devuelve ningún dato del lead. Sin dependencias de Next.js, para probarla con fetch, reloj y logger simulados.
 */
import { z } from "zod";
import { aplicarSalidaSe } from "@/lib/correos/secuencia-escritura";
import { leerToken } from "@/lib/email/token";
import { etapaAAplicar, filtroEtapaAplicable } from "@/lib/etapas";
import { verificarFirma, type RespuestaRuta } from "@/lib/firma";
import { emailSchema, OFERTAS, type Oferta } from "@/lib/lead";
import type { EtapaVenta } from "@/lib/proveedores/crm";
import {
  encolarMoverNegocio,
  encolarSalida,
  pedirSupabase,
  type OpcionesSalidas,
  type ResultadoEncolar,
} from "@/lib/salidas";
import type { SupabaseConfig } from "@/lib/supabase";

export const RUTA_CONVERSION = "/api/conversion";

/** Tolerancia de la marca de tiempo de la firma del SaaS, en segundos (5 minutos, Spec RF-55); solo para esta ruta. */
export const TOLERANCIA_CONVERSION_S = 300;

/** Los eventos que informa el SaaS y la etapa de venta que deja cada uno (Spec RF-55). */
export const ETAPA_POR_EVENTO = {
  cuenta_creada: "prueba",
  plan_contratado: "cliente",
  cuenta_cancelada: "perdido",
} as const satisfies Record<string, EtapaVenta>;

type EventoConversion = keyof typeof ETAPA_POR_EVENTO;
const EVENTOS = Object.keys(ETAPA_POR_EVENTO) as [EventoConversion, ...EventoConversion[]];

/** Solo las ofertas que son un SaaS: hoy `escritura` (el Diagnóstico no lo es). Otro valor es un cuerpo desconocido. */
type OfertaSaas = Exclude<Oferta, "diagnostico">;
const OFERTAS_SAAS = OFERTAS.filter((o): o is OfertaSaas => o !== "diagnostico") as [OfertaSaas, ...OfertaSaas[]];

const fechaIso = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)))
  .transform((v) => new Date(v).toISOString());

/** El contrato del SaaS. Los campos que no están aquí se descartan sin leerlos (RN-21: nada de más se guarda). */
export const cuerpoConversionSchema = z.object({
  saas: z.enum(OFERTAS_SAAS),
  evento: z.enum(EVENTOS),
  idExterno: z.string().trim().min(1).max(200),
  email: emailSchema,
  plan: z.string().trim().min(1).max(100).nullish(),
  token: z.string().trim().min(1).max(200).nullish(),
  privacidadAceptadaEn: fechaIso.nullish(),
});

type CuerpoConversion = z.infer<typeof cuerpoConversionSchema>;

/** Un uuid de un lead de Supabase: el token `saas` solo sirve si nombra uno. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const filaLeadSchema = z.array(
  z.object({
    id: z.string().min(1),
    etapa_venta: z.string().nullish(),
    crm_negocio_id: z.union([z.string(), z.number()]).nullish(),
  }),
);
const idsSchema = z.array(z.object({ id: z.string().min(1) }));

type Logger = Pick<Console, "log" | "error">;

export interface ConversionDeps extends OpcionesSalidas {
  /** Cuerpo crudo tal como llegó (la firma se calcula sobre él). */
  cuerpo: string;
  /** Encabezado `X-Iapro-Firma`. */
  firma: string | null | undefined;
  /** `CONVERSION_HMAC_SECRET`. */
  secreto: string | undefined;
  /** `N8N_HMAC_SECRET`, para leer el token `l` (uso `saas`); sin él la búsqueda va por email. */
  secretoToken: string | undefined;
  /** `leerConfigSupabase(process.env)`; `null` o ausente = sin configurar (503). */
  supabase?: SupabaseConfig | null;
  ahora?: Date;
  logger?: Logger;
}

/** El lead tal como lo necesita la conversión: su etapa y el negocio que ya tiene en el CRM. */
interface LeadConversion {
  id: string;
  etapa: EtapaVenta | null;
  crmNegocioId: string | null;
}

const fallo = (status: number): RespuestaRuta => ({ status, body: { ok: false } });
const OK: RespuestaRuta = { status: 200, body: { ok: true } };

/** Registra lo que pasó: solo nombres, ids internos y estados; nunca el email, el token, un secreto ni un valor del cuerpo. */
const anotar = (logger: Logger, evento: string, extra: Record<string, unknown> = {}, error = false) => {
  const linea = JSON.stringify({ evento, ruta: RUTA_CONVERSION, ...extra });
  if (error) logger.error(linea);
  else logger.log(linea);
};

/** Fallo de Supabase: 502 sin detalles, con el paso y el estado en el log. */
const supabaseFallido = (logger: Logger, paso: string, r: { status?: number; attempts?: number; intentos?: number }) => {
  anotar(
    logger,
    "conversion_supabase_fallido",
    { paso, status: r.status ?? null, intentos: r.attempts ?? r.intentos ?? 0 },
    true,
  );
  return fallo(502);
};

type Lectura = { ok: true; lead: LeadConversion | null } | { ok: false; status?: number; attempts: number };

/** Lee la etapa y el negocio del CRM de un lead por su id (`lead_por_email` no devuelve `crm_negocio_id`). */
async function leerLead(id: string, config: SupabaseConfig, op: OpcionesSalidas): Promise<Lectura> {
  const r = await pedirSupabase(
    `${config.url}/rest/v1/leads?id=eq.${encodeURIComponent(id)}&select=id,etapa_venta,crm_negocio_id&limit=1`,
    "GET",
    config,
    op,
  );
  if (!r.ok) return r;
  const filas = filaLeadSchema.safeParse(r.datos);
  if (!filas.success) return { ok: false, status: r.status, attempts: r.attempts };
  const fila = filas.data[0];
  if (!fila) return { ok: true, lead: null };
  return {
    ok: true,
    lead: {
      id: fila.id,
      etapa: (fila.etapa_venta ?? null) as EtapaVenta | null,
      crmNegocioId: fila.crm_negocio_id === null || fila.crm_negocio_id === undefined ? null : String(fila.crm_negocio_id),
    },
  };
}

/**
 * Encola el negocio del CRM del lead en `etapa` (RF-51): moverlo si ya existe; crearlo en su etapa si no, salvo una
 * cancelación (no se estrena un negocio ya perdido). Las dos salidas son idempotentes por su clave.
 */
async function encolarNegocio(
  lead: LeadConversion,
  etapa: EtapaVenta,
  evento: EventoConversion,
  config: SupabaseConfig,
  op: OpcionesSalidas,
): Promise<ResultadoEncolar> {
  if (lead.crmNegocioId) return encolarMoverNegocio({ leadId: lead.id, etapa }, config, op);
  if (evento === "cuenta_cancelada") return { ok: true, status: 200, attempts: 0 };
  return encolarSalida(
    { destino: "crm", tipo: "negocio", clave: `negocio:${lead.id}`, carga: { etapa }, leadId: lead.id },
    config,
    op,
  );
}

/**
 * Atiende un aviso del SaaS. 503 sin configuración, 401 sin firma válida, 400 si no es JSON, 422 si hay que crear el
 * lead y el SaaS no informó la privacidad aceptada, 502 si Supabase no respondió y 200 `{ ok: true }` en lo demás
 * (también ante un cuerpo desconocido o una conversión repetida). Nunca lanza y nunca devuelve datos del lead.
 */
export async function manejarConversion(deps: ConversionDeps): Promise<RespuestaRuta> {
  const logger = deps.logger ?? console;
  const ahora = deps.ahora ?? new Date();

  // 1. Configuración, firma sobre el cuerpo crudo y base de datos, en ese orden (antes de leer nada del cuerpo).
  if (!deps.secreto) {
    anotar(logger, "conversion_sin_config", { falta: "CONVERSION_HMAC_SECRET" }, true);
    return fallo(503);
  }
  const firmaValida = verificarFirma({
    cuerpo: deps.cuerpo,
    firma: deps.firma,
    secreto: deps.secreto,
    ahora,
    toleranciaS: TOLERANCIA_CONVERSION_S,
  });
  if (!firmaValida) return fallo(401);
  if (!deps.supabase) {
    anotar(logger, "conversion_sin_config", { falta: "supabase" }, true);
    return fallo(503);
  }
  const config = deps.supabase;
  const op: OpcionesSalidas = { fetchImpl: deps.fetchImpl, sleep: deps.sleep };

  // 2. El cuerpo: texto que no es JSON → 400; JSON que no es el contrato → 200 sin escribir (como RF-36).
  let datos: unknown;
  try {
    datos = JSON.parse(deps.cuerpo);
  } catch {
    return fallo(400);
  }
  const entrada = cuerpoConversionSchema.safeParse(datos);
  if (!entrada.success) {
    // Solo los nombres de los campos que no calzaron, nunca sus valores.
    const campos = [...new Set(entrada.error.issues.map((i) => String(i.path[0] ?? "cuerpo")))];
    anotar(logger, "conversion_ignorada", { campos });
    return OK;
  }
  const c: CuerpoConversion = entrada.data;
  const etapaEvento: EtapaVenta = ETAPA_POR_EVENTO[c.evento];
  const plan = c.evento === "plan_contratado" && c.plan ? c.plan : null;

  // 3. Repetición: si la conversión ya quedó registrada, nada más se escribe.
  const previa = await pedirSupabase(
    `${config.url}/rest/v1/conversiones?saas=eq.${encodeURIComponent(c.saas)}&evento=eq.${c.evento}` +
      `&id_externo=eq.${encodeURIComponent(c.idExterno)}&select=id&limit=1`,
    "GET",
    config,
    op,
  );
  if (!previa.ok) return supabaseFallido(logger, "conversion_previa", previa);
  if (Array.isArray(previa.datos) && previa.datos.length > 0) {
    anotar(logger, "conversion_repetida", { evento_saas: c.evento });
    return OK;
  }

  // 4. El lead: por el token `saas` y, si no sirve, por email (en el cuerpo de la función, nunca en la URL).
  let lead: LeadConversion | null = null;
  const idToken = c.token && deps.secretoToken ? leerToken(c.token, "saas", deps.secretoToken) : null;
  if (idToken && UUID.test(idToken)) {
    const porToken = await leerLead(idToken, config, op);
    if (!porToken.ok) return supabaseFallido(logger, "lead", porToken);
    lead = porToken.lead;
  }
  if (!lead) {
    const busqueda = await pedirSupabase(
      `${config.url}/rest/v1/rpc/lead_por_email`,
      "POST",
      config,
      op,
      { p_email: c.email },
      undefined,
      true,
    );
    if (!busqueda.ok) return supabaseFallido(logger, "lead", busqueda);
    const filas = idsSchema.safeParse(busqueda.datos);
    if (!filas.success) return supabaseFallido(logger, "lead", busqueda);
    const encontrado = filas.data[0];
    if (encontrado) {
      const porId = await leerLead(encontrado.id, config, op);
      if (!porId.ok) return supabaseFallido(logger, "lead", porId);
      // Estaba en la búsqueda y no en la lectura: algo cambió entre las dos; el SaaS reintenta.
      if (!porId.lead) return supabaseFallido(logger, "lead", { status: 404 });
      lead = porId.lead;
    }
  }

  // 5. Lead nuevo: solo con la privacidad aceptada (RN-05); nace con la oferta del SaaS y sin marketing.
  let etapaEscrita: EtapaVenta | null;
  let nuevo = false;
  if (!lead) {
    if (!c.privacidadAceptadaEn) {
      anotar(logger, "conversion_sin_privacidad", { evento_saas: c.evento });
      return fallo(422);
    }
    const alta = await pedirSupabase(
      `${config.url}/rest/v1/leads?select=id`,
      "POST",
      config,
      op,
      {
        email: c.email,
        oferta: c.saas,
        consentimiento_marketing: false,
        privacidad_aceptada_en: c.privacidadAceptadaEn,
        etapa_venta: etapaEvento,
        ...(plan ? { saas_plan: plan } : {}),
      },
      "return=representation",
      true,
    );
    if (!alta.ok) return supabaseFallido(logger, "alta", alta);
    const ids = idsSchema.safeParse(alta.datos);
    if (!ids.success || !ids.data[0]) return supabaseFallido(logger, "alta", alta);
    lead = { id: ids.data[0].id, etapa: null, crmNegocioId: null };
    etapaEscrita = etapaEvento;
    nuevo = true;
    // El negocio del lead recién creado (nunca tiene uno) va después del alta, que es la que le da su id.
    const negocio = await encolarNegocio(lead, etapaEvento, c.evento, config, op);
    if (!negocio.ok) return supabaseFallido(logger, "negocio", negocio);
  } else {
    // 6. Lead existente: la etapa solo avanza (RN-18); el filtro repite la regla en la base.
    etapaEscrita = etapaAAplicar(lead.etapa, etapaEvento, "conversion");
    // El negocio del CRM se encola ANTES de escribir la etapa (S5, RN-16): si la cola falla, la etapa no cambió y el
    // reintento del SaaS lo vuelve a encolar; si falla lo que sigue, la clave de la salida evita el duplicado.
    // Sin etapa aprobada no se encola, salvo el reintento de un lead que un intento anterior de esta misma conversión
    // ya dejó en la etapa del evento y sin negocio (502 tras el alta): la clave `negocio:<id>` lo hace idempotente.
    const reintentoSinNegocio = etapaEscrita === null && !lead.crmNegocioId && lead.etapa === etapaEvento;
    const etapaNegocio = etapaEscrita ?? (reintentoSinNegocio ? etapaEvento : null);
    if (etapaNegocio !== null) {
      const negocio = await encolarNegocio(lead, etapaNegocio, c.evento, config, op);
      if (!negocio.ok) return supabaseFallido(logger, "negocio", negocio);
    }
    if (etapaEscrita !== null) {
      const avance = await pedirSupabase(
        `${config.url}/rest/v1/leads?id=eq.${encodeURIComponent(lead.id)}&${filtroEtapaAplicable(lead.etapa, etapaEscrita)}`,
        "PATCH",
        config,
        op,
        { etapa_venta: etapaEscrita },
        "return=minimal",
      );
      if (!avance.ok) return supabaseFallido(logger, "etapa", avance);
    }
    // El plan se guarda cada vez que llega, aunque la etapa no cambie (un cliente que cambia de plan).
    if (plan) {
      const marca = await pedirSupabase(
        `${config.url}/rest/v1/leads?id=eq.${encodeURIComponent(lead.id)}`,
        "PATCH",
        config,
        op,
        { saas_plan: plan },
        "return=minimal",
      );
      if (!marca.ok) return supabaseFallido(logger, "plan", marca);
    }
  }

  // 7. La secuencia de correos (RN-19): quien crea la cuenta o contrata sale de SE si seguía `activo`. Un lead recién
  //    creado no está en ninguna secuencia; una cancelación no saca a nadie.
  if (!nuevo && c.evento !== "cuenta_cancelada") {
    const salida = await aplicarSalidaSe({ supabase: config, leadId: lead.id, tipo: "convertido", ...op });
    if (!salida.ok) return supabaseFallido(logger, "secuencia", salida);
  }

  // 8. La conversión queda registrada al final: desde aquí, repetirla no hace nada.
  const registro = await pedirSupabase(
    `${config.url}/rest/v1/conversiones?on_conflict=saas,evento,id_externo`,
    "POST",
    config,
    op,
    { saas: c.saas, evento: c.evento, id_externo: c.idExterno, email: c.email, ...(c.plan ? { plan: c.plan } : {}) },
    "resolution=ignore-duplicates,return=minimal",
  );
  if (!registro.ok) return supabaseFallido(logger, "conversion", registro);

  anotar(logger, "conversion_registrada", { evento_saas: c.evento, lead_id: lead.id, nuevo, etapa: etapaEscrita });
  return OK;
}

/**
 * POST /api/crm/etapas (Spec §6.5 · RF-52): las etapas que el responsable mueve a mano en el pipeline del CRM vuelven
 * al cerebro. n8n (`embudo-crm-etapas`) solo dispara la pasada firmada cada hora; **la app** arma la lista con
 * `ProveedorCrm.negociosModificadosDesde` (RN-15: n8n no habla con el CRM), traduce la etiqueta de la etapa a
 * `leads.etapa_venta` y la aplica solo si es un avance (RN-18, `src/lib/etapas.ts`).
 *
 * La pasada también acepta la lista en el cuerpo (`[{ idExterno, etapa, email }]`, el contrato de la Spec), con la
 * etiqueta del pipeline o el valor interno de la etapa.
 *
 * Nunca escribe nada en el CRM: lo que vino de allá no se le devuelve. La fila del historial la deja el trigger de la
 * migración y la copia al CRM la encola el trigger de `leads`: aquí solo se escribe la etapa.
 * Sin dependencias de Next.js, para probarla con fetch, reloj, logger y adaptador del CRM simulados.
 */
import { z } from "zod";
import { etapaAAplicar, filtroEtapaAplicable } from "@/lib/etapas";
import { verificarFirma, type RespuestaRuta } from "@/lib/firma";
import { emailSchema } from "@/lib/lead";
import { ETAPAS_VENTA, ETIQUETA_ETAPA, type EtapaVenta, type ProveedorCrm } from "@/lib/proveedores/crm";
import { pedirSupabase, type OpcionesSalidas } from "@/lib/salidas";
import type { SupabaseConfig } from "@/lib/supabase";

export const RUTA_ETAPAS_CRM = "/api/crm/etapas";

/**
 * Ventana por defecto de la pasada: la hora que tarda en volver el workflow más 5 minutos de solape, para no perder
 * un negocio que se movió entre dos pasadas (la marca de la última pasada no se guarda en ninguna parte).
 */
export const VENTANA_PASADA_MS = 65 * 60 * 1000;

/** Tope de negocios que se atienden en una pasada; el resto vuelve en la siguiente (nadie se pierde, RN-16). */
export const MAX_NEGOCIOS_POR_PASADA = 200;

type Logger = Pick<Console, "log" | "error">;

/** Etiqueta del pipeline → etapa de venta (Spec §6.1). `calificado` no tiene etiqueta: no es etapa del pipeline. */
const ETAPA_POR_ETIQUETA = new Map<string, EtapaVenta>(
  (Object.entries(ETIQUETA_ETAPA) as Array<[EtapaVenta, string | null]>)
    .filter((par): par is [EtapaVenta, string] => par[1] !== null)
    .map(([etapa, etiqueta]) => [etiqueta.toLowerCase(), etapa]),
);

/** La etapa de venta que nombra `valor`: su valor interno o la etiqueta del pipeline; `null` si no es ninguna. */
export function etapaDesdeElCrm(valor: string): EtapaVenta | null {
  const texto = valor.trim();
  if ((ETAPAS_VENTA as readonly string[]).includes(texto)) return texto as EtapaVenta;
  return ETAPA_POR_ETIQUETA.get(texto.toLowerCase()) ?? null;
}

// ---------------------------------------------------------------------------------------------
// Cuerpo de la pasada: `{ desde? }` (la app pregunta al CRM) o la lista ya armada
// ---------------------------------------------------------------------------------------------

const fechaIso = z.string().refine((v) => !Number.isNaN(Date.parse(v)));

const negocioEntradaSchema = z.object({
  idExterno: z.string().trim().min(1).max(64),
  etapa: z.string().trim().min(1).max(120),
  email: emailSchema,
});

const cuerpoSchema = z.union([z.object({ desde: fechaIso.optional() }), z.array(negocioEntradaSchema)]);

/** Negocio del CRM tal como lo atiende la pasada (el del adaptador o el del cuerpo). */
interface NegocioEntrada {
  idExterno: string;
  etapa: string;
  email: string;
}

const filaLeadSchema = z.array(z.object({ id: z.string().min(1), etapa_venta: z.string().nullish() }));

export interface EtapasCrmDeps extends OpcionesSalidas {
  /** Cuerpo crudo tal como llegó (la firma se calcula sobre él). */
  cuerpo: string;
  /** Encabezado `X-Iapro-Firma`. */
  firma: string | null | undefined;
  /** `N8N_HMAC_SECRET`. */
  secreto: string | undefined;
  /** `leerConfigSupabase(process.env)`; `null` o ausente = sin configurar (503). */
  supabase?: SupabaseConfig | null;
  /**
   * Adaptador del CRM (`crearProveedorCrm`), o `null` si el CRM está en `ninguno` o le falta su token. La clave es
   * obligatoria (quien llama decide qué CRM usa) y sin adaptador la pasada no falla: no hay nada que traer.
   */
  crm: ProveedorCrm | null | undefined;
  ahora?: Date;
  logger?: Logger;
}

const fallo = (status: number): RespuestaRuta => ({ status, body: { ok: false } });

/** Largo máximo del motivo de un fallo del CRM en el log. */
const MAX_MOTIVO = 300;

/** El texto del `Error` que lanzó el adaptador del CRM, recortado; `"sin detalle"` si lo lanzado no es un `Error`. */
const motivoDelFallo = (e: unknown): string => (e instanceof Error ? e.message.slice(0, MAX_MOTIVO) : "sin detalle");

/** Registra lo que pasó en la pasada: solo nombres, ids del CRM y estados; nunca un dato de la persona. */
const anotar = (logger: Logger, evento: string, extra: Record<string, unknown> = {}, error = false) => {
  const linea = JSON.stringify({ evento, ruta: RUTA_ETAPAS_CRM, ...extra });
  if (error) logger.error(linea);
  else logger.log(linea);
};

/**
 * Pasada horaria de n8n: lee del CRM los negocios del pipeline modificados desde la última pasada (o atiende la lista
 * que trae el cuerpo) y aplica en `leads` la etapa que llegó, solo cuando es un avance (RN-18).
 * 503 sin configuración, 401 sin firma válida, 400 con un cuerpo que no sirve, 502 si el CRM o Supabase no
 * respondieron, 200 con el resumen `{ ok, negocios, aplicados }`. Nunca lanza y nunca devuelve detalles internos.
 */
export async function manejarEtapasCrm(deps: EtapasCrmDeps): Promise<RespuestaRuta> {
  const logger = deps.logger ?? console;
  const ahora = deps.ahora ?? new Date();

  // 1. Configuración, firma sobre el cuerpo crudo y base de datos, en ese orden (antes de parsear nada).
  if (!deps.secreto) {
    anotar(logger, "crm_etapas_sin_config", { falta: "N8N_HMAC_SECRET" }, true);
    return fallo(503);
  }
  if (!verificarFirma({ cuerpo: deps.cuerpo, firma: deps.firma, secreto: deps.secreto, ahora })) return fallo(401);
  if (!deps.supabase) {
    anotar(logger, "crm_etapas_sin_config", { falta: "supabase" }, true);
    return fallo(503);
  }
  const config = deps.supabase;
  const op: OpcionesSalidas = { fetchImpl: deps.fetchImpl, sleep: deps.sleep };

  // 2. El cuerpo: vacío cuenta como `{}` (la pasada de siempre, sin parámetros).
  let datos: unknown;
  try {
    datos = deps.cuerpo.trim() === "" ? {} : JSON.parse(deps.cuerpo);
  } catch {
    return fallo(400);
  }
  const entrada = cuerpoSchema.safeParse(datos);
  if (!entrada.success) return fallo(400);

  // 3. La lista: la que trae el cuerpo o la que la app le pide al CRM en la ventana de la pasada.
  let negocios: NegocioEntrada[];
  if (Array.isArray(entrada.data)) {
    negocios = entrada.data;
  } else if (!deps.crm) {
    // CRM en `ninguno` o sin su token (skill plataforma-datos): la pasada no falla, no hay nada que traer.
    anotar(logger, "crm_etapas_sin_crm");
    return { status: 200, body: { ok: true, negocios: 0, aplicados: 0 } };
  } else {
    const desde = entrada.data.desde
      ? new Date(entrada.data.desde)
      : new Date(ahora.getTime() - VENTANA_PASADA_MS);
    try {
      negocios = await deps.crm.negociosModificadosDesde(desde);
    } catch (e) {
      // El motivo va solo al log (Railway), nunca a la respuesta: es el texto que arma el adaptador (estado y paso),
      // sin el cuerpo de la herramienta ni el token (#117).
      anotar(logger, "crm_etapas_crm_fallido", { motivo: motivoDelFallo(e) }, true);
      return fallo(502);
    }
  }
  const atendidos = negocios.slice(0, MAX_NEGOCIOS_POR_PASADA);

  // 4. Cada negocio, uno tras otro: un problema con uno no detiene a los demás (RN-16).
  let aplicados = 0;
  let huboFallo = false;
  for (const negocio of atendidos) {
    const etapa = etapaDesdeElCrm(negocio.etapa);
    if (etapa === null) {
      // Una etapa que el responsable creó en el pipeline, o «Calificado», que no es etapa del pipeline: no se escribe.
      anotar(logger, "crm_etapas_etiqueta_desconocida", { id_externo: negocio.idExterno });
      continue;
    }

    // El email va en el cuerpo de la función, nunca en una URL (skill plataforma-datos).
    const busqueda = await pedirSupabase(
      `${config.url}/rest/v1/rpc/lead_por_email`,
      "POST",
      config,
      op,
      { p_email: negocio.email },
      undefined,
      true,
    );
    if (!busqueda.ok) {
      anotar(logger, "crm_etapas_supabase_fallido", { paso: "lead", status: busqueda.status ?? null, intentos: busqueda.attempts }, true);
      huboFallo = true;
      continue;
    }
    const filas = filaLeadSchema.safeParse(busqueda.datos);
    const lead = filas.success ? filas.data[0] : undefined;
    if (!lead) {
      // El negocio del CRM no tiene lead en la fuente principal (RN-05: sin el formulario no se crea): nada que hacer.
      anotar(logger, "crm_etapas_sin_lead", { id_externo: negocio.idExterno });
      continue;
    }

    const actual = (lead.etapa_venta ?? null) as EtapaVenta | null;
    const nueva = etapaAAplicar(actual, etapa, "crm");
    if (nueva === null) continue; // retroceso o la misma etapa: la app no deshace lo que movió el responsable.

    // El filtro repite la condición de RN-18 en la base: nunca retrocede una etapa que cambió entre leer y escribir.
    const avance = await pedirSupabase(
      `${config.url}/rest/v1/leads?id=eq.${encodeURIComponent(lead.id)}&${filtroEtapaAplicable(actual, nueva)}`,
      "PATCH",
      config,
      op,
      { etapa_venta: nueva },
      "return=minimal",
    );
    if (!avance.ok) {
      anotar(logger, "crm_etapas_supabase_fallido", { paso: "etapa", status: avance.status ?? null, intentos: avance.attempts }, true);
      huboFallo = true;
      continue;
    }
    aplicados += 1;
  }

  if (huboFallo) return fallo(502);
  return { status: 200, body: { ok: true, negocios: atendidos.length, aplicados } };
}

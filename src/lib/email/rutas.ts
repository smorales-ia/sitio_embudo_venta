/**
 * Rutas del email marketing (Spec §2.6, RF-34 a RF-39). La app decide quién recibe qué correo y
 * lo arma; n8n solo pregunta, envía con Brevo y confirma; Brevo avisa los eventos directo a la app.
 * Sin dependencias de Next.js para probarlas con fetch, reloj y logger simulados.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { armarCorreoS1, primerNombre } from "@/content/email-s1";
import { bajaSeDelLead, codigoSeDelEvento, medirEventoSe } from "@/lib/correos/secuencia-escritura";
import { verificarFirma, type RespuestaRuta } from "@/lib/firma";
import {
  buscarContactos,
  leerContactoPorEmail,
  leerContactoPorId,
  upsertContact,
  type HubSpotProperties,
  type PropiedadesContacto,
  type UpsertOptions,
} from "@/lib/hubspot";
import { emailSchema, OFERTAS, type Oferta } from "@/lib/lead";
import { pedirSupabase } from "@/lib/salidas";
import { firmarToken, leerToken } from "@/lib/email/token";
import {
  ENTRADA_DESDE_MS,
  ENTRADA_HASTA_MS,
  PROPIEDADES_EMAIL,
  codigoCorreo,
  enHorarioHabil,
  numeroCorreo,
  procesoDe,
  propiedadesEnvio,
  propiedadesEvento,
  siguienteCorreo,
  tamanoDe,
  tipoEventoBrevo,
  transicion,
} from "@/lib/email/secuencia";
import type { SupabaseConfig } from "@/lib/supabase";

export const RUTA_PENDIENTES_EMAIL = "/api/email/pendientes";
export const RUTA_ENVIADO_EMAIL = "/api/email/enviado";
export const RUTA_BREVO = "/api/email/brevo";
export const RUTA_BAJA = "/api/email/baja";

/** Tope de correos por pasada: el plan gratis de Brevo permite 300 al día. */
export const MAX_CORREOS_POR_PASADA = 50;

type Logger = Pick<Console, "log" | "error">;

export interface RutaEmailDeps extends Omit<UpsertOptions, "token"> {
  /** `HUBSPOT_TOKEN`. */
  token: string | undefined;
  ahora?: Date;
  logger?: Logger;
}

const fallo = (status: number): RespuestaRuta => ({ status, body: { ok: false } });
const ok = (): RespuestaRuta => ({ status: 200, body: { ok: true } });

const opcionesHubSpot = (deps: RutaEmailDeps, token: string): UpsertOptions => ({
  token,
  fetchImpl: deps.fetchImpl,
  sleep: deps.sleep,
  maxRetries: deps.maxRetries,
  baseDelayMs: deps.baseDelayMs,
});

/** Registra que HubSpot no respondió, sin datos personales, y responde 502 para que se reintente. */
function hubspotNoDisponible(ruta: string, logger: Logger, detalle: Record<string, unknown>): RespuestaRuta {
  logger.error(JSON.stringify({ evento: "email_hubspot_fallido", ruta, ...detalle }));
  return fallo(502);
}

/** Registra que Supabase no respondió, sin el email, el enlace ni la clave, y responde 502 (RN-20 · C14). */
function supabaseNoDisponible(
  ruta: string,
  logger: Logger,
  r: { status?: number; intentos: number },
): RespuestaRuta {
  logger.error(
    JSON.stringify({ evento: "email_supabase_fallido", ruta, status: r.status ?? null, intentos: r.intentos }),
  );
  return fallo(502);
}

function sinConfig(ruta: string, logger: Logger, falta: string): RespuestaRuta {
  logger.error(JSON.stringify({ evento: "email_sin_config", ruta, falta }));
  return fallo(503);
}

/** Qué falta cuando Supabase no está configurado: se nombran las variables, nunca sus valores. */
const FALTA_SUPABASE = "SUPABASE_URL o SUPABASE_SECRET_KEY";

/**
 * Qué secuencia resuelve un token (RN-13): el id numérico es el contacto de HubSpot (secuencia S1, §2.6) y el uuid es
 * el lead de Supabase (secuencia SE de la oferta `escritura`, cuyo estado vive solo ahí · RF-53). El camino de los ids
 * numéricos no cambia en nada.
 */
const esContactoHubspot = (id: string) => /^\d+$/.test(id);

// ---------------------------------------------------------------------------------------------
// RF-34 · POST /api/email/pendientes (n8n, firmado)
// ---------------------------------------------------------------------------------------------

export interface CorreoPendiente {
  email: string;
  nombre: string;
  correo: string;
  asunto: string;
  html: string;
  texto: string;
  cabeceras: Record<string, string>;
}

export interface PendientesEmailDeps extends RutaEmailDeps {
  cuerpo: string;
  firma: string | null | undefined;
  /** `N8N_HMAC_SECRET`: firma de n8n y clave de los tokens de los enlaces. */
  secreto: string | undefined;
  /** Dirección pública del sitio (`urlSitio()`), para los enlaces de los correos. */
  sitio: string | undefined;
  /** `SUPABASE_URL` y `SUPABASE_SECRET_KEY`: dicen qué leads son de la oferta `escritura` (RN-19). */
  supabase?: SupabaseConfig | null;
}

/**
 * Los emails de los leads de la oferta `escritura`, que no entran a la S1 del Diagnóstico (RN-19: un lead está en una
 * sola secuencia a la vez). Una sola lectura por pasada, con los emails en el cuerpo de la respuesta y nunca en la URL
 * (skill `plataforma-datos`). Si Supabase no está configurado o no responde, la S1 se comporta como hoy y queda su
 * log: nadie se queda sin avanzar (RN-16).
 */
async function emailsDeOtraOferta(deps: PendientesEmailDeps, logger: Logger): Promise<Set<string>> {
  const fuera = new Set<string>();
  if (!deps.supabase) {
    logger.log(JSON.stringify({ evento: "email_sin_supabase", ruta: RUTA_PENDIENTES_EMAIL }));
    return fuera;
  }
  const lectura = await pedirSupabase(
    `${deps.supabase.url}/rest/v1/leads?oferta=eq.escritura&select=email`,
    "GET",
    deps.supabase,
    { fetchImpl: deps.fetchImpl, sleep: deps.sleep },
  );
  if (!lectura.ok) {
    logger.error(
      JSON.stringify({
        evento: "email_supabase_fallido",
        ruta: RUTA_PENDIENTES_EMAIL,
        status: lectura.status ?? null,
        intentos: lectura.attempts,
      }),
    );
    return fuera;
  }
  const filaSchema = z.object({ email: z.string() });
  for (const cruda of Array.isArray(lectura.datos) ? lectura.datos : []) {
    const fila = filaSchema.safeParse(cruda);
    if (fila.success) fuera.add(fila.data.email.trim().toLowerCase());
  }
  return fuera;
}

const utmCorreo = (numero: number) =>
  new URLSearchParams({
    utm_source: "email",
    utm_medium: "s1",
    utm_campaign: "secuencia-s1",
    utm_content: codigoCorreo(numero),
  }).toString();

/** Arma el correo que le toca a un contacto, con sus enlaces firmados (RN-13). */
export function armarPendiente(
  c: PropiedadesContacto,
  numero: number,
  sitio: string,
  secreto: string,
): CorreoPendiente | null {
  const id = c.hs_object_id;
  if (!id || !/^\d+$/.test(id) || !c.email) return null;
  const tokenAgenda = firmarToken(id, "agendar", secreto);
  const tokenBaja = firmarToken(id, "baja", secreto);
  const enlaceBaja = `${sitio}/email/baja?t=${tokenBaja}`;
  const nombre = primerNombre(c.firstname);

  const correo = armarCorreoS1(numero, {
    nombre,
    empresa: c.company?.trim() ?? "",
    proceso: procesoDe(c),
    tamano: tamanoDe(c),
    enlaceAgenda: `${sitio}/agendar?t=${tokenAgenda}&${utmCorreo(numero)}`,
    enlaceBaja,
    enlacePrivacidad: `${sitio}/legal/privacidad`,
  });

  return {
    email: c.email,
    nombre,
    correo: codigoCorreo(numero),
    asunto: correo.asunto,
    html: correo.html,
    texto: correo.texto,
    // Baja en un clic desde el lector de correo (RFC 8058).
    cabeceras: {
      "List-Unsubscribe": `<${sitio}${RUTA_BAJA}?t=${tokenBaja}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

/**
 * Pasada de n8n cada 10 minutos: guarda las transiciones (salir al agendar, bajar el interés) y,
 * en horario hábil, devuelve los correos que tocan, ya armados.
 */
export async function manejarPendientesEmail(deps: PendientesEmailDeps): Promise<RespuestaRuta> {
  const logger = deps.logger ?? console;
  const ahora = deps.ahora ?? new Date();
  const ruta = RUTA_PENDIENTES_EMAIL;

  if (!deps.secreto) return sinConfig(ruta, logger, "N8N_HMAC_SECRET");
  if (!verificarFirma({ cuerpo: deps.cuerpo, firma: deps.firma, secreto: deps.secreto, ahora })) return fallo(401);
  if (!deps.sitio) return sinConfig(ruta, logger, "sitio");
  if (!deps.token) return hubspotNoDisponible(ruta, logger, { motivo: "Falta HUBSPOT_TOKEN" });
  const opciones = opcionesHubSpot(deps, deps.token);

  const ahoraMs = ahora.getTime();
  const nuevos = await buscarContactos(
    {
      filtros: [
        { propertyName: "iapro_calificacion", operator: "EQ", value: "califica" },
        { propertyName: "iapro_consentimiento_marketing", operator: "EQ", value: "true" },
        {
          propertyName: "createdate",
          operator: "BETWEEN",
          value: String(ahoraMs - ENTRADA_DESDE_MS),
          highValue: String(ahoraMs - ENTRADA_HASTA_MS),
        },
        { propertyName: "iapro_email_estado", operator: "NOT_HAS_PROPERTY" },
      ],
      propiedades: PROPIEDADES_EMAIL,
    },
    opciones,
  );
  if (!nuevos.ok) return hubspotNoDisponible(ruta, logger, { status: nuevos.status, intentos: nuevos.attempts });

  const enSecuencia = await buscarContactos(
    {
      filtros: [{ propertyName: "iapro_email_secuencia", operator: "EQ", value: "s1" }],
      propiedades: PROPIEDADES_EMAIL,
    },
    opciones,
  );
  if (!enSecuencia.ok) {
    return hubspotNoDisponible(ruta, logger, { status: enSecuencia.status, intentos: enSecuencia.attempts });
  }

  // Transiciones: se guardan antes de decidir los envíos. Un fallo se registra y la pasada sigue.
  const salieron = new Set<string>();
  for (const c of enSecuencia.contactos) {
    const cambios = transicion(c, ahora);
    if (!cambios) continue;
    if (cambios.iapro_email_estado) salieron.add(c.email ?? "");
    const r = await upsertContact(cambios, opciones);
    if (!r.ok) logger.error(JSON.stringify({ evento: "email_hubspot_fallido", ruta, status: r.status, intentos: r.attempts }));
  }

  if (!enHorarioHabil(ahora)) return { status: 200, body: { correos: [] } };

  const deOtraOferta = await emailsDeOtraOferta(deps, logger);
  const correos: CorreoPendiente[] = [];
  const vistos = new Set<string>();
  for (const c of [...nuevos.contactos, ...enSecuencia.contactos]) {
    if (correos.length >= MAX_CORREOS_POR_PASADA) break;
    const email = c.email ?? "";
    if (!email || vistos.has(email) || salieron.has(email)) continue;
    // RN-19: quien es lead de la oferta `escritura` recibe la secuencia SE, nunca además la S1 del Diagnóstico.
    if (deOtraOferta.has(email.trim().toLowerCase())) continue;
    vistos.add(email);
    const numero = siguienteCorreo(c, ahora);
    if (numero === null) continue;
    const pendiente = armarPendiente(c, numero, deps.sitio, deps.secreto);
    if (pendiente) correos.push(pendiente);
  }

  return { status: 200, body: { correos } };
}

// ---------------------------------------------------------------------------------------------
// RF-35 · POST /api/email/enviado (n8n, firmado)
// ---------------------------------------------------------------------------------------------

const enviadoSchema = z.object({
  email: emailSchema,
  correo: z.string().refine((v) => numeroCorreo(v) !== null),
});

export interface EnviadoEmailDeps extends RutaEmailDeps {
  cuerpo: string;
  firma: string | null | undefined;
  secreto: string | undefined;
}

/** Marca en HubSpot el correo enviado. Idempotente: repetir la confirmación no cambia nada. */
export async function manejarEnviadoEmail(deps: EnviadoEmailDeps): Promise<RespuestaRuta> {
  const logger = deps.logger ?? console;
  const ahora = deps.ahora ?? new Date();
  const ruta = RUTA_ENVIADO_EMAIL;

  if (!deps.secreto) return sinConfig(ruta, logger, "N8N_HMAC_SECRET");
  if (!verificarFirma({ cuerpo: deps.cuerpo, firma: deps.firma, secreto: deps.secreto, ahora })) return fallo(401);

  let datos: unknown;
  try {
    datos = JSON.parse(deps.cuerpo);
  } catch {
    return fallo(400);
  }
  const parsed = enviadoSchema.safeParse(datos);
  if (!parsed.success) return fallo(400);
  const numero = numeroCorreo(parsed.data.correo) as number;

  if (!deps.token) return hubspotNoDisponible(ruta, logger, { motivo: "Falta HUBSPOT_TOKEN" });
  const opciones = opcionesHubSpot(deps, deps.token);

  const lectura = await leerContactoPorEmail(parsed.data.email, PROPIEDADES_EMAIL, opciones);
  if (!lectura.ok) return hubspotNoDisponible(ruta, logger, { status: lectura.status, intentos: lectura.attempts });
  if (!lectura.encontrado) return fallo(404);

  const props = propiedadesEnvio({ ...lectura.contacto, email: parsed.data.email }, numero, ahora);
  if (!props) return ok();
  const r = await upsertContact(props, opciones);
  if (!r.ok) return hubspotNoDisponible(ruta, logger, { status: r.status, intentos: r.attempts });
  return ok();
}

// ---------------------------------------------------------------------------------------------
// RF-36 · POST /api/email/brevo (webhook de Brevo, con Bearer)
// ---------------------------------------------------------------------------------------------

const eventoBrevoSchema = z.object({
  event: z.string(),
  email: emailSchema,
  ts_event: z.number().optional(),
  date: z.string().optional(),
  link: z.string().optional(),
  // La etiqueta del correo (`s1-e<n>` o `se-e<n>`): Brevo la manda en `tags` (lista) o en `tag` (texto).
  tags: z.unknown().optional(),
  tag: z.unknown().optional(),
});

/** Compara el Bearer en tiempo constante (se comparan los hash para no filtrar el largo). */
export function bearerValido(autorizacion: string | null | undefined, esperado: string): boolean {
  const m = /^Bearer\s+(.+)$/i.exec(autorizacion?.trim() ?? "");
  if (!m) return false;
  const a = createHash("sha256").update(m[1]).digest();
  const b = createHash("sha256").update(esperado).digest();
  return timingSafeEqual(a, b);
}

function fechaEvento(e: z.infer<typeof eventoBrevoSchema>, ahora: Date): Date {
  if (e.ts_event !== undefined && Number.isFinite(e.ts_event)) return new Date(e.ts_event * 1000);
  const ms = e.date ? Date.parse(e.date) : Number.NaN;
  return Number.isNaN(ms) ? ahora : new Date(ms);
}

export interface EventoBrevoDeps extends RutaEmailDeps {
  cuerpo: string;
  /** Encabezado `Authorization`. */
  autorizacion: string | null | undefined;
  /** `BREVO_WEBHOOK_TOKEN`. */
  tokenWebhook: string | undefined;
  /** `SUPABASE_URL` y `SUPABASE_SECRET_KEY`: los eventos de la secuencia SE se miden ahí (RN-20). */
  supabase?: SupabaseConfig | null;
}

/**
 * Atiende un evento de Brevo. Un evento que no es de la secuencia, de un contacto que no existe o
 * de un tipo que no se usa se acusa con 200, para que Brevo no lo reintente.
 *
 * Dos secuencias conviven (RN-20): lo que trae etiqueta `se-e<n>` se mide en Supabase, que es el cerebro de la oferta
 * `escritura` (Spec RF-53); el resto sigue siendo de la S1 y se mide en HubSpot, que es lo único que pide
 * `HUBSPOT_TOKEN`.
 */
export async function manejarEventoBrevo(deps: EventoBrevoDeps): Promise<RespuestaRuta> {
  const logger = deps.logger ?? console;
  const ahora = deps.ahora ?? new Date();
  const ruta = RUTA_BREVO;

  if (!deps.tokenWebhook) return sinConfig(ruta, logger, "BREVO_WEBHOOK_TOKEN");
  if (!bearerValido(deps.autorizacion, deps.tokenWebhook)) return fallo(401);

  let datos: unknown;
  try {
    datos = JSON.parse(deps.cuerpo);
  } catch {
    return fallo(400);
  }
  const lista = Array.isArray(datos) ? datos : [datos];

  for (const item of lista) {
    const parsed = eventoBrevoSchema.safeParse(item);
    if (!parsed.success) continue;
    const tipo = tipoEventoBrevo(parsed.data.event);
    if (!tipo) continue;

    // RN-20: la secuencia SE se mide en Supabase y no toca HubSpot (su estado vive solo ahí, Spec RF-53).
    const codigoSe = codigoSeDelEvento(parsed.data);
    if (codigoSe) {
      if (!deps.supabase) return sinConfig(ruta, logger, "supabase");
      const medida = await medirEventoSe({
        supabase: deps.supabase,
        evento: parsed.data.event,
        codigo: codigoSe,
        email: parsed.data.email,
        fecha: fechaEvento(parsed.data, ahora),
        enlace: parsed.data.link,
        fetchImpl: deps.fetchImpl,
        sleep: deps.sleep,
        logger,
      });
      if (!medida.ok) return supabaseNoDisponible(ruta, logger, medida);
      continue;
    }

    if (!deps.token) return hubspotNoDisponible(ruta, logger, { motivo: "Falta HUBSPOT_TOKEN" });
    const opciones = opcionesHubSpot(deps, deps.token);

    const lectura = await leerContactoPorEmail(parsed.data.email, PROPIEDADES_EMAIL, opciones);
    if (!lectura.ok) return hubspotNoDisponible(ruta, logger, { status: lectura.status, intentos: lectura.attempts });
    if (!lectura.encontrado) continue;

    const props = propiedadesEvento(
      { ...lectura.contacto, email: parsed.data.email },
      tipo,
      fechaEvento(parsed.data, ahora),
      parsed.data.link,
    );
    if (!props) continue;
    const r = await upsertContact(props, opciones);
    if (!r.ok) return hubspotNoDisponible(ruta, logger, { status: r.status, intentos: r.attempts });
  }

  return ok();
}

// ---------------------------------------------------------------------------------------------
// RF-37 · POST /api/email/baja (enlace del correo y baja en un clic del lector)
// ---------------------------------------------------------------------------------------------

export interface BajaDeps extends RutaEmailDeps {
  /** Token del enlace (`t`), del query string o del formulario. */
  tokenEnlace: string | null | undefined;
  secreto: string | undefined;
  /** `SUPABASE_URL` y `SUPABASE_SECRET_KEY`: la baja de la secuencia SE se escribe ahí (RN-19). */
  supabase?: SupabaseConfig | null;
}

/**
 * Da de baja al contacto o al lead del token: deja de recibir correos y su consentimiento queda en false.
 *
 * Dos caminos, uno por secuencia (RN-19): el token con el uuid de un lead de Supabase es de la secuencia SE y se
 * escribe solo ahí, sin tocar el CRM (la copia la encola el trigger `leads_crm_cambio` de la base); el token con el id
 * numérico de un contacto es de la S1 y sigue exactamente igual, en HubSpot.
 */
export async function manejarBaja(deps: BajaDeps): Promise<RespuestaRuta> {
  const logger = deps.logger ?? console;
  const ruta = RUTA_BAJA;

  if (!deps.secreto) return sinConfig(ruta, logger, "N8N_HMAC_SECRET");
  const id = leerToken(deps.tokenEnlace, "baja", deps.secreto);
  if (!id) return fallo(400);

  if (!esContactoHubspot(id)) {
    if (!deps.supabase) return sinConfig(ruta, logger, FALTA_SUPABASE);
    const r = await bajaSeDelLead({
      supabase: deps.supabase,
      leadId: id,
      fetchImpl: deps.fetchImpl,
      sleep: deps.sleep,
    });
    if (!r.ok) return supabaseNoDisponible(ruta, logger, { status: r.status, intentos: r.intentos });
    logger.log(JSON.stringify({ evento: "email_baja", ruta }));
    return ok();
  }

  if (!deps.token) return hubspotNoDisponible(ruta, logger, { motivo: "Falta HUBSPOT_TOKEN" });
  const opciones = opcionesHubSpot(deps, deps.token);

  const lectura = await leerContactoPorId(id, ["email"], opciones);
  if (!lectura.ok) return hubspotNoDisponible(ruta, logger, { status: lectura.status, intentos: lectura.attempts });
  if (!lectura.encontrado || !lectura.contacto.email) return fallo(404);

  const props: HubSpotProperties = {
    email: lectura.contacto.email,
    iapro_email_estado: "baja",
    iapro_consentimiento_marketing: "false",
  };
  const r = await upsertContact(props, opciones);
  if (!r.ok) return hubspotNoDisponible(ruta, logger, { status: r.status, intentos: r.attempts });
  logger.log(JSON.stringify({ evento: "email_baja", ruta }));
  return ok();
}

// ---------------------------------------------------------------------------------------------
// RF-38 · /agendar: el lead del token, para precargar el calendario
// ---------------------------------------------------------------------------------------------

export type LeadAgenda =
  | { ok: true; nombre: string; email: string; oferta?: Oferta }
  | { ok: false };

/** La fila de `leads` que precarga el calendario; solo lo que la agenda necesita (RN-13: nada viaja en la URL). */
const leadAgendaSchema = z.object({
  email: emailSchema,
  nombre: z.string().nullable().optional(),
  oferta: z.string().nullable().optional(),
});

/** La oferta del lead si es una de las que existen (Spec RF-42); cualquier otro valor se ignora. */
const ofertaDe = (valor: string | null | undefined): Oferta | undefined =>
  (OFERTAS as readonly string[]).includes(valor ?? "") ? (valor as Oferta) : undefined;

/**
 * Nombre, email y oferta del lead de un token de agenda; `{ ok: false }` ante cualquier problema.
 *
 * Un token con uuid es de la secuencia SE y se resuelve en Supabase, que es el cerebro de la oferta `escritura`
 * (RF-53); el id numérico sigue siendo el contacto de HubSpot de la S1. El email viaja solo en la respuesta, nunca en
 * la URL (skill `plataforma-datos`).
 */
export async function leadDelToken(
  tokenEnlace: string | null | undefined,
  deps: RutaEmailDeps & { secreto: string | undefined; supabase?: SupabaseConfig | null },
): Promise<LeadAgenda> {
  const logger = deps.logger ?? console;
  if (!deps.secreto) return { ok: false };
  const id = leerToken(tokenEnlace, "agendar", deps.secreto);
  if (!id) return { ok: false };

  if (!esContactoHubspot(id)) {
    if (!deps.supabase) return { ok: false };
    const lectura = await pedirSupabase(
      `${deps.supabase.url}/rest/v1/leads?id=eq.${encodeURIComponent(id)}&select=nombre,email,oferta&limit=1`,
      "GET",
      deps.supabase,
      { fetchImpl: deps.fetchImpl, sleep: deps.sleep },
    );
    if (!lectura.ok) {
      logger.error(
        JSON.stringify({ evento: "email_supabase_fallido", ruta: "/agendar", status: lectura.status ?? null }),
      );
      return { ok: false };
    }
    const filas = Array.isArray(lectura.datos) ? lectura.datos : [];
    const fila = leadAgendaSchema.safeParse(filas[0]);
    if (!fila.success) return { ok: false };
    return {
      ok: true,
      nombre: fila.data.nombre?.trim() ?? "",
      email: fila.data.email,
      oferta: ofertaDe(fila.data.oferta),
    };
  }

  if (!deps.token) return { ok: false };
  const lectura = await leerContactoPorId(id, ["firstname", "email"], opcionesHubSpot(deps, deps.token));
  if (!lectura.ok) {
    logger.error(JSON.stringify({ evento: "email_hubspot_fallido", ruta: "/agendar", status: lectura.status }));
    return { ok: false };
  }
  if (!lectura.encontrado || !lectura.contacto.email) return { ok: false };
  return { ok: true, nombre: lectura.contacto.firstname?.trim() ?? "", email: lectura.contacto.email };
}

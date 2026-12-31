/**
 * Rutas del email marketing (Spec §2.6, RF-36 a RF-38). Desde RF-61 la S1 sale por la cola de salida con el mismo
 * motor que SE (`src/lib/correos/secuencia-diagnostico.ts`) y su estado vive en Supabase: Brevo avisa los eventos
 * directo a la app y se miden ahí, la baja se escribe ahí, y el CRM se entera por la cola (trigger `leads_crm_cambio`).
 * Sin dependencias de Next.js para probarlas con fetch, reloj y logger simulados.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { bajaSeDelLead, codigoCorreoDelEvento, medirEventoSe } from "@/lib/correos/secuencia-escritura";
import { tipoEventoBrevo } from "@/lib/correos/motor";
import { type RespuestaRuta } from "@/lib/firma";
import { leerContactoPorId, upsertContact, type UpsertOptions } from "@/lib/hubspot";
import { emailSchema, OFERTAS, type Oferta } from "@/lib/lead";
import { pedirSupabase } from "@/lib/salidas";
import { leerToken } from "@/lib/email/token";
import type { SupabaseConfig } from "@/lib/supabase";

export const RUTA_BREVO = "/api/email/brevo";
export const RUTA_BAJA = "/api/email/baja";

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
 * Qué resuelve un token (RN-13): el uuid es el lead de Supabase (SE y, desde RF-61, los correos nuevos de S1); el id
 * numérico es el contacto de HubSpot de un correo de S1 que salió antes de RF-61 (S2 de la spec).
 */
const esContactoHubspot = (id: string) => /^\d+$/.test(id);

// ---------------------------------------------------------------------------------------------
// RF-36 · POST /api/email/brevo (webhook de Brevo, con Bearer)
// ---------------------------------------------------------------------------------------------

const eventoBrevoSchema = z.object({
  event: z.string(),
  email: emailSchema,
  ts_event: z.number().optional(),
  date: z.string().optional(),
  link: z.string().optional(),
  // La etiqueta del correo (`s1-e<n>`, `se-e<n>` y, desde RF-97, las de S2, S3 y S4): Brevo la manda en `tags` (lista)
  // o en `tag` (texto).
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
  /** `SUPABASE_URL` y `SUPABASE_SECRET_KEY`: los eventos de las dos secuencias se miden ahí (RN-20, RF-61). */
  supabase?: SupabaseConfig | null;
}

/**
 * Atiende un evento de Brevo. Un evento sin etiqueta de una secuencia, de un lead que no existe o de un tipo que no se
 * usa se acusa con 200, para que Brevo no lo reintente.
 *
 * Desde RF-61 las secuencias se miden igual, en Supabase (`correo_eventos`, clics, interés y salida por rebote, queja o
 * baja): lo que trae etiqueta `se-e<n>` o `s1-e<n>` y, desde RF-97, `s2-e<n>`, `s3-e<n>`, `s3-c<n>`, `s3-invita`,
 * `s4-e<n>` o `boletin-<aaaa-mm>`. Ningún evento lee ni escribe en HubSpot.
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
    if (!tipoEventoBrevo(parsed.data.event)) continue;

    // Sin etiqueta de una secuencia no es un correo de marketing: se acusa sin escribir (RF-36).
    const codigo = codigoCorreoDelEvento(parsed.data);
    if (!codigo) continue;
    if (!deps.supabase) return sinConfig(ruta, logger, "supabase");
    const medida = await medirEventoSe({
      supabase: deps.supabase,
      evento: parsed.data.event,
      codigo,
      email: parsed.data.email,
      fecha: fechaEvento(parsed.data, ahora),
      enlace: parsed.data.link,
      fetchImpl: deps.fetchImpl,
      sleep: deps.sleep,
      logger,
    });
    if (!medida.ok) return supabaseNoDisponible(ruta, logger, medida);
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
  /** `SUPABASE_URL` y `SUPABASE_SECRET_KEY`: la baja de las dos secuencias se escribe ahí (RN-19, RF-61). */
  supabase?: SupabaseConfig | null;
}

/** De lo que devuelve `lead_correo_por_email`, la baja solo necesita el uuid del lead. */
const leadPorEmailSchema = z.object({ id: z.string().min(1) });

/**
 * Da de baja al lead del token: deja de recibir correos y su consentimiento queda en false.
 *
 * El token con el uuid de un lead se escribe solo en Supabase, sin tocar el CRM (la copia la encola el trigger
 * `leads_crm_cambio` de la base). El token con el id numérico es de un correo de S1 que salió antes de RF-61: de
 * HubSpot se lee solo el email del contacto y la baja se escribe en su lead de Supabase; si ese email no tiene lead,
 * el consentimiento se retira en el CRM, que es lo único que queda de esa persona (C23).
 */
export async function manejarBaja(deps: BajaDeps): Promise<RespuestaRuta> {
  const logger = deps.logger ?? console;
  const ruta = RUTA_BAJA;

  if (!deps.secreto) return sinConfig(ruta, logger, "N8N_HMAC_SECRET");
  const id = leerToken(deps.tokenEnlace, "baja", deps.secreto);
  if (!id) return fallo(400);

  let leadId = id;
  if (esContactoHubspot(id)) {
    if (!deps.token) return hubspotNoDisponible(ruta, logger, { motivo: "Falta HUBSPOT_TOKEN" });
    const opciones = opcionesHubSpot(deps, deps.token);
    const lectura = await leerContactoPorId(id, ["email"], opciones);
    if (!lectura.ok) return hubspotNoDisponible(ruta, logger, { status: lectura.status, intentos: lectura.attempts });
    const email = lectura.encontrado ? lectura.contacto.email : undefined;
    if (!email) return fallo(404);

    if (!deps.supabase) return sinConfig(ruta, logger, FALTA_SUPABASE);
    // El email viaja en el cuerpo de la función RPC, nunca en una URL (skill plataforma-datos).
    const busqueda = await pedirSupabase(
      `${deps.supabase.url}/rest/v1/rpc/lead_correo_por_email`,
      "POST",
      deps.supabase,
      { fetchImpl: deps.fetchImpl, sleep: deps.sleep },
      { p_email: email },
      undefined,
      true,
    );
    if (!busqueda.ok) return supabaseNoDisponible(ruta, logger, { status: busqueda.status, intentos: busqueda.attempts });
    const filas = Array.isArray(busqueda.datos) ? busqueda.datos : [];
    const lead = leadPorEmailSchema.safeParse(filas[0]);

    if (!lead.success) {
      const r = await upsertContact({ email, iapro_consentimiento_marketing: "false" }, opciones);
      if (!r.ok) return hubspotNoDisponible(ruta, logger, { status: r.status, intentos: r.attempts });
      logger.log(JSON.stringify({ evento: "email_baja", ruta, sin_lead: true }));
      return ok();
    }
    leadId = lead.data.id;
  }

  if (!deps.supabase) return sinConfig(ruta, logger, FALTA_SUPABASE);
  const r = await bajaSeDelLead({
    supabase: deps.supabase,
    leadId,
    fetchImpl: deps.fetchImpl,
    sleep: deps.sleep,
  });
  if (!r.ok) return supabaseNoDisponible(ruta, logger, { status: r.status, intentos: r.intentos });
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
 * Un token con uuid se resuelve en Supabase, que es el cerebro del embudo (RF-53, RF-61); el id numérico sigue siendo
 * el contacto de HubSpot de un correo de S1 anterior a RF-61. El email viaja solo en la respuesta, nunca en la URL
 * (skill `plataforma-datos`).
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

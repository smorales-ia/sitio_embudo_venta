/**
 * Asistencia en un clic (Spec RF-63 · §2.7; diseño `docs/campana-marketing/01-diseno-construccion.md` §5):
 * - la pasada del aviso: 30 minutos después del fin de cada cita `agendada` del Diagnóstico, la app arma un correo al
 *   dueño (`EMAIL_AVISOS_DUENO`) con los datos del lead y dos botones, y lo deja en la cola de salida (`salidas`,
 *   destino `correo`, tipo `aviso_asistencia`, Spec RF-44); n8n solo lo transporta (RN-15). Después marca
 *   `leads.asistio_aviso_en` para que el aviso salga una sola vez por cita;
 * - la marca: `POST /api/cita/asistencia` con el token de uso «asistencia» (RN-13) escribe `leads.asistio` y
 *   `asistio_en` solo si todavía no estaban; nunca da de baja ni toca el CRM;
 * - la pantalla de `/cita/asistencia`: cuál de los cinco casos del diseño §6.8 se muestra. Nunca lee ni escribe la base.
 * Si algo falla, nada se detiene (RN-16): el aviso se reintenta en la pasada siguiente con la misma clave.
 * Sin dependencias de Next.js: fetch, reloj y logger se inyectan para probarla sin red.
 */
import { z } from "zod";
import { armarAvisoAsistencia, pantallaAsistencia } from "@/content/email-campana";
import { escapar, primerNombre } from "@/content/email-s1";
import { firmarToken, leerToken } from "@/lib/email/token";
import type { RespuestaRuta } from "@/lib/firma";
import { PROCESOS, TAMANOS, type Proceso, type Tamano } from "@/lib/lead";
import { diaChile, horaChile } from "@/lib/recordatorios";
import { encolarSalida, MAX_SALIDAS_POR_PASADA, pedirSupabase, type OpcionesSalidas } from "@/lib/salidas";
import type { SupabaseConfig } from "@/lib/supabase";

type Logger = Pick<Console, "log" | "error">;

const MINUTO = 60_000;
const HORA = 60 * MINUTO;

/** Duración de la reunión (evento de 30 min de Calendly): la tabla `citas` no guarda el fin (S2 de la spec). */
export const DURACION_CITA_MS = 30 * MINUTO;
/** El aviso sale 30 minutos después del fin de la cita (Spec RF-63). */
export const ESPERA_AVISO_MS = 30 * MINUTO;
/** Pasadas 72 horas del fin ya no cambia nada (Spec RF-64): el aviso no sale (S1 de la spec). */
export const VENTANA_AVISO_MS = 72 * HORA;

export const TIPO_AVISO_ASISTENCIA = "aviso_asistencia";
/** Etiqueta del correo y `utm_content` de sus botones (diseño §6.7). */
export const CODIGO_AVISO_ASISTENCIA = "aviso-asistencia";
/** La pantalla del dueño y la ruta que escribe la marca. */
export const RUTA_PANTALLA_ASISTENCIA = "/cita/asistencia";
export const RUTA_ASISTENCIA_API = "/api/cita/asistencia";

/** Llave idempotente por cita: la misma cita nunca crea dos avisos. */
export const claveAvisoAsistencia = (citaId: string) => `${TIPO_AVISO_ASISTENCIA}:${citaId}`;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ---------------------------------------------------------------------------------------------
// La pasada del aviso (dentro de POST /api/salidas/pendientes)
// ---------------------------------------------------------------------------------------------

const COLUMNAS_LEAD = ["id", "nombre", "empresa", "email", "proceso_principal", "tamano_empresa", "asistio_aviso_en"];

const filaCitaSchema = z.object({
  id: z.string().min(1),
  lead_id: z.string().regex(UUID),
  oferta: z.string().nullable().optional(),
  estado: z.string().nullable().optional(),
  inicio: z.string().nullable().optional(),
  leads: z
    .object({
      id: z.string().regex(UUID),
      email: z.string().min(1),
      nombre: z.string().nullable().optional(),
      empresa: z.string().nullable().optional(),
      proceso_principal: z.string().nullable().optional(),
      tamano_empresa: z.string().nullable().optional(),
      asistio_aviso_en: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
});

type FilaCita = z.infer<typeof filaCitaSchema>;
type LeadCita = NonNullable<FilaCita["leads"]>;

/**
 * Las citas del Diagnóstico que podrían tocar aviso: los filtros solo acotan la página, la app vuelve a mirar cada fila
 * (`tocaAviso`). La marca `asistio_aviso_en` se compara con el `inicio` de cada cita, cosa que el filtro no hace.
 */
function urlCitas(config: SupabaseConfig, ahora: Date): string {
  const ms = ahora.getTime();
  const hasta = new Date(ms - DURACION_CITA_MS - ESPERA_AVISO_MS).toISOString();
  const desde = new Date(ms - DURACION_CITA_MS - VENTANA_AVISO_MS).toISOString();
  const filtros = [
    `select=id,lead_id,oferta,estado,inicio,leads(${COLUMNAS_LEAD.join(",")})`,
    "oferta=eq.diagnostico",
    "estado=eq.agendada",
    `inicio=gte.${desde}`,
    `inicio=lte.${hasta}`,
    "order=inicio.asc",
    `limit=${MAX_SALIDAS_POR_PASADA}`,
  ].join("&");
  return `${config.url}/rest/v1/citas?${filtros}`;
}

/**
 * Si la cita pide su aviso ahora (pura): del Diagnóstico, `agendada`, con su fin (inicio + 30 min) hace entre 30
 * minutos y 72 horas, y sin un aviso ya marcado en o después de su inicio (una marca anterior es de otra cita).
 */
export function tocaAviso(cita: FilaCita, ahora: Date): boolean {
  if (cita.oferta !== "diagnostico" || cita.estado !== "agendada" || !cita.leads || !cita.inicio) return false;
  if (cita.leads.id !== cita.lead_id) return false;
  const inicio = Date.parse(cita.inicio);
  if (!Number.isFinite(inicio)) return false;
  const desdeElFin = ahora.getTime() - (inicio + DURACION_CITA_MS);
  if (desdeElFin < ESPERA_AVISO_MS || desdeElFin > VENTANA_AVISO_MS) return false;
  const marca = cita.leads.asistio_aviso_en ? Date.parse(cita.leads.asistio_aviso_en) : Number.NaN;
  return !(Number.isFinite(marca) && marca >= inicio);
}

/** Los UTM de los botones del aviso (diseño §6.7): no es de ningún segmento, por eso va sin `utm_medium`. */
function enlaceBoton(sitio: string, token: string, respuesta: "si" | "no"): string {
  const query = new URLSearchParams({
    t: token,
    r: respuesta,
    utm_source: "email",
    utm_content: CODIGO_AVISO_ASISTENCIA,
  });
  return `${sitio}${RUTA_PANTALLA_ASISTENCIA}?${query.toString()}`;
}

const texto = (v: string | null | undefined) => v?.trim() ?? "";
const comoProceso = (v: string | null | undefined): Proceso | undefined =>
  (PROCESOS as readonly string[]).includes(texto(v)) ? (texto(v) as Proceso) : undefined;
const comoTamano = (v: string | null | undefined): Tamano | undefined =>
  (TAMANOS as readonly string[]).includes(texto(v)) ? (texto(v) as Tamano) : undefined;

/**
 * La carga del aviso para la cola: destinatario, asunto, cuerpo y etiqueta. Sin teléfono, sin baja y sin cabeceras de
 * baja (diseño §6.7 y §8). El asunto lleva el primer nombre (diseño §6) y el cuerpo, el nombre completo.
 */
export function cargaAvisoAsistencia(
  entrada: { lead: LeadCita; inicio: string; sitio: string; secreto: string; destinatario: string },
): Record<string, string> {
  const { lead, sitio, secreto } = entrada;
  const token = firmarToken(lead.id, "asistencia", secreto);
  const inicio = new Date(entrada.inicio);
  const datos = {
    empresa: texto(lead.empresa),
    email: texto(lead.email),
    proceso: comoProceso(lead.proceso_principal),
    tamano: comoTamano(lead.tamano_empresa),
    hora: `${diaChile(inicio)}, ${horaChile(inicio)}`,
    enlaceAsistio: enlaceBoton(sitio, token, "si"),
    enlaceNoLlego: enlaceBoton(sitio, token, "no"),
  };
  const nombreCompleto = texto(lead.nombre);
  const cuerpo = armarAvisoAsistencia({ ...datos, nombre: nombreCompleto });
  const { asunto } = armarAvisoAsistencia({ ...datos, nombre: primerNombre(nombreCompleto) });
  // El <title> del HTML repite el asunto: se deja el mismo que ve el dueño en su bandeja.
  // Reemplazo con función: así un `$&` o `$'` del nombre o la empresa no se interpreta como patrón.
  const html = cuerpo.html.replace(`<title>${escapar(cuerpo.asunto)}</title>`, () => `<title>${escapar(asunto)}</title>`);
  return {
    destinatario: entrada.destinatario,
    asunto,
    html,
    texto: cuerpo.texto,
    etiqueta: CODIGO_AVISO_ASISTENCIA,
  };
}

export interface PasadaAvisoAsistenciaDeps extends OpcionesSalidas {
  supabase: SupabaseConfig;
  /** Dirección pública del sitio, para los dos botones. */
  sitio: string;
  /** `N8N_HMAC_SECRET`: de él sale la clave del token (RN-13). */
  secreto: string;
  /** `EMAIL_AVISOS_DUENO`; vacío = no se lee ni se encola nada. Su valor nunca va a un log. */
  emailDueno: string | undefined;
  ahora: Date;
  logger: Logger;
}

/**
 * Encola el aviso de cada cita que lo pide y, recién encolado, marca `asistio_aviso_en`. Si la cola falla no se marca:
 * la pasada siguiente lo reintenta con la misma clave, que no crea otra fila. Los logs llevan ids, nunca un email ni un
 * nombre. Nunca lanza.
 */
export async function pasadaAvisoAsistencia(deps: PasadaAvisoAsistenciaDeps): Promise<void> {
  const { logger, ahora } = deps;
  const destinatario = deps.emailDueno?.trim();
  if (!destinatario) {
    logger.log(JSON.stringify({ evento: "aviso_asistencia_sin_destinatario", falta: "EMAIL_AVISOS_DUENO" }));
    return;
  }
  const config = deps.supabase;
  const op: OpcionesSalidas = { fetchImpl: deps.fetchImpl, sleep: deps.sleep };

  try {
    const lectura = await pedirSupabase(urlCitas(config, ahora), "GET", config, op);
    if (!lectura.ok) {
      logger.error(
        JSON.stringify({ evento: "aviso_asistencia_supabase_fallido", status: lectura.status ?? null, intentos: lectura.attempts }),
      );
      return;
    }

    for (const cruda of Array.isArray(lectura.datos) ? lectura.datos : []) {
      const fila = filaCitaSchema.safeParse(cruda);
      if (!fila.success || !tocaAviso(fila.data, ahora)) continue;
      const cita = fila.data;
      const lead = cita.leads as LeadCita;

      const encolada = await encolarSalida(
        {
          destino: "correo",
          tipo: TIPO_AVISO_ASISTENCIA,
          clave: claveAvisoAsistencia(cita.id),
          leadId: lead.id,
          carga: cargaAvisoAsistencia({
            lead,
            inicio: cita.inicio as string,
            sitio: deps.sitio,
            secreto: deps.secreto,
            destinatario,
          }),
        },
        config,
        op,
      );
      if (!encolada.ok) {
        logger.error(
          JSON.stringify({
            evento: "aviso_asistencia_no_encolado",
            cita: cita.id,
            lead_id: lead.id,
            status: encolada.status ?? null,
            intentos: encolada.attempts,
          }),
        );
        continue;
      }

      const marca = await pedirSupabase(
        `${config.url}/rest/v1/leads?id=eq.${encodeURIComponent(lead.id)}`,
        "PATCH",
        config,
        op,
        { asistio_aviso_en: ahora.toISOString() },
      );
      if (!marca.ok) {
        // El aviso ya está en la cola: la pasada siguiente lo vuelve a encolar con la misma clave, sin duplicarlo.
        logger.error(
          JSON.stringify({
            evento: "aviso_asistencia_sin_marca",
            cita: cita.id,
            lead_id: lead.id,
            status: marca.status ?? null,
            intentos: marca.attempts,
          }),
        );
      }
    }
  } catch {
    logger.error(JSON.stringify({ evento: "aviso_asistencia_supabase_fallido", motivo: "inesperado" }));
  }
}

// ---------------------------------------------------------------------------------------------
// La marca (POST /api/cita/asistencia)
// ---------------------------------------------------------------------------------------------

const respuestaSchema = z.enum(["si", "no"]);
export type RespuestaAsistencia = z.infer<typeof respuestaSchema>;

export interface AsistenciaDeps extends OpcionesSalidas {
  /** El `t` del enlace: token de uso «asistencia» (RN-13). */
  tokenEnlace: string | null | undefined;
  /** El `r` del enlace, crudo: `si` o `no`. */
  respuesta: string | null | undefined;
  /** `N8N_HMAC_SECRET`. */
  secreto: string | undefined;
  /** `leerConfigSupabase(process.env)`; `null` = sin configurar (503). */
  supabase: SupabaseConfig | null;
  ahora?: Date;
  logger?: Logger;
}

const fallo = (status: number): RespuestaRuta => ({ status, body: { ok: false } });

function sinConfig(logger: Logger, falta: string): RespuestaRuta {
  logger.error(JSON.stringify({ evento: "asistencia_sin_config", ruta: RUTA_ASISTENCIA_API, falta }));
  return fallo(503);
}

function supabaseFallido(logger: Logger, leadId: string, r: { status?: number; attempts: number }): RespuestaRuta {
  logger.error(
    JSON.stringify({
      evento: "asistencia_supabase_fallido",
      ruta: RUTA_ASISTENCIA_API,
      lead_id: leadId,
      status: r.status ?? null,
      intentos: r.attempts,
    }),
  );
  return fallo(502);
}

/**
 * Marca si la persona llegó a la reunión. Valida el token y la respuesta antes de tocar la base; escribe solo si
 * `asistio` todavía es nulo (la primera respuesta manda: la segunda ve «ya marcada»). La marca es por reunión: si la
 * que hay es de una reunión anterior (después de ella salió otro aviso), el clic la reemplaza (INT-1 §3). Solo
 * escribe `asistio` y `asistio_en`: el trigger del CRM no las mira, así que no encola nada, y nunca toca la baja ni
 * el consentimiento.
 */
export async function manejarAsistencia(deps: AsistenciaDeps): Promise<RespuestaRuta> {
  const logger = deps.logger ?? console;
  const ahora = deps.ahora ?? new Date();
  if (!deps.secreto) return sinConfig(logger, "N8N_HMAC_SECRET");

  const leadId = leerToken(deps.tokenEnlace, "asistencia", deps.secreto);
  if (!leadId || !UUID.test(leadId)) return fallo(401);
  const respuesta = respuestaSchema.safeParse(deps.respuesta);
  if (!respuesta.success) return fallo(400);
  if (!deps.supabase) return sinConfig(logger, "supabase");

  const config = deps.supabase;
  const op: OpcionesSalidas = { fetchImpl: deps.fetchImpl, sleep: deps.sleep };
  const id = encodeURIComponent(leadId);

  const marca = await pedirSupabase(
    `${config.url}/rest/v1/leads?id=eq.${id}&asistio=is.null&select=id`,
    "PATCH",
    config,
    op,
    { asistio: respuesta.data === "si", asistio_en: ahora.toISOString() },
    "return=representation",
    true,
  );
  if (!marca.ok) return supabaseFallido(logger, leadId, marca);
  if (Array.isArray(marca.datos) && marca.datos.length > 0) {
    return { status: 200, body: { ok: true, estado: "marcada" } };
  }

  // Nada cambió: o ya estaba marcada, o la marca es de una reunión anterior, o el lead no existe.
  const lectura = await pedirSupabase(
    `${config.url}/rest/v1/leads?select=id,asistio_en,asistio_aviso_en&id=eq.${id}&limit=1`,
    "GET",
    config,
    op,
  );
  if (!lectura.ok) return supabaseFallido(logger, leadId, lectura);
  if (!Array.isArray(lectura.datos) || lectura.datos.length === 0) return fallo(404);

  const marcaPrevia = marcaDeReunionAnterior(lectura.datos[0]);
  if (!marcaPrevia) return { status: 200, body: { ok: true, estado: "ya_marcada" } };

  // La marca leída es de una reunión anterior: después de ella salió un aviso nuevo (diseño §4 y §6.8). Se reemplaza
  // solo si nadie la cambió entre la lectura y ahora: así dos clics simultáneos dejan una sola marca.
  const nueva = await pedirSupabase(
    `${config.url}/rest/v1/leads?id=eq.${id}&asistio_en=eq.${encodeURIComponent(marcaPrevia)}&select=id`,
    "PATCH",
    config,
    op,
    { asistio: respuesta.data === "si", asistio_en: ahora.toISOString() },
    "return=representation",
    true,
  );
  if (!nueva.ok) return supabaseFallido(logger, leadId, nueva);
  if (Array.isArray(nueva.datos) && nueva.datos.length > 0) {
    return { status: 200, body: { ok: true, estado: "marcada" } };
  }
  return { status: 200, body: { ok: true, estado: "ya_marcada" } };
}

/**
 * El `asistio_en` leído si la marca es de una reunión anterior, o `null` si es de la reunión actual (pura): la marca
 * es vieja cuando después de ella salió un aviso nuevo (`asistio_aviso_en` posterior a `asistio_en`, S2 de INT-1).
 */
export function marcaDeReunionAnterior(fila: unknown): string | null {
  if (!fila || typeof fila !== "object") return null;
  const { asistio_en: marca, asistio_aviso_en: aviso } = fila as Record<string, unknown>;
  if (typeof marca !== "string" || typeof aviso !== "string") return null;
  const enMarca = Date.parse(marca);
  const enAviso = Date.parse(aviso);
  if (!Number.isFinite(enMarca) || !Number.isFinite(enAviso)) return null;
  return enAviso > enMarca ? marca : null;
}

/**
 * El `resultado` con que la ruta vuelve a la pantalla tras el formulario, o `null` si conviene volver a «Antes de
 * marcar» con el mismo token para reintentar (Supabase caído o sin configurar · S8 de la spec).
 */
export function resultadoPantalla(r: RespuestaRuta, respuesta: string | null | undefined): string | null {
  if (r.status === 200) {
    if (r.body.estado === "ya_marcada") return "ya_marcada";
    return respuesta === "si" ? "asistio" : "no_llego";
  }
  if (r.status === 502 || r.status === 503) return null;
  return "invalido";
}

// ---------------------------------------------------------------------------------------------
// La pantalla (GET /cita/asistencia): nunca lee ni escribe la base
// ---------------------------------------------------------------------------------------------

export interface PantallaAsistencia {
  titulo: string;
  texto: string;
  /** Solo en «Antes de marcar»: los rótulos de los dos botones («Sí, asistió» y «No llegó»). */
  botones?: readonly string[];
}

/** Cuál de los cinco casos del diseño §6.8 se muestra, según el `resultado` del formulario o el token del enlace. */
export function armarPantallaAsistencia(entrada: {
  tokenEnlace?: string;
  resultado?: string;
  secreto: string | undefined;
}): PantallaAsistencia {
  const p = pantallaAsistencia;
  switch (entrada.resultado) {
    case "asistio":
      return { titulo: p.asistio.titulo, texto: p.asistio.texto };
    case "no_llego":
      return { titulo: p.noLlego.titulo, texto: p.noLlego.texto };
    case "ya_marcada":
      return { titulo: p.yaMarcada.titulo, texto: p.yaMarcada.texto };
    case "invalido":
      return { titulo: p.invalido.titulo, texto: p.invalido.texto };
  }
  const valido = !!entrada.secreto && leerToken(entrada.tokenEnlace, "asistencia", entrada.secreto) !== null;
  if (!valido) return { titulo: p.invalido.titulo, texto: p.invalido.texto };
  return { titulo: p.antes.titulo, texto: p.antes.texto, botones: p.antes.botones };
}

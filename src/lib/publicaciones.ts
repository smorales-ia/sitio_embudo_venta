/**
 * Publicaciones del embudo `escritura` (Spec RF-58 · §6.9): las dos rutas firmadas que usa el workflow
 * `embudo-publicaciones` de n8n. Qué toca publicar y qué estado queda lo decide la app (RN-15); n8n solo sube el video
 * con la API Graph de Meta y confirma con el id que da Meta.
 * - `POST /api/publicaciones/pendientes`: las filas `programada` ya vencidas. Instagram y Facebook salen armadas para
 *   n8n; LinkedIn no tiene app aprobada (TBD-18), así que se avisa al dueño por la cola de salida con el texto y el
 *   enlace listos para pegar y la fila queda `asistida` (Respuesta R3 del issue #142).
 * - `POST /api/publicaciones/hecha`: `{ id, idExterno }` deja la fila `publicada`; `{ id, error }`, `fallida`.
 * Todo cambio de estado va con el filtro `estado=eq.programada`: repetir una confirmación no cambia nada.
 * Sin dependencias de Next.js, para probarla con fetch, reloj y logger simulados.
 */
import { z } from "zod";
import { armarAvisoPublicacionAsistida } from "@/content/publicaciones";
import { verificarFirma, type RespuestaRuta } from "@/lib/firma";
import { diaChile, horaChile } from "@/lib/recordatorios";
import {
  MAX_SALIDAS_POR_PASADA,
  encolarSalida,
  pedirSupabase,
  type OpcionesSalidas,
  type ResultadoSupabase,
} from "@/lib/salidas";
import type { SupabaseConfig } from "@/lib/supabase";

export const RUTA_PENDIENTES_PUBLICACIONES = "/api/publicaciones/pendientes";
export const RUTA_HECHA_PUBLICACION = "/api/publicaciones/hecha";

/** Largo máximo del error de Meta que queda en el log. */
const MAX_ERROR = 1000;

type Logger = Pick<Console, "log" | "error">;

export type RedPublicacion = "instagram" | "facebook";

/** Lo que n8n recibe de cada publicación: nada más que lo que necesita para subir el video. */
export interface PublicacionArmada {
  id: string;
  red: RedPublicacion;
  video: string;
  texto: string;
}

export interface RutaPublicacionesDeps extends OpcionesSalidas {
  cuerpo: string;
  firma: string | null | undefined;
  /** `N8N_HMAC_SECRET`. */
  secreto: string | undefined;
  /** `leerConfigSupabase(process.env)`; `null` o ausente = sin configurar (503). */
  supabase?: SupabaseConfig | null;
  ahora?: Date;
  logger?: Logger;
}

export interface PendientesPublicacionesDeps extends RutaPublicacionesDeps {
  /** Correo del dueño para el aviso de LinkedIn; vacío = el aviso queda en los logs. Su valor nunca va a un log. */
  emailDueno: string | undefined;
}

const fallo = (status: number): RespuestaRuta => ({ status, body: { ok: false } });

const urlPublicaciones = (config: SupabaseConfig, filtros: string) => `${config.url}/rest/v1/publicaciones?${filtros}`;

function sinConfig(ruta: string, logger: Logger, falta: string): RespuestaRuta {
  logger.error(JSON.stringify({ evento: "publicaciones_sin_config", ruta, falta }));
  return fallo(503);
}

/** Registra que Supabase no respondió: solo la ruta, el estado, los intentos y el id de la fila. */
function supabaseFallido(ruta: string, logger: Logger, r: { status?: number; attempts: number }, id?: string) {
  logger.error(
    JSON.stringify({
      evento: "publicaciones_supabase_fallido",
      ruta,
      status: r.status ?? null,
      intentos: r.attempts,
      ...(id !== undefined ? { id } : {}),
    }),
  );
}

/** Secreto, firma sobre el cuerpo crudo y Supabase, en ese orden; `null` si todo está. */
function verificarEntrada(deps: RutaPublicacionesDeps, ruta: string, logger: Logger, ahora: Date): RespuestaRuta | null {
  if (!deps.secreto) return sinConfig(ruta, logger, "N8N_HMAC_SECRET");
  if (!verificarFirma({ cuerpo: deps.cuerpo, firma: deps.firma, secreto: deps.secreto, ahora })) return fallo(401);
  if (!deps.supabase) return sinConfig(ruta, logger, "supabase");
  return null;
}

/** Cambia el estado de una fila solo si sigue `programada` (idempotente). */
function cambiarEstado(id: string, cuerpo: Record<string, unknown>, config: SupabaseConfig, op: OpcionesSalidas) {
  return pedirSupabase(
    urlPublicaciones(config, `id=eq.${encodeURIComponent(id)}&estado=eq.programada`),
    "PATCH",
    config,
    op,
    cuerpo,
  );
}

// ---------------------------------------------------------------------------------------------
// POST /api/publicaciones/pendientes (n8n, firmado)
// ---------------------------------------------------------------------------------------------

const textoOpcional = z.string().nullable().optional();

const filaPublicacionSchema = z.object({
  id: z.string().min(1),
  red: z.enum(["instagram", "facebook", "linkedin"]),
  video: textoOpcional,
  texto: textoOpcional,
  utm_content: textoOpcional,
  enlace: textoOpcional,
  programada_para: z.string(),
  estado: z.string(),
});

type FilaPublicacion = z.infer<typeof filaPublicacionSchema>;

const COLUMNAS = "id,red,video,texto,utm_content,enlace,programada_para,estado";

/** La API Graph sube el video desde una URL pública: solo se entrega uno con `https://` (supuesto S3). */
function esUrlHttps(valor: string): boolean {
  try {
    return new URL(valor).protocol === "https:";
  } catch {
    return false;
  }
}

/** Vencida = sigue `programada` y su hora ya pasó. Se vuelve a mirar aquí aunque la lectura ya filtre. */
function estaVencida(fila: FilaPublicacion, ahora: Date): boolean {
  const programada = Date.parse(fila.programada_para);
  return fila.estado === "programada" && Number.isFinite(programada) && programada <= ahora.getTime();
}

/** La publicación lista para n8n, o los nombres de los campos que faltan (nunca sus valores). */
function armarPublicacion(fila: FilaPublicacion & { red: RedPublicacion }): PublicacionArmada | { campos: string[] } {
  const video = fila.video?.trim() ?? "";
  const texto = fila.texto?.trim() ?? "";
  const campos = [...(esUrlHttps(video) ? [] : ["video"]), ...(texto ? [] : ["texto"])];
  if (campos.length > 0) return { campos };
  return { id: fila.id, red: fila.red, video, texto };
}

/**
 * LinkedIn sin app aprobada (TBD-18): primero encola el aviso al dueño, idempotente por `clave`, y después deja la fila
 * `asistida` (RO-06). Sin `EMAIL_AVISOS_DUENO` el aviso queda en los logs y la fila igual queda `asistida` (como RF-48);
 * si encolar falla, la fila sigue `programada` y la pasada siguiente lo vuelve a intentar con la misma clave.
 */
async function asistirLinkedin(
  fila: FilaPublicacion,
  deps: PendientesPublicacionesDeps,
  config: SupabaseConfig,
  op: OpcionesSalidas,
  logger: Logger,
): Promise<void> {
  const ruta = RUTA_PENDIENTES_PUBLICACIONES;
  const programada = new Date(fila.programada_para);
  const aviso = armarAvisoPublicacionAsistida({
    utmContent: fila.utm_content ?? "",
    texto: fila.texto ?? "",
    enlace: fila.enlace ?? "",
    video: fila.video ?? "",
    cuando: `${diaChile(programada)} ${horaChile(programada)}`,
  });

  const destinatario = deps.emailDueno?.trim();
  if (!destinatario) {
    logger.log(
      JSON.stringify({ evento: "publicacion_aviso_sin_destinatario", id: fila.id, asunto: aviso.asunto, texto: aviso.texto }),
    );
  } else {
    const encolada = await encolarSalida(
      {
        destino: "correo",
        tipo: "aviso_publicacion",
        clave: `aviso_publicacion:${fila.id}`,
        carga: { destinatario, asunto: aviso.asunto, html: aviso.html, texto: aviso.texto },
      },
      config,
      op,
    );
    if (!encolada.ok) {
      logger.error(
        JSON.stringify({
          evento: "publicacion_aviso_no_encolado",
          id: fila.id,
          status: encolada.status ?? null,
          intentos: encolada.attempts,
        }),
      );
      return;
    }
  }

  const r = await cambiarEstado(fila.id, { estado: "asistida" }, config, op);
  if (!r.ok) supabaseFallido(ruta, logger, r, fila.id);
}

/**
 * Pasada de n8n cada hora: devuelve las publicaciones de Instagram y Facebook vencidas, ya armadas (hasta
 * `MAX_SALIDAS_POR_PASADA`, la más antigua primero), y resuelve en la misma pasada las de LinkedIn.
 */
export async function manejarPendientesPublicaciones(deps: PendientesPublicacionesDeps): Promise<RespuestaRuta> {
  const logger = deps.logger ?? console;
  const ahora = deps.ahora ?? new Date();
  const ruta = RUTA_PENDIENTES_PUBLICACIONES;
  const rechazo = verificarEntrada(deps, ruta, logger, ahora);
  if (rechazo) return rechazo;
  const config = deps.supabase as SupabaseConfig;
  const op: OpcionesSalidas = { fetchImpl: deps.fetchImpl, sleep: deps.sleep };

  const lectura = await pedirSupabase(
    urlPublicaciones(
      config,
      `select=${COLUMNAS}&estado=eq.programada&programada_para=lte.${encodeURIComponent(ahora.toISOString())}` +
        `&order=programada_para.asc&limit=${MAX_SALIDAS_POR_PASADA}`,
    ),
    "GET",
    config,
    op,
  );
  if (!lectura.ok) {
    supabaseFallido(ruta, logger, lectura);
    return fallo(502);
  }

  const publicaciones: PublicacionArmada[] = [];
  for (const cruda of Array.isArray(lectura.datos) ? lectura.datos : []) {
    const parsed = filaPublicacionSchema.safeParse(cruda);
    if (!parsed.success || !estaVencida(parsed.data, ahora)) continue;
    const fila = parsed.data;

    if (fila.red === "linkedin") {
      await asistirLinkedin(fila, deps, config, op, logger);
      continue;
    }
    const armada = armarPublicacion({ ...fila, red: fila.red });
    if ("campos" in armada) {
      logger.error(JSON.stringify({ evento: "publicacion_incompleta", id: fila.id, red: fila.red, campos: armada.campos }));
      continue;
    }
    publicaciones.push(armada);
  }

  return { status: 200, body: { publicaciones } };
}

// ---------------------------------------------------------------------------------------------
// POST /api/publicaciones/hecha (n8n, firmado)
// ---------------------------------------------------------------------------------------------

const hechaSchema = z
  .object({
    id: z.uuid(),
    idExterno: z.string().trim().min(1).max(500).optional(),
    error: z.string().trim().min(1).optional(),
  })
  .refine((c) => (c.idExterno === undefined) !== (c.error === undefined));

const estadoPublicacionSchema = z.object({ estado: z.string() });

/**
 * Confirmación de n8n: `{ id, idExterno }` deja la fila `publicada` con su id de Meta; `{ id, error }`, `fallida` (sin
 * reintento: volver a publicar un video que quizás sí salió es lo que RO-04 evita · supuesto S2). Una fila que ya no
 * está `programada` no cambia (idempotente); un id que no existe responde 404.
 */
export async function manejarPublicacionHecha(deps: RutaPublicacionesDeps): Promise<RespuestaRuta> {
  const logger = deps.logger ?? console;
  const ahora = deps.ahora ?? new Date();
  const ruta = RUTA_HECHA_PUBLICACION;
  const rechazo = verificarEntrada(deps, ruta, logger, ahora);
  if (rechazo) return rechazo;
  const config = deps.supabase as SupabaseConfig;
  const op: OpcionesSalidas = { fetchImpl: deps.fetchImpl, sleep: deps.sleep };

  let datos: unknown;
  try {
    datos = JSON.parse(deps.cuerpo);
  } catch {
    return fallo(400);
  }
  const parsed = hechaSchema.safeParse(datos);
  if (!parsed.success) return fallo(400);
  const { id, idExterno, error } = parsed.data;

  const lectura = await pedirSupabase(
    urlPublicaciones(config, `select=id,estado&id=eq.${encodeURIComponent(id)}&limit=1`),
    "GET",
    config,
    op,
  );
  if (!lectura.ok) {
    supabaseFallido(ruta, logger, lectura, id);
    return fallo(502);
  }
  const fila = Array.isArray(lectura.datos) ? lectura.datos[0] : undefined;
  if (fila === undefined) return fallo(404);
  const leida = estadoPublicacionSchema.safeParse(fila);
  if (!leida.success) {
    logger.error(JSON.stringify({ evento: "publicaciones_supabase_fallido", ruta, id, motivo: "fila ilegible" }));
    return fallo(502);
  }
  if (leida.data.estado !== "programada") return { status: 200, body: { ok: true } };

  let r: ResultadoSupabase;
  if (error !== undefined) {
    logger.error(JSON.stringify({ evento: "publicacion_fallida", id, error: error.slice(0, MAX_ERROR) }));
    r = await cambiarEstado(id, { estado: "fallida" }, config, op);
  } else {
    r = await cambiarEstado(
      id,
      { estado: "publicada", id_externo: idExterno, publicada_en: ahora.toISOString() },
      config,
      op,
    );
    // Rastro para conciliar a mano (RO-04): el video ya salió en Meta pero la fila quedó sin su id. Solo ids.
    if (!r.ok) logger.error(JSON.stringify({ evento: "publicacion_sin_guardar", id, id_externo: idExterno }));
  }
  if (!r.ok) {
    supabaseFallido(ruta, logger, r, id);
    return fallo(502);
  }
  return { status: 200, body: { ok: true } };
}

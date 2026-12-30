/**
 * Comentarios y mensajes de Instagram y Facebook (Spec RN-23 · §6.9).
 * - Qué se guarda: solo las columnas de `CAMPOS_INTERACCION` (id de la plataforma, nombre mostrado, texto y respuesta
 *   dada, más `red`, `tipo` y `publicacion_id`, que no son datos de la persona). Toda fila de `interacciones` que
 *   escribe la app sale de `filaInteraccion`, que descarta lo demás. `id` y `creado_en` los pone la base.
 * - Purga: `POST /api/interacciones/purgar` (firmada, la llama `embudo-salidas` una vez al día, Respuesta R2 del issue
 *   #142) ejecuta `interacciones_purgar()` en Supabase, que borra lo recibido hace más de 90 días. n8n no decide ni
 *   habla con Supabase: solo pide la purga.
 * Sin dependencias de Next.js, para probarla con fetch, reloj y logger simulados.
 */
import { verificarFirma, type RespuestaRuta } from "@/lib/firma";
import { pedirSupabase, type OpcionesSalidas } from "@/lib/salidas";
import type { SupabaseConfig } from "@/lib/supabase";

type Logger = Pick<Console, "log" | "error">;

export const RUTA_PURGA_INTERACCIONES = "/api/interacciones/purgar";

/** Columnas de `interacciones` que la app puede escribir (RN-23, supuesto S5 de la spec de la tarea). */
export const CAMPOS_INTERACCION = [
  "red",
  "tipo",
  "id_externo",
  "publicacion_id",
  "usuario_externo",
  "nombre_mostrado",
  "texto",
  "respuesta",
  "respondida_en",
] as const;

export type CampoInteraccion = (typeof CAMPOS_INTERACCION)[number];

/** Fila de `interacciones` con solo los campos permitidos que trae `objeto`; todo lo demás se descarta. */
export function filaInteraccion(objeto: Record<string, unknown>): Partial<Record<CampoInteraccion, unknown>> {
  const fila: Partial<Record<CampoInteraccion, unknown>> = {};
  for (const campo of CAMPOS_INTERACCION) {
    if (Object.prototype.hasOwnProperty.call(objeto, campo)) fila[campo] = objeto[campo];
  }
  return fila;
}

// ---------------------------------------------------------------------------------------------
// POST /api/interacciones/purgar (n8n, firmado)
// ---------------------------------------------------------------------------------------------

export interface PurgaInteraccionesDeps extends OpcionesSalidas {
  cuerpo: string;
  firma: string | null | undefined;
  /** `N8N_HMAC_SECRET`. */
  secreto: string | undefined;
  /** `leerConfigSupabase(process.env)`; `null` o ausente = sin configurar (503). */
  supabase?: SupabaseConfig | null;
  ahora?: Date;
  logger?: Logger;
}

const fallo = (status: number): RespuestaRuta => ({ status, body: { ok: false } });

function sinConfig(logger: Logger, falta: string): RespuestaRuta {
  logger.error(JSON.stringify({ evento: "interacciones_sin_config", ruta: RUTA_PURGA_INTERACCIONES, falta }));
  return fallo(503);
}

/**
 * Secreto (503), firma sobre el cuerpo crudo (401) y Supabase (503), en ese orden; después llama a
 * `interacciones_purgar()` y responde cuántas filas borró. Si Supabase falla o responde algo que no es un número,
 * 502 con su log (solo estados y conteos): la purga del día siguiente lo vuelve a intentar.
 */
export async function manejarPurgaInteracciones(deps: PurgaInteraccionesDeps): Promise<RespuestaRuta> {
  const logger = deps.logger ?? console;
  const ahora = deps.ahora ?? new Date();
  const ruta = RUTA_PURGA_INTERACCIONES;
  if (!deps.secreto) return sinConfig(logger, "N8N_HMAC_SECRET");
  if (!verificarFirma({ cuerpo: deps.cuerpo, firma: deps.firma, secreto: deps.secreto, ahora })) return fallo(401);
  if (!deps.supabase) return sinConfig(logger, "supabase");
  const config = deps.supabase;

  const r = await pedirSupabase(
    `${config.url}/rest/v1/rpc/interacciones_purgar`,
    "POST",
    config,
    { fetchImpl: deps.fetchImpl, sleep: deps.sleep },
    {},
    undefined,
    true,
  );
  if (!r.ok) {
    logger.error(
      JSON.stringify({ evento: "interacciones_supabase_fallido", ruta, status: r.status ?? null, intentos: r.attempts }),
    );
    return fallo(502);
  }
  const borradas = r.datos;
  if (typeof borradas !== "number" || !Number.isInteger(borradas) || borradas < 0) {
    logger.error(JSON.stringify({ evento: "interacciones_supabase_fallido", ruta, motivo: "respuesta ilegible" }));
    return fallo(502);
  }
  logger.log(JSON.stringify({ evento: "interacciones_purgadas", ruta, borradas }));
  return { status: 200, body: { ok: true, borradas } };
}

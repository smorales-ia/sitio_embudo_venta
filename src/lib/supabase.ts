/**
 * Supabase: registro principal de leads (tabla `leads`, ver supabase/migrations).
 * Habla con la API REST del proyecto (PostgREST) con fetch, sin SDK, para probarla con un
 * fetch simulado igual que HubSpot. Solo el servidor la usa, con la clave secreta.
 */
import type { Lead } from "@/lib/lead";

export interface SupabaseConfig {
  /** URL del proyecto, por ejemplo https://<ref>.supabase.co */
  url: string;
  /** Clave secreta (sb_secret_…) o la service_role antigua (JWT). Nunca la publishable. */
  key: string;
}

/** Lee SUPABASE_URL y SUPABASE_SECRET_KEY. Devuelve null si falta alguna o la URL no es https. */
export function leerConfigSupabase(env: Record<string, string | undefined>): SupabaseConfig | null {
  const url = env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const key = env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !key || !url.startsWith("https://")) return null;
  return { url, key };
}

/** Una fila de `leads`; los números son las columnas enteras (`correo_paso`, `correo_clics`, Spec RF-61). */
export type LeadRow = Record<string, string | number | boolean | null>;

/** Convierte el lead validado en una fila de `leads`. Solo incluye las columnas que vienen. */
export function toLeadRow(lead: Lead, ahora: Date = new Date()): LeadRow {
  const fila: LeadRow = { email: lead.email };
  const set = (columna: string, valor: string | boolean | undefined) => {
    if (valor !== undefined) fila[columna] = valor;
  };

  set("nombre", lead.nombre);
  set("telefono", lead.telefono);
  set("empresa", lead.empresa);
  set("paso_embudo", lead.paso);
  set("calificacion", lead.calificacion);
  set("consentimiento_marketing", lead.consentimientoMarketing);
  set("fecha_consentimiento", lead.fechaConsentimiento);
  // El esquema exige la casilla de privacidad en el paso de contacto: queda la hora del servidor.
  if (lead.paso === "contacto" && lead.aceptaPrivacidad === true) {
    fila.privacidad_aceptada_en = ahora.toISOString();
  }

  set("rol", lead.respuestas?.rol);
  set("tamano_empresa", lead.respuestas?.tamano);
  set("proceso_principal", lead.respuestas?.proceso);
  set("plazo", lead.respuestas?.plazo);

  // Oferta escritura (Spec RF-42): `rol` y `plazo` reutilizan sus columnas; solo se escriben si vienen.
  set("oferta", lead.oferta);
  set("rol", lead.respuestasEscritura?.rol);
  set("operaciones_mes", lead.respuestasEscritura?.operaciones);
  set("mutuarias", lead.respuestasEscritura?.mutuarias);
  set("plazo", lead.respuestasEscritura?.plazo);

  set("utm_source", lead.utm?.source);
  set("utm_medium", lead.utm?.medium);
  set("utm_campaign", lead.utm?.campaign);
  set("utm_content", lead.utm?.content);

  return fila;
}

/** Upsert por email: inserta o actualiza solo las columnas enviadas. */
export function urlUpsertLeads(config: SupabaseConfig): string {
  return `${config.url}/rest/v1/leads?on_conflict=email`;
}

/** Las claves nuevas van solo en `apikey`; la service_role antigua (JWT) también como Bearer. */
export function cabecerasSupabase(key: string): Record<string, string> {
  const cabeceras: Record<string, string> = { apikey: key };
  if (key.startsWith("eyJ")) cabeceras.Authorization = `Bearer ${key}`;
  return cabeceras;
}

export interface SupabaseOptions {
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  /** Reintentos después del primer intento (por defecto 1). */
  maxRetries?: number;
  /** Espera antes del reintento en ms (por defecto 300). */
  baseDelayMs?: number;
}

export type SupabaseResult =
  | { ok: true; status: number; attempts: number }
  | { ok: false; status?: number; attempts: number; error: string };

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Upsert de una fila en `leads`. Reintenta en 429, 5xx y errores de red. Nunca lanza. */
export async function upsertLeadRow(
  fila: LeadRow,
  config: SupabaseConfig,
  options: SupabaseOptions = {},
): Promise<SupabaseResult> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const sleep = options.sleep ?? defaultSleep;
  const maxRetries = options.maxRetries ?? 1;
  const baseDelayMs = options.baseDelayMs ?? 300;
  const body = JSON.stringify(fila);

  let ultimo: SupabaseResult = { ok: false, attempts: 0, error: "sin intentos" };

  for (let intento = 0; intento <= maxRetries; intento++) {
    try {
      const res = await fetchImpl(urlUpsertLeads(config), {
        method: "POST",
        headers: {
          ...cabecerasSupabase(config.key),
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        body,
        signal: AbortSignal.timeout(8_000),
      });

      if (res.ok) return { ok: true, status: res.status, attempts: intento + 1 };

      const detalle = await res.text().catch(() => "");
      ultimo = {
        ok: false,
        status: res.status,
        attempts: intento + 1,
        error: `Supabase respondió ${res.status}: ${detalle.slice(0, 1000)}`,
      };
      if (res.status !== 429 && res.status < 500) return ultimo;
    } catch (err) {
      ultimo = {
        ok: false,
        attempts: intento + 1,
        error: `Error de red con Supabase: ${err instanceof Error ? err.message : String(err)}`,
      };
    }

    if (intento < maxRetries) await sleep(baseDelayMs * 2 ** intento);
  }

  return ultimo;
}

/** Consulta mínima (sin datos) para saber si el proyecto responde. La usa GET /api/salud. */
export async function supabaseResponde(
  config: SupabaseConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  try {
    const res = await fetchImpl(`${config.url}/rest/v1/leads?select=id&limit=1`, {
      method: "GET",
      headers: cabecerasSupabase(config.key),
      signal: AbortSignal.timeout(8_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export interface EstadoSalud {
  status: 200 | 503;
  cuerpo: { ok: boolean; supabase: "ok" | "error" | "sin_configurar" };
}

/**
 * Respuesta de GET /api/salud. Todo lo que no es `ok` responde 503 (también sin configuración), así el flujo
 * `supabase-despierto` de n8n avisa por la salida de error de su nodo HTTP, sin decidir nada (RN-15).
 */
export async function estadoSalud(
  env: Record<string, string | undefined>,
  fetchImpl: typeof fetch = fetch,
): Promise<EstadoSalud> {
  const config = leerConfigSupabase(env);
  if (!config) return { status: 503, cuerpo: { ok: true, supabase: "sin_configurar" } };

  const responde = await supabaseResponde(config, fetchImpl);
  return responde
    ? { status: 200, cuerpo: { ok: true, supabase: "ok" } }
    : { status: 503, cuerpo: { ok: false, supabase: "error" } };
}

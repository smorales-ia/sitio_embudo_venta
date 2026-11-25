/**
 * Integración con HubSpot: mapeo del lead a propiedades del contacto y upsert por email.
 * Sin dependencias de Next.js para poder probarla con un fetch simulado.
 */
import type { Lead } from "@/lib/lead";

export const HUBSPOT_UPSERT_URL = "https://api.hubapi.com/crm/v3/objects/contacts/batch/upsert";

export type HubSpotProperties = Record<string, string>;

/** Convierte el lead validado en propiedades de HubSpot. Solo incluye las que vienen. */
export function toHubSpotProperties(lead: Lead): HubSpotProperties {
  const props: HubSpotProperties = { email: lead.email };
  const set = (clave: string, valor: string | boolean | undefined) => {
    if (valor === undefined) return;
    props[clave] = typeof valor === "boolean" ? String(valor) : valor;
  };

  set("firstname", lead.nombre);
  set("phone", lead.telefono);
  set("company", lead.empresa);
  // Se marca como lead al crear el contacto (paso 1). En los pasos siguientes no se
  // vuelve a enviar para no chocar con una etapa más avanzada que ya tenga el contacto.
  if (lead.paso === "contacto") props.lifecyclestage = "lead";

  set("iapro_paso_embudo", lead.paso);
  set("iapro_calificacion", lead.calificacion);
  set("iapro_consentimiento_marketing", lead.consentimientoMarketing);
  set("iapro_fecha_consentimiento", lead.fechaConsentimiento);

  set("iapro_rol", lead.respuestas?.rol);
  set("iapro_tamano_empresa", lead.respuestas?.tamano);
  set("iapro_proceso_principal", lead.respuestas?.proceso);
  set("iapro_plazo", lead.respuestas?.plazo);

  set("iapro_utm_source", lead.utm?.source);
  set("iapro_utm_medium", lead.utm?.medium);
  set("iapro_utm_campaign", lead.utm?.campaign);
  set("iapro_utm_content", lead.utm?.content);

  return props;
}

export function buildUpsertBody(properties: HubSpotProperties) {
  return {
    inputs: [{ idProperty: "email", id: properties.email, properties }],
  };
}

export interface UpsertOptions {
  token: string;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  /** Reintentos después del primer intento (por defecto 2). */
  maxRetries?: number;
  /** Espera base del backoff exponencial en ms (por defecto 500: 500, 1000). */
  baseDelayMs?: number;
}

export type UpsertResult =
  | { ok: true; status: number; attempts: number }
  | { ok: false; status?: number; attempts: number; error: string };

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function esReintentable(status: number): boolean {
  return status === 429 || status >= 500;
}

function esperaRetryAfter(res: Response): number | undefined {
  const valor = res.headers.get("retry-after");
  if (!valor) return undefined;
  const segundos = Number(valor);
  return Number.isFinite(segundos) && segundos >= 0 ? Math.min(segundos * 1000, 10_000) : undefined;
}

/** Upsert del contacto por email. Reintenta en 429, 5xx y errores de red. */
export async function upsertContact(
  properties: HubSpotProperties,
  options: UpsertOptions,
): Promise<UpsertResult> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const sleep = options.sleep ?? defaultSleep;
  const maxRetries = options.maxRetries ?? 2;
  const baseDelayMs = options.baseDelayMs ?? 500;
  const body = JSON.stringify(buildUpsertBody(properties));

  let ultimo: UpsertResult = { ok: false, attempts: 0, error: "sin intentos" };

  for (let intento = 0; intento <= maxRetries; intento++) {
    let espera = baseDelayMs * 2 ** intento;
    try {
      const res = await fetchImpl(HUBSPOT_UPSERT_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${options.token}`,
          "Content-Type": "application/json",
        },
        body,
        signal: AbortSignal.timeout(10_000),
      });

      // 207 = respuesta multiestado del batch: algún input falló.
      if (res.ok && res.status !== 207) {
        return { ok: true, status: res.status, attempts: intento + 1 };
      }

      const detalle = await res.text().catch(() => "");
      ultimo = {
        ok: false,
        status: res.status,
        attempts: intento + 1,
        error: `HubSpot respondió ${res.status}: ${detalle.slice(0, 1000)}`,
      };
      if (!esReintentable(res.status)) return ultimo;
      espera = esperaRetryAfter(res) ?? espera;
    } catch (err) {
      ultimo = {
        ok: false,
        attempts: intento + 1,
        error: `Error de red con HubSpot: ${err instanceof Error ? err.message : String(err)}`,
      };
    }

    if (intento < maxRetries) await sleep(espera);
  }

  return ultimo;
}

export interface ProcessLeadDeps extends Omit<UpsertOptions, "token"> {
  token?: string;
  logger?: Pick<Console, "log" | "error">;
}

export interface ProcessLeadResult {
  /** 200 si quedó en HubSpot; 202 si quedó solo en los logs. */
  status: 200 | 202;
  guardadoEnHubSpot: boolean;
}

/**
 * Envía el lead a HubSpot. Si no hay token o falla definitivamente, deja el payload
 * completo en los logs (Railway) para recuperarlo después y responde 202.
 * Nunca lanza: el usuario no debe quedar bloqueado.
 */
export async function processLead(lead: Lead, deps: ProcessLeadDeps = {}): Promise<ProcessLeadResult> {
  const logger = deps.logger ?? console;
  const properties = toHubSpotProperties(lead);

  if (!deps.token) {
    logger.log(
      JSON.stringify({
        evento: "lead_sin_hubspot",
        motivo: "Falta HUBSPOT_TOKEN",
        payload: buildUpsertBody(properties),
      }),
    );
    return { status: 202, guardadoEnHubSpot: false };
  }

  const resultado = await upsertContact(properties, {
    token: deps.token,
    fetchImpl: deps.fetchImpl,
    sleep: deps.sleep,
    maxRetries: deps.maxRetries,
    baseDelayMs: deps.baseDelayMs,
  });

  if (resultado.ok) return { status: 200, guardadoEnHubSpot: true };

  logger.error(
    JSON.stringify({
      evento: "lead_hubspot_fallido",
      motivo: resultado.error,
      status: resultado.status,
      intentos: resultado.attempts,
      payload: buildUpsertBody(properties),
    }),
  );
  return { status: 202, guardadoEnHubSpot: false };
}

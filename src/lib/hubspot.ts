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

type Fallo = Extract<UpsertResult, { ok: false }>;
type RespuestaConReintentos = { ok: true; status: number; attempts: number; res: Response } | Fallo;

/**
 * Llama a HubSpot con la política de reintentos común: reintenta en 429, 5xx y errores de
 * red (con espera creciente y `Retry-After`); cualquier otro estado no exitoso es definitivo.
 */
async function pedirConReintentos(
  url: string,
  peticion: { method: "GET" | "POST"; body?: string },
  options: UpsertOptions,
  esExito: (res: Response) => boolean = (res) => res.ok,
): Promise<RespuestaConReintentos> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const sleep = options.sleep ?? defaultSleep;
  const maxRetries = options.maxRetries ?? 2;
  const baseDelayMs = options.baseDelayMs ?? 500;

  let ultimo: Fallo = { ok: false, attempts: 0, error: "sin intentos" };

  for (let intento = 0; intento <= maxRetries; intento++) {
    let espera = baseDelayMs * 2 ** intento;
    try {
      const res = await fetchImpl(url, {
        method: peticion.method,
        headers: {
          Authorization: `Bearer ${options.token}`,
          "Content-Type": "application/json",
        },
        ...(peticion.body !== undefined ? { body: peticion.body } : {}),
        signal: AbortSignal.timeout(10_000),
      });

      if (esExito(res)) {
        return { ok: true, status: res.status, attempts: intento + 1, res };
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

/** Upsert del contacto por email. Reintenta en 429, 5xx y errores de red. */
export async function upsertContact(
  properties: HubSpotProperties,
  options: UpsertOptions,
): Promise<UpsertResult> {
  const r = await pedirConReintentos(
    HUBSPOT_UPSERT_URL,
    { method: "POST", body: JSON.stringify(buildUpsertBody(properties)) },
    options,
    // 207 = respuesta multiestado del batch: algún input falló.
    (res) => res.ok && res.status !== 207,
  );
  if (!r.ok) return r;
  return { ok: true, status: r.status, attempts: r.attempts };
}

export const HUBSPOT_SEARCH_URL = "https://api.hubapi.com/crm/v3/objects/contacts/search";
export const HUBSPOT_CONTACTS_URL = "https://api.hubapi.com/crm/v3/objects/contacts";

/** Propiedades de un contacto tal como las devuelve HubSpot (un valor vacío puede venir `null`). */
export type PropiedadesContacto = Record<string, string | null | undefined>;

export type FiltroBusqueda =
  | { propertyName: string; operator: "EQ" | "GT" | "LT"; value: string }
  | { propertyName: string; operator: "BETWEEN"; value: string; highValue: string }
  | { propertyName: string; operator: "HAS_PROPERTY" | "NOT_HAS_PROPERTY" };

export type BusquedaResult = { ok: true; contactos: PropiedadesContacto[] } | Fallo;

/** Tope de páginas por búsqueda (100 contactos cada una), para no quedar en un lazo. */
const MAX_PAGINAS = 50;

/**
 * Busca contactos con el endpoint de búsqueda de HubSpot y recorre todas las páginas.
 * Cada página usa la misma política de reintentos que el upsert.
 */
export async function buscarContactos(
  consulta: { filtros: FiltroBusqueda[]; propiedades: string[] },
  options: UpsertOptions,
): Promise<BusquedaResult> {
  const contactos: PropiedadesContacto[] = [];
  let after: string | undefined;

  for (let pagina = 0; pagina < MAX_PAGINAS; pagina++) {
    const body = JSON.stringify({
      filterGroups: [{ filters: consulta.filtros }],
      properties: consulta.propiedades,
      limit: 100,
      ...(after !== undefined ? { after } : {}),
    });
    const r = await pedirConReintentos(HUBSPOT_SEARCH_URL, { method: "POST", body }, options);
    if (!r.ok) return r;

    let datos: {
      results?: Array<{ properties?: PropiedadesContacto }>;
      paging?: { next?: { after?: string } };
    };
    try {
      datos = await r.res.json();
    } catch {
      return { ok: false, status: r.status, attempts: r.attempts, error: "HubSpot devolvió una búsqueda ilegible" };
    }

    for (const resultado of datos.results ?? []) {
      if (resultado.properties) contactos.push(resultado.properties);
    }
    after = datos.paging?.next?.after;
    if (!after) break;
  }

  return { ok: true, contactos };
}

export type LecturaResult =
  | { ok: true; encontrado: true; contacto: PropiedadesContacto }
  | { ok: true; encontrado: false }
  | Fallo;

/** Lee un contacto por email (`idProperty=email`). Un 404 es «no existe», no un fallo. */
export async function leerContactoPorEmail(
  email: string,
  propiedades: string[],
  options: UpsertOptions,
): Promise<LecturaResult> {
  const params = new URLSearchParams({ idProperty: "email", properties: propiedades.join(",") });
  const url = `${HUBSPOT_CONTACTS_URL}/${encodeURIComponent(email)}?${params.toString()}`;
  const r = await pedirConReintentos(url, { method: "GET" }, options);
  if (!r.ok) return r.status === 404 ? { ok: true, encontrado: false } : r;

  try {
    const datos = (await r.res.json()) as { properties?: PropiedadesContacto };
    return { ok: true, encontrado: true, contacto: datos.properties ?? {} };
  } catch {
    return { ok: false, status: r.status, attempts: r.attempts, error: "HubSpot devolvió un contacto ilegible" };
  }
}

/** Lee un contacto por su ID de HubSpot (`hs_object_id`). Un 404 es «no existe», no un fallo. */
export async function leerContactoPorId(
  id: string,
  propiedades: string[],
  options: UpsertOptions,
): Promise<LecturaResult> {
  if (!/^\d+$/.test(id)) return { ok: true, encontrado: false };
  const params = new URLSearchParams({ properties: propiedades.join(",") });
  const url = `${HUBSPOT_CONTACTS_URL}/${id}?${params.toString()}`;
  const r = await pedirConReintentos(url, { method: "GET" }, options);
  if (!r.ok) return r.status === 404 ? { ok: true, encontrado: false } : r;

  try {
    const datos = (await r.res.json()) as { properties?: PropiedadesContacto };
    return { ok: true, encontrado: true, contacto: datos.properties ?? {} };
  } catch {
    return { ok: false, status: r.status, attempts: r.attempts, error: "HubSpot devolvió un contacto ilegible" };
  }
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

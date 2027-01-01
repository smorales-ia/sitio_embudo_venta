/**
 * Objeto `configuracion` de GET /api/salud (Spec RF-94). Solo servidor.
 *
 * Dice qué variables del servidor tienen valor (un booleano cada una, nunca el valor) y dos estados leídos con
 * caché de un día: si el webhook de Calendly apunta al propio dominio y está activo, y qué propiedades `iapro_*`
 * de Spec §2.1.1 le faltan al CRM. Las dos lecturas son solo `GET`: salud no crea ni cambia nada afuera. El CRM se
 * lee por su adaptador (Spec RNF-08), así que este archivo no nombra el host de la herramienta ni su variable.
 */
import { urlSitio } from "@/config/publico";
import { crearProveedorCrm } from "@/lib/proveedores/elegir";
import { estadoSalud, leerConfigSupabase, type EstadoSalud } from "@/lib/supabase";

type Entorno = Record<string, string | undefined>;

/** Las 28 propiedades `iapro_*` de Spec §2.1.1, en su orden: 12 del lead, 7 de la cita y 9 del correo. */
export const PROPIEDADES_CRM: readonly string[] = [
  "iapro_rol",
  "iapro_tamano_empresa",
  "iapro_proceso_principal",
  "iapro_plazo",
  "iapro_calificacion",
  "iapro_paso_embudo",
  "iapro_consentimiento_marketing",
  "iapro_fecha_consentimiento",
  "iapro_utm_source",
  "iapro_utm_medium",
  "iapro_utm_campaign",
  "iapro_utm_content",
  "iapro_cita_inicio",
  "iapro_cita_estado",
  "iapro_cita_reservada",
  "iapro_cita_enlace",
  "iapro_cita_reprogramar",
  "iapro_recordatorio_24h",
  "iapro_recordatorio_1h",
  "iapro_email_secuencia",
  "iapro_email_paso",
  "iapro_email_estado",
  "iapro_email_ultimo_envio",
  "iapro_email_ultima_apertura",
  "iapro_email_ultimo_clic",
  "iapro_email_clics",
  "iapro_email_agendo_desde",
  "iapro_interes",
];

export type EstadoWebhookCalendly = "suscrito" | "no_suscrito" | "sin_token" | "no_verificable";
export type EstadoPropiedadesCrm = "completas" | "sin_token" | "no_verificable" | string[];

export interface Configuracion {
  hubspot_token: boolean;
  calendly_token: boolean;
  calendly_webhook_secret: boolean;
  n8n_hmac_secret: boolean;
  brevo_webhook_token: boolean;
  supabase: boolean;
  calendly_webhook: EstadoWebhookCalendly;
  crm_propiedades: EstadoPropiedadesCrm;
}

interface Lectura<T> {
  /** Milisegundos de cuando se hizo la lectura. */
  en: number;
  /** Se guarda la promesa: dos peticiones a la vez comparten la misma lectura. Nunca rechaza. */
  valor: Promise<T>;
}

/** Lecturas guardadas de la salud. Vive en el proceso; las pruebas inyectan la suya. */
export interface CacheSalud {
  calendly?: Lectura<"suscrito" | "no_suscrito" | "no_verificable">;
  crm?: Lectura<"completas" | "no_verificable" | string[]>;
}

export interface DependenciasSalud {
  fetchImpl?: typeof fetch;
  ahora?: () => Date;
  cache?: CacheSalud;
}

/** Una caché vacía. */
export function crearCacheSalud(): CacheSalud {
  return {};
}

/** Caché del proceso: la usa GET /api/salud cuando no se inyecta otra. */
const CACHE_PROCESO = crearCacheSalud();

/** Una lectura sirve hasta 24 h después de hecha, también si dio `no_verificable` (Respuesta RF-94 · P2). */
const DURACION_LECTURA_MS = 24 * 60 * 60 * 1000;

/** Espera máxima de cada llamada, la misma de `supabaseResponde`. */
const ESPERA_MS = 8_000;

const CALENDLY_API = "https://api.calendly.com";

/** La variable tiene un valor que no queda vacío tras quitarle los espacios. El valor no sale de aquí. */
const tieneValor = (env: Entorno, nombre: string): boolean => (env[nombre]?.trim() ?? "") !== "";

/** La lectura guardada si todavía vale; si no, hace una nueva y la guarda. */
function leerConCache<T>(
  anterior: Lectura<T> | undefined,
  ahora: number,
  guardar: (l: Lectura<T>) => void,
  leer: () => Promise<T>,
): Promise<T> {
  if (anterior && ahora - anterior.en >= 0 && ahora - anterior.en < DURACION_LECTURA_MS) return anterior.valor;
  const nueva: Lectura<T> = { en: ahora, valor: leer() };
  guardar(nueva);
  return nueva.valor;
}

/** GET a Calendly con el token; `null` si no responde 2xx, no hay red o el cuerpo no es JSON. */
async function getCalendly(url: string, token: string, fetchImpl: typeof fetch): Promise<unknown> {
  try {
    const res = await fetchImpl(url, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(ESPERA_MS),
    });
    if (!res.ok) return null;
    return (await res.json()) as unknown;
  } catch {
    return null;
  }
}

/**
 * ¿Hay una suscripción activa hacia `POST /api/calendly` del propio dominio? Lee el usuario del token y sus
 * suscripciones (`scope=user`, como `scripts/calendly-suscribir.mjs`). `suscrito` solo con `state: "active"`
 * (Respuesta RF-95 · P2). Solo `GET`.
 */
async function leerWebhookCalendly(
  token: string,
  destino: string,
  fetchImpl: typeof fetch,
): Promise<"suscrito" | "no_suscrito" | "no_verificable"> {
  const yo = (await getCalendly(`${CALENDLY_API}/users/me`, token, fetchImpl)) as {
    resource?: { uri?: unknown; current_organization?: unknown };
  } | null;
  const usuario = yo?.resource?.uri;
  const organizacion = yo?.resource?.current_organization;
  if (typeof usuario !== "string" || typeof organizacion !== "string") return "no_verificable";

  const consulta = new URLSearchParams({ organization: organizacion, user: usuario, scope: "user", count: "100" });
  const lista = (await getCalendly(`${CALENDLY_API}/webhook_subscriptions?${consulta}`, token, fetchImpl)) as {
    collection?: unknown;
  } | null;
  if (!lista || !Array.isArray(lista.collection)) return "no_verificable";

  const activa = lista.collection.some((s: unknown) => {
    const sub = s as { callback_url?: unknown; state?: unknown } | null;
    return sub?.callback_url === destino && sub?.state === "active";
  });
  return activa ? "suscrito" : "no_suscrito";
}

async function estadoWebhookCalendly(
  env: Entorno,
  fetchImpl: typeof fetch,
  ahora: number,
  cache: CacheSalud,
): Promise<EstadoWebhookCalendly> {
  // Sin token se calcula siempre, antes de mirar la caché, y no llama a nada (Respuesta RF-94 · P1).
  const token = env.CALENDLY_TOKEN?.trim() ?? "";
  if (!token) return "sin_token";
  // Sin dirección propia no hay con qué comparar: no es una lectura y no se llama a Calendly.
  const sitio = urlSitio(env);
  if (!sitio) return "no_verificable";
  const destino = `${sitio}/api/calendly`;
  return leerConCache(
    cache.calendly,
    ahora,
    (l) => {
      cache.calendly = l;
    },
    () => leerWebhookCalendly(token, destino, fetchImpl).catch(() => "no_verificable" as const),
  );
}

/** Las de `PROPIEDADES_CRM` que el CRM dice que faltan, en el orden de §2.1.1; nunca un nombre ajeno a la lista. */
async function leerPropiedadesCrm(
  faltantes: () => Promise<string[]>,
): Promise<"completas" | "no_verificable" | string[]> {
  try {
    const dice = new Set(await faltantes());
    const lista = PROPIEDADES_CRM.filter((p) => dice.has(p));
    return lista.length === 0 ? "completas" : lista;
  } catch {
    return "no_verificable";
  }
}

async function estadoPropiedadesCrm(
  env: Entorno,
  fetchImpl: typeof fetch,
  ahora: number,
  cache: CacheSalud,
): Promise<EstadoPropiedadesCrm> {
  // Sin token se calcula siempre, antes de mirar la caché, y no llama al CRM (Respuesta RF-94 · P1).
  if (!tieneValor(env, "HUBSPOT_TOKEN")) return "sin_token";
  // El CRM elegido, por su adaptador. Uno que no lee propiedades (o ninguno) no se puede verificar.
  const crm = crearProveedorCrm(env, { fetchImpl });
  const propiedadesFaltantes = crm?.propiedadesFaltantes?.bind(crm);
  if (!propiedadesFaltantes) return "no_verificable";
  return leerConCache(
    cache.crm,
    ahora,
    (l) => {
      cache.crm = l;
    },
    () => leerPropiedadesCrm(() => propiedadesFaltantes(PROPIEDADES_CRM)),
  );
}

/** El objeto `configuracion` (Spec RF-94): booleanos por variable y los dos estados leídos con caché. */
export async function estadoConfiguracion(env: Entorno, deps: DependenciasSalud = {}): Promise<Configuracion> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const ahora = (deps.ahora ?? (() => new Date()))().getTime();
  const cache = deps.cache ?? CACHE_PROCESO;

  const [calendly_webhook, crm_propiedades] = await Promise.all([
    estadoWebhookCalendly(env, fetchImpl, ahora, cache),
    estadoPropiedadesCrm(env, fetchImpl, ahora, cache),
  ]);

  return {
    hubspot_token: tieneValor(env, "HUBSPOT_TOKEN"),
    calendly_token: tieneValor(env, "CALENDLY_TOKEN"),
    calendly_webhook_secret: tieneValor(env, "CALENDLY_WEBHOOK_SECRET"),
    n8n_hmac_secret: tieneValor(env, "N8N_HMAC_SECRET"),
    brevo_webhook_token: tieneValor(env, "BREVO_WEBHOOK_TOKEN"),
    // El mismo criterio que hoy da `sin_configurar` en la salud (RF-33).
    supabase: leerConfigSupabase(env) !== null,
    calendly_webhook,
    crm_propiedades,
  };
}

export interface RespuestaSalud {
  status: EstadoSalud["status"];
  cuerpo: EstadoSalud["cuerpo"] & { configuracion: Configuracion };
}

/**
 * Respuesta completa de GET /api/salud: el `status` y el cuerpo de `estadoSalud` sin tocarlos (RF-33, RF-92) más
 * `configuracion` (RF-94). La configuración no cambia el `status`.
 */
export async function respuestaSalud(env: Entorno, deps: DependenciasSalud = {}): Promise<RespuestaSalud> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const [salud, configuracion] = await Promise.all([
    estadoSalud(env, fetchImpl),
    estadoConfiguracion(env, { ...deps, fetchImpl }),
  ]);
  return { status: salud.status, cuerpo: { ...salud.cuerpo, configuracion } };
}

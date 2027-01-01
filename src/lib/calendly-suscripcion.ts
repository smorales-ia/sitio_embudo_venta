/**
 * Suscripción del webhook de Calendly al arrancar (Spec RF-95). La app comprueba si ya existe la suscripción hacia su
 * propio `POST /api/calendly` y, si no está, la crea con la misma lógica de `scripts/calendly-suscribir.mjs`
 * (eventos `invitee.created` e `invitee.canceled`, `scope: "user"` y la clave de firma del webhook).
 *
 * - Solo lee y crea: nunca reactiva, edita ni quita una suscripción, aunque apunte a otro dominio o esté desactivada
 *   (Respuestas RF-95 · P1 y P2). La vieja la quita Sergio a mano en Calendly el día que cambie el dominio.
 * - Comprueba de nuevo antes de crear y toma el 409 («ya existe») como bueno: dos instancias no crean dos.
 * - No mira el ambiente (Respuesta RF-95 · P3) ni la caché de la salud (Respuesta INT-1 · P1).
 * - Nunca rechaza y no reintenta: un error queda en el log, sin el token ni el secreto, hasta el siguiente arranque.
 */
import { urlSitio } from "@/config/publico";
import { RUTA_CALENDLY } from "@/lib/calendly-webhook";

export type ResultadoSuscripcionCalendly = "ok" | "creado" | "sin_token" | "sin_dominio" | "error";

export interface OpcionesSuscripcionCalendly {
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  logger?: Pick<Console, "log" | "error">;
}

const API = "https://api.calendly.com";
const RUTA_SUSCRIPCIONES = `${API}/webhook_subscriptions`;
const EVENTOS = ["invitee.created", "invitee.canceled"];
const VARIABLES = ["CALENDLY_TOKEN", "CALENDLY_WEBHOOK_SECRET"] as const;

/** Espera máxima de cada pedido a Calendly. */
const ESPERA_MS = 10_000;
/** Páginas del listado que se recorren como máximo (100 suscripciones por página). */
const MAX_PAGINAS = 10;

type Paso = "leer_usuario" | "listar" | "crear";

/** Falla de un pedido a Calendly: solo el paso y el código, nunca el cuerpo (puede traer el token o el secreto). */
class FalloCalendly extends Error {
  constructor(
    readonly paso: Paso,
    readonly status?: number,
  ) {
    super(`calendly ${paso}`);
  }
}

interface Cuenta {
  usuario: string;
  organizacion: string;
}

const tieneValor = (valor: string | undefined): valor is string => (valor?.trim() ?? "") !== "";

export async function asegurarSuscripcionCalendly(
  opciones: OpcionesSuscripcionCalendly = {},
): Promise<ResultadoSuscripcionCalendly> {
  const env = opciones.env ?? process.env;
  const logger = opciones.logger ?? console;
  const registrar = (canal: "log" | "error", linea: Record<string, unknown>) => {
    try {
      logger[canal](JSON.stringify(linea));
    } catch {
      // Un logger que falla no detiene el arranque.
    }
  };

  const falta = VARIABLES.filter((nombre) => !tieneValor(env[nombre]));
  if (falta.length > 0) {
    registrar("error", { evento: "calendly_webhook_sin_token", falta });
    return "sin_token";
  }
  const sitio = urlSitio(env);
  if (!sitio || !sitio.startsWith("https://")) {
    registrar("error", { evento: "calendly_webhook_sin_dominio" });
    return "sin_dominio";
  }

  const token = String(env.CALENDLY_TOKEN);
  // La clave va tal cual: es la misma que verifica `POST /api/calendly`.
  const secreto = String(env.CALENDLY_WEBHOOK_SECRET);
  const destino = `${sitio}${RUTA_CALENDLY}`;
  const fetchImpl = opciones.fetchImpl ?? globalThis.fetch;
  const encabezados = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

  async function pedir(url: string, paso: Paso, init: RequestInit = {}): Promise<Response> {
    try {
      return await fetchImpl(url, {
        method: "GET",
        ...init,
        headers: encabezados,
        signal: AbortSignal.timeout(ESPERA_MS),
      });
    } catch {
      throw new FalloCalendly(paso);
    }
  }

  async function leerJson(res: Response, paso: Paso): Promise<unknown> {
    if (!res.ok) throw new FalloCalendly(paso, res.status);
    try {
      return (await res.json()) as unknown;
    } catch {
      throw new FalloCalendly(paso, res.status);
    }
  }

  async function leerCuenta(): Promise<Cuenta> {
    const paso = "leer_usuario";
    const res = await pedir(`${API}/users/me`, paso);
    const cuerpo = (await leerJson(res, paso)) as { resource?: { uri?: unknown; current_organization?: unknown } };
    const usuario = cuerpo?.resource?.uri;
    const organizacion = cuerpo?.resource?.current_organization;
    if (typeof usuario !== "string" || typeof organizacion !== "string") throw new FalloCalendly(paso, res.status);
    return { usuario, organizacion };
  }

  /** El `state` de la suscripción hacia `destino` (con cualquier estado), o `undefined` si no hay ninguna. */
  async function buscar(cuenta: Cuenta): Promise<{ estado: string | null } | undefined> {
    const paso = "listar";
    const consulta = new URLSearchParams({
      organization: cuenta.organizacion,
      user: cuenta.usuario,
      scope: "user",
      count: "100",
    });
    let url: string | undefined = `${RUTA_SUSCRIPCIONES}?${consulta}`;
    for (let pagina = 0; url && pagina < MAX_PAGINAS; pagina += 1) {
      const res = await pedir(url, paso);
      const cuerpo = (await leerJson(res, paso)) as { collection?: unknown; pagination?: { next_page?: unknown } };
      if (!Array.isArray(cuerpo?.collection)) throw new FalloCalendly(paso, res.status);
      for (const elemento of cuerpo.collection) {
        const sub = elemento as { callback_url?: unknown; state?: unknown } | null;
        if (sub?.callback_url === destino) return { estado: typeof sub.state === "string" ? sub.state : null };
      }
      const siguiente = cuerpo.pagination?.next_page;
      url = typeof siguiente === "string" && siguiente.startsWith(`${RUTA_SUSCRIPCIONES}?`) ? siguiente : undefined;
    }
    return undefined;
  }

  try {
    const cuenta = await leerCuenta();
    // Se comprueba dos veces: otra instancia pudo crearla entre la primera lectura y el pedido de crear.
    const existente = (await buscar(cuenta)) ?? (await buscar(cuenta));
    if (existente) {
      registrar("log", { evento: "calendly_webhook_ok", estado: existente.estado });
      return "ok";
    }

    const paso = "crear";
    const res = await pedir(RUTA_SUSCRIPCIONES, paso, {
      method: "POST",
      body: JSON.stringify({
        url: destino,
        events: EVENTOS,
        organization: cuenta.organizacion,
        user: cuenta.usuario,
        scope: "user",
        signing_key: secreto,
      }),
    });
    if (res.status === 409) {
      // Calendly ya tiene una suscripción con esta dirección: la creó otra instancia.
      registrar("log", { evento: "calendly_webhook_ok", estado: null, motivo: "ya_existe" });
      return "ok";
    }
    const cuerpo = (await leerJson(res, paso)) as { resource?: { uri?: unknown } };
    const uri = typeof cuerpo?.resource?.uri === "string" ? cuerpo.resource.uri : null;
    registrar("log", { evento: "calendly_webhook_creado", uri });
    return "creado";
  } catch (err) {
    const fallo = err instanceof FalloCalendly ? err : undefined;
    registrar("error", {
      evento: "calendly_webhook_error",
      paso: fallo?.paso ?? "inesperado",
      ...(fallo?.status !== undefined ? { status: fallo.status } : {}),
    });
    return "error";
  }
}

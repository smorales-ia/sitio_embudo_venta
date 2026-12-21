/**
 * Cola de salida del embudo (Spec RF-44 · §6.3). Todo lo que sale hacia el CRM, el correo o las redes queda como una
 * fila de `salidas` en Supabase, idempotente por `clave`.
 * - `correo` y `social`: n8n los pide ya armados a `POST /api/salidas/pendientes`, los entrega con sus credenciales y
 *   confirma en `POST /api/salidas/hecha` (Respuesta RF-43 · P3).
 * - `crm` de tipo `upsert_contacto`: los manda la propia app en esa misma pasada, con el `ProveedorCrm` que recibe
 *   inyectado; el token del CRM no sale del servidor (Respuesta RF-44 · P1). Los de tipo `negocio` y `mover_negocio`
 *   esperan `pendiente` hasta la tanda C (Respuesta RF-44 · P2).
 * Sin dependencias de Next.js ni de una herramienta concreta, para probarla con fetch, reloj y logger simulados.
 */
import { z } from "zod";
import { verificarFirma, type RespuestaRuta } from "@/lib/firma";
import { emailSchema } from "@/lib/lead";
import type { ProveedorCrm } from "@/lib/proveedores/crm";
import { cabecerasSupabase, type LeadRow, type SupabaseConfig } from "@/lib/supabase";

export const RUTA_PENDIENTES_SALIDAS = "/api/salidas/pendientes";
export const RUTA_HECHA_SALIDA = "/api/salidas/hecha";

/** Salidas por pasada y por lectura (Spec RF-44). */
export const MAX_SALIDAS_POR_PASADA = 50;
/** Con este número de intentos la salida deja de entregarse y queda `fallida`. */
export const MAX_INTENTOS = 5;

/** Columnas del lead que la pasada `crm` lee junto a su salida: las que usa `upsertContacto` y la marca de RF-30. */
const COLUMNAS_LEAD_CRM = [
  "email",
  "nombre",
  "telefono",
  "empresa",
  "paso_embudo",
  "calificacion",
  "consentimiento_marketing",
  "fecha_consentimiento",
  "rol",
  "tamano_empresa",
  "proceso_principal",
  "plazo",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "hubspot_sincronizado",
  "hubspot_intento_en",
].join(",");

type Logger = Pick<Console, "log" | "error">;

export type DestinoSalida = "crm" | "correo" | "social";

// ---------------------------------------------------------------------------------------------
// Supabase (PostgREST con fetch): 1 reintento en 429, 5xx y error de red (skill plataforma-datos)
// ---------------------------------------------------------------------------------------------

export interface OpcionesSalidas {
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

export type ResultadoSupabase =
  | { ok: true; status: number; attempts: number; datos: unknown }
  | { ok: false; status?: number; attempts: number; error: string };

const esperaPorDefecto = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const ESPERA_REINTENTO_MS = 300;

/**
 * Una llamada a PostgREST con 1 reintento en 429, 5xx y error de red. `leerDatos` (por defecto, solo en GET) lee el
 * JSON de la respuesta en `datos`: lo usan una función RPC o un PATCH con `return=representation` (Spec RF-47).
 */
export async function pedirSupabase(
  url: string,
  metodo: "GET" | "POST" | "PATCH",
  config: SupabaseConfig,
  opciones: OpcionesSalidas,
  cuerpo?: unknown,
  prefer?: string,
  leerDatos: boolean = metodo === "GET",
): Promise<ResultadoSupabase> {
  const fetchImpl = opciones.fetchImpl ?? fetch;
  const sleep = opciones.sleep ?? esperaPorDefecto;
  const headers: Record<string, string> = { ...cabecerasSupabase(config.key), Accept: "application/json" };
  if (cuerpo !== undefined) headers["Content-Type"] = "application/json";
  if (prefer) headers.Prefer = prefer;

  let ultimo: ResultadoSupabase = { ok: false, attempts: 0, error: "sin intentos" };
  for (let intento = 0; intento <= 1; intento++) {
    try {
      const res = await fetchImpl(url, {
        method: metodo,
        headers,
        ...(cuerpo !== undefined ? { body: JSON.stringify(cuerpo) } : {}),
        signal: AbortSignal.timeout(8_000),
      });
      if (res.ok) {
        const datos = leerDatos ? ((await res.json().catch(() => null)) as unknown) : null;
        return { ok: true, status: res.status, attempts: intento + 1, datos };
      }
      ultimo = { ok: false, status: res.status, attempts: intento + 1, error: `Supabase respondió ${res.status}` };
      if (res.status !== 429 && res.status < 500) return ultimo;
    } catch {
      ultimo = { ok: false, attempts: intento + 1, error: "Error de red con Supabase" };
    }
    if (intento < 1) await sleep(ESPERA_REINTENTO_MS);
  }
  return ultimo;
}

const urlSalidas = (config: SupabaseConfig, filtros: string) => `${config.url}/rest/v1/salidas?${filtros}`;

/** Registra que Supabase no respondió, sin datos personales. */
function supabaseFallido(ruta: string, logger: Logger, r: { status?: number; attempts: number }) {
  logger.error(JSON.stringify({ evento: "salidas_supabase_fallido", ruta, status: r.status ?? null, intentos: r.attempts }));
}

// ---------------------------------------------------------------------------------------------
// Cambios de estado de una salida: siempre condicionados a que siga `pendiente` (idempotentes)
// ---------------------------------------------------------------------------------------------

/** Cuerpo del PATCH que suma un intento fallido; al quinto la salida queda `fallida`. */
export function cuerpoIntentoFallido(intentos: number, error: string): Record<string, unknown> {
  const siguiente = intentos + 1;
  return {
    intentos: siguiente,
    error: error || "sin detalle",
    ...(siguiente >= MAX_INTENTOS ? { estado: "fallida" } : {}),
  };
}

/** Cuerpo del PATCH que marca la salida `hecha` (con el id de la herramienta, si lo hay). */
export function cuerpoHecha(ahora: Date, idExterno?: string): Record<string, unknown> {
  return {
    estado: "hecha",
    hecha_en: ahora.toISOString(),
    ...(idExterno !== undefined ? { id_externo: idExterno } : {}),
  };
}

const filtroPendiente = (id: string) => `id=eq.${encodeURIComponent(id)}&estado=eq.pendiente`;

function marcarHecha(id: string, ahora: Date, idExterno: string | undefined, config: SupabaseConfig, op: OpcionesSalidas) {
  return pedirSupabase(urlSalidas(config, filtroPendiente(id)), "PATCH", config, op, cuerpoHecha(ahora, idExterno));
}

/** Suma un intento solo si nadie lo sumó antes (`intentos=eq.<n>` en el filtro). */
function sumarIntento(id: string, intentos: number, error: string, config: SupabaseConfig, op: OpcionesSalidas) {
  return pedirSupabase(
    urlSalidas(config, `${filtroPendiente(id)}&intentos=eq.${intentos}`),
    "PATCH",
    config,
    op,
    cuerpoIntentoFallido(intentos, error),
  );
}

// ---------------------------------------------------------------------------------------------
// Armado de `correo` y `social` para n8n (solo se validan y filtran las claves de la carga)
// ---------------------------------------------------------------------------------------------

const textoNoVacio = z.string().trim().min(1);

const cargaCorreoSchema = z.object({
  destinatario: emailSchema,
  nombre: z.string().optional(),
  asunto: textoNoVacio,
  html: textoNoVacio,
  texto: textoNoVacio,
  cabeceras: z.record(z.string(), z.string()).optional(),
  etiqueta: z.string().optional(),
});

const cargaSocialSchema = z.object({
  red: z.enum(["instagram", "facebook"]),
  // Va como `objetivo` a la ruta de la API Graph: solo dígitos (y `_` en un comentario de Facebook).
  id: z.string().regex(/^[0-9_]+$/),
  texto: textoNoVacio,
});

const filaSalidaSchema = z.object({
  id: z.string().min(1),
  destino: z.string(),
  tipo: z.string(),
  intentos: z.number().int().min(0),
  carga: z.unknown(),
});

type FilaSalida = z.infer<typeof filaSalidaSchema>;

export interface SalidaCorreo {
  id: string;
  destino: "correo";
  tipo: string;
  destinatario: string;
  nombre: string;
  asunto: string;
  html: string;
  texto: string;
  cabeceras: Record<string, string>;
  etiqueta: string;
}

export interface SalidaSocial {
  id: string;
  destino: "social";
  tipo: string;
  red: "instagram" | "facebook";
  /** id del comentario (respuesta) o del usuario (mensaje directo). */
  objetivo: string;
  texto: string;
}

export type SalidaArmada = SalidaCorreo | SalidaSocial;

/** Arma lo que n8n entrega. Nunca copia otra clave de la carga (p. ej. el celular). */
export function armarSalida(fila: FilaSalida): { ok: true; salida: SalidaArmada } | { ok: false; error: string } {
  if (fila.destino === "correo") {
    const c = cargaCorreoSchema.safeParse(fila.carga);
    if (!c.success) return { ok: false, error: `Carga de correo incompleta: ${camposConError(c.error)}` };
    return {
      ok: true,
      salida: {
        id: fila.id,
        destino: "correo",
        tipo: fila.tipo,
        destinatario: c.data.destinatario,
        nombre: c.data.nombre?.trim() ?? "",
        asunto: c.data.asunto,
        html: c.data.html,
        texto: c.data.texto,
        cabeceras: c.data.cabeceras ?? {},
        etiqueta: c.data.etiqueta?.trim() || fila.tipo,
      },
    };
  }
  if (fila.destino === "social") {
    const s = cargaSocialSchema.safeParse(fila.carga);
    if (!s.success) return { ok: false, error: `Carga de redes incompleta: ${camposConError(s.error)}` };
    return {
      ok: true,
      salida: { id: fila.id, destino: "social", tipo: fila.tipo, red: s.data.red, objetivo: s.data.id, texto: s.data.texto },
    };
  }
  return { ok: false, error: `Destino sin entrega por n8n: ${fila.destino}` };
}

/** Solo los nombres de los campos que fallaron, nunca sus valores. */
const camposConError = (error: z.ZodError) =>
  [...new Set(error.issues.map((i) => i.path.join(".") || "carga"))].join(", ");

// ---------------------------------------------------------------------------------------------
// Pasada `crm` que manda la app (RF-15 + TBD-14)
// ---------------------------------------------------------------------------------------------

const leadCrmSchema = z.record(z.string(), z.union([z.string(), z.boolean(), z.null()]));

const filaCrmSchema = z.object({
  id: z.string().min(1),
  intentos: z.number().int().min(0),
  creado_en: z.string(),
  leads: leadCrmSchema.nullable(),
});

/**
 * «Nace hecha» (Spec RF-44, S2 de la spec): HubSpot ya recibió por RF-15 el cambio que creó la salida, es decir, el
 * lead quedó sincronizado en o después del momento en que nació la salida. Con la marca de un paso anterior, no.
 */
export function naceHecha(lead: LeadRow, creadoEn: string): boolean {
  if (lead.hubspot_sincronizado !== true || typeof lead.hubspot_intento_en !== "string") return false;
  const sincronizado = Date.parse(lead.hubspot_intento_en);
  const creado = Date.parse(creadoEn);
  return Number.isFinite(sincronizado) && Number.isFinite(creado) && sincronizado >= creado;
}

async function pasadaCrm(
  config: SupabaseConfig,
  crm: ProveedorCrm | null,
  ahora: Date,
  op: OpcionesSalidas,
  logger: Logger,
): Promise<void> {
  const ruta = RUTA_PENDIENTES_SALIDAS;
  const lectura = await pedirSupabase(
    urlSalidas(
      config,
      `select=id,tipo,intentos,creado_en,leads(${COLUMNAS_LEAD_CRM})` +
        `&destino=eq.crm&tipo=eq.upsert_contacto&estado=eq.pendiente&intentos=lt.${MAX_INTENTOS}` +
        `&order=creado_en.asc&limit=${MAX_SALIDAS_POR_PASADA}`,
    ),
    "GET",
    config,
    op,
  );
  // Sin la lectura del CRM la pasada sigue: correo y redes igual se entregan; el CRM se reintenta en la próxima.
  if (!lectura.ok) return supabaseFallido(ruta, logger, lectura);

  for (const cruda of Array.isArray(lectura.datos) ? lectura.datos : []) {
    const fila = filaCrmSchema.safeParse(cruda);
    if (!fila.success) continue;
    const { id, intentos, creado_en, leads } = fila.data;

    let r: ResultadoSupabase;
    if (leads && naceHecha(leads, creado_en)) {
      r = await marcarHecha(id, ahora, undefined, config, op);
    } else if (!crm) {
      continue; // CRM en `ninguno` o sin su token: nadie más lo manda, la salida espera pendiente sin gastar intentos.
    } else {
      let error: string | null = null;
      let idExterno = "";
      if (!leads) {
        error = "La salida no tiene lead";
      } else {
        try {
          idExterno = (await crm.upsertContacto(leads)).idExterno;
        } catch (e) {
          error = e instanceof Error ? e.message : "El CRM no guardó el contacto";
        }
      }
      if (error === null) {
        r = await marcarHecha(id, ahora, idExterno, config, op);
      } else {
        const cuerpo = cuerpoIntentoFallido(intentos, error);
        logger.error(
          JSON.stringify({ evento: "salida_fallida", destino: "crm", id, intentos: cuerpo.intentos, estado: cuerpo.estado ?? "pendiente" }),
        );
        r = await sumarIntento(id, intentos, error, config, op);
      }
    }
    if (!r.ok) supabaseFallido(ruta, logger, r);
  }
}

// ---------------------------------------------------------------------------------------------
// POST /api/salidas/pendientes (n8n, firmado)
// ---------------------------------------------------------------------------------------------

export interface RutaSalidasDeps extends OpcionesSalidas {
  cuerpo: string;
  firma: string | null | undefined;
  /** `N8N_HMAC_SECRET`. */
  secreto: string | undefined;
  /** `leerConfigSupabase(process.env)`; `null` o ausente = sin configurar (503). */
  supabase?: SupabaseConfig | null;
  ahora?: Date;
  logger?: Logger;
}

export interface PendientesSalidasDeps extends RutaSalidasDeps {
  /** Adaptador del CRM elegido (`crearProveedorCrm`), o `null` si el CRM está en `ninguno` o le falta su token. */
  crm: ProveedorCrm | null;
}

const fallo = (status: number): RespuestaRuta => ({ status, body: { ok: false } });

function sinConfig(ruta: string, logger: Logger, falta: string): RespuestaRuta {
  logger.error(JSON.stringify({ evento: "salidas_sin_config", ruta, falta }));
  return fallo(503);
}

/** Secreto, firma sobre el cuerpo crudo y Supabase, en ese orden; `null` si todo está. */
function verificarEntrada(deps: RutaSalidasDeps, ruta: string, logger: Logger, ahora: Date): RespuestaRuta | null {
  if (!deps.secreto) return sinConfig(ruta, logger, "N8N_HMAC_SECRET");
  if (!verificarFirma({ cuerpo: deps.cuerpo, firma: deps.firma, secreto: deps.secreto, ahora })) return fallo(401);
  if (!deps.supabase) return sinConfig(ruta, logger, "supabase");
  return null;
}

/**
 * Pasada de n8n cada 10 minutos: devuelve hasta 50 salidas `correo` y `social` pendientes ya armadas (las de carga
 * incompleta suman un intento y no se entregan) y, en la misma pasada, la app manda las salidas `crm` de contacto.
 */
export async function manejarPendientesSalidas(deps: PendientesSalidasDeps): Promise<RespuestaRuta> {
  const logger = deps.logger ?? console;
  const ahora = deps.ahora ?? new Date();
  const ruta = RUTA_PENDIENTES_SALIDAS;
  const rechazo = verificarEntrada(deps, ruta, logger, ahora);
  if (rechazo) return rechazo;
  const config = deps.supabase as SupabaseConfig;
  const op: OpcionesSalidas = { fetchImpl: deps.fetchImpl, sleep: deps.sleep };

  const lectura = await pedirSupabase(
    urlSalidas(
      config,
      "select=id,destino,tipo,intentos,carga" +
        `&estado=eq.pendiente&intentos=lt.${MAX_INTENTOS}&destino=in.(correo,social)` +
        `&order=creado_en.asc&limit=${MAX_SALIDAS_POR_PASADA}`,
    ),
    "GET",
    config,
    op,
  );
  if (!lectura.ok) {
    supabaseFallido(ruta, logger, lectura);
    return fallo(502);
  }

  const salidas: SalidaArmada[] = [];
  for (const cruda of Array.isArray(lectura.datos) ? lectura.datos : []) {
    const fila = filaSalidaSchema.safeParse(cruda);
    if (!fila.success) continue;
    const armada = armarSalida(fila.data);
    if (armada.ok) {
      salidas.push(armada.salida);
      continue;
    }
    const cuerpo = cuerpoIntentoFallido(fila.data.intentos, armada.error);
    logger.error(
      JSON.stringify({
        evento: "salida_fallida",
        destino: fila.data.destino,
        id: fila.data.id,
        intentos: cuerpo.intentos,
        estado: cuerpo.estado ?? "pendiente",
      }),
    );
    const r = await sumarIntento(fila.data.id, fila.data.intentos, armada.error, config, op);
    if (!r.ok) supabaseFallido(ruta, logger, r);
  }

  await pasadaCrm(config, deps.crm, ahora, op, logger);

  return { status: 200, body: { salidas } };
}

// ---------------------------------------------------------------------------------------------
// POST /api/salidas/hecha (n8n, firmado)
// ---------------------------------------------------------------------------------------------

const hechaSchema = z.object({
  id: z.uuid(),
  idExterno: z.string().max(500).optional(),
  error: z
    .string()
    .transform((e) => e.slice(0, 1000))
    .optional(),
});

const estadoSalidaSchema = z.object({
  estado: z.enum(["pendiente", "hecha", "fallida"]),
  intentos: z.number().int().min(0),
});

/**
 * Confirmación de n8n: `{ id, idExterno? }` marca `hecha`; `{ id, error }` suma un intento (al quinto, `fallida`).
 * Una salida que ya no está `pendiente` no cambia (idempotente); un id que no existe responde 404.
 */
export async function manejarHechaSalida(deps: RutaSalidasDeps): Promise<RespuestaRuta> {
  const logger = deps.logger ?? console;
  const ahora = deps.ahora ?? new Date();
  const ruta = RUTA_HECHA_SALIDA;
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
    urlSalidas(config, `select=id,estado,intentos&id=eq.${encodeURIComponent(id)}&limit=1`),
    "GET",
    config,
    op,
  );
  if (!lectura.ok) {
    supabaseFallido(ruta, logger, lectura);
    return fallo(502);
  }
  const fila = Array.isArray(lectura.datos) ? lectura.datos[0] : undefined;
  if (fila === undefined) return fallo(404);
  const salida = estadoSalidaSchema.safeParse(fila);
  if (!salida.success) {
    logger.error(JSON.stringify({ evento: "salidas_supabase_fallido", ruta, motivo: "fila ilegible" }));
    return fallo(502);
  }
  if (salida.data.estado !== "pendiente") return { status: 200, body: { ok: true } };

  let r: ResultadoSupabase;
  if (error !== undefined) {
    const cuerpo = cuerpoIntentoFallido(salida.data.intentos, error);
    logger.error(JSON.stringify({ evento: "salida_fallida", id, intentos: cuerpo.intentos, estado: cuerpo.estado ?? "pendiente" }));
    r = await sumarIntento(id, salida.data.intentos, error, config, op);
  } else {
    r = await marcarHecha(id, ahora, idExterno, config, op);
  }
  if (!r.ok) {
    supabaseFallido(ruta, logger, r);
    return fallo(502);
  }
  return { status: 200, body: { ok: true } };
}

// ---------------------------------------------------------------------------------------------
// Alta idempotente por `clave` (la usan las tandas siguientes)
// ---------------------------------------------------------------------------------------------

export interface NuevaSalida {
  destino: DestinoSalida;
  tipo: string;
  /** Llave única: la misma clave nunca crea dos salidas. */
  clave: string;
  carga: Record<string, unknown>;
  leadId?: string;
}

export type ResultadoEncolar = { ok: true; status: number; attempts: number } | { ok: false; status?: number; attempts: number; error: string };

/** Encola una salida `pendiente`; repetir la misma `clave` no crea otra. Nunca lanza. */
export async function encolarSalida(
  entrada: NuevaSalida,
  config: SupabaseConfig,
  opciones: OpcionesSalidas = {},
): Promise<ResultadoEncolar> {
  const fila = {
    destino: entrada.destino,
    tipo: entrada.tipo,
    clave: entrada.clave,
    carga: entrada.carga,
    ...(entrada.leadId !== undefined ? { lead_id: entrada.leadId } : {}),
  };
  try {
    const r = await pedirSupabase(
      urlSalidas(config, "on_conflict=clave"),
      "POST",
      config,
      opciones,
      fila,
      "resolution=ignore-duplicates,return=minimal",
    );
    if (r.ok) return { ok: true, status: r.status, attempts: r.attempts };
    return r;
  } catch {
    return { ok: false, attempts: 0, error: "No se pudo encolar la salida" };
  }
}

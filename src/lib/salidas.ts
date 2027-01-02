/**
 * Cola de salida del embudo (Spec RF-44 · §6.3). Todo lo que sale hacia el CRM, el correo o las redes queda como una
 * fila de `salidas` en Supabase, idempotente por `clave`.
 * - `correo` y `social`: n8n los pide ya armados a `POST /api/salidas/pendientes`, los entrega con sus credenciales y
 *   confirma en `POST /api/salidas/hecha` (Respuesta RF-43 · P3).
 * - `crm` de tipo `upsert_contacto`, `negocio` y `mover_negocio`: los manda la propia app en esa misma pasada, con el
 *   `ProveedorCrm` que recibe inyectado; el token del CRM no sale del servidor (Respuesta RF-44 · P1). El negocio se
 *   crea en la etapa de su carga y su id queda en `leads.crm_negocio_id` (Spec RF-51). Desde RF-61, el contacto lleva
 *   también su estado de correo, y la salida única `importar_estado_s1` copia una vez el estado de S1 desde el CRM.
 * Sin dependencias de Next.js ni de una herramienta concreta, para probarla con fetch, reloj y logger simulados.
 */
import { z } from "zod";
import { pasadaAvisoImportacionS1 } from "@/lib/avisos";
import { pasadaAvisoAsistencia } from "@/lib/correos/asistencia";
import { pasadaSegmentos } from "@/lib/correos/segmentos";
import { pasadaSecuenciaDiagnostico } from "@/lib/correos/secuencia-diagnostico";
import { pasadaSecuenciaEscritura } from "@/lib/correos/secuencia-escritura";
import { verificarFirma, type RespuestaRuta } from "@/lib/firma";
import { emailSchema } from "@/lib/lead";
import {
  CrmSinPipeline,
  ETAPAS_VENTA,
  ETIQUETA_ETAPA,
  type EtapaVenta,
  type ProveedorCrm,
} from "@/lib/proveedores/crm";
import { cabecerasSupabase, type LeadRow, type SupabaseConfig } from "@/lib/supabase";

export const RUTA_PENDIENTES_SALIDAS = "/api/salidas/pendientes";
export const RUTA_HECHA_SALIDA = "/api/salidas/hecha";

/** Salidas por pasada y por lectura (Spec RF-44). */
export const MAX_SALIDAS_POR_PASADA = 50;
/** Con este número de intentos la salida deja de entregarse y queda `fallida`. */
export const MAX_INTENTOS = 5;

/**
 * Columnas del lead que la pasada `crm` lee junto a su salida: las que usa `upsertContacto` (desde RF-61, también el
 * estado de correo que se copia al CRM), la marca de RF-30 y el negocio ya creado en el CRM (`crm_negocio_id`, RF-51).
 */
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
  "correo_secuencia",
  "correo_paso",
  "correo_estado",
  "correo_ultimo_envio",
  "correo_ultima_apertura",
  "correo_ultimo_clic",
  "correo_clics",
  "correo_agendo_desde",
  "interes",
  "hubspot_sincronizado",
  "hubspot_intento_en",
  "crm_negocio_id",
].join(",");

/** La salida única que copia el estado de S1 desde el CRM (la crea la migración de RF-61). */
export const TIPO_IMPORTAR_S1 = "importar_estado_s1";
const CLAVE_IMPORTAR_S1 = "crm:importar_estado_s1";

/** Tipos de salida `crm` que la app entrega en su pasada (Spec RF-44, RF-51 y RF-61). */
const TIPOS_CRM = ["upsert_contacto", "negocio", "mover_negocio", TIPO_IMPORTAR_S1] as const;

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
  /** `codigo`: el `code` que PostgREST trae en el cuerpo de su error (p. ej. `42703`, columna que no existe), si vino. */
  | { ok: false; status?: number; attempts: number; error: string; codigo?: string };

/** El `code` del cuerpo de un error de PostgREST, o undefined. Nunca lanza ni deja el cuerpo en ninguna parte. */
async function codigoDelError(res: Response): Promise<string | undefined> {
  const cuerpo = (await res.json().catch(() => null)) as unknown;
  const r = z.object({ code: z.string() }).safeParse(cuerpo);
  return r.success ? r.data.code : undefined;
}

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
      if (res.status !== 429 && res.status < 500) {
        const codigo = await codigoDelError(res);
        return codigo === undefined ? ultimo : { ...ultimo, codigo };
      }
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

const leadCrmSchema = z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()]));

const filaCrmSchema = z.object({
  id: z.string().min(1),
  tipo: z.string(),
  intentos: z.number().int().min(0),
  creado_en: z.string(),
  lead_id: z.string().nullable().optional(),
  carga: z.unknown().optional(),
  leads: leadCrmSchema.nullable(),
});

/** Carga de una salida `negocio` o `mover_negocio`: la etapa del pipeline a la que va el negocio (Spec RF-51). */
const cargaEtapaSchema = z.object({ etapa: z.enum(ETAPAS_VENTA) });

/** Mensaje de la salida `mover_negocio` de un lead al que todavía nadie le creó su negocio. */
const SIN_NEGOCIO = "El lead no tiene negocio en el CRM";

/** Id del negocio que el lead ya tiene en el CRM, o `null` si todavía no tiene. */
function negocioDelLead(lead: LeadRow): string | null {
  const id = lead.crm_negocio_id;
  return typeof id === "string" && id !== "" ? id : null;
}

type ResultadoNegocio =
  | { tipo: "hecha"; idExterno: string }
  | { tipo: "error"; error: string }
  /** Configuración ausente en el CRM: la salida espera `pendiente` sin gastar intentos (RN-16 · issue #79). */
  | { tipo: "espera" };

const fallaDelCrm = (e: unknown, porDefecto: string): ResultadoNegocio =>
  e instanceof CrmSinPipeline
    ? { tipo: "espera" }
    : { tipo: "error", error: e instanceof Error ? e.message : porDefecto };

/**
 * Entrega una salida `negocio` o `mover_negocio` (Spec RF-51). El negocio se crea una sola vez: con el id ya guardado en
 * `leads.crm_negocio_id` la salida se cierra sin llamar al CRM, y el id recién creado se guarda **antes** de cerrarla.
 */
async function entregarNegocio(
  salida: { id: string; tipo: string; lead_id?: string | null; carga: unknown; leads: LeadRow | null },
  crm: ProveedorCrm,
  config: SupabaseConfig,
  op: OpcionesSalidas,
  logger: Logger,
): Promise<ResultadoNegocio> {
  const carga = cargaEtapaSchema.safeParse(salida.carga);
  if (!carga.success) return { tipo: "error", error: "La salida no trae una etapa de venta" };
  if (!salida.leads || !salida.lead_id) return { tipo: "error", error: "La salida no tiene lead" };
  const etapa = carga.data.etapa;
  const negocioId = negocioDelLead(salida.leads);

  if (salida.tipo === "mover_negocio") {
    if (negocioId === null) return { tipo: "error", error: SIN_NEGOCIO };
    try {
      await crm.moverNegocio(negocioId, etapa);
    } catch (e) {
      return fallaDelCrm(e, "El CRM no movió el negocio");
    }
    return { tipo: "hecha", idExterno: negocioId };
  }

  // Tipo `negocio`: el lead que ya lo tiene no estrena otro (un negocio repetido en el CRM no se borra solo).
  if (negocioId !== null) return { tipo: "hecha", idExterno: negocioId };
  let idExterno: string;
  try {
    idExterno = (await crm.crearNegocio(salida.leads, etapa)).idExterno;
  } catch (e) {
    return fallaDelCrm(e, "El CRM no creó el negocio");
  }
  // El id queda en el lead antes de cerrar la salida; esta columna no está en la condición del trigger `leads_crm_cambio`,
  // así que guardarla no encola otra salida al CRM. Si Supabase no respondió, el id igual queda en `id_externo`.
  const guardado = await pedirSupabase(
    `${config.url}/rest/v1/leads?id=eq.${encodeURIComponent(salida.lead_id)}&crm_negocio_id=is.null`,
    "PATCH",
    config,
    op,
    { crm_negocio_id: idExterno },
  );
  if (!guardado.ok) {
    supabaseFallido(RUTA_PENDIENTES_SALIDAS, logger, guardado);
    // Rastro para conciliar a mano: el negocio existe en el CRM pero el lead quedó sin su id. Solo ids, nunca el email.
    logger.error(JSON.stringify({ evento: "crm_negocio_sin_guardar", id: salida.id, id_externo: idExterno }));
  }
  return { tipo: "hecha", idExterno };
}

/** Lo que devuelve `importar_estado_s1`: solo cantidades. Otra forma no hace fallar la salida. */
const resumenImportacionSchema = z.object({
  recibidas: z.number().optional(),
  actualizados: z.number().optional(),
  sin_lead: z.number().optional(),
});

/**
 * Entrega la salida `importar_estado_s1` (Spec RF-61 · Respuesta P1): lee del CRM el estado de S1 de cada contacto y
 * se lo pasa a la función de la migración, que lo copia por email a `leads` sin pisar ningún estado. Los emails viajan
 * solo en el cuerpo de la RPC; el log lleva cantidades. Un CRM que no ofrece el estado espera sin gastar intentos.
 */
async function entregarImportacionS1(
  crm: ProveedorCrm,
  config: SupabaseConfig,
  op: OpcionesSalidas,
  logger: Logger,
): Promise<ResultadoNegocio> {
  if (!crm.estadoCorreoS1) return { tipo: "espera" };
  let estados: Awaited<ReturnType<NonNullable<ProveedorCrm["estadoCorreoS1"]>>>;
  try {
    estados = await crm.estadoCorreoS1();
  } catch (e) {
    return { tipo: "error", error: e instanceof Error ? e.message : "El CRM no devolvió el estado de S1" };
  }
  const filas = estados.map((e) => ({
    email: e.email,
    correo_paso: e.paso ?? null,
    correo_estado: e.estado,
    correo_ultimo_envio: e.ultimoEnvio ?? null,
    correo_ultima_apertura: e.ultimaApertura ?? null,
    correo_ultimo_clic: e.ultimoClic ?? null,
    correo_clics: e.clics ?? null,
    correo_agendo_desde: e.agendoDesde ?? null,
    interes: e.interes ?? null,
  }));
  const r = await pedirSupabase(
    `${config.url}/rest/v1/rpc/${TIPO_IMPORTAR_S1}`,
    "POST",
    config,
    op,
    { p_filas: filas },
    undefined,
    true,
  );
  if (!r.ok) return { tipo: "error", error: r.error };
  const resumen = resumenImportacionSchema.safeParse(r.datos);
  logger.log(
    JSON.stringify({ evento: "s1_importado", leidos: filas.length, ...(resumen.success ? resumen.data : {}) }),
  );
  return { tipo: "hecha", idExterno: "" };
}

/**
 * Si la copia del estado de S1 ya está hecha (Spec RF-61): solo con la salida `crm:importar_estado_s1` en `hecha`. Sin
 * su fila (la migración no está aplicada), con otro estado o si Supabase no responde, S1 espera. La usa también la
 * pasada de segmentos (RF-62), que tampoco escribe antes de esa copia.
 */
export async function importacionS1Hecha(config: SupabaseConfig, op: OpcionesSalidas, logger: Logger): Promise<boolean> {
  const lectura = await pedirSupabase(
    urlSalidas(config, `select=estado&clave=eq.${CLAVE_IMPORTAR_S1}&limit=1`),
    "GET",
    config,
    op,
  );
  if (!lectura.ok) {
    supabaseFallido(RUTA_PENDIENTES_SALIDAS, logger, lectura);
    return false;
  }
  const fila = z.object({ estado: z.string() }).safeParse(Array.isArray(lectura.datos) ? lectura.datos[0] : undefined);
  return fila.success && fila.data.estado === "hecha";
}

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
      `select=id,tipo,intentos,creado_en,lead_id,carga,leads(${COLUMNAS_LEAD_CRM})` +
        `&destino=eq.crm&tipo=in.(${TIPOS_CRM.join(",")})&estado=eq.pendiente&intentos=lt.${MAX_INTENTOS}` +
        `&order=creado_en.asc&limit=${MAX_SALIDAS_POR_PASADA}`,
    ),
    "GET",
    config,
    op,
  );
  // Sin la lectura del CRM la pasada sigue: correo y redes igual se entregan; el CRM se reintenta en la próxima.
  if (!lectura.ok) return supabaseFallido(ruta, logger, lectura);

  /** Suma un intento y lo deja en el log, sin el email ni ningún valor de la carga. */
  async function sumarFallo(id: string, intentos: number, error: string): Promise<ResultadoSupabase> {
    const cuerpo = cuerpoIntentoFallido(intentos, error);
    logger.error(
      JSON.stringify({ evento: "salida_fallida", destino: "crm", id, intentos: cuerpo.intentos, estado: cuerpo.estado ?? "pendiente" }),
    );
    return sumarIntento(id, intentos, error, config, op);
  }

  for (const cruda of Array.isArray(lectura.datos) ? lectura.datos : []) {
    const fila = filaCrmSchema.safeParse(cruda);
    if (!fila.success) continue;
    const { id, tipo, intentos, creado_en, lead_id, carga, leads } = fila.data;

    let r: ResultadoSupabase;
    if (tipo === TIPO_IMPORTAR_S1) {
      // RF-61: la copia del estado de S1, una sola vez. Sin CRM (o sin su lectura) espera sin gastar intentos.
      if (!crm) continue;
      const resultado = await entregarImportacionS1(crm, config, op, logger);
      if (resultado.tipo === "espera") continue;
      r =
        resultado.tipo === "hecha"
          ? await marcarHecha(id, ahora, undefined, config, op)
          : await sumarFallo(id, intentos, resultado.error);
    } else if (tipo !== "upsert_contacto") {
      // `negocio` y `mover_negocio` (Spec RF-51): nunca nacen hechas, las manda la app con su ProveedorCrm.
      if (!crm) continue; // CRM en `ninguno` o sin su token: la salida espera pendiente sin gastar intentos.
      const resultado = await entregarNegocio({ id, tipo, lead_id, carga, leads }, crm, config, op, logger);
      if (resultado.tipo === "espera") {
        // El pipeline o la etapa todavía no existen en el CRM (los crea el responsable): se reintenta en otra pasada.
        logger.error(JSON.stringify({ evento: "crm_sin_pipeline", destino: "crm", id, tipo }));
        continue;
      }
      r =
        resultado.tipo === "hecha"
          ? await marcarHecha(id, ahora, resultado.idExterno, config, op)
          : await sumarFallo(id, intentos, resultado.error);
    } else if (leads && naceHecha(leads, creado_en)) {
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
      r = error === null ? await marcarHecha(id, ahora, idExterno, config, op) : await sumarFallo(id, intentos, error);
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
  /**
   * Dirección pública del sitio (`urlSitio()`), para los enlaces de los correos de la secuencia SE (Spec RF-53).
   * Sin ella la cola sigue igual y la secuencia espera a la pasada siguiente.
   */
  sitio?: string;
  /**
   * `EMAIL_AVISOS_DUENO`, destinatario de los avisos al dueño: el de asistencia (Spec RF-63) y el de la importación
   * de S1 detenida (RF-96), que sí lee aunque falte. Sin él la pasada del aviso de asistencia no lee nada y
   * lo deja en los logs. Su valor nunca va a un log.
   */
  emailDueno?: string;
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

  // El aviso al dueño si la copia del estado de S1 se rindió (Spec RF-96): va justo después de la pasada `crm`, que es
  // la que pudo dejarla `fallida` en esta misma pasada. No necesita `sitio`: el aviso no lleva enlaces. Falle o no, la
  // respuesta de la ruta no cambia.
  await pasadaAvisoImportacionS1({
    supabase: config,
    emailDueno: deps.emailDueno,
    fetchImpl: deps.fetchImpl,
    sleep: deps.sleep,
    logger,
  });

  // Se mira después de la pasada `crm`, que pudo hacer ahora la copia del estado de S1 (RF-61). Sin esa copia, ni el
  // segmento ni la S1 deciden nada: nadie pierde su paso en la secuencia.
  const importada = await importacionS1Hecha(config, op, logger);

  // El segmento de correo de cada lead (Spec RF-62 · RN-24) se decide antes que el correo, y no necesita la dirección
  // del sitio: aunque las secuencias esperen, el segmento no.
  await pasadaSegmentos({
    supabase: config,
    ahora,
    fetchImpl: deps.fetchImpl,
    sleep: deps.sleep,
    logger,
    importacionS1Hecha: importada,
  });

  // Secuencias SE de la oferta `escritura` (Spec RF-53) y S1 del Diagnóstico (RF-61): la app decide y arma, y el correo
  // sale por esta misma cola en la pasada siguiente. Sin la dirección del sitio no se pueden firmar los enlaces: la
  // cola sigue, las secuencias esperan.
  if (deps.sitio && deps.secreto) {
    const secuencia = {
      supabase: config,
      sitio: deps.sitio,
      secreto: deps.secreto,
      ahora,
      fetchImpl: deps.fetchImpl,
      sleep: deps.sleep,
      logger,
    };
    await pasadaSecuenciaEscritura(secuencia);
    // S1 decide solo con el estado ya copiado desde el CRM (la misma comprobación de arriba).
    await pasadaSecuenciaDiagnostico({ ...secuencia, importacionS1Hecha: importada });
    // El aviso al dueño de cada reunión del Diagnóstico que terminó (Spec RF-63): sus botones también van firmados.
    await pasadaAvisoAsistencia({ ...secuencia, emailDueno: deps.emailDueno });
  } else {
    logger.error(JSON.stringify({ evento: "secuencia_sin_config", falta: "sitio" }));
  }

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

/**
 * Encola el movimiento del negocio de un lead a otra etapa del pipeline (Spec RF-51). La clave se puede recalcular
 * (`mover_negocio:<lead>:<etapa>`), así que pedir dos veces la misma etapa no mueve el negocio dos veces. Una etapa que
 * no es etapa del pipeline (`calificado`, RN-18) no encola nada: no hay negocio que mover. Nunca lanza.
 * Con `cita` (el id externo de la cita que lo provoca, #173) la clave es `mover_negocio:<lead>:<etapa>:<cita>`: cada
 * ciclo de cancelar y reagendar mueve el negocio de nuevo, y el mismo aviso repetido no encola dos veces.
 */
export async function encolarMoverNegocio(
  entrada: { leadId: string; etapa: EtapaVenta; cita?: string },
  config: SupabaseConfig,
  opciones: OpcionesSalidas = {},
): Promise<ResultadoEncolar> {
  // `attempts: 0` dice que no se llamó a Supabase: no había nada que encolar.
  if (!ETIQUETA_ETAPA[entrada.etapa]) return { ok: true, status: 200, attempts: 0 };
  return encolarSalida(
    {
      destino: "crm",
      tipo: "mover_negocio",
      clave: `mover_negocio:${entrada.leadId}:${entrada.etapa}${entrada.cita ? `:${entrada.cita}` : ""}`,
      carga: { etapa: entrada.etapa },
      leadId: entrada.leadId,
    },
    config,
    opciones,
  );
}

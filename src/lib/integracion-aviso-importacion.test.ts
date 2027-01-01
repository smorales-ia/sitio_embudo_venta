import * as crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { avisoImportacionS1 } from "@/content/email-campana";
import { PROCESOS, TAMANOS } from "@/lib/lead";
import { firmar, mensajeBrevoSalida } from "../../n8n/codigo/salidas.mjs";

// INT-1 · integración de la tanda D (Spec RF-96): la copia del estado de S1 que se rinde, el aviso al dueño, su entrega
// por la cola, lo que Brevo avisa de él y los pasos para reintentar, por las rutas reales. Supabase es un modelo en
// memoria (de la API, de las dos RPC y de los dos triggers de `leads`, con sus columnas leídas de la migración) y
// HubSpot, `fetch`, el reloj y el logger son dobles: nunca red real. Los secretos se generan en cada corrida y los
// datos son inventados.

const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");

const MIGRACION_CAMPANA = "supabase/migrations/20261230120000_campana_segmentos.sql";

const SB_URL = "https://abcdefghijklmnopqrst.supabase.co";
const HS_URL = "https://api.hubapi.com";
const SITIO = "https://sitio-prueba.cl";
const secreto = () => crypto.randomBytes(24).toString("base64url");
const HUBSPOT_TOKEN = secreto();
const N8N_SECRETO = secreto();
const BREVO_TOKEN = secreto();
const SUPABASE_KEY = `sb_secret_${secreto()}`;
const DUENO = "dueno@ejemplo.cl";

const MINUTO = 60_000;
const HORA = 60 * MINUTO;
/** P(1): martes 5-ene-2027, 10:00 en Chile. */
const AHORA = Date.parse("2027-01-05T13:00:00.000Z");
const iso = (ms: number) => new Date(ms).toISOString();

/** El error que deja `estadoCorreoS1` con un 401, que no se reintenta (dato de la prueba, no un texto de la interfaz). */
const MOTIVO = "HubSpot no devolvió el estado de S1 (estado 401, 1 intentos)";

type Fila = Record<string, unknown>;
interface Llamada {
  metodo: string;
  url: string;
  cuerpo: unknown;
}
interface Salida extends Fila {
  id: string;
  destino: string;
  tipo: string;
  destinatario: string;
  nombre: string;
  asunto: string;
  html: string;
  texto: string;
  cabeceras: Record<string, string>;
  etiqueta: string;
}

// ---------------------------------------------------------------------------------------------
// La migración: las listas de columnas de los triggers salen del archivo, no se copian a mano
// ---------------------------------------------------------------------------------------------

function columnasDelTrigger(nombre: string): string[] {
  const sql = leer(MIGRACION_CAMPANA);
  const definiciones = sql.match(new RegExp(`create trigger ${nombre}\\b[\\s\\S]*?execute function`, "g"));
  if (!definiciones) throw new Error(`${MIGRACION_CAMPANA} no define el trigger ${nombre}`);
  const columnas = [...definiciones[definiciones.length - 1].matchAll(/old\.(\w+) is distinct from new\.\1/g)].map((m) => m[1]);
  if (columnas.length === 0) throw new Error(`el trigger ${nombre} no tiene columnas`);
  return columnas;
}

function columnasNuevas(tabla: string): string[] {
  const bloque = new RegExp(`alter table public\\.${tabla}\\s+add column[\\s\\S]*?;`).exec(leer(MIGRACION_CAMPANA));
  if (!bloque) throw new Error(`la migración no suma columnas a ${tabla}`);
  return [...bloque[0].matchAll(/add column if not exists (\w+)/g)].map((m) => m[1]);
}

// ---------------------------------------------------------------------------------------------
// Supabase en memoria
// ---------------------------------------------------------------------------------------------

const bd: Record<"leads" | "citas" | "salidas" | "correo_eventos" | "lead_eventos", Fila[]> = {
  leads: [],
  citas: [],
  salidas: [],
  correo_eventos: [],
  lead_eventos: [],
};
const llamadas: Llamada[] = [];
const fallosDelModelo: string[] = [];
let supabaseCaido = false;
/** C7: 503 solo a las altas del aviso. */
let altasDelAvisoCaidas = false;
let hubspotCaido = true;
let contador = 0;
let microsegundos = 0;

const uuid = () => `22222222-0000-4000-8000-${String(++contador).padStart(12, "0")}`;
const RESERVADOS = new Set(["select", "order", "limit", "offset", "on_conflict"]);

/** Separa por comas de primer nivel (las de `in.(a,b)`, `and(...)` y `leads(a,b)` no cuentan). */
function dividirNivel(texto: string): string[] {
  const partes: string[] = [];
  let profundidad = 0;
  let actual = "";
  for (const c of texto) {
    if (c === "(") profundidad++;
    if (c === ")") profundidad--;
    if (c === "," && profundidad === 0) {
      partes.push(actual);
      actual = "";
    } else actual += c;
  }
  partes.push(actual);
  return partes;
}

const quitarParentesis = (grupo: string) => grupo.replace(/^\(/, "").replace(/\)$/, "");

function comparar(actual: unknown, texto: string): number {
  if (typeof actual === "number") return actual - Number(texto);
  return Date.parse(String(actual)) - Date.parse(texto);
}

function cumpleFiltro(fila: Fila, columna: string, valor: string): boolean {
  const actual = fila[columna];
  if (valor === "is.null") return actual === null || actual === undefined;
  if (valor === "is.true") return actual === true;
  if (actual === null || actual === undefined) return false;
  if (valor.startsWith("eq.")) return String(actual) === valor.slice(3);
  if (valor.startsWith("neq.")) return String(actual) !== valor.slice(4);
  if (valor.startsWith("in.(")) return valor.slice(4, -1).split(",").includes(String(actual));
  if (valor.startsWith("gte.")) return comparar(actual, valor.slice(4)) >= 0;
  if (valor.startsWith("lte.")) return comparar(actual, valor.slice(4)) <= 0;
  if (valor.startsWith("gt.")) return comparar(actual, valor.slice(3)) > 0;
  if (valor.startsWith("lt.")) return comparar(actual, valor.slice(3)) < 0;
  throw new Error(`filtro no modelado: ${columna}=${valor}`);
}

function evaluarTermino(fila: Fila, termino: string): boolean {
  const grupo = /^(and|or)(\([\s\S]*\))$/.exec(termino);
  if (grupo) {
    const resultados = dividirNivel(quitarParentesis(grupo[2])).map((t) => evaluarTermino(fila, t));
    return grupo[1] === "and" ? resultados.every(Boolean) : resultados.some(Boolean);
  }
  const punto = termino.indexOf(".");
  return cumpleFiltro(fila, termino.slice(0, punto), termino.slice(punto + 1));
}

function cumple(fila: Fila, u: URL): boolean {
  return [...u.searchParams].every(([columna, valor]) => {
    if (RESERVADOS.has(columna) || columna.includes(".")) return true; // `citas.estado=…` filtra el incrustado, no la fila
    if (columna === "or" || columna === "and") {
      const resultados = dividirNivel(quitarParentesis(valor)).map((t) => evaluarTermino(fila, t));
      return columna === "or" ? resultados.some(Boolean) : resultados.every(Boolean);
    }
    return cumpleFiltro(fila, columna, valor);
  });
}

function proyectar(fila: Fila, select: string | null): Fila {
  if (!select || select === "*") return { ...fila };
  const salida: Fila = {};
  for (const item of dividirNivel(select).map((i) => i.trim())) {
    const incrustado = /^(\w+)\(([\s\S]*)\)$/.exec(item);
    if (!incrustado) {
      salida[item] = fila[item] ?? null;
      continue;
    }
    const [, nombre, columnas] = incrustado;
    if (nombre === "leads") {
      const lead = bd.leads.find((l) => l.id === fila.lead_id);
      salida.leads = lead ? proyectar(lead, columnas) : null;
    } else {
      salida[nombre] = bd[nombre as keyof typeof bd].filter((f) => f.lead_id === fila.id).map((f) => proyectar(f, columnas));
    }
  }
  return salida;
}

const distinto = (antes: unknown, despues: unknown) => (antes ?? null) !== (despues ?? null);

/** Escribe en `leads` y simula los triggers `leads_crm_cambio` y `leads_evento_cambio` de la migración. */
function escribirLead(fila: Fila, cambios: Fila) {
  const antes = { ...fila };
  Object.assign(fila, cambios);
  const cambio = (columnas: string[]) => columnas.some((c) => distinto(antes[c], fila[c]));
  if (cambio(columnasDelTrigger("leads_evento_cambio"))) {
    bd.lead_eventos.push({
      id: uuid(),
      lead_id: fila.id,
      paso_embudo: fila.paso_embudo ?? null,
      calificacion: fila.calificacion ?? null,
      etapa_venta: fila.etapa_venta ?? null,
      oferta: fila.oferta ?? null,
      correo_secuencia: fila.correo_secuencia ?? null,
      creado_en: new Date().toISOString(),
    });
  }
  if (cambio(columnasDelTrigger("leads_crm_cambio"))) {
    nuevaSalida({
      destino: "crm",
      tipo: "upsert_contacto",
      lead_id: fila.id,
      clave: `crm:${String(fila.id)}:${Date.now() * 1000 + ++microsegundos}`,
      carga: {},
    });
  }
}

function nuevaSalida(entrada: Fila) {
  bd.salidas.push({
    id: uuid(),
    estado: "pendiente",
    intentos: 0,
    error: null,
    hecha_en: null,
    id_externo: null,
    lead_id: null,
    carga: {},
    creado_en: new Date().toISOString(),
    ...entrada,
  });
}

/** Lo que hace `importar_estado_s1` (RF-61): copia por email sin pisar ningún estado de correo. */
function importarEstadoS1(filas: Fila[]) {
  let actualizados = 0;
  let sinLead = 0;
  for (const f of filas) {
    const lead = bd.leads.find((l) => String(l.email).toLowerCase() === String(f.email).toLowerCase());
    if (!lead) {
      sinLead++;
      continue;
    }
    if ((lead.correo_secuencia ?? null) !== null || (lead.correo_estado ?? null) !== null) continue;
    const columnas = Object.fromEntries(Object.entries(f).filter(([clave]) => clave !== "email"));
    const retira = f.correo_estado === "baja" || f.correo_estado === "queja";
    escribirLead(lead, { ...columnas, correo_secuencia: "s1", ...(retira ? { consentimiento_marketing: false } : {}) });
    actualizados++;
  }
  return { recibidas: filas.length, actualizados, sin_lead: sinLead };
}

function supabase(metodo: string, u: URL, cuerpo: unknown, prefer: string): Response {
  if (supabaseCaido) return new Response("caído", { status: 500 });
  const ruta = u.pathname.replace("/rest/v1/", "");

  if (ruta === "rpc/lead_correo_por_email" && metodo === "POST") {
    const p = String((cuerpo as Fila).p_email ?? "").toLowerCase();
    return Response.json(bd.leads.filter((l) => String(l.email).toLowerCase() === p).map((l) => ({ ...l })));
  }
  if (ruta === "rpc/importar_estado_s1" && metodo === "POST") {
    return Response.json(importarEstadoS1((cuerpo as { p_filas: Fila[] }).p_filas));
  }

  if (!(ruta in bd)) throw new Error(`ruta no modelada: ${metodo} ${ruta}`);
  const tabla = bd[ruta as keyof typeof bd];

  if (metodo === "POST") {
    const entrada = cuerpo as Fila;
    if (altasDelAvisoCaidas && ruta === "salidas" && entrada.tipo === "aviso_importacion_s1") {
      return new Response("caído", { status: 503 });
    }
    const conflicto = u.searchParams.get("on_conflict");
    if (conflicto && tabla.some((f) => f[conflicto] === entrada[conflicto])) return new Response(null, { status: 201 });
    if (ruta === "salidas") nuevaSalida(entrada);
    else if (ruta === "correo_eventos") tabla.push({ id: uuid(), creado_en: new Date().toISOString(), ...entrada });
    // `lead_eventos` solo tiene `select` para service_role: lo escribe el trigger.
    else return new Response("sin permiso", { status: 403 });
    return new Response(null, { status: 201 });
  }

  if (metodo === "PATCH") {
    const cambiadas = tabla.filter((f) => cumple(f, u));
    for (const fila of cambiadas) {
      if (ruta === "leads") escribirLead(fila, cuerpo as Fila);
      else Object.assign(fila, cuerpo);
    }
    if (prefer.includes("return=representation")) {
      return Response.json(cambiadas.map((f) => proyectar(f, u.searchParams.get("select"))));
    }
    return new Response(null, { status: 204 });
  }

  if (metodo === "GET") {
    let filas = tabla.filter((f) => cumple(f, u));
    const orden = u.searchParams.get("order");
    if (orden) {
      const [columna, sentido] = orden.split(",")[0].split(".");
      const signo = sentido === "desc" ? -1 : 1;
      filas = [...filas].sort((a, b) => (Date.parse(String(a[columna])) - Date.parse(String(b[columna]))) * signo);
    }
    const desde = Number(u.searchParams.get("offset") ?? 0);
    const limite = Number(u.searchParams.get("limit") ?? filas.length);
    return Response.json(filas.slice(desde, desde + limite).map((f) => proyectar(f, u.searchParams.get("select"))));
  }
  throw new Error(`método no modelado: ${metodo} ${ruta}`);
}

// ---------------------------------------------------------------------------------------------
// HubSpot simulado: la búsqueda responde 401 mientras esté caído (no se reintenta) y, si no, sin contactos
// ---------------------------------------------------------------------------------------------

function hubspot(metodo: string, u: URL): Response {
  if (metodo === "POST" && u.pathname === "/crm/v3/objects/contacts/search") {
    return hubspotCaido ? new Response("no autorizado", { status: 401 }) : Response.json({ results: [] });
  }
  if (metodo === "POST" && u.pathname === "/crm/v3/objects/contacts/batch/upsert") {
    return Response.json({ status: "COMPLETE" });
  }
  // La copia de un `upsert_contacto` (la encola el trigger cuando S1 escribe en el lead) lee el contacto después de
  // escribirlo, para quedarse con su id: `upsertContacto` cierra con `idContactoPorEmail` (`hubspot-crm.ts:302`).
  // Sin esta rama caen C4 y C7 con «HubSpot no modelado: GET /crm/v3/objects/contacts/…», así que no está muerta.
  if (metodo === "GET" && u.pathname.startsWith("/crm/v3/objects/contacts/")) {
    return Response.json({ properties: { hs_object_id: "500" } });
  }
  throw new Error(`HubSpot no modelado: ${metodo} ${u.pathname}`);
}

async function fetchSimulado(entrada: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = String(entrada);
  const metodo = init?.method ?? "GET";
  const headers = { ...(init?.headers as Record<string, string> | undefined) };
  const cuerpo = typeof init?.body === "string" && init.body !== "" ? (JSON.parse(init.body) as unknown) : undefined;
  llamadas.push({ metodo, url, cuerpo });
  try {
    if (url.startsWith(`${SB_URL}/rest/v1/`)) return supabase(metodo, new URL(url), cuerpo, headers.Prefer ?? "");
    if (url.startsWith(`${HS_URL}/`)) return hubspot(metodo, new URL(url));
    throw new Error(`llamada a un host no simulado: ${url}`);
  } catch (e) {
    fallosDelModelo.push(e instanceof Error ? e.message : String(e));
    throw e;
  }
}

// ---------------------------------------------------------------------------------------------
// Ambiente, semilla y rutas
// ---------------------------------------------------------------------------------------------

const logSpy = vi.spyOn(console, "log");
const errSpy = vi.spyOn(console, "error");

beforeAll(() => {
  logSpy.mockImplementation(() => {});
  errSpy.mockImplementation(() => {});
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubGlobal("fetch", vi.fn(fetchSimulado));
});

beforeEach(() => {
  sembrar();
  logSpy.mockClear();
  errSpy.mockClear();
});

afterEach(() => {
  expect(fallosDelModelo).toEqual([]);
  // Los secretos viajan solo en las cabeceras (`apikey`, `Authorization`), que el doble no guarda: si alguna vez uno
  // se colara a la URL o al cuerpo —un query param, un campo de la carga— quedaría registrado y esto lo caza.
  // Vale para todos los casos, porque cubre cada llamada que la pasada hizo.
  const expuestos = llamadas.filter((l) =>
    [HUBSPOT_TOKEN, N8N_SECRETO, BREVO_TOKEN, SUPABASE_KEY].some(
      (s) => l.url.includes(s) || JSON.stringify(l.cuerpo ?? null).includes(s),
    ),
  );
  expect(expuestos.map((l) => `${l.metodo} ${l.url.split("?")[0]}`)).toEqual([]);
});

afterAll(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  logSpy.mockRestore();
  errSpy.mockRestore();
});

const ANA = "00000000-0000-4000-8000-000000000001";

const COLUMNAS_CORREO_PREVIAS = [
  "correo_secuencia",
  "correo_paso",
  "correo_estado",
  "correo_ultimo_envio",
  "correo_ultimo_clic",
  "correo_clics",
  "correo_agendo_desde",
  "interes",
];

/** Un lead («Ana», creada 3 horas antes de P(1)) y la salida única que crea la migración. */
function sembrar() {
  for (const tabla of Object.values(bd)) tabla.length = 0;
  llamadas.length = 0;
  fallosDelModelo.length = 0;
  supabaseCaido = false;
  altasDelAvisoCaidas = false;
  hubspotCaido = true;
  vi.unstubAllEnvs();
  vi.stubEnv("SUPABASE_URL", SB_URL);
  vi.stubEnv("SUPABASE_SECRET_KEY", SUPABASE_KEY);
  vi.stubEnv("N8N_HMAC_SECRET", N8N_SECRETO);
  vi.stubEnv("BREVO_WEBHOOK_TOKEN", BREVO_TOKEN);
  vi.stubEnv("HUBSPOT_TOKEN", HUBSPOT_TOKEN);
  vi.stubEnv("CRM_PROVEEDOR", "hubspot");
  vi.stubEnv("SITIO_URL", SITIO);
  vi.stubEnv("EMAIL_AVISOS_DUENO", DUENO);
  const creado = iso(AHORA - 3 * HORA);
  vi.setSystemTime(AHORA);

  bd.leads.push({
    id: ANA,
    nombre: "Ana Prueba",
    email: "ana@ejemplo.cl",
    telefono: "+56900000000",
    oferta: "diagnostico",
    calificacion: "califica",
    consentimiento_marketing: true,
    proceso_principal: PROCESOS[0],
    tamano_empresa: TAMANOS[0],
    paso_embudo: "agenda",
    etapa_venta: null,
    empresa: null,
    crm_negocio_id: null,
    hubspot_sincronizado: true,
    hubspot_intento_en: creado,
    creado_en: creado,
    ...Object.fromEntries(COLUMNAS_CORREO_PREVIAS.map((c) => [c, null])),
    ...Object.fromEntries(columnasNuevas("leads").map((c) => [c, null])),
  });
  bd.lead_eventos.push({
    id: uuid(),
    lead_id: ANA,
    oferta: "diagnostico",
    paso_embudo: "agenda",
    calificacion: "califica",
    correo_secuencia: null,
    creado_en: creado,
  });
  nuevaSalida({ destino: "crm", tipo: "importar_estado_s1", clave: "crm:importar_estado_s1" });
}

const ana = () => bd.leads.find((l) => l.id === ANA) as Fila;
const importacion = () => bd.salidas.find((s) => s.clave === "crm:importar_estado_s1") as Fila;
const claveDelAviso = () => `aviso_importacion_s1:${String(importacion().id)}`;
const avisos = () => bd.salidas.filter((s) => s.tipo === "aviso_importacion_s1");
const salidasSecuencia = () => bd.salidas.filter((s) => String(s.clave).startsWith("secuencia:"));
const altasDelAviso = () =>
  llamadas.filter(
    (l) =>
      l.metodo === "POST" &&
      l.url === `${SB_URL}/rest/v1/salidas?on_conflict=clave` &&
      (l.cuerpo as Fila).tipo === "aviso_importacion_s1",
  );
const busquedas = () => llamadas.filter((l) => l.url === `${HS_URL}/crm/v3/objects/contacts/search`);
const delAviso = (salidas: Salida[]) => salidas.filter((s) => s.tipo === "aviso_importacion_s1");

const lineasDe = (espia: typeof logSpy) =>
  espia.mock.calls.map((args) => args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" "));
const lineas = () => [...lineasDe(logSpy), ...lineasDe(errSpy)];
const logs = () => lineas().join("\n");

async function rutas() {
  return {
    pendientes: await import("@/app/api/salidas/pendientes/route"),
    hecha: await import("@/app/api/salidas/hecha/route"),
    brevo: await import("@/app/api/email/brevo/route"),
  };
}

const cabeceraFirma = (cuerpo: string, clave: string) => ({
  "x-iapro-firma": firmar(crypto, cuerpo, clave, Date.now()),
});

/** `clave` nula = sin el encabezado de firma. */
async function postPendientes(clave: string | null = N8N_SECRETO) {
  const r = await rutas();
  return r.pendientes.POST(
    new Request("http://localhost/api/salidas/pendientes", {
      method: "POST",
      body: "",
      headers: clave === null ? undefined : cabeceraFirma("", clave),
    }),
  );
}

async function postHecha(datos: Fila, clave = N8N_SECRETO) {
  const r = await rutas();
  const cuerpo = JSON.stringify(datos);
  return r.hecha.POST(
    new Request("http://localhost/api/salidas/hecha", { method: "POST", body: cuerpo, headers: cabeceraFirma(cuerpo, clave) }),
  );
}

const momento = (n: number) => AHORA + (n - 1) * 10 * MINUTO;

/** Una pasada firmada en el momento de P(n), sin confirmar nada. */
async function pedir(n: number): Promise<Salida[]> {
  vi.setSystemTime(momento(n));
  const res = await postPendientes();
  expect(res.status).toBe(200);
  return ((await res.json()) as { salidas: Salida[] }).salidas;
}

let envios = 0;
async function confirmar(salidas: Salida[]) {
  for (const salida of salidas.filter((s) => s.destino === "correo")) {
    expect((await postHecha({ id: salida.id, idExterno: `brevo-${++envios}` })).status).toBe(200);
  }
}

/** P(n): la pasada firmada y la confirmación de cada correo que devolvió. */
async function P(n: number): Promise<Salida[]> {
  const salidas = await pedir(n);
  await confirmar(salidas);
  return salidas;
}

/** P(desde) … P(hasta); devuelve lo que entregó cada una. */
async function pasadas(desde: number, hasta: number) {
  const entregadas: Salida[][] = [];
  for (let n = desde; n <= hasta; n++) entregadas.push(await P(n));
  return entregadas;
}

/** El estado final de C1 (P(1) a P(8) con HubSpot caído). */
const estadoTrasC1 = () => pasadas(1, 8);

/** «La línea de Sergio»: se lee del correo, no se copia, y se escribe en la fila de su clave. */
function aplicarLineaDeSergio() {
  const texto = String((avisos()[0].carga as Fila).texto);
  const linea = texto.split("\n").find((l) => l.startsWith("update public.salidas")) ?? "";
  const valores = /set estado = '([^']+)', intentos = (\d+) where clave = '([^']+)';/.exec(linea);
  expect(valores).not.toBeNull();
  const [, estado, intentos, clave] = valores as RegExpExecArray;
  const fila = bd.salidas.find((s) => s.clave === clave) as Fila;
  expect(fila).toBeDefined();
  Object.assign(fila, { estado, intentos: Number(intentos) });
  return { estado, intentos: Number(intentos), clave };
}

/** El único destinatario posible del aviso es el dueño. */
function avisosSoloAlDueno() {
  for (const aviso of avisos()) expect((aviso.carga as Fila).destinatario).toBe(DUENO);
  expect(
    bd.salidas.filter((s) => s.tipo === "aviso_importacion_s1" && (s.carga as Fila).destinatario === "ana@ejemplo.cl"),
  ).toEqual([]);
}

const SECRETOS = [HUBSPOT_TOKEN, N8N_SECRETO, BREVO_TOKEN, SUPABASE_KEY];
const DATOS_DE_ANA = ["Ana Prueba", "+56900000000"];

/** Regla común de C1 a C9: ningún log lleva datos personales ni secretos. */
function logsSinDatosPersonales() {
  const prohibidos = ["@ejemplo.cl", ...DATOS_DE_ANA, ...SECRETOS];
  expect(lineas().length).toBeGreaterThan(0);
  expect(lineas().filter((linea) => prohibidos.some((v) => linea.includes(v)))).toEqual([]);
}

// ---------------------------------------------------------------------------------------------
// C1 a C9
// ---------------------------------------------------------------------------------------------

it("INT-1 · C1 · la copia se rinde, S1 calla y sale un solo aviso", async () => {
  for (let n = 1; n <= 4; n++) {
    await P(n);
    expect(importacion()).toMatchObject({ estado: "pendiente", intentos: n });
    expect(avisos()).toEqual([]);
    expect(salidasSecuencia()).toEqual([]);
  }

  const en5 = await P(5);
  expect(importacion()).toMatchObject({ estado: "fallida", intentos: 5, error: MOTIVO });
  expect(avisos()).toHaveLength(1);
  expect(avisos()[0]).toMatchObject({ clave: claveDelAviso(), destino: "correo", estado: "pendiente", lead_id: null });
  expect(delAviso(en5)).toEqual([]);
  expect(salidasSecuencia()).toEqual([]);

  const en6 = await pedir(6);
  expect(delAviso(en6)).toHaveLength(1);
  expect(delAviso(en6)[0].destinatario).toBe(DUENO);
  await confirmar(en6);
  expect(avisos()[0]).toMatchObject({ estado: "hecha", id_externo: `brevo-${envios}` });
  expect(salidasSecuencia()).toEqual([]);

  for (const n of [7, 8]) {
    expect(delAviso(await P(n))).toEqual([]);
    expect(salidasSecuencia()).toEqual([]);
  }
  expect(busquedas()).toHaveLength(5);
  expect(altasDelAviso()).toHaveLength(1);
  expect(avisos()).toHaveLength(1);
  expect(ana().correo_secuencia).toBeNull();
  expect(logs()).toContain("s1_esperando_importacion");

  avisosSoloAlDueno();
  logsSinDatosPersonales();
});

it("INT-1 · C2 · el aviso sale armado para Brevo, al dueño, sin baja ni secretos", async () => {
  const entregadas = await estadoTrasC1();
  const [salida] = delAviso(entregadas[5]);
  const mensaje = mensajeBrevoSalida(salida, "marketing@ejemplo.cl", "respuestas@ejemplo.cl");

  expect(mensaje.to).toEqual([{ email: DUENO }]);
  expect(mensaje.subject).toBe(avisoImportacionS1.asunto);
  expect(mensaje.headers).toEqual({});
  expect(mensaje.tags).toEqual(["aviso_importacion_s1"]);

  const texto = String(mensaje.textContent);
  expect(texto).toContain(`${avisoImportacionS1.rotulo}: ${MOTIVO}`);
  expect(texto).toContain(avisoImportacionS1.titulo);
  expect(texto.split("\n")).toContain(avisoImportacionS1.sql);
  expect(texto).toContain(avisoImportacionS1.cierre);
  expect(texto).not.toContain("http");
  for (const contenido of [texto, String(mensaje.htmlContent)]) {
    for (const prohibido of ["baja", "unsubscribe", "/email/baja", "?t="]) {
      expect(contenido.toLowerCase()).not.toContain(prohibido);
    }
  }

  // El mensaje y la carga guardada: van al dueño y no llevan nada del lead ni de las credenciales.
  for (const json of [JSON.stringify(mensaje), JSON.stringify(avisos()[0].carga)]) {
    expect(json).toContain(DUENO);
    for (const prohibido of ["ana@ejemplo.cl", ...DATOS_DE_ANA, "Bearer", "apikey", ...SECRETOS]) {
      expect(json).not.toContain(prohibido);
    }
  }

  avisosSoloAlDueno();
  logsSinDatosPersonales();
});

it("INT-1 · C3 · lo que Brevo avisa del aviso no toca a ningún lead", async () => {
  await estadoTrasC1();
  const r = await rutas();
  const brevo = (email: string, tags: string[], event: string) =>
    r.brevo.POST(
      new Request("http://localhost/api/email/brevo", {
        method: "POST",
        body: JSON.stringify({ email, tags, event, ts_event: Date.now() / 1000 }),
        headers: { authorization: `Bearer ${BREVO_TOKEN}` },
      }),
    );
  const filaDeAna = { ...ana() };
  const eventos = bd.correo_eventos.length;
  const desde = llamadas.length;

  for (const evento of ["opened", "spam", "unsubscribed"]) {
    expect((await brevo(DUENO, ["aviso_importacion_s1"], evento)).status).toBe(200);
  }

  const nuevas = llamadas.slice(desde);
  expect(bd.correo_eventos).toHaveLength(eventos);
  // Ninguna llamada, ni siquiera una lectura: el dueño no es un lead, así que si la etiqueta del aviso pasara a
  // medirse, la medición no escribiría nada y las aserciones por tabla seguirían verdes. Medido con una mutación
  // (meter `aviso_importacion_s1` en CODIGOS_MEDIDOS), que con el filtro por tabla no ponía rojo este caso.
  expect(nuevas).toEqual([]);
  expect(ana()).toEqual(filaDeAna);
  expect(ana().consentimiento_marketing).toBe(true);

  // Gemelo de presencia: la misma ruta, con la etiqueta de un correo de S1, sí mide.
  expect((await brevo("ana@ejemplo.cl", ["s1-e1"], "opened")).status).toBe(200);
  expect(bd.correo_eventos).toHaveLength(eventos + 1);

  avisosSoloAlDueno();
  logsSinDatosPersonales();
});

it("INT-1 · C4 · los pasos del correo reabren la copia y S1 vuelve a mandar", async () => {
  await estadoTrasC1();
  hubspotCaido = false;
  expect(aplicarLineaDeSergio()).toEqual({ estado: "pendiente", intentos: 0, clave: "crm:importar_estado_s1" });
  expect(importacion()).toMatchObject({ estado: "pendiente", intentos: 0 });
  const antes = { log: logSpy.mock.calls.length, error: errSpy.mock.calls.length };

  await P(9);
  expect(importacion().estado).toBe("hecha");
  expect(busquedas()).toHaveLength(6);
  await pasadas(10, 11);

  expect(ana().correo_secuencia).toBe("s1");
  expect(salidasSecuencia().map((s) => s.clave)).toContain(`secuencia:${ANA}:s1-e1`);
  expect(altasDelAviso()).toHaveLength(1);
  expect(avisos()).toHaveLength(1);
  const despues = [...lineasDe(logSpy).slice(antes.log), ...lineasDe(errSpy).slice(antes.error)];
  expect(despues.join("\n")).toContain("s1_importado");
  expect(despues.filter((linea) => linea.includes("aviso_importacion_s1"))).toEqual([]);

  avisosSoloAlDueno();
  logsSinDatosPersonales();
});

it("INT-1 · C5 · si vuelve a fallar no llega un segundo aviso", async () => {
  await estadoTrasC1();
  aplicarLineaDeSergio();

  const entregadas = await pasadas(9, 13);
  expect(importacion()).toMatchObject({ estado: "fallida", intentos: 5 });
  entregadas.push(await P(14));

  expect(busquedas()).toHaveLength(10);
  expect(altasDelAviso()).toHaveLength(1);
  expect(avisos()).toHaveLength(1);
  expect(avisos()[0].estado).toBe("hecha");
  expect(entregadas).toHaveLength(6);
  expect(entregadas.flatMap(delAviso)).toEqual([]);

  // La otra mitad del cierre del correo («el motivo queda en los logs»): mientras la salida siga `fallida`, cada
  // pasada deja la línea con el motivo, que es lo único que le queda a Sergio cuando ya no llega un segundo aviso.
  const yaAvisado = lineasDe(logSpy).filter((l) => l.includes("aviso_importacion_s1_ya_avisado"));
  expect(yaAvisado.length).toBeGreaterThan(0);
  for (const linea of yaAvisado) expect(linea).toContain(MOTIVO);

  avisosSoloAlDueno();
  logsSinDatosPersonales();
});

it("INT-1 · C6 · sin destinatario queda en los logs y avisa cuando llega", async () => {
  vi.stubEnv("EMAIL_AVISOS_DUENO", "");
  const sinDestinatario = () =>
    lineas()
      .filter((l) => l.includes('"evento":"aviso_importacion_s1_sin_destinatario"'))
      .map((l) => (JSON.parse(l) as Fila).salida);

  await pasadas(1, 4); // cada pasada afirma su 200
  expect(sinDestinatario()).toEqual([]);
  await P(5);
  expect(sinDestinatario()).toEqual([importacion().id]);
  await P(6);
  expect(sinDestinatario()).toEqual([importacion().id, importacion().id]);
  expect(importacion().estado).toBe("fallida");
  expect(avisos()).toEqual([]);
  expect(altasDelAviso()).toEqual([]);

  vi.stubEnv("EMAIL_AVISOS_DUENO", DUENO);
  await P(7);
  expect(avisos()).toHaveLength(1);
  const en8 = await P(8);
  expect(delAviso(en8).map((s) => s.destinatario)).toEqual([DUENO]);
  await P(9);
  expect(avisos()).toHaveLength(1);
  expect(altasDelAviso()).toHaveLength(1);

  avisosSoloAlDueno();
  logsSinDatosPersonales();
});

it("INT-1 · C7 · con Supabase caído nada se pierde ni sale dos veces", async () => {
  await pasadas(1, 4);
  altasDelAvisoCaidas = true;
  await P(5); // afirma el 200
  altasDelAvisoCaidas = false;
  expect(importacion().estado).toBe("fallida");
  expect(altasDelAviso()).toHaveLength(2);
  expect(avisos()).toEqual([]);
  const noEncolados = lineasDe(errSpy)
    .filter((l) => l.includes('"evento":"aviso_no_encolado"'))
    .map((l) => (JSON.parse(l) as Fila).clave);
  expect(noEncolados).toEqual([claveDelAviso()]);

  supabaseCaido = true;
  vi.setSystemTime(momento(6));
  expect((await postPendientes()).status).toBe(502);
  supabaseCaido = false;
  expect(avisos()).toEqual([]);

  await P(7);
  expect(avisos()).toHaveLength(1);
  expect(avisos()[0].clave).toBe(claveDelAviso());
  const en8 = await P(8);
  expect(delAviso(en8).map((s) => s.destinatario)).toEqual([DUENO]);
  expect(avisos()).toHaveLength(1);

  avisosSoloAlDueno();
  logsSinDatosPersonales();
});

it("INT-1 · C8 · sin la firma de n8n nada se lee, se avisa ni se marca", async () => {
  await pasadas(1, 5);
  expect(importacion().estado).toBe("fallida");
  expect(avisos().map((a) => a.estado)).toEqual(["pendiente"]);
  const copia = { ...importacion() };
  const desde = llamadas.length;
  vi.setSystemTime(momento(6));

  expect((await postPendientes("otra-clave")).status).toBe(401);
  expect((await postHecha({ id: avisos()[0].id, idExterno: "brevo-x" }, "otra-clave")).status).toBe(401);
  expect((await postPendientes(null)).status).toBe(401);

  expect(llamadas.slice(desde)).toEqual([]);
  expect(avisos().map((a) => a.estado)).toEqual(["pendiente"]);
  expect(importacion()).toEqual(copia);
  const en6 = await P(6);
  expect(delAviso(en6).map((s) => s.id)).toEqual([avisos()[0].id]);

  avisosSoloAlDueno();
  logsSinDatosPersonales();
});

it("INT-1 · C9 · una copia que espera no genera aviso", async () => {
  vi.stubEnv("HUBSPOT_TOKEN", "");

  await pasadas(1, 6);

  expect(importacion()).toMatchObject({ estado: "pendiente", intentos: 0 });
  expect(avisos()).toEqual([]);
  expect(altasDelAviso()).toEqual([]);
  expect(busquedas()).toEqual([]);
  expect(lineas().filter((l) => l.includes("aviso_importacion_s1"))).toEqual([]);
  expect(logs()).toContain("s1_esperando_importacion");

  logsSinDatosPersonales();
});

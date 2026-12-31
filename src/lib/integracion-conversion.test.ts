import * as crypto from "node:crypto";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { flujoDe } from "@/lib/embudo";
import { leadDelToken } from "@/lib/email/rutas";
import { firmarToken, leerToken } from "@/lib/email/token";
import { enlacePruebaEscritura } from "@/lib/enlaces-saas";
import { armarGracias } from "@/lib/escritura-gracias";
import type { ProveedorCrm } from "@/lib/proveedores/crm";
import type { LeadRow } from "@/lib/supabase";
import { firmar, mensajeBrevoSalida } from "../../n8n/codigo/salidas.mjs";

// INT-1 · integración de la tanda D (cierre en línea): el correo de la secuencia SE lleva al SaaS con el token del
// lead, el SaaS avisa por el webhook de conversión, la etapa avanza, el lead sale de la secuencia y su negocio se crea
// o se mueve una vez por etapa. Supabase es un modelo en memoria (modelo de la API, de la llave única de
// `conversiones` y de los triggers de `leads`, no la base); el CRM, el reloj, el logger y `fetch` son dobles: nunca
// red real. Los datos son inventados y los secretos se generan en cada corrida.

// El SaaS es el de `publico.ts`: la variable pública se fija al importar, así que se quita antes de los imports.
vi.hoisted(() => {
  delete process.env.NEXT_PUBLIC_SAAS_ESCRITURA_URL;
});

const SB_URL = "https://abcdefghijklmnopqrst.supabase.co";
const SECRETO_N8N = crypto.randomBytes(24).toString("hex");
const SECRETO_CONVERSION = crypto.randomBytes(24).toString("hex");
const TOKEN_BREVO = crypto.randomBytes(16).toString("hex");
const SITIO = "https://ejemplo.cl";
const SAAS = "https://juridico.iapro.cl/";
const LEAD = "11111111-1111-4111-8111-111111111111";
const LEAD7 = "22222222-2222-4222-8222-222222222222";
const EMAIL = "cliente.prueba@ejemplo.cl";
const EMAIL7 = "otra.prueba@ejemplo.cl";
const NOMBRE = "Ana Prueba";
const PRIVACIDAD = "2026-12-22T13:58:00.000Z";

const DIA = 86_400_000;
const T_1300 = "2026-12-22T13:00:00.000Z";
const T_1310 = "2026-12-22T13:10:00.000Z";
const T_1400 = "2026-12-22T14:00:00.000Z";
const T_1410 = "2026-12-22T14:10:00.000Z";

type Fila = Record<string, unknown>;
interface Llamada {
  metodo: string;
  url: string;
  cuerpo: unknown;
}

// ---------------------------------------------------------------------------------------------
// El CRM simulado (el único doble del adaptador: la ruta lo recibe por `crearProveedorCrm`)
// ---------------------------------------------------------------------------------------------

const crm = vi.hoisted(() => ({ actual: null as unknown }));
vi.mock("@/lib/proveedores/elegir", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/proveedores/elegir")>()),
  crearProveedorCrm: () => crm.actual,
}));

const upsertContacto = vi.fn<ProveedorCrm["upsertContacto"]>(async () => ({ idExterno: "hs-1" }));
const crearNegocio = vi.fn<ProveedorCrm["crearNegocio"]>(async () => ({ idExterno: "9001" }));
const moverNegocio = vi.fn<ProveedorCrm["moverNegocio"]>(async () => {});
const negociosModificadosDesde = vi.fn<ProveedorCrm["negociosModificadosDesde"]>(async () => []);
const proveedorCrm: ProveedorCrm = { upsertContacto, crearNegocio, moverNegocio, negociosModificadosDesde };

// ---------------------------------------------------------------------------------------------
// Supabase en memoria: filtros de PostgREST, incrustados, `rpc`, `conversiones` y los triggers de `leads`
// ---------------------------------------------------------------------------------------------

type Tabla = "leads" | "citas" | "salidas" | "lead_eventos" | "correo_eventos" | "conversiones";
const bd: Record<Tabla, Fila[]> = {
  leads: [],
  citas: [],
  salidas: [],
  lead_eventos: [],
  correo_eventos: [],
  conversiones: [],
};
const llamadas: Llamada[] = [];
const fallosDelModelo: string[] = [];
let contador = 0;
let microsegundos = 0;
let inyectar: ((l: Llamada) => Response | null) | null = null;

const uuid = () => `33333333-0000-4000-8000-${String(++contador).padStart(12, "0")}`;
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
  if (valor.startsWith("not.")) {
    if (actual === null || actual === undefined) return false;
    return !cumpleFiltro(fila, columna, valor.slice(4));
  }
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
    if (RESERVADOS.has(columna)) return true;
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
    const sub = columnas === "*" ? null : columnas;
    if (nombre === "leads") {
      const lead = bd.leads.find((l) => l.id === fila.lead_id);
      salida.leads = lead ? proyectar(lead, sub) : null;
    } else {
      salida[nombre] = bd[nombre as Tabla].filter((f) => f.lead_id === fila.id).map((f) => proyectar(f, sub));
    }
  }
  return salida;
}

/** Condición del trigger `leads_evento_cambio`. */
const COLUMNAS_CON_EVENTO = ["paso_embudo", "calificacion", "etapa_venta", "oferta"];

/** Condición del trigger `leads_crm_cambio`. */
const COLUMNAS_QUE_ENCOLAN = [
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
  "operaciones_mes",
  "mutuarias",
  "plazo",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "etapa_venta",
];

function registrarEvento(fila: Fila) {
  bd.lead_eventos.push({
    id: uuid(),
    lead_id: fila.id,
    etapa_venta: fila.etapa_venta ?? null,
    creado_en: new Date().toISOString(),
  });
}

function encolarCrm(fila: Fila) {
  bd.salidas.push({
    id: uuid(),
    destino: "crm",
    tipo: "upsert_contacto",
    lead_id: fila.id,
    clave: `crm:${String(fila.id)}:${Date.now() * 1000 + ++microsegundos}`,
    carga: {},
    estado: "pendiente",
    intentos: 0,
    error: null,
    hecha_en: null,
    id_externo: null,
    creado_en: new Date().toISOString(),
  });
}

/** Escribe en `leads` y simula los triggers `leads_evento_cambio` y `leads_crm_cambio`. */
function escribirLead(fila: Fila, cambios: Fila) {
  const antes = { ...fila };
  Object.assign(fila, cambios);
  const cambio = (c: string) => c in cambios && cambios[c] !== antes[c];
  if (COLUMNAS_CON_EVENTO.some(cambio)) registrarEvento(fila);
  if (COLUMNAS_QUE_ENCOLAN.some(cambio)) encolarCrm(fila);
}

const mismaConversion = (a: Fila, b: Fila) => a.saas === b.saas && a.evento === b.evento && a.id_externo === b.id_externo;

function supabase(metodo: string, u: URL, cuerpo: unknown, prefer: string): Response {
  const ruta = u.pathname.replace("/rest/v1/", "");

  if ((ruta === "rpc/lead_por_email" || ruta === "rpc/lead_correo_por_email") && metodo === "POST") {
    const p = String((cuerpo as Fila).p_email ?? "").toLowerCase();
    return Response.json(bd.leads.filter((l) => String(l.email).toLowerCase() === p).map((l) => ({ ...l })));
  }

  if (!(ruta in bd)) throw new Error(`ruta no modelada: ${ruta}`);
  const tabla = bd[ruta as Tabla];

  if (metodo === "POST") {
    const entrada = cuerpo as Fila;
    if (ruta === "leads") {
      if (tabla.some((f) => f.email === entrada.email)) return new Response("duplicado", { status: 409 });
      const fila: Fila = {
        id: uuid(),
        creado_en: new Date().toISOString(),
        hubspot_sincronizado: false,
        ...entrada,
      };
      tabla.push(fila);
      // Triggers `leads_evento_alta` y `leads_crm_alta`.
      registrarEvento(fila);
      encolarCrm(fila);
      if (prefer.includes("return=representation")) {
        return Response.json([proyectar(fila, u.searchParams.get("select"))], { status: 201 });
      }
    } else if (ruta === "salidas") {
      if (!tabla.some((f) => f.clave === entrada.clave)) {
        tabla.push({
          id: uuid(),
          estado: "pendiente",
          intentos: 0,
          error: null,
          hecha_en: null,
          id_externo: null,
          lead_id: null,
          creado_en: new Date().toISOString(),
          ...entrada,
        });
      }
    } else if (ruta === "conversiones") {
      // Llave única `saas + evento + id_externo` (Spec RF-42).
      if (!tabla.some((f) => mismaConversion(f, entrada))) {
        tabla.push({ id: uuid(), creado_en: new Date().toISOString(), ...entrada });
      } else if (!prefer.includes("resolution=ignore-duplicates")) {
        return new Response("duplicado", { status: 409 });
      }
    } else if (ruta === "correo_eventos") {
      tabla.push({ id: uuid(), creado_en: new Date().toISOString(), ...entrada });
    } else {
      throw new Error(`POST no modelado: ${ruta}`);
    }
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
      const [columna, sentido] = orden.split(".");
      filas = [...filas].sort(
        (a, b) => (Date.parse(String(a[columna])) - Date.parse(String(b[columna]))) * (sentido === "desc" ? -1 : 1),
      );
    }
    const limite = Number(u.searchParams.get("limit") ?? filas.length);
    return Response.json(filas.slice(0, limite).map((f) => proyectar(f, u.searchParams.get("select"))));
  }
  throw new Error(`método no modelado: ${metodo} ${ruta}`);
}

async function fetchSimulado(entrada: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = String(entrada);
  const metodo = init?.method ?? "GET";
  const headers = { ...(init?.headers as Record<string, string> | undefined) };
  const cuerpo = typeof init?.body === "string" && init.body !== "" ? (JSON.parse(init.body) as unknown) : undefined;
  const llamada: Llamada = { metodo, url, cuerpo };
  llamadas.push(llamada);
  const forzada = inyectar?.(llamada);
  if (forzada) return forzada;
  try {
    if (url.startsWith(`${SB_URL}/rest/v1/`)) return supabase(metodo, new URL(url), cuerpo, headers.Prefer ?? "");
  } catch (e) {
    fallosDelModelo.push(e instanceof Error ? e.message : String(e));
    throw e;
  }
  fallosDelModelo.push(`llamada a un host no simulado: ${url}`);
  return new Response("no existe", { status: 404 });
}

// ---------------------------------------------------------------------------------------------
// Ayudas
// ---------------------------------------------------------------------------------------------

const logSpy = vi.spyOn(console, "log");
const errSpy = vi.spyOn(console, "error");

beforeAll(() => {
  logSpy.mockImplementation(() => {});
  errSpy.mockImplementation(() => {});
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubGlobal("fetch", vi.fn(fetchSimulado));
});

/** Hosts a los que el embudo nunca llama desde estas rutas: ni el SaaS, ni un medio de pago, ni las herramientas. */
const HOSTS_PROHIBIDOS = /juridico\.iapro\.cl|mercadopago|api\.hubapi\.com|api\.brevo\.com|graph\.facebook\.com/;
const hostsPedidos = (ls: Llamada[]) => ls.map((l) => new URL(l.url).host);

afterEach(() => {
  inyectar = null;
  expect(fallosDelModelo).toEqual([]);
});

afterAll(() => {
  for (const host of hostsPedidos(llamadas)) expect(host).not.toMatch(HOSTS_PROHIBIDOS);
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  logSpy.mockRestore();
  errSpy.mockRestore();
});

function entorno() {
  vi.unstubAllEnvs();
  vi.stubEnv("SUPABASE_URL", SB_URL);
  vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_x");
  vi.stubEnv("N8N_HMAC_SECRET", SECRETO_N8N);
  vi.stubEnv("CONVERSION_HMAC_SECRET", SECRETO_CONVERSION);
  vi.stubEnv("BREVO_WEBHOOK_TOKEN", TOKEN_BREVO);
  vi.stubEnv("SITIO_URL", SITIO);
  // Sin HUBSPOT_TOKEN: nada habla con HubSpot; el CRM es el doble inyectado.
  delete process.env.HUBSPOT_TOKEN;
}

function reiniciar() {
  for (const tabla of Object.values(bd)) tabla.length = 0;
  llamadas.length = 0;
  for (const mock of [upsertContacto, crearNegocio, moverNegocio, negociosModificadosDesde]) mock.mockClear();
  moverNegocio.mockReset();
  moverNegocio.mockImplementation(async () => {});
  crm.actual = proveedorCrm;
  inyectar = null;
}

async function rutas() {
  vi.resetModules();
  return {
    pendientes: await import("@/app/api/salidas/pendientes/route"),
    brevo: await import("@/app/api/email/brevo/route"),
    baja: await import("@/app/api/email/baja/route"),
    conversion: await import("@/app/api/conversion/route"),
  };
}
type R = Awaited<ReturnType<typeof rutas>>;

/** Prepara un caso: ambiente, base vacía y el CRM doble. */
async function preparar(iso: string = T_1300): Promise<R> {
  entorno();
  reiniciar();
  vi.setSystemTime(new Date(iso));
  return rutas();
}

const leadC1 = (extra: Fila = {}): Fila => ({
  id: LEAD,
  email: EMAIL,
  nombre: NOMBRE,
  empresa: "Estudio Prueba",
  telefono: "+56911111111",
  oferta: "escritura",
  calificacion: "califica",
  consentimiento_marketing: true,
  etapa_venta: "demo_hecha",
  crm_negocio_id: "9001",
  correo_secuencia: "se",
  correo_paso: 1,
  correo_estado: "agendo",
  correo_ultimo_envio: "2026-12-17T13:00:00.000Z",
  correo_clics: 0,
  interes: "frio",
  hubspot_sincronizado: false,
  creado_en: new Date(Date.parse(T_1300) - 30 * DIA).toISOString(),
  ...extra,
});

function sembrarC1(extra: Fila = {}) {
  bd.leads.push(leadC1(extra));
  bd.lead_eventos.push({ id: uuid(), lead_id: LEAD, etapa_venta: "demo_hecha", creado_en: "2026-12-20T13:00:00.000Z" });
}

const leadC7 = (): Fila => ({
  id: LEAD7,
  email: EMAIL7,
  nombre: "Bea Prueba",
  oferta: "escritura",
  calificacion: "califica",
  consentimiento_marketing: true,
  etapa_venta: "calificado",
  crm_negocio_id: null,
  correo_secuencia: "se",
  correo_paso: 2,
  correo_estado: "activo",
  correo_ultimo_envio: "2026-12-14T13:00:00.000Z",
  correo_clics: 0,
  interes: "frio",
  hubspot_sincronizado: false,
  creado_en: "2026-12-08T13:00:00.000Z",
});

const respuesta = async (res: Response) => ({ status: res.status, body: (await res.json()) as Record<string, unknown> });
const firmaDe = (cuerpo: string, secreto: string, desfaseS = 0) =>
  firmar(crypto, cuerpo, secreto, Date.now() - desfaseS * 1000);

async function pasada(r: R, iso?: string, secreto = SECRETO_N8N, desfaseS = 0) {
  if (iso) vi.setSystemTime(new Date(iso));
  return respuesta(
    await r.pendientes.POST(
      new Request("http://localhost/api/salidas/pendientes", {
        method: "POST",
        body: "",
        headers: { "x-iapro-firma": firmaDe("", secreto, desfaseS) },
      }),
    ),
  );
}

async function postConversion(r: R, datos: Fila, iso?: string, secreto = SECRETO_CONVERSION, desfaseS = 0) {
  if (iso) vi.setSystemTime(new Date(iso));
  const cuerpo = JSON.stringify(datos);
  return respuesta(
    await r.conversion.POST(
      new Request("http://localhost/api/conversion", {
        method: "POST",
        body: cuerpo,
        headers: { "x-iapro-firma": firmaDe(cuerpo, secreto, desfaseS) },
      }),
    ),
  );
}

async function postBrevo(r: R, evento: unknown, iso: string) {
  vi.setSystemTime(new Date(iso));
  return respuesta(
    await r.brevo.POST(
      new Request("http://localhost/api/email/brevo", {
        method: "POST",
        body: JSON.stringify(evento),
        headers: { authorization: `Bearer ${TOKEN_BREVO}` },
      }),
    ),
  );
}

function postBajaDesdeLaPagina(r: R, t: string) {
  const form = new FormData();
  form.set("t", t);
  form.set("origen", "pagina");
  return r.baja.POST(new Request("http://localhost/api/email/baja", { method: "POST", body: form }));
}

const tablaDe = (l: Llamada) => new URL(l.url).pathname.replace("/rest/v1/", "");
const cuerpoDe = (l: Llamada) => (l.cuerpo ?? {}) as Fila;
const escrituras = (ls: Llamada[], tabla: string, metodo: string) =>
  ls.filter((l) => l.metodo === metodo && tablaDe(l) === tabla);
const aSupabase = (ls: Llamada[]) => ls.filter((l) => l.url.startsWith(`${SB_URL}/rest/v1/`));
const buscaPorEmail = (ls: Llamada[]) => ls.filter((l) => tablaDe(l) === "rpc/lead_por_email");
const leadDe = (id: string) => bd.leads.find((l) => l.id === id) as Fila;
const clavesDeLaTanda = (id: string) =>
  bd.salidas.filter((s) => s.lead_id === id && !String(s.clave).startsWith("crm:")).map((s) => String(s.clave));
const salidaDe = (clave: string) => bd.salidas.find((s) => s.clave === clave) as Fila;
const eventosDeEtapa = (id: string) => bd.lead_eventos.filter((e) => e.lead_id === id).map((e) => e.etapa_venta);
const conversionesGuardadas = () => bd.conversiones.map((c) => [c.saas, c.evento, c.id_externo]);
const correosEnCola = (id: string) => bd.salidas.filter((s) => s.lead_id === id && s.destino === "correo").length;
const logsDesde = (l0: number, e0: number) =>
  [...logSpy.mock.calls.slice(l0), ...errSpy.mock.calls.slice(e0)]
    .map((args) => args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" "))
    .join("\n");

const URL_EN_TEXTO = /https?:\/\/[^\s"'<>)]+/g;
const OK = { status: 200, body: { ok: true } };

/** Dos pasadas (la primera encola, la segunda entrega): el correo con esa etiqueta y su enlace al SaaS. */
async function correoConBoton(r: R, etiqueta: string) {
  const p1 = await pasada(r, T_1300);
  const p2 = await pasada(r, T_1310);
  expect(p1.status).toBe(200);
  expect(p2.status).toBe(200);
  const salidas = [...(p1.body.salidas as Fila[]), ...(p2.body.salidas as Fila[])];
  const correo = salidas.find((s) => s.etiqueta === etiqueta) as Fila;
  expect(correo, `la pasada entrega el correo ${etiqueta}`).toBeDefined();
  const url = [...String(correo.texto).matchAll(URL_EN_TEXTO)].map((m) => m[0]).find((u) => u.startsWith(SAAS)) as string;
  expect(url, "el correo trae el botón al SaaS").toBeDefined();
  const l = new URL(url).searchParams.get("l") as string;
  expect(l).toBeTruthy();
  return { correo, url, l };
}

const cuentaCreada = (l?: string): Fila => ({
  saas: "escritura",
  evento: "cuenta_creada",
  idExterno: "cuenta-prueba-1",
  email: EMAIL,
  ...(l ? { token: l } : {}),
});
const planContratado = (l: string): Fila => ({
  saas: "escritura",
  evento: "plan_contratado",
  idExterno: "pago-prueba-1",
  email: EMAIL,
  plan: "mensual",
  token: l,
});
const cuentaCancelada = (l: string): Fila => ({ ...cuentaCreada(l), evento: "cuenta_cancelada" });

/** Los pasos (1) a (3) de C1: correo `se-e4` y clic medido. */
async function hastaElClic(r: R) {
  const boton = await correoConBoton(r, "se-e4");
  const clic = await postBrevo(
    r,
    { event: "click", email: EMAIL, tags: ["se-e4"], link: boton.url },
    "2026-12-22T13:30:00.000Z",
  );
  expect(clic.status).toBe(200);
  return boton;
}

// ---------------------------------------------------------------------------------------------
// Los casos
// ---------------------------------------------------------------------------------------------

it("INT-1 · C1 · del botón del correo al SaaS y de vuelta por el token", async () => {
  const r = await preparar();
  sembrarC1();

  const { url, l } = await hastaElClic(r);
  expect(url).toBe(
    `https://juridico.iapro.cl/crear-cuenta?origen=embudo&l=${l}&utm_source=email&utm_medium=se&utm_campaign=secuencia-se&utm_content=se-e4`,
  );
  expect(leadDe(LEAD)).toMatchObject({ interes: "caliente", correo_clics: 1 });

  const base = llamadas.length;
  const conversion = await postConversion(r, cuentaCreada(l), T_1400);
  expect(conversion).toEqual(OK);
  const deLaLlamada = llamadas.slice(base);
  expect(aSupabase(deLaLlamada).length).toBeGreaterThan(0);
  expect(buscaPorEmail(deLaLlamada)).toEqual([]);
  expect(leadDe(LEAD)).toMatchObject({ etapa_venta: "prueba", correo_estado: "convertido" });
});

it("INT-1 · C2 · la venta recorre prueba, cliente y perdido, y el negocio se mueve una vez por etapa", async () => {
  const r = await preparar();
  sembrarC1();
  const { l } = await hastaElClic(r);
  const respuestas = [await postConversion(r, cuentaCreada(l), T_1400)];
  expect(leadDe(LEAD).etapa_venta).toBe("prueba");

  expect((await pasada(r, T_1410)).status).toBe(200);
  respuestas.push(await postConversion(r, planContratado(l), "2026-12-23T13:00:00.000Z"));
  expect(leadDe(LEAD).etapa_venta).toBe("cliente");
  expect((await pasada(r, "2026-12-23T13:10:00.000Z")).status).toBe(200);

  const antesRepetido = llamadas.length;
  const repetido = await postConversion(r, planContratado(l), "2026-12-23T13:20:00.000Z");
  respuestas.push(repetido);
  const delRepetido = llamadas.slice(antesRepetido);
  expect(aSupabase(delRepetido).length).toBeGreaterThan(0);
  expect(delRepetido.filter((c) => c.metodo === "POST" || c.metodo === "PATCH")).toEqual([]);

  const antesCancelar = llamadas.length;
  respuestas.push(await postConversion(r, cuentaCancelada(l), "2026-12-28T13:00:00.000Z"));
  const parchesCancelar = llamadas.slice(antesCancelar).filter((c) => c.metodo === "PATCH");
  expect(parchesCancelar.length).toBeGreaterThan(0);
  expect(parchesCancelar.filter((c) => "correo_estado" in cuerpoDe(c))).toEqual([]);
  expect((await pasada(r, "2026-12-28T13:10:00.000Z")).status).toBe(200);

  const correosAntes = correosEnCola(LEAD);
  expect(correosAntes).toBe(1);
  expect((await pasada(r, "2026-12-30T13:00:00.000Z")).status).toBe(200);
  expect(correosEnCola(LEAD)).toBe(correosAntes);

  expect(respuestas).toEqual([OK, OK, OK, OK]);
  expect(leadDe(LEAD)).toMatchObject({
    etapa_venta: "perdido",
    saas_plan: "mensual",
    correo_estado: "convertido",
    correo_paso: 4,
  });
  expect(eventosDeEtapa(LEAD)).toEqual(["demo_hecha", "prueba", "cliente", "perdido"]);
  expect(conversionesGuardadas()).toEqual([
    ["escritura", "cuenta_creada", "cuenta-prueba-1"],
    ["escritura", "plan_contratado", "pago-prueba-1"],
    ["escritura", "cuenta_cancelada", "cuenta-prueba-1"],
  ]);
  const movimientos = [`mover_negocio:${LEAD}:prueba`, `mover_negocio:${LEAD}:cliente`, `mover_negocio:${LEAD}:perdido`];
  expect(clavesDeLaTanda(LEAD)).toEqual([`secuencia:${LEAD}:se-e4`, ...movimientos]);
  for (const clave of movimientos) expect(salidaDe(clave).estado, clave).toBe("hecha");
  expect(moverNegocio.mock.calls).toEqual([
    ["9001", "prueba"],
    ["9001", "cliente"],
    ["9001", "perdido"],
  ]);
  expect(crearNegocio).not.toHaveBeenCalled();
  for (const host of hostsPedidos(llamadas)) expect(host).not.toMatch(HOSTS_PROHIBIDOS);
});

it("INT-1 · C3 · la visita sin lead se une por email o crea el lead con su negocio, y sin privacidad no guarda nada", async () => {
  const BASE_SAAS = "https://juridico.iapro.cl/crear-cuenta?origen=embudo";
  const botones = [
    enlacePruebaEscritura("?utm_source=ig&utm_content=reel-1"),
    armarGracias({ saasUrl: "https://juridico.iapro.cl" }).prueba?.href as string,
    flujoDe("escritura").descarte.noEsMomento.href as string,
  ];
  expect(botones).toEqual([
    `${BASE_SAAS}&utm_source=ig&utm_content=reel-1`,
    `${BASE_SAAS}&utm_source=sitio_web&utm_medium=referral&utm_content=escritura-gracias`,
    `${BASE_SAAS}&utm_source=sitio_web&utm_medium=referral&utm_content=escritura-descarte`,
  ]);
  for (const boton of botones) expect(new URL(boton).searchParams.has("l")).toBe(false);

  const sinDatosEnUrl = () => {
    expect(llamadas.length).toBeGreaterThan(0);
    for (const c of llamadas) {
      expect(c.url).not.toContain("cliente.prueba");
      expect(c.url).not.toContain("%40");
    }
  };

  // (i) El lead existe: se une por email.
  let r = await preparar(T_1400);
  sembrarC1({ etapa_venta: "demo_agendada" });
  expect(await postConversion(r, cuentaCreada())).toEqual(OK);
  expect(buscaPorEmail(llamadas).map((c) => [c.metodo, c.cuerpo])).toEqual([["POST", { p_email: EMAIL }]]);
  expect(leadDe(LEAD).etapa_venta).toBe("prueba");
  expect(bd.leads).toHaveLength(1);
  expect(clavesDeLaTanda(LEAD)).toEqual([`mover_negocio:${LEAD}:prueba`]);
  expect((await pasada(r, T_1410)).status).toBe(200);
  expect(moverNegocio.mock.calls).toEqual([["9001", "prueba"]]);
  sinDatosEnUrl();

  // (ii) Sin lead y con la privacidad aceptada: se crea, con su negocio en la etapa de la conversión.
  r = await preparar(T_1400);
  expect(await postConversion(r, { ...cuentaCreada(), privacidadAceptadaEn: PRIVACIDAD })).toEqual(OK);
  expect(bd.leads).toHaveLength(1);
  const nuevo = String(bd.leads[0].id);
  expect(bd.leads[0]).toMatchObject({
    email: EMAIL,
    oferta: "escritura",
    consentimiento_marketing: false,
    privacidad_aceptada_en: PRIVACIDAD,
    etapa_venta: "prueba",
  });
  expect(clavesDeLaTanda(nuevo)).toEqual([`negocio:${nuevo}`]);
  expect(salidaDe(`negocio:${nuevo}`).carga).toEqual({ etapa: "prueba" });
  expect((await pasada(r, T_1410)).status).toBe(200);
  expect(crearNegocio).toHaveBeenCalledTimes(1);
  expect(crearNegocio.mock.calls[0][1]).toBe("prueba");
  expect(salidaDe(`negocio:${nuevo}`).estado).toBe("hecha");
  expect(leadDe(nuevo).crm_negocio_id).toBe("9001");
  expect(moverNegocio).not.toHaveBeenCalled();
  sinDatosEnUrl();

  // (iii) Sin lead y sin privacidad: nada se guarda.
  r = await preparar(T_1400);
  expect(await postConversion(r, cuentaCreada())).toEqual({ status: 422, body: { ok: false } });
  expect((await pasada(r, T_1410)).status).toBe(200);
  expect([bd.leads, bd.salidas, bd.conversiones]).toEqual([[], [], []]);
  expect(crearNegocio).not.toHaveBeenCalled();
  sinDatosEnUrl();
});

it("INT-1 · C4 · cada puerta exige su secreto y el token saas solo sirve para la conversión", async () => {
  const r = await preparar();
  sembrarC1();
  const { l } = await correoConBoton(r, "se-e4");

  // (a) y (b): el secreto de la otra puerta no abre.
  let base = llamadas.length;
  expect((await postConversion(r, cuentaCreada(l), T_1400, SECRETO_N8N)).status).toBe(401);
  expect((await pasada(r, undefined, SECRETO_CONVERSION)).status).toBe(401);
  expect(llamadas.length).toBe(base);

  // (c): 200 segundos de atraso valen para la conversión y no para las rutas de n8n.
  expect(await postConversion(r, cuentaCreada(l), undefined, SECRETO_CONVERSION, 200)).toEqual(OK);
  expect(aSupabase(llamadas.slice(base)).length).toBeGreaterThan(0);
  base = llamadas.length;
  expect((await pasada(r, undefined, SECRETO_N8N, 200)).status).toBe(401);
  expect(llamadas.length).toBe(base);

  // (d): sin el secreto, 503 y nada a Supabase (producción hasta que se ponga la variable).
  delete process.env.CONVERSION_HMAC_SECRET;
  expect((await postConversion(r, planContratado(l))).status).toBe(503);
  expect(llamadas.length).toBe(base);
  vi.stubEnv("CONVERSION_HMAC_SECRET", SECRETO_CONVERSION);

  // (e): un token `saas` no abre la agenda (y el de `agendar` sí llega a leer el lead).
  const deps = {
    secreto: SECRETO_N8N,
    token: undefined,
    supabase: { url: SB_URL, key: "sb_secret_x" },
    fetchImpl: fetchSimulado as typeof fetch,
  };
  expect(leerToken(l, "saas", SECRETO_N8N)).toBe(LEAD);
  expect(await leadDelToken(l, deps)).toEqual({ ok: false });
  expect(llamadas.length).toBe(base);
  expect(await leadDelToken(firmarToken(LEAD, "agendar", SECRETO_N8N), deps)).toMatchObject({ ok: true });

  // (f): un token `saas` no da de baja (y el de `baja` sí).
  base = llamadas.length;
  await postBajaDesdeLaPagina(r, l);
  expect(escrituras(llamadas.slice(base), "leads", "PATCH")).toEqual([]);
  expect(leadDe(LEAD).consentimiento_marketing).toBe(true);
  await postBajaDesdeLaPagina(r, firmarToken(LEAD, "baja", SECRETO_N8N));
  expect(escrituras(llamadas.slice(base), "leads", "PATCH")).toHaveLength(1);
  expect(leadDe(LEAD).consentimiento_marketing).toBe(false);
});

it("INT-1 · C5 · el correo con el botón al SaaS sale armado para Brevo y la conversión no dispara correos", async () => {
  const r = await preparar();
  sembrarC1();
  const { correo, url, l } = await hastaElClic(r);

  const mensaje = mensajeBrevoSalida(
    correo as unknown as Parameters<typeof mensajeBrevoSalida>[0],
    "remitente@ejemplo.cl",
    "responder@ejemplo.cl",
  );
  expect(mensaje.subject).toBe("Tu operación, ahora en tu cuenta");
  expect(mensaje.tags).toEqual(["se-e4"]);
  expect(Object.keys(mensaje.headers)).toEqual(expect.arrayContaining(["List-Unsubscribe", "List-Unsubscribe-Post"]));
  expect(mensaje.textContent).toContain(url);
  expect([url, url.replaceAll("&", "&amp;")].some((u) => mensaje.htmlContent.includes(u))).toBe(true);
  expect(leerToken(l, "saas", SECRETO_N8N)).toBe(LEAD);
  expect(leerToken(l, "agendar", SECRETO_N8N)).toBeNull();
  const tBaja = /[?&]t=([^&>]+)/.exec(mensaje.headers["List-Unsubscribe"])?.[1];
  expect(tBaja).toBeTruthy();
  expect(tBaja).not.toBe(l);

  const alSaas = [...mensaje.textContent.matchAll(URL_EN_TEXTO), ...mensaje.htmlContent.matchAll(URL_EN_TEXTO)]
    .map((m) => m[0])
    .filter((u) => u.startsWith("https://juridico.iapro.cl"));
  expect(alSaas.length).toBeGreaterThanOrEqual(2);
  for (const u of alSaas) {
    for (const dato of ["@", "%40", "cliente.prueba", "Ana%20Prueba", "Ana+Prueba", "911111111"]) {
      expect(u).not.toContain(dato);
    }
  }

  // Los cuatro avisos de C1 y C2: encolan salidas del CRM y ninguna de correo ni de redes.
  const base = llamadas.length;
  expect(await postConversion(r, cuentaCreada(l), T_1400)).toEqual(OK);
  expect(await postConversion(r, planContratado(l), "2026-12-23T13:00:00.000Z")).toEqual(OK);
  expect(await postConversion(r, planContratado(l), "2026-12-23T13:20:00.000Z")).toEqual(OK);
  expect(await postConversion(r, cuentaCancelada(l), "2026-12-28T13:00:00.000Z")).toEqual(OK);
  const destinos = escrituras(llamadas.slice(base), "salidas", "POST").map((c) => cuerpoDe(c).destino);
  expect(destinos).toEqual(["crm", "crm", "crm"]);
});

it("INT-1 · C6 · con Supabase o el CRM caídos la conversión se completa sin duplicar", async () => {
  const l0 = logSpy.mock.calls.length;
  const e0 = errSpy.mock.calls.length;
  const r = await preparar();
  sembrarC1();
  const { l } = await hastaElClic(r);

  // (a) La fila de `conversiones` falla dos veces (la llamada y su reintento) y el SaaS vuelve a avisar.
  let fallos = 0;
  inyectar = (c) =>
    c.metodo === "POST" && tablaDe(c) === "conversiones" && fallos < 2
      ? (fallos++, new Response("falla", { status: 500 }))
      : null;
  expect(await postConversion(r, cuentaCreada(l), T_1400)).toEqual({ status: 502, body: { ok: false } });
  expect(fallos).toBe(2);
  expect(bd.conversiones).toEqual([]);
  expect(await postConversion(r, cuentaCreada(l), "2026-12-22T14:05:00.000Z")).toEqual(OK);

  const clave = `mover_negocio:${LEAD}:prueba`;
  expect(conversionesGuardadas()).toEqual([["escritura", "cuenta_creada", "cuenta-prueba-1"]]);
  expect(eventosDeEtapa(LEAD).filter((e) => e === "prueba")).toHaveLength(1);
  expect(bd.salidas.filter((s) => s.clave === clave)).toHaveLength(1);

  // (b) El CRM falla al mover el negocio y en la pasada siguiente responde.
  moverNegocio.mockRejectedValueOnce(new Error("HubSpot respondió 500 al mover el negocio"));
  expect((await pasada(r, T_1410)).status).toBe(200);
  expect(salidaDe(clave)).toMatchObject({ estado: "pendiente", intentos: 1 });
  expect((await pasada(r, "2026-12-22T14:20:00.000Z")).status).toBe(200);
  expect(salidaDe(clave).estado).toBe("hecha");
  expect(moverNegocio.mock.calls).toEqual([
    ["9001", "prueba"],
    ["9001", "prueba"],
  ]);

  const logs = logsDesde(l0, e0);
  expect(logs).toContain("conversion_supabase_fallido");
  expect(logs).toContain("salida_fallida");
  for (const prohibido of [EMAIL, NOMBRE, l, SECRETO_N8N, SECRETO_CONVERSION]) expect(logs).not.toContain(prohibido);
});

it("INT-1 · C7 · quien convierte tras se-e3 sigue terminado y su negocio nace en prueba", async () => {
  const r = await preparar();
  bd.leads.push(leadC7());

  const { l } = await correoConBoton(r, "se-e3");
  expect(leadDe(LEAD7)).toMatchObject({ correo_paso: 3, correo_estado: "terminado" });

  const base = llamadas.length;
  const conversion = await postConversion(
    r,
    { saas: "escritura", evento: "cuenta_creada", idExterno: "cuenta-prueba-7", email: EMAIL7, token: l },
    T_1400,
  );
  expect(conversion).toEqual(OK);
  expect(aSupabase(llamadas.slice(base)).length).toBeGreaterThan(0);
  expect(buscaPorEmail(llamadas.slice(base))).toEqual([]);
  expect(leadDe(LEAD7)).toMatchObject({ etapa_venta: "prueba", correo_estado: "terminado", correo_paso: 3 });
  expect(eventosDeEtapa(LEAD7).filter((e) => e === "prueba")).toHaveLength(1);
  expect(conversionesGuardadas()).toEqual([["escritura", "cuenta_creada", "cuenta-prueba-7"]]);
  expect(clavesDeLaTanda(LEAD7)).toEqual([`secuencia:${LEAD7}:se-e3`, `negocio:${LEAD7}`]);
  expect(salidaDe(`negocio:${LEAD7}`).carga).toEqual({ etapa: "prueba" });

  expect((await pasada(r, T_1410)).status).toBe(200);
  expect(crearNegocio).toHaveBeenCalledTimes(1);
  expect((crearNegocio.mock.calls[0][0] as LeadRow).email).toBe(EMAIL7);
  expect(crearNegocio.mock.calls[0][1]).toBe("prueba");
  expect(salidaDe(`negocio:${LEAD7}`)).toMatchObject({ estado: "hecha", id_externo: "9001" });
  expect(leadDe(LEAD7).crm_negocio_id).toBe("9001");
  expect(moverNegocio).not.toHaveBeenCalled();

  const correosAntes = correosEnCola(LEAD7);
  expect(correosAntes).toBe(1);
  expect((await pasada(r, "2026-12-30T13:00:00.000Z")).status).toBe(200);
  expect(correosEnCola(LEAD7)).toBe(correosAntes);
});

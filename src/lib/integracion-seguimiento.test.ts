import * as crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { publico } from "@/config/publico";
import { agendaCorreo, bajaCorreo } from "@/content/landing";
import { agendaDeOferta, rutaGracias } from "@/lib/calendly";
import { leadDelToken } from "@/lib/email/rutas";
import { firmarToken } from "@/lib/email/token";
import type { ProveedorCrm } from "@/lib/proveedores/crm";
import type { LeadRow } from "@/lib/supabase";
import { firmar, mensajeBrevoSalida } from "../../n8n/codigo/salidas.mjs";

// INT-1 · integración de la tanda C (seguimiento): un estudio de la oferta `escritura` entra a la secuencia SE, agenda
// su demo, su negocio aparece en el CRM, la etapa que el responsable mueve a mano vuelve al cerebro, eso dispara el
// correo que toca, el clic se mide y la baja lo saca. Supabase es un modelo en memoria (modelo de la API y de los dos
// triggers de `leads`, no la base) y el CRM, el reloj, el logger y `fetch` son dobles: nunca red real.

const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");

const SB_URL = "https://abcdefghijklmnopqrst.supabase.co";
const SECRETO_N8N = "prueba-prueba-prueba";
const SECRETO_CALENDLY = "calendly-prueba-prueba";
const TOKEN_BREVO = "brevo-prueba-prueba";
const SITIO = "https://ejemplo.cl";
const LEAD = "11111111-1111-4111-8111-111111111111";
const EMAIL = "cliente.prueba@ejemplo.cl";
const NOMBRE = "Ana Prueba";
const INV1 = "https://api.calendly.com/scheduled_events/EV1/invitees/INV1";

const HORA = 3_600_000;
const DIA = 24 * HORA;
const MARTES = "2026-12-15T13:00:00.000Z";

type Fila = Record<string, unknown>;
interface Llamada {
  metodo: string;
  url: string;
  cuerpo: unknown;
  headers: Record<string, string>;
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
// Supabase en memoria: filtros de PostgREST, incrustados, `rpc` y los triggers de `leads`
// ---------------------------------------------------------------------------------------------

const bd: Record<"leads" | "citas" | "salidas" | "lead_eventos" | "correo_eventos", Fila[]> = {
  leads: [],
  citas: [],
  salidas: [],
  lead_eventos: [],
  correo_eventos: [],
};
const llamadas: Llamada[] = [];
const fallosDelModelo: string[] = [];
let contador = 0;
let microsegundos = 0;
let inyectar: ((l: Llamada) => Response | null) | null = null;

const uuid = () => `11111111-0000-4000-8000-${String(++contador).padStart(12, "0")}`;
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
      const tabla = bd[nombre as keyof typeof bd];
      salida[nombre] = tabla.filter((f) => f.lead_id === fila.id).map((f) => proyectar(f, sub));
    }
  }
  return salida;
}

/** Columnas de `leads` cuyo cambio encola la copia al CRM (skill plataforma-automatizacion, `leads_crm_cambio`). */
const COLUMNAS_QUE_ENCOLAN = [
  "nombre",
  "telefono",
  "empresa",
  "paso_embudo",
  "calificacion",
  "consentimiento_marketing",
  "rol",
  "operaciones_mes",
  "mutuarias",
  "plazo",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "etapa_venta",
];

/** Escribe en `leads` y simula los triggers `leads_evento_cambio` y `leads_crm_cambio`. */
function escribirLead(fila: Fila, cambios: Fila) {
  const antes = { ...fila };
  Object.assign(fila, cambios);
  const ahora = new Date().toISOString();
  if ("etapa_venta" in cambios && cambios.etapa_venta !== antes.etapa_venta && cambios.etapa_venta != null) {
    bd.lead_eventos.push({ id: uuid(), lead_id: fila.id, etapa_venta: cambios.etapa_venta, creado_en: ahora });
  }
  if (COLUMNAS_QUE_ENCOLAN.some((c) => c in cambios && cambios[c] !== antes[c])) {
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
      creado_en: ahora,
    });
  }
}

function supabase(metodo: string, u: URL, cuerpo: unknown, prefer: string): Response {
  const ruta = u.pathname.replace("/rest/v1/", "");

  if ((ruta === "rpc/lead_por_email" || ruta === "rpc/lead_correo_por_email") && metodo === "POST") {
    const p = String((cuerpo as Fila).p_email ?? "").toLowerCase();
    return Response.json(bd.leads.filter((l) => String(l.email).toLowerCase() === p).map((l) => ({ ...l })));
  }

  if (!(ruta in bd)) throw new Error(`ruta no modelada: ${ruta}`);
  const tabla = bd[ruta as keyof typeof bd];

  if (metodo === "POST") {
    const entrada = cuerpo as Fila;
    const conflicto = u.searchParams.get("on_conflict");
    const existente = conflicto ? tabla.find((f) => f[conflicto] === entrada[conflicto]) : undefined;
    if (ruta === "citas") {
      if (existente) Object.assign(existente, entrada);
      else tabla.push({ id: uuid(), estado: "agendada", ...entrada });
    } else if (ruta === "salidas") {
      if (!existente) {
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
      filas = [...filas].sort((a, b) => (Date.parse(String(a[columna])) - Date.parse(String(b[columna]))) * (sentido === "desc" ? -1 : 1));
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
  const llamada: Llamada = { metodo, url, cuerpo, headers };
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

afterEach(() => {
  inyectar = null;
  expect(fallosDelModelo).toEqual([]);
});

afterAll(() => {
  // «En toda la prueba» ninguna llamada a Brevo, HubSpot ni Meta (n8n y el CRM son otros procesos).
  for (const l of llamadas) expect(l.url).not.toMatch(/api\.brevo\.com|api\.hubapi\.com|graph\.facebook\.com/);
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
  vi.stubEnv("CALENDLY_WEBHOOK_SECRET", SECRETO_CALENDLY);
  vi.stubEnv("BREVO_WEBHOOK_TOKEN", TOKEN_BREVO);
  vi.stubEnv("SITIO_URL", SITIO);
  // Sin HUBSPOT_TOKEN: nada habla con HubSpot; el CRM es el doble inyectado.
  delete process.env.HUBSPOT_TOKEN;
}

function reiniciar() {
  for (const tabla of Object.values(bd)) tabla.length = 0;
  for (const mock of [upsertContacto, crearNegocio, moverNegocio, negociosModificadosDesde]) mock.mockClear();
  negociosModificadosDesde.mockImplementation(async () => []);
  crm.actual = proveedorCrm;
  inyectar = null;
}

async function rutas() {
  vi.resetModules();
  return {
    pendientes: await import("@/app/api/salidas/pendientes/route"),
    hecha: await import("@/app/api/salidas/hecha/route"),
    etapas: await import("@/app/api/crm/etapas/route"),
    calendly: await import("@/app/api/calendly/route"),
    brevo: await import("@/app/api/email/brevo/route"),
    baja: await import("@/app/api/email/baja/route"),
  };
}
type R = Awaited<ReturnType<typeof rutas>>;

/** Prepara un caso: ambiente, base vacía y el CRM doble. */
async function preparar(iso: string = MARTES): Promise<R> {
  entorno();
  reiniciar();
  vi.setSystemTime(new Date(iso));
  return rutas();
}

const leadBase = (extra: Fila = {}): Fila => ({
  id: LEAD,
  email: EMAIL,
  nombre: NOMBRE,
  empresa: "Estudio Prueba",
  telefono: "+56911111111",
  oferta: "escritura",
  calificacion: "califica",
  consentimiento_marketing: true,
  rol: "titular",
  operaciones_mes: "6-15",
  mutuarias: "si",
  plazo: "este_mes",
  paso_embudo: "agendado",
  etapa_venta: null,
  correo_secuencia: null,
  correo_paso: null,
  correo_estado: null,
  correo_ultimo_envio: null,
  correo_ultimo_clic: null,
  correo_clics: null,
  correo_agendo_desde: null,
  interes: null,
  crm_negocio_id: null,
  hubspot_sincronizado: false,
  hubspot_intento_en: null,
  creado_en: new Date(Date.parse(MARTES) - 3 * HORA).toISOString(),
  ...extra,
});

const respuesta = async (res: Response) => ({ status: res.status, body: (await res.json()) as Record<string, unknown> });
const firmado = (cuerpo: string, desfaseMs = 0) => firmar(crypto, cuerpo, SECRETO_N8N, Date.now() + desfaseMs);
const cabeceraFirma = (cuerpo: string, firma: "ok" | "ninguna" | "vieja"): Record<string, string> =>
  firma === "ok" ? { "x-iapro-firma": firmado(cuerpo) } : firma === "vieja" ? { "x-iapro-firma": firmado(cuerpo, -600_000) } : {};

async function pasada(r: R, iso?: string, firma: "ok" | "ninguna" | "vieja" = "ok") {
  if (iso) vi.setSystemTime(new Date(iso));
  return respuesta(
    await r.pendientes.POST(
      new Request("http://localhost/api/salidas/pendientes", { method: "POST", body: "", headers: cabeceraFirma("", firma) }),
    ),
  );
}

/** `negocios`: la lista que trae el cuerpo (etiquetas del pipeline) o `null` = pasada sin parámetros. */
async function postEtapas(r: R, negocios: unknown[] | null, iso?: string, firma: "ok" | "ninguna" | "vieja" = "ok") {
  if (iso) vi.setSystemTime(new Date(iso));
  const cuerpo = negocios ? JSON.stringify(negocios) : "";
  return respuesta(
    await r.etapas.POST(
      new Request("http://localhost/api/crm/etapas", { method: "POST", body: cuerpo, headers: cabeceraFirma(cuerpo, firma) }),
    ),
  );
}

async function postHecha(r: R, id: string) {
  const cuerpo = JSON.stringify({ id });
  return respuesta(
    await r.hecha.POST(
      new Request("http://localhost/api/salidas/hecha", { method: "POST", body: cuerpo, headers: cabeceraFirma(cuerpo, "ok") }),
    ),
  );
}

async function postCalendly(r: R, evento: unknown, iso?: string) {
  if (iso) vi.setSystemTime(new Date(iso));
  const cuerpo = JSON.stringify(evento);
  return respuesta(
    await r.calendly.POST(
      new Request("http://localhost/api/calendly", {
        method: "POST",
        body: cuerpo,
        headers: { "calendly-webhook-signature": firmar(crypto, cuerpo, SECRETO_CALENDLY, Date.now()) },
      }),
    ),
  );
}

async function postBrevo(r: R, evento: unknown, autorizacion: string | null, iso?: string) {
  if (iso) vi.setSystemTime(new Date(iso));
  const headers: Record<string, string> = {};
  if (autorizacion) headers.authorization = autorizacion;
  return respuesta(
    await r.brevo.POST(new Request("http://localhost/api/email/brevo", { method: "POST", body: JSON.stringify(evento), headers })),
  );
}

/** Baja desde la página (formulario con `origen=pagina`) o en un clic del lector (`t` en el query string). */
async function postBaja(r: R, t: string, desdePagina: boolean) {
  if (desdePagina) {
    const form = new FormData();
    form.set("t", t);
    form.set("origen", "pagina");
    return r.baja.POST(new Request("http://localhost/api/email/baja", { method: "POST", body: form }));
  }
  return r.baja.POST(new Request(`http://localhost/api/email/baja?t=${encodeURIComponent(t)}`, { method: "POST" }));
}

const reservaDemo = (creada: string) => ({
  event: "invitee.created",
  payload: {
    email: EMAIL,
    uri: INV1,
    created_at: creada,
    reschedule_url: "https://calendly.com/reschedulings/AAAA",
    scheduled_event: {
      name: "Demo Escritura en un clic",
      start_time: "2026-12-17T13:00:00.000Z",
      location: { join_url: "https://meet.google.com/aaa-bbbb-ccc" },
    },
  },
});

const tablaDe = (l: Llamada) => new URL(l.url).pathname.replace("/rest/v1/", "");
const cuerpoDe = (l: Llamada) => (l.cuerpo ?? {}) as Fila;
const escrituras = (ls: Llamada[], tabla: string, metodo: string) => ls.filter((l) => l.metodo === metodo && tablaDe(l) === tabla);
const aSupabase = (ls: Llamada[]) => ls.filter((l) => l.url.startsWith(`${SB_URL}/rest/v1/`));
const lead = () => bd.leads.find((l) => l.id === LEAD) as Fila;
const clavesDelLead = () => bd.salidas.filter((s) => s.lead_id === LEAD).map((s) => String(s.clave));
/** Las salidas que encola la app para la secuencia y el negocio (ni la copia del trigger `crm:` ni los avisos de la demo). */
const clavesDeLaTanda = () => clavesDelLead().filter((c) => !c.startsWith("crm:") && !c.startsWith("aviso_cita:"));
const eventosDeEtapa = () => bd.lead_eventos.filter((e) => e.lead_id === LEAD).map((e) => e.etapa_venta);
const logsDesde = (l0: number, e0: number) =>
  [...logSpy.mock.calls.slice(l0), ...errSpy.mock.calls.slice(e0)]
    .map((args) => args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" "))
    .join("\n");

const ASUNTOS_SE: Record<number, string> = {
  1: "Así sale una escritura en menos de 5 minutos",
  2: "Lo que cambió en un estudio de Valparaíso",
  3: "Pruébalo con tu propia operación, gratis",
  4: "Tu operación, ahora en tu cuenta",
  5: "¿Qué te frenó?",
};

/** Los cinco leads de C3 y los instantes del diseño (§12.7), a partir de `MARTES`. */
function sembrarLosCinco() {
  const ahora = Date.parse(MARTES);
  const hace = (ms: number) => new Date(ahora - ms).toISOString();
  const id = (n: number) => `11111111-1111-4111-8111-11111111111${n}`;
  const activo = (n: number, paso: number, ultimo: string) =>
    leadBase({ id: id(n), creado_en: hace(30 * DIA), correo_secuencia: "se", correo_paso: paso, correo_estado: "activo", correo_ultimo_envio: ultimo, correo_clics: 0, interes: "frio" });
  const demoHecha = (n: number, paso: number, ultimo: string, demo: string) => {
    bd.lead_eventos.push({ id: uuid(), lead_id: id(n), etapa_venta: "demo_hecha", creado_en: demo });
    return leadBase({ id: id(n), creado_en: hace(30 * DIA), etapa_venta: "demo_hecha", correo_secuencia: "se", correo_paso: paso, correo_estado: "agendo", correo_ultimo_envio: ultimo, correo_clics: 0, interes: "frio" });
  };
  bd.leads.push(
    leadBase({ id: id(1) }),
    activo(2, 1, hace(3 * DIA)),
    activo(3, 2, hace(7 * DIA)),
    demoHecha(4, 1, hace(5 * DIA), hace(2 * DIA)),
    demoHecha(5, 4, hace(7 * DIA), hace(9 * DIA)),
  );
}

/** Corre dos pasadas (la primera encola, la segunda entrega) y devuelve los correos que n8n recibe. */
async function correosDeLaSecuencia(r: R) {
  await pasada(r, MARTES);
  const segunda = await pasada(r, "2026-12-15T13:10:00.000Z");
  expect(segunda.status).toBe(200);
  return segunda.body.salidas as Array<Record<string, unknown>>;
}

const URL_EN_TEXTO = /https?:\/\/[^\s"'<>)]+/g;

// ---------------------------------------------------------------------------------------------
// Los casos
// ---------------------------------------------------------------------------------------------

it("INT-1 · C1 · el lead recorre las etapas y los correos de la tanda", async () => {
  const r = await preparar();
  bd.leads.push(leadBase());
  expect(lead().etapa_venta).toBeNull();

  // 1. Pasada del martes 10:00 de Chile: el lead calificó hace 3 horas y entra con se-e1.
  const p1 = await pasada(r, MARTES);
  expect(p1.status).toBe(200);
  expect(lead()).toMatchObject({ correo_secuencia: "se", correo_paso: 1, correo_estado: "activo", interes: "frio" });
  expect(lead().etapa_venta ?? null).toBeNull();

  // 2. Calendly avisa la reserva de la demo: la etapa avanza y se encola el negocio.
  const c2 = await postCalendly(r, reservaDemo("2026-12-15T14:00:00.000Z"), "2026-12-15T14:00:00.000Z");
  expect(c2.status).toBeLessThan(300);
  expect(lead().etapa_venta).toBe("demo_agendada");
  expect(eventosDeEtapa()).toEqual(["demo_agendada"]);

  // 3. La pasada crea el negocio (una sola vez) y la secuencia saca al lead que agendó.
  const p3 = await pasada(r, "2026-12-15T14:10:00.000Z");
  expect(p3.status).toBe(200);
  expect(crearNegocio).toHaveBeenCalledTimes(1);
  expect(lead()).toMatchObject({ crm_negocio_id: "9001", correo_estado: "agendo", correo_agendo_desde: "se-e1" });

  // 4. El responsable mueve el negocio a «Demo hecha» en el CRM y la etapa vuelve al cerebro.
  const antesDe4 = llamadas.length;
  const p4 = await postEtapas(r, [{ idExterno: "9001", etapa: "Demo hecha", email: EMAIL }], "2026-12-16T13:00:00.000Z");
  expect(p4).toEqual({ status: 200, body: { ok: true, negocios: 1, aplicados: 1 } });
  expect(lead().etapa_venta).toBe("demo_hecha");
  expect(escrituras(llamadas.slice(antesDe4), "leads", "PATCH").map(cuerpoDe)).toEqual([{ etapa_venta: "demo_hecha" }]);
  expect(eventosDeEtapa()).toEqual(["demo_agendada", "demo_hecha"]);

  // 5. El viernes, 2 días después de la demo hecha, sale se-e4 (la rama de quien ya tuvo su demo, S4).
  const p5 = await pasada(r, "2026-12-18T13:00:00.000Z");
  expect(p5.status).toBe(200);
  expect(lead()).toMatchObject({ correo_paso: 4, correo_estado: "activo", correo_secuencia: "se" });

  // Lo que la app encoló para la tanda: la secuencia, el negocio y el movimiento a «Demo agendada» de la reserva (#173).
  const mover = `mover_negocio:${LEAD}:demo_agendada:${INV1}`;
  expect(clavesDeLaTanda()).toEqual([`secuencia:${LEAD}:se-e1`, `negocio:${LEAD}`, mover, `secuencia:${LEAD}:se-e4`]);
  expect(bd.salidas.filter((s) => s.tipo === "mover_negocio").map((s) => s.clave)).toEqual([mover]);
  expect(moverNegocio.mock.calls).toEqual([["9001", "demo_agendada"]]);
  // Los avisos de la demo (RF-48) son de la tanda B y salen con la misma reserva: gemelo de presencia del filtro de arriba.
  expect(clavesDelLead()).toContain(`aviso_cita:prospecto:${INV1}`);
  // Una sola creación del negocio y en la etapa de la reserva.
  expect(crearNegocio).toHaveBeenCalledTimes(1);
  expect(crearNegocio.mock.calls[0][1]).toBe("demo_agendada");
  expect(bd.salidas.find((s) => s.clave === `negocio:${LEAD}`)).toMatchObject({ estado: "hecha", id_externo: "9001" });
});

it("INT-1 · C2 · lo que vuelve del CRM avanza pero nunca retrocede ni rebota al CRM", async () => {
  const r = await preparar("2026-12-16T13:00:00.000Z");
  bd.leads.push(leadBase({ etapa_venta: "demo_hecha", crm_negocio_id: "9001", correo_secuencia: "se", correo_paso: 1, correo_estado: "agendo" }));
  const base = llamadas.length;

  const atras = await postEtapas(r, [{ idExterno: "9001", etapa: "Demo agendada", email: EMAIL }]);
  expect(atras).toEqual({ status: 200, body: { ok: true, negocios: 1, aplicados: 0 } });
  expect(escrituras(llamadas.slice(base), "leads", "PATCH")).toEqual([]);
  expect(lead().etapa_venta).toBe("demo_hecha");
  expect(bd.lead_eventos).toEqual([]);

  const baseAvance = llamadas.length;
  const avance = await postEtapas(r, [{ idExterno: "9001", etapa: "Cliente", email: EMAIL }]);
  expect(avance).toEqual({ status: 200, body: { ok: true, negocios: 1, aplicados: 1 } });
  const parches = escrituras(llamadas.slice(baseAvance), "leads", "PATCH");
  expect(parches).toHaveLength(1);
  expect(JSON.stringify(parches[0].cuerpo)).toBe('{"etapa_venta":"cliente"}');
  expect(lead().etapa_venta).toBe("cliente");
  expect(bd.lead_eventos.map((e) => e.etapa_venta)).toEqual(["cliente"]);

  // Nada rebota al CRM: ni una salida nueva escrita por la app ni una llamada al adaptador.
  expect(escrituras(llamadas.slice(base), "salidas", "POST")).toEqual([]);
  expect(crearNegocio).not.toHaveBeenCalled();
  expect(moverNegocio).not.toHaveBeenCalled();
  for (const p of escrituras(llamadas.slice(base), "leads", "PATCH")) expect(cuerpoDe(p).etapa_venta).not.toBe("demo_agendada");
});

it("INT-1 · C3 · los cinco correos salen armados y etiquetados para Brevo", async () => {
  const r = await preparar();
  sembrarLosCinco();

  const correos = await correosDeLaSecuencia(r);
  expect(correos).toHaveLength(5);
  const porEtiqueta = new Map(correos.map((c) => [String(c.etiqueta), c]));
  expect([...porEtiqueta.keys()].sort()).toEqual(["se-e1", "se-e2", "se-e3", "se-e4", "se-e5"]);

  const cargas = bd.salidas.filter((s) => s.tipo === "secuencia");
  expect(cargas).toHaveLength(5);
  for (const fila of cargas) {
    expect(Object.keys(fila.carga as Fila).sort()).toEqual(["asunto", "cabeceras", "destinatario", "etiqueta", "html", "texto"]);
  }

  for (let n = 1; n <= 5; n++) {
    const salida = porEtiqueta.get(`se-e${n}`) as Record<string, unknown>;
    expect(salida, `se-e${n}`).toBeDefined();
    expect(salida.destino).toBe("correo");
    expect(salida.destinatario).toBe(EMAIL);
    const mensaje = mensajeBrevoSalida(salida as unknown as Parameters<typeof mensajeBrevoSalida>[0], "remitente@ejemplo.cl", "responder@ejemplo.cl");
    expect(mensaje.tags).toEqual([`se-e${n}`]);
    expect(mensaje.subject).toBe(ASUNTOS_SE[n]);
    expect(Object.keys(mensaje.headers)).toEqual(expect.arrayContaining(["List-Unsubscribe", "List-Unsubscribe-Post"]));
    expect(mensaje.headers["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");

    const urls = [...String(salida.html).matchAll(URL_EN_TEXTO), ...String(salida.texto).matchAll(URL_EN_TEXTO)].map((m) => m[0]);
    expect(urls.length, `se-e${n} trae enlaces`).toBeGreaterThan(2);
    for (const url of urls) {
      const decodificada = decodeURIComponent(url.replaceAll("+", " "));
      for (const prohibido of [EMAIL, "@", NOMBRE, "Ana"]) expect(decodificada, `${url} lleva ${prohibido}`).not.toContain(prohibido);
    }
  }
  // Cada correo salió de su lead y una sola vez: una fila `enviado` por correo.
  expect(bd.correo_eventos.filter((e) => e.tipo === "enviado").map((e) => e.codigo).sort()).toEqual(["se-e1", "se-e2", "se-e3", "se-e4", "se-e5"]);
  expect(aSupabase(llamadas).length).toBeGreaterThan(10);
});

it("INT-1 · C4 · el negocio del CRM se crea una sola vez", async () => {
  const r = await preparar();
  bd.leads.push(leadBase());
  await pasada(r, MARTES);
  await postCalendly(r, reservaDemo("2026-12-15T14:00:00.000Z"), "2026-12-15T14:00:00.000Z");
  await pasada(r, "2026-12-15T14:10:00.000Z");
  // Estado del paso 3 de C1: negocio hecho con su id y el lead con `crm_negocio_id`.
  expect(bd.salidas.find((s) => s.clave === `negocio:${LEAD}`)).toMatchObject({ estado: "hecha", id_externo: "9001" });
  expect(lead().crm_negocio_id).toBe("9001");

  // n8n entrega y confirma los correos que quedaron en la cola (la secuencia y los avisos de la demo).
  const correos = bd.salidas.filter((s) => s.destino === "correo" && s.estado === "pendiente");
  expect(correos.length).toBeGreaterThanOrEqual(2);
  for (const c of correos) expect((await postHecha(r, String(c.id))).status).toBe(200);
  const estadosAntes = new Map(bd.salidas.map((s) => [s.clave, s.estado]));
  const base = llamadas.length;

  const a = await pasada(r, "2026-12-15T14:20:00.000Z");
  const b = await pasada(r, "2026-12-15T14:30:00.000Z");
  expect(a).toEqual({ status: 200, body: { salidas: [] } });
  expect(b).toEqual({ status: 200, body: { salidas: [] } });

  expect(crearNegocio).toHaveBeenCalledTimes(1);
  expect(crearNegocio.mock.calls[0][1]).toBe("demo_agendada");
  expect((crearNegocio.mock.calls[0][0] as LeadRow).email).toBe(EMAIL);
  const nuevas = llamadas.slice(base);
  const guardaNegocio = escrituras(nuevas, "leads", "PATCH").filter((l) => "crm_negocio_id" in cuerpoDe(l));
  expect(guardaNegocio).toEqual([]);
  for (const [clave, estado] of estadosAntes) {
    if (estado === "hecha") expect(bd.salidas.find((s) => s.clave === clave)?.estado, String(clave)).toBe("hecha");
  }
  expect(bd.salidas.filter((s) => s.clave === `negocio:${LEAD}`)).toHaveLength(1);
});

it("INT-1 · C5 · del correo a la agenda y del pie a la baja", async () => {
  const r = await preparar();
  bd.leads.push(leadBase());
  const correos = await correosDeLaSecuencia(r);
  const se1 = correos.find((c) => c.etiqueta === "se-e1") as Record<string, unknown>;
  expect(se1).toBeDefined();
  const texto = String(se1.texto);

  const agenda = /https:\/\/ejemplo\.cl\/agendar\?t=([^&\s]+)&utm_source=email[^\s)]*/.exec(texto);
  expect(agenda, "el correo trae el botón a /agendar").not.toBeNull();
  const tokenAgenda = (agenda as RegExpExecArray)[1];
  expect((agenda as RegExpExecArray)[0]).toBe(
    `https://ejemplo.cl/agendar?t=${tokenAgenda}&utm_source=email&utm_medium=se&utm_campaign=secuencia-se&utm_content=se-e1`,
  );
  const pie = /https:\/\/ejemplo\.cl\/email\/baja\?t=([^\s)>"]+)/.exec(texto);
  expect(pie, "el pie trae el enlace de baja").not.toBeNull();
  const tokenBaja = (pie as RegExpExecArray)[1];

  // Navegación del botón: el token resuelve al lead, que decide el calendario y la página de gracias.
  const resuelto = await leadDelToken(tokenAgenda, {
    secreto: SECRETO_N8N,
    token: undefined,
    supabase: { url: SB_URL, key: "sb_secret_x" },
    fetchImpl: fetchSimulado as typeof fetch,
  });
  expect(resuelto).toMatchObject({ ok: true, oferta: "escritura" });
  expect(agendaDeOferta("escritura", { escritura: publico.calendlyUrlEscritura }).url).toBe(publico.calendlyUrlEscritura);
  expect(rutaGracias("escritura")).toBe("/escritura/gracias");

  // Del pie a la baja: 303 a la vista que confirma, con su texto.
  const base = llamadas.length;
  const baja = await postBaja(r, tokenBaja, true);
  expect(baja.status).toBe(303);
  expect(baja.headers.get("location")).toBe("/email/baja?listo=1");
  expect(bajaCorreo.listoTitulo).toBe("Listo, ya no te escribiremos");
  expect(leer("src/app/email/baja/page.tsx")).toContain("bajaCorreo.listoTitulo");
  expect(lead()).toMatchObject({ correo_estado: "baja", consentimiento_marketing: false });
  expect(escrituras(llamadas.slice(base), "leads", "PATCH")).toHaveLength(1);
  expect(bd.correo_eventos.filter((e) => e.tipo === "baja").map((e) => ({ codigo: e.codigo, tipo: e.tipo }))).toEqual([
    { codigo: "se-e1", tipo: "baja" },
  ]);
});

it("INT-1 · C6 · cada puerta exige su credencial y cada token su uso", async () => {
  const r = await preparar();
  bd.leads.push(leadBase({ correo_secuencia: "se", correo_paso: 1, correo_estado: "activo", correo_ultimo_envio: MARTES, correo_clics: 0, interes: "frio" }));
  const base = llamadas.length;

  const rechazos = [
    await postEtapas(r, null, undefined, "ninguna"),
    await postEtapas(r, null, undefined, "vieja"),
    await pasada(r, undefined, "ninguna"),
    await pasada(r, undefined, "vieja"),
    await postBrevo(r, { event: "opened", email: EMAIL, tags: ["se-e1"] }, null),
    await postBrevo(r, { event: "opened", email: EMAIL, tags: ["se-e1"] }, "Bearer otro-token-otro"),
  ];
  for (const x of rechazos) expect(x.status).toBe(401);

  // Un token firmado para `agendar` no sirve para dar de baja.
  const tokenAgendar = firmarToken(LEAD, "agendar", SECRETO_N8N);
  const baja = await postBaja(r, tokenAgendar, false);
  expect(baja.status).toBeGreaterThanOrEqual(400);
  expect(escrituras(llamadas.slice(base), "leads", "PATCH")).toEqual([]);
  expect(bd.leads.every((l) => l.consentimiento_marketing === true)).toBe(true);
  expect(lead().correo_estado).toBe("activo");

  // Ninguna de esas puertas tocó Supabase ni el CRM.
  expect(llamadas.length).toBe(base);
  for (const mock of [upsertContacto, crearNegocio, moverNegocio, negociosModificadosDesde]) expect(mock).not.toHaveBeenCalled();

  // Sin el secreto, la ruta de etapas responde 503.
  delete process.env.N8N_HMAC_SECRET;
  const sinSecreto = await postEtapas(r, null);
  expect(sinSecreto.status).toBe(503);
  vi.stubEnv("N8N_HMAC_SECRET", SECRETO_N8N);
  expect(llamadas.length).toBe(base);

  // El token de `baja` no sirve para agendar: la página muestra «Este enlace ya no sirve».
  const noSirve = await leadDelToken(firmarToken(LEAD, "baja", SECRETO_N8N), {
    secreto: SECRETO_N8N,
    token: undefined,
    supabase: { url: SB_URL, key: "sb_secret_x" },
    fetchImpl: fetchSimulado as typeof fetch,
  });
  expect(noSirve).toEqual({ ok: false });
  expect(agendaCorreo.noValidoTitulo).toBe("Este enlace ya no sirve");
  expect(agendaCorreo.noValidoBoton).toBe("Ir al diagnóstico");
  expect(leer("src/app/agendar/page.tsx")).toContain("agendaCorreo.noValidoTitulo");

  // Gemelo de presencia: con su credencial, cada puerta sí trabaja.
  const base2 = llamadas.length;
  const conFirma = await postEtapas(r, [{ idExterno: "9001", etapa: "Demo agendada", email: EMAIL }]);
  expect(conFirma.status).toBe(200);
  expect((await pasada(r)).status).toBe(200);
  expect((await postBrevo(r, { event: "opened", email: EMAIL, tags: ["se-e1"] }, `Bearer ${TOKEN_BREVO}`)).status).toBe(200);
  expect(aSupabase(llamadas.slice(base2)).length).toBeGreaterThan(3);
});

it("INT-1 · C7 · el clic se mide, la baja saca al lead y nada se escribe dos veces", async () => {
  const r = await preparar("2026-12-18T15:00:00.000Z");
  bd.leads.push(
    leadBase({
      etapa_venta: "demo_hecha",
      crm_negocio_id: "9001",
      correo_secuencia: "se",
      correo_paso: 4,
      correo_estado: "activo",
      correo_ultimo_envio: "2026-12-18T13:00:00.000Z",
      correo_clics: 0,
      interes: "frio",
    }),
  );
  bd.lead_eventos.push({ id: uuid(), lead_id: LEAD, etapa_venta: "demo_hecha", creado_en: "2026-12-16T13:00:00.000Z" });
  const base = llamadas.length;
  const bearer = `Bearer ${TOKEN_BREVO}`;

  const clic = await postBrevo(
    r,
    { event: "click", email: EMAIL, tags: ["se-e4"], link: "https://ejemplo.cl/agendar?t=1.x" },
    bearer,
    "2026-12-18T15:00:00.000Z",
  );
  expect(clic.status).toBe(200);
  expect(lead()).toMatchObject({ correo_clics: 1, interes: "caliente" });
  expect(bd.correo_eventos.map((e) => ({ codigo: e.codigo, tipo: e.tipo }))).toEqual([{ codigo: "se-e4", tipo: "clic" }]);

  // Gemelo de presencia: sin la baja, el 25 le tocaría se-e5 (7 días después de se-e4). Se mira y se deshace.
  const foto = structuredClone(bd);
  await pasada(r, "2026-12-25T13:00:00.000Z");
  expect(clavesDeLaTanda()).toContain(`secuencia:${LEAD}:se-e5`);
  for (const tabla of Object.keys(bd) as Array<keyof typeof bd>) bd[tabla] = foto[tabla];

  // La baja llega con la etiqueta del correo: una sola fila y un solo PATCH a `leads`.
  const antesBaja = llamadas.length;
  const baja = await postBrevo(r, { event: "unsubscribed", email: EMAIL, tags: ["se-e4"] }, bearer, "2026-12-18T16:00:00.000Z");
  expect(baja.status).toBe(200);
  expect(lead()).toMatchObject({ correo_estado: "baja", consentimiento_marketing: false });
  expect(bd.correo_eventos.map((e) => ({ codigo: e.codigo, tipo: e.tipo }))).toEqual([
    { codigo: "se-e4", tipo: "clic" },
    { codigo: "se-e4", tipo: "baja" },
  ]);
  expect(escrituras(llamadas.slice(antesBaja), "leads", "PATCH")).toHaveLength(1);
  expect(escrituras(llamadas.slice(antesBaja), "correo_eventos", "POST")).toHaveLength(1);

  // La pasada del 25 ya no le manda nada.
  const antesDel25 = bd.salidas.filter((s) => s.destino === "correo").length;
  await pasada(r, "2026-12-25T13:00:00.000Z");
  expect(clavesDelLead()).not.toContain(`secuencia:${LEAD}:se-e5`);
  expect(bd.salidas.filter((s) => s.destino === "correo")).toHaveLength(antesDel25);

  // La copia al CRM la encola el trigger de `leads`: la app no escribe ninguna salida `crm`.
  const salidasEscritas = escrituras(llamadas.slice(base), "salidas", "POST").filter((l) => cuerpoDe(l).destino === "crm");
  expect(salidasEscritas).toEqual([]);
});

it("INT-1 · C8 · con el CRM o Supabase caídos nadie se queda sin avanzar", async () => {
  const activo = () =>
    leadBase({ correo_secuencia: "se", correo_paso: 1, correo_estado: "activo", correo_ultimo_envio: new Date(Date.parse(MARTES) - 3 * DIA).toISOString(), correo_clics: 0, interes: "frio" });
  const l0 = logSpy.mock.calls.length;
  const e0 = errSpy.mock.calls.length;

  // (a) El CRM no responde al buscar negocios.
  let r = await preparar();
  bd.leads.push(activo());
  negociosModificadosDesde.mockRejectedValue(new Error("HubSpot respondió 500 al buscar negocios"));
  const baseA = llamadas.length;
  const a = await postEtapas(r, null);
  expect(a).toEqual({ status: 502, body: { ok: false } });
  expect(negociosModificadosDesde).toHaveBeenCalledTimes(1);
  expect(escrituras(llamadas.slice(baseA), "leads", "PATCH")).toEqual([]);

  // (b) Supabase responde 500 al encolar se-e2: el lead no avanza de paso y la pasada igual contesta lo que leyó.
  r = await preparar();
  bd.leads.push(activo());
  bd.salidas.push({
    id: uuid(),
    destino: "correo",
    tipo: "aviso_cita",
    clave: "aviso_cita:prospecto:previo",
    lead_id: LEAD,
    carga: { destinatario: EMAIL, asunto: "Aviso previo", html: "<p>Aviso</p>", texto: "Aviso" },
    estado: "pendiente",
    intentos: 0,
    error: null,
    creado_en: new Date(Date.parse(MARTES) - HORA).toISOString(),
  });
  inyectar = (l) => (l.metodo === "POST" && tablaDe(l) === "salidas" ? new Response("falla", { status: 500 }) : null);
  const baseB = llamadas.length;
  const b = await pasada(r, MARTES);
  inyectar = null;
  expect(b.status).toBe(200);
  expect((b.body.salidas as Array<Record<string, unknown>>).map((s) => s.asunto)).toEqual(["Aviso previo"]);
  expect(escrituras(llamadas.slice(baseB), "salidas", "POST").length).toBeGreaterThanOrEqual(1);
  expect(lead().correo_paso).toBe(1);
  expect(escrituras(llamadas.slice(baseB), "leads", "PATCH").filter((l) => "correo_paso" in cuerpoDe(l))).toEqual([]);
  expect(bd.salidas.some((s) => String(s.clave).endsWith("se-e2"))).toBe(false);

  // (c) Sin SUPABASE_URL, la baja desde la página vuelve a la vista con el aviso de error.
  r = await preparar();
  bd.leads.push(activo());
  delete process.env.SUPABASE_URL;
  const token = firmarToken(LEAD, "baja", SECRETO_N8N);
  const baseC = llamadas.length;
  const c = await postBaja(r, token, true);
  expect(c.status).toBe(303);
  expect(c.headers.get("location")).toBe(`/email/baja?t=${token}&error=1`);
  expect(bajaCorreo.error).toBe("No pudimos completar la baja. Inténtalo de nuevo en unos minutos o escríbenos a contacto@iapro.cl.");
  expect(leer("src/app/email/baja/page.tsx")).toContain("bajaCorreo.error");
  expect(llamadas.length).toBe(baseC);
  expect(lead().correo_estado).toBe("activo");

  const logs = logsDesde(l0, e0);
  expect(logs.length).toBeGreaterThan(0);
  for (const prohibido of [EMAIL, NOMBRE, SECRETO_N8N, "sb_secret_"]) expect(logs).not.toContain(prohibido);
});

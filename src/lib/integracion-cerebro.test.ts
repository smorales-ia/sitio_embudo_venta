import * as crypto from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { HUBSPOT_UPSERT_URL } from "@/lib/hubspot";
import type { CorreoArmado } from "@/lib/proveedores/correo";
import { firmar, mensajeBrevoSalida, type SalidaCorreoApp } from "../../n8n/codigo/salidas.mjs";

// INT-1 · integración de la tanda A: un lead de la oferta `escritura` entra por POST /api/lead, la base (en memoria)
// le encola su salida al CRM y la pasada de POST /api/salidas/pendientes la ve nacer `hecha` o la reintenta con el
// adaptador de HubSpot; un correo encolado llega armado a n8n; una salida de negocio espera. Los casos comparten el
// estado en memoria y corren en orden (C4 → C7 → C13); C9 y C14 miran todo lo ocurrido, por eso van al final.

const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");

const SB_URL = "https://abcdefghijklmnopqrst.supabase.co";
const SB = { url: SB_URL, key: "sb_secret_x" };
const SECRETO = "prueba-prueba-prueba";
const EMAIL = "prueba@estudio.cl";
const TELEFONO = "+56911111111";
const T1 = new Date("2026-12-15T12:00:00.000Z");
const hora = (hhmm: string) => new Date(`2026-12-15T${hhmm}:00.000Z`);

type Fila = Record<string, unknown>;
interface Llamada {
  metodo: string;
  url: string;
  cuerpo: unknown;
  headers: Record<string, string>;
}

// ---------------------------------------------------------------------------------------------
// Supabase y HubSpot en memoria (modelo de la base, no la base: el trigger real se prueba por su texto)
// ---------------------------------------------------------------------------------------------

let leads: Fila[] = [];
let salidas: Fila[] = [];
let hubspot: "arriba" | "caido" = "arriba";
let contador = 100;
const llamadas: Llamada[] = [];
const logsCola: string[] = [];

const uuid = () => `00000000-0000-4000-8000-${String(++contador).padStart(12, "0")}`;
const reloj = () => new Date().toISOString();

/** Columnas de `leads` cuyo cambio encola una salida `crm` (RF-42 · C13). `hubspot_*` y `oferta` no encolan. */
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
  "plazo",
  "operaciones_mes",
  "mutuarias",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "etapa_venta",
];
const RESERVADOS = new Set(["select", "order", "limit", "offset", "on_conflict"]);

function encolarCrm(lead: Fila) {
  const clave = `crm:${String(lead.id)}:${reloj()}`;
  if (salidas.some((s) => s.clave === clave)) return;
  salidas.push({
    id: uuid(),
    destino: "crm",
    tipo: "upsert_contacto",
    lead_id: lead.id,
    carga: {},
    clave,
    estado: "pendiente",
    intentos: 0,
    error: null,
    creado_en: reloj(),
    hecha_en: null,
    id_externo: null,
  });
}

const cumple = (fila: Fila, u: URL) =>
  [...u.searchParams].every(([columna, valor]) => {
    if (RESERVADOS.has(columna)) return true;
    if (valor.startsWith("eq.")) return String(fila[columna]) === valor.slice(3);
    if (valor.startsWith("lt.")) return Number(fila[columna]) < Number(valor.slice(3));
    if (valor.startsWith("in.(")) return valor.slice(4, -1).split(",").includes(String(fila[columna]));
    throw new Error(`filtro no modelado: ${columna}`);
  });

function pick(fila: Fila, columnas: string[]): Fila {
  const salida: Fila = {};
  for (const c of columnas) salida[c] = fila[c] ?? null;
  return salida;
}

function supabase(metodo: string, u: URL, cuerpo: unknown): Response {
  const tabla = u.pathname.replace("/rest/v1/", "");
  if (tabla === "leads" && metodo === "POST") {
    const entrada = cuerpo as Fila;
    const existente = leads.find((l) => l.email === entrada.email);
    if (!existente) {
      const nuevo: Fila = {
        id: uuid(),
        oferta: "diagnostico",
        hubspot_sincronizado: false,
        creado_en: reloj(),
        ...entrada,
      };
      leads.push(nuevo);
      encolarCrm(nuevo);
    } else {
      const cambia = COLUMNAS_QUE_ENCOLAN.some((c) => c in entrada && entrada[c] !== existente[c]);
      Object.assign(existente, entrada);
      if (cambia) encolarCrm(existente);
    }
    return new Response(null, { status: 201 });
  }
  if (tabla === "salidas") {
    if (metodo === "POST") {
      const entrada = cuerpo as Fila;
      if (!salidas.some((s) => s.clave === entrada.clave)) {
        salidas.push({
          id: uuid(),
          estado: "pendiente",
          intentos: 0,
          error: null,
          hecha_en: null,
          id_externo: null,
          lead_id: null,
          creado_en: reloj(),
          ...entrada,
        });
      }
      return new Response(null, { status: 201 });
    }
    if (metodo === "PATCH") {
      for (const fila of salidas.filter((s) => cumple(s, u))) Object.assign(fila, cuerpo);
      return new Response(null, { status: 204 });
    }
    if (metodo === "GET") {
      const seleccion = u.searchParams.get("select") ?? "*";
      const embebido = /leads\(([^)]*)\)/.exec(seleccion);
      const columnas = seleccion
        .replace(/leads\([^)]*\)/, "")
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);
      let filas = salidas.filter((s) => cumple(s, u));
      const orden = u.searchParams.get("order");
      if (orden) {
        const col = orden.split(".")[0];
        filas = [...filas].sort((a, b) => String(a[col]).localeCompare(String(b[col])));
      }
      const limite = u.searchParams.get("limit");
      if (limite) filas = filas.slice(0, Number(limite));
      const resultado = filas.map((fila) => {
        const salida = pick(fila, columnas);
        if (embebido) {
          const lead = leads.find((l) => l.id === fila.lead_id);
          salida.leads = lead ? (embebido[1] === "*" ? { ...lead } : pick(lead, embebido[1].split(","))) : null;
        }
        return salida;
      });
      return Response.json(resultado);
    }
  }
  return new Response("sin modelar", { status: 500 });
}

async function fetchSimulado(entrada: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = String(entrada);
  const metodo = init?.method ?? "GET";
  const cuerpo = typeof init?.body === "string" && init.body !== "" ? (JSON.parse(init.body) as unknown) : undefined;
  llamadas.push({ metodo, url, cuerpo, headers: { ...(init?.headers as Record<string, string> | undefined) } });
  if (url.startsWith(SB_URL)) return supabase(metodo, new URL(url), cuerpo);
  if (url === HUBSPOT_UPSERT_URL && metodo === "POST") {
    return hubspot === "arriba" ? Response.json({ status: "COMPLETE" }) : new Response("caido", { status: 400 });
  }
  if (metodo === "GET" && url.startsWith("https://api.hubapi.com/crm/v3/objects/contacts/")) {
    return Response.json({ id: "501", properties: { hs_object_id: "501", email: EMAIL } });
  }
  if (metodo === "GET" && url === "https://api.hubapi.com/crm/v3/pipelines/deals") {
    // RF-51: el portal todavía no tiene el pipeline «Escritura en un clic» (lo crea el responsable en la última tanda)
    return Response.json({ results: [{ id: "p-ventas", label: "Pipeline de ventas", stages: [] }] });
  }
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

afterAll(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  logSpy.mockRestore();
  errSpy.mockRestore();
});

function entorno(crm?: string) {
  vi.unstubAllEnvs();
  vi.stubEnv("SUPABASE_URL", SB_URL);
  vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_x");
  vi.stubEnv("HUBSPOT_TOKEN", "pat-123");
  vi.stubEnv("N8N_HMAC_SECRET", SECRETO);
  delete process.env.CRM_PROVEEDOR;
  if (crm) vi.stubEnv("CRM_PROVEEDOR", crm);
}

function reiniciar() {
  leads = [];
  salidas = [];
  hubspot = "arriba";
}

async function cargarRutas() {
  vi.resetModules();
  return {
    lead: await import("@/app/api/lead/route"),
    pendientes: await import("@/app/api/salidas/pendientes/route"),
    hecha: await import("@/app/api/salidas/hecha/route"),
    cola: await import("@/lib/salidas"),
  };
}

type Ruta = { POST: (request: Request) => Promise<Response> };

async function postLead(rutas: { lead: Ruta }, cuerpo: unknown) {
  const res = await rutas.lead.POST(
    new Request("http://localhost/api/lead", {
      method: "POST",
      body: JSON.stringify(cuerpo),
      headers: { "content-type": "application/json" },
    }),
  );
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

/** Llama a una ruta de la cola; `firma` = "n8n" firma con el secreto de n8n, `null` no manda el header. */
async function colaPost(modulo: Ruta, cuerpo: string, firma: string | null = "n8n") {
  const headers: Record<string, string> = { "content-type": "application/json" };
  const valor = firma === "n8n" ? firmar(crypto, cuerpo, SECRETO, Date.now()) : firma;
  if (valor !== null) headers["x-iapro-firma"] = valor;
  const l0 = logSpy.mock.calls.length;
  const e0 = errSpy.mock.calls.length;
  const res = await modulo.POST(new Request("http://localhost/api/salidas", { method: "POST", body: cuerpo, headers }));
  const texto = await res.text();
  const nuevos = [...logSpy.mock.calls.slice(l0), ...errSpy.mock.calls.slice(e0)];
  for (const args of nuevos) logsCola.push(args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" "));
  return {
    status: res.status,
    texto,
    body: JSON.parse(texto) as Record<string, unknown>,
    cache: res.headers.get("cache-control"),
  };
}

const ajena = (cuerpo: string) => firmar(crypto, cuerpo, "otro-secreto-otro", Date.now());
const cuerpoDe = (l: Llamada) => l.cuerpo as Record<string, unknown>;
const desde = (base: number) => llamadas.slice(base);
const aSupabaseSalidas = (l: Llamada) => new URL(l.url).pathname === "/rest/v1/salidas";
const parchesSalidas = (base: number) => desde(base).filter((l) => l.metodo === "PATCH" && aSupabaseSalidas(l));
const aHubspot = (base: number) => desde(base).filter((l) => l.url.startsWith("https://api.hubapi.com"));
const porClave = (clave: string) => salidas.find((s) => s.clave === clave) as Fila;

const CARGA_CORREO: CorreoArmado = {
  destinatario: EMAIL,
  asunto: "Asunto de prueba",
  html: "<p>Hola</p>",
  texto: "Hola",
  cabeceras: { "List-Unsubscribe": "<https://sitio-prueba.cl/baja?t=x>" },
};
const cargaCorreo = { ...CARGA_CORREO, nombre: "Cliente Prueba", etiqueta: "aviso-cita-prueba", telefono: TELEFONO };

let idLead = "";
let instantaneaC6: { leads: Fila[]; salidas: Fila[] } = { leads: [], salidas: [] };
let idCorreo1 = "";

describe("INT-1 · integración de la cola de salida (migración, adaptadores y rutas)", () => {
  // -------------------------------------------------------------------------------------------
  // Permisos
  // -------------------------------------------------------------------------------------------
  it("C1 · solo n8n con su firma entra a la cola", async () => {
    reiniciar();
    entorno();
    vi.setSystemTime(T1);
    const { pendientes, hecha } = await cargarRutas();
    const cuerpoHecha = JSON.stringify({ id: "00000000-0000-4000-8000-000000000001" });

    const base = llamadas.length;
    for (const firma of [null, "ajena"]) {
      const p = await colaPost(pendientes, "", firma === "ajena" ? ajena("") : null);
      const h = await colaPost(hecha, cuerpoHecha, firma === "ajena" ? ajena(cuerpoHecha) : null);
      expect(p.status).toBe(401);
      expect(p.body).toEqual({ ok: false });
      expect(h.status).toBe(401);
      expect(h.body).toEqual({ ok: false });
    }
    expect(llamadas.length).toBe(base);

    const p = await colaPost(pendientes, "");
    expect(p.status).toBe(200);
    expect(p.body).toEqual({ salidas: [] });
    expect(p.cache).toBe("no-store");
    const h = await colaPost(hecha, cuerpoHecha);
    expect(h.status).toBe(404);
    expect(h.body).toEqual({ ok: false });
    expect(llamadas.length).toBeGreaterThan(base); // gemelo de presencia: con firma sí se consulta la base

    delete process.env.N8N_HMAC_SECRET;
    const sinSecreto = llamadas.length;
    const p503 = await colaPost(pendientes, "");
    const h503 = await colaPost(hecha, cuerpoHecha);
    expect(p503.status).toBe(503);
    expect(p503.body).toEqual({ ok: false });
    expect(h503.status).toBe(503);
    expect(h503.body).toEqual({ ok: false });
    expect(llamadas.length).toBe(sinSecreto);
  });

  it("C2 · n8n solo llama a las rutas de la cola que existen", async () => {
    const workflow = JSON.parse(leer("n8n/workflows/pruebas/embudo-salidas.json")) as {
      nodes: Array<{ type: string; parameters: { jsCode?: string } }>;
    };
    const codigo = workflow.nodes.find((n) => n.type === "n8n-nodes-base.code")?.parameters.jsCode ?? "";
    const rutas = new Set([...codigo.matchAll(/["'`](\/api\/[^"'`\s]*)["'`]/g)].map((m) => m[1]));
    expect([...rutas].sort()).toEqual(["/api/salidas/hecha", "/api/salidas/pendientes"]);

    const cargadores: Record<string, () => Promise<{ POST?: unknown }>> = {
      "/api/salidas/pendientes": () => import("@/app/api/salidas/pendientes/route"),
      "/api/salidas/hecha": () => import("@/app/api/salidas/hecha/route"),
    };
    for (const ruta of rutas) {
      expect(existsSync(new URL(`src/app${ruta}/route.ts`, RAIZ))).toBe(true);
      expect(cargadores[ruta]).toBeDefined();
      const modulo = await cargadores[ruta]();
      expect(typeof modulo.POST).toBe("function");
    }
  });

  it("C3 · ninguna clave pública entra y service_role puede lo que la cola usa", () => {
    const texto = leer("supabase/migrations/20261214120000_embudo_escritura.sql")
      .toLowerCase()
      .replace(/--[^\n]*/g, "")
      .replace(/\s+/g, " ");
    const tablas = [...texto.matchAll(/create table if not exists public\.(\w+)/g)].map((m) => m[1]);
    const vistas = [...texto.matchAll(/create or replace view public\.(\w+)/g)].map((m) => m[1]);
    const objetos = [...tablas, ...vistas];
    for (const esperado of ["citas", "salidas", "correo_eventos", "publicaciones", "interacciones", "conversiones", "embudo_metrica"]) {
      expect(objetos).toContain(esperado);
    }
    const sentencias = texto.split(";").map((s) => s.trim());
    const nombra = (s: string, objeto: string) => new RegExp(`public\\.${objeto}(?!\\w)`).test(s);

    for (const tabla of tablas) expect(texto).toContain(`alter table public.${tabla} enable row level security`);
    for (const objeto of objetos) {
      expect(
        sentencias.some(
          (s) => s.startsWith("revoke all on") && nombra(s, objeto) && s.endsWith("from anon, authenticated"),
        ),
      ).toBe(true);
      const grants = sentencias.filter((s) => s.startsWith("grant ") && nombra(s, objeto));
      expect(grants.some((s) => s.endsWith(" to service_role"))).toBe(true);
      for (const g of grants) expect(g.slice(g.indexOf(" to ") + 4)).not.toMatch(/\b(anon|authenticated|public)\b/);
    }
    expect(texto).not.toContain("create policy");

    const grantSalidas = sentencias.find(
      (s) => s.startsWith("grant ") && nombra(s, "salidas") && s.endsWith(" to service_role"),
    ) as string;
    expect(grantSalidas).toBeDefined();
    const privilegios = grantSalidas
      .slice("grant ".length, grantSalidas.indexOf(" on "))
      .split(",")
      .map((p) => p.trim());
    expect(privilegios.includes("all") || ["select", "insert", "update"].every((p) => privilegios.includes(p))).toBe(true);
  });

  // -------------------------------------------------------------------------------------------
  // Estados: la salida `crm` de un lead `escritura`
  // -------------------------------------------------------------------------------------------
  it("C4 · paso 1 de escritura: queda en Supabase con su oferta y su salida crm pendiente", async () => {
    reiniciar();
    entorno();
    vi.setSystemTime(T1);
    const rutas = await cargarRutas();

    const r = await postLead(rutas, {
      email: EMAIL,
      paso: "contacto",
      nombre: "Cliente Prueba",
      empresa: "Estudio Prueba",
      aceptaPrivacidad: true,
      oferta: "escritura",
    });
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ ok: true, guardadoEnSupabase: true, guardadoEnHubSpot: true });
    expect(leads).toHaveLength(1);
    expect(leads[0]).toMatchObject({
      oferta: "escritura",
      hubspot_sincronizado: true,
      hubspot_intento_en: "2026-12-15T12:00:00.000Z",
    });
    idLead = String(leads[0].id);
    expect(salidas).toHaveLength(1);
    expect(salidas[0]).toMatchObject({
      destino: "crm",
      tipo: "upsert_contacto",
      estado: "pendiente",
      intentos: 0,
      lead_id: idLead,
    });
  });

  it("C5 · la salida del paso 1 nace hecha sin llamar al CRM", async () => {
    entorno();
    vi.setSystemTime(hora("12:01"));
    const { pendientes } = await cargarRutas();
    const base = llamadas.length;

    const r = await colaPost(pendientes, "");
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ salidas: [] });
    expect(salidas[0]).toMatchObject({ estado: "hecha", hecha_en: "2026-12-15T12:01:00.000Z", intentos: 0 });
    expect(aHubspot(base)).toHaveLength(0);
    const parches = parchesSalidas(base);
    expect(parches).toHaveLength(1);
    expect(parches[0].url).toContain(`id=eq.${String(salidas[0].id)}`);
    expect(cuerpoDe(parches[0])).toEqual({ estado: "hecha", hecha_en: "2026-12-15T12:01:00.000Z" });
  });

  it("C6 · paso 2 con HubSpot caído: la persona sigue y la salida queda pendiente", async () => {
    entorno();
    hubspot = "caido";
    vi.setSystemTime(hora("12:05"));
    const rutas = await cargarRutas();
    const base = llamadas.length;

    const r = await postLead(rutas, {
      email: EMAIL,
      paso: "preguntas",
      oferta: "escritura",
      calificacion: "califica",
      respuestasEscritura: { rol: "titular", operaciones: "6-15", mutuarias: "si", plazo: "este_mes" },
    });
    expect(r.status).toBe(202);
    expect(r.body).toEqual({ ok: true, guardadoEnSupabase: true, guardadoEnHubSpot: false });
    expect(leads).toHaveLength(1);
    expect(leads[0]).toMatchObject({
      oferta: "escritura",
      paso_embudo: "preguntas",
      rol: "titular",
      operaciones_mes: "6-15",
      mutuarias: "si",
      plazo: "este_mes",
      nombre: "Cliente Prueba",
      hubspot_sincronizado: false,
      hubspot_intento_en: "2026-12-15T12:05:00.000Z",
    });
    expect(salidas).toHaveLength(2);
    expect(salidas[0].estado).toBe("hecha");
    expect(salidas[1]).toMatchObject({
      destino: "crm",
      tipo: "upsert_contacto",
      estado: "pendiente",
      intentos: 0,
      creado_en: "2026-12-15T12:05:00.000Z",
      lead_id: idLead,
    });
    expect(parchesSalidas(base)).toHaveLength(0);

    const upserts = desde(base).filter((l) => l.url === HUBSPOT_UPSERT_URL);
    expect(upserts).toHaveLength(1);
    const props = (cuerpoDe(upserts[0]).inputs as Array<{ properties: Record<string, string> }>)[0].properties;
    expect(Object.keys(props)).toContain("iapro_paso_embudo");
    for (const clave of ["iapro_rol", "iapro_plazo", "iapro_oferta"]) expect(Object.keys(props)).not.toContain(clave);

    hubspot = "arriba";
    instantaneaC6 = structuredClone({ leads, salidas });
  });

  it("C7 · la pasada de la app reintenta lo que HubSpot no recibió, con los datos del lead", async () => {
    entorno();
    hubspot = "arriba";
    vi.setSystemTime(hora("12:15"));
    const { pendientes } = await cargarRutas();
    const base = llamadas.length;

    const r = await colaPost(pendientes, "");
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ salidas: [] });

    const upserts = desde(base).filter((l) => l.url === HUBSPOT_UPSERT_URL && l.metodo === "POST");
    expect(upserts).toHaveLength(1);
    expect(upserts[0].headers.Authorization).toBe("Bearer pat-123");
    const props = (cuerpoDe(upserts[0]).inputs as Array<{ properties: Record<string, string> }>)[0].properties;
    expect(props).toEqual({
      email: EMAIL,
      firstname: "Cliente Prueba",
      company: "Estudio Prueba",
      iapro_paso_embudo: "preguntas",
      iapro_calificacion: "califica",
      iapro_plazo: "este_mes",
    });
    expect(desde(base).some((l) => l.url.includes("/crm/v3/properties"))).toBe(false);
    expect(salidas[1]).toMatchObject({ estado: "hecha", hecha_en: "2026-12-15T12:15:00.000Z", id_externo: "501" });
    expect(salidas[0].hecha_en).toBe("2026-12-15T12:01:00.000Z");
  });

  it("C8 · con el CRM en ninguno la salida espera sin perder intentos", async () => {
    // El estado de partida es el que dejó C6; el actual (tras C7) se devuelve al terminar.
    const actual = structuredClone({ leads, salidas });
    ({ leads, salidas } = structuredClone(instantaneaC6));
    try {
      entorno("ninguno");
      vi.setSystemTime(hora("12:15"));
      const { pendientes } = await cargarRutas();
      const base = llamadas.length;

      const r = await colaPost(pendientes, "");
      expect(r.status).toBe(200);
      expect(r.body).toEqual({ salidas: [] });
      expect(desde(base).some((l) => l.metodo === "GET" && l.url.includes("destino=eq.crm"))).toBe(true);
      expect(aHubspot(base)).toHaveLength(0);
      expect(salidas[1]).toMatchObject({ estado: "pendiente", intentos: 0 });
    } finally {
      ({ leads, salidas } = actual);
    }
  });

  // -------------------------------------------------------------------------------------------
  // Documentos y estados: una salida `correo`
  // -------------------------------------------------------------------------------------------
  it("C10 · un correo encolado llega a n8n armado para Brevo, sin el teléfono", async () => {
    entorno();
    vi.setSystemTime(hora("12:20"));
    const { pendientes, cola } = await cargarRutas();
    const base = llamadas.length;

    const encolada = await cola.encolarSalida(
      { destino: "correo", tipo: "aviso_cita", clave: "aviso_cita:prueba:1", leadId: idLead, carga: cargaCorreo },
      SB,
    );
    expect(encolada.ok).toBe(true);
    const altas = desde(base).filter((l) => l.metodo === "POST" && aSupabaseSalidas(l));
    expect(altas).toHaveLength(1);
    expect(cuerpoDe(altas[0])).toMatchObject({ destino: "correo", clave: "aviso_cita:prueba:1", lead_id: idLead });

    const r = await colaPost(pendientes, "");
    const cuerpo = r.body as { salidas: SalidaCorreoApp[] };
    expect(r.status).toBe(200);
    expect(cuerpo.salidas).toHaveLength(1);
    idCorreo1 = cuerpo.salidas[0].id;
    expect(idCorreo1).toBe(String(porClave("aviso_cita:prueba:1").id));
    expect(mensajeBrevoSalida(cuerpo.salidas[0], "hola@correo-prueba.cl", "contacto@correo-prueba.cl")).toEqual({
      sender: { name: "iapro", email: "hola@correo-prueba.cl" },
      to: [{ email: EMAIL, name: "Cliente Prueba" }],
      replyTo: { email: "contacto@correo-prueba.cl" },
      subject: "Asunto de prueba",
      htmlContent: "<p>Hola</p>",
      textContent: "Hola",
      headers: { "List-Unsubscribe": "<https://sitio-prueba.cl/baja?t=x>" },
      tags: ["aviso-cita-prueba"],
    });
    expect(r.texto).not.toContain(TELEFONO);
    expect(desde(base).length).toBeGreaterThan(1);
    expect(desde(base).every((l) => l.url.startsWith(SB_URL))).toBe(true);
  });

  it("C11 · n8n confirma el correo una vez y la confirmación repetida no cambia nada", async () => {
    entorno();
    vi.setSystemTime(hora("12:20"));
    const { pendientes, hecha } = await cargarRutas();
    const confirmacion = JSON.stringify({ id: idCorreo1, idExterno: "<msg-1@brevo>" });

    const base = llamadas.length;
    const primera = await colaPost(hecha, confirmacion);
    expect(primera.status).toBe(200);
    expect(primera.body).toEqual({ ok: true });
    expect(parchesSalidas(base)).toHaveLength(1);

    const baseRepetida = llamadas.length;
    const segunda = await colaPost(hecha, confirmacion);
    expect(segunda.status).toBe(200);
    expect(segunda.body).toEqual({ ok: true });
    expect(parchesSalidas(baseRepetida)).toHaveLength(0);
    expect(desde(baseRepetida).length).toBeGreaterThan(0);

    expect(porClave("aviso_cita:prueba:1")).toMatchObject({
      estado: "hecha",
      id_externo: "<msg-1@brevo>",
      hecha_en: "2026-12-15T12:20:00.000Z",
    });
    const pasada = await colaPost(pendientes, "");
    expect(pasada.body).toEqual({ salidas: [] });
  });

  it("C12 · cinco errores de n8n dejan el correo fallida y fuera de la cola", async () => {
    entorno();
    vi.setSystemTime(hora("12:20"));
    const { pendientes, hecha, cola } = await cargarRutas();
    await cola.encolarSalida(
      { destino: "correo", tipo: "aviso_cita", clave: "aviso_cita:prueba:2", leadId: idLead, carga: cargaCorreo },
      SB,
    );
    const fila = porClave("aviso_cita:prueba:2");
    const id = String(fila.id);

    const antes = (await colaPost(pendientes, "")).body as { salidas: SalidaCorreoApp[] };
    expect(antes.salidas.map((s) => s.id)).toEqual([id]); // gemelo de presencia: mientras queda pendiente se entrega

    const error = JSON.stringify({ id, error: "Brevo respondió 400" });
    for (let n = 1; n <= 5; n++) {
      const r = await colaPost(hecha, error);
      expect(r.status).toBe(200);
      expect(r.body).toEqual({ ok: true });
      if (n === 4) expect(fila).toMatchObject({ intentos: 4, estado: "pendiente" });
    }
    expect(fila).toMatchObject({ intentos: 5, estado: "fallida", error: "Brevo respondió 400" });
    expect((await colaPost(pendientes, "")).body).toEqual({ salidas: [] });
  });

  // -------------------------------------------------------------------------------------------
  // Estados: una salida de negocio en espera
  // -------------------------------------------------------------------------------------------
  it("C13 · una salida de negocio con el CRM sin pipeline espera pendiente", async () => {
    entorno();
    hubspot = "arriba";
    vi.setSystemTime(hora("12:30"));
    const { pendientes, cola } = await cargarRutas();
    const encolada = await cola.encolarSalida(
      { destino: "crm", tipo: "negocio", clave: "negocio:prueba:1", leadId: idLead, carga: { etapa: "demo_agendada" } },
      SB,
    );
    expect(encolada.ok).toBe(true);
    const negocio = porClave("negocio:prueba:1");
    const base = llamadas.length;
    const logs0 = logsCola.length;

    for (let vez = 0; vez < 2; vez++) {
      const r = await colaPost(pendientes, "");
      expect(r.status).toBe(200);
      expect(r.body).toEqual({ salidas: [] });
    }
    expect(negocio).toMatchObject({ estado: "pendiente", intentos: 0, error: null, hecha_en: null });
    expect(
      desde(base).filter((l) => l.metodo === "PATCH" && l.url.includes(`id=eq.${String(negocio.id)}`)),
    ).toHaveLength(0);
    expect(desde(base).filter((l) => l.metodo === "PATCH" && new URL(l.url).pathname === "/rest/v1/leads")).toHaveLength(0);
    expect(leads.find((l) => l.id === idLead)?.crm_negocio_id ?? null).toBeNull();
    // ni un negocio escrito en el CRM
    expect(aHubspot(base).filter((l) => l.metodo === "POST" || l.metodo === "PATCH")).toHaveLength(0);
    // gemelos de presencia: la pasada leyó la cola del CRM con el tipo de negocio, el adaptador buscó el pipeline y lo dijo en su log
    const lectura = desde(base).find((l) => l.metodo === "GET" && l.url.includes("destino=eq.crm"));
    const tipos = /tipo=in\.\(([^)]*)\)/.exec(lectura?.url ?? "")?.[1].split(",");
    expect(tipos).toEqual(expect.arrayContaining(["upsert_contacto", "negocio", "mover_negocio"]));
    expect(aHubspot(base).some((l) => l.metodo === "GET" && l.url.endsWith("/crm/v3/pipelines/deals"))).toBe(true);
    expect(logsCola.slice(logs0).filter((t) => t.includes('"evento":"crm_sin_pipeline"')).length).toBeGreaterThanOrEqual(2);
  });

  // -------------------------------------------------------------------------------------------
  // Miran todo el recorrido: van al final
  // -------------------------------------------------------------------------------------------
  it("C9 · cada columna que la cola usa existe en las migraciones", () => {
    const nueva = leer("supabase/migrations/20261214120000_embudo_escritura.sql");
    const leadsSql = leer("supabase/migrations/20261128200000_leads.sql");
    // RF-51: crm_negocio_id llega en su propia migración (la columna que la pasada `crm` lee del lead)
    let crmNegocioSql = "";
    try {
      crmNegocioSql = leer("supabase/migrations/20261221120000_crm_negocio_id.sql").toLowerCase();
    } catch {
      // aún no existe: la columna nueva falla por su aserción, no por un error de lectura
    }
    // RF-61: correo_ultima_apertura llega en la migración de la campaña (la pasada `crm` la lee del lead)
    let campanaSql = "";
    try {
      campanaSql = leer("supabase/migrations/20261230120000_campana_segmentos.sql").toLowerCase();
    } catch {
      // aún no existe: igual que la anterior
    }
    const bloqueSalidas = /create table if not exists public\.salidas \(([\s\S]*?)\n\);/.exec(nueva)?.[1] ?? "";
    const bloqueLeads = /create table if not exists public\.leads \(([\s\S]*?)\n\);/.exec(leadsSql)?.[1] ?? "";
    expect(bloqueSalidas).not.toBe("");
    expect(bloqueLeads).not.toBe("");

    const columnasSalidas = new Set<string>();
    const columnasLeads = new Set<string>();
    for (const l of llamadas.filter(aSupabaseSalidas)) {
      const u = new URL(l.url);
      if ((l.metodo === "POST" || l.metodo === "PATCH") && l.cuerpo) Object.keys(cuerpoDe(l)).forEach((c) => columnasSalidas.add(c));
      for (const [columna] of u.searchParams) if (!RESERVADOS.has(columna)) columnasSalidas.add(columna);
      const orden = u.searchParams.get("order");
      if (orden) columnasSalidas.add(orden.split(".")[0]);
      const conflicto = u.searchParams.get("on_conflict");
      if (conflicto) columnasSalidas.add(conflicto);
      const seleccion = u.searchParams.get("select");
      if (seleccion) {
        const embebido = /leads\(([^)]*)\)/.exec(seleccion);
        if (embebido) embebido[1].split(",").filter((c) => c !== "*").forEach((c) => columnasLeads.add(c.trim()));
        seleccion
          .replace(/leads\([^)]*\)/, "")
          .split(",")
          .map((c) => c.trim())
          .filter((c) => c && c !== "*")
          .forEach((c) => columnasSalidas.add(c));
      }
    }
    // gemelo de presencia: el barrido realmente vio lo que la cola lee y escribe
    expect([...columnasSalidas]).toEqual(
      expect.arrayContaining(["destino", "tipo", "clave", "carga", "lead_id", "estado", "intentos", "error", "id_externo", "hecha_en", "creado_en"]),
    );
    expect([...columnasLeads]).toEqual(expect.arrayContaining(["email", "hubspot_sincronizado", "hubspot_intento_en"]));

    for (const c of columnasSalidas) expect(bloqueSalidas, `salidas.${c}`).toMatch(new RegExp(`\\b${c}\\b`));
    for (const c of columnasLeads) {
      const agregada = new RegExp(`add column if not exists ${c}\\b`);
      const existe =
        new RegExp(`\\b${c}\\b`).test(bloqueLeads) ||
        agregada.test(nueva) ||
        agregada.test(crmNegocioSql) ||
        agregada.test(campanaSql);
      expect(existe, `leads.${c}`).toBe(true);
    }
  });

  it("C14 · la cola no deja datos personales ni claves en los logs ni en las URL de Supabase", () => {
    // gemelos de presencia: hubo logs de la cola, hubo llamadas a Supabase y los datos sí viajaron a HubSpot
    expect(logsCola.some((t) => t.includes("salida_fallida"))).toBe(true);
    const urlsSupabase = llamadas.filter((l) => l.url.startsWith(SB_URL)).map((l) => l.url);
    expect(urlsSupabase.length).toBeGreaterThan(10);
    expect(
      llamadas.some((l) => l.url === HUBSPOT_UPSERT_URL && JSON.stringify(l.cuerpo).includes(EMAIL)),
    ).toBe(true);

    for (const texto of logsCola) {
      for (const prohibido of [EMAIL, TELEFONO, "pat-123", "sb_secret_x"]) expect(texto).not.toContain(prohibido);
    }
    for (const url of urlsSupabase) {
      expect(url).not.toContain("@");
      expect(url).not.toContain("%40");
    }
  });
});

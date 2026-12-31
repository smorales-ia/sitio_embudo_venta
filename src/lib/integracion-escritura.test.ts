import * as crypto from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { menuSitio } from "@/content/sitio";
import { agendaDeOferta, rutaGracias } from "@/lib/calendly";
import { calificarEscritura } from "@/lib/ofertas/escritura";
import { flujoDe, leadDelAgendado, leadDelCelular, leadDelContacto, leadDeLasPreguntas } from "@/lib/embudo";
import { HUBSPOT_CONTACTS_URL, HUBSPOT_SEARCH_URL, HUBSPOT_UPSERT_URL } from "@/lib/hubspot";
import { armarSalida } from "@/lib/salidas";
import { enlaceAgendar, esRutaDelSitio } from "@/lib/sitio";
import { firmar } from "../../n8n/codigo/salidas.mjs";

// INT-1 · integración de la tanda B: una persona llega por el menú a /escritura, entra al flujo con sus UTM, deja su
// contacto y sus 4 respuestas, reserva su demo, Calendly avisa y la app guarda la cita, avanza la etapa y encola el
// negocio y los avisos; el recordatorio sale con los textos de la oferta; una reprogramación y una cancelación dejan
// todo en su lugar. Supabase y HubSpot son dobles en memoria (modelo de la API, no la base: no corren triggers).
// Los casos C6 a C11 comparten el estado en memoria y corren en orden; C12 a C14 miran todo lo ocurrido.

const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");

const SB_URL = "https://abcdefghijklmnopqrst.supabase.co";
const SECRETO_CALENDLY = "calendly-prueba-prueba";
const SECRETO_N8N = "prueba-prueba-prueba";
const DUENO = "dueno@ejemplo.cl";
const EMAIL = "cliente.prueba@estudio-prueba.cl";
const TELEFONO = "+56911111111";
const INV1 = "https://api.calendly.com/scheduled_events/EV1/invitees/INV1";
const INV2 = "https://api.calendly.com/scheduled_events/EV2/invitees/INV2";
const CRM_URL = "https://app.hubspot.com/contacts/52065410/record/0-1/123";

const T0 = new Date("2026-11-30T14:50:00.000Z");
const T1 = new Date("2026-11-30T15:00:30.000Z");
const T2 = new Date("2026-12-01T16:00:00.000Z");
const T3 = new Date("2026-12-01T17:00:00.000Z");
const T4 = new Date("2026-12-01T17:30:00.000Z");
const T5 = new Date("2026-12-01T17:31:00.000Z");

const contacto = { nombre: "Cliente Prueba", email: EMAIL, empresa: "Estudio Prueba", consentimientoMarketing: false };
const utm = { source: "instagram", content: "video-01" };
const respuestas = { rol: "titular", operaciones: "6-15", mutuarias: "si", plazo: "este_mes" } as const;

const reserva = (uri: string, creada: string, inicio: string, reprogramar: string) => ({
  event: "invitee.created",
  payload: {
    email: EMAIL,
    uri,
    created_at: creada,
    reschedule_url: reprogramar,
    scheduled_event: {
      name: "Demo Escritura en un clic",
      start_time: inicio,
      location: { join_url: "https://meet.google.com/aaa-bbbb-ccc" },
    },
  },
});
const R1 = reserva(INV1, "2026-11-30T15:00:00.000Z", "2026-12-02T12:00:00.000Z", "https://calendly.com/reschedulings/AAAA");
const R2 = reserva(INV2, "2026-12-01T17:00:00.000Z", "2026-12-03T13:00:00.000Z", "https://calendly.com/reschedulings/AAAA");

type Fila = Record<string, unknown>;
interface Llamada {
  metodo: string;
  url: string;
  cuerpo: unknown;
  headers: Record<string, string>;
}

// ---------------------------------------------------------------------------------------------
// Supabase y HubSpot en memoria
// ---------------------------------------------------------------------------------------------

const bd: { leads: Fila[]; citas: Fila[]; salidas: Fila[] } = { leads: [], citas: [], salidas: [] };
const contactosHubspot = new Map<string, Record<string, string>>();
const llamadas: Llamada[] = [];
const fallosDelModelo: string[] = [];
let contador = 0;

const uuid = () => `11111111-0000-4000-8000-${String(++contador).padStart(12, "0")}`;
const RESERVADOS = new Set(["select", "order", "limit", "offset", "on_conflict"]);

function cumpleFiltro(fila: Fila, columna: string, valor: string): boolean {
  const actual = fila[columna];
  if (valor === "is.null") return actual === null || actual === undefined;
  if (actual === null || actual === undefined) return valor.startsWith("neq.");
  if (valor.startsWith("eq.")) return String(actual) === valor.slice(3);
  if (valor.startsWith("neq.")) return String(actual) !== valor.slice(4);
  if (valor.startsWith("in.(")) return valor.slice(4, -1).split(",").includes(String(actual));
  if (valor.startsWith("gte.")) return Date.parse(String(actual)) >= Date.parse(valor.slice(4));
  if (valor.startsWith("lte.")) return Date.parse(String(actual)) <= Date.parse(valor.slice(4));
  throw new Error(`filtro no modelado: ${columna}=${valor}`);
}

/** Separa por comas de primer nivel (las de `in.(a,b)` no cuentan). */
function terminosDeOr(grupo: string): string[] {
  const interior = grupo.replace(/^\(/, "").replace(/\)$/, "");
  const terminos: string[] = [];
  let profundidad = 0;
  let actual = "";
  for (const c of interior) {
    if (c === "(") profundidad++;
    if (c === ")") profundidad--;
    if (c === "," && profundidad === 0) {
      terminos.push(actual);
      actual = "";
    } else actual += c;
  }
  terminos.push(actual);
  return terminos;
}

function cumple(fila: Fila, u: URL): boolean {
  return [...u.searchParams].every(([columna, valor]) => {
    if (RESERVADOS.has(columna)) return true;
    if (columna === "or") {
      return terminosDeOr(valor).some((t) => {
        const punto = t.indexOf(".");
        return cumpleFiltro(fila, t.slice(0, punto), t.slice(punto + 1));
      });
    }
    return cumpleFiltro(fila, columna, valor);
  });
}

function pick(fila: Fila, columnas: string[]): Fila {
  const salida: Fila = {};
  for (const c of columnas) salida[c] = fila[c] ?? null;
  return salida;
}

function proyectar(fila: Fila, select: string | null): Fila {
  if (!select || select === "*") return { ...fila };
  const incrustado = /leads\(([^)]*)\)/.exec(select);
  const columnas = select
    .replace(/leads\([^)]*\)/, "")
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
  const salida = pick(fila, columnas);
  if (incrustado) {
    const lead = bd.leads.find((l) => l.id === fila.lead_id);
    salida.leads = lead ? (incrustado[1] === "*" ? { ...lead } : pick(lead, incrustado[1].split(","))) : null;
  }
  return salida;
}

function supabase(metodo: string, u: URL, cuerpo: unknown, prefer: string): Response {
  const ruta = u.pathname.replace("/rest/v1/", "");

  if (ruta === "rpc/lead_por_email" && metodo === "POST") {
    const p = String((cuerpo as Fila).p_email ?? "").toLowerCase();
    return Response.json(bd.leads.filter((l) => String(l.email).toLowerCase() === p).map((l) => ({ ...l })));
  }

  if (ruta !== "leads" && ruta !== "citas" && ruta !== "salidas") throw new Error(`ruta no modelada: ${ruta}`);
  const tabla = bd[ruta];

  if (metodo === "POST") {
    const entrada = cuerpo as Fila;
    const conflicto = u.searchParams.get("on_conflict");
    const existente = conflicto ? tabla.find((f) => f[conflicto] === entrada[conflicto]) : undefined;
    if (ruta === "leads") {
      if (existente) Object.assign(existente, entrada);
      else {
        const id = `00000000-0000-4000-8000-${String(tabla.length + 1).padStart(12, "0")}`;
        tabla.push({ id, oferta: "diagnostico", hubspot_sincronizado: false, ...entrada });
      }
    } else if (ruta === "citas") {
      if (existente) Object.assign(existente, entrada);
      else tabla.push({ id: uuid(), estado: "agendada", ...entrada });
    } else if (!existente) {
      tabla.push({ id: uuid(), estado: "pendiente", intentos: 0, error: null, hecha_en: null, id_externo: null, lead_id: null, ...entrada });
    }
    return new Response(null, { status: 201 });
  }

  if (metodo === "PATCH") {
    const cambiadas = tabla.filter((f) => cumple(f, u));
    for (const fila of cambiadas) Object.assign(fila, cuerpo);
    if (prefer.includes("return=representation")) {
      return Response.json(cambiadas.map((f) => proyectar(f, u.searchParams.get("select"))));
    }
    return new Response(null, { status: 204 });
  }

  if (metodo === "GET") {
    return Response.json(tabla.filter((f) => cumple(f, u)).map((f) => proyectar(f, u.searchParams.get("select"))));
  }
  throw new Error(`método no modelado: ${metodo} ${ruta}`);
}

function hubspot(metodo: string, url: string, cuerpo: unknown): Response {
  if (url === HUBSPOT_UPSERT_URL && metodo === "POST") {
    const { properties } = (cuerpo as { inputs: Array<{ properties: Record<string, string> }> }).inputs[0];
    contactosHubspot.set(properties.email, { ...(contactosHubspot.get(properties.email) ?? {}), ...properties });
    return Response.json({ status: "COMPLETE", results: [{ id: "123", properties: { hs_object_id: "123" } }] });
  }
  if (url === HUBSPOT_SEARCH_URL && metodo === "POST") {
    const consulta = cuerpo as {
      filterGroups: Array<{ filters: Array<{ propertyName: string; operator: string; value: string; highValue?: string }> }>;
      properties: string[];
    };
    const resultados = [...contactosHubspot.values()].filter((c) =>
      consulta.filterGroups[0].filters.every((f) => {
        if (f.operator === "EQ") return c[f.propertyName] === f.value;
        if (f.operator === "BETWEEN") {
          const ms = Date.parse(c[f.propertyName] ?? "");
          return ms >= Number(f.value) && ms <= Number(f.highValue);
        }
        throw new Error(`operador de HubSpot no modelado: ${f.operator}`);
      }),
    );
    return Response.json({
      results: resultados.map((c) => ({ id: "123", properties: pick(c, consulta.properties) })),
    });
  }
  if (metodo === "GET" && url.startsWith(`${HUBSPOT_CONTACTS_URL}/`)) {
    const email = decodeURIComponent(new URL(url).pathname.replace("/crm/v3/objects/contacts/", ""));
    return contactosHubspot.has(email)
      ? Response.json({ id: "123", properties: { hs_object_id: "123" } })
      : new Response("no existe", { status: 404 });
  }
  return new Response("no existe", { status: 404 });
}

async function fetchSimulado(entrada: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = String(entrada);
  const metodo = init?.method ?? "GET";
  const headers = { ...(init?.headers as Record<string, string> | undefined) };
  const cuerpo = typeof init?.body === "string" && init.body !== "" ? (JSON.parse(init.body) as unknown) : undefined;
  llamadas.push({ metodo, url, cuerpo, headers });
  try {
    if (url.startsWith(`${SB_URL}/rest/v1/`)) return supabase(metodo, new URL(url), cuerpo, headers.Prefer ?? "");
    if (url.startsWith("https://api.hubapi.com/")) return hubspot(metodo, url, cuerpo);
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
let logsDesde = { log: 0, err: 0 };

beforeAll(() => {
  logSpy.mockImplementation(() => {});
  errSpy.mockImplementation(() => {});
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubGlobal("fetch", vi.fn(fetchSimulado));
});

afterEach(() => {
  expect(fallosDelModelo).toEqual([]);
});

afterAll(() => {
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
  vi.stubEnv("HUBSPOT_TOKEN", "pat-123");
  vi.stubEnv("CALENDLY_WEBHOOK_SECRET", SECRETO_CALENDLY);
  vi.stubEnv("N8N_HMAC_SECRET", SECRETO_N8N);
  vi.stubEnv("EMAIL_AVISOS_DUENO", DUENO);
  delete process.env.NEXT_PUBLIC_SAAS_ESCRITURA_URL;
}

function reiniciar() {
  bd.leads = [];
  bd.citas = [];
  bd.salidas = [];
  contactosHubspot.clear();
}

async function rutas() {
  vi.resetModules();
  return {
    lead: await import("@/app/api/lead/route"),
    calendly: await import("@/app/api/calendly/route"),
    pendientes: await import("@/app/api/recordatorios/pendientes/route"),
  };
}

async function postLead(r: Awaited<ReturnType<typeof rutas>>, cuerpo: unknown) {
  const res = await r.lead.POST(
    new Request("http://localhost/api/lead", {
      method: "POST",
      body: JSON.stringify(cuerpo),
      headers: { "content-type": "application/json" },
    }),
  );
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

/** Webhook de Calendly; `firma`: "ok" (con el secreto de la prueba), "ajena", o `null` (sin header). */
async function postCalendly(r: Awaited<ReturnType<typeof rutas>>, evento: unknown, firma: "ok" | "ajena" | null = "ok") {
  const cuerpo = JSON.stringify(evento);
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (firma === "ok") headers["calendly-webhook-signature"] = firmar(crypto, cuerpo, SECRETO_CALENDLY, Date.now());
  if (firma === "ajena") headers["calendly-webhook-signature"] = firmar(crypto, cuerpo, "otro-secreto-otro", Date.now());
  const res = await r.calendly.POST(new Request("http://localhost/api/calendly", { method: "POST", body: cuerpo, headers }));
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

async function getPendientes(r: Awaited<ReturnType<typeof rutas>>, firmada: boolean) {
  const headers: Record<string, string> = {};
  if (firmada) headers["x-iapro-firma"] = firmar(crypto, "", SECRETO_N8N, Date.now());
  const res = await r.pendientes.GET(new Request("http://localhost/api/recordatorios/pendientes", { method: "GET", headers }));
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

const desde = (base: number) => llamadas.slice(base);
const aSupabase = (l: Llamada) => l.url.startsWith(`${SB_URL}/rest/v1/`);
const aHubspot = (l: Llamada) => l.url.startsWith("https://api.hubapi.com");
const tablaDe = (l: Llamada) => new URL(l.url).pathname.replace("/rest/v1/", "");
const cuerpoDe = (l: Llamada) => l.cuerpo as Fila;
const porClave = (clave: string) => bd.salidas.find((s) => s.clave === clave) as Fila;
const cargaDe = (clave: string) => porClave(clave).carga as Record<string, string>;
const resumenSalidas = () =>
  bd.salidas.map((s) => ({ destino: s.destino, tipo: s.tipo, clave: s.clave, lead_id: s.lead_id, estado: s.estado }));

let idLead = "";
let finC11 = 0;

describe("INT-1 · integración de la tanda B (landing, flujo, agenda, avisos y gracias de la oferta escritura)", () => {
  // -------------------------------------------------------------------------------------------
  // Navegación
  // -------------------------------------------------------------------------------------------
  it("C1 · del menú a gracias, cada pieza lleva a la siguiente", () => {
    const items = menuSitio.items.filter((i) => i.label === "Escritura en un clic");
    expect(items).toHaveLength(1);
    expect(items[0].href).toBe("/escritura");
    expect(esRutaDelSitio("/escritura")).toBe(true);
    expect(enlaceAgendar("", "escritura")).toBe(
      "/escritura/empezar?utm_source=sitio_web&utm_medium=referral&utm_content=escritura",
    );
    expect(leer("src/app/escritura/empezar/page.tsx")).toContain('<Funnel oferta="escritura" />');
    expect(flujoDe("escritura").oferta).toBe("escritura");
    expect(rutaGracias(flujoDe("escritura").oferta)).toBe("/escritura/gracias");
    expect(rutaGracias(flujoDe(undefined).oferta)).toBe("/gracias");
  });

  it("C2 · la agenda de cada oferta muestra los mismos textos en el flujo y en ScheduleStep", () => {
    const urls = { diagnostico: "https://calendly.com/ejemplo/30min", escritura: "https://calendly.com/ejemplo/demo-escritura" };

    const demo = agendaDeOferta(flujoDe("escritura").oferta, urls);
    expect(demo.titulo).toBe(flujoDe("escritura").agenda.titulo);
    expect(demo.texto).toBe(flujoDe("escritura").agenda.texto);
    expect(demo.titulo).toBe("Elige la hora de tu demo");
    expect(demo.url).toBe("https://calendly.com/ejemplo/demo-escritura");

    const diagnostico = agendaDeOferta(flujoDe(undefined).oferta, urls);
    expect(diagnostico.titulo).toBe(flujoDe(undefined).agenda.titulo);
    expect(diagnostico.texto).toBe(flujoDe(undefined).agenda.texto);
    expect(diagnostico.titulo).toBe("Elige la hora de tu diagnóstico");
    expect(diagnostico.url).toBe("https://calendly.com/ejemplo/30min");

    expect(agendaDeOferta("escritura", { ...urls, escritura: "" }).url).toBeNull();
  });

  // C3 no va en vitest: las páginas y `Funnel` no se montan en el ambiente node (skill stack-app §Tests).
  // Se verifica con `pnpm build`, `PORT=3100 pnpm start` y `curl` (ver 02-pruebas.md).

  // -------------------------------------------------------------------------------------------
  // Permisos
  // -------------------------------------------------------------------------------------------
  it("C4 · sin firma o sin secreto nadie toca Supabase, HubSpot ni la cola", async () => {
    reiniciar();
    entorno();
    vi.setSystemTime(T1);
    const r = await rutas();
    const base = llamadas.length;

    const sinFirma = await postCalendly(r, R1, null);
    const ajena = await postCalendly(r, R1, "ajena");
    delete process.env.CALENDLY_WEBHOOK_SECRET;
    const sinSecreto = await postCalendly(r, R1, "ok");
    vi.stubEnv("CALENDLY_WEBHOOK_SECRET", SECRETO_CALENDLY);
    expect([sinFirma.status, ajena.status, sinSecreto.status]).toEqual([401, 401, 503]);
    for (const x of [sinFirma, ajena, sinSecreto]) expect(x.body).toEqual({ ok: false });

    const recSinFirma = await getPendientes(r, false);
    delete process.env.N8N_HMAC_SECRET;
    const recSinSecreto = await getPendientes(r, true);
    vi.stubEnv("N8N_HMAC_SECRET", SECRETO_N8N);
    expect([recSinFirma.status, recSinSecreto.status]).toEqual([401, 503]);
    expect(recSinFirma.body).toEqual({ ok: false });
    expect(recSinSecreto.body).toEqual({ ok: false });

    expect(llamadas.length).toBe(base);

    // Gemelo de presencia: con firma y secreto sí se consulta (la ruta de recordatorios no escribe nada).
    const conFirma = await getPendientes(r, true);
    expect(conFirma.status).toBe(200);
    expect(llamadas.length).toBeGreaterThan(base);
    expect(desde(base).some(aHubspot)).toBe(true);
    reiniciar();
  });

  it("C5 · ninguna pieza del navegador importa el servidor ni lee un secreto", () => {
    const archivos = [
      "src/app/escritura/page.tsx",
      "src/app/escritura/empezar/page.tsx",
      "src/app/escritura/gracias/page.tsx",
      ...readdirSync(new URL("src/components/escritura/", RAIZ))
        .filter((f) => f.endsWith(".tsx"))
        .map((f) => `src/components/escritura/${f}`),
      ...readdirSync(new URL("src/components/funnel/", RAIZ))
        .filter((f) => f.endsWith(".tsx"))
        .map((f) => `src/components/funnel/${f}`),
      "src/lib/ofertas/escritura.ts",
      "src/lib/embudo.ts",
      "src/lib/enlaces-saas.ts",
      "src/lib/escritura-gracias.ts",
      "src/lib/calendly.ts",
      "src/content/escritura.ts",
    ];
    expect(archivos.length).toBeGreaterThan(12);
    const prohibido =
      /from\s+["']@\/(lib\/(supabase|hubspot|registroLead|salidas|avisos|calendly-webhook|recordatorios|firma)|content\/email-escritura)["']/;
    for (const archivo of archivos) {
      const texto = leer(archivo);
      expect(texto, `${archivo} importa un módulo del servidor`).not.toMatch(prohibido);
      expect(texto, `${archivo} lee una variable que no es NEXT_PUBLIC_*`).not.toMatch(/process\.env\.(?!NEXT_PUBLIC_)/);
    }
  });

  // -------------------------------------------------------------------------------------------
  // Estados: el recorrido del lead de la oferta
  // -------------------------------------------------------------------------------------------
  it("C6 · el flujo de la oferta deja un lead escritura completo", async () => {
    reiniciar();
    entorno();
    logsDesde = { log: logSpy.mock.calls.length, err: errSpy.mock.calls.length };
    vi.setSystemTime(T0);
    const r = await rutas();

    const cuerpos = [
      leadDelContacto(contacto, T0.toISOString(), utm, "escritura"),
      leadDeLasPreguntas(EMAIL, respuestas, calificarEscritura(respuestas), "escritura"),
      leadDelCelular(EMAIL, TELEFONO, "escritura"),
      leadDelAgendado(EMAIL, "escritura"),
    ];
    for (const cuerpo of cuerpos) {
      const res = await postLead(r, cuerpo);
      expect(res.status).toBe(200);
      expect(res.body.guardadoEnSupabase).toBe(true);
    }

    expect(bd.leads).toHaveLength(1);
    const lead = bd.leads[0];
    idLead = String(lead.id);
    expect(lead).toMatchObject({
      email: EMAIL,
      oferta: "escritura",
      paso_embudo: "agendado",
      calificacion: "califica",
      rol: "titular",
      operaciones_mes: "6-15",
      mutuarias: "si",
      plazo: "este_mes",
      nombre: "Cliente Prueba",
      empresa: "Estudio Prueba",
      telefono: TELEFONO,
      utm_source: "instagram",
      utm_content: "video-01",
    });
    expect(lead.etapa_venta ?? null).toBeNull();

    const hs = contactosHubspot.get(EMAIL) as Record<string, string>;
    expect(hs).toMatchObject({ firstname: "Cliente Prueba", iapro_paso_embudo: "agendado", iapro_calificacion: "califica" });
    for (const propiedad of ["iapro_rol", "iapro_plazo", "iapro_tamano_empresa", "iapro_proceso_principal", "iapro_oferta"]) {
      expect(hs).not.toHaveProperty(propiedad);
    }
  });

  it("C7 · la reserva guarda la cita, avanza la etapa y encola negocio y avisos", async () => {
    entorno();
    vi.setSystemTime(T1);
    const r = await rutas();
    const base = llamadas.length;

    const res = await postCalendly(r, R1);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });

    expect(bd.citas).toHaveLength(1);
    expect(bd.citas[0]).toMatchObject({
      lead_id: idLead,
      oferta: "escritura",
      proveedor: "calendly",
      id_externo: INV1,
      inicio: "2026-12-02T12:00:00.000Z",
      estado: "agendada",
      enlace: "https://meet.google.com/aaa-bbbb-ccc",
      reprogramar: "https://calendly.com/reschedulings/AAAA",
      reservada_en: "2026-11-30T15:00:00.000Z",
    });
    expect(bd.leads[0].etapa_venta).toBe("demo_agendada");

    expect(resumenSalidas()).toEqual([
      { destino: "crm", tipo: "negocio", clave: `negocio:${idLead}`, lead_id: idLead, estado: "pendiente" },
      {
        destino: "crm",
        tipo: "mover_negocio",
        clave: `mover_negocio:${idLead}:demo_agendada:${INV1}`,
        lead_id: idLead,
        estado: "pendiente",
      },
      { destino: "correo", tipo: "aviso_cita", clave: `aviso_cita:prospecto:${INV1}`, lead_id: idLead, estado: "pendiente" },
      { destino: "correo", tipo: "aviso_cita", clave: `aviso_cita:dueno:${INV1}`, lead_id: idLead, estado: "pendiente" },
    ]);

    expect(contactosHubspot.get(EMAIL)).toMatchObject({
      iapro_cita_estado: "agendada",
      iapro_cita_inicio: "2026-12-02T12:00:00.000Z",
    });

    const nueva = desde(base);
    const primeraSupabase = nueva.findIndex(aSupabase);
    const primeraHubspot = nueva.findIndex(aHubspot);
    expect(primeraSupabase).toBeGreaterThanOrEqual(0);
    expect(primeraHubspot).toBeGreaterThanOrEqual(0);
    expect(primeraSupabase).toBeLessThan(primeraHubspot);

    // Gemelo de presencia de C8: esta reserva sí movió la etapa.
    const avances = nueva.filter(
      (l) => l.metodo === "PATCH" && tablaDe(l) === "leads" && cuerpoDe(l).etapa_venta === "demo_agendada",
    );
    expect(avances).toHaveLength(1);
  });

  it("C8 · el mismo aviso de Calendly dos veces no duplica nada", async () => {
    entorno();
    vi.setSystemTime(new Date(T1.getTime() + 60_000));
    const r = await rutas();
    const base = llamadas.length;
    const antes = resumenSalidas();

    const res = await postCalendly(r, R1);
    expect(res.status).toBe(200);
    expect(bd.citas).toHaveLength(1);
    expect(bd.salidas).toHaveLength(4);
    expect(resumenSalidas()).toEqual(antes);
    expect(bd.leads[0].etapa_venta).toBe("demo_agendada");

    const cambiosDeEtapa = desde(base).filter(
      (l) => l.metodo === "PATCH" && tablaDe(l) === "leads" && "etapa_venta" in cuerpoDe(l),
    );
    expect(cambiosDeEtapa).toEqual([]);
  });

  it("C9 · la cita guardada hace que el recordatorio salga con los textos de la demo", async () => {
    entorno();
    vi.setSystemTime(T2);
    const r = await rutas();
    const base = llamadas.length;

    const res = await getPendientes(r, true);
    expect(res.status).toBe(200);
    const recordatorios = res.body.recordatorios as Array<Record<string, string>>;
    expect(recordatorios).toHaveLength(1);
    expect(recordatorios[0].email).toBe(EMAIL);
    expect(recordatorios[0].tipo).toBe("24h");
    expect(recordatorios[0].asunto).toBe("Mañana es tu demo con iapro (09:00 hrs)");
    expect(recordatorios[0].cuerpo).toContain("Ten a mano una operación tuya.");
    expect(recordatorios[0].cuerpo).not.toContain("diagnóstico");

    const lecturas = desde(base).filter((l) => aSupabase(l) && l.metodo === "GET" && tablaDe(l) === "citas");
    expect(lecturas.length).toBeGreaterThanOrEqual(1);
    for (const lectura of lecturas) {
      const u = new URL(lectura.url);
      expect(u.searchParams.get("oferta")).toBe("eq.escritura");
      expect(u.searchParams.get("estado")).toBe("eq.agendada");
      expect(lectura.url).not.toContain("@");
      expect(lectura.url).not.toContain("%40");
    }
  });

  it("C10 · la reprogramación cambia la cita sin retroceder la etapa ni avisar cancelación", async () => {
    entorno();
    vi.setSystemTime(T3);
    const r = await rutas();
    const base = llamadas.length;

    const cancelada = await postCalendly(r, { event: "invitee.canceled", payload: { email: EMAIL, uri: INV1, rescheduled: true } });
    const nueva = await postCalendly(r, R2);
    expect(cancelada.status).toBe(200);
    expect(nueva.status).toBe(200);

    expect(bd.citas.find((c) => c.id_externo === INV1)?.estado).toBe("cancelada");
    expect(bd.citas.find((c) => c.id_externo === INV2)).toMatchObject({
      oferta: "escritura",
      estado: "agendada",
      inicio: "2026-12-03T13:00:00.000Z",
    });
    expect(bd.leads[0].etapa_venta).toBe("demo_agendada");
    const aCalificado = desde(base).filter(
      (l) => l.metodo === "PATCH" && tablaDe(l) === "leads" && cuerpoDe(l).etapa_venta === "calificado",
    );
    expect(aCalificado).toEqual([]);

    expect(bd.salidas).toHaveLength(7);
    const claves = bd.salidas.map((s) => String(s.clave));
    expect(claves.filter((c) => c.startsWith("mover_negocio:"))).toEqual([
      `mover_negocio:${idLead}:demo_agendada:${INV1}`,
      `mover_negocio:${idLead}:demo_agendada:${INV2}`,
    ]);
    expect(claves).toContain(`aviso_cita:prospecto:${INV2}`);
    expect(claves).toContain(`aviso_cita:dueno:${INV2}`);
    expect(claves).not.toContain(`aviso_cita:cancelada:${INV1}`);
    expect(claves.filter((c) => c.startsWith("negocio:"))).toEqual([`negocio:${idLead}`]);
    expect(cargaDe(`aviso_cita:prospecto:${INV2}`).texto).toContain(
      "Nos vemos el jueves 3 de diciembre a las 10:00 (hora de Chile).",
    );
  });

  it("C11 · la cancelación vuelve a calificado, avisa al dueño y apaga el recordatorio", async () => {
    entorno();
    vi.setSystemTime(T4);
    let r = await rutas();

    const res = await postCalendly(r, { event: "invitee.canceled", payload: { email: EMAIL, uri: INV2, rescheduled: false } });
    expect(res.status).toBe(200);
    expect(bd.citas.find((c) => c.id_externo === INV2)?.estado).toBe("cancelada");
    expect(bd.leads[0].etapa_venta).toBe("calificado");

    expect(bd.salidas).toHaveLength(9);
    const nuevas = bd.salidas.slice(7);
    expect(nuevas.map((s) => ({ destino: s.destino, tipo: s.tipo, clave: s.clave }))).toEqual([
      { destino: "crm", tipo: "mover_negocio", clave: `mover_negocio:${idLead}:lead:${INV2}` },
      { destino: "correo", tipo: "aviso_cita", clave: `aviso_cita:cancelada:${INV2}` },
    ]);
    expect(bd.salidas.filter((s) => s.destino === "crm").map((s) => s.clave)).toEqual([
      `negocio:${idLead}`,
      `mover_negocio:${idLead}:demo_agendada:${INV1}`,
      `mover_negocio:${idLead}:demo_agendada:${INV2}`,
      `mover_negocio:${idLead}:lead:${INV2}`,
    ]);
    expect(contactosHubspot.get(EMAIL)).toMatchObject({ iapro_cita_estado: "cancelada" });

    vi.setSystemTime(T5);
    r = await rutas();
    const pendientes = await getPendientes(r, true);
    expect(pendientes.status).toBe(200);
    expect(pendientes.body).toEqual({ recordatorios: [] });
    finC11 = llamadas.length;
  });

  it("C12 · cada columna que la tanda usa existe y lead_por_email trae lo que leen los avisos", () => {
    const recorrido = llamadas.slice(0, finC11).filter(aSupabase);
    expect(recorrido.length).toBeGreaterThan(10);

    const usadas: Record<"leads" | "citas" | "salidas", Set<string>> = {
      leads: new Set(),
      citas: new Set(),
      salidas: new Set(),
    };
    const claveRpc = new Set<string>();
    for (const l of recorrido) {
      const u = new URL(l.url);
      const ruta = tablaDe(l);
      if (ruta === "rpc/lead_por_email") {
        for (const k of Object.keys(cuerpoDe(l))) claveRpc.add(k);
        continue;
      }
      const tabla = ruta as "leads" | "citas" | "salidas";
      if ((l.metodo === "POST" || l.metodo === "PATCH") && l.cuerpo) {
        for (const k of Object.keys(cuerpoDe(l))) usadas[tabla].add(k);
      }
      for (const [parametro, valor] of u.searchParams) {
        if (parametro === "on_conflict") for (const c of valor.split(",")) usadas[tabla].add(c);
        else if (parametro === "or") {
          for (const t of terminosDeOr(valor)) usadas[tabla].add(t.slice(0, t.indexOf(".")));
        } else if (!RESERVADOS.has(parametro)) usadas[tabla].add(parametro);
        if (parametro === "select") {
          const incrustado = /leads\(([^)]*)\)/.exec(valor);
          if (incrustado) for (const c of incrustado[1].split(",")) usadas.leads.add(c.trim());
        }
      }
    }
    expect([...claveRpc]).toEqual(["p_email"]);

    const migraciones = readdirSync(new URL("supabase/migrations/", RAIZ))
      .filter((f) => f.endsWith(".sql"))
      .map((f) => leer(`supabase/migrations/${f}`))
      .join("\n");
    const escritura = leer("supabase/migrations/20261214120000_embudo_escritura.sql");
    const leadsSql = leer("supabase/migrations/20261128200000_leads.sql");
    const bloque = (sql: string, tabla: string) =>
      new RegExp(`create table if not exists public\\.${tabla} \\(([\\s\\S]*?)\\n\\);`).exec(sql)?.[1] ?? "";
    const palabra = (texto: string, columna: string) => new RegExp(`\\b${columna}\\b`).test(texto);

    for (const tabla of ["citas", "salidas"] as const) {
      const sql = bloque(escritura, tabla);
      expect(sql, `bloque de ${tabla}`).not.toBe("");
      expect(usadas[tabla].size).toBeGreaterThan(3);
      for (const columna of usadas[tabla]) expect(palabra(sql, columna), `${tabla}.${columna}`).toBe(true);
    }
    const sqlLeads = bloque(leadsSql, "leads");
    expect(sqlLeads).not.toBe("");
    expect(usadas.leads.size).toBeGreaterThan(10);
    for (const columna of usadas.leads) {
      const existe = palabra(sqlLeads, columna) || new RegExp(`add column if not exists ${columna}\\b`).test(migraciones);
      expect(existe, `leads.${columna}`).toBe(true);
    }

    const sqlRpc = leer("supabase/migrations/20261216120000_lead_por_email.sql");
    const inicio = sqlRpc.indexOf("create or replace function public.lead_por_email");
    expect(inicio).toBeGreaterThanOrEqual(0);
    const fin = sqlRpc.indexOf("revoke", inicio);
    expect(fin).toBeGreaterThan(inicio);
    const funcion = sqlRpc.slice(inicio, fin);
    const trae =
      funcion.includes("returns setof public.leads") ||
      ["id", "email", "nombre", "empresa", "telefono", "rol", "operaciones_mes", "mutuarias", "plazo", "utm_source", "utm_content", "oferta", "etapa_venta"].every(
        (c) => palabra(funcion, c),
      );
    expect(trae).toBe(true);
  });

  // -------------------------------------------------------------------------------------------
  // Documentos
  // -------------------------------------------------------------------------------------------
  it("C13 · los avisos llevan lo que la persona respondió en el flujo", () => {
    const etiqueta = (id: string, valor: string) =>
      flujoDe("escritura").preguntas.find((p) => p.id === id)?.opciones.find((o) => o.value === valor)?.label;
    expect(etiqueta("rol", "titular")).toBe("Abogado/a titular o socio/a");
    expect(etiqueta("operaciones", "6-15")).toBe("6 a 15");
    expect(etiqueta("mutuarias", "si")).toBe("Sí, escrituramos para mutuarias o bancos");
    expect(etiqueta("plazo", "este_mes")).toBe("Este mes");

    const prospecto = cargaDe(`aviso_cita:prospecto:${INV1}`);
    expect(prospecto.destinatario).toBe(EMAIL);
    expect(prospecto.asunto).toBe("Tu demo de Escritura en un clic quedó agendada");
    expect(prospecto.texto).toContain("Hola Cliente Prueba.");
    expect(prospecto.texto).toContain("Nos vemos el miércoles 2 de diciembre a las 09:00 (hora de Chile).");
    expect(prospecto.texto).toContain("Enlace de la videollamada: https://meet.google.com/aaa-bbbb-ccc");

    const dueno = cargaDe(`aviso_cita:dueno:${INV1}`);
    expect(dueno.destinatario).toBe(DUENO);
    expect(dueno.asunto).toBe("Demo agendada · Estudio Prueba · miércoles 2 de diciembre 09:00");
    const lineas = dueno.texto.split("\n");
    for (const linea of [
      "Nombre: Cliente Prueba",
      "Estudio: Estudio Prueba",
      `Celular: ${TELEFONO}`,
      `Rol: ${etiqueta("rol", "titular")}`,
      `Operaciones al mes: ${etiqueta("operaciones", "6-15")}`,
      `Mutuarias: ${etiqueta("mutuarias", "si")}`,
      `Plazo: ${etiqueta("plazo", "este_mes")}`,
      "Origen: instagram / video-01",
      `Contacto en el CRM: ${CRM_URL}`,
    ]) {
      expect(lineas, linea).toContain(linea);
    }
  });

  it("C14 · cada aviso encolado se puede entregar como correo", () => {
    const avisos = bd.salidas.filter((s) => s.tipo === "aviso_cita");
    expect(avisos).toHaveLength(5);
    for (const fila of avisos) {
      const r = armarSalida({
        id: String(fila.id),
        destino: String(fila.destino),
        tipo: String(fila.tipo),
        intentos: 0,
        carga: fila.carga,
      });
      expect(r.ok, String(fila.clave)).toBe(true);
      if (!r.ok || r.salida.destino !== "correo") throw new Error("se esperaba un correo armado");
      expect(r.salida.destinatario).toBe((fila.carga as Record<string, string>).destinatario);
      for (const prohibido of ["undefined", "null", "{", "}"]) expect(r.salida.html).not.toContain(prohibido);
      expect(r.salida.cabeceras).not.toHaveProperty("List-Unsubscribe");
      if (String(fila.clave).startsWith("aviso_cita:cancelada:")) {
        expect(r.salida.asunto).toBe("Demo cancelada · Estudio Prueba");
        expect(r.salida.destinatario).toBe(DUENO);
      }
    }
    expect(avisos.filter((s) => String(s.clave).startsWith("aviso_cita:cancelada:"))).toHaveLength(1);

    const logs = [...logSpy.mock.calls.slice(logsDesde.log), ...errSpy.mock.calls.slice(logsDesde.err)]
      .map((args) => args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" "))
      .join("\n");
    for (const secreto of [DUENO, "sb_secret_x", "pat-123"]) expect(logs).not.toContain(secreto);
  });

  it("C15 · los tres botones de prueba gratis usan la misma URL del SaaS sin datos personales", async () => {
    const sinDatos = (href: string) => {
      const u = new URL(href);
      for (const p of ["l", "email", "nombre", "telefono"]) expect(u.searchParams.has(p), `${href} trae ${p}`).toBe(false);
      expect(href).not.toContain("@");
    };
    const destinos = async () => {
      vi.resetModules();
      const saas = await import("@/lib/enlaces-saas");
      const embudo = await import("@/lib/embudo");
      const gracias = await import("@/lib/escritura-gracias");
      const { publico } = await import("@/config/publico");
      const prueba = gracias.armarGracias({ videoId: undefined, saasUrl: publico.saasEscrituraUrl }).prueba;
      expect(prueba).not.toBeNull();
      return {
        landing: saas.enlacePruebaEscritura("", saas.urlSaasEscritura(process.env.NEXT_PUBLIC_SAAS_ESCRITURA_URL)),
        descarte: embudo.flujoDe("escritura").descarte.noEsMomento.href as string,
        gracias: prueba?.href as string,
      };
    };

    vi.unstubAllEnvs();
    delete process.env.NEXT_PUBLIC_SAAS_ESCRITURA_URL;
    const sin = await destinos();
    for (const href of Object.values(sin)) {
      expect(href.startsWith("https://juridico.iapro.cl")).toBe(true);
      sinDatos(href);
    }

    vi.stubEnv("NEXT_PUBLIC_SAAS_ESCRITURA_URL", "https://saas.ejemplo.cl");
    const con = await destinos();
    expect(con.landing.startsWith("https://saas.ejemplo.cl/crear-cuenta")).toBe(true);
    expect(con.descarte, "el descarte usa la URL del SaaS con la variable pública").toMatch(/^https:\/\/saas\.ejemplo\.cl\/crear-cuenta/);
    for (const href of Object.values(con)) sinDatos(href);

    const pagina = leer("src/app/escritura/gracias/page.tsx");
    expect(pagina.includes("NEXT_PUBLIC_SAAS_ESCRITURA_URL") || pagina.includes("urlSaasEscritura(")).toBe(true);
  });

  // C16 no va en vitest: es la corrida conjunta de los archivos de la tanda (ver 02-pruebas.md).
});

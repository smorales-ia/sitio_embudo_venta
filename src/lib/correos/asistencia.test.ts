import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { firmarToken, leerToken, USOS_TOKEN, type UsoToken } from "@/lib/email/token";
import { armarSalida, manejarPendientesSalidas } from "@/lib/salidas";

// RF-63 · asistencia en un clic: token, aviso al dueño y pantalla. Todo con `fetch`, reloj y logger simulados:
// nunca red real, Supabase real, n8n ni Brevo. Los datos son inventados.

const LEAD = "11111111-1111-4111-8111-111111111111";
const CITA = "22222222-2222-4222-8222-222222222222";
const EMAIL = "ana@ejemplo.cl";
const DUENO = "dueno@ejemplo.cl";
const TELEFONO = "+56911111111";
const SITIO = "https://sitio.ejemplo.cl";
const SECRETO = "secreto-de-prueba";
const SB = { url: "https://proyecto-prueba.supabase.co", key: "clave-prueba" };
const INICIO = "2027-01-05T13:00:00Z"; // 10:00 en Chile
const FIN_MAS_30 = new Date("2027-01-05T14:00:00Z");
const CLIC = new Date("2027-01-05T14:20:00Z");
const URL_SALIDAS = `${SB.url}/rest/v1/salidas?on_conflict=clave`;
const CLAVE = `aviso_asistencia:${CITA}`;
const USO = "asistencia" as string as UsoToken;

const sinEspera = async () => {};
const loggerSimulado = () => ({ log: vi.fn(), error: vi.fn() });
type Logger = ReturnType<typeof loggerSimulado>;
const lineas = (l: Logger) => [...l.log.mock.calls, ...l.error.mock.calls].map((c) => String(c[0]));

const leadAviso = (extra: Record<string, unknown> = {}) => ({
  id: LEAD,
  nombre: "Ana Prueba",
  empresa: "Empresa Prueba",
  email: EMAIL,
  telefono: TELEFONO,
  proceso_principal: "documentos",
  tamano_empresa: "2-10",
  asistio_aviso_en: null,
  ...extra,
});

/** Una fila de `citas` con su lead embebido, como la devuelve PostgREST (`select=…,leads(…)`). */
const filaCita = (extra: Record<string, unknown> = {}, lead: Record<string, unknown> = {}) => ({
  id: CITA,
  lead_id: LEAD,
  oferta: "diagnostico",
  estado: "agendada",
  inicio: INICIO,
  ...extra,
  leads: leadAviso(lead),
});

interface Simulado {
  citas?: unknown[];
  /** Status con que falla la lectura de `citas`, el POST a `salidas` o el PATCH a `leads`. */
  falla?: { citas?: number; salidas?: number; leads?: number };
}

function supabaseCola(o: Simulado = {}) {
  return vi.fn<typeof fetch>(async (url, init) => {
    const u = String(url);
    const metodo = init?.method ?? "GET";
    if (metodo === "GET" && u.includes("/rest/v1/citas")) {
      return o.falla?.citas
        ? new Response("{}", { status: o.falla.citas })
        : new Response(JSON.stringify(o.citas ?? []), { status: 200 });
    }
    if (metodo === "POST" && u === URL_SALIDAS) return new Response("{}", { status: o.falla?.salidas ?? 201 });
    if (metodo === "PATCH") {
      return u.includes("/rest/v1/leads") && o.falla?.leads
        ? new Response("{}", { status: o.falla.leads })
        : new Response(null, { status: 204 });
    }
    return new Response("[]", { status: 200 });
  });
}

type F = ReturnType<typeof vi.fn<typeof fetch>>;

interface Carga {
  destinatario: string;
  asunto: string;
  html: string;
  texto: string;
  etiqueta: string;
  cabeceras?: Record<string, string>;
}

interface Fila {
  destino: string;
  tipo: string;
  clave: string;
  lead_id: string;
  carga: Carga;
}

const lecturasCitas = (f: F) => f.mock.calls.filter(([url]) => String(url).includes("/rest/v1/citas"));
const avisos = (f: F): Fila[] =>
  f.mock.calls
    .filter(([url, init]) => String(url) === URL_SALIDAS && init?.method === "POST")
    .map(([, init]) => JSON.parse(String(init?.body)) as Fila)
    .filter((fila) => fila.tipo === "aviso_asistencia");
const parches = (f: F) =>
  f.mock.calls
    .filter(([, init]) => init?.method === "PATCH")
    .map(([url, init]) => ({ url: String(url), body: JSON.parse(String(init?.body)) as Record<string, unknown> }));
const marcasDeAviso = (f: F) => parches(f).filter((p) => "asistio_aviso_en" in p.body);

function firmarCuerpo(ahora: Date) {
  const t = Math.floor(ahora.getTime() / 1000);
  return `t=${t},v1=${createHmac("sha256", SECRETO).update(`${t}.`).digest("hex")}`;
}

async function pasada(fetchImpl: F, ahora: Date = FIN_MAS_30, extra: Record<string, unknown> = { emailDueno: DUENO }) {
  const logger = loggerSimulado();
  const deps = {
    cuerpo: "",
    firma: firmarCuerpo(ahora),
    secreto: SECRETO,
    supabase: SB,
    crm: null,
    sitio: SITIO,
    ahora,
    fetchImpl,
    sleep: sinEspera,
    logger,
    ...extra,
  };
  const r = await manejarPendientesSalidas(deps as Parameters<typeof manejarPendientesSalidas>[0]);
  return { r, logger };
}

/** Corre la pasada de C2 y devuelve la única fila encolada. */
async function avisoEncolado(): Promise<Fila> {
  const f = supabaseCola({ citas: [filaCita()] });
  await pasada(f);
  const filas = avisos(f);
  expect(filas).toHaveLength(1);
  return filas[0]!;
}

// ---------------------------------------------------------------------------------------------
// Contrato del módulo nuevo (se importa en cada caso para que el resto del archivo corra sin él)
// ---------------------------------------------------------------------------------------------

interface Marca {
  tokenEnlace: string | null | undefined;
  respuesta: string | null | undefined;
  secreto: string | undefined;
  supabase: typeof SB | null;
  ahora: Date;
  fetchImpl: typeof fetch;
  sleep: (ms: number) => Promise<void>;
  logger: Logger;
}

interface ModuloAsistencia {
  manejarAsistencia: (deps: Marca) => Promise<{ status: number; body: Record<string, unknown> }>;
  armarPantallaAsistencia: (entrada: {
    tokenEnlace?: string;
    resultado?: string;
    secreto: string | undefined;
  }) => { titulo: string; texto: string; botones?: readonly string[] };
}

const modulo = async () => (await import("@/lib/correos/asistencia")) as unknown as ModuloAsistencia;

const tokenValido = () => firmarToken(LEAD, USO, SECRETO);

interface Marcado {
  /** Lo que devuelve el PATCH condicionado (`return=representation`). */
  patch?: unknown[] | number;
  /** Lo que devuelve la lectura del lead. */
  lectura?: unknown[];
}

const filaMarcada = [{ id: LEAD, asistio: true, asistio_en: "2027-01-05T14:05:00Z" }];

function supabaseMarca(o: Marcado = {}) {
  return vi.fn<typeof fetch>(async (_url, init) => {
    if (init?.method === "PATCH") {
      const p = o.patch ?? filaMarcada;
      return typeof p === "number" ? new Response("{}", { status: p }) : new Response(JSON.stringify(p), { status: 200 });
    }
    return new Response(JSON.stringify(o.lectura ?? filaMarcada), { status: 200 });
  });
}

async function marcar(fetchImpl: F, extra: Partial<Marca> = {}) {
  const { manejarAsistencia } = await modulo();
  const logger = loggerSimulado();
  const r = await manejarAsistencia({
    tokenEnlace: tokenValido(),
    respuesta: "si",
    secreto: SECRETO,
    supabase: SB,
    ahora: CLIC,
    fetchImpl,
    sleep: sinEspera,
    logger,
    ...extra,
  });
  return { r, logger };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("RF-63 · token de asistencia (RN-13)", () => {
  it("C1 · un token de baja no sirve para marcar asistencia, ni al revés", () => {
    expect(USOS_TOKEN as readonly string[]).toContain("asistencia");
    const t = tokenValido();
    expect(leerToken(t, USO, SECRETO)).toBe(LEAD);
    for (const otro of ["baja", "agendar", "saas"] as const) {
      expect(leerToken(t, otro, SECRETO), otro).toBeNull();
      expect(leerToken(firmarToken(LEAD, otro, SECRETO), USO, SECRETO), otro).toBeNull();
    }
  });
});

describe("RF-63 · aviso al dueño en la pasada de la cola", () => {
  it("C2 · el aviso sale a los 30 minutos del fin de la cita", async () => {
    const f = supabaseCola({ citas: [filaCita()] });
    const { r } = await pasada(f);

    expect(r.status).toBe(200);
    const filas = avisos(f);
    expect(filas).toHaveLength(1);
    expect(filas[0]).toMatchObject({
      destino: "correo",
      tipo: "aviso_asistencia",
      clave: CLAVE,
      lead_id: LEAD,
      carga: { destinatario: DUENO, etiqueta: "aviso-asistencia" },
    });
    const marcas = marcasDeAviso(f);
    expect(marcas).toHaveLength(1);
    expect(marcas[0]!.url).toContain(`${SB.url}/rest/v1/leads?id=eq.${LEAD}`);
    expect(marcas[0]!.body).toEqual({ asistio_aviso_en: "2027-01-05T14:00:00.000Z" });
    // Primero se encola y después se marca.
    const orden = f.mock.calls.map(([url, init]) => `${init?.method ?? "GET"} ${String(url)}`);
    const iPost = orden.indexOf(`POST ${URL_SALIDAS}`);
    const iPatch = orden.findIndex((l) => l.startsWith(`PATCH ${SB.url}/rest/v1/leads?id=eq.${LEAD}`));
    expect(iPost).toBeGreaterThanOrEqual(0);
    expect(iPatch).toBeGreaterThan(iPost);
  });

  it("C2 · la ruta de la cola le pasa EMAIL_AVISOS_DUENO a la pasada", async () => {
    const ahora = new Date();
    const inicio = new Date(ahora.getTime() - 2 * 3_600_000).toISOString();
    const f = supabaseCola({ citas: [filaCita({ inicio })] });
    vi.stubGlobal("fetch", f);
    vi.stubEnv("N8N_HMAC_SECRET", SECRETO);
    vi.stubEnv("SUPABASE_URL", SB.url);
    vi.stubEnv("SUPABASE_SECRET_KEY", SB.key);
    vi.stubEnv("HUBSPOT_TOKEN", "");
    vi.stubEnv("EMAIL_AVISOS_DUENO", DUENO);
    vi.stubEnv("SITIO_URL", SITIO);
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});

    const { POST } = await import("@/app/api/salidas/pendientes/route");
    const res = await POST(
      new Request(`${SITIO}/api/salidas/pendientes`, {
        method: "POST",
        headers: { "x-iapro-firma": firmarCuerpo(ahora) },
      }),
    );

    expect(res.status).toBe(200);
    expect(avisos(f).map((a) => a.carga.destinatario)).toEqual([DUENO]);
  });

  it("C3 · antes de los 30 minutos del fin no sale", async () => {
    const antes = supabaseCola({ citas: [filaCita()] });
    await pasada(antes, new Date("2027-01-05T13:59:00Z"));
    expect(avisos(antes)).toEqual([]);
    expect(parches(antes).filter((p) => p.url.includes("/rest/v1/leads"))).toEqual([]);

    // Gemelo de presencia: un minuto después, con los mismos datos, sí sale.
    const despues = supabaseCola({ citas: [filaCita()] });
    await pasada(despues);
    expect(avisos(despues)).toHaveLength(1);
    expect(marcasDeAviso(despues)).toHaveLength(1);
  });

  it("C4 · el aviso sale una sola vez por cita", async () => {
    const diezMasTarde = new Date("2027-01-05T14:10:00Z");

    // La marca quedó escrita: la segunda pasada no encola.
    const marcada = supabaseCola({ citas: [filaCita({}, { asistio_aviso_en: "2027-01-05T14:00:00+00:00" })] });
    await pasada(marcada, diezMasTarde);
    expect(lecturasCitas(marcada).length).toBeGreaterThan(0);
    expect(avisos(marcada)).toEqual([]);

    // El PATCH falló: la segunda pasada repite el POST con la misma clave.
    const primera = supabaseCola({ citas: [filaCita()], falla: { leads: 500 } });
    await pasada(primera);
    const segunda = supabaseCola({ citas: [filaCita()] });
    await pasada(segunda, diezMasTarde);
    expect(avisos(primera).map((a) => a.clave)).toEqual([CLAVE]);
    expect(avisos(segunda).map((a) => a.clave)).toEqual([CLAVE]);

    // Una marca anterior al inicio de esta cita es de otra cita: esta tiene su propio aviso.
    const citaNueva = supabaseCola({ citas: [filaCita({}, { asistio_aviso_en: "2027-01-02T14:00:00+00:00" })] });
    await pasada(citaNueva);
    expect(avisos(citaNueva).map((a) => a.clave)).toEqual([CLAVE]);
  });

  it("C5 · el aviso lleva los datos y los botones, sin baja ni teléfono", async () => {
    const fila = await avisoEncolado();
    const { carga } = fila;

    expect(carga.asunto).toBe("¿Asistió Ana de Empresa Prueba?");
    for (const contenido of [carga.texto, carga.html]) {
      for (const dato of [
        "Ana Prueba",
        "Empresa Prueba",
        EMAIL,
        "Cotizaciones, contratos o documentos",
        "2 a 10",
        "10:00",
        "Sí, asistió",
        "No llegó",
        "Si no aprietas nada, no se le manda ningún correo.",
      ]) {
        expect(contenido).toContain(dato);
      }
      expect(contenido).not.toContain(TELEFONO);
      expect(contenido).not.toContain("/email/baja");
    }
    expect(carga).not.toHaveProperty("cabeceras");
    const armada = armarSalida({ id: CITA, destino: "correo", tipo: fila.tipo, intentos: 0, carga });
    expect(armada.ok).toBe(true);
    expect(armada.ok && armada.salida.destino === "correo" ? armada.salida.cabeceras : null).toEqual({});
  });

  it("C6 · los dos botones llevan el token de asistencia", async () => {
    const { carga } = await avisoEncolado();
    const enlaces = [...carga.html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]!.replaceAll("&amp;", "&"));

    expect(enlaces).toHaveLength(2);
    for (const enlace of enlaces) {
      expect(enlace.startsWith(`${SITIO}/cita/asistencia?`), enlace).toBe(true);
      const q = new URL(enlace).searchParams;
      expect(q.get("utm_source")).toBe("email");
      expect(q.get("utm_content")).toBe("aviso-asistencia");
      expect(q.has("utm_medium")).toBe(false);
      expect(leerToken(q.get("t"), USO, SECRETO)).toBe(LEAD);
      expect(enlace).not.toContain(EMAIL);
      expect(enlace).not.toContain(encodeURIComponent(EMAIL));
      expect(enlace).not.toContain("Ana");
    }
    expect(enlaces.map((e) => new URL(e).searchParams.get("r"))).toEqual(["si", "no"]);
    for (const enlace of enlaces) expect(carga.texto).toContain(enlace);
  });

  it("C7 · ni escritura, ni canceladas, ni citas viejas", async () => {
    const excluidas = [
      filaCita({ id: "33333333-3333-4333-8333-333333333333", oferta: "escritura" }),
      filaCita({ id: "44444444-4444-4444-8444-444444444444", estado: "cancelada" }),
      filaCita({ id: "55555555-5555-4555-8555-555555555555", inicio: "2027-01-01T13:00:00Z" }),
    ];
    const solas = supabaseCola({ citas: excluidas });
    await pasada(solas);
    expect(lecturasCitas(solas).length).toBeGreaterThan(0);
    expect(avisos(solas)).toEqual([]);

    // Gemelo de presencia: junto a una cita que sí corresponde, sale solo la suya.
    const conUnaBuena = supabaseCola({ citas: [...excluidas, filaCita()] });
    await pasada(conUnaBuena);
    expect(avisos(conUnaBuena).map((a) => a.clave)).toEqual([CLAVE]);
  });

  it("C8 · sin EMAIL_AVISOS_DUENO no se lee ni se encola nada", async () => {
    for (const extra of [{}, { emailDueno: "" }]) {
      const f = supabaseCola({ citas: [filaCita()] });
      const { r, logger } = await pasada(f, FIN_MAS_30, extra);
      expect(r).toEqual({ status: 200, body: { salidas: [] } });
      expect(lecturasCitas(f)).toEqual([]);
      expect(avisos(f)).toEqual([]);
      expect(marcasDeAviso(f)).toEqual([]);
      expect(lineas(logger).join("\n")).toContain('"evento":"aviso_asistencia_sin_destinatario"');
    }
    // Gemelo de presencia: con destinatario sí se leen las citas.
    const con = supabaseCola({ citas: [filaCita()] });
    await pasada(con);
    expect(lecturasCitas(con).length).toBeGreaterThan(0);
  });

  it("C9 · si Supabase falla, la cola sigue y nada queda marcado", async () => {
    const casos = [
      { falla: { citas: 500 }, evento: "aviso_asistencia_supabase_fallido" },
      { falla: { salidas: 500 }, evento: "aviso_asistencia_no_encolado" },
    ];
    for (const { falla, evento } of casos) {
      const f = supabaseCola({ citas: [filaCita()], falla });
      const { r, logger } = await pasada(f);
      expect(r).toEqual({ status: 200, body: { salidas: [] } });
      expect(marcasDeAviso(f), evento).toEqual([]);
      const log = lineas(logger).join("\n");
      expect(log).toContain(`"evento":"${evento}"`);
      for (const dato of [EMAIL, DUENO, "Ana Prueba"]) expect(log).not.toContain(dato);
    }
  });
});

describe("RF-63 · la marca de asistencia", () => {
  it("C10 · el clic escribe asistio y asistio_en", async () => {
    for (const [respuesta, asistio] of [["si", true], ["no", false]] as const) {
      const f = supabaseMarca();
      const { r } = await marcar(f, { respuesta });
      expect(r.status).toBe(200);
      expect(r.body.estado).toBe("marcada");
      const p = parches(f);
      expect(p).toHaveLength(1);
      expect(p[0]!.url).toContain(`leads?id=eq.${LEAD}`);
      expect(p[0]!.url).toContain("asistio=is.null");
      expect(p[0]!.body).toEqual({ asistio, asistio_en: "2027-01-05T14:20:00.000Z" });
    }
  });

  it("C11 · dos clics dejan una sola marca", async () => {
    for (const respuesta of ["si", "no"]) {
      const f = supabaseMarca({ patch: [], lectura: filaMarcada });
      const { r } = await marcar(f, { respuesta });
      expect(r.status).toBe(200);
      expect(r.body.estado).toBe("ya_marcada");
      const p = parches(f);
      expect(p).toHaveLength(1);
      expect(p[0]!.url).toContain("asistio=is.null");
    }
  });

  it("C12 · 401 con token inválido", async () => {
    const bueno = tokenValido();
    const malos = [
      `${bueno.slice(0, -3)}${bueno.endsWith("AAA") ? "BBB" : "AAA"}`,
      firmarToken(LEAD, USO, "otro-secreto"),
      firmarToken(LEAD, "baja", SECRETO),
      "",
      null,
    ];
    for (const tokenEnlace of malos) {
      const f = supabaseMarca();
      const { r } = await marcar(f, { tokenEnlace });
      expect(r.status, String(tokenEnlace)).toBe(401);
      expect(f).not.toHaveBeenCalled();
    }
    for (const respuesta of ["talvez", "", null]) {
      const f = supabaseMarca();
      const { r } = await marcar(f, { respuesta });
      expect(r.status, String(respuesta)).toBe(400);
      expect(f).not.toHaveBeenCalled();
    }
    const sinLead = supabaseMarca({ patch: [], lectura: [] });
    const { r } = await marcar(sinLead);
    expect(r.status).toBe(404);
  });

  it("C13 · marcar asistencia nunca da de baja ni toca el CRM", async () => {
    const simulados = [
      supabaseMarca(),
      supabaseMarca({ patch: [], lectura: filaMarcada }),
      supabaseMarca({ patch: [], lectura: [] }),
    ];
    for (const f of simulados) {
      await marcar(f);
      await marcar(f, { respuesta: "no" });
      expect(f.mock.calls.length).toBeGreaterThan(0);
      for (const [url, init] of f.mock.calls) {
        expect(String(url).startsWith(`${SB.url}/`), String(url)).toBe(true);
        expect(String(url)).not.toContain("/rest/v1/salidas");
        const cuerpo = String(init?.body ?? "");
        expect(cuerpo).not.toContain("correo_estado");
        expect(cuerpo).not.toContain("consentimiento_marketing");
      }
    }
  });

  it("C14 · sin configuración o con Supabase caído no marca", async () => {
    const sinConfig: [Partial<Marca>, RegExp][] = [
      [{ secreto: undefined }, /N8N_HMAC_SECRET/],
      [{ supabase: null }, /supabase/i],
    ];
    for (const [extra, falta] of sinConfig) {
      const f = supabaseMarca();
      const { r, logger } = await marcar(f, extra);
      expect(r.status).toBe(503);
      expect(f).not.toHaveBeenCalled();
      const linea = lineas(logger).find((l) => l.includes('"evento":"asistencia_sin_config"'));
      expect(linea).toMatch(falta);
    }

    const caido = supabaseMarca({ patch: 500 });
    const { r, logger } = await marcar(caido);
    expect(r.status).toBe(502);
    expect(parches(caido)).toHaveLength(2); // el intento y su reintento
    const log = lineas(logger).join("\n");
    expect(log).toContain('"evento":"asistencia_supabase_fallido"');
    expect(log).not.toContain(EMAIL);
  });

  it("C15 · la ruta responde 303 a la pantalla y no tiene GET", async () => {
    const ruta = (await import("@/app/api/cita/asistencia/route" as string)) as {
      POST: (request: Request) => Promise<Response>;
    } & Record<string, unknown>;
    expect(typeof ruta.POST).toBe("function");
    expect(ruta).not.toHaveProperty("GET");
    expect(ruta).not.toHaveProperty("runtime");

    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});

    const enviar = async (campos: Record<string, string>, sim: F, env: Record<string, string> = {}) => {
      vi.stubGlobal("fetch", sim);
      vi.stubEnv("N8N_HMAC_SECRET", SECRETO);
      vi.stubEnv("SUPABASE_URL", SB.url);
      vi.stubEnv("SUPABASE_SECRET_KEY", SB.key);
      for (const [nombre, valor] of Object.entries(env)) vi.stubEnv(nombre, valor);
      return ruta.POST(
        new Request(`${SITIO}/api/cita/asistencia`, {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams(campos).toString(),
        }),
      );
    };
    const t = tokenValido();
    const pagina = (r: string, token = t) => ({ t: token, r, origen: "pagina" });

    const casos: [Record<string, string>, F, string][] = [
      [pagina("si"), supabaseMarca(), "asistio"],
      [pagina("no"), supabaseMarca(), "no_llego"],
      [pagina("si"), supabaseMarca({ patch: [] }), "ya_marcada"],
      [pagina("si", firmarToken(LEAD, "baja", SECRETO)), supabaseMarca(), "invalido"],
    ];
    for (const [campos, sim, resultado] of casos) {
      const res = await enviar(campos, sim);
      expect(res.status, resultado).toBe(303);
      expect(res.headers.get("location")).toBe(`/cita/asistencia?resultado=${resultado}`);
    }

    // Con Supabase caído o sin configuración vuelve a «Antes de marcar» con el mismo token.
    const reintentables: [F, Record<string, string>][] = [
      [supabaseMarca({ patch: 500 }), {}],
      [supabaseMarca(), { SUPABASE_SECRET_KEY: "" }],
    ];
    for (const [sim, env] of reintentables) {
      const res = await enviar(pagina("si"), sim, env);
      expect(res.status).toBe(303);
      const destino = new URL(res.headers.get("location")!, SITIO);
      expect(res.headers.get("location")!.startsWith("/cita/asistencia?")).toBe(true);
      expect([...destino.searchParams]).toEqual([["t", t]]);
    }

    const sinOrigen = supabaseMarca();
    const res = await enviar({ t: "token-malo", r: "si" }, sinOrigen);
    expect(res.status).toBe(401);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(sinOrigen).not.toHaveBeenCalled();
  });
});

describe("RF-63 · la pantalla /cita/asistencia", () => {
  it("C16 · la pantalla muestra cada caso y el GET no escribe", async () => {
    const { armarPantallaAsistencia } = await modulo();
    const ver = (entrada: { tokenEnlace?: string; resultado?: string }) =>
      armarPantallaAsistencia({ secreto: SECRETO, ...entrada });

    // Textos literales del diseño §6.8.
    const antes = ver({ tokenEnlace: tokenValido() });
    expect(antes.titulo).toBe("¿Asistió a la reunión?");
    expect(antes.texto).toBe(
      "Marca lo que pasó y le mandamos el correo que corresponde. Si no marcas nada, no se le escribe.",
    );
    expect(antes.botones).toEqual(["Sí, asistió", "No llegó"]);

    const invalido = [
      "Este enlace ya no sirve",
      "Puede que esté incompleto o que sea de otra reunión. Escríbenos a contacto@iapro.cl.",
    ] as const;
    const sinBotones: [{ tokenEnlace?: string; resultado?: string }, string, string][] = [
      [
        { resultado: "asistio" },
        "Listo, quedó como asistió",
        "En un par de horas le llega el resumen con los próximos pasos.",
      ],
      [
        { resultado: "no_llego" },
        "Listo, quedó como no llegó",
        "Le vamos a escribir dos veces para que elija otra hora, y después lo dejamos tranquilo.",
      ],
      [
        { resultado: "ya_marcada" },
        "Ya estaba marcada",
        "Esta reunión ya tenía respuesta. No se manda nada dos veces.",
      ],
      [{ resultado: "invalido" }, ...invalido],
      [{}, ...invalido],
      [{ tokenEnlace: firmarToken(LEAD, "baja", SECRETO) }, ...invalido],
    ];
    for (const [entrada, titulo, texto] of sinBotones) {
      const p = ver(entrada);
      expect([p.titulo, p.texto], JSON.stringify(entrada)).toEqual([titulo, texto]);
      expect(p.botones ?? [], JSON.stringify(entrada)).toHaveLength(0);
    }

    const pagina = readFileSync(new URL("../../app/cita/asistencia/page.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
    expect(pagina).toContain('method="post"');
    expect(pagina).toContain('action="/api/cita/asistencia"');
    const campos = pagina.match(/<input[^>]*>/g) ?? [];
    expect(campos.some((c) => c.includes('type="hidden"') && c.includes('name="t"'))).toBe(true);
    expect(
      campos.some((c) => c.includes('type="hidden"') && c.includes('name="origen"') && c.includes('value="pagina"')),
    ).toBe(true);
    const botones = pagina.match(/<button[^>]*>/g) ?? [];
    for (const valor of ["si", "no"]) {
      expect(botones.some((b) => b.includes('name="r"') && b.includes(`value="${valor}"`)), valor).toBe(true);
    }
    expect(pagina).toContain("index: false");
    expect(pagina).not.toContain("supabase");
    expect(pagina).not.toContain("fetch(");
  });
});

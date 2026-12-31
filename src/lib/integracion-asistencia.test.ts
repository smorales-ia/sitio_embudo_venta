import * as crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { pantallaAsistencia } from "@/content/email-campana";
import { armarPantallaAsistencia } from "@/lib/correos/asistencia";
import { leadDelToken } from "@/lib/email/rutas";
import { leerToken } from "@/lib/email/token";
import { firmar, mensajeBrevoSalida } from "../../n8n/codigo/salidas.mjs";

// INT-1 · integración de la tanda B de la campaña (tarea 152): desde la reserva hasta el paso a `s3`, con el aviso al
// dueño, su clic en `/cita/asistencia` y la rama de S2, por las rutas reales. Supabase es un modelo en memoria (con el
// trigger `leads_evento_cambio`, cuyas columnas salen de la migración) y `fetch`, el reloj y el logger son dobles:
// nunca red real. Los secretos se generan en cada corrida y los datos son inventados.

const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");
const MIGRACION_CAMPANA = "supabase/migrations/20261230120000_campana_segmentos.sql";

const SB_URL = "https://abcdefghijklmnopqrst.supabase.co";
const SITIO = "https://sitio-prueba.cl";
const DUENO = "dueno@ejemplo.cl";
const TELEFONO = "+56900000000";
const secreto = () => crypto.randomBytes(24).toString("base64url");
const N8N_SECRETO = secreto();
const SUPABASE_KEY = `sb_secret_${secreto()}`;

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
// Supabase en memoria
// ---------------------------------------------------------------------------------------------

function columnasDelTrigger(nombre: string): string[] {
  const definicion = new RegExp(`create trigger ${nombre}\\b[\\s\\S]*?execute function`).exec(leer(MIGRACION_CAMPANA));
  if (!definicion) throw new Error(`la migración no define el trigger ${nombre}`);
  const columnas = [...definicion[0].matchAll(/old\.(\w+) is distinct from new\.\1/g)].map((m) => m[1]);
  if (columnas.length === 0) throw new Error(`el trigger ${nombre} no tiene columnas`);
  return columnas;
}

type Tabla = "leads" | "citas" | "salidas" | "correo_eventos" | "lead_eventos";
const bd: Record<Tabla, Fila[]> = { leads: [], citas: [], salidas: [], correo_eventos: [], lead_eventos: [] };
const llamadas: Llamada[] = [];
const fallosDelModelo: string[] = [];
let supabaseCaido = false;
let contador = 0;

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
const comparar = (actual: unknown, texto: string) =>
  typeof actual === "number" ? actual - Number(texto) : Date.parse(String(actual)) - Date.parse(texto);
const ES_FECHA = /^\d{4}-\d{2}-\d{2}T/;

function cumpleFiltro(fila: Fila, columna: string, valor: string): boolean {
  const actual = fila[columna];
  if (valor === "is.null") return actual === null || actual === undefined;
  if (valor === "is.true") return actual === true;
  if (valor === "is.false") return actual === false;
  if (actual === null || actual === undefined) return false;
  if (valor.startsWith("eq.")) {
    const esperado = valor.slice(3);
    if (ES_FECHA.test(esperado)) return Date.parse(String(actual)) === Date.parse(esperado);
    return String(actual) === esperado;
  }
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

/** Los filtros de la tabla principal; los de un incrustado (`citas.estado=...`) se aplican al proyectarlo. */
function cumple(fila: Fila, u: URL): boolean {
  return [...u.searchParams].every(([columna, valor]) => {
    if (RESERVADOS.has(columna) || columna.includes(".")) return true;
    if (columna === "or" || columna === "and") {
      const resultados = dividirNivel(quitarParentesis(valor)).map((t) => evaluarTermino(fila, t));
      return columna === "or" ? resultados.some(Boolean) : resultados.every(Boolean);
    }
    return cumpleFiltro(fila, columna, valor);
  });
}

function proyectar(fila: Fila, select: string | null, u: URL): Fila {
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
      salida.leads = lead ? proyectar(lead, columnas, u) : null;
      continue;
    }
    const filtros = [...u.searchParams].filter(([clave]) => clave.startsWith(`${nombre}.`));
    salida[nombre] = bd[nombre as Tabla]
      .filter((f) => f.lead_id === fila.id)
      .filter((f) => filtros.every(([clave, valor]) => cumpleFiltro(f, clave.slice(nombre.length + 1), valor)))
      .map((f) => proyectar(f, columnas, u));
  }
  return salida;
}

/** Escribe en `leads` y simula el trigger `leads_evento_cambio` de la migración de la campaña. */
function escribirLead(fila: Fila, cambios: Fila) {
  const antes = { ...fila };
  Object.assign(fila, cambios);
  const cambio = columnasDelTrigger("leads_evento_cambio").some((c) => (antes[c] ?? null) !== (fila[c] ?? null));
  if (!cambio) return;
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

function supabase(metodo: string, u: URL, cuerpo: unknown, prefer: string): Response {
  if (supabaseCaido) return new Response("caído", { status: 500 });
  const ruta = u.pathname.replace("/rest/v1/", "");
  if (!(ruta in bd)) throw new Error(`ruta no modelada: ${metodo} ${ruta}`);
  const tabla = bd[ruta as Tabla];
  const select = u.searchParams.get("select");

  if (metodo === "POST") {
    const entrada = cuerpo as Fila;
    const conflicto = u.searchParams.get("on_conflict");
    if (conflicto && tabla.some((f) => f[conflicto] === entrada[conflicto])) return new Response(null, { status: 201 });
    if (ruta === "salidas") nuevaSalida(entrada);
    else if (ruta === "correo_eventos") tabla.push({ id: uuid(), creado_en: new Date().toISOString(), ...entrada });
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
      return Response.json(cambiadas.map((f) => proyectar(f, select, u)));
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
    return Response.json(filas.slice(desde, desde + limite).map((f) => proyectar(f, select, u)));
  }
  throw new Error(`método no modelado: ${metodo} ${ruta}`);
}

async function fetchSimulado(entrada: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = String(entrada);
  const metodo = init?.method ?? "GET";
  const headers = { ...(init?.headers as Record<string, string> | undefined) };
  const cuerpo = typeof init?.body === "string" && init.body !== "" ? (JSON.parse(init.body) as unknown) : undefined;
  llamadas.push({ metodo, url, cuerpo });
  try {
    if (url.startsWith(`${SB_URL}/rest/v1/`)) return supabase(metodo, new URL(url), cuerpo, headers.Prefer ?? "");
    throw new Error(`llamada a un host no simulado: ${url}`);
  } catch (e) {
    fallosDelModelo.push(e instanceof Error ? e.message : String(e));
    throw e;
  }
}

// ---------------------------------------------------------------------------------------------
// Ambiente y datos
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
  expect(fallosDelModelo).toEqual([]);
});

afterAll(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  logSpy.mockRestore();
  errSpy.mockRestore();
});

const idDe = (n: number) => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, "0")}`;
const ANA = idDe(1);
const BETO = idDe(2);
const CARLA = idDe(3);
const DANI = idDe(4);
const LEADS = [ANA, BETO, CARLA, DANI];

const citaId = (n: number) => `11111111-0000-4000-8000-0000000000${String(n).padStart(2, "0")}`;
const CITA_A = citaId(1);
const CITA_B = citaId(2);
const CITA_C = citaId(3);
const CITA_D1 = citaId(4);
const CITA_D2 = citaId(5);
const CITA_DE: Record<string, string> = { [ANA]: CITA_A, [BETO]: CITA_B, [CARLA]: CITA_C, [DANI]: CITA_D1 };

const en = (iso: string) => Date.parse(iso);
const T0 = en("2026-12-24T14:00:00Z");
const T1 = en("2026-12-28T13:20:00Z");
const T2 = en("2026-12-28T14:00:00Z");
const T3 = en("2026-12-28T14:10:00Z");
const CLICS = en("2026-12-28T14:20:00Z");
const T4 = en("2026-12-28T15:20:00Z");
const T5 = en("2026-12-28T15:40:00Z");
const T6 = en("2026-12-28T15:50:00Z");
const T7 = en("2026-12-30T14:00:00Z");
const T8 = en("2026-12-31T14:00:00Z");
const T9 = en("2026-12-31T14:10:00Z");
const T10 = en("2027-01-04T14:00:00Z");
const T11 = en("2027-01-04T14:10:00Z");
const T12 = en("2027-01-04T15:40:00Z");
const T13 = en("2027-01-04T15:50:00Z");
const T14 = en("2027-01-12T13:25:00Z");
const T15 = en("2027-01-12T13:35:00Z");
const T16 = en("2027-01-12T13:45:00Z");
const DESDE_T4 = [T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16];
const ALTA_CITA_D2 = en("2026-12-29T13:00:00Z");

function sembrarCita(id: string, leadId: string, inicio: string, creado: string) {
  bd.citas.push({ id, lead_id: leadId, oferta: "diagnostico", estado: "agendada", inicio, creado_en: creado });
}

function sembrar() {
  for (const tabla of Object.values(bd)) tabla.length = 0;
  llamadas.length = 0;
  supabaseCaido = false;
  vi.unstubAllEnvs();
  vi.stubEnv("SUPABASE_URL", SB_URL);
  vi.stubEnv("SUPABASE_SECRET_KEY", SUPABASE_KEY);
  vi.stubEnv("N8N_HMAC_SECRET", N8N_SECRETO);
  vi.stubEnv("SITIO_URL", SITIO);
  vi.stubEnv("EMAIL_AVISOS_DUENO", DUENO);
  vi.stubEnv("CRM_PROVEEDOR", "ninguno");
  vi.setSystemTime(T0);

  const personas = [
    ["Ana", "Empresa Prueba"],
    ["Beto", "Taller Prueba"],
    ["Carla", "Estudio Prueba"],
    ["Dani", "Oficina Prueba"],
  ];
  personas.forEach(([nombre, empresa], i) => {
    const id = LEADS[i];
    bd.leads.push({
      id,
      nombre: `${nombre} Prueba`,
      email: `${nombre.toLowerCase()}@ejemplo.cl`,
      empresa,
      telefono: TELEFONO,
      oferta: "diagnostico",
      calificacion: "califica",
      consentimiento_marketing: true,
      proceso_principal: "documentos",
      tamano_empresa: "2-10",
      paso_embudo: "agendado",
      etapa_venta: null,
      creado_en: "2026-12-20T12:00:00Z",
      correo_secuencia: "s1",
      correo_estado: "activo",
      correo_paso: 3,
      correo_ultimo_envio: "2026-12-22T13:00:00Z",
      correo_ultima_apertura: null,
      correo_ultimo_clic: null,
      correo_clics: 0,
      correo_agendo_desde: null,
      interes: "frio",
      asistio: null,
      asistio_en: null,
      asistio_aviso_en: null,
      crm_negocio_id: null,
      hubspot_sincronizado: true,
      hubspot_intento_en: "2026-12-20T12:00:00Z",
    });
    sembrarCita(CITA_DE[id], id, "2026-12-28T13:00:00Z", "2026-12-24T12:00:00Z");
  });
  nuevaSalida({ destino: "crm", tipo: "importar_estado_s1", clave: "crm:importar_estado_s1", estado: "hecha" });
}

// ---------------------------------------------------------------------------------------------
// Consultas al modelo
// ---------------------------------------------------------------------------------------------

type Foto = Record<Tabla, Fila[]>;
const leadDe = (id: string, foto: Foto = bd) => foto.leads.find((l) => l.id === id) as Fila;
const secuenciasDe = (id: string, foto: Foto = bd) =>
  foto.salidas.filter((s) => String(s.clave).startsWith(`secuencia:${id}:`));
const codigosS2 = (id: string, foto: Foto = bd) =>
  foto.salidas
    .filter((s) => String(s.clave).startsWith(`secuencia:${id}:s2-e`))
    .sort((a, b) => Date.parse(String(a.creado_en)) - Date.parse(String(b.creado_en)))
    .map((s) => String(s.clave).split(":")[2]);
const avisos = (foto: Foto = bd) => foto.salidas.filter((s) => s.tipo === "aviso_asistencia");
const avisosDe = (id: string, foto: Foto = bd) => avisos(foto).filter((s) => s.lead_id === id);
const conSecuencia = (id: string, secuencia: string, foto: Foto = bd) =>
  foto.lead_eventos.filter((e) => e.lead_id === id && e.correo_secuencia === secuencia);
const logs = () =>
  [...logSpy.mock.calls, ...errSpy.mock.calls]
    .map((args) => args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" "))
    .join("\n");

const enlacesDe = (texto: string) =>
  [...new Set([...texto.matchAll(/https?:\/\/[^\s"'<>]+/g)].map((m) => m[0].replace(/&amp;/g, "&")))];
const tokenDe = (url: string) => new URL(url).searchParams.get("t") as string;
const mensajeDe = (salida: Salida) => mensajeBrevoSalida(salida, "marketing@ejemplo.cl", "respuestas@ejemplo.cl");
const deEtiqueta = (salidas: Salida[], email: string, etiqueta: string) => {
  const encontrada = salidas.find((s) => s.destinatario === email && s.etiqueta === etiqueta);
  expect(encontrada, `salida ${etiqueta}`).toBeDefined();
  return encontrada as Salida;
};

// ---------------------------------------------------------------------------------------------
// Acciones por las rutas reales
// ---------------------------------------------------------------------------------------------

const cabeceraFirma = (cuerpo: string, clave = N8N_SECRETO) => ({ "x-iapro-firma": firmar(crypto, cuerpo, clave, Date.now()) });

async function postPendientes(clave = N8N_SECRETO) {
  const ruta = await import("@/app/api/salidas/pendientes/route");
  return ruta.POST(
    new Request("http://localhost/api/salidas/pendientes", { method: "POST", body: "", headers: cabeceraFirma("", clave) }),
  );
}

let envios = 0;
/** «P(t)»: la pasada firmada a la hora `t`, confirmando cada correo que devolvió. */
async function pasada(ms: number): Promise<Salida[]> {
  vi.setSystemTime(ms);
  const res = await postPendientes();
  expect(res.status).toBe(200);
  const { salidas } = (await res.json()) as { salidas: Salida[] };
  const hecha = await import("@/app/api/salidas/hecha/route");
  for (const salida of salidas.filter((s) => s.destino === "correo")) {
    const cuerpo = JSON.stringify({ id: salida.id, idExterno: `brevo-${++envios}` });
    const r = await hecha.POST(
      new Request("http://localhost/api/salidas/hecha", { method: "POST", body: cuerpo, headers: cabeceraFirma(cuerpo) }),
    );
    expect(r.status).toBe(200);
  }
  return salidas;
}

function enlaceDelAviso(leadId: string, r: "si" | "no"): string {
  const aviso = avisosDe(leadId).at(-1);
  expect(aviso, "no hay aviso de asistencia del lead").toBeDefined();
  const html = String((aviso!.carga as Fila).html);
  const url = enlacesDe(html).find(
    (u) => u.startsWith(`${SITIO}/cita/asistencia?`) && new URL(u).searchParams.get("r") === r,
  );
  expect(url, `botón ${r}`).toBeDefined();
  return url as string;
}

async function postAsistencia(campos: Record<string, string>) {
  const ruta = await import("@/app/api/cita/asistencia/route");
  const form = new FormData();
  for (const [clave, valor] of Object.entries(campos)) form.set(clave, valor);
  return ruta.POST(new Request("http://localhost/api/cita/asistencia", { method: "POST", body: form }));
}

const pantallaDe = (parametros: URLSearchParams) =>
  armarPantallaAsistencia({
    tokenEnlace: parametros.get("t") ?? undefined,
    resultado: parametros.get("resultado") ?? undefined,
    secreto: N8N_SECRETO,
  });

/** «Clic(lead, r, t)»: abre el botón del último aviso y envía el formulario de la pantalla. */
async function clic(leadId: string, r: "si" | "no", ms: number) {
  vi.setSystemTime(ms);
  const enlace = new URL(enlaceDelAviso(leadId, r));
  const antes = pantallaDe(enlace.searchParams);
  const t = tokenDe(enlace.href);
  const res = await postAsistencia({ t, r, origen: "pagina" });
  const location = res.headers.get("location") ?? "";
  return { antes, t, status: res.status, location, despues: pantallaDe(new URL(location, SITIO).searchParams) };
}

// ---------------------------------------------------------------------------------------------
// Estados del recorrido (cada caso lo reconstruye desde cero)
// ---------------------------------------------------------------------------------------------

async function estadoC1() {
  sembrar();
  await pasada(T0);
  await pasada(T1);
}

async function estadoC2() {
  await estadoC1();
  await pasada(T2);
  return pasada(T3);
}

async function estadoC3() {
  const deAvisos = await estadoC2();
  await clic(ANA, "si", CLICS);
  await clic(BETO, "no", CLICS);
  await clic(ANA, "no", T4);
  return deAvisos;
}

interface Paso {
  salidas: Salida[];
  foto: Foto;
  llamadas: Llamada[];
}

/** Todas las pasadas de T4 a T16, con el alta de la segunda cita de Dani y los clics que pida el caso. */
async function recorrer(clics: Array<{ en: number; hacer: () => Promise<void> }> = []) {
  const pasos = new Map<number, Paso>();
  const eventos = [
    ...DESDE_T4.map((ms) => ({
      en: ms,
      hacer: async () => {
        const desde = llamadas.length;
        const salidas = await pasada(ms);
        pasos.set(ms, { salidas, foto: structuredClone(bd), llamadas: llamadas.slice(desde) });
      },
    })),
    {
      en: ALTA_CITA_D2,
      hacer: async () => sembrarCita(CITA_D2, DANI, "2027-01-04T13:00:00Z", new Date(ALTA_CITA_D2).toISOString()),
    },
    ...clics,
  ].sort((a, b) => a.en - b.en);
  for (const evento of eventos) await evento.hacer();
  return (ms: number) => pasos.get(ms) as Paso;
}

/** El recorrido base desde C3: devuelve los correos de S2 de P(T6) y P(T9) y el aviso de Ana armado. */
async function estadoC8() {
  const deAvisos = await estadoC3();
  const paso = await recorrer();
  const deS2 = [...paso(T6).salidas, ...paso(T9).salidas].filter((s) => s.etiqueta.startsWith("s2-"));
  const aviso = deAvisos.find((s) => s.tipo === "aviso_asistencia" && s.asunto.includes("Ana")) as Salida;
  return { deS2, aviso };
}

// ---------------------------------------------------------------------------------------------
// Los casos
// ---------------------------------------------------------------------------------------------

describe("INT-1 · tanda B: S2, asistencia en un clic y correos de la cita", () => {
  it("INT-1 · C1 · desde la reserva hasta el fin de la cita no sale nada", async () => {
    sembrar();
    await pasada(T0);
    for (const id of LEADS) {
      expect(leadDe(id)).toMatchObject({ correo_secuencia: "s2", correo_estado: "agendo", correo_agendo_desde: "s1-e3" });
    }
    await pasada(T1);

    expect(bd.salidas.filter((s) => String(s.clave).startsWith("secuencia:"))).toEqual([]);
    expect(avisos()).toEqual([]);
    expect(llamadas.length).toBeGreaterThan(0);
    for (const l of llamadas) {
      expect(l.url).not.toContain("recordatorio");
      expect(l.url).not.toContain("api.hubapi.com");
    }
  });

  it("INT-1 · C2 · el aviso sale una vez por cita, armado para Brevo y sin baja", async () => {
    await estadoC1();
    await pasada(T2);

    expect(avisos()).toHaveLength(4);
    for (const id of LEADS) {
      expect(avisosDe(id).map((s) => s.clave)).toEqual([`aviso_asistencia:${CITA_DE[id]}`]);
      expect(leadDe(id).asistio_aviso_en).toBe("2026-12-28T14:00:00.000Z");
    }

    const deT3 = await pasada(T3);
    expect(avisos()).toHaveLength(4);
    const armados = deT3.filter((s) => s.tipo === "aviso_asistencia");
    expect(armados.map((s) => s.id).sort()).toEqual(avisos().map((s) => String(s.id)).sort());

    const idDeAna = avisosDe(ANA)[0].id;
    const salida = armados.find((s) => s.id === idDeAna) as Salida;
    const mensaje = mensajeDe(salida);
    expect(mensaje.to[0].email).toBe(DUENO);
    expect(mensaje.tags).toEqual(["aviso-asistencia"]);
    expect(mensaje.headers).toEqual({});
    expect(mensaje.subject).toBe("¿Asistió Ana de Empresa Prueba?");

    const texto = String(mensaje.textContent);
    for (const dato of ["Ana Prueba", "ana@ejemplo.cl", "Cotizaciones, contratos o documentos", "2 a 10", "10:00"]) {
      expect(texto).toContain(dato);
    }
    const botones = [...pantallaAsistencia.antes.botones];
    expect(botones).toEqual(["Sí, asistió", "No llegó"]);
    for (const [rotulo, r] of [
      [botones[0], "si"],
      [botones[1], "no"],
    ]) {
      const url = new RegExp(`${rotulo}: (\\S+)`).exec(texto)?.[1] ?? "";
      expect(url.startsWith(`${SITIO}/cita/asistencia?`), rotulo).toBe(true);
      const query = new URL(url).searchParams;
      expect([query.get("r"), query.get("utm_source"), query.get("utm_content")]).toEqual([r, "email", "aviso-asistencia"]);
    }
    const lineas = texto.split("\n").filter((l) => l.trim() !== "");
    expect(lineas.at(-1)).toBe("Si no aprietas nada, no se le manda ningún correo.");

    const crudo = JSON.stringify(mensaje) + JSON.stringify(avisosDe(ANA)[0].carga);
    for (const prohibido of [TELEFONO, "/email/baja", "date de baja"]) expect(crudo).not.toContain(prohibido);
  });

  it("INT-1 · C3 · del botón del aviso a la pantalla de resultado", async () => {
    await estadoC2();
    const correoAntes = LEADS.map((id) => [leadDe(id).correo_estado, leadDe(id).consentimiento_marketing]);

    const deAna = await clic(ANA, "si", CLICS);
    const deBeto = await clic(BETO, "no", CLICS);
    const segundo = await clic(ANA, "no", T4);

    for (const c of [deAna, deBeto, segundo]) {
      expect(c.antes).toEqual({
        titulo: "¿Asistió a la reunión?",
        texto: pantallaAsistencia.antes.texto,
        botones: ["Sí, asistió", "No llegó"],
      });
      expect(c.status).toBe(303);
    }
    expect(deAna.location).toBe("/cita/asistencia?resultado=asistio");
    expect(deAna.despues.titulo).toBe("Listo, quedó como asistió");
    expect(deBeto.location).toBe("/cita/asistencia?resultado=no_llego");
    expect(deBeto.despues.titulo).toBe("Listo, quedó como no llegó");
    expect(segundo.location).toBe("/cita/asistencia?resultado=ya_marcada");
    expect(segundo.despues.titulo).toBe("Ya estaba marcada");

    expect(leadDe(ANA)).toMatchObject({ asistio: true, asistio_en: "2026-12-28T14:20:00.000Z" });
    expect(leadDe(BETO).asistio).toBe(false);
    expect(LEADS.map((id) => [leadDe(id).correo_estado, leadDe(id).consentimiento_marketing])).toEqual(correoAntes);
  });

  it("INT-1 · C4 · asistió: un resumen y pasa a s3", async () => {
    await estadoC3();
    const paso = await recorrer();

    expect(secuenciasDe(ANA, paso(T4).foto)).toEqual([]);
    expect(secuenciasDe(ANA, paso(T5).foto).map((s) => s.clave)).toEqual([`secuencia:${ANA}:s2-e1:${CITA_A}`]);
    expect(leadDe(ANA, paso(T5).foto).correo_estado).toBe("terminado");
    expect(paso(T5).foto.correo_eventos.filter((e) => e.lead_id === ANA)).toEqual([
      expect.objectContaining({ codigo: "s2-e1", tipo: "enviado" }),
    ]);
    expect(paso(T6).salidas.filter((s) => s.destinatario === "ana@ejemplo.cl").map((s) => s.etiqueta)).toEqual(["s2-e1"]);
    expect(leadDe(ANA, paso(T6).foto).correo_secuencia).toBe("s3");
    expect(conSecuencia(ANA, "s3", paso(T6).foto)).toHaveLength(1);
    expect(codigosS2(ANA)).toEqual(["s2-e1"]);
    expect(avisosDe(ANA)).toHaveLength(1);
  });

  it("INT-1 · C5 · no llegó: dos correos y pasa a s3", async () => {
    await estadoC3();
    const paso = await recorrer();

    expect(secuenciasDe(BETO, paso(T5).foto).map((s) => s.clave)).toEqual([`secuencia:${BETO}:s2-e2:${CITA_B}`]);
    expect(secuenciasDe(BETO, paso(T7).foto)).toHaveLength(1);
    expect(secuenciasDe(BETO, paso(T8).foto).map((s) => s.clave)).toEqual([
      `secuencia:${BETO}:s2-e2:${CITA_B}`,
      `secuencia:${BETO}:s2-e3:${CITA_B}`,
    ]);
    expect(leadDe(BETO, paso(T8).foto).correo_estado).toBe("terminado");
    expect(leadDe(BETO, paso(T9).foto).correo_secuencia).toBe("s3");
    expect(conSecuencia(BETO, "s3", paso(T9).foto)).toHaveLength(1);
    expect(codigosS2(BETO)).toEqual(["s2-e2", "s2-e3"]);
    expect(avisosDe(BETO)).toHaveLength(1);
  });

  it("INT-1 · C6 · sin clic no sale nada y a los 15 días pasa a s3", async () => {
    await estadoC3();
    const paso = await recorrer();

    expect(codigosS2(CARLA)).toEqual([]);
    expect(avisosDe(CARLA)).toHaveLength(1);
    expect(leadDe(CARLA, paso(T14).foto)).toMatchObject({ correo_secuencia: "s2", correo_estado: "agendo" });
    const parches = paso(T15).llamadas.filter((l) => l.metodo === "PATCH" && l.url.includes(`id=eq.${CARLA}`));
    expect(parches.map((l) => l.cuerpo)).toEqual([{ correo_estado: "terminado" }]);
    expect(leadDe(CARLA, paso(T16).foto).correo_secuencia).toBe("s3");
    expect(conSecuencia(CARLA, "s3", paso(T16).foto)).toHaveLength(1);
  });

  it("INT-1 · C7 · quien reagenda se marca de nuevo y recibe S2 de su cita nueva", async () => {
    await estadoC3();
    await clic(DANI, "no", CLICS);
    let antesDeLaNueva: Awaited<ReturnType<typeof clic>> | undefined;
    let marcaTrasT7: Fila = {};
    let deLaNueva: Awaited<ReturnType<typeof clic>> | undefined;
    const paso = await recorrer([
      {
        en: T7 + 1,
        hacer: async () => {
          antesDeLaNueva = await clic(DANI, "si", T7);
          marcaTrasT7 = { ...leadDe(DANI) };
        },
      },
      {
        en: en("2027-01-04T14:20:00Z"),
        hacer: async () => {
          deLaNueva = await clic(DANI, "si", en("2027-01-04T14:20:00Z"));
        },
      },
    ]);

    expect(secuenciasDe(DANI, paso(T5).foto).map((s) => s.clave)).toEqual([`secuencia:${DANI}:s2-e2:${CITA_D1}`]);
    expect(antesDeLaNueva?.status).toBe(303);
    expect(antesDeLaNueva?.location).toBe("/cita/asistencia?resultado=ya_marcada");
    expect(marcaTrasT7).toMatchObject({ asistio: false, asistio_en: "2026-12-28T14:20:00.000Z" });
    expect(secuenciasDe(DANI, paso(T8).foto)).toHaveLength(1);
    expect(avisosDe(DANI, paso(T10).foto).map((s) => s.clave)).toEqual([
      `aviso_asistencia:${CITA_D1}`,
      `aviso_asistencia:${CITA_D2}`,
    ]);
    expect(leadDe(DANI, paso(T10).foto).asistio_aviso_en).toBe("2027-01-04T14:00:00.000Z");
    expect(deLaNueva?.status).toBe(303);
    expect(deLaNueva?.location).toBe("/cita/asistencia?resultado=asistio");
    expect(leadDe(DANI)).toMatchObject({ asistio: true, asistio_en: "2027-01-04T14:20:00.000Z" });

    const marcas = llamadas.filter((l) => l.metodo === "PATCH" && "asistio" in (l.cuerpo as Fila));
    expect(marcas.length).toBeGreaterThan(0);
    for (const l of marcas) expect(decodeURIComponent(l.url)).toMatch(/asistio=is\.null|asistio_en=eq\./);

    expect(secuenciasDe(DANI, paso(T12).foto).map((s) => s.clave)).toContain(`secuencia:${DANI}:s2-e1:${CITA_D2}`);
    expect(leadDe(DANI, paso(T13).foto).correo_secuencia).toBe("s3");
    expect(codigosS2(DANI)).toEqual(["s2-e2", "s2-e1"]);
    expect(avisosDe(DANI)).toHaveLength(2);
  });

  it("INT-1 · C8 · los correos de S2 salen armados para Brevo, con baja y UTM", async () => {
    const { deS2 } = await estadoC8();

    const ana = mensajeDe(deEtiqueta(deS2, "ana@ejemplo.cl", "s2-e1"));
    expect(ana.to[0].email).toBe("ana@ejemplo.cl");
    expect(ana.tags).toEqual(["s2-e1"]);
    expect(ana.subject).toBe("Ana, lo que vimos hoy y por dónde partir");
    expect((ana.headers as Record<string, string>)["List-Unsubscribe"]).toContain(`${SITIO}/api/email/baja?t=`);
    expect(ana.headers).toHaveProperty("List-Unsubscribe-Post");
    expect(ana.htmlContent).toContain("date de baja con un clic");

    for (const [codigo, asunto] of [
      ["s2-e2", "Beto, ¿lo dejamos para otro día?"],
      ["s2-e3", "Última vez que te escribo por esto"],
    ]) {
      const mensaje = mensajeDe(deEtiqueta(deS2, "beto@ejemplo.cl", codigo));
      expect(mensaje.subject).toBe(asunto);
      const url = enlacesDe(String(mensaje.htmlContent)).find((u) => u.startsWith(`${SITIO}/agendar?t=`));
      expect(url, codigo).toBeDefined();
      const query = new URL(url as string).searchParams;
      expect([query.get("utm_source"), query.get("utm_medium"), query.get("utm_content")]).toEqual(["email", "s2", codigo]);
    }

    for (const s of deS2) expect(mensajeDe(s).to[0].email).not.toBe(DUENO);
    const emails = bd.leads.map((l) => String(l.email));
    expect(avisos().length).toBeGreaterThan(0);
    for (const s of avisos()) expect(emails).not.toContain((s.carga as Fila).destinatario);
    for (const s of bd.salidas) expect(JSON.stringify(s.carga)).not.toContain(TELEFONO);
  });

  it("INT-1 · C9 · el botón de reagendar lleva a la agenda de quien no llegó", async () => {
    const { deS2, aviso } = await estadoC8();
    const deBeto = mensajeDe(deEtiqueta(deS2, "beto@ejemplo.cl", "s2-e2"));
    const agendar = enlacesDe(String(deBeto.htmlContent)).find((u) => u.startsWith(`${SITIO}/agendar?t=`)) as string;

    expect(
      await leadDelToken(tokenDe(agendar), {
        token: "",
        secreto: N8N_SECRETO,
        supabase: { url: SB_URL, key: SUPABASE_KEY },
      }),
    ).toEqual({ ok: true, nombre: "Beto Prueba", email: "beto@ejemplo.cl", oferta: "diagnostico" });

    const urls = [aviso, ...deS2].flatMap((s) => enlacesDe(`${s.html}\n${s.texto}`));
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      const sinToken = url.replace(/([?&]t=)[^&]*/, "$1");
      for (const dato of ["@", "%40", "Ana", "Beto"]) expect(sinToken).not.toContain(dato);
    }
  });

  it("INT-1 · C10 · cada token abre solo su puerta y el GET no escribe", async () => {
    const { deS2, aviso } = await estadoC8();
    const enlaceDe = (html: string, prefijo: string) => enlacesDe(html).find((u) => u.startsWith(prefijo)) as string;
    const deBeto = deEtiqueta(deS2, "beto@ejemplo.cl", "s2-e2");
    const deAna = deEtiqueta(deS2, "ana@ejemplo.cl", "s2-e1");
    const tAgendar = tokenDe(enlaceDe(deBeto.html, `${SITIO}/agendar?t=`));
    const tBaja = tokenDe(enlaceDe(deAna.html, `${SITIO}/email/baja?t=`));
    const enlaceAviso = enlaceDe(aviso.html, `${SITIO}/cita/asistencia?`);
    const tAviso = tokenDe(enlaceAviso);
    // Gemelo de presencia: cada token es bueno para su uso, así que lo que se rechaza abajo es el cruce.
    expect(leerToken(tAgendar, "agendar", N8N_SECRETO)).toBe(BETO);
    expect(leerToken(tBaja, "baja", N8N_SECRETO)).toBe(ANA);
    expect(leerToken(tAviso, "asistencia", N8N_SECRETO)).toBe(ANA);
    const antes = JSON.stringify(bd);

    for (const t of [tAgendar, tBaja]) {
      const res = await postAsistencia({ t, r: "si", origen: "pagina" });
      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toBe("/cita/asistencia?resultado=invalido");
    }
    expect((await postAsistencia({ t: tAgendar, r: "si" })).status).toBe(401);
    const baja = await import("@/app/api/email/baja/route");
    const res = await baja.POST(
      new Request(`http://localhost/api/email/baja?t=${encodeURIComponent(tAviso)}`, { method: "POST" }),
    );
    expect(res.status).toBe(400);
    expect(
      await leadDelToken(tAviso, { token: "", secreto: N8N_SECRETO, supabase: { url: SB_URL, key: SUPABASE_KEY } }),
    ).toEqual({ ok: false });

    let desde = llamadas.length;
    expect(pantallaDe(new URL(enlaceAviso).searchParams).titulo).toBe("¿Asistió a la reunión?");
    expect(llamadas.slice(desde)).toEqual([]);

    desde = llamadas.length;
    expect((await postPendientes(secreto())).status).toBe(401);
    expect(llamadas.slice(desde).filter((l) => l.url.startsWith(SB_URL))).toEqual([]);

    expect(JSON.stringify(bd)).toBe(antes);
    expect(leadDe(ANA).consentimiento_marketing).toBe(true);
    const asistencia = await import("@/app/api/cita/asistencia/route");
    expect("POST" in asistencia).toBe(true);
    expect("GET" in asistencia).toBe(false);
  });

  it("INT-1 · C11 · con Supabase caído nada se marca ni se duplica y Sergio puede reintentar", async () => {
    await estadoC1();
    logSpy.mockClear();
    errSpy.mockClear();

    supabaseCaido = true;
    vi.setSystemTime(T2);
    expect((await postPendientes()).status).toBe(502);
    expect(bd.leads.map((l) => l.asistio_aviso_en)).toEqual([null, null, null, null]);

    supabaseCaido = false;
    await pasada(T2 + 60_000);
    await pasada(T3);
    expect(avisosDe(ANA).map((s) => s.clave)).toEqual([`aviso_asistencia:${CITA_A}`]);

    supabaseCaido = true;
    const caido = await clic(ANA, "si", CLICS);
    expect(caido.status).toBe(303);
    expect(caido.location).toBe(`/cita/asistencia?${new URLSearchParams({ t: caido.t }).toString()}`);
    expect(caido.despues.titulo).toBe("¿Asistió a la reunión?");
    expect(caido.despues.botones).toEqual(["Sí, asistió", "No llegó"]);
    expect(leadDe(ANA).asistio).toBeNull();

    supabaseCaido = false;
    const repetido = await clic(ANA, "si", CLICS);
    expect(repetido.status).toBe(303);
    expect(repetido.location).toBe("/cita/asistencia?resultado=asistio");

    const registro = logs();
    expect(registro).toContain("supabase_fallido");
    const datos = [...bd.leads.map((l) => String(l.email)), DUENO, "Ana Prueba", TELEFONO, N8N_SECRETO, SUPABASE_KEY];
    for (const dato of datos) expect(registro).not.toContain(dato);
  });
});

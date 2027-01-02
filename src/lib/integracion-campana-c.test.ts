import * as crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { armarQuincenalS3, contenidoS3 } from "@/content/email-campana";
import { leadDelBoletin } from "@/lib/boletin";
import { codigoCorreoDelEvento } from "@/lib/correos/secuencia-escritura";
import { leadDelContacto, leadDeLasPreguntas } from "@/lib/embudo";
import { leadDelToken } from "@/lib/email/rutas";
import { leerToken } from "@/lib/email/token";
import { firmar, mensajeBrevoSalida, type SalidaCorreoApp } from "../../n8n/codigo/salidas.mjs";

// INT-1 · integración de la tanda C de la campaña (#153): S3, S4 y el boletín, el alta del pie, la baja que manda y la
// medición por el webhook de Brevo, por las rutas reales. Supabase es un modelo en memoria (tablas, filtros de
// PostgREST, las dos funciones por email y los triggers de `leads`, con sus columnas leídas de la migración); `fetch`,
// el reloj y el logger son dobles: nunca red real. Los secretos se generan en cada corrida y los datos son inventados.

const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");

const MIGRACION_CAMPANA = "supabase/migrations/20261230120000_campana_segmentos.sql";

const SB_URL = "https://abcdefghijklmnopqrst.supabase.co";
const SITIO = "https://sitio-prueba.cl";
const secreto = () => crypto.randomBytes(24).toString("base64url");
const N8N_SECRETO = secreto();
const BREVO_TOKEN = secreto();
const SUPABASE_KEY = `sb_secret_${secreto()}`;
const CELULAR = "+56900000000";

const iso = (ms: number) => new Date(ms).toISOString();
/** 13:00Z de un día: las 10:00 en Chile, la hora de cada pasada. */
const alas13 = (dia: string) => Date.parse(`${dia}T13:00:00.000Z`);
const en = (momento: string) => Date.parse(`${momento}:00.000Z`);

type Fila = Record<string, unknown>;
interface Llamada {
  metodo: string;
  url: string;
  cuerpo: unknown;
}

// ---------------------------------------------------------------------------------------------
// La migración: las columnas de los triggers salen del archivo, no se copian a mano
// ---------------------------------------------------------------------------------------------

function columnasDelTrigger(nombre: string): string[] {
  const definiciones = leer(MIGRACION_CAMPANA).match(
    new RegExp(`create trigger ${nombre}\\b[\\s\\S]*?execute function`, "g"),
  );
  if (!definiciones) throw new Error(`la migración no define el trigger ${nombre}`);
  const columnas = [...definiciones[definiciones.length - 1].matchAll(/old\.(\w+) is distinct from new\.\1/g)].map(
    (m) => m[1],
  );
  if (columnas.length === 0) throw new Error(`el trigger ${nombre} no tiene columnas`);
  return columnas;
}

const COLUMNAS_EVENTO = columnasDelTrigger("leads_evento_cambio");
const COLUMNAS_CRM = columnasDelTrigger("leads_crm_cambio");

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
/** Estado HTTP con que Supabase responde a todo mientras está caído; `null` si responde bien. */
let caido: number | null = null;
let contador = 0;
let microsegundos = 0;

const uuid = () => `22222222-0000-4000-8000-${String(++contador).padStart(12, "0")}`;
const ahoraIso = () => new Date().toISOString();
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
  // Como en PostgreSQL: con nulo no calza ninguna comparación, tampoco `not.in`.
  if (actual === null || actual === undefined) return false;
  if (valor.startsWith("eq.")) return String(actual) === valor.slice(3);
  if (valor.startsWith("neq.")) return String(actual) !== valor.slice(4);
  if (valor.startsWith("in.(")) return valor.slice(4, -1).split(",").includes(String(actual));
  if (valor.startsWith("not.in.(")) return !valor.slice(8, -1).split(",").includes(String(actual));
  if (valor.startsWith("like.")) {
    const patron = valor.slice(5).replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
    return new RegExp(`^${patron}$`).test(String(actual));
  }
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
    if (RESERVADOS.has(columna) || columna.includes(".")) return true; // `citas.estado=…` filtra el incrustado
    if (columna === "or" || columna === "and") return evaluarTermino(fila, `${columna}${valor}`);
    return cumpleFiltro(fila, columna, valor);
  });
}

/** Aplica el `select`, con los incrustados y sus filtros (`correo_eventos.tipo=eq.enviado`). */
function proyectar(fila: Fila, select: string | null, u?: URL): Fila {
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
      continue;
    }
    const filtros = [...(u?.searchParams ?? [])].filter(([clave]) => clave.startsWith(`${nombre}.`));
    salida[nombre] = bd[nombre as keyof typeof bd]
      .filter((f) => f.lead_id === fila.id)
      .filter((f) => filtros.every(([clave, valor]) => cumpleFiltro(f, clave.slice(nombre.length + 1), valor)))
      .map((f) => proyectar(f, columnas));
  }
  return salida;
}

function ordenar(filas: Fila[], orden: string | null): Fila[] {
  if (!orden) return filas;
  const [columna, sentido, nulos] = orden.split(",")[0].split(".");
  const signo = sentido === "desc" ? -1 : 1;
  const lugarNulo = nulos === "nullsfirst" ? -1 : 1;
  return [...filas].sort((a, b) => {
    const x = a[columna] ?? null;
    const y = b[columna] ?? null;
    if (x === null || y === null) return x === y ? 0 : x === null ? lugarNulo : -lugarNulo;
    return (Date.parse(String(x)) - Date.parse(String(y))) * signo;
  });
}

const distinto = (antes: unknown, despues: unknown) => (antes ?? null) !== (despues ?? null);

/** La fila que dejan `leads_evento_alta` y `leads_evento_cambio`. */
function registrarEvento(fila: Fila) {
  bd.lead_eventos.push({
    id: uuid(),
    lead_id: fila.id,
    paso_embudo: fila.paso_embudo ?? null,
    calificacion: fila.calificacion ?? null,
    etapa_venta: fila.etapa_venta ?? null,
    oferta: fila.oferta ?? null,
    correo_secuencia: fila.correo_secuencia ?? null,
    creado_en: ahoraIso(),
  });
}

/** La salida que encolan `leads_crm_alta` y `leads_crm_cambio`. */
function encolarCrm(fila: Fila) {
  nuevaSalida({
    destino: "crm",
    tipo: "upsert_contacto",
    lead_id: fila.id,
    clave: `crm:${String(fila.id)}:${Date.now() * 1000 + ++microsegundos}`,
  });
}

function escribirLead(fila: Fila, cambios: Fila) {
  const antes = { ...fila };
  Object.assign(fila, cambios);
  const cambio = (columnas: string[]) => columnas.some((c) => distinto(antes[c], fila[c]));
  if (cambio(COLUMNAS_EVENTO)) registrarEvento(fila);
  if (cambio(COLUMNAS_CRM)) encolarCrm(fila);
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
    creado_en: ahoraIso(),
    ...entrada,
  });
}

function supabase(metodo: string, u: URL, cuerpo: unknown, prefer: string): Response {
  if (caido !== null) return new Response("caído", { status: caido });
  const ruta = u.pathname.replace("/rest/v1/", "");

  if ((ruta === "rpc/lead_por_email" || ruta === "rpc/lead_correo_por_email") && metodo === "POST") {
    const p = String((cuerpo as Fila).p_email ?? "").toLowerCase();
    return Response.json(bd.leads.filter((l) => String(l.email).toLowerCase() === p).map((l) => ({ ...l })));
  }

  if (!(ruta in bd)) throw new Error(`ruta no modelada: ${metodo} ${ruta}`);
  const tabla = bd[ruta as keyof typeof bd];

  if (metodo === "POST") {
    const entrada = cuerpo as Fila;
    const conflicto = u.searchParams.get("on_conflict");
    const existente = conflicto ? tabla.find((f) => f[conflicto] === entrada[conflicto]) : undefined;
    if (existente) {
      if (prefer.includes("merge-duplicates") && ruta === "leads") escribirLead(existente, entrada);
      else if (!prefer.includes("ignore-duplicates")) return new Response("duplicado", { status: 409 });
      return new Response(null, { status: 201 });
    }
    if (ruta === "salidas") nuevaSalida(entrada);
    else if (ruta === "correo_eventos") tabla.push({ id: uuid(), creado_en: ahoraIso(), ...entrada });
    else if (ruta === "leads") {
      const fila: Fila = { id: uuid(), creado_en: ahoraIso(), oferta: "diagnostico", ...entrada };
      tabla.push(fila);
      registrarEvento(fila);
      encolarCrm(fila);
    } else return new Response("sin permiso", { status: 403 });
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
    const filas = ordenar(
      tabla.filter((f) => cumple(f, u)),
      u.searchParams.get("order"),
    );
    const desde = Number(u.searchParams.get("offset") ?? 0);
    const limite = Number(u.searchParams.get("limit") ?? filas.length);
    return Response.json(filas.slice(desde, desde + limite).map((f) => proyectar(f, u.searchParams.get("select"), u)));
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
// Ambiente y semillas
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
const EVA = idDe(5);
const FEDE = idDe(6);
const HUGO = idDe(8);
const IRIS = idDe(9);

const ALTA_SEMBRADA = "2026-09-01T13:00:00.000Z";

function sembrarLead(n: number, nombre: string, empresa: string, extra: Fila = {}) {
  const fila: Fila = {
    id: idDe(n),
    nombre: `${nombre} Prueba`,
    email: `${nombre.toLowerCase()}@ejemplo.cl`,
    empresa,
    telefono: CELULAR,
    oferta: "diagnostico",
    calificacion: "no_es_momento",
    consentimiento_marketing: true,
    fecha_consentimiento: ALTA_SEMBRADA,
    proceso_principal: "atencion",
    tamano_empresa: "2-10",
    paso_embudo: "agenda",
    etapa_venta: null,
    creado_en: ALTA_SEMBRADA,
    correo_secuencia: "s3",
    correo_estado: null,
    correo_paso: null,
    correo_ultimo_envio: null,
    correo_ultimo_clic: null,
    correo_pausado_en: null,
    boletin_ultimo_envio: null,
    correo_ultima_apertura: null,
    correo_clics: null,
    correo_agendo_desde: null,
    interes: null,
    asistio: null,
    asistio_en: null,
    asistio_aviso_en: null,
    hubspot_sincronizado: true,
    hubspot_intento_en: ALTA_SEMBRADA,
    crm_negocio_id: null,
    ...extra,
  };
  bd.leads.push(fila);
}

/** `s3-e1` a `s3-e6` ya enviados en esos días. */
function sembrarEnviados(id: string, dias: string[]) {
  dias.forEach((dia, i) => {
    const momento = iso(alas13(dia));
    bd.correo_eventos.push({ id: uuid(), lead_id: id, codigo: `s3-e${i + 1}`, tipo: "enviado", en: momento, creado_en: momento });
  });
}

function sembrar() {
  for (const tabla of Object.values(bd)) tabla.length = 0;
  llamadas.length = 0;
  caido = null;
  vi.unstubAllEnvs();
  vi.stubEnv("SUPABASE_URL", SB_URL);
  vi.stubEnv("SUPABASE_SECRET_KEY", SUPABASE_KEY);
  vi.stubEnv("N8N_HMAC_SECRET", N8N_SECRETO);
  vi.stubEnv("BREVO_WEBHOOK_TOKEN", BREVO_TOKEN);
  vi.stubEnv("HUBSPOT_TOKEN", "");
  vi.stubEnv("CRM_PROVEEDOR", "ninguno");
  vi.stubEnv("SITIO_URL", SITIO);
  vi.stubEnv("EMAIL_AVISOS_DUENO", "");
  vi.setSystemTime(alas13("2027-01-04"));

  sembrarLead(1, "Ana", "Empresa Prueba");
  sembrarLead(2, "Beto", "Taller Prueba", { correo_ultimo_envio: iso(alas13("2026-12-21")) });
  sembrarEnviados(BETO, ["2026-10-05", "2026-10-20", "2026-11-04", "2026-11-19", "2026-12-04", "2026-12-21"]);
  sembrarLead(3, "Carla", "Estudio Prueba");
  sembrarLead(4, "Dani", "Oficina Prueba");
  sembrarLead(5, "Eva", "Tienda Prueba", {
    calificacion: "califica",
    correo_secuencia: "s2",
    correo_estado: "terminado",
    correo_ultimo_envio: iso(alas13("2026-12-31")),
  });
  bd.citas.push({ id: uuid(), lead_id: EVA, oferta: "diagnostico", estado: "agendada", inicio: iso(alas13("2026-12-21")) });
  sembrarLead(6, "Fede", "Bodega Prueba", {
    calificacion: "no_es_para_ti",
    correo_secuencia: "s4",
    proceso_principal: null,
  });
  sembrarLead(8, "Hugo", "Agencia Prueba", {
    correo_estado: "pausado",
    correo_pausado_en: iso(alas13("2026-12-21")),
    correo_ultimo_envio: iso(alas13("2026-12-05")),
  });
  sembrarEnviados(HUGO, ["2026-09-21", "2026-10-06", "2026-10-21", "2026-11-05", "2026-11-20", "2026-12-05"]);
  sembrarLead(9, "Iris", "Clínica Prueba", {
    correo_secuencia: "ninguna",
    correo_estado: "baja",
    consentimiento_marketing: false,
  });
  nuevaSalida({ destino: "crm", tipo: "importar_estado_s1", clave: "crm:importar_estado_s1", estado: "hecha" });
}

// ---------------------------------------------------------------------------------------------
// Rutas reales y acciones
// ---------------------------------------------------------------------------------------------

async function rutas() {
  return {
    pendientes: await import("@/app/api/salidas/pendientes/route"),
    hecha: await import("@/app/api/salidas/hecha/route"),
    brevo: await import("@/app/api/email/brevo/route"),
    baja: await import("@/app/api/email/baja/route"),
    lead: await import("@/app/api/lead/route"),
  };
}

const cabeceraFirma = (cuerpo: string, clave = N8N_SECRETO) => ({
  "x-iapro-firma": firmar(crypto, cuerpo, clave, Date.now()),
});

async function postPendientes(clave = N8N_SECRETO) {
  const r = await rutas();
  return r.pendientes.POST(
    new Request("http://localhost/api/salidas/pendientes", { method: "POST", body: "", headers: cabeceraFirma("", clave) }),
  );
}

let envios = 0;
/** P: una pasada a la hora `ms` y la confirmación de cada correo que entregó. */
async function pasada(ms: number) {
  vi.setSystemTime(ms);
  const res = await postPendientes();
  expect(res.status).toBe(200);
  const { salidas } = (await res.json()) as { salidas: SalidaCorreoApp[] };
  const r = await rutas();
  for (const salida of salidas.filter((s) => s.destino === "correo")) {
    const cuerpo = JSON.stringify({ id: salida.id, idExterno: `brevo-${++envios}` });
    const hecha = await r.hecha.POST(
      new Request("http://localhost/api/salidas/hecha", { method: "POST", body: cuerpo, headers: cabeceraFirma(cuerpo) }),
    );
    expect(hecha.status).toBe(200);
  }
}

const salidasSecuencia = (id?: string) =>
  bd.salidas
    .filter((s) => String(s.clave).startsWith(id ? `secuencia:${id}:` : "secuencia:"))
    .sort((a, b) => Date.parse(String(a.creado_en)) - Date.parse(String(b.creado_en)));
const codigoDe = (salida: Fila) => String(salida.clave).split(":")[2];
const codigosDe = (id: string) => salidasSecuencia(id).map(codigoDe);
const fechasDe = (id: string) => salidasSecuencia(id).map((s) => String(s.creado_en).slice(0, 10));
const salidaDe = (id: string, codigo: string) => {
  const salida = bd.salidas.find((s) => s.clave === `secuencia:${id}:${codigo}`);
  expect(salida, `${id}:${codigo}`).toBeDefined();
  return salida as Fila;
};

function mensajeDe(id: string, codigo: string) {
  const salida = salidaDe(id, codigo);
  const armada = { id: salida.id, destino: salida.destino, tipo: salida.tipo, ...(salida.carga as Fila) };
  return mensajeBrevoSalida(armada as unknown as SalidaCorreoApp, "marketing@ejemplo.cl", "respuestas@ejemplo.cl");
}

async function postBrevo(evento: unknown, bearer = BREVO_TOKEN) {
  const r = await rutas();
  return r.brevo.POST(
    new Request("http://localhost/api/email/brevo", {
      method: "POST",
      body: JSON.stringify(evento),
      headers: { authorization: `Bearer ${bearer}` },
    }),
  );
}

/** Brevo(evento, X, código, t, enlace?): con el email y las etiquetas del mensaje que de verdad sale. */
function brevo(evento: string, id: string, codigo: string, enlace?: string) {
  const mensaje = mensajeDe(id, codigo);
  return postBrevo({ event: evento, email: mensaje.to[0].email, tags: mensaje.tags, ts_event: Date.now() / 1000, link: enlace });
}

async function postLead(cuerpo: unknown) {
  const r = await rutas();
  return r.lead.POST(new Request("http://localhost/api/lead", { method: "POST", body: JSON.stringify(cuerpo) }));
}

/** Formulario(X, casilla, t): las dos llamadas de `/empezar`. */
async function formularioDeCarla(casilla: boolean) {
  const email = "carla@ejemplo.cl";
  const contacto = { nombre: "Carla Prueba", email, empresa: "Estudio Prueba", consentimientoMarketing: casilla };
  const primera = await postLead(leadDelContacto(contacto, ahoraIso(), null, "diagnostico"));
  expect(primera.status).toBe(202);
  return postLead(
    leadDeLasPreguntas(
      email,
      { rol: "dueno", tamano: "2-10", proceso: "atencion", plazo: "explorando" },
      "no_es_momento",
      "diagnostico",
    ),
  );
}

const cuerpoPie = (email: string, casilla = true) => ({
  ...leadDelBoletin({ email, aceptaPrivacidad: true, consentimientoMarketing: true }, ahoraIso()),
  consentimientoMarketing: casilla,
});

const enlacesDe = (html: string) => [
  ...new Set([...html.matchAll(/https?:\/\/[^\s"'<>]+/g)].map((m) => m[0].replace(/&amp;/g, "&"))),
];
const unicoEnlace = (html: string, prefijo: string) => {
  const encontrados = enlacesDe(html).filter((u) => u.startsWith(prefijo));
  expect(encontrados, prefijo).toHaveLength(1);
  return encontrados[0];
};
const tokenDe = (url: string) => new URL(url).searchParams.get("t") as string;
const urlDeBaja = (mensaje: ReturnType<typeof mensajeBrevoSalida>) =>
  mensaje.headers["List-Unsubscribe"].replace(/^<|>$/g, "");

const lineas = () =>
  [...logSpy.mock.calls, ...errSpy.mock.calls].map((args) =>
    args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" "),
  );
const limpiarLogs = () => {
  logSpy.mockClear();
  errSpy.mockClear();
};

// ---------------------------------------------------------------------------------------------
// El calendario de la «fase 1»
// ---------------------------------------------------------------------------------------------

interface Paso {
  leads: Fila[];
  llamadas: Llamada[];
  respuesta?: { status: number; cuerpo: unknown };
}

/** Corre la fase 1 completa y guarda, por paso (`P:<día>`, `A1`…), los leads que quedaron y sus llamadas. */
async function fase1() {
  sembrar();
  const pasos = new Map<string, Paso>();
  let gabi = "";
  const idGabi = () => String(bd.leads.find((l) => l.email === "gabi@ejemplo.cl")?.id);

  const acciones: Array<[string, string, () => Promise<Response>]> = [
    ["A1", "2027-01-05T15:00", () => brevo("unsubscribed", CARLA, "s3-e1")],
    ["A2", "2027-01-05T15:05", () => brevo("hard_bounce", DANI, "s3-e1")],
    ["F1", "2027-01-05T16:00", () => brevo("opened", FEDE, "boletin-2027-01")],
    [
      "A3",
      "2027-01-06T15:00",
      () =>
        postBrevo({
          event: "click",
          email: "beto@ejemplo.cl",
          tags: ["s3-e5"],
          ts_event: Date.now() / 1000,
          link: `${SITIO}/agendar?t=prueba`,
        }),
    ],
    ["A4", "2027-01-12T15:00", () => brevo("hard_bounce", CARLA, "s3-e1")],
    ["G1", "2027-01-13T14:00", () => postLead(cuerpoPie("gabi@ejemplo.cl"))],
    ["A5", "2027-01-18T14:00", () => formularioDeCarla(false)],
    ["H1", "2027-01-20T14:00", () => postLead(cuerpoPie("hugo@ejemplo.cl"))],
    ["I0", "2027-01-26T14:00", () => postLead(cuerpoPie("iris@ejemplo.cl", false))],
    ["I1", "2027-01-27T14:00", () => postLead(cuerpoPie("iris@ejemplo.cl"))],
    ["A6", "2027-02-01T14:00", () => formularioDeCarla(true)],
    ["F2", "2027-02-02T15:00", () => brevo("spam", FEDE, "boletin-2027-02")],
    [
      "A7",
      "2027-03-05T15:00",
      () => brevo("click", ANA, "s3-e5", unicoEnlace(mensajeDe(ANA, "s3-e5").htmlContent, `${SITIO}/agendar?t=`)),
    ],
  ];

  const calendario: Array<{ nombre: string; ms: number; correr: () => Promise<Response | void> }> = acciones.map(
    ([nombre, momento, correr]) => ({ nombre, ms: en(momento), correr }),
  );
  for (let ms = alas13("2027-01-04"); ms <= alas13("2027-03-05"); ms += 24 * 3_600_000) {
    calendario.push({ nombre: `P:${iso(ms).slice(0, 10)}`, ms, correr: () => pasada(ms) });
  }

  for (const { nombre, ms, correr } of calendario.sort((a, b) => a.ms - b.ms)) {
    vi.setSystemTime(ms);
    const desde = llamadas.length;
    const res = await correr();
    const respuesta = res ? { status: res.status, cuerpo: (await res.json()) as unknown } : undefined;
    pasos.set(nombre, { leads: structuredClone(bd.leads), llamadas: llamadas.slice(desde), respuesta });
    if (nombre === "G1") gabi = idGabi();
  }

  const paso = (nombre: string) => {
    const p = pasos.get(nombre);
    expect(p, nombre).toBeDefined();
    return p as Paso;
  };
  /** El lead tal como quedó tras ese paso. */
  const tras = (nombre: string, id: string) => paso(nombre).leads.find((l) => l.id === id) as Fila;
  const nombres = [...pasos.keys()];
  return { pasos, paso, tras, nombres, gabi };
}

const leadDe = (id: string) => bd.leads.find((l) => l.id === id) as Fila;
/** Los `PATCH` a `leads` de ese lead, entre las llamadas dadas. */
const patches = (lista: Llamada[], id: string) =>
  lista.filter((l) => l.metodo === "PATCH" && l.url.includes(`/rest/v1/leads?id=eq.${id}`));
const aSupabase = (lista: Llamada[]) => lista.filter((l) => l.url.startsWith(SB_URL));
const eventosDeCorreo = (id: string) => bd.correo_eventos.filter((e) => e.lead_id === id);
const fila = (codigo: string, tipo: string) => expect.objectContaining({ codigo, tipo });
const ENLACE_AGENDAR = `${SITIO}/agendar?t=`;
const conAgenda = (id: string) =>
  salidasSecuencia(id)
    .filter((s) => String((s.carga as Fila).html).includes(ENLACE_AGENDAR))
    .map(codigoDe);

// ---------------------------------------------------------------------------------------------
// Los casos
// ---------------------------------------------------------------------------------------------

it("INT-1 · C1 · S3 cada 15 días y la invitación en el quinto, medidos por el webhook", async () => {
  const f = await fase1();

  expect(codigosDe(ANA)).toEqual(["s3-e1", "s3-e2", "s3-e3", "s3-e4", "s3-e5"]);
  expect(fechasDe(ANA)).toEqual(["2027-01-04", "2027-01-19", "2027-02-03", "2027-02-18", "2027-03-05"]);
  expect(eventosDeCorreo(ANA).filter((e) => e.tipo === "enviado").map((e) => e.codigo)).toEqual(codigosDe(ANA));
  for (const nombre of f.nombres.filter((n) => n !== "A7")) {
    expect(f.tras(nombre, ANA), nombre).toMatchObject({ correo_secuencia: "s3", correo_estado: null });
  }
  const escritos = patches(llamadas, ANA).flatMap((l) => Object.keys(l.cuerpo as Fila));
  expect(escritos).toContain("correo_ultimo_envio");
  expect(escritos).not.toContain("correo_paso");

  expect(f.paso("A7").respuesta?.status).toBe(200);
  expect(eventosDeCorreo(ANA)).toContainEqual(fila("s3-e5", "clic"));
  expect(leadDe(ANA)).toMatchObject({
    correo_clics: 1,
    correo_ultimo_clic: "2027-03-05T15:00:00.000Z",
    interes: "caliente",
  });
});

it("INT-1 · C2 · quien termina S2 entra a S3 por el quincenal", async () => {
  sembrar();
  await pasada(alas13("2027-01-04"));

  expect(leadDe(EVA).correo_secuencia).toBe("s3");
  expect(bd.lead_eventos.filter((e) => e.lead_id === EVA && e.correo_secuencia === "s3")).toHaveLength(1);
  expect(salidasSecuencia(EVA).map((s) => s.clave)).toEqual([`secuencia:${EVA}:s3-e1`]);
  const carga = salidasSecuencia(EVA)[0].carga as Fila;
  expect(String(carga.html)).toContain("/email/baja?t=");
  expect(String(carga.html)).not.toContain("/agendar");
  expect(String(carga.texto)).not.toContain("/agendar");
});

it("INT-1 · C3 · la pausa a los 90 días y el clic de Brevo que la reactiva", async () => {
  const f = await fase1();

  expect(patches(f.paso("P:2027-01-04").llamadas, BETO).map((l) => l.cuerpo)).toEqual([
    { correo_estado: "pausado", correo_pausado_en: "2027-01-04T13:00:00.000Z" },
  ]);
  const antesDelClic = salidasSecuencia(BETO).filter((s) => Date.parse(String(s.creado_en)) <= alas13("2027-01-07"));
  expect(antesDelClic).toEqual([]);

  expect(f.paso("A3").respuesta?.status).toBe(200);
  expect(eventosDeCorreo(BETO)).toContainEqual(fila("s3-e5", "clic"));
  expect(f.tras("A3", BETO).correo_ultimo_clic).toBe("2027-01-06T15:00:00.000Z");
  expect(f.tras("P:2027-01-07", BETO).correo_estado).toBe("activo");

  expect(codigosDe(BETO)).toEqual(["s3-e7", "s3-e8", "s3-e9", "s3-e10"]);
  expect(fechasDe(BETO)).toEqual(["2027-01-08", "2027-01-25", "2027-02-09", "2027-02-24"]);
  expect(conAgenda(BETO)).toEqual(["s3-e9"]);
  for (const nombre of f.nombres.slice(f.nombres.indexOf("P:2027-01-07"))) {
    expect(f.tras(nombre, BETO).correo_estado, nombre).not.toBe("pausado");
  }
});

it("INT-1 · C4 · la baja de Brevo manda y solo la casilla marcada otra vez la levanta", async () => {
  const f = await fase1();

  expect(f.paso("A1").respuesta?.status).toBe(200);
  expect(eventosDeCorreo(CARLA)).toContainEqual(fila("s3-e1", "baja"));
  expect(f.tras("A1", CARLA)).toMatchObject({ correo_estado: "baja", consentimiento_marketing: false });
  expect(f.tras("P:2027-01-06", CARLA).correo_secuencia).toBe("ninguna");
  // El historial copia el segmento en cada cambio: se mira la fila que dejó esa pasada.
  expect(bd.lead_eventos).toContainEqual(
    expect.objectContaining({ lead_id: CARLA, correo_secuencia: "ninguna", creado_en: "2027-01-06T13:00:00.000Z" }),
  );

  const durante = salidasSecuencia(CARLA).filter((s) => {
    const creada = Date.parse(String(s.creado_en));
    return creada > en("2027-01-05T15:00") && creada < alas13("2027-02-02");
  });
  expect(durante).toEqual([]);

  const deA5 = f
    .paso("A5")
    .llamadas.filter((l) => l.metodo !== "GET" && new URL(l.url).pathname === "/rest/v1/leads")
    .map((l) => l.cuerpo as Fila);
  expect(deA5.filter((c) => "paso_embudo" in c)).toHaveLength(2);
  expect(deA5.flatMap((c) => Object.keys(c)).filter((k) => k.startsWith("correo_"))).toEqual([]);
  expect(f.tras("P:2027-01-19", CARLA)).toMatchObject({
    correo_estado: "baja",
    correo_secuencia: "ninguna",
    consentimiento_marketing: false,
  });

  expect(f.tras("P:2027-02-02", CARLA)).toMatchObject({
    correo_estado: null,
    correo_secuencia: "s3",
    consentimiento_marketing: true,
    fecha_consentimiento: "2027-02-01T14:00:00.000Z",
  });
  expect(salidaDe(CARLA, "s3-e2").creado_en).toBe("2027-02-02T13:00:00.000Z");
  expect(codigosDe(CARLA)).toEqual(["s3-e1", "s3-e2", "s3-e3", "s3-e4"]);
  expect(fechasDe(CARLA)).toEqual(["2027-01-04", "2027-02-02", "2027-02-17", "2027-03-04"]);
});

it("INT-1 · C5 · el rebote duro de un correo de S3 saca a quien no está activo", async () => {
  const f = await fase1();

  expect(f.paso("A2").respuesta?.status).toBe(200);
  const [patch, ...otros] = patches(f.paso("A2").llamadas, DANI);
  expect(otros).toEqual([]);
  expect(patch?.cuerpo).toEqual({ correo_estado: "rebote" });
  const url = decodeURIComponent(patch.url);
  expect(url).toContain(`id=eq.${DANI}`);
  expect(url).toContain("correo_secuencia=eq.s3");
  expect(url).not.toContain("correo_estado=eq.activo");
  expect(leadDe(DANI)).toMatchObject({ correo_estado: "rebote", consentimiento_marketing: true });
  expect(codigosDe(DANI)).toEqual(["s3-e1"]);

  expect(f.paso("A4").respuesta?.status).toBe(200);
  expect(patches(f.paso("A4").llamadas, CARLA)).toHaveLength(1);
  expect(f.tras("A4", CARLA)).toMatchObject({ correo_estado: "baja", consentimiento_marketing: false });
});

it("INT-1 · C6 · el alta del pie entra a s4 y recibe un boletín al mes", async () => {
  const f = await fase1();

  expect(f.paso("G1").respuesta).toEqual({
    status: 202,
    cuerpo: expect.objectContaining({ ok: true, guardadoEnSupabase: true }),
  });
  const [primera] = aSupabase(f.paso("G1").llamadas);
  expect(primera).toEqual({
    metodo: "POST",
    url: `${SB_URL}/rest/v1/rpc/lead_por_email`,
    cuerpo: { p_email: "gabi@ejemplo.cl" },
  });
  const alta = f.tras("G1", f.gabi);
  expect(alta).toMatchObject({
    calificacion: "no_es_para_ti",
    correo_secuencia: "s4",
    paso_embudo: "contacto",
    consentimiento_marketing: true,
    fecha_consentimiento: "2027-01-13T14:00:00.000Z",
  });
  for (const columna of ["correo_estado", "telefono", "nombre", "empresa", "rol", "proceso_principal"]) {
    expect(alta[columna] ?? null, columna).toBeNull();
  }
  expect(bd.lead_eventos.filter((e) => e.lead_id === f.gabi)).toEqual([
    expect.objectContaining({ correo_secuencia: "s4", calificacion: "no_es_para_ti" }),
  ]);

  expect(patches(llamadas, f.gabi).filter((l) => "correo_secuencia" in (l.cuerpo as Fila))).toEqual([]);
  expect(codigosDe(f.gabi)).toEqual(["boletin-2027-01", "boletin-2027-02", "boletin-2027-03"]);
  expect(fechasDe(f.gabi)).toEqual(["2027-01-14", "2027-02-01", "2027-03-01"]);
  for (const salida of salidasSecuencia(f.gabi)) {
    const dia = String(salida.creado_en).slice(0, 10);
    expect(f.tras(`P:${dia}`, f.gabi).boletin_ultimo_envio).toBe(salida.creado_en);
  }
});

it("INT-1 · C7 · S4 recibe el boletín y la queja de Brevo lo apaga", async () => {
  const f = await fase1();

  expect(codigosDe(FEDE)).toEqual(["boletin-2027-01", "boletin-2027-02"]);
  expect(fechasDe(FEDE)).toEqual(["2027-01-04", "2027-02-01"]);

  expect(f.paso("F1").respuesta?.status).toBe(200);
  expect(eventosDeCorreo(FEDE)).toContainEqual(fila("boletin-2027-01", "apertura"));
  expect(f.tras("F1", FEDE)).toMatchObject({
    correo_ultima_apertura: "2027-01-05T16:00:00.000Z",
    correo_clics: null,
    interes: null,
  });

  expect(f.paso("F2").respuesta?.status).toBe(200);
  expect(eventosDeCorreo(FEDE)).toContainEqual(fila("boletin-2027-02", "queja"));
  expect(f.tras("F2", FEDE)).toMatchObject({ correo_estado: "queja", consentimiento_marketing: false });
  expect(f.tras("P:2027-02-03", FEDE)).toMatchObject({ correo_secuencia: "ninguna", correo_estado: "queja" });
});

it("INT-1 · C8 · quien ya está en S3 y se suscribe desde el pie sigue en S3", async () => {
  const f = await fase1();

  for (const nombre of f.nombres.slice(0, f.nombres.indexOf("H1"))) {
    expect(patches(f.paso(nombre).llamadas, HUGO), nombre).toEqual([]);
  }
  expect(salidasSecuencia(HUGO).filter((s) => Date.parse(String(s.creado_en)) <= alas13("2027-01-21"))).toEqual([]);

  const h1 = f.paso("H1");
  expect(h1.respuesta?.status).toBe(202);
  expect(patches(h1.llamadas, HUGO).map((l) => l.cuerpo)).toEqual([
    { consentimiento_marketing: true, fecha_consentimiento: "2027-01-20T14:00:00.000Z" },
  ]);
  expect(h1.llamadas.filter((l) => l.metodo === "POST" && new URL(l.url).pathname === "/rest/v1/leads")).toEqual([]);
  expect(f.tras("H1", HUGO)).toMatchObject({ calificacion: "no_es_momento", correo_secuencia: "s3", paso_embudo: "agenda" });

  expect(patches(f.paso("P:2027-01-21").llamadas, HUGO).map((l) => l.cuerpo)).toEqual([{ correo_estado: "activo" }]);
  expect(codigosDe(HUGO)).toEqual(["s3-e7", "s3-e8", "s3-e9"]);
  expect(fechasDe(HUGO)).toEqual(["2027-01-22", "2027-02-08", "2027-02-23"]);
  expect(conAgenda(HUGO)).toEqual(["s3-e9"]);
});

it("INT-1 · C9 · quien está en baja vuelve desde el pie solo con la casilla y a su segmento", async () => {
  const f = await fase1();

  expect(f.paso("I0").respuesta?.status).toBe(400);
  expect(aSupabase(f.paso("I0").llamadas)).toEqual([]);
  expect(f.tras("P:2027-01-26", IRIS)).toMatchObject({
    correo_estado: "baja",
    correo_secuencia: "ninguna",
    consentimiento_marketing: false,
  });
  expect(salidasSecuencia(IRIS).filter((s) => Date.parse(String(s.creado_en)) < alas13("2027-01-28"))).toEqual([]);

  expect(f.paso("I1").respuesta?.status).toBe(202);
  expect(patches(f.paso("I1").llamadas, IRIS).map((l) => l.cuerpo)).toEqual([
    { consentimiento_marketing: true, fecha_consentimiento: "2027-01-27T14:00:00.000Z" },
  ]);
  expect(patches(f.paso("P:2027-01-28").llamadas, IRIS).map((l) => l.cuerpo)).toContainEqual({
    correo_secuencia: "s3",
    correo_estado: null,
  });
  expect(codigosDe(IRIS)).toEqual(["s3-e1", "s3-e2", "s3-e3"]);
  expect(fechasDe(IRIS)).toEqual(["2027-01-28", "2027-02-12", "2027-03-01"]);
  expect(leadDe(IRIS).calificacion).toBe("no_es_momento");
});

it("INT-1 · C10 · S3 y el boletín salen armados para Brevo con la etiqueta que el webhook reconoce", async () => {
  const f = await fase1();
  const emails: Record<string, string> = { [ANA]: "ana@ejemplo.cl", [FEDE]: "fede@ejemplo.cl", [f.gabi]: "gabi@ejemplo.cl" };
  const mensajes = [ANA, f.gabi, FEDE].flatMap((id) =>
    codigosDe(id).map((codigo) => ({ id, codigo, mensaje: mensajeDe(id, codigo) })),
  );
  expect(mensajes).toHaveLength(10);

  for (const { id, codigo, mensaje } of mensajes) {
    expect(mensaje.to[0].email).toBe(emails[id]);
    expect(mensaje.tags).toEqual([codigo]);
    expect(codigoCorreoDelEvento({ tags: mensaje.tags })).toBe(codigo);
    expect(mensaje.headers["List-Unsubscribe"]).toContain(`${SITIO}/api/email/baja?t=`);
    expect(mensaje.headers).toHaveProperty("List-Unsubscribe-Post");
    expect(JSON.stringify(mensaje)).not.toMatch(/56900000000|telefono|undefined/);
  }
  expect(JSON.stringify(bd.salidas.map((s) => s.carga))).not.toMatch(/56900000000|telefono|undefined/);

  const deAna = (codigo: string) => mensajeDe(ANA, codigo);
  for (let q = 1; q <= 4; q++) {
    const mensaje = deAna(`s3-e${q}`);
    for (const cuerpo of [mensaje.htmlContent, mensaje.textContent]) {
      expect(cuerpo).not.toContain("/agendar");
      expect(cuerpo).toContain("Recibes esto porque pediste ideas y casos de automatización. Te das de baja en un clic abajo.");
    }
    const esperado = armarQuincenalS3(contenidoS3(q - 1, "atencion"), {
      nombre: "Ana",
      empresa: "Empresa Prueba",
      proceso: "atencion",
      tamano: "2-10",
      enlaceAgenda: `${SITIO}/x`,
      enlaceBaja: unicoEnlace(mensaje.htmlContent, `${SITIO}/email/baja?t=`),
      enlacePrivacidad: `${SITIO}/legal/privacidad`,
    });
    expect(mensaje.htmlContent).toBe(esperado.html);
  }

  const invitacion = deAna("s3-e5");
  expect(invitacion.subject).toBe("Ana, ¿lo vemos juntos en 30 minutos?");
  const agenda = new URL(unicoEnlace(invitacion.htmlContent, `${SITIO}/agendar?t=`)).searchParams;
  expect([agenda.get("utm_source"), agenda.get("utm_medium"), agenda.get("utm_content")]).toEqual(["email", "s3", "s3-e5"]);

  const meses: Record<string, string> = { "01": "enero", "02": "febrero", "03": "marzo" };
  for (const { codigo, mensaje } of mensajes.filter((m) => m.id !== ANA)) {
    expect(mensaje.subject).toBe(`Una idea de automatización para tu pyme · ${meses[codigo.slice(-2)]}`);
    for (const cuerpo of [mensaje.htmlContent, mensaje.textContent]) {
      expect(cuerpo).not.toMatch(/\/agendar|Elegir|agendar/);
      expect(cuerpo).toContain("Recibes esto porque pediste ideas y casos de automatización. Te das de baja en un clic abajo.");
    }
  }
  const sinSaludoNiEnlaces = (texto: string) => texto.split("\n").slice(1).join("\n").replace(/https:\/\/\S+/g, "");
  for (const codigo of ["boletin-2027-01", "boletin-2027-02"]) {
    const deGabi = mensajeDe(f.gabi, codigo);
    const deFede = mensajeDe(FEDE, codigo);
    expect(deGabi.textContent.startsWith("Hola:")).toBe(true);
    expect(deFede.textContent.startsWith("Hola Fede:")).toBe(true);
    expect(deGabi.subject).toBe(deFede.subject);
    expect(sinSaludoNiEnlaces(deGabi.textContent)).toBe(sinSaludoNiEnlaces(deFede.textContent));
  }

  expect(llamadas.length).toBeGreaterThan(0);
  expect(llamadas.filter((l) => /@|%40/.test(l.url))).toEqual([]);
});

/** «El estado tras C1»: la fase 1 completa, con los mensajes de Ana a mano. */
const agendarDe = (codigo: string) => tokenDe(unicoEnlace(mensajeDe(ANA, codigo).htmlContent, `${SITIO}/agendar?t=`));
const deps = () => ({ token: undefined, secreto: N8N_SECRETO, supabase: { url: SB_URL, key: SUPABASE_KEY } });

it("INT-1 · C11 · el botón de la invitación lleva a la agenda y la baja del correo saca de S3 y de S4", async () => {
  const f = await fase1();
  const invitacion = mensajeDe(ANA, "s3-e5");
  const boletin = mensajeDe(f.gabi, "boletin-2027-03");

  expect(await leadDelToken(agendarDe("s3-e5"), deps())).toEqual({
    ok: true,
    nombre: "Ana Prueba",
    email: "ana@ejemplo.cl",
    oferta: "diagnostico",
  });

  const r = await rutas();
  for (const [ms, mensaje, id, codigo] of [
    [en("2027-03-05T16:00"), invitacion, ANA, "s3"],
    [en("2027-03-05T16:30"), boletin, f.gabi, "s4"],
  ] as const) {
    vi.setSystemTime(ms);
    const desde = llamadas.length;
    const res = await r.baja.POST(new Request(urlDeBaja(mensaje), { method: "POST" }));
    expect(res.status).toBe(200);
    expect(leadDe(id)).toMatchObject({ correo_estado: "baja", consentimiento_marketing: false });
    const escritas = llamadas
      .slice(desde)
      .filter((l) => l.metodo === "POST" && l.url.endsWith("/rest/v1/correo_eventos"))
      .map((l) => l.cuerpo);
    expect(escritas).toEqual([{ lead_id: id, codigo, tipo: "baja" }]);
  }

  for (let ms = alas13("2027-03-08"); ms <= alas13("2027-03-12"); ms += 24 * 3_600_000) await pasada(ms);
  expect(codigosDe(ANA)).toEqual(["s3-e1", "s3-e2", "s3-e3", "s3-e4", "s3-e5"]);
  expect(codigosDe(f.gabi)).toEqual(["boletin-2027-01", "boletin-2027-02", "boletin-2027-03"]);
  expect(leadDe(ANA).correo_secuencia).toBe("ninguna");
  expect(leadDe(f.gabi).correo_secuencia).toBe("ninguna");

  const mensajes = [ANA, f.gabi].flatMap((id) => codigosDe(id).map((codigo) => mensajeDe(id, codigo)));
  const urls = mensajes.flatMap((m) => [...enlacesDe(m.htmlContent), ...enlacesDe(m.textContent), urlDeBaja(m)]);
  expect(urls.length).toBeGreaterThan(0);
  for (const url of urls) expect(url.replace(/([?&]t=)[^&]*/, "$1")).not.toMatch(/@|%40|Ana|gabi/);
});

it("INT-1 · C12 · cada token, cada firma y el campo trampa abren solo su puerta", async () => {
  await fase1();
  vi.setSystemTime(en("2027-03-05T16:00"));
  const mensaje = mensajeDe(ANA, "s3-e4");
  const tAgendar = agendarDe("s3-e5");
  const tBaja = tokenDe(urlDeBaja(mensaje));
  // Gemelo de presencia: los dos tokens son buenos para su uso, así que lo que se rechaza abajo es el cruce.
  expect(leerToken(tAgendar, "agendar", N8N_SECRETO)).toBe(ANA);
  expect(leerToken(tBaja, "baja", N8N_SECRETO)).toBe(ANA);
  const antes = JSON.stringify(bd);
  const r = await rutas();

  const clic = { event: "unsubscribed", email: "ana@ejemplo.cl", tags: ["s3-e5"], ts_event: Date.now() / 1000 };
  expect((await postBrevo(clic, "otro-token")).status).toBe(401);
  const baja = await r.baja.POST(
    new Request(`http://localhost/api/email/baja?t=${encodeURIComponent(tAgendar)}`, { method: "POST" }),
  );
  expect(baja.status).toBe(400);
  expect(await leadDelToken(tBaja, deps())).toEqual({ ok: false });

  let desde = llamadas.length;
  expect((await postPendientes("otra-clave")).status).toBe(401);
  expect(aSupabase(llamadas.slice(desde))).toEqual([]);

  desde = llamadas.length;
  const trampa = await postLead({ ...cuerpoPie("otro@ejemplo.cl"), website: "x" });
  expect(trampa.status).toBe(200);
  expect(await trampa.json()).toEqual({ ok: true });
  expect(aSupabase(llamadas.slice(desde))).toEqual([]);
  expect(bd.leads.filter((l) => l.email === "otro@ejemplo.cl")).toEqual([]);

  expect(JSON.stringify(bd)).toBe(antes);
  expect(leadDe(ANA)).toMatchObject({ consentimiento_marketing: true, correo_estado: null });
});

it("INT-1 · C13 · con Supabase caído no se marca, no se duplica y nadie se queda esperando", async () => {
  sembrar();
  limpiarLogs();
  const sembrados = bd.correo_eventos.length;

  caido = 500;
  vi.setSystemTime(alas13("2027-01-04"));
  expect((await postPendientes()).status).toBe(502);
  expect(salidasSecuencia()).toEqual([]);
  expect(bd.correo_eventos).toHaveLength(sembrados);

  caido = null;
  await pasada(en("2027-01-04T13:10"));
  expect(salidasSecuencia(ANA).map((s) => s.clave)).toEqual([`secuencia:${ANA}:s3-e1`]);
  expect(salidasSecuencia(FEDE).map((s) => s.clave)).toEqual([`secuencia:${FEDE}:boletin-2027-01`]);

  caido = 503;
  vi.setSystemTime(en("2027-01-05T15:00"));
  expect((await brevo("unsubscribed", CARLA, "s3-e1")).status).toBe(502);
  expect(leadDe(CARLA).consentimiento_marketing).toBe(true);

  caido = null;
  expect((await brevo("unsubscribed", CARLA, "s3-e1")).status).toBe(200);
  expect(leadDe(CARLA)).toMatchObject({ correo_estado: "baja", consentimiento_marketing: false });

  caido = 500;
  vi.setSystemTime(en("2027-01-04T15:30"));
  const desde = llamadas.length;
  const alta = await postLead(cuerpoPie("hana@ejemplo.cl"));
  expect(alta.status).toBe(202);
  expect(await alta.json()).toMatchObject({ ok: true, guardadoEnSupabase: false });
  expect(llamadas.slice(desde).length).toBeGreaterThan(0);
  expect(llamadas.slice(desde).filter((l) => l.metodo === "POST" && new URL(l.url).pathname === "/rest/v1/leads")).toEqual([]);
  expect(bd.leads.filter((l) => l.email === "hana@ejemplo.cl")).toEqual([]);
  expect(errSpy.mock.calls.map((c) => String(c[0])).filter((l) => l.includes('"evento":"lead_supabase_fallido"'))).toHaveLength(1);

  const registro = lineas();
  expect(registro.length).toBeGreaterThan(0);
  for (const linea of registro) {
    for (const dato of ["Ana Prueba", CELULAR, N8N_SECRETO, BREVO_TOKEN, SUPABASE_KEY]) expect(linea).not.toContain(dato);
    const esRespaldo = /"evento":"(lead_supabase_fallido|lead_sin_hubspot)"/.test(linea) && linea.includes("hana@ejemplo.cl");
    if (!esRespaldo) expect(linea).not.toContain("@ejemplo.cl");
  }
});

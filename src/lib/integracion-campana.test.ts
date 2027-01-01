import * as crypto from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { armarCorreoS1 } from "@/content/email-s1";
import { leadDelToken } from "@/lib/email/rutas";
import { leerToken } from "@/lib/email/token";
import { PROCESOS, TAMANOS } from "@/lib/lead";
import { firmar, mensajeBrevoSalida } from "../../n8n/codigo/salidas.mjs";

// INT-1 · integración de la tanda A de la campaña: la importación del estado de S1, el segmento, S1 y SE, la copia al
// CRM y la vuelta de aperturas, clics y bajas, por las rutas reales. Supabase es un modelo en memoria (de la API, de la
// RPC y de los dos triggers de `leads`, con sus columnas leídas de la migración) y HubSpot, `fetch`, el reloj y el
// logger son dobles: nunca red real. Los secretos se generan en cada corrida y los datos son inventados.

const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");

const MIGRACION_CAMPANA = "supabase/migrations/20261230120000_campana_segmentos.sql";
const MIGRACION_ANTERIOR = "supabase/migrations/20261214120000_embudo_escritura.sql";

const SB_URL = "https://abcdefghijklmnopqrst.supabase.co";
const HS_URL = "https://api.hubapi.com";
const SITIO = "https://sitio-prueba.cl";
const secreto = () => crypto.randomBytes(24).toString("base64url");
const HUBSPOT_TOKEN = secreto();
const N8N_SECRETO = secreto();
const BREVO_TOKEN = secreto();
const SUPABASE_KEY = `sb_secret_${secreto()}`;

const MINUTO = 60_000;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;
/** Martes 29-dic-2026, 10:00 en Chile. */
const AHORA = Date.parse("2026-12-29T13:00:00.000Z");
const iso = (ms: number) => new Date(ms).toISOString();
const hace = (ms: number) => iso(AHORA - ms);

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

function columnasDelTrigger(ruta: string, nombre: string): string[] {
  const sql = leer(ruta);
  const definiciones = sql.match(new RegExp(`create trigger ${nombre}\\b[\\s\\S]*?execute function`, "g"));
  if (!definiciones) throw new Error(`${ruta} no define el trigger ${nombre}`);
  const columnas = [...definiciones[definiciones.length - 1].matchAll(/old\.(\w+) is distinct from new\.\1/g)].map((m) => m[1]);
  if (columnas.length === 0) throw new Error(`el trigger ${nombre} de ${ruta} no tiene columnas`);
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
let conMigracion = true;
let supabaseCaido = false;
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

/** Escribe en `leads` y simula los triggers `leads_crm_cambio` y `leads_evento_cambio` de la migración vigente. */
function escribirLead(fila: Fila, cambios: Fila) {
  const antes = { ...fila };
  Object.assign(fila, cambios);
  const migracion = conMigracion ? MIGRACION_CAMPANA : MIGRACION_ANTERIOR;
  const cambio = (columnas: string[]) => columnas.some((c) => distinto(antes[c], fila[c]));
  const ahora = new Date().toISOString();
  if (cambio(columnasDelTrigger(migracion, "leads_evento_cambio"))) {
    bd.lead_eventos.push({
      id: uuid(),
      lead_id: fila.id,
      paso_embudo: fila.paso_embudo ?? null,
      calificacion: fila.calificacion ?? null,
      etapa_venta: fila.etapa_venta ?? null,
      oferta: fila.oferta ?? null,
      ...(conMigracion ? { correo_secuencia: fila.correo_secuencia ?? null } : {}),
      creado_en: ahora,
    });
  }
  if (cambio(columnasDelTrigger(migracion, "leads_crm_cambio"))) {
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

/** Lo que hace `importar_estado_s1` (RF-61 · C3): copia por email sin pisar ningún estado de correo. */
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

/** Sin la migración, PostgREST rechaza con 42703 lo que nombre una columna nueva (en `select`, filtro o cuerpo). */
function columnaQueNoExiste(tabla: string, u: URL, cuerpo: unknown): string | null {
  if (conMigracion) return null;
  const consulta = decodeURIComponent(u.search);
  const claves = tabla === "leads" && cuerpo ? Object.keys(cuerpo as Fila) : [];
  const deLeads = columnasNuevas("leads").find((c) => new RegExp(`\\b${c}\\b`).test(consulta) || claves.includes(c));
  if (deLeads) return `leads.${deLeads}`;
  for (const columna of columnasNuevas("lead_eventos")) {
    const incrustada = new RegExp(`lead_eventos\\([^)]*\\b${columna}\\b`).test(consulta);
    if (incrustada || (tabla === "lead_eventos" && consulta.includes(columna))) return `lead_eventos.${columna}`;
  }
  return null;
}

function supabase(metodo: string, u: URL, cuerpo: unknown, prefer: string): Response {
  if (supabaseCaido) return new Response("caído", { status: 500 });
  const ruta = u.pathname.replace("/rest/v1/", "");

  if (ruta === "rpc/lead_correo_por_email" && metodo === "POST") {
    const p = String((cuerpo as Fila).p_email ?? "").toLowerCase();
    return Response.json(bd.leads.filter((l) => String(l.email).toLowerCase() === p).map((l) => ({ ...l })));
  }
  if (ruta === "rpc/importar_estado_s1" && metodo === "POST") {
    if (!conMigracion) return Response.json({ code: "PGRST202", message: "no existe la función" }, { status: 404 });
    return Response.json(importarEstadoS1((cuerpo as { p_filas: Fila[] }).p_filas));
  }

  if (!(ruta in bd)) throw new Error(`ruta no modelada: ${metodo} ${ruta}`);
  const tabla = bd[ruta as keyof typeof bd];

  const falta = columnaQueNoExiste(ruta, u, cuerpo);
  if (falta) return Response.json({ code: "42703", message: `column ${falta} does not exist` }, { status: 400 });

  if (metodo === "POST") {
    const entrada = cuerpo as Fila;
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
// HubSpot simulado: el estado que dejó el motor viejo y un upsert que rechaza lo que no es opción
// ---------------------------------------------------------------------------------------------

const OPCIONES: Record<string, readonly string[]> = {
  iapro_email_secuencia: ["s1", "s2", "s3", "s4", "ninguna"],
  iapro_email_estado: ["activo", "terminado", "agendo", "baja", "rebote", "queja", "pausado"],
  iapro_interes: ["frio", "tibio", "caliente"],
  iapro_email_paso: ["0", "1", "2", "3", "4", "5", "6", "7"],
};

interface Upsert {
  email: string;
  props: Record<string, string>;
  /** `correo_secuencia` que el lead tenía en Supabase cuando llegó el upsert. */
  secuencia: unknown;
}
const upserts: Upsert[] = [];
const rechazos: string[] = [];

const contactoS1 = (id: string, email: string, paso: string, estado: string, ultimoEnvio: string, extra: Fila = {}) => ({
  id,
  properties: {
    hs_object_id: id,
    email,
    iapro_email_secuencia: "s1",
    iapro_email_paso: paso,
    iapro_email_estado: estado,
    iapro_email_ultimo_envio: ultimoEnvio,
    iapro_email_clics: "0",
    iapro_interes: "frio",
    ...extra,
  },
});

const APERTURA_BETO = hace(2 * DIA);
const contactosHubspot = () => [
  contactoS1("102", "beto@ejemplo.cl", "3", "activo", hace(2 * DIA + HORA), {
    iapro_email_ultima_apertura: APERTURA_BETO,
    iapro_email_ultimo_clic: hace(2 * DIA),
    iapro_email_clics: "1",
    iapro_interes: "tibio",
  }),
  contactoS1("106", "felipe@ejemplo.cl", "3", "activo", hace(4 * DIA)),
  contactoS1("108", "ivan@ejemplo.cl", "2", "activo", hace(DIA)),
  contactoS1("111", "olga@ejemplo.cl", "7", "terminado", hace(DIA)),
  contactoS1("110", "zoe@ejemplo.cl", "5", "activo", hace(3 * DIA)),
];

function hubspot(metodo: string, u: URL, cuerpo: unknown): Response {
  if (metodo === "POST" && u.pathname === "/crm/v3/objects/contacts/search") {
    return Response.json({ results: contactosHubspot() });
  }
  if (metodo === "POST" && u.pathname === "/crm/v3/objects/contacts/batch/upsert") {
    const { inputs } = cuerpo as { inputs: Array<{ id: string; properties: Record<string, string> }> };
    const invalida = inputs
      .flatMap((i) => Object.entries(i.properties))
      .find(([clave, valor]) => OPCIONES[clave] && !OPCIONES[clave].includes(valor));
    if (invalida) {
      rechazos.push(`${invalida[0]}=${invalida[1]}`);
      return Response.json({ message: "valor que no es opción" }, { status: 400 });
    }
    for (const i of inputs) {
      const lead = bd.leads.find((l) => l.email === i.id);
      upserts.push({ email: i.id, props: i.properties, secuencia: lead?.correo_secuencia ?? null });
    }
    return Response.json({ status: "COMPLETE" });
  }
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
    if (url.startsWith(`${HS_URL}/`)) return hubspot(metodo, new URL(url), cuerpo);
    throw new Error(`llamada a un host no simulado: ${url}`);
  } catch (e) {
    fallosDelModelo.push(e instanceof Error ? e.message : String(e));
    throw e;
  }
}

// ---------------------------------------------------------------------------------------------
// Ambiente, semillas y rutas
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
const FELIPE = idDe(6);
const GLORIA = idDe(7);
const IVAN = idDe(8);
const HUGO = idDe(9);
const OLGA = idDe(10);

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

function sembrarLead(n: number, nombre: string, calificacion: string, antiguedad: number, extra: Fila = {}) {
  const creado = hace(antiguedad);
  const fila: Fila = {
    id: idDe(n),
    nombre: `${nombre} Prueba`,
    email: `${nombre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")}@ejemplo.cl`,
    oferta: "diagnostico",
    calificacion,
    consentimiento_marketing: true,
    proceso_principal: PROCESOS[0],
    tamano_empresa: TAMANOS[0],
    paso_embudo: "agenda",
    etapa_venta: null,
    telefono: null,
    empresa: null,
    crm_negocio_id: null,
    hubspot_sincronizado: true,
    hubspot_intento_en: creado,
    creado_en: creado,
    ...Object.fromEntries(COLUMNAS_CORREO_PREVIAS.map((c) => [c, null])),
    ...(conMigracion ? Object.fromEntries(columnasNuevas("leads").map((c) => [c, null])) : {}),
    ...extra,
  };
  bd.leads.push(fila);
  bd.lead_eventos.push({
    id: uuid(),
    lead_id: fila.id,
    oferta: fila.oferta,
    paso_embudo: fila.paso_embudo,
    calificacion: fila.calificacion,
    ...(conMigracion ? { correo_secuencia: null } : {}),
    creado_en: creado,
  });
}

function sembrar(migracion = true) {
  for (const tabla of Object.values(bd)) tabla.length = 0;
  llamadas.length = 0;
  upserts.length = 0;
  rechazos.length = 0;
  conMigracion = migracion;
  supabaseCaido = false;
  vi.unstubAllEnvs();
  vi.stubEnv("SUPABASE_URL", SB_URL);
  vi.stubEnv("SUPABASE_SECRET_KEY", SUPABASE_KEY);
  vi.stubEnv("N8N_HMAC_SECRET", N8N_SECRETO);
  vi.stubEnv("BREVO_WEBHOOK_TOKEN", BREVO_TOKEN);
  vi.stubEnv("HUBSPOT_TOKEN", HUBSPOT_TOKEN);
  vi.stubEnv("CRM_PROVEEDOR", "hubspot");
  vi.stubEnv("SITIO_URL", SITIO);
  vi.setSystemTime(AHORA);

  sembrarLead(1, "Ana", "califica", 3 * HORA, { telefono: "+56900000000" });
  sembrarLead(2, "Beto", "califica", 20 * DIA);
  sembrarLead(3, "Carla", "no_es_momento", DIA);
  sembrarLead(4, "Dani", "no_es_para_ti", DIA);
  sembrarLead(5, "Eva", "califica", 3 * HORA, { consentimiento_marketing: false });
  sembrarLead(6, "Felipe", "califica", 10 * DIA);
  bd.citas.push({ id: uuid(), lead_id: FELIPE, estado: "agendada", inicio: iso(AHORA + 2 * DIA) });
  sembrarLead(7, "Gloria", "califica", 3 * HORA, { oferta: "escritura" });
  sembrarLead(8, "Iván", "califica", 4 * DIA);
  sembrarLead(9, "Hugo", "califica", 30 * DIA);
  sembrarLead(10, "Olga", "califica", 40 * DIA);
  if (migracion) nuevaSalida({ destino: "crm", tipo: "importar_estado_s1", clave: "crm:importar_estado_s1" });
}

const leadDe = (id: string) => bd.leads.find((l) => l.id === id) as Fila;
const importacion = () => bd.salidas.find((s) => s.clave === "crm:importar_estado_s1") as Fila;
const salidasSecuencia = (id?: string) =>
  bd.salidas.filter((s) => String(s.clave).startsWith(id ? `secuencia:${id}:` : "secuencia:"));
const clavesDe = (id: string) => salidasSecuencia(id).map((s) => String(s.clave));
const codigosDe = (id: string) =>
  salidasSecuencia(id)
    .filter((s) => s.destino === "correo" && s.tipo === "secuencia")
    .sort((a, b) => Date.parse(String(a.creado_en)) - Date.parse(String(b.creado_en)))
    .map((s) => String(s.clave).split(":")[2]);
// RF-65: los quincenales e invitaciones de S3 (`s3-e<n>`) se miden aparte de S1 y SE.
const esS3 = (codigo: string) => /^s3-e\d+$/.test(codigo);
const codigosSinS3 = (id: string) => codigosDe(id).filter((c) => !esS3(c));
const codigosS3 = (id: string) => codigosDe(id).filter(esS3);
const correlativosS3 = (n: number) => Array.from({ length: n }, (_, i) => `s3-e${i + 1}`);
const eventosDe = (id: string) => bd.lead_eventos.filter((e) => e.lead_id === id);
const conSecuencia = (id: string, secuencia: string) => eventosDe(id).filter((e) => e.correo_secuencia === secuencia);
const upsertsDe = (email: string) => upserts.filter((u) => u.email === email);
const ultimoUpsert = (email: string) => upsertsDe(email).at(-1)?.props;
const propiedadesDeCorreo = (props: Record<string, string>) =>
  Object.keys(props).filter((k) => k.startsWith("iapro_email_") || k === "iapro_interes");
const aHubspot = (desde = 0) => llamadas.slice(desde).filter((l) => l.url.startsWith(HS_URL));
const logs = () =>
  [...logSpy.mock.calls, ...errSpy.mock.calls]
    .map((args) => args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" "))
    .join("\n");
const limpiarLogs = () => {
  logSpy.mockClear();
  errSpy.mockClear();
};

async function rutas() {
  return {
    pendientes: await import("@/app/api/salidas/pendientes/route"),
    hecha: await import("@/app/api/salidas/hecha/route"),
    brevo: await import("@/app/api/email/brevo/route"),
    baja: await import("@/app/api/email/baja/route"),
  };
}

const cabeceraFirma = (cuerpo: string, clave = N8N_SECRETO) => ({ "x-iapro-firma": firmar(crypto, cuerpo, clave, Date.now()) });

async function postPendientes(clave = N8N_SECRETO) {
  const r = await rutas();
  return r.pendientes.POST(
    new Request("http://localhost/api/salidas/pendientes", { method: "POST", body: "", headers: cabeceraFirma("", clave) }),
  );
}

async function pasada(ms: number): Promise<Salida[]> {
  vi.setSystemTime(ms);
  const res = await postPendientes();
  expect(res.status).toBe(200);
  return ((await res.json()) as { salidas: Salida[] }).salidas;
}

let envios = 0;
async function confirmar(salidas: Salida[]) {
  const r = await rutas();
  for (const salida of salidas.filter((s) => s.destino === "correo")) {
    const cuerpo = JSON.stringify({ id: salida.id, idExterno: `brevo-${++envios}` });
    const res = await r.hecha.POST(
      new Request("http://localhost/api/salidas/hecha", { method: "POST", body: cuerpo, headers: cabeceraFirma(cuerpo) }),
    );
    expect(res.status).toBe(200);
  }
}

async function pasadaYConfirma(ms: number) {
  const salidas = await pasada(ms);
  await confirmar(salidas);
  return salidas;
}

const P1 = AHORA;
const P2 = AHORA + 10 * MINUTO;
const P3 = AHORA + 20 * MINUTO;

/** El estado final de C1: P1 y P2 confirmando sus correos. Devuelve las salidas que entregó P2. */
async function estadoC1() {
  sembrar();
  await pasadaYConfirma(P1);
  return pasadaYConfirma(P2);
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

async function postBajaUnClic(t: string) {
  const r = await rutas();
  return r.baja.POST(new Request(`http://localhost/api/email/baja?t=${encodeURIComponent(t)}`, { method: "POST" }));
}

const de = (salidas: Salida[], email: string) => salidas.find((s) => s.destino === "correo" && s.destinatario === email) as Salida;
const enlacesDe = (html: string) => [...new Set([...html.matchAll(/https?:\/\/[^\s"'<>]+/g)].map((m) => m[0].replace(/&amp;/g, "&")))];
const unicoEnlace = (html: string, prefijo: string) => {
  const encontrados = enlacesDe(html).filter((u) => u.startsWith(prefijo));
  expect(encontrados).toHaveLength(1);
  return encontrados[0];
};
const tokenDe = (url: string) => new URL(url).searchParams.get("t") as string;

const mensajeDe = (salida: Salida) => mensajeBrevoSalida(salida, "marketing@ejemplo.cl", "respuestas@ejemplo.cl");

/** Apertura y clic de Ana, como los avisa Brevo (C8 · paso 3). */
function eventosBrevoDeAna(mensaje: ReturnType<typeof mensajeBrevoSalida>, envio: number) {
  const comun = { email: mensaje.to[0].email, tags: mensaje.tags };
  return {
    apertura: { ...comun, event: "opened", ts_event: (envio + 5 * MINUTO) / 1000 },
    clic: {
      ...comun,
      event: "click",
      link: unicoEnlace(String(mensaje.htmlContent), `${SITIO}/agendar?t=`),
      ts_event: (envio + 10 * MINUTO) / 1000,
    },
  };
}

/** C8 completo: entrega y confirma el correo de Ana y de Gloria, recibe los eventos de Ana y corre P3. */
async function hastaC8() {
  sembrar();
  await pasadaYConfirma(P1);
  const deP2 = await pasada(P2);
  const ana = de(deP2, "ana@ejemplo.cl");
  const mensaje = mensajeDe(ana);
  await confirmar(deP2);
  vi.setSystemTime(AHORA + 15 * MINUTO);
  const eventos = eventosBrevoDeAna(mensaje, P1);
  const desde = llamadas.length;
  const estados = [(await postBrevo(eventos.apertura)).status, (await postBrevo(eventos.clic)).status];
  const hubspotEnEventos = aHubspot(desde).length;
  const deP3 = await pasadaYConfirma(P3);
  return { deP2, deP3, ana, mensaje, estados, hubspotEnEventos };
}

/** Una pasada al día, entre las dos fechas (incluidas), a la hora UTC indicada. */
async function cadaDia(desde: string, hasta: string, hora: string) {
  for (let ms = Date.parse(`${desde}T${hora}:00.000Z`); ms <= Date.parse(`${hasta}T${hora}:00.000Z`); ms += DIA) {
    await pasadaYConfirma(ms);
  }
}

/** Fecha y día de la semana en Chile. */
const finDeSemanaEnChile = (fecha: unknown) =>
  ["Sat", "Sun"].includes(
    new Intl.DateTimeFormat("en-US", { timeZone: "America/Santiago", weekday: "short" }).format(new Date(String(fecha))),
  );

function separacionesMs(id: string): number[] {
  const momentos = salidasSecuencia(id)
    .map((s) => Date.parse(String(s.creado_en)))
    .sort((a, b) => a - b);
  return momentos.slice(1).map((m, i) => m - momentos[i]);
}

// ---------------------------------------------------------------------------------------------
// Los casos
// ---------------------------------------------------------------------------------------------

it("INT-1 · C1 · la importación llega antes que el segmento y S1 sigue donde iba", async () => {
  limpiarLogs();
  await estadoC1();

  expect(importacion().estado).toBe("hecha");
  expect(aHubspot().filter((l) => l.url.endsWith("/contacts/search"))).toHaveLength(1);
  expect(leadDe(BETO)).toMatchObject({
    correo_secuencia: "s1",
    correo_paso: 3,
    correo_estado: "activo",
    correo_clics: 1,
    interes: "tibio",
    correo_ultimo_envio: hace(2 * DIA + HORA),
    correo_ultima_apertura: APERTURA_BETO,
  });
  expect(leadDe(IVAN)).toMatchObject({ correo_secuencia: "s1", correo_paso: 2, correo_estado: "activo" });
  expect(clavesDe(BETO)).toEqual([]);
  expect(clavesDe(IVAN)).toEqual([]);
  expect(leadDe(FELIPE)).toMatchObject({
    correo_secuencia: "s2",
    correo_estado: "agendo",
    correo_agendo_desde: "s1-e3",
    correo_paso: 3,
  });
  expect(clavesDe(FELIPE)).toEqual([]);
  expect(leadDe(OLGA)).toMatchObject({ correo_secuencia: "s3", correo_paso: 7, correo_estado: "terminado" });
  expect(leadDe(HUGO)).toMatchObject({ correo_secuencia: "s3", correo_paso: null, correo_estado: null });

  expect(clavesDe(ANA)).toEqual([`secuencia:${ANA}:s1-e1`]);
  expect(salidasSecuencia(ANA)[0]).toMatchObject({ destino: "correo", tipo: "secuencia" });
  expect(leadDe(ANA)).toMatchObject({
    correo_secuencia: "s1",
    correo_paso: 1,
    correo_estado: "activo",
    correo_clics: 0,
    interes: "frio",
  });
  expect(clavesDe(GLORIA)).toEqual([`secuencia:${GLORIA}:se-e1`]);
  expect(leadDe(GLORIA).correo_secuencia).toBe("se");

  expect(bd.leads.some((l) => l.email === "zoe@ejemplo.cl")).toBe(false);
  expect(logs()).toContain("s1_importado");
  expect(logs()).not.toContain("@ejemplo.cl");
});

it("INT-1 · C2 · cada segmento queda guardado con su fila de historial", async () => {
  await estadoC1();

  for (const [id, segmento] of [[CARLA, "s3"], [DANI, "s4"], [EVA, "ninguna"]] as const) {
    expect(leadDe(id).correo_secuencia).toBe(segmento);
    expect(conSecuencia(id, segmento)).toHaveLength(1);
  }
  expect(conSecuencia(FELIPE, "s2").length).toBeGreaterThan(0);
  expect(conSecuencia(HUGO, "s3").length).toBeGreaterThan(0);
  expect(conSecuencia(OLGA, "s3").length).toBeGreaterThan(0);
  for (const id of [CARLA, EVA, HUGO, OLGA]) expect(codigosSinS3(id)).toEqual([]);
  // RF-66: Dani (`s4`) recibe el boletín del mes y ningún otro correo.
  expect(codigosDe(DANI)).toEqual(["boletin-2026-12"]);
  // RF-65: quien entra a `s3` sin un correo reciente recibe `s3-e1`; a Olga (ayer) la frena RN-25.
  for (const id of [CARLA, HUGO]) expect(codigosS3(id)).toEqual(["s3-e1"]);
  for (const id of [DANI, EVA, OLGA]) expect(codigosS3(id)).toEqual([]);
  expect(conSecuencia(GLORIA, "se").length).toBeGreaterThan(0);
  expect(
    eventosDe(GLORIA).filter((e) => ["s1", "s2", "s3", "s4", "ninguna"].includes(String(e.correo_secuencia))),
  ).toEqual([]);
  expect(llamadas.filter((l) => l.metodo === "POST" && l.url.includes("/rest/v1/lead_eventos"))).toEqual([]);
});

it("INT-1 · C3 · si la importación se atrasa, nadie pierde su paso ni recibe un correo repetido", async () => {
  sembrar();
  limpiarLogs();
  vi.stubEnv("HUBSPOT_TOKEN", "");
  await pasadaYConfirma(P1);

  expect(importacion()).toMatchObject({ estado: "pendiente", intentos: 0 });
  expect(salidasSecuencia().filter((s) => String(s.clave).includes(":s1-e"))).toEqual([]);
  expect(bd.leads.filter((l) => l.oferta === "diagnostico" && l.correo_secuencia !== null)).toEqual([]);
  for (const id of [BETO, FELIPE, IVAN, OLGA]) {
    expect(leadDe(id)).toMatchObject({ correo_paso: null, correo_estado: null });
  }
  expect(logs()).toContain("segmentos_esperando_importacion");
  expect(logs()).toContain("s1_esperando_importacion");

  vi.stubEnv("HUBSPOT_TOKEN", HUBSPOT_TOKEN);
  await pasadaYConfirma(P2);
  await pasadaYConfirma(P3);

  expect(importacion().estado).toBe("hecha");
  expect(leadDe(IVAN)).toMatchObject({ correo_secuencia: "s1", correo_paso: 2, correo_estado: "activo" });
  expect(leadDe(BETO)).toMatchObject({ correo_secuencia: "s1", correo_paso: 3, correo_estado: "activo" });
  expect(leadDe(FELIPE)).toMatchObject({ correo_secuencia: "s2", correo_estado: "agendo", correo_agendo_desde: "s1-e3" });
  expect(leadDe(OLGA)).toMatchObject({ correo_secuencia: "s3", correo_paso: 7, correo_estado: "terminado" });
  // Las salidas no se borran: lo que no está al final no existió en ninguna de las tres pasadas.
  for (const id of [IVAN, BETO, FELIPE, OLGA]) expect(clavesDe(id)).toEqual([]);
});

it("INT-1 · C4 · el código puede llegar antes que la migración sin escribir nada ni parar SE", async () => {
  sembrar(false);
  limpiarLogs();
  nuevaSalida({ destino: "crm", tipo: "upsert_contacto", lead_id: ANA, clave: `crm:${ANA}:1` });
  const crmAntes = bd.salidas.filter((s) => s.destino === "crm").map((s) => ({ ...s }));

  vi.setSystemTime(P1);
  const res = await postPendientes();
  expect(res.status).toBe(200);
  expect(await res.json()).toHaveProperty("salidas");

  const segmentosEscritos = llamadas.filter(
    (l) =>
      l.metodo === "PATCH" &&
      l.url.includes("/rest/v1/leads") &&
      ["s1", "s2", "s3", "s4", "ninguna"].includes(String((l.cuerpo as Fila).correo_secuencia)),
  );
  expect(segmentosEscritos).toEqual([]);
  expect(llamadas.filter((l) => l.url.includes("/rpc/importar_estado_s1"))).toEqual([]);
  expect(salidasSecuencia().filter((s) => String(s.clave).includes(":s1-e"))).toEqual([]);
  for (const antes of crmAntes) {
    expect(bd.salidas.find((s) => s.id === antes.id)).toMatchObject({ estado: antes.estado, intentos: antes.intentos });
  }
  expect(logs()).toMatch(/segmentos_esperando_importacion|segmentos_sin_migracion/);
  expect(logs()).toContain("s1_esperando_importacion");
  // SE ya está en producción: sin la migración sigue igual. Si falla, el mensaje trae los logs de la pasada.
  expect(clavesDe(GLORIA), logs()).toEqual([`secuencia:${GLORIA}:se-e1`]);
});

it("INT-1 · C5 · seis semanas de pasadas: nunca dos correos en menos de 2 días y S1 termina en s3", async () => {
  await estadoC1();
  await cadaDia("2026-12-30", "2027-02-05", "13:00");

  for (const lead of bd.leads) {
    const id = String(lead.id);
    for (const separacion of separacionesMs(id)) expect(separacion).toBeGreaterThanOrEqual(2 * DIA);
    for (const salida of salidasSecuencia(id)) expect(finDeSemanaEnChile(salida.creado_en)).toBe(false);
  }

  const s1 = (desde: number) => Array.from({ length: 8 - desde }, (_, i) => `s1-e${desde + i}`);
  expect(codigosSinS3(ANA)).toEqual(s1(1));
  const minimosDias = [2, 2, 3, 3, 4, 7];
  // Los mínimos de RN-10 son de los 7 correos de S1; lo que sigue es S3.
  separacionesMs(ANA)
    .slice(0, minimosDias.length)
    .forEach((s, i) => expect(s).toBeGreaterThanOrEqual(minimosDias[i] * DIA));
  expect(codigosSinS3(BETO)).toEqual(s1(4));
  expect(codigosSinS3(IVAN)).toEqual(s1(3));

  const deGloria = codigosDe(GLORIA);
  expect(deGloria[0]).toBe("se-e1");
  expect(deGloria.every((c) => /^se-e\d$/.test(c))).toBe(true);
  expect(new Set(deGloria).size).toBe(deGloria.length);

  for (const id of [CARLA, EVA, FELIPE, HUGO, OLGA]) expect(codigosSinS3(id)).toEqual([]);
  for (const id of [DANI, EVA]) expect(codigosS3(id)).toEqual([]);
  // RF-66: Dani solo recibe el boletín, uno por mes calendario.
  const boletines = codigosDe(DANI);
  expect(boletines.length).toBeGreaterThan(0);
  for (const codigo of boletines) expect(codigo).toMatch(/^boletin-\d{4}-\d{2}$/);
  expect(new Set(boletines).size).toBe(boletines.length);
  // RF-65: en `s3`, correlativos y con 15 días o más entre uno y otro.
  for (const id of [ANA, BETO, CARLA, FELIPE, HUGO, IVAN, OLGA]) {
    const s3 = codigosS3(id);
    expect(s3.length, id).toBeGreaterThan(0);
    expect(s3, id).toEqual(correlativosS3(s3.length));
    const fechas = salidasSecuencia(id)
      .filter((s) => esS3(String(s.clave).split(":")[2]))
      .map((s) => Date.parse(String(s.creado_en)))
      .sort((a, b) => a - b);
    fechas.slice(1).forEach((f, i) => expect(f - fechas[i], id).toBeGreaterThanOrEqual(15 * DIA));
  }
  for (const id of [ANA, BETO, IVAN]) {
    expect(leadDe(id)).toMatchObject({ correo_estado: "terminado", correo_secuencia: "s3" });
    expect(conSecuencia(id, "s3").length).toBeGreaterThan(0);
  }
  expect(leadDe(FELIPE)).toMatchObject({ correo_secuencia: "s3", correo_estado: "terminado" });
  expect(conSecuencia(FELIPE, "s3").length).toBeGreaterThan(0);
  expect(leadDe(GLORIA).correo_secuencia).toBe("se");
});

it("INT-1 · C6 · de s3 a SE y de vuelta a s3; quien no cumple la entrada se queda en s3", async () => {
  await estadoC1();
  expect(leadDe(CARLA).correo_secuencia).toBe("s3");
  const antesUpsertsCarla = upsertsDe("carla@ejemplo.cl").length;

  vi.setSystemTime(AHORA + HORA);
  for (const id of [CARLA, OLGA]) {
    escribirLead(leadDe(id), { oferta: "escritura", calificacion: "califica", etapa_venta: "calificado" });
    expect(eventosDe(id).at(-1)).toMatchObject({ oferta: "escritura" });
  }
  // RF-65 y RN-25: Carla recibió `s3-e1` en P1, así que SE entra recién dos días después.
  await pasadaYConfirma(AHORA + 2 * DIA + HORA);

  expect(clavesDe(CARLA)).toEqual([`secuencia:${CARLA}:s3-e1`, `secuencia:${CARLA}:se-e1`]);
  expect(leadDe(CARLA)).toMatchObject({ correo_secuencia: "se", correo_estado: "activo", correo_paso: 1 });

  await cadaDia("2027-01-01", "2027-01-22", "13:10");

  expect(codigosSinS3(CARLA)).toEqual(["se-e1", "se-e2", "se-e3"]);
  expect(codigosS3(CARLA)).toEqual(correlativosS3(codigosS3(CARLA).length));
  for (const separacion of separacionesMs(CARLA)) expect(separacion).toBeGreaterThanOrEqual(2 * DIA);
  expect(leadDe(CARLA)).toMatchObject({ correo_secuencia: "s3", correo_estado: "terminado" });
  expect(conSecuencia(CARLA, "se").length).toBeGreaterThan(0);
  const porFecha = [...eventosDe(CARLA)].sort((a, b) => Date.parse(String(a.creado_en)) - Date.parse(String(b.creado_en)));
  expect(porFecha.at(-1)?.correo_secuencia).toBe("s3");

  const enSe = upsertsDe("carla@ejemplo.cl")
    .slice(antesUpsertsCarla)
    .filter((u) => u.secuencia === "se");
  expect(enSe.length).toBeGreaterThan(0);
  for (const u of enSe) expect(propiedadesDeCorreo(u.props)).toEqual([]);
  expect(ultimoUpsert("carla@ejemplo.cl")).toMatchObject({ iapro_email_secuencia: "s3", iapro_email_estado: "terminado" });

  expect(codigosSinS3(OLGA)).toEqual([]);
  expect(codigosS3(OLGA)[0]).toBe("s3-e1");
  expect(leadDe(OLGA)).toMatchObject({ correo_secuencia: "s3", correo_paso: 7, correo_estado: "terminado" });
  expect(rechazos).toEqual([]);
});

it("INT-1 · C7 · la copia al CRM lleva el segmento y el estado con valores que HubSpot acepta", async () => {
  await estadoC1();
  await pasadaYConfirma(P3);

  const crm = bd.salidas.filter((s) => s.destino === "crm");
  expect(crm.length).toBeGreaterThan(0);
  expect(crm.filter((s) => s.estado === "fallida" || Number(s.intentos) > 0)).toEqual([]);
  expect(rechazos).toEqual([]);

  expect(ultimoUpsert("ana@ejemplo.cl")).toMatchObject({
    iapro_email_secuencia: "s1",
    iapro_email_paso: "1",
    iapro_email_estado: "activo",
    iapro_email_clics: "0",
    iapro_interes: "frio",
  });
  expect(ultimoUpsert("beto@ejemplo.cl")?.iapro_email_ultima_apertura).toBe(APERTURA_BETO);
  expect(ultimoUpsert("felipe@ejemplo.cl")).toMatchObject({
    iapro_email_secuencia: "s2",
    iapro_email_estado: "agendo",
    iapro_email_agendo_desde: "s1-e3",
  });
  for (const [email, segmento] of [
    ["carla@ejemplo.cl", "s3"],
    ["dani@ejemplo.cl", "s4"],
    ["eva@ejemplo.cl", "ninguna"],
    ["hugo@ejemplo.cl", "s3"],
    ["olga@ejemplo.cl", "s3"],
  ]) {
    expect(ultimoUpsert(email)?.iapro_email_secuencia).toBe(segmento);
  }
  expect(ultimoUpsert("olga@ejemplo.cl")?.iapro_email_estado).toBe("terminado");
  for (const u of upsertsDe("gloria@ejemplo.cl")) expect(propiedadesDeCorreo(u.props)).toEqual([]);

  // La única URL con un email es la lectura del contacto por email de RF-43 (`upsertContacto` devuelve su id), que ya
  // estaba antes de la tanda: se aparta aquí por su forma exacta y queda anotada en 02-pruebas.md.
  const esLecturaPorEmail = (l: Llamada) => {
    const u = new URL(l.url);
    return l.metodo === "GET" && u.searchParams.get("idProperty") === "email" && u.pathname.startsWith("/crm/v3/objects/contacts/");
  };
  const otras = aHubspot().filter((l) => !esLecturaPorEmail(l));
  expect(otras.length).toBeGreaterThan(0);
  for (const l of otras) expect(decodeURIComponent(l.url)).not.toContain("@");
});

it("INT-1 · C8 · el correo de S1 sale armado para Brevo y su apertura y su clic vuelven a Supabase y a la copia", async () => {
  const { deP2, deP3, ana, mensaje, estados, hubspotEnEventos } = await hastaC8();
  const gloria = de(deP2, "gloria@ejemplo.cl");

  expect(mensaje.to[0].email).toBe("ana@ejemplo.cl");
  expect(mensaje.tags).toEqual(["s1-e1"]);
  const enlace = `${SITIO}/x`;
  const esperado = armarCorreoS1(1, {
    nombre: "Ana",
    empresa: "",
    proceso: PROCESOS[0],
    tamano: TAMANOS[0],
    enlaceAgenda: enlace,
    enlaceBaja: enlace,
    enlacePrivacidad: enlace,
  });
  expect(mensaje.subject).toBe(esperado.asunto);
  expect(mensaje.headers).toHaveProperty("List-Unsubscribe");
  expect(mensaje.headers).toHaveProperty("List-Unsubscribe-Post");
  expect(JSON.stringify(mensaje)).not.toContain("+56900000000");
  expect(JSON.stringify(bd.salidas.find((s) => s.id === ana.id)?.carga)).not.toContain("+56900000000");
  expect(mensajeDe(gloria).tags).toEqual(["se-e1"]);

  for (const id of [ana.id, gloria.id]) expect(bd.salidas.find((s) => s.id === id)?.estado).toBe("hecha");
  expect(deP3.map((s) => s.id)).not.toContain(ana.id);
  expect(deP3.map((s) => s.id)).not.toContain(gloria.id);

  expect(estados).toEqual([200, 200]);
  expect(hubspotEnEventos).toBe(0);
  const deAna = bd.correo_eventos.filter((e) => e.lead_id === ANA && e.codigo === "s1-e1");
  expect(deAna.map((e) => e.tipo)).toEqual(expect.arrayContaining(["apertura", "clic"]));
  const apertura = iso(P1 + 5 * MINUTO);
  expect(leadDe(ANA)).toMatchObject({ correo_ultima_apertura: apertura, correo_clics: 1, interes: "caliente" });
  expect(ultimoUpsert("ana@ejemplo.cl")).toMatchObject({
    iapro_interes: "caliente",
    iapro_email_clics: "1",
    iapro_email_ultima_apertura: apertura,
  });
});

it("INT-1 · C9 · los enlaces del correo llevan a la agenda de Ana y la baja la saca de todo", async () => {
  const { mensaje } = await hastaC8();
  const html = String(mensaje.htmlContent);

  const agendar = unicoEnlace(html, `${SITIO}/agendar?t=`);
  const utm = new URL(agendar).searchParams;
  expect(Object.fromEntries(["utm_source", "utm_medium", "utm_campaign", "utm_content"].map((k) => [k, utm.get(k)]))).toEqual({
    utm_source: "email",
    utm_medium: "s1",
    utm_campaign: "secuencia-s1",
    utm_content: "s1-e1",
  });
  const lead = await leadDelToken(tokenDe(agendar), {
    token: HUBSPOT_TOKEN,
    secreto: N8N_SECRETO,
    supabase: { url: SB_URL, key: SUPABASE_KEY },
  });
  expect(lead).toEqual({ ok: true, nombre: "Ana Prueba", email: "ana@ejemplo.cl", oferta: "diagnostico" });
  for (const url of enlacesDe(html)) {
    // El token es aleatorio en cada corrida: se mira el resto de la URL.
    const sinToken = url.replace(/([?&]t=)[^&]*/, "$1");
    expect(sinToken).not.toContain("ana@ejemplo.cl");
    expect(sinToken).not.toContain("Ana");
  }

  const baja = unicoEnlace(html, `${SITIO}/email/baja?t=`);
  const form = new FormData();
  form.set("t", tokenDe(baja));
  form.set("origen", "pagina");
  const r = await rutas();
  const res = await r.baja.POST(new Request("http://localhost/api/email/baja", { method: "POST", body: form }));
  expect(res.status).toBe(303);
  expect(res.headers.get("location")).toBe("/email/baja?listo=1");
  expect(leadDe(ANA)).toMatchObject({ correo_estado: "baja", consentimiento_marketing: false });
  expect(bd.correo_eventos.filter((e) => e.lead_id === ANA && e.tipo === "baja")).toEqual([
    expect.objectContaining({ codigo: "s1-e1" }),
  ]);

  const primera = await pasadaYConfirma(AHORA + 30 * MINUTO);
  const segunda = await pasadaYConfirma(AHORA + 40 * MINUTO);
  expect(leadDe(ANA).correo_secuencia).toBe("ninguna");
  expect([...primera, ...segunda].filter((s) => s.destinatario === "ana@ejemplo.cl")).toEqual([]);
  expect(clavesDe(ANA)).toEqual([`secuencia:${ANA}:s1-e1`]);
  expect(ultimoUpsert("ana@ejemplo.cl")).toMatchObject({
    iapro_email_estado: "baja",
    iapro_email_secuencia: "ninguna",
    iapro_consentimiento_marketing: "false",
  });
});

it("INT-1 · C10 · cada puerta acepta solo su firma o su token", async () => {
  const deP2 = await estadoC1();
  const ana = de(deP2, "ana@ejemplo.cl");
  const mensaje = mensajeDe(ana);
  const tAgendar = tokenDe(unicoEnlace(ana.html, `${SITIO}/agendar?t=`));
  const tBaja = tokenDe(unicoEnlace(ana.html, `${SITIO}/email/baja?t=`));
  // Gemelo de presencia: los dos tokens son buenos para su uso, así que lo que se rechaza abajo es el cruce.
  expect(leerToken(tAgendar, "agendar", N8N_SECRETO)).toBe(ANA);
  expect(leerToken(tBaja, "baja", N8N_SECRETO)).toBe(ANA);
  const antes = JSON.stringify(bd);
  const desde = llamadas.length;

  expect((await postPendientes(BREVO_TOKEN)).status).toBe(401);
  expect((await postBrevo(eventosBrevoDeAna(mensaje, P1).clic, N8N_SECRETO)).status).toBe(401);
  expect(llamadas.slice(desde)).toEqual([]);

  expect((await postBajaUnClic(tAgendar)).status).toBe(400);
  expect(leadDe(ANA).consentimiento_marketing).toBe(true);
  expect(
    await leadDelToken(tBaja, { token: HUBSPOT_TOKEN, secreto: N8N_SECRETO, supabase: { url: SB_URL, key: SUPABASE_KEY } }),
  ).toEqual({ ok: false });
  expect(JSON.stringify(bd)).toBe(antes);

  expect(existsSync(new URL("src/app/api/salidas/pendientes/route.ts", RAIZ))).toBe(true);
  expect(existsSync(new URL("src/app/api/email/pendientes/route.ts", RAIZ))).toBe(false);
  expect(existsSync(new URL("src/app/api/email/enviado/route.ts", RAIZ))).toBe(false);
});

it("INT-1 · C11 · con Supabase caído todo responde 502 sin datos de la persona ni secretos", async () => {
  const deP2 = await estadoC1();
  const ana = de(deP2, "ana@ejemplo.cl");
  const clic = eventosBrevoDeAna(mensajeDe(ana), P1).clic;
  const tBaja = tokenDe(unicoEnlace(ana.html, `${SITIO}/email/baja?t=`));
  supabaseCaido = true;
  limpiarLogs();
  const desde = llamadas.length;
  vi.setSystemTime(P3);

  expect((await postPendientes()).status).toBe(502);
  expect((await postBrevo(clic)).status).toBe(502);
  expect((await postBajaUnClic(tBaja)).status).toBe(502);

  expect(llamadas.length).toBeGreaterThan(desde);
  expect(aHubspot(desde)).toEqual([]);
  const registro = logs();
  expect(registro).toContain("supabase_fallido");
  for (const dato of ["ana@ejemplo.cl", "Ana Prueba", "+56900000000", HUBSPOT_TOKEN, N8N_SECRETO, BREVO_TOKEN, SUPABASE_KEY]) {
    expect(registro).not.toContain(dato);
  }
});

import * as crypto from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { CAMPOS_INTERACCION, RUTA_PURGA_INTERACCIONES } from "@/lib/interacciones";
import { contienePalabraClave, enlaceDm } from "@/lib/social";
import { pasadaPublicaciones } from "../../n8n/codigo/publicaciones.mjs";
import { firmar, mensajeBrevoSalida, peticionMeta } from "../../n8n/codigo/salidas.mjs";

// INT-1 · integración de la tanda E: las publicaciones que carga la migración (RF-57) salen por embudo-publicaciones
// y las rutas de RF-58; un comentario llega por el webhook de RF-59, se guarda como dice RN-23 y la respuesta sale
// por la cola de RF-44; la purga y la política (RF-60) dicen lo mismo. Supabase en memoria, API Graph, `fetch`, reloj
// y logger simulados; rutas reales. Datos y secretos inventados: nunca red real. C1 → C2 → C3 comparten el estado.

const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");

const MIGRACION_CARGA = "supabase/migrations/20261229120000_publicaciones_carga_y_purga.sql";
const SB_URL = "https://abcdefghijklmnopqrst.supabase.co";
const APP = "https://app-prueba.cl";
const GRAPH = "https://graph.facebook.com/v21.0";
const DUENO = "dueno@ejemplo.cl";
const secreto = () => crypto.randomBytes(24).toString("hex");
const N8N = secreto();
const META_APP = secreto();
const META_VERIFY = secreto();
const TOKEN_PAGINA = secreto();

const CUENTA_IG = "17841400000000000";
const PAGINA_FB = "100000000000000";
const PERSONA_IG = "17841400000000001";
const PERSONA_FB = "200000000000001";
const CONTENEDOR = "17950000000000001";
const MEDIA_IG = "18000000000000100";
const VIDEO_URL = "https://videos.ejemplo.cl/v1-publicidad-e01.mp4";
const POST_FB = "100000000000000_100000000000200";
const COMENTARIO_FB = "100000000000200_100000000000300";

type Fila = Record<string, unknown>;
interface Llamada {
  metodo: string;
  url: string;
  cuerpo: unknown;
}
interface PeticionGraph {
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: unknown;
}

// ---------------------------------------------------------------------------------------------
// Supabase en memoria, sembrado desde la migración de RF-57 (modelo de la base, no la base)
// ---------------------------------------------------------------------------------------------

/** Las tuplas de la migración, leídas como 5 literales SQL (`''` = `'`): nada se copia a mano. */
function filasDeLaMigracion(): Fila[] {
  return leer(MIGRACION_CARGA)
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => /^\('(instagram|facebook|linkedin)'/.test(l))
    .map((l, i) => {
      const [red, video, texto, utm_content, enlace] = [...l.matchAll(/'((?:[^']|'')*)'/g)].map((m) =>
        m[1].replace(/''/g, "'"),
      );
      return {
        id: `00000000-0000-4000-8000-0000000000${String(i + 1).padStart(2, "0")}`,
        red,
        video,
        texto,
        utm_content,
        enlace,
        estado: "borrador",
        programada_para: null,
        id_externo: null,
        publicada_en: null,
      };
    });
}

const SEMBRADAS = filasDeLaMigracion();

let publicaciones: Fila[] = [];
let interacciones: Fila[] = [];
let salidas: Fila[] = [];
let supabaseCaido = false;
let borradasRpc = 0;
let contador = 100;
const llamadas: Llamada[] = [];
const graph: PeticionGraph[] = [];

const uuid = () => `00000000-0000-4000-8000-${String(++contador).padStart(12, "0")}`;

function reiniciar() {
  publicaciones = structuredClone(SEMBRADAS);
  interacciones = [];
  salidas = [];
  supabaseCaido = false;
}

const fila = (red: string, utm: string) => publicaciones.find((p) => p.red === red && p.utm_content === utm) as Fila;
const sembrada = (red: string, utm: string) =>
  SEMBRADAS.find((p) => p.red === red && p.utm_content === utm) as Record<string, string>;

/** Lo que hará la última tanda: deja la fila `programada` con su fecha y, si se indica, con la URL del video. */
function programar(red: string, utm: string, cuando: string, video?: string) {
  Object.assign(fila(red, utm), { estado: "programada", programada_para: cuando, ...(video ? { video } : {}) });
}

const RESERVADOS = new Set(["select", "order", "limit", "offset", "on_conflict"]);

const cumple = (f: Fila, u: URL) =>
  [...u.searchParams].every(([columna, valor]) => {
    if (RESERVADOS.has(columna)) return true;
    if (valor.startsWith("eq.")) return String(f[columna]) === valor.slice(3);
    if (valor.startsWith("lt.")) return Number(f[columna]) < Number(valor.slice(3));
    if (valor.startsWith("lte.")) return f[columna] !== null && Date.parse(String(f[columna])) <= Date.parse(valor.slice(4));
    if (valor.startsWith("in.(")) return valor.slice(4, -1).split(",").includes(String(f[columna]));
    throw new Error(`filtro no modelado: ${columna}`);
  });

function leerTabla(filas: Fila[], u: URL): Response {
  let resultado = filas.filter((f) => cumple(f, u));
  const orden = u.searchParams.get("order");
  if (orden) {
    const col = orden.split(".")[0];
    resultado = [...resultado].sort((a, b) => String(a[col]).localeCompare(String(b[col])));
  }
  const limite = u.searchParams.get("limit");
  if (limite) resultado = resultado.slice(0, Number(limite));
  const columnas = (u.searchParams.get("select") ?? "").split(",");
  return Response.json(resultado.map((f) => Object.fromEntries(columnas.map((c) => [c, f[c] ?? null]))));
}

function supabase(metodo: string, u: URL, cuerpo: unknown): Response {
  if (supabaseCaido) return new Response("caido", { status: 500 });
  const tabla = u.pathname.replace("/rest/v1/", "");
  if (tabla === "rpc/interacciones_purgar" && metodo === "POST") return Response.json(borradasRpc);
  if (tabla === "leads" && metodo === "GET") return Response.json([]); // la secuencia SE no tiene a quién escribir
  const filas = { publicaciones, interacciones, salidas }[tabla as "salidas"];
  if (!filas) return new Response("sin modelar", { status: 500 });
  if (metodo === "GET") return leerTabla(filas, u);
  if (metodo === "PATCH") {
    for (const f of filas.filter((x) => cumple(x, u))) Object.assign(f, cuerpo);
    return new Response(null, { status: 204 });
  }
  if (metodo === "POST") {
    const entrada = cuerpo as Fila;
    const llave = u.searchParams.get("on_conflict");
    if (!llave || !filas.some((f) => f[llave] === entrada[llave])) {
      const base =
        tabla === "salidas"
          ? { estado: "pendiente", intentos: 0, error: null, hecha_en: null, id_externo: null, lead_id: null }
          : {};
      filas.push({ id: uuid(), creado_en: new Date().toISOString(), ...base, ...entrada });
    }
    return new Response(null, { status: 201 });
  }
  return new Response("sin modelar", { status: 500 });
}

async function fetchSimulado(entrada: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = String(entrada);
  const metodo = init?.method ?? "GET";
  const cuerpo = typeof init?.body === "string" && init.body !== "" ? (JSON.parse(init.body) as unknown) : undefined;
  llamadas.push({ metodo, url, cuerpo });
  if (url.startsWith(SB_URL)) return supabase(metodo, new URL(url), cuerpo);
  return new Response("host no esperado", { status: 404 });
}

// ---------------------------------------------------------------------------------------------
// Rutas reales, API Graph simulada y ayudas
// ---------------------------------------------------------------------------------------------

type Manejador = (request: Request) => Promise<Response>;

const RUTAS: Record<string, () => Promise<{ POST: Manejador }>> = {
  "/api/publicaciones/pendientes": () => import("@/app/api/publicaciones/pendientes/route"),
  "/api/publicaciones/hecha": () => import("@/app/api/publicaciones/hecha/route"),
  "/api/social/meta": () => import("@/app/api/social/meta/route"),
  "/api/interacciones/purgar": () => import("@/app/api/interacciones/purgar/route"),
  "/api/salidas/pendientes": () => import("@/app/api/salidas/pendientes/route"),
  "/api/salidas/hecha": () => import("@/app/api/salidas/hecha/route"),
};

async function post(ruta: string, cuerpo: string, headers: Record<string, string>) {
  const { POST } = await RUTAS[ruta]();
  const res = await POST(new Request(APP + ruta, { method: "POST", body: cuerpo, headers }));
  const texto = await res.text();
  return { status: res.status, texto, body: JSON.parse(texto) as Record<string, unknown> };
}

const firmaN8n = (cuerpo: string, con = N8N) => ({ "x-iapro-firma": firmar(crypto, cuerpo, con, Date.now()) });
const firmaMeta = (cuerpo: string, con = META_APP) => ({
  "x-hub-signature-256": `sha256=${crypto.createHmac("sha256", con).update(cuerpo).digest("hex")}`,
});
const conN8n = (ruta: string, cuerpo = "") => post(ruta, cuerpo, firmaN8n(cuerpo));
const deMeta = (cuerpo: string) => post("/api/social/meta", cuerpo, firmaMeta(cuerpo));

/** Como `this.helpers.httpRequest` de n8n: lanza ante una respuesta que no es 2xx. */
async function httpRequest(p: PeticionGraph): Promise<unknown> {
  if (p.url.startsWith(`${APP}/`)) {
    const r = await post(p.url.slice(APP.length), String(p.body), p.headers ?? {});
    if (r.status < 200 || r.status > 299) {
      throw Object.assign(new Error(`Request failed with status code ${r.status}`), { response: { status: r.status } });
    }
    return r.body;
  }
  graph.push(p);
  if (p.url === `${GRAPH}/me?fields=instagram_business_account`) return { instagram_business_account: { id: CUENTA_IG } };
  if (p.url === `${GRAPH}/${CUENTA_IG}/media`) return { id: CONTENEDOR };
  if (p.url === `${GRAPH}/${CONTENEDOR}?fields=status_code`) return { status_code: "FINISHED" };
  if (p.url === `${GRAPH}/${CUENTA_IG}/media_publish`) return { id: MEDIA_IG };
  if (p.url === `${GRAPH}/me/videos`) return { id: "100000000000300" };
  throw new Error(`Petición inesperada: ${p.method} ${p.url}`);
}

const pasada = () =>
  pasadaPublicaciones({
    httpRequest,
    crypto,
    app: APP,
    secreto: N8N,
    token: TOKEN_PAGINA,
    ahoraMs: Date.now(),
    esperar: async () => {},
  } as unknown as Parameters<typeof pasadaPublicaciones>[0]);

const logSpy = vi.spyOn(console, "log");
const errSpy = vi.spyOn(console, "error");
const lineas = () =>
  [...logSpy.mock.calls, ...errSpy.mock.calls].map((args) =>
    args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" "),
  );
const limpiarLogs = () => {
  logSpy.mockClear();
  errSpy.mockClear();
};

const reloj = (iso: string) => vi.setSystemTime(new Date(iso));
const desde = (base: number) => llamadas.slice(base);
const tabla = (l: Llamada) => new URL(l.url).pathname.replace("/rest/v1/", "");
const porClave = (clave: string) => salidas.find((s) => s.clave === clave) as Fila;

beforeAll(() => {
  vi.resetModules();
  logSpy.mockImplementation(() => {});
  errSpy.mockImplementation(() => {});
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubGlobal("fetch", vi.fn(fetchSimulado));
  vi.stubEnv("SUPABASE_URL", SB_URL);
  vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_x");
  vi.stubEnv("N8N_HMAC_SECRET", N8N);
  vi.stubEnv("META_APP_SECRET", META_APP);
  vi.stubEnv("META_VERIFY_TOKEN", META_VERIFY);
  vi.stubEnv("EMAIL_AVISOS_DUENO", DUENO);
  vi.stubEnv("SITIO_URL", APP);
  vi.stubEnv("HUBSPOT_TOKEN", "");
});

afterAll(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  logSpy.mockRestore();
  errSpy.mockRestore();
});

// Cuerpos de Meta (01-spec-RF-59 · C8 y C9)
function comentarioInstagram(id: string, text: string) {
  return JSON.stringify({
    object: "instagram",
    entry: [
      {
        id: CUENTA_IG,
        changes: [
          {
            field: "comments",
            value: { id, text, from: { id: PERSONA_IG, username: "persona.prueba" }, media: { id: MEDIA_IG } },
          },
        ],
      },
    ],
  });
}

const COMENTARIO_A = comentarioInstagram("18000000000000001", "Quiero la ESCRITURA");

const COMENTARIO_D = JSON.stringify({
  object: "page",
  entry: [
    {
      id: PAGINA_FB,
      changes: [
        {
          field: "feed",
          value: {
            item: "comment",
            verb: "add",
            comment_id: COMENTARIO_FB,
            post_id: POST_FB,
            message: "escritura",
            from: { id: PERSONA_FB, name: "Persona Prueba" },
          },
        },
      ],
    },
  ],
});

/** Textos de los DM que la cola entregó en C2, con su fila de origen (los usa C3). */
let dms: Array<{ texto: string; red: string; utm: string }> = [];

describe("INT-1 · integración de publicar, responder en redes, purgar y política", () => {
  it("INT-1 · C1 · la publicación cargada por la migración sale una sola vez y LinkedIn queda asistida", async () => {
    reiniciar();
    expect(publicaciones).toHaveLength(10);
    reloj("2027-01-06T22:30:00.000Z");

    // (1) todo en borrador: nada sale
    const base1 = llamadas.length;
    await pasada();
    expect(desde(base1).map(tabla)).toEqual(["publicaciones"]);
    expect(desde(base1)[0].metodo).toBe("GET");
    expect(graph).toHaveLength(0);
    expect((await conN8n("/api/publicaciones/pendientes")).body).toEqual({ publicaciones: [] });

    // (2) programadas sin cambiar el video: LinkedIn avisa, Instagram espera su video
    programar("linkedin", "e01", "2027-01-05T11:30:00.000Z");
    programar("instagram", "e01", "2027-01-06T22:00:00.000Z");
    limpiarLogs();
    await pasada();
    const linkedin = fila("linkedin", "e01");
    const instagram = fila("instagram", "e01");
    expect(linkedin.estado).toBe("asistida");
    expect(salidas).toHaveLength(1);
    expect(salidas[0]).toMatchObject({
      destino: "correo",
      tipo: "aviso_publicacion",
      clave: `aviso_publicacion:${String(linkedin.id)}`,
    });
    expect(instagram).toMatchObject({ estado: "programada", id_externo: null });
    expect(graph).toHaveLength(0);
    const incompletas = lineas()
      .filter((l) => l.includes('"evento":"publicacion_incompleta"'))
      .map((l) => JSON.parse(l) as Fila);
    expect(incompletas).toHaveLength(1);
    expect(incompletas[0]).toMatchObject({ id: instagram.id, campos: ["video"] });

    // (3) con el video público sale como Reel
    instagram.video = VIDEO_URL;
    await pasada();
    expect(graph.map((p) => `${p.method} ${p.url}`)).toEqual([
      `GET ${GRAPH}/me?fields=instagram_business_account`,
      `POST ${GRAPH}/${CUENTA_IG}/media`,
      `GET ${GRAPH}/${CONTENEDOR}?fields=status_code`,
      `POST ${GRAPH}/${CUENTA_IG}/media_publish`,
    ]);
    expect(graph[1].body).toMatchObject({ caption: sembrada("instagram", "e01").texto, video_url: VIDEO_URL });
    expect(instagram).toMatchObject({
      estado: "publicada",
      id_externo: MEDIA_IG,
      publicada_en: "2027-01-06T22:30:00.000Z",
    });

    // (4) repetir no publica ni avisa de nuevo
    const enviadas = graph.length;
    await pasada();
    expect((await conN8n("/api/publicaciones/pendientes")).body).toEqual({ publicaciones: [] });
    expect(graph).toHaveLength(enviadas);
    expect(salidas.filter((s) => s.tipo === "aviso_publicacion")).toHaveLength(1);
    const otras = publicaciones.filter((p) => p !== linkedin && p !== instagram);
    expect(otras).toHaveLength(8);
    for (const p of otras) expect(p).toMatchObject({ estado: "borrador", id_externo: null });
  });

  it("INT-1 · C2 · un comentario con ESCRITURA en la publicación recién publicada sale por la cola hasta Meta una sola vez", async () => {
    Object.assign(fila("facebook", "e02"), { estado: "publicada", id_externo: POST_FB });
    reloj("2027-01-06T23:00:00.000Z");
    const antes = salidas.length;

    for (const cuerpo of [COMENTARIO_A, COMENTARIO_A, comentarioInstagram("18000000000000002", "qué caro")]) {
      expect((await deMeta(cuerpo)).status).toBe(200);
    }
    expect((await deMeta(COMENTARIO_D)).status).toBe(200);

    const nuevas = salidas.slice(antes);
    expect(nuevas.map((s) => s.destino)).toEqual(["social", "social", "social", "social"]);
    expect(nuevas.map((s) => String(s.clave)).sort()).toEqual(
      [
        `social:${COMENTARIO_FB}:dm`,
        `social:${COMENTARIO_FB}:respuesta_comentario`,
        "social:18000000000000001:dm",
        "social:18000000000000001:respuesta_comentario",
      ].sort(),
    );

    expect(interacciones).toHaveLength(3);
    const interaccion = (id: string) => interacciones.find((i) => i.id_externo === id) as Fila;
    const idInstagram = fila("instagram", "e01").id;
    expect(interaccion("18000000000000001").publicacion_id).toBe(idInstagram);
    expect(interaccion("18000000000000001").respuesta).toEqual(expect.any(String));
    expect(interaccion("18000000000000002")).toMatchObject({
      publicacion_id: idInstagram,
      respuesta: null,
      respondida_en: null,
    });
    expect(interaccion(COMENTARIO_FB).publicacion_id).toBe(fila("facebook", "e02").id);
    for (const i of interacciones) {
      // `id` y `creado_en` los pone la base (el modelo los imita)
      const escritas = Object.keys(i).filter((c) => c !== "id" && c !== "creado_en");
      expect(escritas.filter((c) => !(CAMPOS_INTERACCION as readonly string[]).includes(c))).toEqual([]);
      expect(escritas).toContain("id_externo");
    }

    const pendientes = await conN8n("/api/salidas/pendientes");
    expect(pendientes.status).toBe(200);
    type Social = { id: string; destino: "social"; tipo: string; red: string; objetivo: string; texto: string };
    const entregadas = (pendientes.body.salidas as Social[]).filter((s) => s.destino === "social");
    expect(entregadas).toHaveLength(4);
    for (const s of entregadas) {
      expect(Object.keys(s).sort()).toEqual(["destino", "id", "objetivo", "red", "texto", "tipo"]);
      expect(["instagram", "facebook"]).toContain(s.red);
    }
    const entregada = (clave: string) => {
      const s = entregadas.find((x) => x.id === porClave(clave).id);
      expect(s, clave).toBeDefined();
      return s as Social;
    };
    const meta = (clave: string) =>
      peticionMeta(entregada(clave) as unknown as Parameters<typeof peticionMeta>[0]) as {
        ruta: string;
        cuerpo: { recipient?: { id: string } };
      };
    expect(meta("social:18000000000000001:respuesta_comentario").ruta).toBe("/18000000000000001/replies");
    expect(meta("social:18000000000000001:dm").ruta).toBe("/me/messages");
    expect(meta("social:18000000000000001:dm").cuerpo.recipient?.id).toBe(PERSONA_IG);
    expect(meta(`social:${COMENTARIO_FB}:respuesta_comentario`).ruta).toBe(`/${COMENTARIO_FB}/comments`);
    expect(meta(`social:${COMENTARIO_FB}:dm`).ruta).toBe("/me/messages");
    expect(meta(`social:${COMENTARIO_FB}:dm`).cuerpo.recipient?.id).toBe(PERSONA_FB);

    dms = [
      { texto: entregada("social:18000000000000001:dm").texto, red: "instagram", utm: "e01" },
      { texto: entregada(`social:${COMENTARIO_FB}:dm`).texto, red: "facebook", utm: "e02" },
    ];

    let n = 0;
    for (const s of entregadas) {
      const r = await conN8n("/api/salidas/hecha", JSON.stringify({ id: s.id, idExterno: `meta-${++n}` }));
      expect(r.status).toBe(200);
    }
    for (const s of nuevas) expect(s.estado).toBe("hecha");
    const otra = await conN8n("/api/salidas/pendientes");
    expect((otra.body.salidas as Social[]).filter((s) => s.destino === "social")).toEqual([]);
  });

  it("INT-1 · C3 · el enlace del mensaje directo es el de la tabla y lleva a /escritura con su imagen", () => {
    expect(dms).toHaveLength(2);
    const UTMS = ["utm_campaign", "utm_content", "utm_medium", "utm_source"];
    const comparar = (obtenido: string, red: string, utm: string) => {
      const url = new URL(obtenido);
      const esperado = new URL(sembrada(red, utm).enlace);
      expect(url.origin).toBe("https://iapro.cl");
      expect(url.pathname).toBe("/escritura");
      expect([...url.searchParams.keys()].sort()).toEqual(UTMS);
      for (const p of UTMS) expect(url.searchParams.get(p), `${red} ${utm} ${p}`).toBe(esperado.searchParams.get(p));
    };

    for (const dm of dms) {
      const urls = (dm.texto.match(/https:\/\/\S+/g) ?? []).map((u) => u.replace(/[.,;:)]+$/, ""));
      expect(urls).toHaveLength(1);
      comparar(urls[0], dm.red, dm.utm);
    }
    expect(new URL(sembrada("instagram", "e01").enlace).searchParams.get("utm_source")).toBe("ig_dm");
    expect(new URL(sembrada("facebook", "e02").enlace).searchParams.get("utm_source")).toBe("fb_dm");

    const deMetaSembradas = SEMBRADAS.filter((p) => p.red !== "linkedin") as Array<Record<string, string>>;
    expect(deMetaSembradas).toHaveLength(6);
    for (const p of deMetaSembradas) {
      comparar(enlaceDm(p.red as "instagram" | "facebook", p.utm_content), p.red, p.utm_content);
    }

    const pagina = leer("src/app/escritura/page.tsx");
    expect(pagina).toContain("openGraph");
    expect(pagina).toContain("iapro-logo.png");
    expect(existsSync(new URL("public/iapro-logo.png", RAIZ))).toBe(true);
  });

  it("INT-1 · C4 · cada puerta acepta solo su firma y el token de página no entra a la app", async () => {
    reiniciar();
    reloj("2027-01-06T22:30:00.000Z");
    programar("instagram", "e01", "2027-01-06T22:00:00.000Z");
    const antes = structuredClone({ publicaciones, interacciones, salidas });
    const base = llamadas.length;

    const rechazos: Array<[string, string, Record<string, string>]> = [
      ["/api/social/meta", COMENTARIO_A, firmaN8n(COMENTARIO_A)],
      ["/api/social/meta", COMENTARIO_A, firmaMeta(COMENTARIO_A, N8N)],
    ];
    const hecha = JSON.stringify({ id: fila("instagram", "e01").id, idExterno: "1" });
    for (const [ruta, cuerpo] of [
      ["/api/publicaciones/pendientes", ""],
      ["/api/publicaciones/hecha", hecha],
      ["/api/interacciones/purgar", ""],
    ]) {
      rechazos.push([ruta, cuerpo, firmaMeta(cuerpo)], [ruta, cuerpo, firmaN8n(cuerpo, META_APP)]);
    }
    for (const [ruta, cuerpo, headers] of rechazos) {
      expect((await post(ruta, cuerpo, headers)).status, `${ruta} ${Object.keys(headers)[0]}`).toBe(401);
    }
    expect(desde(base)).toHaveLength(0);
    expect({ publicaciones, interacciones, salidas }).toEqual(antes);

    const social = await import("@/app/api/social/meta/route");
    const reto = (token: string) =>
      social.GET(
        new Request(`${APP}/api/social/meta?hub.mode=subscribe&hub.verify_token=${token}&hub.challenge=4242`),
      );
    const ajeno = await reto(N8N);
    expect(ajeno.status).toBe(403);
    expect(await ajeno.text()).not.toContain("4242");
    const propio = await reto(META_VERIFY);
    expect(propio.status).toBe(200);
    expect(await propio.text()).toBe("4242");

    for (const ruta of ["/api/publicaciones/pendientes", "/api/publicaciones/hecha", "/api/interacciones/purgar"]) {
      expect(Object.keys(await RUTAS[ruta]()), ruta).not.toContain("GET");
    }
    expect(Object.keys(social)).toEqual(expect.arrayContaining(["GET", "POST"]));

    const fuentes = (readdirSync(new URL("src/", RAIZ), { recursive: true }) as string[])
      .map((r) => r.replace(/\\/g, "/"))
      .filter((r) => /\.tsx?$/.test(r) && !r.endsWith(".test.ts"));
    expect(fuentes).toContain("lib/social.ts");
    const nombreToken = ["META", "PAGE", "TOKEN"].join("_");
    expect(fuentes.filter((r) => leer(`src/${r}`).includes(nombreToken))).toEqual([]);
  });

  it("INT-1 · C5 · el correo de LinkedIn sale armado para Brevo con el texto y el enlace de la tabla", async () => {
    reiniciar();
    reloj("2027-01-06T22:30:00.000Z");
    programar("linkedin", "e01", "2027-01-05T11:30:00.000Z");
    programar("instagram", "e01", "2027-01-06T22:00:00.000Z");
    await pasada();
    expect(salidas).toHaveLength(1);

    const base = llamadas.length;
    const r = await conN8n("/api/salidas/pendientes");
    expect(r.status).toBe(200);
    type Correo = Parameters<typeof mensajeBrevoSalida>[0] & { id: string };
    const entregadas = r.body.salidas as Array<Correo & { destino: string; tipo: string; destinatario: string }>;
    expect(entregadas).toHaveLength(1);
    expect(entregadas[0]).toMatchObject({
      id: salidas[0].id,
      destino: "correo",
      tipo: "aviso_publicacion",
      destinatario: DUENO,
    });
    expect(desde(base).filter((l) => l.metodo === "PATCH" && tabla(l) === "salidas")).toHaveLength(0);
    expect(salidas[0].intentos).toBe(0);

    const mensaje = mensajeBrevoSalida(entregadas[0], "avisos@ejemplo.cl");
    const origen = sembrada("linkedin", "e01");
    expect(mensaje.to[0].email).toBe(DUENO);
    expect(mensaje.subject).toBe("Publicación asistida en LinkedIn · e01");
    expect(String(mensaje.htmlContent).replace(/&amp;/g, "&")).toContain(origen.enlace);
    const texto = String(mensaje.textContent);
    const posiciones = [
      `Texto de la publicación: ${origen.texto}`,
      `Enlace: ${origen.enlace}`,
      `Video: ${origen.video}`,
      "Cuándo: martes 5 de enero 08:30 (hora de Chile)",
    ].map((linea) => texto.indexOf(linea));
    expect(posiciones).not.toContain(-1);
    expect([...posiciones].sort((a, b) => a - b)).toEqual(posiciones);
    for (const t of [mensaje.subject, texto, String(mensaje.htmlContent)]) expect(t).not.toMatch(/[!¡]/);

    const hecha = await conN8n("/api/salidas/hecha", JSON.stringify({ id: entregadas[0].id, idExterno: "brevo-1" }));
    expect(hecha.status).toBe(200);
    expect(salidas[0]).toMatchObject({ estado: "hecha", id_externo: "brevo-1" });
    expect((await conN8n("/api/salidas/pendientes")).body).toEqual({ salidas: [] });
  });

  it("INT-1 · C6 · la purga, la migración y la política dicen lo mismo: 90 días", async () => {
    reiniciar();
    interacciones = [{ id: uuid() }, { id: uuid() }, { id: uuid() }];
    borradasRpc = 2;
    reloj("2027-01-07T07:00:00.000Z");

    const base = llamadas.length;
    const r = await conN8n("/api/interacciones/purgar");
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ ok: true, borradas: 2 });
    expect(desde(base)).toHaveLength(1);

    const migracion = leer(MIGRACION_CARGA);
    const nombre = /create or replace function public\.(\w+)\(\)/.exec(migracion)?.[1];
    expect(nombre).toBeDefined();
    expect(desde(base)[0].url).toBe(`${SB_URL}/rest/v1/rpc/${nombre}`);
    expect(migracion).toContain("interval '90 days'");

    const esquema = leer("supabase/migrations/20261214120000_embudo_escritura.sql");
    const columnas = /create table (?:if not exists )?public\.interacciones \(([\s\S]*?)\n\);/.exec(esquema)?.[1] ?? "";
    for (const campo of CAMPOS_INTERACCION) expect(columnas, campo).toMatch(new RegExp(`^\\s*${campo}\\s`, "m"));

    const linea = (ruta: string, inicio: string) => leer(ruta).split("\n").find((l) => l.startsWith(inicio)) ?? "";
    expect(linea("content/legal/privacidad.md", "| Meta (Instagram y Facebook) |")).toContain("90 días");
    expect(
      linea("content/legal/privacidad.md", "- Comentarios y mensajes que nos dejas en Instagram y Facebook:"),
    ).toContain("90 días");
    expect(linea("docs/embudo-escritura/06-videos-y-sesiones.md", "| **Meta for Developers**")).toContain(
      "Meta (Instagram y Facebook)",
    );

    const workflow = JSON.parse(leer("n8n/workflows/pruebas/embudo-salidas.json")) as {
      nodes: Array<{ name: string; parameters: { jsCode?: string } }>;
    };
    const nodo = workflow.nodes.find((n) => n.name === "Purga de interacciones");
    expect(nodo?.parameters.jsCode).toContain(RUTA_PURGA_INTERACCIONES);
  });

  it("INT-1 · C7 · la palabra que piden las publicaciones es la que la app reconoce", () => {
    const documento = leer("docs/embudo-escritura/publicaciones.md");
    const inicio = documento.indexOf("## 2. Palabra clave y respuesta");
    const fin = documento.indexOf("## 3.", inicio);
    expect(inicio).toBeGreaterThanOrEqual(0);
    expect(fin).toBeGreaterThan(inicio);
    expect(documento.slice(inicio, fin)).toContain("**ESCRITURA**");

    const conPalabra = SEMBRADAS.filter((p) => p.red !== "linkedin");
    const sinPalabra = SEMBRADAS.filter((p) => p.red === "linkedin");
    expect(conPalabra).toHaveLength(6);
    expect(sinPalabra).toHaveLength(4);
    for (const p of conPalabra) {
      expect(p.texto).toContain("Comenta ESCRITURA");
      expect(contienePalabraClave(String(p.texto))).toBe(true);
    }
    expect(contienePalabraClave("ESCRITURA")).toBe(true);
    for (const p of sinPalabra) expect(p.texto).not.toContain("Comenta ESCRITURA");
  });

  it("INT-1 · C8 · con Supabase caído todo responde 502 sin datos de la persona ni secretos", async () => {
    reiniciar();
    Object.assign(fila("instagram", "e01"), {
      estado: "publicada",
      id_externo: MEDIA_IG,
      video: VIDEO_URL,
      programada_para: "2027-01-06T22:00:00.000Z",
      publicada_en: "2027-01-06T22:30:00.000Z",
    });
    reloj("2027-01-06T23:30:00.000Z");
    supabaseCaido = true;
    limpiarLogs();
    const enviadas = graph.length;
    const base = llamadas.length;

    expect((await conN8n("/api/publicaciones/pendientes")).status).toBe(502);
    expect((await deMeta(COMENTARIO_A)).status).toBe(502);
    expect((await conN8n("/api/interacciones/purgar")).status).toBe(502);
    expect((await conN8n("/api/salidas/pendientes")).status).toBe(502);
    const error = await pasada().then(
      () => null,
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(Error);
    expect(graph).toHaveLength(enviadas);
    expect(desde(base).length).toBeGreaterThanOrEqual(5);

    const registradas = lineas();
    expect(registradas.length).toBeGreaterThanOrEqual(5);
    const prohibidos = [
      "persona.prueba",
      PERSONA_IG,
      "Quiero la ESCRITURA",
      DUENO,
      N8N,
      META_APP,
      META_VERIFY,
      TOKEN_PAGINA,
    ];
    for (const texto of [...registradas, (error as Error).message]) {
      for (const prohibido of prohibidos) expect(texto).not.toContain(prohibido);
    }
  });
});

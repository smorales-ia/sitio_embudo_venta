import * as crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { verificarFirma } from "@/lib/firma";
import {
  contenedorInstagram,
  firmar,
  pasadaPublicaciones,
  publicarInstagram,
  videoFacebook,
} from "../../n8n/codigo/publicaciones.mjs";

// RF-58 · workflow embudo-publicaciones: n8n pide, publica con la API Graph y confirma; la app decide qué toca.
// `httpRequest` y la espera simulados: nunca red real. Datos inventados.
const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => {
  try {
    return readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");
  } catch {
    return ""; // aún no existe: cada criterio falla por su aserción
  }
};

const MARCA_INICIO = "// <bloque-puro publicaciones>";
const MARCA_FIN = "// </bloque-puro>";
const bloque = (texto: string) => {
  const i = texto.indexOf(MARCA_INICIO);
  const f = texto.indexOf(MARCA_FIN);
  expect(i).toBeGreaterThanOrEqual(0);
  expect(f).toBeGreaterThan(i);
  return texto.slice(i, f + MARCA_FIN.length);
};

const textoJson = leer("n8n/workflows/pruebas/embudo-publicaciones.json");
const workflow = (textoJson ? JSON.parse(textoJson) : { name: "", active: true, nodes: [] }) as {
  name: string;
  active: boolean;
  settings?: { timezone?: string };
  nodes: Array<{ name: string; type: string; parameters: { jsCode?: string; rule?: unknown } }>;
};
const codigoNodo = workflow.nodes.find((n) => n.type === "n8n-nodes-base.code")?.parameters.jsCode ?? "";

const SECRETO = "prueba-prueba-prueba";
const TOKEN = "token-prueba";
const AHORA_MS = 1799150400000; // 2027-01-05T12:00:00.000Z
const APP = "https://app.ejemplo.cl";
const GRAPH = "https://graph.facebook.com/v21.0";
const VIDEO = "https://videos.ejemplo.cl/v1-e01.mp4";
const TEXTO = "Texto de prueba";
const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const publicacion = (n: number, red: "instagram" | "facebook") => ({ id: id(n), red, video: VIDEO, texto: TEXTO });
type Publicacion = ReturnType<typeof publicacion>;

interface Peticion {
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: unknown;
}

interface Simulado {
  publicaciones?: Publicacion[];
  /** Respuesta de Meta (o la app, en una confirmación) para una petición; `undefined` = la de siempre. */
  responder?: (p: Peticion) => unknown;
}

/** App y API Graph simuladas. Un `responder` que devuelve un `Error` hace fallar la petición. */
function httpSimulado({ publicaciones = [], responder }: Simulado = {}) {
  return vi.fn(async (p: Peticion): Promise<unknown> => {
    const propia = responder?.(p);
    if (propia instanceof Error) throw propia;
    if (propia !== undefined) return propia;
    if (p.url === `${APP}/api/publicaciones/pendientes`) return { publicaciones };
    if (p.url === `${APP}/api/publicaciones/hecha`) return { ok: true };
    if (p.url === `${GRAPH}/me/videos`) return { id: "F1" };
    if (p.url === `${GRAPH}/me?fields=instagram_business_account`) return { instagram_business_account: { id: "IG1" } };
    if (p.url === `${GRAPH}/IG1/media`) return { id: "K1" };
    if (p.url === `${GRAPH}/K1?fields=status_code`) return { status_code: "FINISHED" };
    if (p.url === `${GRAPH}/IG1/media_publish`) return { id: "M1" };
    throw new Error(`Petición inesperada: ${p.method} ${p.url}`);
  });
}
type Http = ReturnType<typeof httpSimulado>;

const pasada = (httpRequest: Http, esperar = vi.fn(async (_ms: number) => {})) =>
  pasadaPublicaciones({
    httpRequest,
    crypto,
    app: APP,
    secreto: SECRETO,
    token: TOKEN,
    ahoraMs: AHORA_MS,
    esperar,
  } as unknown as Parameters<typeof pasadaPublicaciones>[0]);

const peticiones = (h: Http) => h.mock.calls.map(([p]) => p);
const rutas = (h: Http) => peticiones(h).map((p) => `${p.method} ${p.url}`);
const json = (body: unknown) => (typeof body === "string" ? (JSON.parse(body) as unknown) : body);
const confirmaciones = (h: Http) => peticiones(h).filter((p) => p.url === `${APP}/api/publicaciones/hecha`);
const firmaValida = (p: Peticion) =>
  verificarFirma({
    cuerpo: String(p.body),
    firma: p.headers?.["X-Iapro-Firma"],
    secreto: SECRETO,
    ahora: new Date(AHORA_MS),
  });
const errorHttp = (status: number) =>
  Object.assign(new Error(`Request failed: detalle de Meta con ${TOKEN}`), { response: { status } });

describe("RF-58 · workflow embudo-publicaciones", () => {
  it("C15 · copia idéntica del JSON, cada hora", () => {
    expect(workflow.name).toBe("embudo-publicaciones");
    const disparo = workflow.nodes.filter((n) => n.type === "n8n-nodes-base.scheduleTrigger");
    expect(disparo).toHaveLength(1);
    expect(disparo[0].parameters.rule).toEqual({ interval: [{ field: "hours", hoursInterval: 1 }] });
    expect(workflow.nodes.filter((n) => n.type === "n8n-nodes-base.code")).toHaveLength(1);
    for (const tipo of ["n8n-nodes-base.if", "n8n-nodes-base.switch", "n8n-nodes-base.filter"]) {
      expect(workflow.nodes.filter((n) => n.type === tipo)).toHaveLength(0);
    }
    expect(workflow.active).toBe(false);
    expect(workflow.settings?.timezone).toBe("America/Santiago");
    expect(textoJson).not.toContain("credentials");
    expect(bloque(codigoNodo)).toBe(bloque(leer("n8n/codigo/publicaciones.mjs")));
  });

  it("C16 · firma igual que la app y usa solo el token de Meta", () => {
    const firma = firmar(crypto, "", SECRETO, AHORA_MS);
    expect(verificarFirma({ cuerpo: "", firma, secreto: SECRETO, ahora: new Date(AHORA_MS) })).toBe(true);
    for (const trozo of [
      "/api/publicaciones/pendientes",
      "/api/publicaciones/hecha",
      "X-Iapro-Firma",
      "$env.APP_URL",
      "$env.N8N_HMAC_SECRET",
      "$env.META_PAGE_TOKEN",
    ]) {
      expect(codigoNodo).toContain(trozo);
    }
    for (const trozo of ["HUBSPOT_TOKEN", "BREVO_API_KEY", "api.hubapi.com"]) expect(codigoNodo).not.toContain(trozo);
  });

  it("C17 · publica el video de Facebook y confirma su id", async () => {
    expect(videoFacebook(publicacion(2, "facebook"))).toEqual({
      ruta: "/me/videos",
      cuerpo: { file_url: VIDEO, description: TEXTO },
    });

    const h = httpSimulado({ publicaciones: [publicacion(2, "facebook")] });
    await pasada(h);

    expect(rutas(h)).toEqual([
      `POST ${APP}/api/publicaciones/pendientes`,
      `POST ${GRAPH}/me/videos`,
      `POST ${APP}/api/publicaciones/hecha`,
    ]);
    const [pide, publica, confirma] = peticiones(h);
    expect(pide.body).toBe("");
    expect(firmaValida(pide)).toBe(true);
    expect(publica.headers?.Authorization).toBe(`Bearer ${TOKEN}`);
    expect(json(publica.body)).toEqual({ file_url: VIDEO, description: TEXTO });
    expect(confirma.body).toBe(`{"id":"${id(2)}","idExterno":"F1"}`);
    expect(firmaValida(confirma)).toBe(true);
  });

  it("C17 · el nodo corre como en n8n, con sus variables", async () => {
    const h = httpSimulado({ publicaciones: [publicacion(2, "facebook")] });
    const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor as new (
      ...argumentos: string[]
    ) => (this: unknown, ...valores: unknown[]) => Promise<unknown>;
    const nodo = new AsyncFunction("require", "$env", codigoNodo);
    expect(codigoNodo).not.toBe("");
    await nodo.call(
      { helpers: { httpRequest: h } },
      (modulo: string) => (modulo === "crypto" ? crypto : undefined),
      { APP_URL: `${APP}/`, N8N_HMAC_SECRET: SECRETO, META_PAGE_TOKEN: TOKEN },
    );
    expect(rutas(h)).toEqual([
      `POST ${APP}/api/publicaciones/pendientes`,
      `POST ${GRAPH}/me/videos`,
      `POST ${APP}/api/publicaciones/hecha`,
    ]);
    expect(peticiones(h)[1].headers?.Authorization).toBe(`Bearer ${TOKEN}`);
  });

  it("C18 · el Reel pasa por contenedor, espera y publicar", async () => {
    expect(contenedorInstagram("IG1", publicacion(1, "instagram"))).toEqual({
      ruta: "/IG1/media",
      cuerpo: { media_type: "REELS", video_url: VIDEO, caption: TEXTO },
    });
    expect(publicarInstagram("IG1", "K1")).toEqual({ ruta: "/IG1/media_publish", cuerpo: { creation_id: "K1" } });

    let consultas = 0;
    const h = httpSimulado({
      publicaciones: [publicacion(1, "instagram")],
      responder: (p) =>
        p.url === `${GRAPH}/K1?fields=status_code`
          ? { status_code: ++consultas === 1 ? "IN_PROGRESS" : "FINISHED" }
          : undefined,
    });
    const esperas: Array<[number, number]> = [];
    const esperar = vi.fn(async (ms: number) => {
      esperas.push([ms, consultas]);
    });
    await pasada(h, esperar);

    expect(rutas(h)).toEqual([
      `POST ${APP}/api/publicaciones/pendientes`,
      `GET ${GRAPH}/me?fields=instagram_business_account`,
      `POST ${GRAPH}/IG1/media`,
      `GET ${GRAPH}/K1?fields=status_code`,
      `GET ${GRAPH}/K1?fields=status_code`,
      `POST ${GRAPH}/IG1/media_publish`,
      `POST ${APP}/api/publicaciones/hecha`,
    ]);
    expect(esperas).toContainEqual([10000, 1]); // entre la primera consulta y la segunda
    for (const p of peticiones(h).filter((x) => x.url.startsWith(GRAPH))) {
      expect(p.headers?.Authorization).toBe(`Bearer ${TOKEN}`);
    }
    expect(json(peticiones(h)[2].body)).toEqual({ media_type: "REELS", video_url: VIDEO, caption: TEXTO });
    expect(json(peticiones(h)[5].body)).toEqual({ creation_id: "K1" });
    expect(confirmaciones(h)[0].body).toBe(`{"id":"${id(1)}","idExterno":"M1"}`);
  });

  it("C19 · un fallo de Meta se confirma con error y sigue con la otra", async () => {
    const h = httpSimulado({
      publicaciones: [publicacion(2, "facebook"), publicacion(1, "instagram")],
      responder: (p) => {
        if (p.url === `${GRAPH}/me/videos`) return errorHttp(400);
        if (p.url === `${GRAPH}/K1?fields=status_code`) return { status_code: "IN_PROGRESS" };
        return undefined;
      },
    });
    const esperar = vi.fn(async (_ms: number) => {});
    await pasada(h, esperar);

    expect(peticiones(h).filter((p) => p.url === `${GRAPH}/K1?fields=status_code`)).toHaveLength(30);
    expect(peticiones(h).filter((p) => p.url === `${GRAPH}/IG1/media_publish`)).toHaveLength(0);
    expect(esperar).toHaveBeenCalledWith(10000);
    expect(confirmaciones(h).map((p) => p.body)).toEqual([
      `{"id":"${id(2)}","error":"Meta respondió 400"}`,
      `{"id":"${id(1)}","error":"Meta no terminó de procesar el video"}`,
    ]);
    for (const p of confirmaciones(h)) expect(firmaValida(p)).toBe(true);
  });

  it("C20 · una confirmación perdida termina la pasada en error", async () => {
    let confirmadas = 0;
    const h = httpSimulado({
      publicaciones: [publicacion(2, "facebook"), publicacion(4, "facebook")],
      responder: (p) =>
        p.url === `${APP}/api/publicaciones/hecha` && ++confirmadas === 1 ? new Error("sin respuesta") : undefined,
    });
    const lanzado: unknown = await pasada(h).then(
      () => null,
      (e: unknown) => e,
    );

    expect(peticiones(h).filter((p) => p.url === `${GRAPH}/me/videos`)).toHaveLength(2);
    expect(confirmaciones(h).map((p) => (json(p.body) as { id: string }).id)).toEqual([id(2), id(4)]);
    expect(lanzado).toBeInstanceOf(Error);
    const { message } = lanzado as Error;
    expect(message).toContain("1 publicación sin confirmar");
    for (const trozo of [id(2), id(4), TOKEN, SECRETO]) expect(message).not.toContain(trozo);

    const vacia = httpSimulado();
    await expect(pasada(vacia)).resolves.toEqual({ publicaciones: 0 });
    expect(rutas(vacia)).toEqual([`POST ${APP}/api/publicaciones/pendientes`]);
  });
});

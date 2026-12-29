import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { manejarPendientesPublicaciones, manejarPublicacionHecha } from "@/lib/publicaciones";
import { armarSalida } from "@/lib/salidas";

// RF-58 · las dos rutas firmadas de `publicaciones`: qué toca publicar y qué estado queda lo decide la app.
// Todo con fetch, sleep, reloj y logger simulados: nunca red real. Datos inventados.
const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");

const SECRETO = "prueba-prueba-prueba";
const SB = { url: "https://abcdefghijklmnopqrst.supabase.co", key: "sb_secret_x" };
const AHORA = new Date("2027-01-05T12:00:00.000Z");
const DUENO = "dueno@ejemplo.cl";
const VIDEO = "https://videos.ejemplo.cl/v1-e01.mp4";
const TEXTO = "Texto de prueba";
const ENLACE =
  "https://iapro.cl/escritura?utm_source=linkedin&utm_medium=social&utm_campaign=escritura&utm_content=e01";
const VENCIDA = "2027-01-05T11:30:00.000Z";
const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;

type Fila = Record<string, unknown>;
const fila = (n: number, red: string, extra: Fila = {}): Fila => ({
  id: id(n),
  red,
  video: VIDEO,
  texto: TEXTO,
  utm_content: "e01",
  enlace: ENLACE,
  programada_para: VENCIDA,
  estado: "programada",
  id_externo: null,
  publicada_en: null,
  ...extra,
});

function firmar(cuerpo: string, ahora = AHORA, secreto = SECRETO) {
  const t = Math.floor(ahora.getTime() / 1000);
  return `t=${t},v1=${createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex")}`;
}

interface Simulado {
  /** Filas que devuelve el GET a `publicaciones`, o el estado HTTP con que falla. */
  publicaciones?: Fila[] | number;
  /** Estado HTTP del POST a `salidas` (por defecto 201). */
  salidas?: number;
  /** Estado HTTP del PATCH a `publicaciones` (por defecto 204). */
  parche?: number;
}

function supabaseSimulado(o: Simulado = {}) {
  return vi.fn<typeof fetch>(async (_url, init) => {
    const metodo = init?.method ?? "GET";
    if (metodo === "POST") {
      const status = o.salidas ?? 201;
      return new Response(status < 300 ? null : "{}", { status });
    }
    if (metodo === "PATCH") {
      const status = o.parche ?? 204;
      return new Response(status === 204 ? null : "{}", { status });
    }
    const l = o.publicaciones ?? [];
    return typeof l === "number"
      ? new Response("{}", { status: l })
      : new Response(JSON.stringify(l), { status: 200 });
  });
}

type F = ReturnType<typeof supabaseSimulado>;
const llamadas = (f: F, metodo: "GET" | "POST" | "PATCH") =>
  f.mock.calls
    .filter(([, init]) => (init?.method ?? "GET") === metodo)
    .map(([url, init]) => ({
      url: String(url),
      headers: (init?.headers ?? {}) as Record<string, string>,
      body: init?.body === undefined ? undefined : (JSON.parse(String(init.body)) as Record<string, unknown>),
    }));
const metodos = (f: F) => f.mock.calls.map(([, init]) => init?.method ?? "GET");

const loggerSimulado = () => ({ log: vi.fn(), error: vi.fn() });
type Logger = ReturnType<typeof loggerSimulado>;
const textoLogs = (l: Logger) => [...l.log.mock.calls, ...l.error.mock.calls].map((c) => String(c[0])).join("\n");
const eventos = (l: Logger, evento: string) =>
  [...l.log.mock.calls, ...l.error.mock.calls]
    .map((c) => JSON.parse(String(c[0])) as Record<string, unknown>)
    .filter((e) => e.evento === evento);

const sinEspera = vi.fn(async () => {});

interface Extra {
  secreto?: string | undefined;
  supabase?: typeof SB | null;
  firma?: string | null;
  emailDueno?: string | undefined;
}

async function pendientes(fetchImpl: F, extra: Extra = {}) {
  const logger = loggerSimulado();
  const r = await manejarPendientesPublicaciones({
    cuerpo: "",
    firma: firmar(""),
    secreto: SECRETO,
    supabase: SB,
    emailDueno: DUENO,
    ahora: AHORA,
    fetchImpl,
    sleep: sinEspera,
    logger,
    ...extra,
  });
  return { r, logger };
}

async function hecha(fetchImpl: F, cuerpo: string, extra: Omit<Extra, "emailDueno"> = {}) {
  const logger = loggerSimulado();
  const r = await manejarPublicacionHecha({
    cuerpo,
    firma: firmar(cuerpo),
    secreto: SECRETO,
    supabase: SB,
    ahora: AHORA,
    fetchImpl,
    sleep: sinEspera,
    logger,
    ...extra,
  });
  return { r, logger };
}

const CONFIRMACION = JSON.stringify({ id: id(1), idExterno: "17900000000000001" });
const RUTAS = ["/api/publicaciones/pendientes", "/api/publicaciones/hecha"] as const;
const urlParche = (n: number) => `${SB.url}/rest/v1/publicaciones?id=eq.${id(n)}&estado=eq.programada`;
const URL_COLA = `${SB.url}/rest/v1/salidas?on_conflict=clave`;

/** Atiende la fila de LinkedIn y devuelve la carga del correo que quedó en la cola. */
async function cargaDelAviso(extra: Fila = {}) {
  const f = supabaseSimulado({ publicaciones: [fila(3, "linkedin", extra)] });
  await pendientes(f);
  const posts = llamadas(f, "POST");
  expect(posts).toHaveLength(1);
  return posts[0].body?.carga as { destinatario: string; asunto: string; texto: string; html: string };
}

describe("RF-58 · publicaciones", () => {
  it("C1 · 503 sin configuración", async () => {
    const casos: Array<[Extra, string]> = [
      [{ secreto: undefined }, "N8N_HMAC_SECRET"],
      [{ supabase: null }, "supabase"],
    ];
    for (const [extra, falta] of casos) {
      const f = supabaseSimulado({ publicaciones: [fila(1, "instagram")] });
      const a = await pendientes(f, extra);
      const b = await hecha(f, CONFIRMACION, extra);
      for (const [{ r, logger }, ruta] of [[a, RUTAS[0]], [b, RUTAS[1]]] as const) {
        expect(r).toEqual({ status: 503, body: { ok: false } });
        expect(eventos(logger, "publicaciones_sin_config")).toEqual([
          expect.objectContaining({ ruta, falta }),
        ]);
      }
      expect(f).not.toHaveBeenCalled();
    }
  });

  it("C2 · 401 sin firma válida", async () => {
    const vieja = new Date(AHORA.getTime() - 600_000);
    const f = supabaseSimulado({ publicaciones: [fila(1, "instagram")] });
    const casos: Array<[string | null, string | null]> = [
      [null, null],
      [firmar("", AHORA, "otro-secreto"), firmar(CONFIRMACION, AHORA, "otro-secreto")],
      [firmar("", vieja), firmar(CONFIRMACION, vieja)],
    ];
    for (const [firmaPendientes, firmaHecha] of casos) {
      expect((await pendientes(f, { firma: firmaPendientes })).r).toEqual({ status: 401, body: { ok: false } });
      expect((await hecha(f, CONFIRMACION, { firma: firmaHecha })).r).toEqual({ status: 401, body: { ok: false } });
    }
    expect(f).not.toHaveBeenCalled();
  });

  it("C3 · entrega solo las programadas vencidas", async () => {
    const f = supabaseSimulado({
      publicaciones: [
        fila(1, "instagram"),
        fila(2, "facebook"),
        fila(4, "instagram", { programada_para: "2027-01-05T13:00:00.000Z" }),
        fila(5, "facebook", { estado: "publicada" }),
      ],
    });
    const { r } = await pendientes(f);

    const lecturas = llamadas(f, "GET");
    expect(lecturas).toHaveLength(1);
    expect(lecturas[0].url.startsWith(`${SB.url}/rest/v1/publicaciones?`)).toBe(true);
    for (const filtro of [
      "estado=eq.programada",
      `programada_para=lte.${encodeURIComponent(AHORA.toISOString())}`,
      "order=programada_para.asc",
      "limit=50",
    ]) {
      expect(lecturas[0].url).toContain(filtro);
    }
    expect(r).toEqual({
      status: 200,
      body: {
        publicaciones: [
          { id: id(1), red: "instagram", video: VIDEO, texto: TEXTO },
          { id: id(2), red: "facebook", video: VIDEO, texto: TEXTO },
        ],
      },
    });
    expect(metodos(f)).toEqual(["GET"]);
  });

  it("C4 · una publicación sin video ni texto no se entrega", async () => {
    const f = supabaseSimulado({
      publicaciones: [
        fila(1, "instagram", { video: "v1-publicidad-e01.mp4" }),
        fila(2, "facebook", { texto: "  " }),
        fila(4, "facebook"),
      ],
    });
    const { r, logger } = await pendientes(f);

    expect(r).toEqual({
      status: 200,
      body: { publicaciones: [{ id: id(4), red: "facebook", video: VIDEO, texto: TEXTO }] },
    });
    expect(llamadas(f, "PATCH")).toHaveLength(0);
    expect(eventos(logger, "publicacion_incompleta")).toEqual([
      expect.objectContaining({ id: id(1), campos: ["video"] }),
      expect.objectContaining({ id: id(2), campos: ["texto"] }),
    ]);
    expect(textoLogs(logger)).not.toContain("v1-publicidad-e01.mp4");
    expect(textoLogs(logger)).not.toContain(TEXTO);
  });

  it("C5 · linkedin sin app queda asistida y avisa", async () => {
    const f = supabaseSimulado({ publicaciones: [fila(3, "linkedin")] });
    const { r, logger } = await pendientes(f);

    expect(r).toEqual({ status: 200, body: { publicaciones: [] } });
    expect(metodos(f)).toEqual(["GET", "POST", "PATCH"]);

    const [post] = llamadas(f, "POST");
    expect(post.url).toBe(URL_COLA);
    expect(post.headers.Prefer).toBe("resolution=ignore-duplicates,return=minimal");
    expect(post.body).toMatchObject({
      destino: "correo",
      tipo: "aviso_publicacion",
      clave: `aviso_publicacion:${id(3)}`,
      carga: { destinatario: DUENO, asunto: "Publicación asistida en LinkedIn · e01" },
    });
    expect(post.body?.lead_id ?? null).toBeNull();

    const carga = post.body?.carga as { texto: string };
    const lineas = [
      `Texto de la publicación: ${TEXTO}`,
      `Enlace: ${ENLACE}`,
      `Video: ${VIDEO}`,
      "Cuándo: martes 5 de enero 08:30 (hora de Chile)",
    ];
    const posiciones = lineas.map((l) => carga.texto.split("\n").indexOf(l));
    expect(posiciones.every((p) => p >= 0)).toBe(true);
    expect([...posiciones].sort((a, b) => a - b)).toEqual(posiciones);
    // El correo sale por la cola de siempre: `embudo-salidas` tiene que poder armarlo.
    const armado = armarSalida({ id: id(9), destino: "correo", tipo: "aviso_publicacion", intentos: 0, carga });
    expect(armado.ok).toBe(true);

    const [parche] = llamadas(f, "PATCH");
    expect(parche.url).toBe(urlParche(3));
    expect(parche.body).toEqual({ estado: "asistida" });
    expect(textoLogs(logger)).not.toContain(DUENO);
  });

  it("C6 · sin EMAIL_AVISOS_DUENO queda asistida y el aviso en los logs", async () => {
    for (const emailDueno of [undefined, "  "]) {
      const f = supabaseSimulado({ publicaciones: [fila(3, "linkedin")] });
      const { r, logger } = await pendientes(f, { emailDueno });

      expect(r).toEqual({ status: 200, body: { publicaciones: [] } });
      expect(llamadas(f, "POST")).toHaveLength(0);
      const parches = llamadas(f, "PATCH");
      expect(parches).toHaveLength(1);
      expect(parches[0].url).toBe(urlParche(3));
      expect(parches[0].body).toEqual({ estado: "asistida" });
      const avisos = eventos(logger, "publicacion_aviso_sin_destinatario");
      expect(avisos).toHaveLength(1);
      expect(avisos[0]).toMatchObject({ id: id(3), asunto: "Publicación asistida en LinkedIn · e01" });
      for (const trozo of [TEXTO, ENLACE, VIDEO]) expect(avisos[0].texto).toContain(trozo);
    }
  });

  it("C7 · si la cola falla la fila espera y el reintento la cierra", async () => {
    const publicaciones = [fila(3, "linkedin"), fila(1, "instagram")];
    const caida = supabaseSimulado({ publicaciones, salidas: 500 });
    const primera = await pendientes(caida);

    const intentos = llamadas(caida, "POST");
    expect(intentos).toHaveLength(2);
    expect(llamadas(caida, "PATCH")).toHaveLength(0);
    expect(eventos(primera.logger, "publicacion_aviso_no_encolado")).toEqual([
      expect.objectContaining({ id: id(3), status: 500, intentos: 2 }),
    ]);
    expect(primera.r).toEqual({
      status: 200,
      body: { publicaciones: [{ id: id(1), red: "instagram", video: VIDEO, texto: TEXTO }] },
    });

    const sana = supabaseSimulado({ publicaciones, salidas: 201 });
    await pendientes(sana);
    const posts = llamadas(sana, "POST");
    expect(posts).toHaveLength(1);
    expect(posts[0].body?.clave).toBe(intentos[0].body?.clave);
    expect(posts[0].body?.clave).toBe(`aviso_publicacion:${id(3)}`);
    const parches = llamadas(sana, "PATCH");
    expect(parches).toHaveLength(1);
    expect(parches[0].url).toBe(urlParche(3));
    expect(parches[0].body).toEqual({ estado: "asistida" });
  });

  it("C8 · Supabase caído responde 502", async () => {
    const f = supabaseSimulado({ publicaciones: 500 });
    const { r, logger } = await pendientes(f);

    expect(r).toEqual({ status: 502, body: { ok: false } });
    expect(metodos(f)).toEqual(["GET", "GET"]);
    expect(eventos(logger, "publicaciones_supabase_fallido")).toEqual([
      expect.objectContaining({ ruta: RUTAS[0], status: 500, intentos: 2 }),
    ]);
  });

  it("C9 · hecha guarda id_externo", async () => {
    const f = supabaseSimulado({ publicaciones: [fila(1, "instagram")] });
    const { r } = await hecha(f, CONFIRMACION);

    expect(r).toEqual({ status: 200, body: { ok: true } });
    expect(metodos(f)).toEqual(["GET", "PATCH"]);
    expect(llamadas(f, "GET")[0].url).toBe(`${SB.url}/rest/v1/publicaciones?select=id,estado&id=eq.${id(1)}&limit=1`);
    const [parche] = llamadas(f, "PATCH");
    expect(parche.url).toBe(urlParche(1));
    expect(parche.body).toEqual({
      estado: "publicada",
      id_externo: "17900000000000001",
      publicada_en: "2027-01-05T12:00:00.000Z",
    });
  });

  it("C10 · un error de Meta deja la publicación fallida", async () => {
    const f = supabaseSimulado({ publicaciones: [fila(2, "facebook")] });
    const { r, logger } = await hecha(f, JSON.stringify({ id: id(2), error: "Meta respondió 400" }));

    expect(r).toEqual({ status: 200, body: { ok: true } });
    const parches = llamadas(f, "PATCH");
    expect(parches).toHaveLength(1);
    expect(parches[0].url).toBe(urlParche(2));
    expect(parches[0].body).toEqual({ estado: "fallida" });
    expect(eventos(logger, "publicacion_fallida")).toEqual([
      expect.objectContaining({ id: id(2), error: "Meta respondió 400" }),
    ]);

    const largo = await hecha(
      supabaseSimulado({ publicaciones: [fila(2, "facebook")] }),
      JSON.stringify({ id: id(2), error: "x".repeat(1500) }),
    );
    expect(largo.r).toEqual({ status: 200, body: { ok: true } });
    expect(eventos(largo.logger, "publicacion_fallida")[0].error).toBe("x".repeat(1000));
  });

  it("C11 · hecha es idempotente y valida el cuerpo", async () => {
    const publicada = supabaseSimulado({ publicaciones: [fila(1, "instagram", { estado: "publicada" })] });
    const repetida = await hecha(publicada, JSON.stringify({ id: id(1), idExterno: "otro" }));
    expect(repetida.r).toEqual({ status: 200, body: { ok: true } });
    expect(metodos(publicada)).toEqual(["GET"]);

    const vacia = supabaseSimulado({ publicaciones: [] });
    expect((await hecha(vacia, CONFIRMACION)).r).toEqual({ status: 404, body: { ok: false } });
    expect(metodos(vacia)).toEqual(["GET"]);

    const sinLlamar = supabaseSimulado({ publicaciones: [fila(1, "instagram")] });
    for (const cuerpo of [
      "hola",
      JSON.stringify({ id: "no-es-uuid", idExterno: "1" }),
      JSON.stringify({ id: id(1) }),
      JSON.stringify({ id: id(1), idExterno: "1", error: "x" }),
    ]) {
      expect({ cuerpo, r: (await hecha(sinLlamar, cuerpo)).r }).toEqual({
        cuerpo,
        r: { status: 400, body: { ok: false } },
      });
    }
    expect(sinLlamar).not.toHaveBeenCalled();
  });

  it("C12 · publicada sin guardar deja rastro con los ids", async () => {
    const f = supabaseSimulado({ publicaciones: [fila(1, "instagram")], parche: 500 });
    const { r, logger } = await hecha(f, CONFIRMACION);

    expect(r).toEqual({ status: 502, body: { ok: false } });
    expect(metodos(f)).toEqual(["GET", "PATCH", "PATCH"]);
    expect(eventos(logger, "publicacion_sin_guardar")).toEqual([
      expect.objectContaining({ id: id(1), id_externo: "17900000000000001" }),
    ]);
  });

  it("C13 · los rótulos del aviso salen de publicaciones.md", async () => {
    const rotulos = ["Texto de la publicación", "Enlace", "Video", "Cuándo"];
    const encabezados = leer("docs/embudo-escritura/publicaciones.md")
      .split("\n")
      .find((l) => l.startsWith("| # |"));
    const columnas = (encabezados ?? "").split("|").map((c) => c.trim());
    for (const rotulo of rotulos) expect(columnas).toContain(rotulo);

    const carga = await cargaDelAviso();
    for (const rotulo of rotulos) {
      expect(carga.texto.split("\n").some((l) => l.startsWith(`${rotulo}: `))).toBe(true);
      expect(carga.html).toContain(rotulo);
    }
    const contenido = leer("src/content/publicaciones.ts");
    for (const rotulo of [...rotulos, "Publicación asistida en LinkedIn · "]) expect(contenido).toContain(rotulo);
    expect((await cargaDelAviso({ utm_content: "v2" })).asunto).toBe("Publicación asistida en LinkedIn · v2");

    for (const parte of [carga.asunto, carga.texto, carga.html.replace(/<!doctype[^>]*>/i, "")]) {
      expect(parte).not.toMatch(/[!¡]/);
      expect(parte).not.toMatch(/\{[^{}]*\}/);
    }

    const conMarcas = await cargaDelAviso({ texto: "Texto <b> de prueba" });
    expect(conMarcas.html).toContain("&lt;b&gt;");
    expect(conMarcas.html).not.toContain("<b>");
  });
});

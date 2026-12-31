import { createHmac } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { social } from "@/content/social";
import {
  contienePalabraClave,
  crearLimitador,
  enlaceDm,
  manejarVerificacionMeta,
  manejarWebhookMeta,
} from "@/lib/social";

// RF-59 · el aviso de Meta: la app verifica la firma, decide qué responder y deja la respuesta en la cola `salidas`.
// Todo con fetch, sleep, reloj y logger simulados: nunca red real. Datos y secretos inventados.
const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");

const SECRETO = "secreto-app-prueba";
const TOKEN = "token-verificacion-prueba";
const RETO = "1158201444";
const SB = { url: "https://abcdefghijklmnopqrst.supabase.co", key: "sb_secret_x" };
const AHORA = new Date("2026-12-30T15:00:00.000Z");

const CUENTA_IG = "17841400000000000";
const PAGINA_FB = "100000000000000";
const PERSONA_IG = "17841400000000001";
const PERSONA_FB = "200000000000001";
const MEDIA_IG = "18000000000000100";
const POST_FB = "100000000000000_100000000000200";
const COMENTARIO_IG = "18000000000000001";
const COMENTARIO_FB = "100000000000200_100000000000300";
const TEXTO_IG = "Quiero la ESCRITURA, gracias";

const PUBLICACIONES = [
  { id: "pub-ig-1", red: "instagram", id_externo: MEDIA_IG, utm_content: "e01" },
  { id: "pub-fb-1", red: "facebook", id_externo: POST_FB, utm_content: "e02" },
];

const enlace = (origen: "ig_dm" | "fb_dm", contenido: string) =>
  `https://iapro.cl/escritura?utm_source=${origen}&utm_medium=social&utm_campaign=escritura&utm_content=${contenido}`;

const URL_SALIDAS = `${SB.url}/rest/v1/salidas?on_conflict=clave`;
const URL_INTERACCIONES = `${SB.url}/rest/v1/interacciones?on_conflict=id_externo`;
const CLAVES_INTERACCION = [
  "id_externo",
  "nombre_mostrado",
  "publicacion_id",
  "red",
  "respondida_en",
  "respuesta",
  "texto",
  "tipo",
  "usuario_externo",
];

// ---------------------------------------------------------------------------------------------
// Cuerpos de Meta
// ---------------------------------------------------------------------------------------------

type Obj = Record<string, unknown>;

const comentarioIg = (extra: Obj = {}) => ({
  object: "instagram",
  entry: [
    {
      id: CUENTA_IG,
      changes: [
        {
          field: "comments",
          value: {
            id: COMENTARIO_IG,
            text: TEXTO_IG,
            from: { id: PERSONA_IG, username: "persona.prueba" },
            media: { id: MEDIA_IG },
            ...extra,
          },
        },
      ],
    },
  ],
});

const comentarioFb = (extra: Obj = {}) => ({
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
            ...extra,
          },
        },
      ],
    },
  ],
});

interface Mensaje {
  object?: "instagram" | "page";
  remitente?: string;
  mids?: string[];
  eco?: boolean;
}

const mensajes = (o: Mensaje = {}) => {
  const object = o.object ?? "instagram";
  const cuenta = object === "instagram" ? CUENTA_IG : PAGINA_FB;
  return {
    object,
    entry: [
      {
        id: cuenta,
        messaging: (o.mids ?? ["m_prueba_1"]).map((mid) => ({
          sender: { id: o.remitente ?? PERSONA_IG },
          recipient: { id: cuenta },
          message: { mid, text: "Hola, quiero saber más", ...(o.eco ? { is_echo: true } : {}) },
        })),
      },
    ],
  };
};

// ---------------------------------------------------------------------------------------------
// Supabase simulado
// ---------------------------------------------------------------------------------------------

interface Simulado {
  /** `id_externo` que `interacciones` ya tiene, o el estado HTTP con que falla su lectura. */
  vistos?: string[] | number;
  publicaciones?: typeof PUBLICACIONES;
  /** Estado HTTP de cada POST a `salidas`, según su tipo (por defecto 201). */
  salidas?: { respuesta_comentario?: number; dm?: number };
  /** Estado HTTP del POST a `interacciones` (por defecto 201). */
  interacciones?: number;
}

const respuesta = (status: number, datos?: unknown) =>
  new Response(datos === undefined ? (status < 300 ? null : "{}") : JSON.stringify(datos), { status });

function supabaseSimulado(o: Simulado = {}) {
  return vi.fn<typeof fetch>(async (url, init) => {
    const u = new URL(String(url));
    const tabla = u.pathname.replace("/rest/v1/", "");
    if ((init?.method ?? "GET") === "POST") {
      if (tabla === "salidas") {
        const { tipo } = JSON.parse(String(init?.body)) as { tipo: "respuesta_comentario" | "dm" };
        return respuesta(o.salidas?.[tipo] ?? 201);
      }
      return respuesta(o.interacciones ?? 201);
    }
    if (tabla === "interacciones") {
      const vistos = o.vistos ?? [];
      if (typeof vistos === "number") return respuesta(vistos);
      const buscado = u.searchParams.get("id_externo");
      return respuesta(
        200,
        vistos.filter((v) => buscado === `eq.${v}`).map((v) => ({ id: "int-1", id_externo: v })),
      );
    }
    if (tabla === "publicaciones") {
      return respuesta(
        200,
        (o.publicaciones ?? PUBLICACIONES).filter(
          (p) =>
            u.searchParams.get("red") === `eq.${p.red}` &&
            u.searchParams.get("id_externo") === `eq.${p.id_externo}`,
        ),
      );
    }
    return respuesta(404);
  });
}

type F = ReturnType<typeof supabaseSimulado>;

const posts = (f: F, tabla: "salidas" | "interacciones") =>
  f.mock.calls
    .filter(([url, init]) => init?.method === "POST" && new URL(String(url)).pathname === `/rest/v1/${tabla}`)
    .map(([url, init]) => ({
      url: String(url),
      headers: (init?.headers ?? {}) as Record<string, string>,
      body: JSON.parse(String(init?.body)) as Obj,
    }));

const lecturas = (f: F, tabla: string) =>
  f.mock.calls.filter(
    ([url, init]) => (init?.method ?? "GET") === "GET" && new URL(String(url)).pathname === `/rest/v1/${tabla}`,
  );

const loggerSimulado = () => ({ log: vi.fn(), error: vi.fn() });
type Logger = ReturnType<typeof loggerSimulado>;
const lineas = (l: Logger) => [...l.log.mock.calls, ...l.error.mock.calls].map((c) => c.map(String).join(" "));
const eventos = (l: Logger, evento: string) =>
  lineas(l)
    .map((linea) => JSON.parse(linea) as Obj)
    .filter((e) => e.evento === evento);

const sinEspera = vi.fn(async () => {});

const firmar = (cuerpo: string, secreto = SECRETO) =>
  `sha256=${createHmac("sha256", secreto).update(cuerpo).digest("hex")}`;

interface Extra {
  firma?: string | null;
  secreto?: string | undefined;
  supabase?: typeof SB | null;
  ahora?: Date;
  limitador?: ReturnType<typeof crearLimitador>;
}

/** Un `POST` firmado; un objeto se serializa y un texto va tal cual. */
async function aviso(f: F, contenido: unknown, extra: Extra = {}) {
  const logger = loggerSimulado();
  const cuerpo = typeof contenido === "string" ? contenido : JSON.stringify(contenido);
  const r = await manejarWebhookMeta({
    cuerpo,
    firma: firmar(cuerpo),
    secreto: SECRETO,
    supabase: SB,
    limitador: crearLimitador(),
    ahora: AHORA,
    fetchImpl: f,
    sleep: sinEspera,
    logger,
    ...extra,
  });
  return { r, logger };
}

function reto(parametros: Record<string, string>, tokenVerificacion: string | undefined = TOKEN) {
  const logger = loggerSimulado();
  const r = manejarVerificacionMeta({
    parametros: new URLSearchParams(parametros),
    tokenVerificacion,
    logger,
  });
  return { r, logger };
}

const PEDIDO = { "hub.mode": "subscribe", "hub.verify_token": TOKEN, "hub.challenge": RETO };

const salidasDeC8 = () => [
  {
    destino: "social",
    tipo: "respuesta_comentario",
    clave: `social:${COMENTARIO_IG}:respuesta_comentario`,
    carga: { red: "instagram", id: COMENTARIO_IG, texto: social.comentarioPublico },
  },
  {
    destino: "social",
    tipo: "dm",
    clave: `social:${COMENTARIO_IG}:dm`,
    carga: {
      red: "instagram",
      id: PERSONA_IG,
      texto: social.mensajeTrasComentario.replace("{enlace}", enlace("ig_dm", "e01")),
    },
  },
];

// ---------------------------------------------------------------------------------------------
// GET: reto de verificación
// ---------------------------------------------------------------------------------------------

describe("RF-59 · GET /api/social/meta", () => {
  it("C1 · reto de verificación", async () => {
    const { r } = reto(PEDIDO);
    expect(await r).toEqual({ status: 200, body: RETO });
  });

  it("C2 · token de verificación equivocado responde 403", async () => {
    const equivocado = await reto({ ...PEDIDO, "hub.verify_token": "otro" }).r;
    const sinToken = await reto({ "hub.mode": "subscribe", "hub.challenge": RETO }).r;
    for (const r of [equivocado, sinToken]) {
      expect(r.status).toBe(403);
      expect(r.body).not.toContain(RETO);
    }
  });

  it("C3 · sin META_VERIFY_TOKEN responde 503", async () => {
    for (const valor of [undefined, ""]) {
      const logger = loggerSimulado();
      const r = await manejarVerificacionMeta({
        parametros: new URLSearchParams(PEDIDO),
        tokenVerificacion: valor,
        logger,
      });
      expect(r.status).toBe(503);
      expect(r.body).not.toContain(RETO);
      expect(eventos(logger, "social_sin_config")).toEqual([
        expect.objectContaining({ falta: "META_VERIFY_TOKEN" }),
      ]);
      expect(lineas(logger).join("\n")).not.toContain(RETO);
      expect(lineas(logger).join("\n")).not.toContain(TOKEN);
    }
  });
});

// ---------------------------------------------------------------------------------------------
// POST: entrada
// ---------------------------------------------------------------------------------------------

describe("RF-59 · POST /api/social/meta · entrada", () => {
  it("C4 · sin META_APP_SECRET responde 503", async () => {
    for (const secreto of [undefined, ""]) {
      const f = supabaseSimulado();
      const { r, logger } = await aviso(f, comentarioIg(), { secreto });
      expect(r.status).toBe(503);
      expect(eventos(logger, "social_sin_config")).toEqual([expect.objectContaining({ falta: "META_APP_SECRET" })]);
      expect(f).not.toHaveBeenCalled();
    }
  });

  it("C5 · 401 con firma inválida", async () => {
    const cuerpo = JSON.stringify(comentarioIg());
    const casos = {
      falta: null,
      "de otro cuerpo": firmar(`${cuerpo} `),
      "sin prefijo": firmar(cuerpo).replace("sha256=", ""),
      "no hexadecimal": "sha256=zz",
    };
    for (const [caso, firma] of Object.entries(casos)) {
      const f = supabaseSimulado();
      const { r } = await aviso(f, cuerpo, { firma });
      expect(r.status, caso).toBe(401);
      expect(f, caso).not.toHaveBeenCalled();
    }
  });

  it("C6 · sin Supabase responde 503", async () => {
    const f = supabaseSimulado();
    const { r, logger } = await aviso(f, comentarioIg(), { supabase: null });
    expect(r.status).toBe(503);
    expect(eventos(logger, "social_sin_config")).toEqual([expect.objectContaining({ falta: "supabase" })]);
    expect(f).not.toHaveBeenCalled();
  });

  it("C7 · cuerpo ilegible 400 y desconocido 200 sin escribir", async () => {
    const f = supabaseSimulado();
    expect((await aviso(f, "hola")).r.status).toBe(400);
    for (const cuerpo of ['{"object":"user","entry":[]}', '{"x":1}']) {
      expect((await aviso(f, cuerpo)).r, cuerpo).toEqual({ status: 200, body: { ok: true } });
    }
    expect(f).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------------------------
// POST: la decisión
// ---------------------------------------------------------------------------------------------

describe("RF-59 · POST /api/social/meta · decisión", () => {
  it("C8 · comentario en publicación nuestra encola respuesta y DM con sus UTM", async () => {
    const f = supabaseSimulado();
    const { r } = await aviso(f, comentarioIg());

    expect(r.status).toBe(200);
    const salidas = posts(f, "salidas");
    expect(salidas.map((s) => s.body)).toEqual(salidasDeC8());
    for (const s of salidas) {
      expect(s.url).toBe(URL_SALIDAS);
      expect(s.headers.Prefer).toBe("resolution=ignore-duplicates,return=minimal");
    }
    const filas = posts(f, "interacciones");
    expect(filas.map((i) => i.url)).toEqual([URL_INTERACCIONES]);
    expect(filas[0].body).toEqual({
      red: "instagram",
      tipo: "comentario",
      id_externo: COMENTARIO_IG,
      publicacion_id: "pub-ig-1",
      usuario_externo: PERSONA_IG,
      nombre_mostrado: "persona.prueba",
      texto: TEXTO_IG,
      respuesta: social.comentarioPublico,
      respondida_en: AHORA.toISOString(),
    });
    // RO-06: las salidas van antes que la fila que las da por hechas.
    const escrituras = f.mock.calls
      .filter(([, init]) => init?.method === "POST")
      .map(([url]) => new URL(String(url)).pathname);
    expect(escrituras).toEqual(["/rest/v1/salidas", "/rest/v1/salidas", "/rest/v1/interacciones"]);
  });

  it("C9 · comentario de Facebook encola respuesta y DM con fb_dm", async () => {
    const f = supabaseSimulado();
    const { r } = await aviso(f, comentarioFb());

    expect(r.status).toBe(200);
    expect(enlaceDm("facebook", "e02")).toBe(enlace("fb_dm", "e02"));
    expect(posts(f, "salidas").map((s) => s.body)).toEqual([
      {
        destino: "social",
        tipo: "respuesta_comentario",
        clave: `social:${COMENTARIO_FB}:respuesta_comentario`,
        carga: { red: "facebook", id: COMENTARIO_FB, texto: social.comentarioPublico },
      },
      {
        destino: "social",
        tipo: "dm",
        clave: `social:${COMENTARIO_FB}:dm`,
        carga: {
          red: "facebook",
          id: PERSONA_FB,
          texto: social.mensajeTrasComentario.replace("{enlace}", enlace("fb_dm", "e02")),
        },
      },
    ]);
    const filas = posts(f, "interacciones");
    expect(filas).toHaveLength(1);
    expect(filas[0].body).toMatchObject({
      red: "facebook",
      id_externo: COMENTARIO_FB,
      publicacion_id: "pub-fb-1",
      nombre_mostrado: "Persona Prueba",
    });
  });

  it("C10 · la palabra clave ESCRITURA sin mayúsculas, tildes ni signos", () => {
    for (const texto of ["¡Escritura!", "quiero la escritúra", "#ESCRITURA", "ESCRITURA.", "  escritura  "]) {
      expect(contienePalabraClave(texto), texto).toBe(true);
    }
    for (const texto of ["qué caro", "escrituras", "reescritura", ""]) {
      expect(contienePalabraClave(texto), texto).toBe(false);
    }
  });

  it("C11 · comentario sin ESCRITURA se registra y no se responde", async () => {
    const f = supabaseSimulado();
    const { r } = await aviso(f, comentarioIg({ text: "qué caro" }));

    expect(r.status).toBe(200);
    expect(posts(f, "salidas")).toEqual([]);
    const filas = posts(f, "interacciones");
    expect(filas).toHaveLength(1);
    expect(filas[0].url).toBe(URL_INTERACCIONES);
    expect(filas[0].body).toMatchObject({
      id_externo: COMENTARIO_IG,
      publicacion_id: "pub-ig-1",
      texto: "qué caro",
      respuesta: null,
      respondida_en: null,
    });
  });

  it("C12 · mensaje directo responde con el enlace", async () => {
    for (const [object, red, origen] of [
      ["instagram", "instagram", "ig_dm"],
      ["page", "facebook", "fb_dm"],
    ] as const) {
      const f = supabaseSimulado();
      const { r } = await aviso(f, mensajes({ object }));
      const texto = social.mensajeEspontaneo.replace("{enlace}", enlace(origen, "dm"));

      expect(r.status).toBe(200);
      expect(posts(f, "salidas").map((s) => s.body)).toEqual([
        { destino: "social", tipo: "dm", clave: "social:m_prueba_1:dm", carga: { red, id: PERSONA_IG, texto } },
      ]);
      const filas = posts(f, "interacciones");
      expect(filas.map((i) => i.url)).toEqual([URL_INTERACCIONES]);
      expect(filas[0].body).toMatchObject({
        red,
        tipo: "mensaje",
        id_externo: "m_prueba_1",
        publicacion_id: null,
        usuario_externo: PERSONA_IG,
        texto: "Hola, quiero saber más",
        respuesta: texto,
        respondida_en: AHORA.toISOString(),
      });
      expect(lecturas(f, "publicaciones")).toEqual([]);
    }
  });

  it("C13 · cuenta propia, publicación ajena y repetido no hacen nada", async () => {
    // Gemelo de presencia: los tres cuerpos base sí escriben.
    for (const base of [comentarioIg(), comentarioFb(), mensajes()]) {
      const f = supabaseSimulado();
      await aviso(f, base);
      expect(posts(f, "salidas").length).toBeGreaterThan(0);
      expect(posts(f, "interacciones")).toHaveLength(1);
    }

    const casos: [string, unknown, Simulado?][] = [
      ["comentario propio de Instagram", comentarioIg({ from: { id: CUENTA_IG, username: "iapro" } })],
      ["comentario propio de Facebook", comentarioFb({ from: { id: PAGINA_FB, name: "iapro" } })],
      ["eco de Instagram", mensajes({ eco: true })],
      ["eco de Facebook", mensajes({ object: "page", eco: true })],
      ["mensaje de la cuenta de Instagram", mensajes({ remitente: CUENTA_IG })],
      ["mensaje de la página", mensajes({ object: "page", remitente: PAGINA_FB })],
      ["publicación ajena de Instagram", comentarioIg(), { publicaciones: [] }],
      ["publicación ajena de Facebook", comentarioFb(), { publicaciones: [] }],
      ["comentario de Instagram ya visto", comentarioIg(), { vistos: [COMENTARIO_IG] }],
      ["comentario de Facebook ya visto", comentarioFb(), { vistos: [COMENTARIO_FB] }],
      ["mensaje ya visto", mensajes(), { vistos: ["m_prueba_1"] }],
      ["comentario editado", comentarioFb({ verb: "edited" })],
      ["comentario borrado", comentarioFb({ verb: "remove" })],
      ["reacción", comentarioFb({ item: "reaction" })],
    ];
    for (const [caso, cuerpo, simulado] of casos) {
      const f = supabaseSimulado(simulado);
      const { r } = await aviso(f, cuerpo);
      expect(r.status, caso).toBe(200);
      expect(posts(f, "salidas"), caso).toEqual([]);
      expect(posts(f, "interacciones"), caso).toEqual([]);
    }
  });

  it("C14 · RO-06 · fallo en cada escritura y reintento sin duplicar", async () => {
    const claves = salidasDeC8().map((s) => s.clave);
    const reintentoBien = async () => {
      const f = supabaseSimulado();
      const { r } = await aviso(f, comentarioIg());
      expect(r.status).toBe(200);
      expect(posts(f, "salidas").map((s) => s.body.clave)).toEqual(claves);
      expect(posts(f, "interacciones")).toHaveLength(1);
    };

    // Falla la fila de `interacciones` en sus dos intentos.
    const sinFila = supabaseSimulado({ interacciones: 500 });
    expect((await aviso(sinFila, comentarioIg())).r.status).toBe(502);
    expect(posts(sinFila, "salidas").map((s) => s.body.clave)).toEqual(claves);
    expect(posts(sinFila, "interacciones")).toHaveLength(2);
    await reintentoBien();

    // Falla la primera salida.
    const sinPrimera = supabaseSimulado({ salidas: { respuesta_comentario: 500 } });
    expect((await aviso(sinPrimera, comentarioIg())).r.status).toBe(502);
    expect(posts(sinPrimera, "salidas").filter((s) => s.body.tipo === "respuesta_comentario")).toHaveLength(2);
    expect(posts(sinPrimera, "interacciones")).toEqual([]);
    await reintentoBien();

    // Falla la segunda salida (el DM).
    const sinSegunda = supabaseSimulado({ salidas: { dm: 500 } });
    expect((await aviso(sinSegunda, comentarioIg())).r.status).toBe(502);
    expect(posts(sinSegunda, "salidas").filter((s) => s.body.tipo === "dm")).toHaveLength(2);
    expect(posts(sinSegunda, "interacciones")).toEqual([]);
    await reintentoBien();
  });

  it("C15 · Supabase caído responde 502 y el log no trae datos de la persona", async () => {
    const f = supabaseSimulado({ vistos: 500 });
    const { r, logger } = await aviso(f, comentarioIg());

    expect(r.status).toBe(502);
    expect(eventos(logger, "social_supabase_fallido").length).toBeGreaterThan(0);
    for (const linea of lineas(logger)) {
      for (const dato of ["ESCRITURA, gracias", "persona.prueba", PERSONA_IG]) expect(linea).not.toContain(dato);
    }
    expect(posts(f, "salidas")).toEqual([]);
    expect(posts(f, "interacciones")).toEqual([]);
  });

  it("C16 · RN-23 · no guarda más campos que los permitidos", async () => {
    // Meta puede mandar datos de más: ninguno pasa a Supabase.
    const conExtras = comentarioIg({ from: { id: PERSONA_IG, username: "persona.prueba", phone: "+56900000000" } });
    for (const [cuerpo, cuantas] of [
      [conExtras, 2],
      [mensajes(), 1],
    ] as const) {
      const f = supabaseSimulado();
      await aviso(f, cuerpo);
      const filas = posts(f, "interacciones");
      expect(filas).toHaveLength(1);
      expect(Object.keys(filas[0].body).sort()).toEqual(CLAVES_INTERACCION);
      const salidas = posts(f, "salidas");
      expect(salidas).toHaveLength(cuantas);
      for (const s of salidas) expect(Object.keys(s.body.carga as Obj).sort()).toEqual(["id", "red", "texto"]);
    }
  });

  it("C17 · más de 60 eventos por minuto se acusan con 200 y se descartan", async () => {
    const limitador = crearLimitador();
    const mids = Array.from({ length: 61 }, (_, i) => `m_limite_${i + 1}`);
    const f = supabaseSimulado();
    const { r, logger } = await aviso(f, mensajes({ mids }), { limitador });

    expect(r.status).toBe(200);
    expect(posts(f, "salidas").map((s) => s.body.clave)).toEqual(mids.slice(0, 60).map((m) => `social:${m}:dm`));
    expect(posts(f, "interacciones")).toHaveLength(60);
    const tocanElUltimo = f.mock.calls.filter(([url, init]) =>
      `${String(url)} ${String(init?.body ?? "")}`.includes("m_limite_61"),
    );
    expect(tocanElUltimo).toEqual([]);
    expect(eventos(logger, "social_meta_limite")).toEqual([expect.objectContaining({ descartados: 1 })]);

    // El cupo es del minuto, no de la llamada.
    const lleno = supabaseSimulado();
    const enElMismoMinuto = await aviso(lleno, mensajes({ mids: ["m_limite_62"] }), { limitador });
    expect(enElMismoMinuto.r.status).toBe(200);
    expect(lleno).not.toHaveBeenCalled();

    const despues = supabaseSimulado();
    await aviso(despues, mensajes({ mids: ["m_limite_63"] }), {
      limitador,
      ahora: new Date("2026-12-30T15:01:01.000Z"),
    });
    expect(posts(despues, "salidas").map((s) => s.body.clave)).toEqual(["social:m_limite_63:dm"]);
  });

  it("C18 · responde a cualquier hora", async () => {
    const f = supabaseSimulado();
    const { r } = await aviso(f, comentarioIg(), { ahora: new Date("2026-12-30T06:00:00.000Z") });
    expect(r.status).toBe(200);
    expect(posts(f, "salidas").map((s) => s.body)).toEqual(salidasDeC8());
  });
});

// ---------------------------------------------------------------------------------------------
// Archivos
// ---------------------------------------------------------------------------------------------

describe("RF-59 · textos, ruta y documentos", () => {
  const RUTA = "src/app/api/social/meta/route.ts";

  it("C19 · cada texto de social.ts está tal cual en el documento", () => {
    const documento = leer("docs/embudo-escritura/01-diseno-construccion.md");
    const desde = documento.indexOf("### 12.8 ");
    const seccion = documento.slice(desde, documento.indexOf("\n### ", desde + 1));
    expect(desde).toBeGreaterThan(-1);
    expect(Object.keys(social).sort()).toEqual([
      "asuntoAvisoLinkedin",
      "comentarioPublico",
      "mensajeEspontaneo",
      "mensajeTrasComentario",
    ]);
    for (const [nombre, texto] of Object.entries(social)) expect(seccion, nombre).toContain(`«${texto}»`);
  });

  it("C20 · la ruta lee el cuerpo crudo y los secretos del servidor", () => {
    const ruta = leer(RUTA);
    expect(ruta).toMatch(/export (async )?function GET\b/);
    expect(ruta).toMatch(/export (async )?function POST\b/);
    for (const parte of [
      "request.text()",
      "x-hub-signature-256",
      "META_APP_SECRET",
      "META_VERIFY_TOKEN",
      "leerConfigSupabase",
    ]) {
      expect(ruta, parte).toContain(parte);
    }
    expect(ruta).not.toContain("export const runtime");
    expect(ruta).not.toContain("NEXT_PUBLIC_");
    expect(leer("src/lib/social.ts")).toContain("timingSafeEqual");
  });

  it("C21 · sin hosts de Meta ni token de página en la app", () => {
    for (const archivo of ["src/lib/social.ts", "src/content/social.ts", RUTA]) {
      const texto = leer(archivo);
      for (const prohibido of ["graph.facebook.com", "SOCIAL_PROVEEDOR", "META_PAGE_TOKEN"]) {
        expect(texto, `${archivo} · ${prohibido}`).not.toContain(prohibido);
      }
    }
  });

  it("C22 · /escritura tiene og:image", () => {
    const pagina = leer("src/app/escritura/page.tsx");
    const desde = pagina.indexOf("export const metadata");
    const metadata = pagina.slice(desde, pagina.indexOf("\n};", desde));
    expect(desde).toBeGreaterThan(-1);
    for (const parte of ["metadataBase", "urlSitio()", "openGraph", "images", "iapro-logo.png"]) {
      expect(metadata, parte).toContain(parte);
    }
    expect(existsSync(new URL("public/iapro-logo.png", RAIZ))).toBe(true);
  });

  it("C23 · publicaciones.md §2 dice lo mismo que el código", () => {
    const documento = leer("docs/embudo-escritura/publicaciones.md");
    const desde = documento.indexOf("## 2. Palabra clave y respuesta");
    const seccion = documento.slice(desde, documento.indexOf("\n## 3.", desde));
    expect(desde).toBeGreaterThan(-1);
    expect(documento).toContain("\n## 1. ");
    expect(documento).toContain("\n## 3. ");
    expect(seccion).not.toContain("cualquier comentario con texto");
    expect(seccion).toContain("ESCRITURA");
  });
});

// ---------------------------------------------------------------------------------------------
// RN-23: campos permitidos y a quién se escribe
// ---------------------------------------------------------------------------------------------

describe("RN-23 · comentarios y mensajes", () => {
  const COMENTARIO = "17900000000000001";
  const PERSONA = "17800000000000002";
  const PERSONA_DM = "17800000000000003";
  const MEDIA = "17800000000000099";
  const publicaciones = [{ id: "pub-ig-99", red: "instagram", id_externo: MEDIA, utm_content: "e01" }];
  const comentario = (extra: Obj = {}) =>
    comentarioIg({
      id: COMENTARIO,
      text: "ESCRITURA",
      from: { id: PERSONA, username: "usuario.prueba" },
      media: { id: MEDIA },
      ...extra,
    });

  const cargasSociales = (f: F) =>
    posts(f, "salidas")
      .filter((s) => s.body.destino === "social")
      .map((s) => (s.body.carga as Obj).id);

  it("RN-23 · C2 · no guarda más campos que los permitidos", async () => {
    const f = supabaseSimulado({ publicaciones });
    const { r } = await aviso(
      f,
      comentario({
        email: "cliente.prueba@ejemplo.cl",
        telefono: "+56 9 1111 1111",
        from: { id: PERSONA, username: "usuario.prueba", foto: "https://ejemplo.cl/foto.jpg" },
      }),
    );
    expect(r.status).toBe(200);

    const escritas = f.mock.calls.filter(
      ([url, init]) =>
        ["POST", "PATCH"].includes(init?.method ?? "GET") && String(url).includes("/rest/v1/interacciones"),
    );
    expect(escritas).toHaveLength(1);
    for (const [, init] of escritas) {
      const cuerpo = String(init?.body);
      for (const clave of Object.keys(JSON.parse(cuerpo) as Obj)) expect(CLAVES_INTERACCION).toContain(clave);
      for (const dato of ["cliente.prueba@ejemplo.cl", "+56 9 1111 1111", "foto.jpg"]) {
        expect(cuerpo).not.toContain(dato);
      }
    }
    expect(leer("src/lib/social.ts")).toContain("filaInteraccion");
  });

  it("RN-23 · C3 · solo se escribe a quien escribió primero", async () => {
    const porComentario = supabaseSimulado({ publicaciones });
    await aviso(porComentario, comentario());
    const idsComentario = cargasSociales(porComentario);
    expect(idsComentario).toHaveLength(2);
    for (const destino of idsComentario) expect([COMENTARIO, PERSONA]).toContain(destino);

    const porMensaje = supabaseSimulado({ publicaciones });
    await aviso(porMensaje, mensajes({ remitente: PERSONA_DM }));
    expect(cargasSociales(porMensaje)).toEqual([PERSONA_DM]);
  });

  it("RN-23 · C4 · una reacción no es escribir primero: no se guarda ni se responde nada", async () => {
    const persona = { id: "17800000000000004", name: "Persona Prueba" };
    const tocadas = (f: F) =>
      f.mock.calls.filter(([url]) => /\/rest\/v1\/(salidas|interacciones)/.test(String(url)));

    // Gemelo de presencia: el comentario de la misma persona en la misma publicación sí escribe.
    const conComentario = supabaseSimulado();
    await aviso(conComentario, comentarioFb({ from: persona }));
    expect(tocadas(conComentario).length).toBeGreaterThan(0);

    const f = supabaseSimulado();
    const { r } = await aviso(f, comentarioFb({ item: "reaction", verb: "add", from: persona }));
    expect(r.status).toBe(200);
    expect(tocadas(f)).toEqual([]);
  });

  it("RN-23 · C5 · ningún texto de social.ts pide un dato personal", () => {
    const textos = (valor: unknown): string[] => {
      if (typeof valor === "string") return [valor];
      if (valor && typeof valor === "object") return Object.values(valor).flatMap(textos);
      return [];
    };
    const PIDE_DATO = /(correo|e-?mail|tel[eé]fono|celular|whatsapp|\brut\b|direcci[oó]n)/i;
    expect("Déjanos tu correo").toMatch(PIDE_DATO);
    const todos = textos(social);
    expect(todos.length).toBeGreaterThan(0);
    for (const texto of todos) expect(texto).not.toMatch(PIDE_DATO);
  });
});

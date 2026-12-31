import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

// RN-23 · qué se guarda de un comentario o mensaje y la purga diaria a los 90 días.
// Todo con fetch, sleep, reloj y logger simulados: nunca red real. Datos y secretos inventados.
const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => {
  try {
    return readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");
  } catch {
    return ""; // aún no existe: cada criterio falla por su aserción
  }
};

type Obj = Record<string, unknown>;

interface DepsPurga {
  cuerpo: string;
  firma: string | null | undefined;
  secreto: string | undefined;
  supabase: { url: string; key: string } | null;
  ahora?: Date;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  logger?: Pick<Console, "log" | "error">;
}

interface Modulo {
  CAMPOS_INTERACCION: readonly string[];
  filaInteraccion: (objeto: Obj) => Obj;
  RUTA_PURGA_INTERACCIONES: string;
  manejarPurgaInteracciones: (deps: DepsPurga) => Promise<{ status: number; body: Obj }>;
}

// La ruta del módulo va en una variable para que, mientras no exista, fallen solo los casos que lo usan.
const MODULO = "@/lib/interacciones";
const cargar = async () => (await import(/* @vite-ignore */ MODULO)) as Modulo;

const SB = { url: "https://proyecto-prueba.supabase.co", key: "clave-prueba" };
const SECRETO = "prueba-prueba-prueba";
const AHORA = new Date("2026-12-30T07:00:00.000Z");
const URL_RPC = `${SB.url}/rest/v1/rpc/interacciones_purgar`;

const CAMPOS = [
  "red",
  "tipo",
  "id_externo",
  "publicacion_id",
  "usuario_externo",
  "nombre_mostrado",
  "texto",
  "respuesta",
  "respondida_en",
];

const firmar = (cuerpo: string, secreto = SECRETO) => {
  const t = Math.floor(AHORA.getTime() / 1000);
  return `t=${t},v1=${createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex")}`;
};

/** `fetch` que responde siempre lo mismo, con una `Response` nueva cada vez. */
const supabaseResponde = (status: number, texto: string) =>
  vi.fn<typeof fetch>(async () => new Response(texto, { status }));

async function purgar(f: typeof fetch, extra: Partial<DepsPurga> = {}) {
  const { manejarPurgaInteracciones } = await cargar();
  const logger = { log: vi.fn(), error: vi.fn() };
  const sleep = vi.fn(async () => {});
  const r = await manejarPurgaInteracciones({
    cuerpo: "",
    firma: firmar(""),
    secreto: SECRETO,
    supabase: SB,
    ahora: AHORA,
    fetchImpl: f,
    sleep,
    logger,
    ...extra,
  });
  return { r, logger };
}

const jsones = (mock: { mock: { calls: unknown[][] } }) =>
  mock.mock.calls.map((c) => JSON.parse(String(c[0])) as Obj);

describe("RN-23 · fila de interacciones", () => {
  it("RN-23 · C1 · la fila de interacciones solo lleva los campos permitidos", async () => {
    const { CAMPOS_INTERACCION, filaInteraccion } = await cargar();
    const permitidos = {
      red: "instagram",
      tipo: "comentario",
      id_externo: "17900000000000001",
      publicacion_id: "00000000-0000-4000-8000-000000000001",
      usuario_externo: "17800000000000002",
      nombre_mostrado: "usuario.prueba",
      texto: "ESCRITURA",
      respuesta: null,
      respondida_en: null,
    };
    const conDeMas = {
      ...permitidos,
      email: "cliente.prueba@ejemplo.cl",
      telefono: "+56 9 1111 1111",
      foto: "https://ejemplo.cl/foto.jpg",
      id: "00000000-0000-4000-8000-000000000002",
      creado_en: AHORA.toISOString(),
    };

    const fila = filaInteraccion(conDeMas);
    expect(Object.keys(fila).sort()).toEqual([...CAMPOS].sort());
    expect(fila).toEqual(permitidos);
    expect([...CAMPOS_INTERACCION]).toEqual(CAMPOS);

    const corta = { red: "facebook", tipo: "mensaje", id_externo: "m_prueba_1" };
    const filaCorta = filaInteraccion(corta);
    expect(Object.keys(filaCorta).sort()).toEqual(["id_externo", "red", "tipo"]);
    expect(filaCorta).toEqual(corta);
  });
});

describe("RN-23 · POST /api/interacciones/purgar", () => {
  it("RN-23 · C6 · la purga llama a interacciones_purgar y responde cuántas borró", async () => {
    const { RUTA_PURGA_INTERACCIONES } = await cargar();
    const f = supabaseResponde(200, "3");
    const { r, logger } = await purgar(f);

    expect(RUTA_PURGA_INTERACCIONES).toBe("/api/interacciones/purgar");
    expect(r).toEqual({ status: 200, body: { ok: true, borradas: 3 } });
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0];
    expect(String(url)).toBe(URL_RPC);
    expect(init?.method).toBe("POST");
    expect((init?.headers as Record<string, string>).apikey).toBe("clave-prueba");
    expect(init?.body).toBe("{}");
    expect(jsones(logger.log)).toEqual([expect.objectContaining({ evento: "interacciones_purgadas", borradas: 3 })]);
  });

  it("RN-23 · C7 · 401 con firma inválida y sin tocar Supabase", async () => {
    // Gemelo de presencia: con la firma buena sí se llama a Supabase.
    const bueno = supabaseResponde(200, "0");
    expect((await purgar(bueno)).r.status).toBe(200);
    expect(bueno).toHaveBeenCalledTimes(1);

    for (const firma of [firmar("", "otro-secreto-prueba"), null, undefined]) {
      const f = supabaseResponde(200, "3");
      const { r } = await purgar(f, { firma });
      expect(r).toEqual({ status: 401, body: { ok: false } });
      expect(f).not.toHaveBeenCalled();
    }
  });

  it("RN-23 · C8 · 503 sin secreto o sin Supabase", async () => {
    const casos: [Partial<DepsPurga>, string][] = [
      [{ secreto: undefined }, "N8N_HMAC_SECRET"],
      [{ supabase: null }, "supabase"],
    ];
    for (const [extra, falta] of casos) {
      const f = supabaseResponde(200, "3");
      const { r, logger } = await purgar(f, extra);
      expect(r, falta).toEqual({ status: 503, body: { ok: false } });
      expect(jsones(logger.error), falta).toEqual([
        expect.objectContaining({ evento: "interacciones_sin_config", falta }),
      ]);
      expect(f, falta).not.toHaveBeenCalled();
    }
  });

  it("RN-23 · C9 · 502 si Supabase falla, sin reintentar un 404", async () => {
    const casos: [number, string, number, Obj][] = [
      [500, "{}", 2, { status: 500, intentos: 2 }],
      [404, "{}", 1, { status: 404 }],
      [200, '"x"', 1, { motivo: "respuesta ilegible" }],
      [200, "x", 1, { motivo: "respuesta ilegible" }],
    ];
    for (const [status, texto, llamadas, campos] of casos) {
      const caso = `${status} ${texto}`;
      const f = supabaseResponde(status, texto);
      const { r, logger } = await purgar(f);
      expect(r, caso).toEqual({ status: 502, body: { ok: false } });
      expect(f, caso).toHaveBeenCalledTimes(llamadas);
      for (const [url, init] of f.mock.calls) {
        expect(String(url), caso).toBe(URL_RPC);
        expect(init?.method, caso).toBe("POST");
      }
      expect(jsones(logger.error), caso).toEqual([
        expect.objectContaining({ evento: "interacciones_supabase_fallido", ...campos }),
      ]);
      expect(logger.log, caso).not.toHaveBeenCalled();
    }
  });

  it("RN-23 · C10 · la ruta firmada delega en manejarPurgaInteracciones", async () => {
    const texto = leer("src/app/api/interacciones/purgar/route.ts");
    for (const parte of [
      "manejarPurgaInteracciones",
      "request.text()",
      "x-iapro-firma",
      "process.env.N8N_HMAC_SECRET",
      "leerConfigSupabase(process.env)",
      '"Cache-Control": "no-store"',
    ]) {
      expect(texto, parte).toContain(parte);
    }
    expect(texto).not.toContain("export const runtime");

    const ruta = "@/app/api/interacciones/purgar/route";
    const modulo = (await import(/* @vite-ignore */ ruta)) as { GET?: unknown; POST?: unknown };
    expect(typeof modulo.POST).toBe("function");
    expect(modulo.GET).toBeUndefined();
  });
});

describe("RN-23 · documentos", () => {
  it("RN-23 · C14 · el diseño dice quién llama la purga y que pasa a pg_cron cuando exista", () => {
    const documento = leer("docs/embudo-escritura/01-diseno-construccion.md");
    const desde = documento.indexOf("## 15. Seguridad y privacidad");
    const hasta = documento.indexOf("## 16.", desde);
    expect(desde).toBeGreaterThan(-1);
    expect(hasta).toBeGreaterThan(desde);
    // El documento corta las líneas: se compara con los espacios colapsados.
    const tramo = documento.slice(desde, hasta).replace(/\s+/g, " ");
    for (const parte of [
      "interacciones_purgar()",
      "`embudo-salidas`",
      "una vez al día",
      "`POST /api/interacciones/purgar`",
      "El día que `pg_cron` esté habilitado",
      "debe colgar de `pg_cron` y no de n8n",
    ]) {
      expect(tramo, parte).toContain(parte);
    }
    expect(tramo).not.toContain("programada en Supabase con `pg_cron` o");
  });

  it("RN-23 · C15 · el paso de Meta pide la política publicada antes del webhook", () => {
    const linea = leer("docs/embudo-escritura/06-videos-y-sesiones.md")
      .split("\n")
      .find((l) => l.startsWith("| **Meta for Developers**"));
    expect(linea).toBeDefined();
    for (const parte of ["Antes de suscribir el webhook", "/legal/privacidad", "Meta (Instagram y Facebook)"]) {
      expect(linea, parte).toContain(parte);
    }
  });
});

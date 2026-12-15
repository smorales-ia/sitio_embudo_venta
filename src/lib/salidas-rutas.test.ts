import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { manejarHechaSalida, manejarPendientesSalidas } from "@/lib/salidas";

// RF-44 · las dos rutas firmadas que usa n8n: 503 sin configuración, 401 sin firma válida, y `hecha` idempotente.
const SECRETO = "prueba-prueba-prueba";
const SB = { url: "https://abcdefghijklmnopqrst.supabase.co", key: "sb_secret_x" };
const AHORA = new Date("2026-12-15T13:00:00.000Z");
const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;

function firmar(cuerpo: string, ahora = AHORA, secreto = SECRETO) {
  const t = Math.floor(ahora.getTime() / 1000);
  return `t=${t},v1=${createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex")}`;
}

const sinEspera = vi.fn(async () => {});
const loggerSimulado = () => ({ log: vi.fn(), error: vi.fn() });
const eventos = (l: ReturnType<typeof loggerSimulado>) =>
  l.error.mock.calls.map((c) => JSON.parse(String(c[0])) as Record<string, unknown>);

/** Supabase simulado: el GET por id devuelve `fila` (o `[]`); todo PATCH responde 204. */
function supabaseSimulado(fila: Record<string, unknown> | null = null) {
  return vi.fn<typeof fetch>(async (_url, init) => {
    if (init?.method === "PATCH") return new Response(null, { status: 204 });
    return new Response(JSON.stringify(fila ? [fila] : []), { status: 200 });
  });
}
type F = ReturnType<typeof supabaseSimulado>;
const parches = (f: F) =>
  f.mock.calls
    .filter(([, init]) => init?.method === "PATCH")
    .map(([url, init]) => ({ url: String(url), body: JSON.parse(String(init?.body)) as Record<string, unknown> }));

/** Llama a las dos rutas con los mismos datos de firma y devuelve sus respuestas. */
async function ambas(opciones: { secreto?: string; firma?: string | null; supabase?: typeof SB | null; cuerpo?: string }) {
  const f = supabaseSimulado();
  const cuerpo = opciones.cuerpo ?? "";
  const comun = {
    cuerpo,
    firma: opciones.firma === undefined ? firmar(cuerpo) : opciones.firma,
    secreto: "secreto" in opciones ? opciones.secreto : SECRETO,
    supabase: "supabase" in opciones ? opciones.supabase : SB,
    ahora: AHORA,
    fetchImpl: f,
    sleep: sinEspera,
  };
  const l1 = loggerSimulado();
  const l2 = loggerSimulado();
  const pendientes = await manejarPendientesSalidas({ ...comun, crm: null, logger: l1 });
  const hecha = await manejarHechaSalida({ ...comun, logger: l2 });
  return { pendientes, hecha, f, logs: [l1, l2] };
}

describe("RF-44 · rutas firmadas de la cola", () => {
  it("C1 · 503 sin secreto", async () => {
    const { pendientes, hecha, f, logs } = await ambas({ secreto: undefined, cuerpo: "{}" });
    expect(pendientes).toEqual({ status: 503, body: { ok: false } });
    expect(hecha).toEqual({ status: 503, body: { ok: false } });
    expect(f).not.toHaveBeenCalled();
    for (const l of logs) {
      expect(eventos(l)).toContainEqual(
        expect.objectContaining({ evento: "salidas_sin_config", falta: "N8N_HMAC_SECRET" }),
      );
    }
  });

  it("C2 · 401 sin firma o con firma que no calza", async () => {
    const cuerpo = JSON.stringify({ id: id(1) });
    const diezMinAntes = new Date(AHORA.getTime() - 10 * 60 * 1000);
    const casos = [
      { firma: null },
      { firma: firmar(cuerpo, AHORA, "otro-secreto-distinto") },
      { firma: firmar(cuerpo, diezMinAntes) },
    ];
    for (const caso of casos) {
      const { pendientes, hecha, f } = await ambas({ cuerpo, ...caso });
      expect(pendientes).toEqual({ status: 401, body: { ok: false } });
      expect(hecha).toEqual({ status: 401, body: { ok: false } });
      expect(f).not.toHaveBeenCalled();
    }
  });

  it("C3 · 503 sin Supabase", async () => {
    const { pendientes, hecha, f, logs } = await ambas({ supabase: null });
    expect(pendientes).toEqual({ status: 503, body: { ok: false } });
    expect(hecha).toEqual({ status: 503, body: { ok: false } });
    expect(f).not.toHaveBeenCalled();
    for (const l of logs) {
      expect(eventos(l)).toContainEqual(expect.objectContaining({ evento: "salidas_sin_config", falta: "supabase" }));
    }
  });
});

describe("RF-44 · hecha (confirmación de n8n)", () => {
  async function hecha(cuerpo: string, fila: Record<string, unknown> | null) {
    const f = supabaseSimulado(fila);
    const r = await manejarHechaSalida({
      cuerpo,
      firma: firmar(cuerpo),
      secreto: SECRETO,
      supabase: SB,
      ahora: AHORA,
      fetchImpl: f,
      sleep: sinEspera,
      logger: loggerSimulado(),
    });
    return { r, f };
  }

  it("C14 · cuerpo inválido responde 400", async () => {
    for (const cuerpo of ["no-json", "{}", JSON.stringify({ id: 7 }), JSON.stringify({ id: id(1), error: 5 })]) {
      const { r, f } = await hecha(cuerpo, { id: id(1), estado: "pendiente", intentos: 0 });
      expect(r).toEqual({ status: 400, body: { ok: false } });
      expect(parches(f)).toHaveLength(0);
    }
  });

  it("C15 · marca hecha con su id externo", async () => {
    const { r, f } = await hecha(JSON.stringify({ id: id(1), idExterno: "<msg-1@brevo>" }), {
      id: id(1),
      estado: "pendiente",
      intentos: 0,
    });
    expect(r).toEqual({ status: 200, body: { ok: true } });
    const lectura = f.mock.calls.find(([, init]) => (init?.method ?? "GET") === "GET");
    expect(String(lectura?.[0])).toContain(`id=eq.${id(1)}`);
    const p = parches(f);
    expect(p).toHaveLength(1);
    expect(p[0].url).toContain("/rest/v1/salidas");
    expect(p[0].url).toContain(`id=eq.${id(1)}`);
    expect(p[0].url).toContain("estado=eq.pendiente");
    expect(p[0].body).toEqual({ estado: "hecha", hecha_en: "2026-12-15T13:00:00.000Z", id_externo: "<msg-1@brevo>" });
  });

  it("C16 · un error suma un intento", async () => {
    const cuerpo = JSON.stringify({ id: id(2), error: "Meta respondió 400" });
    const a = await hecha(cuerpo, { id: id(2), estado: "pendiente", intentos: 2 });
    expect(a.r).toEqual({ status: 200, body: { ok: true } });
    const pa = parches(a.f);
    expect(pa).toHaveLength(1);
    expect(pa[0].url).toContain("intentos=eq.2");
    expect(pa[0].body).toEqual({ intentos: 3, error: "Meta respondió 400" });

    const b = await hecha(cuerpo, { id: id(2), estado: "pendiente", intentos: 4 });
    expect(b.r).toEqual({ status: 200, body: { ok: true } });
    expect(parches(b.f)[0].body).toEqual({ intentos: 5, error: "Meta respondió 400", estado: "fallida" });
  });

  it("C17 · idempotente: una salida ya resuelta no cambia, y un id inexistente es 404", async () => {
    const cuerpos = [
      JSON.stringify({ id: id(1) }),
      JSON.stringify({ id: id(1), idExterno: "x" }),
      JSON.stringify({ id: id(1), error: "algo" }),
    ];
    for (const cuerpo of cuerpos) {
      const { r, f } = await hecha(cuerpo, { id: id(1), estado: "hecha", intentos: 0 });
      expect(r).toEqual({ status: 200, body: { ok: true } });
      expect(parches(f)).toHaveLength(0);
    }

    const { r, f } = await hecha(JSON.stringify({ id: id(1) }), null);
    expect(r).toEqual({ status: 404, body: { ok: false } });
    expect(parches(f)).toHaveLength(0);
  });
});

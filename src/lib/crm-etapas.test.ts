import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { manejarEtapasCrm } from "@/lib/crm-etapas";
import type { NegocioModificado, ProveedorCrm } from "@/lib/proveedores/crm";

// RF-52 · POST /api/crm/etapas: las etapas que el responsable mueve en el CRM vuelven al cerebro, solo si avanzan (RN-18).
// Todo con fetch, sleep, reloj, logger y ProveedorCrm simulados: nunca red real.
const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => {
  try {
    return readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");
  } catch {
    return ""; // aún no existe: cada criterio falla por su aserción
  }
};

const SECRETO = "prueba-prueba-prueba";
const SB = { url: "https://abcdefghijklmnopqrst.supabase.co", key: "sb_secret_x" };
const AHORA = new Date("2026-12-21T13:00:00.000Z");
const EMAIL = "cliente.prueba@ejemplo.cl";
const EMAIL_2 = "otra.persona@ejemplo.cl";
const ID_1 = "00000000-0000-4000-8000-000000000001";
const ID_2 = "00000000-0000-4000-8000-000000000002";

function firmar(cuerpo: string, ahora = AHORA, secreto = SECRETO) {
  const t = Math.floor(ahora.getTime() / 1000);
  return `t=${t},v1=${createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex")}`;
}

const sinEspera = vi.fn(async () => {});
const loggerSimulado = () => ({ log: vi.fn(), error: vi.fn() });
type Logger = ReturnType<typeof loggerSimulado>;
const textoLogs = (l: Logger) => [...l.log.mock.calls, ...l.error.mock.calls].map((c) => String(c[0])).join("\n");
const eventos = (l: Logger) =>
  [...l.log.mock.calls, ...l.error.mock.calls].map((c) => JSON.parse(String(c[0])) as Record<string, unknown>);
const evento = (l: Logger, nombre: string) => eventos(l).find((e) => e.evento === nombre);

const negocio = (idExterno: string, etapa: string, email = EMAIL) =>
  ({ idExterno, etapa, email }) as NegocioModificado;

const crmSimulado = (negocios: NegocioModificado[] = []) =>
  ({
    upsertContacto: vi.fn(),
    crearNegocio: vi.fn(),
    moverNegocio: vi.fn(),
    negociosModificadosDesde: vi.fn(async (_desde: Date) => negocios),
  }) satisfies ProveedorCrm;

interface FilaLead {
  id: string;
  etapa_venta: string | null;
}
interface Simulado {
  leads?: Record<string, FilaLead>;
  /** Estado HTTP del PATCH a `leads` según su URL (por defecto 204). */
  patch?: (url: string) => number;
}

/** Supabase simulado: `rpc/lead_por_email` busca por el email del cuerpo y todo PATCH responde según `patch`. */
function supabaseSimulado(o: Simulado = {}) {
  const leads = o.leads ?? { [EMAIL]: { id: ID_1, etapa_venta: null } };
  return vi.fn<typeof fetch>(async (url, init) => {
    const u = String(url);
    if (init?.method === "PATCH") {
      const status = o.patch?.(u) ?? 204;
      return status === 204 ? new Response(null, { status }) : new Response("{}", { status });
    }
    if (u.includes("rpc/lead_por_email")) {
      const { p_email } = JSON.parse(String(init?.body)) as { p_email: string };
      const fila = leads[p_email];
      return new Response(JSON.stringify(fila ? [fila] : []), { status: 200 });
    }
    return new Response("[]", { status: 200 });
  });
}
type F = ReturnType<typeof supabaseSimulado>;
const llamadas = (f: F, metodo: string) =>
  f.mock.calls
    .filter(([, init]) => init?.method === metodo)
    .map(([url, init]) => ({ url: String(url), body: String(init?.body), init }));
const parches = (f: F) => llamadas(f, "PATCH").map((p) => ({ ...p, json: JSON.parse(p.body) as Record<string, unknown> }));
const cabecera = (init: RequestInit | undefined, nombre: string) => new Headers(init?.headers).get(nombre);

interface Extra {
  cuerpo?: string;
  firma?: string | null;
  secreto?: string | undefined;
  supabase?: typeof SB | null;
  crm?: ProveedorCrm | null;
}
async function pasada(fetchImpl: F, extra: Extra = {}) {
  const logger = loggerSimulado();
  const cuerpo = extra.cuerpo ?? "{}";
  const r = await manejarEtapasCrm({
    cuerpo,
    firma: "firma" in extra ? extra.firma : firmar(cuerpo),
    secreto: "secreto" in extra ? extra.secreto : SECRETO,
    supabase: "supabase" in extra ? extra.supabase : SB,
    crm: "crm" in extra ? extra.crm : crmSimulado(),
    ahora: AHORA,
    fetchImpl,
    sleep: sinEspera,
    logger,
  });
  return { r, logger };
}

describe("RF-52 · POST /api/crm/etapas", () => {
  it("C1 · 503 sin configuración", async () => {
    const sinSecreto = supabaseSimulado();
    const crm1 = crmSimulado([negocio("9001", "demo_hecha")]);
    const a = await pasada(sinSecreto, { secreto: undefined, firma: firmar("{}"), crm: crm1 });
    expect(a.r).toEqual({ status: 503, body: { ok: false } });
    expect(sinSecreto).not.toHaveBeenCalled();
    expect(crm1.negociosModificadosDesde).not.toHaveBeenCalled();
    expect(evento(a.logger, "crm_etapas_sin_config")).toMatchObject({
      evento: "crm_etapas_sin_config",
      ruta: "/api/crm/etapas",
      falta: "N8N_HMAC_SECRET",
    });

    const sinBase = supabaseSimulado();
    const crm2 = crmSimulado([negocio("9001", "demo_hecha")]);
    const b = await pasada(sinBase, { supabase: null, crm: crm2 });
    expect(b.r).toEqual({ status: 503, body: { ok: false } });
    expect(sinBase).not.toHaveBeenCalled();
    expect(crm2.negociosModificadosDesde).not.toHaveBeenCalled();
    expect(evento(b.logger, "crm_etapas_sin_config")).toMatchObject({ ruta: "/api/crm/etapas", falta: "supabase" });
  });

  it("C2 · 401 sin firma válida", async () => {
    const casos: Array<string | null> = [
      null,
      firmar("{}", AHORA, "otro-secreto-distinto"),
      firmar("{}", new Date(AHORA.getTime() - 600_000)),
    ];
    for (const firma of casos) {
      const f = supabaseSimulado();
      const crm = crmSimulado([negocio("9001", "demo_hecha")]);
      const { r } = await pasada(f, { firma, crm });
      expect(r).toEqual({ status: 401, body: { ok: false } });
      expect(f).not.toHaveBeenCalled();
      expect(crm.negociosModificadosDesde).not.toHaveBeenCalled();
    }
  });

  it("C3 · 400 con un cuerpo que no sirve", async () => {
    for (const cuerpo of ['"hola"', "hola", "3", '{"desde":"ayer"}']) {
      const f = supabaseSimulado();
      const crm = crmSimulado([negocio("9001", "demo_hecha")]);
      const { r } = await pasada(f, { cuerpo, crm });
      expect({ cuerpo, ...r }).toEqual({ cuerpo, status: 400, body: { ok: false } });
      expect(f).not.toHaveBeenCalled();
      expect(crm.negociosModificadosDesde).not.toHaveBeenCalled();
    }
    // El cuerpo vacío se trata como `{}`.
    const { r } = await pasada(supabaseSimulado(), { cuerpo: "" });
    expect(r.status).toBe(200);
  });

  it("C4 · la ventana de la pasada", async () => {
    const crm = crmSimulado();
    await pasada(supabaseSimulado(), { crm });
    expect(crm.negociosModificadosDesde).toHaveBeenCalledTimes(1);
    expect(crm.negociosModificadosDesde.mock.calls[0][0].toISOString()).toBe("2026-12-21T11:55:00.000Z");

    const crm2 = crmSimulado();
    await pasada(supabaseSimulado(), { crm: crm2, cuerpo: '{"desde":"2026-12-21T10:00:00.000Z"}' });
    expect(crm2.negociosModificadosDesde).toHaveBeenCalledTimes(1);
    expect(crm2.negociosModificadosDesde.mock.calls[0][0].toISOString()).toBe("2026-12-21T10:00:00.000Z");
  });

  it("C5 · sin adaptador del CRM la pasada no falla", async () => {
    const f = supabaseSimulado();
    const { r, logger } = await pasada(f, { crm: null });
    expect(r).toEqual({ status: 200, body: { ok: true, negocios: 0, aplicados: 0 } });
    expect(parches(f)).toEqual([]);
    expect(evento(logger, "crm_etapas_sin_crm")).toBeDefined();
  });

  it("C6 · aplica el avance que llegó del CRM", async () => {
    const f = supabaseSimulado({ leads: { [EMAIL]: { id: ID_1, etapa_venta: "demo_agendada" } } });
    const crm = crmSimulado([negocio("9001", "demo_hecha")]);
    const { r } = await pasada(f, { crm });
    expect(r).toEqual({ status: 200, body: { ok: true, negocios: 1, aplicados: 1 } });

    const busquedas = llamadas(f, "POST").filter((c) => c.url === `${SB.url}/rest/v1/rpc/lead_por_email`);
    expect(busquedas).toHaveLength(1);
    expect(busquedas[0].body).toBe(JSON.stringify({ p_email: EMAIL }));
    for (const [url] of f.mock.calls) {
      expect(String(url)).not.toContain(EMAIL);
      expect(String(url)).not.toContain(encodeURIComponent(EMAIL));
    }

    const p = parches(f);
    expect(p).toHaveLength(1);
    expect(p[0].url.startsWith(`${SB.url}/rest/v1/leads?id=eq.${ID_1}&`)).toBe(true);
    expect(p[0].url).toContain("or=(etapa_venta.is.null,etapa_venta.in.(lead,calificado,demo_agendada))");
    expect(p[0].body).toBe(JSON.stringify({ etapa_venta: "demo_hecha" }));
    expect(cabecera(p[0].init, "prefer")).toBe("return=minimal");
  });

  it("C7 · no retrocede una etapa", async () => {
    const f = supabaseSimulado({ leads: { [EMAIL]: { id: ID_1, etapa_venta: "cliente" } } });
    const { r } = await pasada(f, { crm: crmSimulado([negocio("9001", "demo_agendada")]) });
    expect(r).toEqual({ status: 200, body: { ok: true, negocios: 1, aplicados: 0 } });
    expect(parches(f)).toEqual([]);
    // Gemelo de presencia: el lead sí fue buscado.
    expect(llamadas(f, "POST").some((c) => c.url.includes("rpc/lead_por_email"))).toBe(true);

    // La misma etapa tampoco se vuelve a escribir.
    const g = supabaseSimulado({ leads: { [EMAIL]: { id: ID_1, etapa_venta: "demo_agendada" } } });
    const { r: r2 } = await pasada(g, { crm: crmSimulado([negocio("9001", "demo_agendada")]) });
    expect(r2.body).toEqual({ ok: true, negocios: 1, aplicados: 0 });
    expect(parches(g)).toEqual([]);
  });

  it("C8 · perdido llega desde el CRM en cualquier etapa", async () => {
    const f = supabaseSimulado({ leads: { [EMAIL]: { id: ID_1, etapa_venta: "demo_hecha" } } });
    const { r } = await pasada(f, { crm: crmSimulado([negocio("9001", "perdido")]) });
    expect(r).toEqual({ status: 200, body: { ok: true, negocios: 1, aplicados: 1 } });
    const p = parches(f);
    expect(p).toHaveLength(1);
    expect(p[0].json).toEqual({ etapa_venta: "perdido" });
    expect(p[0].url).toContain(`leads?id=eq.${ID_1}&`);
  });

  it("C9 · mapea las seis etiquetas del pipeline", async () => {
    const etiquetas: Array<[string, string]> = [
      ["Lead", "lead"],
      ["Demo agendada", "demo_agendada"],
      ["Demo hecha", "demo_hecha"],
      ["Prueba", "prueba"],
      ["Cliente", "cliente"],
      ["Perdido", "perdido"],
    ];
    const cuerpo = JSON.stringify(etiquetas.map(([etiqueta], i) => ({ idExterno: `900${i}`, etapa: etiqueta, email: EMAIL })));
    const crm = crmSimulado([negocio("0000", "cliente")]);
    const f = supabaseSimulado();
    const { r } = await pasada(f, { cuerpo, crm });
    expect(crm.negociosModificadosDesde).not.toHaveBeenCalled();
    expect(r.status).toBe(200);
    expect(parches(f).map((p) => p.json.etapa_venta)).toEqual(etiquetas.map(([, valor]) => valor));

    // El valor interno de la etapa también sirve.
    const g = supabaseSimulado();
    await pasada(g, { cuerpo: JSON.stringify([{ idExterno: "9001", etapa: "demo_hecha", email: EMAIL }]) });
    expect(parches(g).map((p) => p.json.etapa_venta)).toEqual(["demo_hecha"]);

    // «Calificado» no es etapa del pipeline y una etiqueta inventada tampoco: no escriben nada.
    for (const etapa of ["Calificado", "Etapa que no existe"]) {
      const h = supabaseSimulado();
      const { logger } = await pasada(h, { cuerpo: JSON.stringify([{ idExterno: "9001", etapa, email: EMAIL }]) });
      expect(parches(h)).toEqual([]);
      expect(evento(logger, "crm_etapas_etiqueta_desconocida")).toBeDefined();
    }
  });

  it("C10 · no escribe lead_eventos ni encola salidas", async () => {
    const f = supabaseSimulado({ leads: { [EMAIL]: { id: ID_1, etapa_venta: "demo_agendada" } } });
    await pasada(f, { crm: crmSimulado([negocio("9001", "demo_hecha")]) });
    expect(parches(f)).toHaveLength(1); // gemelo de presencia: el avance sí se aplicó
    const urls = f.mock.calls.map(([url]) => String(url));
    expect(urls.some((u) => u.includes("/rest/v1/lead_eventos"))).toBe(false);
    expect(urls.some((u) => u.includes("/rest/v1/salidas"))).toBe(false);

    const fuente = leer("src/lib/crm-etapas.ts");
    expect(fuente.length).toBeGreaterThan(0);
    expect(fuente).not.toContain("lead_eventos");
    expect(fuente).not.toContain("encolarSalida");
  });

  it("C11 · un negocio sin lead en Supabase no detiene la pasada", async () => {
    const f = supabaseSimulado({ leads: {} });
    const { r, logger } = await pasada(f, { crm: crmSimulado([negocio("9001", "demo_hecha")]) });
    expect(r).toEqual({ status: 200, body: { ok: true, negocios: 1, aplicados: 0 } });
    expect(parches(f)).toEqual([]);
    expect(evento(logger, "crm_etapas_sin_lead")).toBeDefined();
    expect(textoLogs(logger)).not.toContain(EMAIL);
    expect(textoLogs(logger)).not.toContain("cliente.prueba");
  });

  it("C12 · Supabase caído deja constancia y responde 502", async () => {
    const f = supabaseSimulado({
      leads: { [EMAIL]: { id: ID_1, etapa_venta: null }, [EMAIL_2]: { id: ID_2, etapa_venta: null } },
      patch: (url) => (url.includes(`id=eq.${ID_1}`) ? 500 : 204),
    });
    const crm = crmSimulado([negocio("9001", "demo_hecha", EMAIL), negocio("9002", "demo_hecha", EMAIL_2)]);
    const { r, logger } = await pasada(f, { crm });
    expect(r).toEqual({ status: 502, body: { ok: false } });
    const p = parches(f);
    expect(p.filter((x) => x.url.includes(`id=eq.${ID_1}`))).toHaveLength(2); // el intento y su reintento
    expect(p.filter((x) => x.url.includes(`id=eq.${ID_2}`))).toHaveLength(1); // el segundo igual se procesa
    expect(evento(logger, "crm_etapas_supabase_fallido")).toMatchObject({ status: 500, intentos: 2 });
    for (const dato of [EMAIL, EMAIL_2, "cliente.prueba", "otra.persona"]) expect(textoLogs(logger)).not.toContain(dato);
  });

  it("#117 C4 · el CRM caído deja su motivo en el log y no en la respuesta", async () => {
    const f = supabaseSimulado();
    const crm = crmSimulado();
    crm.negociosModificadosDesde.mockRejectedValue(new Error("HubSpot respondió 500 al buscar negocios"));
    const { r, logger } = await pasada(f, { crm });
    expect(r).toEqual({ status: 502, body: { ok: false } });
    expect(f).not.toHaveBeenCalled();
    expect(logger.error).toHaveBeenCalledTimes(1);
    expect(evento(logger, "crm_etapas_crm_fallido")).toMatchObject({
      ruta: "/api/crm/etapas",
      motivo: "HubSpot respondió 500 al buscar negocios",
    });
    expect(JSON.stringify(r.body)).not.toContain("HubSpot");
  });

  it("#117 C5 · el motivo se recorta a 300 caracteres y sin Error dice sin detalle", async () => {
    const casos: Array<[unknown, string]> = [
      [new Error("x".repeat(400)), "x".repeat(300)],
      ["fallo raro", "sin detalle"],
    ];
    for (const [lanzado, motivo] of casos) {
      const crm = crmSimulado();
      crm.negociosModificadosDesde.mockRejectedValue(lanzado);
      const { r, logger } = await pasada(supabaseSimulado(), { crm });
      expect(r).toEqual({ status: 502, body: { ok: false } });
      expect(evento(logger, "crm_etapas_crm_fallido")?.motivo).toBe(motivo);
    }
  });

  it("C14 · el Route Handler es delgado y no exporta runtime", () => {
    const ruta = leer("src/app/api/crm/etapas/route.ts");
    expect(ruta.length).toBeGreaterThan(0);
    for (const patron of ["request.text()", "x-iapro-firma", "N8N_HMAC_SECRET", "leerConfigSupabase", "crearProveedorCrm"]) {
      expect(ruta).toContain(patron);
    }
    expect(ruta).not.toContain("export const runtime");
  });
});

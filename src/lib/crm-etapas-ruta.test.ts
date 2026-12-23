import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/crm/etapas/route";

// #117 · RF-52 · el Route Handler real de la pasada de etapas, con el adaptador real de HubSpot.
// Variables inventadas y fetch global simulado: nunca red real.
const SECRETO = "prueba-prueba-prueba";
const TOKEN = "pat-prueba";
const SUPABASE = "https://abcdefghijklmnopqrst.supabase.co";
const URL_PIPELINES = "https://api.hubapi.com/crm/v3/pipelines/deals";
const URL_BUSQUEDA = "https://api.hubapi.com/crm/v3/objects/deals/search";
const EVENTO = "crm_etapas_crm_fallido";

const json = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status });

/** `fetch` global simulado: responde por «MÉTODO url»; cualquier otra petición hace fallar el caso. */
function simularFetch(respuestas: Record<string, () => Response>) {
  const f = vi.fn<typeof fetch>(async (url, init) => {
    const clave = `${init?.method ?? "GET"} ${String(url)}`;
    const respuesta = respuestas[clave];
    if (!respuesta) throw new Error(`Petición no simulada: ${clave}`);
    return respuesta();
  });
  vi.stubGlobal("fetch", f);
  return f;
}

function peticionFirmada() {
  const t = Math.floor(Date.now() / 1000);
  const v1 = createHmac("sha256", SECRETO).update(`${t}.{}`).digest("hex");
  return new Request("http://localhost/api/crm/etapas", {
    method: "POST",
    body: "{}",
    headers: { "X-Iapro-Firma": `t=${t},v1=${v1}` },
  });
}

const espiarConsola = () => ({
  log: vi.spyOn(console, "log").mockImplementation(() => {}),
  error: vi.spyOn(console, "error").mockImplementation(() => {}),
});
let consola: ReturnType<typeof espiarConsola>;

const lineas = (llamadas: unknown[][]) => llamadas.map((c) => c.map(String).join(" "));
const todaLaConsola = () => [...lineas(consola.log.mock.calls), ...lineas(consola.error.mock.calls)].join("\n");
const fallosDelCrm = () =>
  lineas(consola.error.mock.calls)
    .map((l) => JSON.parse(l) as Record<string, unknown>)
    .filter((e) => e.evento === EVENTO);
const urls = (f: ReturnType<typeof simularFetch>) => f.mock.calls.map(([url]) => String(url));

beforeEach(() => {
  vi.stubEnv("N8N_HMAC_SECRET", SECRETO);
  vi.stubEnv("HUBSPOT_TOKEN", TOKEN);
  vi.stubEnv("SUPABASE_URL", SUPABASE);
  vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_x");
  vi.stubEnv("CRM_PROVEEDOR", undefined);
  consola = espiarConsola();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("#117 · RF-52 · ruta POST /api/crm/etapas", () => {
  it("#117 C1 · HubSpot sin permiso de negocios: 502 con su motivo en el log", async () => {
    const f = simularFetch({
      [`GET ${URL_PIPELINES}`]: () => json({ status: "error", category: "MISSING_SCOPES" }, 403),
    });
    const res = await POST(peticionFirmada());

    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ ok: false });
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(urls(f)).toEqual([URL_PIPELINES]);
    expect(urls(f).some((u) => u.startsWith(SUPABASE))).toBe(false);
    expect(new Headers(f.mock.calls[0][1]?.headers).get("Authorization")).toBe(`Bearer ${TOKEN}`);
    expect(fallosDelCrm()).toEqual([
      expect.objectContaining({
        evento: EVENTO,
        ruta: "/api/crm/etapas",
        motivo: "HubSpot respondió 403 al leer los pipelines",
      }),
    ]);
    expect(todaLaConsola()).not.toContain(TOKEN);
    expect(todaLaConsola()).not.toContain("MISSING_SCOPES");
  });

  it("#117 C2 · pipeline default sin negocios: 200 y nada que aplicar", async () => {
    const etapas = ["Lead", "Demo agendada", "Demo hecha", "Prueba", "Cliente", "Perdido"];
    const f = simularFetch({
      [`GET ${URL_PIPELINES}`]: () =>
        json({
          results: [
            { id: "default", label: "Escritura en un clic", stages: etapas.map((label, i) => ({ id: `70${i}`, label })) },
          ],
        }),
      [`POST ${URL_BUSQUEDA}`]: () => json({ results: [] }),
    });
    const res = await POST(peticionFirmada());

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, negocios: 0, aplicados: 0 });
    expect(urls(f)).toEqual([URL_PIPELINES, URL_BUSQUEDA]);
    const busqueda = JSON.parse(String(f.mock.calls[1][1]?.body)) as {
      filterGroups: Array<{ filters: unknown[] }>;
    };
    expect(busqueda.filterGroups[0].filters).toContainEqual({ propertyName: "pipeline", operator: "EQ", value: "default" });
    expect(urls(f).some((u) => u.startsWith(SUPABASE))).toBe(false);
    expect(consola.error).not.toHaveBeenCalled();
  });

  it("#117 C3 · pipeline sin la etiqueta: 502 con su motivo en el log", async () => {
    const f = simularFetch({
      [`GET ${URL_PIPELINES}`]: () => json({ results: [{ id: "default", label: "Pipeline de ventas", stages: [] }] }),
    });
    const res = await POST(peticionFirmada());

    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ ok: false });
    expect(urls(f)).toEqual([URL_PIPELINES]);
    expect(urls(f)).not.toContain(URL_BUSQUEDA);
    expect(fallosDelCrm()).toEqual([
      expect.objectContaining({ motivo: "No existe el pipeline «Escritura en un clic» en HubSpot" }),
    ]);
  });
});

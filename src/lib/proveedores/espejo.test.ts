/**
 * RF-93 · adaptador `espejo` del CRM (tarea 161, C1 a C8). Se prueba por la puerta de siempre,
 * `crearProveedorCrm` (Spec RNF-08), con `fetch` y `sleep` simulados y datos inventados.
 */
import { describe, expect, it, vi } from "vitest";
import type { LeadRow } from "@/lib/supabase";
import { ETIQUETA_ETAPA, PIPELINE_ESCRITURA, type ProveedorCrm } from "@/lib/proveedores/crm";
import { probarContratoCrm } from "@/lib/proveedores/contrato.test-kit";
import { crearProveedorCrm, elegirProveedor, type DependenciasCrm } from "@/lib/proveedores/elegir";

const ESPEJO = "https://espejo.ejemplo.test/functions/v1/hubspot-espejo";
const HUBSPOT = "https://api.hubapi.com";
const TOKEN = "token-ficticio-hubspot";
const ENV_ESPEJO = { CRM_PROVEEDOR: "espejo", CRM_ESPEJO_URL: ESPEJO };

const FILA: LeadRow = {
  email: "persona.prueba@estudio-prueba.cl",
  nombre: "Persona Prueba",
  empresa: "Estudio Prueba",
  paso_embudo: "contacto",
  utm_source: "instagram",
};

const ETAPAS = Object.values(ETIQUETA_ETAPA)
  .filter((etiqueta): etiqueta is string => etiqueta !== null)
  .map((label, i) => ({ id: `etapa-${i + 1}`, label }));

const json = (status: number, cuerpo: unknown) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { "content-type": "application/json" } });

/**
 * Responde las rutas del CRM desde `/crm/v3/`, sin mirar el host (sirve para el espejo y para HubSpot). La búsqueda
 * trae un negocio porque la batería de contrato lo exige (la función real la responde vacía: C13).
 */
function crearFetch() {
  return vi.fn<typeof fetch>(async (entrada, init) => {
    const url = String(entrada);
    const method = init?.method ?? "GET";
    const ruta = url.slice(url.indexOf("/crm/v3/"));

    if (method === "POST" && ruta === "/crm/v3/objects/contacts/batch/upsert") {
      return json(200, { results: [{ id: "101" }] });
    }
    if (method === "GET" && /^\/crm\/v3\/objects\/contacts\/[^/?]*%40[^/?]*\?/.test(ruta)) {
      return json(200, { id: "101", properties: { hs_object_id: "101" } });
    }
    if (method === "GET" && ruta === "/crm/v3/pipelines/deals") {
      return json(200, { results: [{ id: "p-escritura", label: PIPELINE_ESCRITURA, stages: ETAPAS }] });
    }
    if (method === "POST" && ruta === "/crm/v3/objects/deals") return json(201, { id: "202" });
    if (method === "PATCH" && /^\/crm\/v3\/objects\/deals\/\d+$/.test(ruta)) return json(200, { id: "202" });
    if (method === "POST" && ruta === "/crm/v3/objects/deals/search") {
      return json(200, { results: [{ id: "202", properties: { dealstage: ETAPAS[0].id } }] });
    }
    if (method === "GET" && ruta.startsWith("/crm/v3/objects/deals/202?")) {
      return json(200, { id: "202", associations: { contacts: { results: [{ id: "101" }] } } });
    }
    if (method === "GET" && ruta.startsWith("/crm/v3/objects/contacts/101?")) {
      return json(200, { id: "101", properties: { email: FILA.email } });
    }
    return json(404, {});
  });
}

const crearFetchCaido = () => vi.fn<typeof fetch>(async () => json(503, {}));

const sinEspera = () => vi.fn(async () => {});

/** El proveedor elegido; si no hay adaptador, el caso falla aquí con su causa. */
function proveedor(env: Record<string, string | undefined>, deps: DependenciasCrm): ProveedorCrm {
  const crm = crearProveedorCrm(env, deps);
  expect(crm, `crearProveedorCrm con CRM_PROVEEDOR=${env.CRM_PROVEEDOR ?? "(sin definir)"}`).not.toBeNull();
  return crm as ProveedorCrm;
}

const llamadasDe = (fn: ReturnType<typeof crearFetch>) =>
  fn.mock.calls.map(([entrada, init]) => ({
    method: init?.method ?? "GET",
    url: String(entrada),
    body: typeof init?.body === "string" ? init.body : undefined,
    headers: [...new Headers(init?.headers).entries()],
  }));

/** Método, ruta desde `/crm/v3/` y cuerpo: lo que tiene que ser igual en el espejo y en HubSpot. */
const sinHost = (fn: ReturnType<typeof crearFetch>) =>
  llamadasDe(fn).map((l) => ({
    method: l.method,
    ruta: l.url.slice(l.url.indexOf("/crm/v3/")),
    cuerpo: l.body === undefined ? undefined : (JSON.parse(l.body) as unknown),
  }));

describe("adaptador espejo", () => {
  it("C1 · con espejo y dirección https las llamadas van a la función", async () => {
    for (const direccion of [ESPEJO, `${ESPEJO}/`]) {
      const fetchImpl = crearFetch();
      const crm = proveedor({ ...ENV_ESPEJO, CRM_ESPEJO_URL: direccion }, { fetchImpl, sleep: sinEspera() });

      await crm.upsertContacto(FILA);

      const llamadas = llamadasDe(fetchImpl);
      expect(llamadas.map((l) => l.method)).toEqual(["POST", "GET"]);
      expect(llamadas[0].url).toBe(`${ESPEJO}/crm/v3/objects/contacts/batch/upsert`);
      for (const { url } of llamadas) {
        expect(url.startsWith(`${ESPEJO}/crm/v3/`), url).toBe(true);
        expect(url.startsWith(HUBSPOT), url).toBe(false);
        expect(url).not.toContain("//crm");
      }
    }
  });

  it("C3 · el cuerpo es idéntico al que iría a HubSpot", async () => {
    const fetchHubspot = crearFetch();
    const fetchEspejo = crearFetch();
    await proveedor({ HUBSPOT_TOKEN: TOKEN }, { fetchImpl: fetchHubspot, sleep: sinEspera() }).upsertContacto(FILA);
    await proveedor(ENV_ESPEJO, { fetchImpl: fetchEspejo, sleep: sinEspera() }).upsertContacto(FILA);

    const cuerpoDe = (fn: ReturnType<typeof crearFetch>, url: string) => {
      const posts = llamadasDe(fn).filter((l) => l.method === "POST" && l.url === url);
      expect(posts, url).toHaveLength(1);
      return JSON.parse(posts[0].body ?? "null") as { inputs: Array<{ idProperty: string; id: string }> };
    };
    const deHubspot = cuerpoDe(fetchHubspot, `${HUBSPOT}/crm/v3/objects/contacts/batch/upsert`);
    const delEspejo = cuerpoDe(fetchEspejo, `${ESPEJO}/crm/v3/objects/contacts/batch/upsert`);

    expect(delEspejo).toEqual(deHubspot);
    expect(delEspejo.inputs[0].idProperty).toBe("email");
    expect(delEspejo.inputs[0].id).toBe("persona.prueba@estudio-prueba.cl");
  });

  it("C4 · los negocios llevan la misma ruta y el mismo cuerpo que en HubSpot", async () => {
    const correr = async (env: Record<string, string>) => {
      const fetchImpl = crearFetch();
      const crm = proveedor(env, { fetchImpl, sleep: sinEspera() });
      await crm.crearNegocio(FILA, "demo_agendada");
      await crm.moverNegocio("202", "prueba");
      return sinHost(fetchImpl);
    };
    const deHubspot = await correr({ HUBSPOT_TOKEN: TOKEN });
    const delEspejo = await correr(ENV_ESPEJO);

    expect(delEspejo).toEqual(deHubspot);
    expect(delEspejo.map((l) => `${l.method} ${l.ruta}`)).toEqual(
      expect.arrayContaining(["POST /crm/v3/objects/deals", "PATCH /crm/v3/objects/deals/202"]),
    );
  });

  it("C5 · sin la variable el proveedor sigue siendo hubspot", async () => {
    const env = { HUBSPOT_TOKEN: TOKEN, CRM_ESPEJO_URL: ESPEJO };
    const fetchImpl = crearFetch();

    await proveedor(env, { fetchImpl, sleep: sinEspera() }).upsertContacto(FILA);

    expect(elegirProveedor("crm", env)).toBe("hubspot");
    const urls = llamadasDe(fetchImpl).map((l) => l.url);
    expect(urls[0]).toBe(`${HUBSPOT}/crm/v3/objects/contacts/batch/upsert`);
    for (const url of urls) expect(url).not.toContain("espejo.ejemplo.test");
  });

  it("C6 · una dirección sin https se ignora y queda registrada", () => {
    const direcciones = [
      "http://espejo.ejemplo.test/functions/v1/hubspot-espejo",
      "espejo.ejemplo.test",
      "",
      undefined,
    ];
    for (const direccion of direcciones) {
      const fetchImpl = crearFetch();
      const logger = { error: vi.fn() };
      const env = {
        CRM_PROVEEDOR: "espejo",
        HUBSPOT_TOKEN: TOKEN,
        ...(direccion === undefined ? {} : { CRM_ESPEJO_URL: direccion }),
      };

      const crm = crearProveedorCrm(env, { fetchImpl, logger });

      expect(crm, String(direccion)).toBeNull();
      expect(fetchImpl).not.toHaveBeenCalled();
      // Texto exacto: así tampoco puede llevar la dirección ni el token.
      expect(logger.error.mock.calls, String(direccion)).toEqual([
        ['{"evento":"crm_espejo_invalido","proveedor":"espejo"}'],
      ]);
    }
  });

  it("C7 · el token de HubSpot nunca viaja al espejo", async () => {
    const fetchImpl = crearFetch();
    const crm = proveedor({ ...ENV_ESPEJO, HUBSPOT_TOKEN: TOKEN }, { fetchImpl, sleep: sinEspera() });

    await crm.upsertContacto(FILA);
    const { idExterno } = await crm.crearNegocio(FILA, "demo_agendada");
    await crm.moverNegocio(idExterno, "prueba");
    const modificados = await crm.negociosModificadosDesde(new Date("2026-01-01T00:00:00.000Z"));

    expect(modificados).toHaveLength(1);
    const llamadas = llamadasDe(fetchImpl);
    expect(llamadas.map((l) => l.method)).toEqual(expect.arrayContaining(["GET", "POST", "PATCH"]));
    for (const llamada of llamadas) {
      expect(JSON.stringify([llamada.url, llamada.headers, llamada.body ?? ""]), llamada.url).not.toContain(TOKEN);
    }
  });

  it("C8 · el espejo no ofrece el estado de S1", () => {
    const crm = proveedor(ENV_ESPEJO, { fetchImpl: crearFetch(), sleep: sinEspera() });

    expect(typeof crm.upsertContacto).toBe("function");
    expect(crm.estadoCorreoS1).toBeUndefined();
  });
});

// C2 · los cinco casos de la batería de RNF-08.
probarContratoCrm("espejo", (escenario) =>
  proveedor(ENV_ESPEJO, {
    fetchImpl: escenario === "arriba" ? crearFetch() : crearFetchCaido(),
    sleep: sinEspera(),
  }),
);

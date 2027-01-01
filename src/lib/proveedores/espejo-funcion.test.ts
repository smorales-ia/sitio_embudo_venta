/**
 * RF-93 · función de borde `hubspot-espejo` (tarea 161, C10 a C16). El `fetch` hacia Supabase es siempre simulado.
 * La función se importa en cada caso por su ruta, para que cada criterio falle (o pase) por separado.
 */
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildUpsertBody } from "@/lib/hubspot";
import type { LeadRow } from "@/lib/supabase";
import { ETIQUETA_ETAPA, PIPELINE_ESCRITURA } from "@/lib/proveedores/crm";
import { crearProveedorCrm } from "@/lib/proveedores/elegir";

interface DepsEspejo {
  supabaseUrl: string;
  clave: string;
  fetchImpl?: typeof fetch;
}

interface ModuloEspejo {
  manejarEspejo(req: Request, deps: DepsEspejo): Promise<Response>;
}

const ARCHIVO = new URL("../../../supabase/functions/hubspot-espejo/index.ts", import.meta.url);

const cargar = async (): Promise<ModuloEspejo> => (await import(/* @vite-ignore */ ARCHIVO.href)) as ModuloEspejo;

const SUPABASE = "https://pruebas.ejemplo.test";
const CLAVE = "clave-ficticia";
const TABLA = `${SUPABASE}/rest/v1/hubspot_espejo`;
const BASE = "https://ref.ejemplo.test/functions/v1/hubspot-espejo";
const BASE_RUNTIME = "https://ref.ejemplo.test/hubspot-espejo";
const EMAIL = "persona.prueba@estudio-prueba.cl";
const UPSERT = "/crm/v3/objects/contacts/batch/upsert";

const FILA: LeadRow = {
  email: EMAIL,
  nombre: "Persona Prueba",
  empresa: "Estudio Prueba",
  paso_embudo: "contacto",
  utm_source: "instagram",
};

const supabaseQueGuarda = () => vi.fn<typeof fetch>(async () => new Response(null, { status: 201 }));

const depsCon = (fetchImpl: typeof fetch): DepsEspejo => ({ supabaseUrl: SUPABASE, clave: CLAVE, fetchImpl });

const pedido = (url: string, method = "GET", cuerpo?: unknown) =>
  new Request(url, {
    method,
    headers: { Authorization: "Bearer cualquiera", "Content-Type": "application/json" },
    ...(cuerpo === undefined ? {} : { body: typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo) }),
  });

const filasGuardadas = (fn: ReturnType<typeof supabaseQueGuarda>) =>
  fn.mock.calls.map(([entrada, init]) => ({
    url: String(entrada),
    method: init?.method,
    apikey: new Headers(init?.headers).get("apikey"),
    fila: JSON.parse(String(init?.body)) as { metodo: string; ruta: string; cuerpo: unknown },
  }));

interface RespuestaUpsert {
  results: Array<{ id: unknown; properties: { email?: string } }>;
}

const urlContacto = (email: string) =>
  `${BASE}/crm/v3/objects/contacts/${encodeURIComponent(email)}?idProperty=email&properties=hs_object_id`;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("función hubspot-espejo", () => {
  it("C10 · el upsert queda guardado tal cual y responde con la forma de HubSpot", async () => {
    const { manejarEspejo } = await cargar();
    const cuerpo = buildUpsertBody({ email: EMAIL, firstname: "Persona Prueba" });

    for (const base of [BASE, BASE_RUNTIME]) {
      const supabase = supabaseQueGuarda();
      const res = await manejarEspejo(pedido(`${base}${UPSERT}`, "POST", cuerpo), depsCon(supabase));

      const filas = filasGuardadas(supabase);
      expect(filas, base).toHaveLength(1);
      expect(filas[0].url).toBe(TABLA);
      expect(filas[0].method).toBe("POST");
      expect(filas[0].apikey).toBe(CLAVE);
      expect(filas[0].fila.metodo).toBe("POST");
      expect(filas[0].fila.ruta).toBe(UPSERT);
      expect(filas[0].fila.cuerpo).toEqual(cuerpo);

      expect(res.status).toBe(200);
      const datos = (await res.json()) as RespuestaUpsert;
      expect(typeof datos.results[0].id).toBe("string");
      expect(datos.results[0].id).not.toBe("");
      expect(datos.results[0].properties.email).toBe(EMAIL);
    }
  });

  it("C11 · el contacto se lee por email con el mismo id del upsert", async () => {
    const { manejarEspejo } = await cargar();
    const supabase = supabaseQueGuarda();
    const deps = depsCon(supabase);
    const alta = await manejarEspejo(pedido(`${BASE}${UPSERT}`, "POST", buildUpsertBody({ email: EMAIL })), deps);
    const id = ((await alta.json()) as RespuestaUpsert).results[0].id;
    expect(id).toBeTruthy();
    supabase.mockClear();

    const leer = async (email: string) => {
      const res = await manejarEspejo(pedido(urlContacto(email)), deps);
      expect(res.status, email).toBe(200);
      return (await res.json()) as { id: string; properties: { hs_object_id: string } };
    };
    const mismo = await leer(EMAIL);
    const otro = await leer("otra.persona@estudio-prueba.cl");

    expect(mismo.id).toBe(id);
    expect(mismo.properties.hs_object_id).toBe(id);
    expect(otro.id).toBeTruthy();
    expect(otro.id).not.toBe(id);
    expect(supabase).not.toHaveBeenCalled();
  });

  it("C12 · el pipeline del espejo trae las seis etapas de la oferta", async () => {
    const { manejarEspejo } = await cargar();
    const supabase = supabaseQueGuarda();

    const res = await manejarEspejo(pedido(`${BASE}/crm/v3/pipelines/deals`), depsCon(supabase));

    expect(res.status).toBe(200);
    const datos = (await res.json()) as {
      results: Array<{ id: string; label: string; stages: Array<{ id: string; label: string }> }>;
    };
    const pipeline = datos.results.find((p) => p.label === PIPELINE_ESCRITURA);
    expect(pipeline).toBeDefined();
    const esperadas = Object.values(ETIQUETA_ETAPA).filter((e): e is string => e !== null);
    expect(esperadas).toHaveLength(6);
    expect(pipeline?.stages.map((s) => s.label).sort()).toEqual([...esperadas].sort());
    for (const etapa of pipeline?.stages ?? []) {
      expect(typeof etapa.id, etapa.label).toBe("string");
      expect(etapa.id, etapa.label).not.toBe("");
    }
    expect(supabase).not.toHaveBeenCalled();
  });

  it("C13 · crear y mover el negocio quedan guardados; la búsqueda responde vacía", async () => {
    const { manejarEspejo } = await cargar();

    const negocio = { properties: { dealname: "Estudio Prueba · Escritura en un clic", dealstage: "x" } };
    const alCrear = supabaseQueGuarda();
    const creado = await manejarEspejo(pedido(`${BASE}/crm/v3/objects/deals`, "POST", negocio), depsCon(alCrear));
    expect(creado.ok).toBe(true);
    expect(((await creado.json()) as { id: string }).id).toMatch(/^\d+$/);
    expect(filasGuardadas(alCrear).map((f) => [f.url, f.method, f.fila])).toEqual([
      [TABLA, "POST", expect.objectContaining({ metodo: "POST", ruta: "/crm/v3/objects/deals", cuerpo: negocio })],
    ]);

    const cambio = { properties: { dealstage: "x" } };
    const alMover = supabaseQueGuarda();
    const movido = await manejarEspejo(pedido(`${BASE}/crm/v3/objects/deals/202`, "PATCH", cambio), depsCon(alMover));
    expect(movido.status).toBe(200);
    expect(filasGuardadas(alMover).map((f) => [f.url, f.method, f.fila])).toEqual([
      [TABLA, "POST", expect.objectContaining({ metodo: "PATCH", ruta: "/crm/v3/objects/deals/202", cuerpo: cambio })],
    ]);

    const alBuscar = supabaseQueGuarda();
    const busqueda = await manejarEspejo(
      pedido(`${BASE}/crm/v3/objects/deals/search`, "POST", { filterGroups: [], limit: 100 }),
      depsCon(alBuscar),
    );
    expect(busqueda.status).toBe(200);
    expect(await busqueda.json()).toEqual({ results: [] });
    expect(alBuscar).not.toHaveBeenCalled();
  });

  it("C14 · sin poder guardar responde 503 y lo desconocido no se guarda", async () => {
    const { manejarEspejo } = await cargar();
    const upsert = () => pedido(`${BASE}${UPSERT}`, "POST", buildUpsertBody({ email: EMAIL }));

    const caidos = [
      vi.fn<typeof fetch>(async () => new Response("detalle-interno", { status: 500 })),
      vi.fn<typeof fetch>(async () => {
        throw new Error("detalle-interno");
      }),
    ];
    for (const supabase of caidos) {
      const res = await manejarEspejo(upsert(), depsCon(supabase));
      expect(supabase).toHaveBeenCalled();
      expect(res.status).toBe(503);
      const texto = await res.text();
      expect(texto).not.toContain(CLAVE);
      expect(texto).not.toContain("detalle-interno");
    }

    const sinUso = supabaseQueGuarda();
    const ilegible = await manejarEspejo(pedido(`${BASE}${UPSERT}`, "POST", "esto no es JSON"), depsCon(sinUso));
    expect(ilegible.status).toBe(400);
    const desconocida = await manejarEspejo(pedido(`${BASE}/crm/v3/objects/companies`), depsCon(sinUso));
    expect(desconocida.status).toBe(404);
    expect(sinUso).not.toHaveBeenCalled();
  });

  it("C15 · el adaptador espejo funciona contra la función", async () => {
    const { manejarEspejo } = await cargar();
    const supabase = supabaseQueGuarda();
    const fetchImpl = vi.fn<typeof fetch>(async (entrada, init) =>
      manejarEspejo(new Request(String(entrada), init), depsCon(supabase)),
    );
    const crm = crearProveedorCrm(
      { CRM_PROVEEDOR: "espejo", CRM_ESPEJO_URL: BASE },
      { fetchImpl, sleep: vi.fn(async () => {}) },
    );
    expect(crm).not.toBeNull();

    const contacto = await crm!.upsertContacto(FILA);
    const negocio = await crm!.crearNegocio(FILA, "demo_agendada");

    expect(contacto.idExterno).not.toBe("");
    expect(negocio.idExterno).not.toBe("");
    expect(filasGuardadas(supabase).map((f) => f.fila.ruta)).toEqual([UPSERT, "/crm/v3/objects/deals"]);
  });

  it("C16 · la función se importa sin Deno y sin abrir un servidor", async () => {
    expect((globalThis as { Deno?: unknown }).Deno).toBeUndefined();
    vi.resetModules();
    const modulo = await cargar();
    expect(typeof modulo.manejarEspejo).toBe("function");
    expect(readFileSync(ARCHIVO, "utf8").replace(/\r\n/g, "\n")).not.toMatch(/^import/m);

    // Gemelo: con Deno presente sí arranca el servidor, una vez.
    const serve = vi.fn();
    const variables: Record<string, string> = { SUPABASE_URL: SUPABASE, SUPABASE_SERVICE_ROLE_KEY: CLAVE };
    vi.stubGlobal("Deno", { serve, env: { get: (nombre: string) => variables[nombre] } });
    vi.resetModules();
    await cargar();
    expect(serve).toHaveBeenCalledTimes(1);
  });
});

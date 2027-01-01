/**
 * INT-1 · integración de la tanda A de la réplica (tarea 161): `GET /api/salud` con `commit` (RF-92) y `configuracion`
 * (RF-94), el adaptador `espejo` (RF-93) y la suscripción de Calendly al arrancar (RF-95), por las rutas reales.
 * Toda la red es un solo `fetch` simulado que reparte por host: nunca red real. Los datos y secretos son inventados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { register } from "@/instrumentation";
import { asegurarSuscripcionCalendly } from "@/lib/calendly-suscripcion";
import { crearProveedorCrm } from "@/lib/proveedores/elegir";
import { crearCacheSalud, PROPIEDADES_CRM, respuestaSalud } from "@/lib/salud";
import type { LeadRow } from "@/lib/supabase";
import { manejarEspejo } from "../../supabase/functions/hubspot-espejo/index";

vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));

type Entorno = Record<string, string | undefined>;

const COMMIT = "0b078a2c4d5e6f708192a3b4c5d6e7f809112233";
const SITIO_URL = "https://sitio-prueba.cl";
const DESTINO = "https://sitio-prueba.cl/api/calendly";
const SUPABASE_URL = "https://abcdefghijklmnopqrst.supabase.co";
const CRM_ESPEJO_URL = "https://espejo.ejemplo.test/functions/v1/hubspot-espejo";
const PRUEBAS_URL = "https://pruebas.ejemplo.test";
const CLAVE_PRUEBAS = "clave-ficticia";
const EVENTOS = ["invitee.created", "invitee.canceled"];

const SECRETOS = {
  HUBSPOT_TOKEN: "hubspot-inventado",
  CALENDLY_TOKEN: "calendly-de-prueba",
  CALENDLY_WEBHOOK_SECRET: "webhook-agenda-falso",
  N8N_HMAC_SECRET: "hmac-del-transporte",
  BREVO_WEBHOOK_TOKEN: "brevo-simulado",
  SUPABASE_SECRET_KEY: "base-secreta-ejemplo",
};

const ENV_COMPLETO: Entorno = { ...SECRETOS, SUPABASE_URL, SITIO_URL, RAILWAY_GIT_COMMIT_SHA: COMMIT };

const ENV_AGENDA = {
  CALENDLY_TOKEN: SECRETOS.CALENDLY_TOKEN,
  CALENDLY_WEBHOOK_SECRET: SECRETOS.CALENDLY_WEBHOOK_SECRET,
  SUPABASE_URL,
  SUPABASE_SECRET_KEY: SECRETOS.SUPABASE_SECRET_KEY,
  SITIO_URL,
};

const LEAD: LeadRow = {
  email: "persona.prueba@estudio-prueba.cl",
  nombre: "Persona Prueba",
  empresa: "Estudio Prueba",
  paso_embudo: "contacto",
  utm_source: "instagram",
};

interface Suscripcion {
  uri: string;
  callback_url: string;
  state: "active" | "disabled";
  events: string[];
  scope: string;
}

const suscripcion = (state: Suscripcion["state"]): Suscripcion => ({
  uri: "https://api.calendly.com/webhook_subscriptions/WH1",
  callback_url: DESTINO,
  state,
  events: [...EVENTOS],
  scope: "user",
});

interface Pedido {
  metodo: string;
  url: string;
  host: string;
  cabeceras: Record<string, string>;
  cuerpo: string | undefined;
}

interface Escenario {
  supabase?: number;
  /** Lo que Calendly ya guarda al empezar. */
  suscripciones?: Suscripcion[];
  /** Con texto, Calendly y HubSpot responden 500 con ese cuerpo. */
  cuerpoCaido?: string;
}

const json = (status: number, cuerpo: unknown) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { "content-type": "application/json" } });

function aPedido(entrada: Parameters<typeof fetch>[0], init: RequestInit | undefined): Pedido {
  const url = String(entrada);
  return {
    metodo: init?.method ?? "GET",
    url,
    host: new URL(url).host,
    cabeceras: Object.fromEntries(new Headers(init?.headers).entries()),
    cuerpo: typeof init?.body === "string" ? init.body : undefined,
  };
}

/** La red entera: Supabase de producción, Calendly con estado, HubSpot y la función del espejo con su Supabase. */
function simularRed(escenario: Escenario = {}) {
  const pedidos: Pedido[] = [];
  const dePruebas: Pedido[] = [];
  const guardadas: Suscripcion[] = [...(escenario.suscripciones ?? [])];
  const altas: Array<Record<string, unknown>> = [];

  const fetchPruebas = vi.fn<typeof fetch>(async (entrada, init) => {
    dePruebas.push(aPedido(entrada, init));
    return new Response(null, { status: 201 });
  });

  const fetchImpl = vi.fn<typeof fetch>(async (entrada, init) => {
    const pedido = aPedido(entrada, init);
    pedidos.push(pedido);
    const url = new URL(pedido.url);

    if (url.host === "abcdefghijklmnopqrst.supabase.co") return json(escenario.supabase ?? 200, []);

    if (url.host === "api.calendly.com") {
      if (escenario.cuerpoCaido) return new Response(escenario.cuerpoCaido, { status: 500 });
      if (pedido.metodo === "GET" && url.pathname === "/users/me") {
        return json(200, {
          resource: {
            uri: "https://api.calendly.com/users/USR1",
            current_organization: "https://api.calendly.com/organizations/ORG1",
          },
        });
      }
      if (url.pathname === "/webhook_subscriptions" && pedido.metodo === "GET") {
        return json(200, { collection: guardadas, pagination: { next_page: null } });
      }
      if (url.pathname === "/webhook_subscriptions" && pedido.metodo === "POST") {
        const alta = JSON.parse(pedido.cuerpo ?? "{}") as Record<string, unknown>;
        if (guardadas.some((s) => s.callback_url === alta.url)) return json(409, {});
        const nueva: Suscripcion = {
          uri: "https://api.calendly.com/webhook_subscriptions/NUEVA",
          callback_url: String(alta.url),
          state: "active",
          events: alta.events as string[],
          scope: String(alta.scope),
        };
        altas.push(alta);
        guardadas.push(nueva);
        return json(201, { resource: nueva });
      }
      return json(404, {});
    }

    if (url.host === "api.hubapi.com") {
      if (escenario.cuerpoCaido) return new Response(escenario.cuerpoCaido, { status: 500 });
      if (url.pathname === "/crm/v3/properties/contacts") {
        return json(200, { results: PROPIEDADES_CRM.map((name) => ({ name })) });
      }
      return json(404, {});
    }

    if (url.host === "espejo.ejemplo.test") {
      return manejarEspejo(new Request(pedido.url, init), {
        supabaseUrl: PRUEBAS_URL,
        clave: CLAVE_PRUEBAS,
        fetchImpl: fetchPruebas,
      });
    }

    return json(404, {});
  });

  return { fetchImpl, pedidos, dePruebas, guardadas, altas };
}

type Red = ReturnType<typeof simularRed>;

const aHost = (red: Red, host: string) => red.pedidos.filter((p) => p.host === host);
const aCalendly = (red: Red) => aHost(red, "api.calendly.com");

const crearLogger = () => ({ log: vi.fn<Console["log"]>(), error: vi.fn<Console["error"]>() });

/** Las líneas JSON que recibieron esos dobles. */
const lineas = (...dobles: Array<{ mock: { calls: unknown[][] } }>) =>
  dobles.flatMap((d) => d.mock.calls.map(([texto]) => JSON.parse(String(texto)) as Record<string, unknown>));

/** Todo nombre que alguna pieza de la tanda lee: se vacía antes de cada caso para que no entre el del equipo. */
const VARIABLES = [
  ...Object.keys(SECRETOS),
  "SUPABASE_URL",
  "SITIO_URL",
  "RAILWAY_PUBLIC_DOMAIN",
  "RAILWAY_GIT_COMMIT_SHA",
  "CRM_PROVEEDOR",
  "CRM_ESPEJO_URL",
  "NEXT_RUNTIME",
  "NEXT_PHASE",
];

function ponerEnv(env: Entorno) {
  for (const nombre of VARIABLES) vi.stubEnv(nombre, env[nombre]);
}

/** `GET()` de la ruta importada de nuevo: así empieza con la caché del proceso vacía. */
async function pedirSalud() {
  vi.resetModules();
  const { GET } = await import("@/app/api/salud/route");
  const res = await GET();
  return {
    status: res.status,
    cacheControl: res.headers.get("cache-control"),
    cuerpo: (await res.json()) as Record<string, unknown> & { configuracion: Record<string, unknown> },
  };
}

beforeEach(() => {
  ponerEnv({});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("integración de la tanda A de la réplica (INT-1)", () => {
  it("C1 · salud trae commit y configuracion juntos y conserva su 200 y su 503", async () => {
    const configuracion = {
      hubspot_token: true,
      calendly_token: true,
      calendly_webhook_secret: true,
      n8n_hmac_secret: true,
      brevo_webhook_token: true,
      supabase: true,
      calendly_webhook: "suscrito",
      crm_propiedades: "completas",
    };
    const pedir = async (env: Entorno, supabase: number) => {
      ponerEnv(env);
      vi.stubGlobal("fetch", simularRed({ supabase, suscripciones: [suscripcion("active")] }).fetchImpl);
      const r = await pedirSalud();
      expect(r.cacheControl).toBe("no-store");
      expect(Object.keys(r.cuerpo).sort()).toEqual(["commit", "configuracion", "ok", "supabase"]);
      return r;
    };

    const sana = await pedir(ENV_COMPLETO, 200);
    expect(sana.status).toBe(200);
    expect(sana.cuerpo).toMatchObject({ ok: true, supabase: "ok", commit: COMMIT });
    expect(sana.cuerpo.configuracion).toEqual(configuracion);

    const caida = await pedir(ENV_COMPLETO, 503);
    expect(caida.status).toBe(503);
    expect(caida.cuerpo).toMatchObject({ ok: false, supabase: "error", commit: COMMIT });
    expect(caida.cuerpo.configuracion).toEqual(configuracion);

    const sinConfigurar = await pedir(
      { ...ENV_COMPLETO, SUPABASE_URL: undefined, RAILWAY_GIT_COMMIT_SHA: undefined },
      200,
    );
    expect(sinConfigurar.status).toBe(503);
    expect(sinConfigurar.cuerpo).toMatchObject({ ok: true, supabase: "sin_configurar", commit: "desconocido" });
    expect(sinConfigurar.cuerpo.configuracion.supabase).toBe(false);
  });

  it("C2 · quien llama sin sesión no ve ningún valor de variable, solo el commit", async () => {
    const prohibidos: Record<string, string> = {
      ...SECRETOS,
      SUPABASE_URL,
      "SUPABASE_URL (ref del proyecto)": "abcdefghijklmnopqrst",
      CRM_ESPEJO_URL,
      "CRM_ESPEJO_URL (host)": "espejo.ejemplo.test",
      SITIO_URL: "sitio-prueba.cl",
    };
    ponerEnv({ ...ENV_COMPLETO, CRM_ESPEJO_URL });
    const red = simularRed({ cuerpoCaido: JSON.stringify({ ...prohibidos, RAILWAY_GIT_COMMIT_SHA: COMMIT }) });
    vi.stubGlobal("fetch", red.fetchImpl);

    const { status, cuerpo } = await pedirSalud();

    // Presencia: las dos herramientas caídas sí se consultaron, así que su cuerpo pudo haberse filtrado.
    expect(aCalendly(red).length).toBeGreaterThan(0);
    expect(aHost(red, "api.hubapi.com").length).toBeGreaterThan(0);
    const texto = JSON.stringify(cuerpo);
    for (const [variable, valor] of Object.entries(prohibidos)) {
      expect(texto.includes(valor), `la respuesta trae el valor de ${variable}`).toBe(false);
    }
    expect(cuerpo.commit).toBe(COMMIT);
    expect(texto.split(COMMIT)).toHaveLength(2);
    expect(JSON.stringify(cuerpo.configuracion)).not.toContain(COMMIT);
    expect(cuerpo.configuracion).toMatchObject({
      calendly_webhook: "no_verificable",
      crm_propiedades: "no_verificable",
    });
    expect(status).toBe(200);
  });

  it("C3 · lo que el arranque suscribe, la salud lo ve suscrito", async () => {
    ponerEnv({ ...ENV_AGENDA, SITIO_URL: `${SITIO_URL}/`, NEXT_RUNTIME: "nodejs" });
    const red = simularRed();
    vi.stubGlobal("fetch", red.fetchImpl);
    const consolaLog = vi.spyOn(console, "log").mockImplementation(() => {});
    const consolaError = vi.spyOn(console, "error").mockImplementation(() => {});
    const leer = async () => (await respuestaSalud(process.env, { cache: crearCacheSalud() })).cuerpo.configuracion;

    expect((await leer()).calendly_webhook).toBe("no_suscrito");

    await register();
    await vi.waitFor(() => {
      expect(red.guardadas).toHaveLength(1);
      expect(lineas(consolaLog).map((l) => l.evento)).toContain("calendly_webhook_creado");
    });

    expect(red.altas[0]).toMatchObject({
      url: DESTINO,
      events: EVENTOS,
      scope: "user",
      signing_key: SECRETOS.CALENDLY_WEBHOOK_SECRET,
    });
    expect(red.guardadas[0].state).toBe("active");
    expect((await leer()).calendly_webhook).toBe("suscrito");

    const logger = crearLogger();
    await expect(asegurarSuscripcionCalendly({ logger })).resolves.toBe("ok");

    const escrituras = aCalendly(red).filter((p) => p.metodo !== "GET");
    expect(escrituras.map((p) => [p.metodo, p.url])).toEqual([
      ["POST", "https://api.calendly.com/webhook_subscriptions"],
    ]);
    const registrado = JSON.stringify([
      logger.log.mock.calls,
      logger.error.mock.calls,
      consolaLog.mock.calls,
      consolaError.mock.calls,
    ]);
    expect(registrado).toContain("calendly_webhook_ok");
    expect(registrado).not.toContain(SECRETOS.CALENDLY_TOKEN);
    expect(registrado).not.toContain(SECRETOS.CALENDLY_WEBHOOK_SECRET);
  });

  it("C4 · el arranque no toca la caché de la salud y se ve a las 24 horas", async () => {
    const red = simularRed();
    const cache = crearCacheSalud();
    const leer = (fecha: string) =>
      respuestaSalud(ENV_AGENDA, { fetchImpl: red.fetchImpl, cache, ahora: () => new Date(fecha) });
    const lecturas = () => aCalendly(red).filter((p) => p.metodo === "GET").length;

    const primera = await leer("2027-01-02T12:00:00Z");
    expect(primera.cuerpo.configuracion.calendly_webhook).toBe("no_suscrito");

    await expect(
      asegurarSuscripcionCalendly({ env: ENV_AGENDA, fetchImpl: red.fetchImpl, logger: crearLogger() }),
    ).resolves.toBe("creado");
    expect(red.guardadas.map((s) => [s.callback_url, s.state])).toEqual([[DESTINO, "active"]]);

    const antes = aCalendly(red).length;
    const cincoMinutos = await leer("2027-01-02T12:05:00Z");
    expect(cincoMinutos.cuerpo.configuracion.calendly_webhook).toBe("no_suscrito");
    expect(aCalendly(red)).toHaveLength(antes);

    const getsAntes = lecturas();
    const alDiaSiguiente = await leer("2027-01-03T12:00:00Z");
    expect(lecturas()).toBeGreaterThan(getsAntes);
    expect(alDiaSiguiente.cuerpo.configuracion.calendly_webhook).toBe("suscrito");

    expect([primera.status, cincoMinutos.status, alDiaSiguiente.status]).toEqual([200, 200, 200]);
  });

  it("C5 · una suscripción desactivada no se toca y la salud dice no_suscrito", async () => {
    const red = simularRed({ suscripciones: [suscripcion("disabled")] });
    const logger = crearLogger();

    await expect(
      asegurarSuscripcionCalendly({ env: ENV_AGENDA, fetchImpl: red.fetchImpl, logger }),
    ).resolves.toBe("ok");
    const salud = await respuestaSalud(ENV_AGENDA, { fetchImpl: red.fetchImpl, cache: crearCacheSalud() });

    expect(lineas(logger.log)).toEqual([
      expect.objectContaining({ evento: "calendly_webhook_ok", estado: "disabled" }),
    ]);
    expect(salud.cuerpo.configuracion.calendly_webhook).toBe("no_suscrito");
    expect(salud.status).toBe(200);
    expect(aCalendly(red).length).toBeGreaterThan(0);
    expect(aCalendly(red).filter((p) => p.metodo !== "GET")).toEqual([]);
    expect(red.guardadas).toEqual([suscripcion("disabled")]);
  });

  it("C6 · con token y sin secreto no se crea y la salud lo muestra", async () => {
    const env: Entorno = { ...ENV_AGENDA, CALENDLY_WEBHOOK_SECRET: undefined };
    const red = simularRed();
    const logger = crearLogger();

    await expect(asegurarSuscripcionCalendly({ env, fetchImpl: red.fetchImpl, logger })).resolves.toBe("sin_token");
    expect(lineas(logger.error)).toEqual([
      expect.objectContaining({ evento: "calendly_webhook_sin_token", falta: ["CALENDLY_WEBHOOK_SECRET"] }),
    ]);
    expect(red.pedidos).toEqual([]);

    const salud = await respuestaSalud(env, { fetchImpl: red.fetchImpl, cache: crearCacheSalud() });

    expect(salud.cuerpo.configuracion).toMatchObject({
      calendly_token: true,
      calendly_webhook_secret: false,
      calendly_webhook: "no_suscrito",
    });
    expect(aCalendly(red).length).toBeGreaterThan(0);
    expect(aCalendly(red).filter((p) => p.metodo !== "GET")).toEqual([]);
    expect(red.guardadas).toEqual([]);
  });

  it("C7 · en dev el lead llega al espejo y nada toca HubSpot ni Calendly", async () => {
    const env: Entorno = {
      CRM_PROVEEDOR: "espejo",
      CRM_ESPEJO_URL,
      SUPABASE_URL,
      SUPABASE_SECRET_KEY: SECRETOS.SUPABASE_SECRET_KEY,
      SITIO_URL,
      RAILWAY_GIT_COMMIT_SHA: COMMIT,
    };
    const red = simularRed();
    const sleep = vi.fn(async () => {});

    const crm = crearProveedorCrm(env, { fetchImpl: red.fetchImpl, sleep });
    expect(crm).not.toBeNull();
    const { idExterno } = await crm!.upsertContacto(LEAD);
    expect(idExterno).toBeTruthy();

    expect(red.dePruebas.map((p) => [p.metodo, p.url])).toEqual([["POST", `${PRUEBAS_URL}/rest/v1/hubspot_espejo`]]);
    const fila = JSON.parse(red.dePruebas[0].cuerpo ?? "null") as {
      ruta: string;
      cuerpo: { inputs: Array<{ id: string }> };
    };
    expect(fila.ruta).toBe("/crm/v3/objects/contacts/batch/upsert");
    expect(fila.cuerpo.inputs[0].id).toBe("persona.prueba@estudio-prueba.cl");

    const salud = await respuestaSalud(env, { fetchImpl: red.fetchImpl, cache: crearCacheSalud() });
    expect(salud.status).toBe(200);
    expect(salud.cuerpo.commit).toBe(COMMIT);
    expect(salud.cuerpo.configuracion).toMatchObject({
      hubspot_token: false,
      calendly_token: false,
      calendly_webhook: "sin_token",
      crm_propiedades: "sin_token",
      supabase: true,
    });

    await expect(
      asegurarSuscripcionCalendly({ env, fetchImpl: red.fetchImpl, logger: crearLogger() }),
    ).resolves.toBe("sin_token");

    expect(aHost(red, "espejo.ejemplo.test").length).toBeGreaterThan(0);
    expect(aHost(red, "api.hubapi.com")).toEqual([]);
    expect(aCalendly(red)).toEqual([]);
  });

  it("C8 · con el espejo elegido la salud no lee las propiedades del portal", async () => {
    const leer = async (direccion: string) => {
      const env: Entorno = {
        HUBSPOT_TOKEN: SECRETOS.HUBSPOT_TOKEN,
        SUPABASE_URL,
        SUPABASE_SECRET_KEY: SECRETOS.SUPABASE_SECRET_KEY,
        CRM_PROVEEDOR: "espejo",
        CRM_ESPEJO_URL: direccion,
      };
      const red = simularRed();
      const salud = await respuestaSalud(env, { fetchImpl: red.fetchImpl, cache: crearCacheSalud() });

      expect(salud.status).toBe(200);
      expect(salud.cuerpo.configuracion).toMatchObject({ hubspot_token: true, crm_propiedades: "no_verificable" });
      expect(aHost(red, "abcdefghijklmnopqrst.supabase.co")).toHaveLength(1);
      expect(aHost(red, "api.hubapi.com")).toEqual([]);
      expect(JSON.stringify(salud.cuerpo)).not.toContain("espejo.ejemplo.test");
      return red;
    };

    await leer(CRM_ESPEJO_URL);
    const sinHttps = await leer("http://espejo.ejemplo.test/functions/v1/hubspot-espejo");
    expect(aHost(sinHttps, "espejo.ejemplo.test")).toEqual([]);
  });
});

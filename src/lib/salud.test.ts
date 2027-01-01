/**
 * Objeto `configuracion` de GET /api/salud (Spec RF-94). Todo con `fetch` simulado y valores inventados.
 * El módulo `@/lib/salud` se importa por ruta en tiempo de ejecución: lo crea la tarea 161.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { estadoSalud } from "@/lib/supabase";
import { GET } from "@/app/api/salud/route";

vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));

type Entorno = Record<string, string | undefined>;

interface Configuracion {
  hubspot_token: boolean;
  calendly_token: boolean;
  calendly_webhook_secret: boolean;
  n8n_hmac_secret: boolean;
  brevo_webhook_token: boolean;
  supabase: boolean;
  calendly_webhook: string;
  crm_propiedades: string | string[];
}

interface Deps {
  fetchImpl?: typeof fetch;
  ahora?: () => Date;
  cache?: unknown;
}

interface ModuloSalud {
  estadoConfiguracion(env: Entorno, deps?: Deps): Promise<Configuracion>;
  respuestaSalud(
    env: Entorno,
    deps?: Deps,
  ): Promise<{ status: 200 | 503; cuerpo: Record<string, unknown> & { configuracion: Configuracion } }>;
  crearCacheSalud(): unknown;
  PROPIEDADES_CRM: readonly string[];
}

const RUTA_MODULO: string = "@/lib/salud";
const cargar = async (): Promise<ModuloSalud> => (await import(/* @vite-ignore */ RUTA_MODULO)) as ModuloSalud;

const PROPIEDADES = [
  "iapro_rol",
  "iapro_tamano_empresa",
  "iapro_proceso_principal",
  "iapro_plazo",
  "iapro_calificacion",
  "iapro_paso_embudo",
  "iapro_consentimiento_marketing",
  "iapro_fecha_consentimiento",
  "iapro_utm_source",
  "iapro_utm_medium",
  "iapro_utm_campaign",
  "iapro_utm_content",
  "iapro_cita_inicio",
  "iapro_cita_estado",
  "iapro_cita_reservada",
  "iapro_cita_enlace",
  "iapro_cita_reprogramar",
  "iapro_recordatorio_24h",
  "iapro_recordatorio_1h",
  "iapro_email_secuencia",
  "iapro_email_paso",
  "iapro_email_estado",
  "iapro_email_ultimo_envio",
  "iapro_email_ultima_apertura",
  "iapro_email_ultimo_clic",
  "iapro_email_clics",
  "iapro_email_agendo_desde",
  "iapro_interes",
];

const SECRETOS = {
  HUBSPOT_TOKEN: "hubspot-inventado",
  CALENDLY_TOKEN: "calendly-de-prueba",
  CALENDLY_WEBHOOK_SECRET: "webhook-agenda-falso",
  N8N_HMAC_SECRET: "hmac-del-transporte",
  BREVO_WEBHOOK_TOKEN: "brevo-simulado",
  SUPABASE_SECRET_KEY: "base-secreta-ejemplo",
};
const SUPABASE_URL = "https://abcdefghijklmnopqrst.supabase.co";
const SITIO_URL = "https://embudo-prueba.example";

const ENV: Entorno = { ...SECRETOS, SUPABASE_URL };
const ENV_SITIO: Entorno = { ...ENV, SITIO_URL };

const URL_PROPIEDADES = "https://api.hubapi.com/crm/v3/properties/contacts";
const URL_USUARIO = "https://api.calendly.com/users/me";
const URI_USUARIO = "https://api.calendly.com/users/USR1";
const URI_ORGANIZACION = "https://api.calendly.com/organizations/ORG1";
const ACTIVA = { callback_url: `${SITIO_URL}/api/calendly`, state: "active" };

/** "red" = la llamada rechaza (sin red); un número = ese status. */
type Fallo = number | "red";

interface Escenario {
  supabase?: Fallo;
  crm?: Fallo;
  usuario?: Fallo;
  suscripciones?: Fallo;
  coleccion?: unknown[];
  nombres?: string[];
  cuerpoError?: string;
}

/** Un `fetch` simulado por ruta. El escenario se lee en cada llamada, así se puede cambiar a mitad de una prueba. */
function simular(escenario: Escenario = {}) {
  return vi.fn<typeof fetch>(async (entrada) => {
    const url = String(entrada);
    const responder = (estado: Fallo | undefined, cuerpo: unknown) => {
      if (estado === "red") throw new TypeError("fetch failed");
      const status = estado ?? 200;
      const texto = status === 200 ? JSON.stringify(cuerpo) : (escenario.cuerpoError ?? "{}");
      return new Response(texto, { status, headers: { "content-type": "application/json" } });
    };
    if (url.startsWith(`${SUPABASE_URL}/`)) return responder(escenario.supabase, []);
    if (url === URL_PROPIEDADES) {
      const nombres = escenario.nombres ?? [...PROPIEDADES, "email", "firstname"];
      return responder(escenario.crm, { results: nombres.map((name) => ({ name })) });
    }
    if (url === URL_USUARIO) {
      return responder(escenario.usuario, {
        resource: { uri: URI_USUARIO, current_organization: URI_ORGANIZACION },
      });
    }
    if (url.startsWith("https://api.calendly.com/webhook_subscriptions")) {
      return responder(escenario.suscripciones, { collection: escenario.coleccion ?? [ACTIVA] });
    }
    return new Response("{}", { status: 404 });
  });
}

type FetchSimulado = ReturnType<typeof simular>;

const llamadas = (fn: FetchSimulado, host?: string) =>
  fn.mock.calls
    .map(([entrada, init]) => ({
      url: new URL(String(entrada)),
      method: init?.method ?? "GET",
      autorizacion: new Headers(init?.headers).get("authorization"),
      signal: init?.signal,
    }))
    .filter((l) => host === undefined || l.url.host === host);

const HOST_CRM = "api.hubapi.com";
const HOST_AGENDA = "api.calendly.com";

const BOOLEANOS = [
  "hubspot_token",
  "calendly_token",
  "calendly_webhook_secret",
  "n8n_hmac_secret",
  "brevo_webhook_token",
  "supabase",
] as const;

const booleanos = (valor: boolean) => Object.fromEntries(BOOLEANOS.map((k) => [k, valor]));

async function configurar(env: Entorno, fetchImpl: typeof fetch) {
  const m = await cargar();
  return m.estadoConfiguracion(env, { fetchImpl, cache: m.crearCacheSalud() });
}

async function responderSalud(env: Entorno, fetchImpl: typeof fetch) {
  const m = await cargar();
  return m.respuestaSalud(env, { fetchImpl, cache: m.crearCacheSalud() });
}

describe("configuracion de la salud (RF-94)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("C1 · un booleano por variable: con valor es true", async () => {
    const r = await configurar(ENV, simular());

    expect(r).toMatchObject(booleanos(true));
    expect(Object.keys(r).sort()).toEqual([...BOOLEANOS, "calendly_webhook", "crm_propiedades"].sort());
  });

  it("C2 · sin valor o solo espacios es false y sin token no llama a nada", async () => {
    const enBlanco: Entorno = {
      ...Object.fromEntries(Object.keys(SECRETOS).map((k) => [k, "   "])),
      SUPABASE_URL: "http://abcdefghijklmnopqrst.supabase.co",
    };
    for (const env of [{}, enBlanco]) {
      const fetchImpl = simular();
      expect(await configurar(env, fetchImpl)).toStrictEqual({
        ...booleanos(false),
        calendly_webhook: "sin_token",
        crm_propiedades: "sin_token",
      });
      expect(fetchImpl).not.toHaveBeenCalled();
    }
  });

  it("C3 · la respuesta no contiene ningún valor de variable: busca cada secreto ficticio y falla si aparece", async () => {
    const { PROPIEDADES_CRM } = await cargar();
    // Nombres fijos del contrato: sus tramos pueden coincidir con un valor ficticio sin que sea una fuga.
    const fijos = [
      "configuracion",
      ...BOOLEANOS,
      "calendly_webhook",
      "crm_propiedades",
      "suscrito",
      "no_suscrito",
      "sin_token",
      "no_verificable",
      "completas",
      ...PROPIEDADES_CRM,
      "ok",
      "supabase",
      "error",
      "sin_configurar",
      "commit",
      "desconocido",
      "true",
      "false",
    ];
    const prohibidos: Array<{ variable: string; tramo: string }> = [];
    const descartados = new Set<string>();
    for (const [variable, valor] of Object.entries(SECRETOS)) {
      prohibidos.push({ variable, tramo: valor });
      for (let i = 0; i + 6 <= valor.length; i++) {
        const tramo = valor.slice(i, i + 6);
        if (fijos.some((nombre) => nombre.includes(tramo))) descartados.add(tramo);
        else prohibidos.push({ variable, tramo });
      }
    }
    expect([...descartados].sort()).toEqual(
      ["alendl", "calend", "ebhook", "hubspo", "lendly", "secret", "ubspot", "webhoo"].sort(),
    );
    prohibidos.push(
      { variable: "SUPABASE_URL", tramo: SUPABASE_URL },
      { variable: "SUPABASE_URL", tramo: "abcdefghijklmnopqrst" },
    );

    const repetidos = [...Object.values(SECRETOS), SUPABASE_URL].join(" ");
    const cuerpoError = JSON.stringify({ message: repetidos, title: repetidos });
    const escenarios: Record<string, Escenario> = {
      "todo bien": { nombres: [...PROPIEDADES, ...Object.values(SECRETOS)] },
      "500 que repite los valores": { crm: 500, usuario: 500, suscripciones: 500, cuerpoError },
      "sin red": { crm: "red", usuario: "red", suscripciones: "red" },
    };
    for (const [nombre, escenario] of Object.entries(escenarios)) {
      const fetchImpl = simular(escenario);
      const { cuerpo } = await responderSalud(ENV_SITIO, fetchImpl);
      // Presencia: la respuesta sí trae el objeto y sí se consultó a las dos herramientas.
      expect(cuerpo.configuracion, nombre).toMatchObject(booleanos(true));
      expect(llamadas(fetchImpl, HOST_CRM).length, nombre).toBeGreaterThan(0);
      expect(llamadas(fetchImpl, HOST_AGENDA).length, nombre).toBeGreaterThan(0);

      const texto = JSON.stringify(cuerpo);
      for (const { variable, tramo } of prohibidos) {
        expect(texto.includes(tramo), `${nombre}: aparece el valor de ${variable}`).toBe(false);
      }
    }
  });

  it("C4 · con token responde completas", async () => {
    const fetchImpl = simular();
    const r = await configurar(ENV, fetchImpl);

    expect(r.crm_propiedades).toBe("completas");
    const alCrm = llamadas(fetchImpl, HOST_CRM);
    expect(alCrm).toHaveLength(1);
    expect(alCrm[0].url.href).toBe(URL_PROPIEDADES);
    expect(alCrm[0].method).toBe("GET");
    expect(alCrm[0].autorizacion).toBe(`Bearer ${SECRETOS.HUBSPOT_TOKEN}`);
    expect(alCrm[0].signal).toBeInstanceOf(AbortSignal);
  });

  it("C5 · con token responde la lista de las que faltan", async () => {
    const presentes = PROPIEDADES.filter((p) => p !== "iapro_cita_enlace" && p !== "iapro_interes");
    const r = await configurar(ENV, simular({ nombres: ["iapro_otra", ...presentes, "email"] }));

    expect(r.crm_propiedades).toStrictEqual(["iapro_cita_enlace", "iapro_interes"]);
  });

  it("C6 · si el CRM no responde dice no_verificable y el resto no cambia", async () => {
    const base = await responderSalud(ENV_SITIO, simular());
    expect(base.status).toBe(200);
    expect(base.cuerpo.configuracion.crm_propiedades).toBe("completas");

    for (const crm of [500, 403, "red"] as const) {
      const fetchImpl = simular({ crm });
      const r = await responderSalud(ENV_SITIO, fetchImpl);

      expect(llamadas(fetchImpl, HOST_CRM).length, String(crm)).toBeGreaterThan(0);
      expect(r.status, String(crm)).toBe(200);
      expect(r.cuerpo, String(crm)).toStrictEqual({
        ...base.cuerpo,
        configuracion: { ...base.cuerpo.configuracion, crm_propiedades: "no_verificable" },
      });
    }
  });

  it("C7 · un CRM elegido que no lee propiedades dice no_verificable", async () => {
    const conHubspot = simular();
    await configurar(ENV, conHubspot);
    expect(llamadas(conHubspot, HOST_CRM)).toHaveLength(1);

    const fetchImpl = simular();
    const r = await configurar({ ...ENV, CRM_PROVEEDOR: "ninguno" }, fetchImpl);

    expect(r.crm_propiedades).toBe("no_verificable");
    expect(llamadas(fetchImpl, HOST_CRM)).toHaveLength(0);
  });

  it("C8 · con la suscripción activa del propio dominio dice suscrito", async () => {
    const fetchImpl = simular();
    const r = await configurar(ENV_SITIO, fetchImpl);

    expect(r.calendly_webhook).toBe("suscrito");
    const aCalendly = llamadas(fetchImpl, HOST_AGENDA);
    expect(aCalendly).toHaveLength(2);
    expect(aCalendly[0].url.href).toBe(URL_USUARIO);
    expect(aCalendly[1].url.pathname).toBe("/webhook_subscriptions");
    expect(aCalendly[1].url.searchParams.get("organization")).toBe(URI_ORGANIZACION);
    expect(aCalendly[1].url.searchParams.get("user")).toBe(URI_USUARIO);
    expect(aCalendly[1].url.searchParams.get("scope")).toBe("user");
    for (const l of aCalendly) {
      expect(l.method).toBe("GET");
      expect(l.autorizacion).toBe(`Bearer ${SECRETOS.CALENDLY_TOKEN}`);
      expect(l.signal).toBeInstanceOf(AbortSignal);
    }
  });

  it("C9 · sin una suscripción activa del propio dominio dice no_suscrito y no crea nada", async () => {
    const casos: Record<string, unknown[]> = {
      "colección vacía": [],
      "otro dominio": [{ callback_url: "https://otro.example/api/calendly", state: "active" }],
      disabled: [{ callback_url: ACTIVA.callback_url, state: "disabled" }],
      "sin state": [{ callback_url: ACTIVA.callback_url }],
    };
    for (const [nombre, coleccion] of Object.entries(casos)) {
      const fetchImpl = simular({ coleccion });
      const r = await configurar(ENV_SITIO, fetchImpl);

      expect(r.calendly_webhook, nombre).toBe("no_suscrito");
      const aCalendly = llamadas(fetchImpl, HOST_AGENDA);
      expect(aCalendly, nombre).toHaveLength(2);
      expect(aCalendly.map((l) => l.method), nombre).toEqual(["GET", "GET"]);
    }
  });

  it("C10 · sin token dice sin_token", async () => {
    const fetchImpl = simular();
    const r = await configurar({ ...ENV_SITIO, CALENDLY_TOKEN: undefined }, fetchImpl);

    expect(r.calendly_webhook).toBe("sin_token");
    expect(r.calendly_token).toBe(false);
    expect(r.calendly_webhook_secret).toBe(true);
    expect(llamadas(fetchImpl, HOST_AGENDA)).toHaveLength(0);
  });

  it("C11 · si Calendly no responde dice no_verificable y el resto no cambia", async () => {
    const base = await responderSalud(ENV_SITIO, simular());
    expect(base.cuerpo.configuracion.calendly_webhook).toBe("suscrito");

    const casos: Record<string, Escenario> = {
      "users/me 401": { usuario: 401 },
      "webhook_subscriptions 500": { suscripciones: 500 },
      "sin red": { usuario: "red", suscripciones: "red" },
    };
    for (const [nombre, escenario] of Object.entries(casos)) {
      const fetchImpl = simular(escenario);
      const r = await responderSalud(ENV_SITIO, fetchImpl);

      expect(llamadas(fetchImpl, HOST_AGENDA).length, nombre).toBeGreaterThan(0);
      expect(r.status, nombre).toBe(200);
      expect(r.cuerpo, nombre).toStrictEqual({
        ...base.cuerpo,
        configuracion: { ...base.cuerpo.configuracion, calendly_webhook: "no_verificable" },
      });
    }
  });

  it("C12 · sin dirección propia no se puede comparar y dice no_verificable", async () => {
    const fetchImpl = simular();
    const r = await configurar({ ...ENV, SITIO_URL: undefined, RAILWAY_PUBLIC_DOMAIN: undefined }, fetchImpl);

    expect(r.calendly_token).toBe(true);
    expect(r.calendly_webhook).toBe("no_verificable");
    expect(llamadas(fetchImpl, HOST_AGENDA)).toHaveLength(0);
  });

  it("C13 · la lectura se guarda un día y a las 24 horas se repite", async () => {
    const m = await cargar();
    const casos = [
      { primero: {}, webhook: "suscrito", propiedades: "completas" },
      {
        primero: { crm: 500, usuario: 500, suscripciones: 500 },
        webhook: "no_verificable",
        propiedades: "no_verificable",
      },
    ] satisfies Array<{ primero: Escenario; webhook: string; propiedades: string }>;

    for (const { primero, webhook, propiedades } of casos) {
      const escenario: Escenario = { ...primero };
      const fetchImpl = simular(escenario);
      const cache = m.crearCacheSalud();
      let hora = "2027-01-02T12:00:00Z";
      const leer = () => m.estadoConfiguracion(ENV_SITIO, { fetchImpl, cache, ahora: () => new Date(hora) });
      const esperado = { calendly_webhook: webhook, crm_propiedades: propiedades };

      expect(await leer()).toMatchObject(esperado);
      const agenda = llamadas(fetchImpl, HOST_AGENDA).length;
      const crm = llamadas(fetchImpl, HOST_CRM).length;
      expect(agenda).toBeGreaterThan(0);
      expect(crm).toBeGreaterThan(0);

      // Las dos herramientas ya responden bien, pero la lectura guardada sigue valiendo.
      delete escenario.crm;
      delete escenario.usuario;
      delete escenario.suscripciones;
      hora = "2027-01-03T11:59:00Z";
      expect(await leer()).toMatchObject(esperado);
      expect(llamadas(fetchImpl, HOST_AGENDA)).toHaveLength(agenda);
      expect(llamadas(fetchImpl, HOST_CRM)).toHaveLength(crm);

      hora = "2027-01-03T12:00:00Z";
      expect(await leer()).toMatchObject({ calendly_webhook: "suscrito", crm_propiedades: "completas" });
      expect(llamadas(fetchImpl, HOST_AGENDA).length).toBeGreaterThan(agenda);
      expect(llamadas(fetchImpl, HOST_CRM).length).toBeGreaterThan(crm);
    }
  });

  it("C14 · sin token dice sin_token aunque haya una lectura guardada", async () => {
    const m = await cargar();
    const fetchImpl = simular();
    const deps = { fetchImpl, cache: m.crearCacheSalud(), ahora: () => new Date("2027-01-02T12:00:00Z") };
    expect(await m.estadoConfiguracion(ENV_SITIO, deps)).toMatchObject({
      calendly_webhook: "suscrito",
      crm_propiedades: "completas",
    });
    const antes = fetchImpl.mock.calls.length;

    const r = await m.estadoConfiguracion({ ...ENV_SITIO, CALENDLY_TOKEN: "", HUBSPOT_TOKEN: "" }, deps);

    expect(r.calendly_webhook).toBe("sin_token");
    expect(r.crm_propiedades).toBe("sin_token");
    expect(fetchImpl.mock.calls).toHaveLength(antes);
  });

  it("C15 · salud conserva su status y su cuerpo y suma configuracion", async () => {
    const casos: Array<{ env: Entorno; escenario: Escenario; status: number }> = [
      { env: ENV_SITIO, escenario: {}, status: 200 },
      { env: ENV_SITIO, escenario: { supabase: 503 }, status: 503 },
      { env: { ...ENV_SITIO, SUPABASE_URL: undefined }, escenario: {}, status: 503 },
    ];
    // Variables que el ambiente de la prueba no debe aportar a la ruta.
    const aisladas = ["CRM_PROVEEDOR", "CRM_ESPEJO_URL", "RAILWAY_PUBLIC_DOMAIN", "RAILWAY_GIT_COMMIT_SHA"];

    for (const { env, escenario, status } of casos) {
      const previo = await estadoSalud(env, simular(escenario));
      const r = await responderSalud(env, simular(escenario));

      expect(r.status).toBe(status);
      expect(r.status).toBe(previo.status);
      expect(r.cuerpo).toStrictEqual({ ...previo.cuerpo, configuracion: expect.any(Object) });
      expect(Object.keys(r.cuerpo).sort()).toEqual([...Object.keys(previo.cuerpo), "configuracion"].sort());

      for (const nombre of aisladas) vi.stubEnv(nombre, undefined);
      for (const [nombre, valor] of Object.entries(env)) vi.stubEnv(nombre, valor);
      vi.stubGlobal("fetch", simular(escenario));

      const res = await GET();
      expect(res.status).toBe(status);
      expect(await res.json()).toStrictEqual(r.cuerpo);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
    }
  });

  it("C17 · la lista de propiedades es la de §2.1.1", async () => {
    const { PROPIEDADES_CRM } = await cargar();

    expect(PROPIEDADES).toHaveLength(28);
    expect(PROPIEDADES_CRM).toEqual(PROPIEDADES);
  });
});

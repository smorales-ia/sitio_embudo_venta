import { describe, expect, it, vi } from "vitest";
import { HUBSPOT_UPSERT_URL } from "@/lib/hubspot";
import { leadSchema, type Lead } from "@/lib/lead";
import { registrarLead } from "@/lib/registroLead";

const supabase = { url: "https://abcdefghijklmnopqrst.supabase.co", key: "sb_secret_x" };
const lead: Lead = { email: "ana@empresa.cl", paso: "contacto", nombre: "Ana", aceptaPrivacidad: true };
const ahora = () => new Date("2026-11-28T20:00:00.000Z");
const sinEspera = vi.fn(async () => {});
const loggerSimulado = () => ({ log: vi.fn(), error: vi.fn() });

/** fetch simulado que responde según el host: Supabase y HubSpot por separado. */
function fetchPorHost(opciones: { supabase?: number[]; hubspot?: number[] }) {
  const sb = [...(opciones.supabase ?? [])];
  const hs = [...(opciones.hubspot ?? [])];
  return vi.fn<typeof fetch>(async (url) => {
    const destino = String(url);
    const lista = destino.startsWith(HUBSPOT_UPSERT_URL) ? hs : sb;
    const status = lista.shift() ?? 500;
    return new Response(null, { status });
  });
}

const destinos = (fetchImpl: ReturnType<typeof fetchPorHost>) =>
  fetchImpl.mock.calls.map(([url]) => (String(url).startsWith(HUBSPOT_UPSERT_URL) ? "hubspot" : "supabase"));

describe("registrarLead", () => {
  it("guarda primero en Supabase, después en HubSpot y marca la sincronización", async () => {
    const fetchImpl = fetchPorHost({ supabase: [201, 201], hubspot: [200] });
    const r = await registrarLead(lead, {
      supabase,
      supabaseOptions: { fetchImpl, sleep: sinEspera },
      hubspot: { token: "pat-123", fetchImpl, sleep: sinEspera },
      logger: loggerSimulado(),
      ahora,
    });

    expect(r).toEqual({ status: 200, guardadoEnSupabase: true, guardadoEnHubSpot: true });
    expect(destinos(fetchImpl)).toEqual(["supabase", "hubspot", "supabase"]);
    const marca = JSON.parse(fetchImpl.mock.calls[2][1]?.body as string);
    expect(marca).toEqual({
      email: "ana@empresa.cl",
      hubspot_sincronizado: true,
      hubspot_intento_en: "2026-11-28T20:00:00.000Z",
    });
  });

  it("si HubSpot falla, el lead queda en Supabase marcado como pendiente y responde 202", async () => {
    const fetchImpl = fetchPorHost({ supabase: [201, 201], hubspot: [400] });
    const logger = loggerSimulado();
    const r = await registrarLead(lead, {
      supabase,
      supabaseOptions: { fetchImpl, sleep: sinEspera },
      hubspot: { token: "pat-123", fetchImpl, sleep: sinEspera },
      logger,
      ahora,
    });

    expect(r).toEqual({ status: 202, guardadoEnSupabase: true, guardadoEnHubSpot: false });
    expect(JSON.parse(fetchImpl.mock.calls[2][1]?.body as string).hubspot_sincronizado).toBe(false);
    expect(logger.error.mock.calls[0][0]).toContain("lead_hubspot_fallido");
  });

  it("si Supabase falla, igual intenta HubSpot y deja la fila completa en los logs", async () => {
    const fetchImpl = fetchPorHost({ supabase: [400], hubspot: [200] });
    const logger = loggerSimulado();
    const r = await registrarLead(lead, {
      supabase,
      supabaseOptions: { fetchImpl, sleep: sinEspera },
      hubspot: { token: "pat-123", fetchImpl, sleep: sinEspera },
      logger,
      ahora,
    });

    expect(r).toEqual({ status: 202, guardadoEnSupabase: false, guardadoEnHubSpot: true });
    expect(destinos(fetchImpl)).toEqual(["supabase", "hubspot"]);
    const log = JSON.parse(logger.error.mock.calls[0][0]);
    expect(log.evento).toBe("lead_supabase_fallido");
    expect(log.fila.email).toBe("ana@empresa.cl");
  });

  it("sin configuración de Supabase, avisa en los logs y sigue con HubSpot", async () => {
    const fetchImpl = fetchPorHost({ hubspot: [200] });
    const logger = loggerSimulado();
    const r = await registrarLead(lead, {
      supabase: null,
      hubspot: { token: "pat-123", fetchImpl, sleep: sinEspera },
      logger,
      ahora,
    });

    expect(r).toEqual({ status: 202, guardadoEnSupabase: false, guardadoEnHubSpot: true });
    expect(destinos(fetchImpl)).toEqual(["hubspot"]);
    expect(JSON.parse(logger.log.mock.calls[0][0]).evento).toBe("lead_sin_supabase");
  });

  it("nunca lanza aunque no haya red", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => {
      throw new Error("sin red");
    });
    const r = await registrarLead(lead, {
      supabase,
      supabaseOptions: { fetchImpl, sleep: sinEspera },
      hubspot: { token: "pat-123", fetchImpl, sleep: sinEspera },
      logger: loggerSimulado(),
      ahora,
    });
    expect(r).toEqual({ status: 202, guardadoEnSupabase: false, guardadoEnHubSpot: false });
  });
  const leadEscritura: Lead = {
    email: "cliente.prueba@estudio-prueba.cl",
    paso: "preguntas",
    oferta: "escritura",
    calificacion: "califica",
    respuestasEscritura: { rol: "titular", operaciones: "6-15", mutuarias: "si", plazo: "este_mes" },
  };

  it("C7 · con oferta escritura las respuestas van a Supabase y no a HubSpot", async () => {
    const fetchImpl = fetchPorHost({ supabase: [201, 201], hubspot: [200] });
    const r = await registrarLead(leadEscritura, {
      supabase,
      supabaseOptions: { fetchImpl, sleep: sinEspera },
      hubspot: { token: "pat-123", fetchImpl, sleep: sinEspera },
      logger: loggerSimulado(),
      ahora,
    });

    expect(r).toEqual({ status: 200, guardadoEnSupabase: true, guardadoEnHubSpot: true });
    expect(destinos(fetchImpl)).toEqual(["supabase", "hubspot", "supabase"]);

    const fila = JSON.parse(fetchImpl.mock.calls[0][1]?.body as string);
    expect(fila).toMatchObject({
      oferta: "escritura",
      rol: "titular",
      operaciones_mes: "6-15",
      mutuarias: "si",
      plazo: "este_mes",
    });

    const crudo = fetchImpl.mock.calls[1][1]?.body as string;
    const propiedades = JSON.parse(crudo).inputs[0].properties as Record<string, string>;
    expect(propiedades.iapro_paso_embudo).toBe("preguntas");
    expect(propiedades.iapro_calificacion).toBe("califica");
    for (const clave of ["iapro_rol", "iapro_plazo", "iapro_tamano_empresa", "iapro_proceso_principal", "iapro_oferta"]) {
      expect(propiedades).not.toHaveProperty(clave);
    }
    for (const valor of ["titular", "6-15", "si"]) {
      expect(Object.values(propiedades)).not.toContain(valor);
    }
  });

  it("C15 · el mismo email con dos ofertas es una fila y la última oferta manda", async () => {
    const fetchImpl = fetchPorHost({ supabase: [201, 201, 201, 201], hubspot: [200, 200] });
    const opciones = {
      supabase,
      supabaseOptions: { fetchImpl, sleep: sinEspera },
      hubspot: { token: "pat-123", fetchImpl, sleep: sinEspera },
      logger: loggerSimulado(),
      ahora,
    };
    await registrarLead(
      { email: "cliente.prueba@estudio-prueba.cl", paso: "agendado", oferta: "diagnostico" },
      opciones,
    );
    await registrarLead(leadEscritura, opciones);

    const url = "https://abcdefghijklmnopqrst.supabase.co/rest/v1/leads?on_conflict=email";
    const primera = fetchImpl.mock.calls[0];
    const segunda = fetchImpl.mock.calls[3];
    for (const [u, init] of [primera, segunda]) {
      expect(String(u)).toBe(url);
      expect((init?.headers as Record<string, string>).Prefer).toBe("resolution=merge-duplicates,return=minimal");
    }
    expect(JSON.parse(primera[1]?.body as string).oferta).toBe("diagnostico");
    const ultima = JSON.parse(segunda[1]?.body as string);
    expect(ultima.email).toBe("cliente.prueba@estudio-prueba.cl");
    expect(ultima.oferta).toBe("escritura");
  });
});

// RN-16 · con la oferta escritura, si un servicio falla la persona sigue y la salida queda pendiente.
describe("registrarLead · RN-16 con oferta escritura", () => {
  const leadOferta: Lead = {
    email: "prueba@estudio.cl",
    paso: "preguntas",
    oferta: "escritura",
    calificacion: "califica",
    respuestasEscritura: { rol: "titular", operaciones: "6-15", mutuarias: "si", plazo: "este_mes" },
  };
  const hechos = { oferta: "escritura", rol: "titular", operaciones_mes: "6-15", mutuarias: "si", plazo: "este_mes" };
  const urlLeads = "/rest/v1/leads?on_conflict=email";

  async function conHubspotCaido() {
    const fetchImpl = fetchPorHost({ supabase: [201, 201], hubspot: [503, 503, 503] });
    const logger = loggerSimulado();
    const r = await registrarLead(leadOferta, {
      supabase,
      supabaseOptions: { fetchImpl, sleep: sinEspera },
      hubspot: { token: "pat-123", fetchImpl, sleep: sinEspera },
      logger,
      ahora,
    });
    return { fetchImpl, logger, r };
  }
  const eventosError = (l: ReturnType<typeof loggerSimulado>) =>
    l.error.mock.calls.map((c) => JSON.parse(String(c[0])) as Record<string, unknown>);

  it("C1 · con oferta escritura y HubSpot caído responde 202 y la salida queda pendiente", async () => {
    const { fetchImpl, r } = await conHubspotCaido();

    expect(r).toEqual({ status: 202, guardadoEnSupabase: true, guardadoEnHubSpot: false });
    expect(destinos(fetchImpl)).toEqual(["supabase", "hubspot", "hubspot", "hubspot", "supabase"]);
    const aSupabase = fetchImpl.mock.calls.filter(([u]) => String(u).includes(urlLeads));
    expect(aSupabase).toHaveLength(2);
    expect(JSON.parse(aSupabase[0][1]?.body as string)).toMatchObject({ email: "prueba@estudio.cl", ...hechos });
    expect(JSON.parse(aSupabase[1][1]?.body as string)).toEqual({
      email: "prueba@estudio.cl",
      hubspot_sincronizado: false,
      hubspot_intento_en: "2026-11-28T20:00:00.000Z",
    });
  });

  it("C2 · con oferta escritura y HubSpot caído no toca salidas ni marca nada como hecha", async () => {
    const { fetchImpl } = await conHubspotCaido();
    expect(fetchImpl.mock.calls.length).toBeGreaterThan(0);
    for (const [url, init] of fetchImpl.mock.calls) {
      expect(String(url)).not.toContain("/rest/v1/salidas");
      expect(String(init?.body ?? "")).not.toContain('"hecha"');
    }
  });

  it("C3 · con oferta escritura y HubSpot caído el lead queda en los logs", async () => {
    const { logger } = await conHubspotCaido();
    const fallo = eventosError(logger).find((e) => e.evento === "lead_hubspot_fallido");
    expect(fallo).toBeDefined();
    expect(JSON.stringify(fallo!.payload)).toContain("prueba@estudio.cl");
  });

  it("C4 · con oferta escritura y Supabase caído o sin configurar la fila con su oferta queda en los logs", async () => {
    const fetchImpl = fetchPorHost({ supabase: [503, 503], hubspot: [200] });
    const logger = loggerSimulado();
    const r = await registrarLead(leadOferta, {
      supabase,
      supabaseOptions: { fetchImpl, sleep: sinEspera },
      hubspot: { token: "pat-123", fetchImpl, sleep: sinEspera },
      logger,
      ahora,
    });
    expect(r).toEqual({ status: 202, guardadoEnSupabase: false, guardadoEnHubSpot: true });
    expect(destinos(fetchImpl)).toEqual(["supabase", "supabase", "hubspot"]);
    const primero = eventosError(logger)[0];
    expect(primero.evento).toBe("lead_supabase_fallido");
    expect(primero.fila).toMatchObject({ email: "prueba@estudio.cl", ...hechos });

    const sinSupabase = fetchPorHost({ hubspot: [200] });
    const logger2 = loggerSimulado();
    const r2 = await registrarLead(leadOferta, {
      supabase: null,
      hubspot: { token: "pat-123", fetchImpl: sinSupabase, sleep: sinEspera },
      logger: logger2,
      ahora,
    });
    expect(r2).toEqual({ status: 202, guardadoEnSupabase: false, guardadoEnHubSpot: true });
    const aviso = JSON.parse(String(logger2.log.mock.calls[0][0]));
    expect(aviso.evento).toBe("lead_sin_supabase");
    expect(aviso.fila).toMatchObject(hechos);
  });

  it("C5 · con oferta escritura y sin red nunca lanza y el lead queda en los logs", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => {
      throw new Error("sin red");
    });
    const logger = loggerSimulado();
    const r = await registrarLead(leadOferta, {
      supabase,
      supabaseOptions: { fetchImpl, sleep: sinEspera },
      hubspot: { token: "pat-123", fetchImpl, sleep: sinEspera },
      logger,
      ahora,
    });
    expect(r).toEqual({ status: 202, guardadoEnSupabase: false, guardadoEnHubSpot: false });
    const eventos = eventosError(logger);
    const supa = eventos.find((e) => e.evento === "lead_supabase_fallido");
    expect(supa?.fila).toMatchObject({ oferta: "escritura", rol: "titular" });
    expect(eventos.some((e) => e.evento === "lead_hubspot_fallido")).toBe(true);
  });
});

describe("RF-66 · el alta del boletín en registrarLead", () => {
  const F = "2027-02-01T12:59:00.000Z";
  const A = "2027-02-01T13:00:00.000Z";
  const U = "00000000-0000-4000-8000-000000000066";
  const EMAIL = "pedro@ejemplo.cl";
  const REST = `${supabase.url}/rest/v1`;
  const ALTA = {
    email: EMAIL,
    paso: "contacto",
    aceptaPrivacidad: true,
    consentimientoMarketing: true,
    fechaConsentimiento: F,
    calificacion: "no_es_para_ti",
    correoSecuencia: "s4",
  };
  const FILA = {
    email: EMAIL,
    paso_embudo: "contacto",
    calificacion: "no_es_para_ti",
    consentimiento_marketing: true,
    fecha_consentimiento: F,
    privacidad_aceptada_en: A,
    correo_secuencia: "s4",
  };
  const SOLO_CONSENTIMIENTO = {
    email: EMAIL,
    iapro_consentimiento_marketing: "true",
    iapro_fecha_consentimiento: F,
  };

  /** Supabase responde `lead_por_email` con `existentes` (o `caido` a todo) y HubSpot 200. */
  function servicios(o: { existentes?: unknown[]; caido?: number } = {}) {
    return vi.fn<typeof fetch>(async (url, init) => {
      const u = String(url);
      if (u.startsWith(HUBSPOT_UPSERT_URL)) return new Response(null, { status: 200 });
      if (o.caido) return new Response("{}", { status: o.caido });
      if (u === `${REST}/rpc/lead_por_email`) return Response.json(o.existentes ?? []);
      return new Response(null, { status: init?.method === "PATCH" ? 204 : 201 });
    });
  }
  const llamadas = (f: ReturnType<typeof servicios>) =>
    f.mock.calls.map(([url, init]) => ({
      url: String(url),
      metodo: init?.method ?? "GET",
      crudo: String(init?.body ?? ""),
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    }));
  const aHubspot = (f: ReturnType<typeof servicios>) =>
    llamadas(f).filter((c) => c.url.startsWith(HUBSPOT_UPSERT_URL));

  async function registrar(f: ReturnType<typeof servicios>, sb: typeof supabase | null = supabase) {
    const logger = loggerSimulado();
    const r = await registrarLead(leadSchema.parse(ALTA), {
      supabase: sb,
      supabaseOptions: { fetchImpl: f, sleep: sinEspera },
      hubspot: { token: "pat-123", fetchImpl: f, sleep: sinEspera },
      logger,
      ahora: () => new Date(A),
    });
    return { r, logger };
  }

  it("RF-66 · C4 · un email nuevo queda en s4 y en HubSpot como lead", async () => {
    const f = servicios({ existentes: [] });
    const { r } = await registrar(f);

    const todas = llamadas(f);
    expect(todas.map((c) => `${c.metodo} ${c.url}`)).toEqual([
      `POST ${REST}/rpc/lead_por_email`,
      `POST ${REST}/leads?on_conflict=email`,
      `POST ${HUBSPOT_UPSERT_URL}`,
      `POST ${REST}/leads?on_conflict=email`,
    ]);
    expect(todas[0].body).toEqual({ p_email: EMAIL });
    expect(todas[1].body).toStrictEqual(FILA);
    expect(todas[2].body.inputs).toHaveLength(1);
    expect(todas[2].body.inputs[0].properties).toStrictEqual({
      email: EMAIL,
      lifecyclestage: "lead",
      iapro_paso_embudo: "contacto",
      iapro_calificacion: "no_es_para_ti",
      iapro_consentimiento_marketing: "true",
      iapro_fecha_consentimiento: F,
    });
    expect(todas[3].body).toEqual({ email: EMAIL, hubspot_sincronizado: true, hubspot_intento_en: A });
    expect(r.status).toBe(200);
    for (const { url } of todas) {
      expect(url).not.toContain("@");
      expect(url).not.toContain("%40");
    }
  });

  it("RF-66 · C5 · un lead que ya existe solo guarda la casilla de marketing", async () => {
    const f = servicios({ existentes: [{ id: U, oferta: "diagnostico", email: EMAIL }] });
    await registrar(f);

    const parches = llamadas(f).filter((c) => c.metodo === "PATCH");
    expect(parches).toHaveLength(1);
    expect(parches[0].url).toBe(`${REST}/leads?id=eq.${U}`);
    expect(parches[0].body).toStrictEqual({ consentimiento_marketing: true, fecha_consentimiento: F });

    expect(aHubspot(f)).toHaveLength(1);
    expect(aHubspot(f)[0].body.inputs[0].properties).toStrictEqual(SOLO_CONSENTIMIENTO);

    const enviado = llamadas(f)
      .map((c) => c.crudo)
      .join("\n");
    for (const prohibido of [
      "no_es_para_ti",
      '"s4"',
      "calificacion",
      "correo_secuencia",
      "paso_embudo",
      "iapro_paso_embudo",
      "lifecyclestage",
    ]) {
      expect(enviado).not.toContain(prohibido);
    }
  });

  it("RF-66 · C6 · Supabase caído: el alta queda en los logs y no pisa nada", async () => {
    for (const [sb, evento] of [
      [supabase, "lead_supabase_fallido"],
      [null, "lead_sin_supabase"],
    ] as const) {
      const f = servicios({ caido: 500 });
      const { r, logger } = await registrar(f, sb);

      expect(r.status, evento).toBe(202);
      expect(r.guardadoEnSupabase, evento).toBe(false);
      const escrituras = llamadas(f).filter(
        (c) => c.metodo === "PATCH" || c.url.startsWith(`${REST}/leads`),
      );
      expect(escrituras, evento).toEqual([]);
      expect(aHubspot(f), evento).toHaveLength(1);
      expect(aHubspot(f)[0].body.inputs[0].properties, evento).toStrictEqual(SOLO_CONSENTIMIENTO);

      const lineas = [...logger.log.mock.calls, ...logger.error.mock.calls].map(
        ([m]) => JSON.parse(String(m)) as Record<string, unknown>,
      );
      const delAlta = lineas.filter((l) => l.evento === evento);
      expect(delAlta, evento).toHaveLength(1);
      expect(delAlta[0].fila, evento).toStrictEqual(FILA);
    }
  });
});

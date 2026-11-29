import { describe, expect, it, vi } from "vitest";
import { HUBSPOT_UPSERT_URL } from "@/lib/hubspot";
import type { Lead } from "@/lib/lead";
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
});

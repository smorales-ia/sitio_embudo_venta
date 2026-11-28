import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { manejarWebhookCalendly } from "@/lib/calendly-webhook";

const SECRETO = "secreto-calendly-prueba";
const TOKEN = "pat-prueba";
const AHORA = new Date("2026-11-30T15:00:05Z");
const URL_UPSERT = "https://api.hubapi.com/crm/v3/objects/contacts/batch/upsert";

function firmar(cuerpo: string, secreto = SECRETO, t = Math.floor(AHORA.getTime() / 1000)) {
  const v1 = createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex");
  return `t=${t},v1=${v1}`;
}

function reserva(inicio = "2026-12-02T12:00:00.000000Z") {
  return JSON.stringify({
    event: "invitee.created",
    payload: {
      email: "ana@empresa-prueba.cl",
      created_at: "2026-11-30T15:00:00.000000Z",
      rescheduled: false,
      reschedule_url: "https://calendly.com/reschedulings/AAAA",
      scheduled_event: {
        start_time: inicio,
        location: { join_url: "https://meet.google.com/aaa-bbbb-ccc" },
      },
    },
  });
}

function cancelacion(rescheduled: boolean) {
  return JSON.stringify({
    event: "invitee.canceled",
    payload: { email: "ana@empresa-prueba.cl", rescheduled },
  });
}

const fetchOk = (status = 200) =>
  vi.fn<typeof fetch>(async () => new Response("{}", { status }));

function entorno(cuerpo: string, extra: Record<string, unknown> = {}) {
  const fetchImpl = (extra.fetchImpl as ReturnType<typeof fetchOk>) ?? fetchOk();
  const logger = { log: vi.fn(), error: vi.fn() };
  const sleep = vi.fn(async () => {});
  return {
    fetchImpl,
    logger,
    sleep,
    args: {
      cuerpo,
      firma: firmar(cuerpo),
      secreto: SECRETO,
      token: TOKEN,
      fetchImpl,
      sleep,
      ahora: AHORA,
      logger,
      ...extra,
    },
  };
}

const lineasLog = (logger: { log: { mock: { calls: unknown[][] } }; error: { mock: { calls: unknown[][] } } }) =>
  [...logger.log.mock.calls, ...logger.error.mock.calls].map((c) => String(c[0]));

const propiedadesUpsert = (fetchImpl: ReturnType<typeof fetchOk>, n = 0) => {
  const [, init] = fetchImpl.mock.calls[n];
  return JSON.parse(init?.body as string).inputs[0].properties;
};

describe("webhook de Calendly", () => {
  it("C1 · reserva", async () => {
    const { args, fetchImpl } = entorno(reserva());
    const r = await manejarWebhookCalendly(args);

    expect(r.status).toBe(200);
    expect(r.body).toEqual({ ok: true });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(URL_UPSERT);
    expect(init?.method).toBe("POST");
    expect((init?.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);
    expect(propiedadesUpsert(fetchImpl)).toEqual({
      email: "ana@empresa-prueba.cl",
      iapro_cita_inicio: "2026-12-02T12:00:00.000Z",
      iapro_cita_estado: "agendada",
      iapro_cita_reservada: "2026-11-30T15:00:00.000Z",
      iapro_cita_enlace: "https://meet.google.com/aaa-bbbb-ccc",
      iapro_cita_reprogramar: "https://calendly.com/reschedulings/AAAA",
      iapro_recordatorio_24h: "",
      iapro_recordatorio_1h: "",
    });
  });

  it("C2 · firma inválida (401)", async () => {
    const cuerpo = reserva();
    const { args, fetchImpl } = entorno(cuerpo, { firma: firmar(cuerpo, "otro-secreto") });
    const r = await manejarWebhookCalendly(args);

    expect(r.status).toBe(401);
    expect(r.body).toEqual({ ok: false });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("C3 · firma ausente, mal formada o vencida", async () => {
    const cuerpo = reserva();
    const t = Math.floor(AHORA.getTime() / 1000);
    const casos = [
      undefined,
      `t=${t}`,
      firmar(cuerpo, SECRETO, t - 181),
    ];
    for (const firma of casos) {
      const { args, fetchImpl } = entorno(cuerpo, { firma });
      const r = await manejarWebhookCalendly(args);
      expect(r.status).toBe(401);
      expect(r.body).toEqual({ ok: false });
      expect(fetchImpl).not.toHaveBeenCalled();
    }
  });

  it("C4 · reprogramación", async () => {
    const nueva = reserva("2026-12-03T14:00:00.000000Z");
    const vieja = cancelacion(true);

    for (const orden of [
      [vieja, nueva],
      [nueva, vieja],
    ]) {
      const fetchImpl = fetchOk();
      const respuestas = [];
      for (const cuerpo of orden) {
        const { args } = entorno(cuerpo, { fetchImpl });
        respuestas.push({ cuerpo, r: await manejarWebhookCalendly(args) });
      }
      for (const { r } of respuestas) expect(r.status).toBe(200);
      expect(fetchImpl).toHaveBeenCalledTimes(1);
      const props = propiedadesUpsert(fetchImpl);
      expect(props.iapro_cita_inicio).toBe("2026-12-03T14:00:00.000Z");
      expect(props.iapro_cita_estado).toBe("agendada");
      expect(props.iapro_recordatorio_24h).toBe("");
      expect(props.iapro_recordatorio_1h).toBe("");
      expect(props.iapro_cita_estado).not.toBe("cancelada");
    }
  });

  it("C5 · cancelación", async () => {
    const { args, fetchImpl } = entorno(cancelacion(false));
    const r = await manejarWebhookCalendly(args);

    expect(r.status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(propiedadesUpsert(fetchImpl)).toEqual({
      email: "ana@empresa-prueba.cl",
      iapro_cita_estado: "cancelada",
    });
  });

  it("C6 · evento ajeno o cuerpo inválido", async () => {
    const ajeno = entorno(JSON.stringify({ event: "routing_form_submission.created", payload: {} }));
    const r1 = await manejarWebhookCalendly(ajeno.args);
    expect(r1.status).toBe(200);
    expect(r1.body).toEqual({ ok: true });
    expect(ajeno.fetchImpl).not.toHaveBeenCalled();

    const noJson = entorno("no es json");
    const r2 = await manejarWebhookCalendly(noJson.args);
    expect(r2.status).toBe(400);
    expect(r2.body).toEqual({ ok: false });
    expect(noJson.fetchImpl).not.toHaveBeenCalled();

    const sinInicio = entorno(
      JSON.stringify({
        event: "invitee.created",
        payload: {
          email: "ana@empresa-prueba.cl",
          created_at: "2026-11-30T15:00:00.000000Z",
          rescheduled: false,
          scheduled_event: {},
        },
      }),
    );
    const r3 = await manejarWebhookCalendly(sinInicio.args);
    expect(r3.status).toBe(400);
    expect(r3.body).toEqual({ ok: false });
    expect(sinInicio.fetchImpl).not.toHaveBeenCalled();
  });

  it("C7 · sin HubSpot el dato queda en los logs", async () => {
    // (a) sin HUBSPOT_TOKEN
    const a = entorno(reserva(), { token: undefined });
    const ra = await manejarWebhookCalendly(a.args);
    expect(ra.status).toBe(202);
    expect(ra.body).toEqual({ ok: true });
    expect(a.fetchImpl).not.toHaveBeenCalled();
    const lineaA = lineasLog(a.logger).find((l) => l.includes('"evento":"cita_sin_hubspot"'));
    expect(lineaA).toBeDefined();
    expect(lineaA).toContain("ana@empresa-prueba.cl");
    expect(lineaA).toContain("2026-12-02T12:00:00.000Z");

    // (b) HubSpot responde 500 en los 3 intentos
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response("{}", { status: 500 }));
    const b = entorno(reserva(), { fetchImpl });
    const rb = await manejarWebhookCalendly(b.args);
    expect(rb.status).toBe(202);
    expect(rb.body).toEqual({ ok: true });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    const lineaB = lineasLog(b.logger).find((l) => l.includes('"evento":"cita_hubspot_fallida"'));
    expect(lineaB).toBeDefined();
    const datos = JSON.parse(lineaB as string);
    expect(datos.status).toBe(500);
    expect(datos.intentos).toBe(3);
    expect(lineaB).toContain("ana@empresa-prueba.cl");
    expect(lineaB).toContain("2026-12-02T12:00:00.000Z");
  });

  it("C8 · sin secreto responde 503", async () => {
    const { args, fetchImpl, logger } = entorno(reserva(), { secreto: undefined });
    const r = await manejarWebhookCalendly(args);

    expect(r.status).toBe(503);
    expect(r.body).toEqual({ ok: false });
    expect(JSON.stringify(r.body)).not.toMatch(/CALENDLY|SECRET|secreto/i);
    expect(fetchImpl).not.toHaveBeenCalled();
    const linea = lineasLog(logger).find((l) => l.includes('"evento":"recordatorios_sin_config"'));
    expect(linea).toBeDefined();
    expect(JSON.parse(linea as string).ruta).toBe("/api/calendly");
  });
});

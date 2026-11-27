import { describe, expect, it, vi } from "vitest";
import { HUBSPOT_UPSERT_URL, buildUpsertBody, processLead, toHubSpotProperties, upsertContact } from "@/lib/hubspot";
import { leadSchema, type Lead } from "@/lib/lead";

const props = { email: "ana@empresa.cl", firstname: "Ana", iapro_paso_embudo: "contacto" };
const lead: Lead = { email: "ana@empresa.cl", paso: "contacto", nombre: "Ana", aceptaPrivacidad: true };

const respuesta = (status: number, body = "{}", headers: Record<string, string> = {}) =>
  new Response(body, { status, headers });

function fetchSimulado(...respuestas: Array<Response | Error>) {
  const fn = vi.fn<typeof fetch>();
  for (const r of respuestas) {
    if (r instanceof Error) fn.mockRejectedValueOnce(r);
    else fn.mockResolvedValueOnce(r);
  }
  return fn;
}

const sinEspera = vi.fn(async () => {});
const loggerSimulado = () => ({ log: vi.fn(), error: vi.fn() });

describe("buildUpsertBody", () => {
  it("usa el email como llave del upsert", () => {
    expect(buildUpsertBody(props)).toEqual({
      inputs: [{ idProperty: "email", id: "ana@empresa.cl", properties: props }],
    });
  });
});

describe("upsertContact", () => {
  it("envía el upsert con Bearer token y responde ok", async () => {
    const fetchImpl = fetchSimulado(respuesta(200));
    const r = await upsertContact(props, { token: "pat-123", fetchImpl, sleep: sinEspera });

    expect(r).toEqual({ ok: true, status: 200, attempts: 1 });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(HUBSPOT_UPSERT_URL);
    expect(init?.method).toBe("POST");
    expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer pat-123");
    expect(JSON.parse(init?.body as string)).toEqual(buildUpsertBody(props));
  });

  it("reintenta en 429 y 5xx con backoff y luego tiene éxito", async () => {
    const sleep = vi.fn(async () => {});
    const fetchImpl = fetchSimulado(respuesta(429), respuesta(503), respuesta(200));
    const r = await upsertContact(props, { token: "t", fetchImpl, sleep });

    expect(r).toMatchObject({ ok: true, attempts: 3 });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(sleep.mock.calls).toEqual([[500], [1000]]);
  });

  it("respeta Retry-After en 429", async () => {
    const sleep = vi.fn(async () => {});
    const fetchImpl = fetchSimulado(respuesta(429, "", { "Retry-After": "2" }), respuesta(200));
    await upsertContact(props, { token: "t", fetchImpl, sleep });
    expect(sleep).toHaveBeenCalledWith(2000);
  });

  it("reintenta en errores de red", async () => {
    const fetchImpl = fetchSimulado(new TypeError("fetch failed"), respuesta(201));
    const r = await upsertContact(props, { token: "t", fetchImpl, sleep: sinEspera });
    expect(r).toMatchObject({ ok: true, status: 201, attempts: 2 });
  });

  it("no reintenta en 400 y devuelve el error", async () => {
    const fetchImpl = fetchSimulado(respuesta(400, '{"message":"Property values were not valid"}'));
    const r = await upsertContact(props, { token: "t", fetchImpl, sleep: sinEspera });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(r).toMatchObject({ ok: false, status: 400, attempts: 1 });
    expect(!r.ok && r.error).toMatch(/Property values were not valid/);
  });

  it("trata el 207 multiestado como fallo", async () => {
    const fetchImpl = fetchSimulado(respuesta(207, '{"status":"COMPLETE","numErrors":1}'));
    const r = await upsertContact(props, { token: "t", fetchImpl, sleep: sinEspera });
    expect(r.ok).toBe(false);
  });

  it("se rinde tras 2 reintentos (3 intentos en total)", async () => {
    const fetchImpl = fetchSimulado(respuesta(500), respuesta(502), respuesta(500));
    const r = await upsertContact(props, { token: "t", fetchImpl, sleep: sinEspera });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(r).toMatchObject({ ok: false, status: 500, attempts: 3 });
  });
});

describe("llamada del celular (paso agenda)", () => {
  const leadCelular = () =>
    leadSchema.parse({ email: "ana@empresa.cl", paso: "agenda", telefono: "+56 9 1234 5678" });
  const propsCelular = { email: "ana@empresa.cl", phone: "+56912345678", iapro_paso_embudo: "agenda" };

  it("C9 · envía phone con paso agenda", () => {
    const props = toHubSpotProperties(leadCelular());
    expect(props).toEqual(propsCelular);
    expect("lifecyclestage" in props).toBe(false);
    expect("iapro_calificacion" in props).toBe(false);
  });

  it("C10 · la llamada del celular hace upsert con phone", async () => {
    const fetchImpl = fetchSimulado(respuesta(200));
    const r = await processLead(leadCelular(), { token: "t", fetchImpl, sleep: sinEspera, logger: loggerSimulado() });
    expect(r).toEqual({ status: 200, guardadoEnHubSpot: true });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(HUBSPOT_UPSERT_URL);
    expect(init?.method).toBe("POST");
    expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer t");
    expect(JSON.parse(init?.body as string)).toEqual(buildUpsertBody(propsCelular));
  });

  it("C11 · sin token, el celular queda en los logs con 202", async () => {
    const logger = loggerSimulado();
    const fetchImpl = fetchSimulado();
    const r = await processLead(leadCelular(), { token: undefined, fetchImpl, logger });
    expect(r).toEqual({ status: 202, guardadoEnHubSpot: false });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(logger.log).toHaveBeenCalledTimes(1);
    const log = JSON.parse(logger.log.mock.calls[0][0] as string);
    expect(log.evento).toBe("lead_sin_hubspot");
    expect(log.payload.inputs[0].properties.phone).toBe("+56912345678");
  });
});

describe("processLead", () => {
  it("responde 200 cuando HubSpot guarda el contacto", async () => {
    const logger = loggerSimulado();
    const r = await processLead(lead, {
      token: "t",
      fetchImpl: fetchSimulado(respuesta(200)),
      sleep: sinEspera,
      logger,
    });
    expect(r).toEqual({ status: 200, guardadoEnHubSpot: true });
    expect(logger.error).not.toHaveBeenCalled();
  });

  it("sin HUBSPOT_TOKEN deja el payload completo en los logs y responde 202", async () => {
    const logger = loggerSimulado();
    const fetchImpl = fetchSimulado();
    const r = await processLead(lead, { token: undefined, fetchImpl, logger });

    expect(r).toEqual({ status: 202, guardadoEnHubSpot: false });
    expect(fetchImpl).not.toHaveBeenCalled();
    const log = JSON.parse(logger.log.mock.calls[0][0] as string);
    expect(log.evento).toBe("lead_sin_hubspot");
    expect(log.payload.inputs[0].properties).toMatchObject({
      email: "ana@empresa.cl",
      firstname: "Ana",
      lifecyclestage: "lead",
    });
  });

  it("si HubSpot falla definitivamente, registra el payload con console.error y responde 202", async () => {
    const logger = loggerSimulado();
    const r = await processLead(lead, {
      token: "t",
      fetchImpl: fetchSimulado(respuesta(500), respuesta(500), respuesta(500)),
      sleep: sinEspera,
      logger,
    });

    expect(r).toEqual({ status: 202, guardadoEnHubSpot: false });
    const log = JSON.parse(logger.error.mock.calls[0][0] as string);
    expect(log).toMatchObject({ evento: "lead_hubspot_fallido", status: 500, intentos: 3 });
    expect(log.payload.inputs[0].id).toBe("ana@empresa.cl");
  });
});

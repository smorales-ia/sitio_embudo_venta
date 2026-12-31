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

// ---------------------------------------------------------------------------------------------
// RF-47 · la cita también se guarda en Supabase (con `fetch` simulado por URL; nunca red real)
// ---------------------------------------------------------------------------------------------
const EMAIL = "ana@empresa-prueba.cl";
const SUPA = { url: "https://abcdefghijklmnopqrst.supabase.co", key: "sb_secret_x" };
const BASE_SUPA = "https://abcdefghijklmnopqrst.supabase.co/rest/v1/";
const L1 = "00000000-0000-4000-8000-000000000001";
const INV1 = "https://api.calendly.com/scheduled_events/EV1/invitees/INV1";
const EVENTO_ESCRITURA = "Demo Escritura en un clic";

function reservaConUri(nombre?: string, uri: string | null = INV1) {
  const base = JSON.parse(reserva());
  if (uri) base.payload.uri = uri;
  if (nombre !== undefined) base.payload.scheduled_event.name = nombre;
  return JSON.stringify(base);
}

function cancelacionConUri(rescheduled: boolean, uri = INV1) {
  return JSON.stringify({
    event: "invitee.canceled",
    payload: { email: EMAIL, uri, rescheduled },
  });
}

interface RespuestaSim {
  status: number;
  body?: unknown;
}
interface OpcionesSim {
  rpc?: RespuestaSim;
  citasPost?: RespuestaSim;
  citasPatch?: RespuestaSim;
  hubspot?: RespuestaSim;
  /** `GET` a `leads` (la etapa actual al cancelar); por defecto, `demo_agendada`. */
  leadGet?: RespuestaSim;
  /** Respuesta de cada `POST` a `salidas` según su cuerpo. */
  salidas?: (fila: Record<string, unknown>) => RespuestaSim;
}

const respuesta = (r: RespuestaSim) =>
  new Response(r.status === 204 ? null : JSON.stringify(r.body ?? {}), { status: r.status });

function leadRpc(oferta: string, etapa: string | null): RespuestaSim {
  return { status: 200, body: [{ id: L1, oferta, etapa_venta: etapa }] };
}

function fetchSupabase(op: OpcionesSim = {}) {
  return vi.fn<typeof fetch>(async (url, init) => {
    const u = String(url);
    const metodo = init?.method ?? "GET";
    if (u.includes("/rest/v1/rpc/lead_por_email")) return respuesta(op.rpc ?? { status: 200, body: [] });
    if (u.includes("/rest/v1/citas")) {
      return metodo === "PATCH"
        ? respuesta(op.citasPatch ?? { status: 200, body: [] })
        : respuesta(op.citasPost ?? { status: 201 });
    }
    if (u.includes("/rest/v1/leads")) {
      return metodo === "GET"
        ? respuesta(op.leadGet ?? { status: 200, body: [{ etapa_venta: "demo_agendada" }] })
        : respuesta({ status: 204 });
    }
    if (u.includes("/rest/v1/salidas")) {
      const fila = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return respuesta(op.salidas?.(fila) ?? { status: 201 });
    }
    return respuesta(op.hubspot ?? { status: 200 });
  });
}

interface Llamada {
  url: string;
  metodo: string;
  headers: Record<string, string>;
  body: Record<string, unknown> | undefined;
}
function llamadas(fetchImpl: ReturnType<typeof fetchOk>): Llamada[] {
  return fetchImpl.mock.calls.map(([url, init]) => ({
    url: String(url),
    metodo: init?.method ?? "GET",
    headers: (init?.headers ?? {}) as Record<string, string>,
    body: typeof init?.body === "string" ? (JSON.parse(init.body) as Record<string, unknown>) : undefined,
  }));
}
const aSupabase = (ls: Llamada[]) => ls.filter((l) => l.url.startsWith(BASE_SUPA));
const aHubspot = (ls: Llamada[]) => ls.filter((l) => l.url === URL_UPSERT);
const esRpc = (l: Llamada) => l.url === `${BASE_SUPA}rpc/lead_por_email`;
const esCitaPost = (l: Llamada) => l.metodo === "POST" && l.url.startsWith(`${BASE_SUPA}citas`);
const esCitaPatch = (l: Llamada) => l.metodo === "PATCH" && l.url.startsWith(`${BASE_SUPA}citas?`);
const esLeadPatch = (l: Llamada) => l.metodo === "PATCH" && l.url.startsWith(`${BASE_SUPA}leads?`);
const esSalidaPost = (l: Llamada) => l.metodo === "POST" && l.url.startsWith(`${BASE_SUPA}salidas`);

const PROPS_RESERVA = {
  email: EMAIL,
  iapro_cita_inicio: "2026-12-02T12:00:00.000Z",
  iapro_cita_estado: "agendada",
  iapro_cita_reservada: "2026-11-30T15:00:00.000Z",
  iapro_cita_enlace: "https://meet.google.com/aaa-bbbb-ccc",
  iapro_cita_reprogramar: "https://calendly.com/reschedulings/AAAA",
  iapro_recordatorio_24h: "",
  iapro_recordatorio_1h: "",
};
const propsHubspot = (l: Llamada) =>
  (l.body as { inputs: { properties: unknown }[] }).inputs[0].properties;

const CITA_ESPERADA = {
  lead_id: L1,
  oferta: "escritura",
  proveedor: "calendly",
  id_externo: INV1,
  inicio: "2026-12-02T12:00:00.000Z",
  estado: "agendada",
  enlace: "https://meet.google.com/aaa-bbbb-ccc",
  reprogramar: "https://calendly.com/reschedulings/AAAA",
  reservada_en: "2026-11-30T15:00:00.000Z",
};

describe("RF-47 · cita en Supabase", () => {
  it("RF-47 · C5 · guarda la cita en Supabase con oferta escritura y encola el negocio", async () => {
    const fetchImpl = fetchSupabase({ rpc: leadRpc("escritura", "calificado") });
    const { args } = entorno(reservaConUri(EVENTO_ESCRITURA), { fetchImpl, supabase: SUPA });
    const r = await manejarWebhookCalendly(args);

    expect(r.status).toBe(200);
    expect(r.body).toEqual({ ok: true });
    const ls = llamadas(fetchImpl);
    const supa = aSupabase(ls);
    expect(supa).toHaveLength(5);

    expect(esRpc(supa[0])).toBe(true);
    expect(supa[0].metodo).toBe("POST");
    expect(supa[0].body).toEqual({ p_email: EMAIL });

    expect(esCitaPost(supa[1])).toBe(true);
    expect(supa[1].url.startsWith(`${BASE_SUPA}citas?on_conflict=id_externo`)).toBe(true);
    expect(supa[1].headers.Prefer).toContain("resolution=merge-duplicates");
    expect(supa[1].body).toEqual(CITA_ESPERADA);

    expect(esLeadPatch(supa[2])).toBe(true);
    expect(supa[2].url).toContain(`id=eq.${L1}`);
    expect(supa[2].body).toEqual({ etapa_venta: "demo_agendada" });

    expect(esSalidaPost(supa[3])).toBe(true);
    expect(supa[3].url.startsWith(`${BASE_SUPA}salidas?on_conflict=clave`)).toBe(true);
    expect(supa[3].body).toEqual({
      destino: "crm",
      tipo: "negocio",
      clave: `negocio:${L1}`,
      lead_id: L1,
      carga: { etapa: "demo_agendada" },
    });

    expect(esSalidaPost(supa[4])).toBe(true);
    expect(supa[4].body).toEqual({
      destino: "crm",
      tipo: "mover_negocio",
      clave: `mover_negocio:${L1}:demo_agendada:${INV1}`,
      lead_id: L1,
      carga: { etapa: "demo_agendada" },
    });

    for (const l of supa) expect(l.headers.apikey).toBe("sb_secret_x");

    const hub = aHubspot(ls);
    expect(hub).toHaveLength(1);
    expect(propsHubspot(hub[0])).toEqual(PROPS_RESERVA);
    expect(ls.indexOf(hub[0])).toBeGreaterThan(ls.indexOf(supa[4]));
  });

  it("RF-47 · C6 · el email nunca va en una URL de Supabase ni en esos logs", async () => {
    const escenarios: { cuerpo: string; op: OpcionesSim }[] = [
      { cuerpo: reservaConUri(EVENTO_ESCRITURA), op: { rpc: leadRpc("escritura", "calificado") } },
      {
        cuerpo: cancelacionConUri(false),
        op: { citasPatch: { status: 200, body: [{ lead_id: L1, oferta: "escritura" }] } },
      },
      { cuerpo: reservaConUri(EVENTO_ESCRITURA), op: { rpc: { status: 200, body: [] } } },
      { cuerpo: reservaConUri(EVENTO_ESCRITURA), op: { rpc: { status: 503 } } },
    ];
    let urls = 0;
    for (const { cuerpo, op } of escenarios) {
      const fetchImpl = fetchSupabase(op);
      const { args, logger } = entorno(cuerpo, { fetchImpl, supabase: SUPA });
      await manejarWebhookCalendly(args);
      for (const l of llamadas(fetchImpl)) {
        if (!l.url.startsWith(BASE_SUPA)) continue;
        urls++;
        expect(l.url).not.toContain(EMAIL);
        expect(l.url).not.toContain("ana%40empresa-prueba.cl");
      }
      for (const linea of lineasLog(logger)) {
        if (/"evento":"(cita_sin_lead|cita_supabase_fallida|cita_sin_supabase)"/.test(linea)) {
          expect(linea).not.toContain(EMAIL);
        }
      }
    }
    expect(urls).toBeGreaterThanOrEqual(4);

    const sinSupa = entorno(reservaConUri(EVENTO_ESCRITURA), { fetchImpl: fetchSupabase() });
    await manejarWebhookCalendly(sinSupa.args);
    const lineaSin = lineasLog(sinSupa.logger).find((l) => l.includes('"evento":"cita_sin_supabase"'));
    expect(lineaSin).toBeDefined();
    expect(lineaSin).not.toContain(EMAIL);
  });

  it("RF-47 · C7 · una reserva del Diagnóstico solo guarda la cita", async () => {
    for (const nombre of ["Diagnóstico Gratuito iapro", undefined]) {
      const fetchImpl = fetchSupabase({ rpc: leadRpc("diagnostico", null) });
      const { args } = entorno(reservaConUri(nombre), { fetchImpl, supabase: SUPA });
      const r = await manejarWebhookCalendly(args);
      expect(r.status).toBe(200);
      const ls = llamadas(fetchImpl);
      const citas = ls.filter(esCitaPost);
      expect(citas).toHaveLength(1);
      expect(citas[0].body).toEqual({ ...CITA_ESPERADA, oferta: "diagnostico" });
      expect(ls.filter(esLeadPatch)).toHaveLength(0);
      expect(ls.filter(esSalidaPost)).toHaveLength(0);
      expect(propsHubspot(aHubspot(ls)[0])).toEqual(PROPS_RESERVA);
    }

    const fetchImpl = fetchSupabase({ rpc: leadRpc("escritura", "calificado") });
    const { args } = entorno(reservaConUri(`  ${EVENTO_ESCRITURA}  `), { fetchImpl, supabase: SUPA });
    await manejarWebhookCalendly(args);
    const citas = llamadas(fetchImpl).filter(esCitaPost);
    expect(citas).toHaveLength(1);
    expect(citas[0].body?.oferta).toBe("escritura");
  });

  it("RF-47 · C8 · la etapa solo avanza hasta demo agendada", async () => {
    for (const etapa of ["demo_hecha", "prueba", "cliente", "perdido"]) {
      const fetchImpl = fetchSupabase({ rpc: leadRpc("escritura", etapa) });
      const { args } = entorno(reservaConUri(EVENTO_ESCRITURA), { fetchImpl, supabase: SUPA });
      await manejarWebhookCalendly(args);
      const ls = llamadas(fetchImpl);
      expect(ls.filter(esCitaPost)).toHaveLength(1);
      expect(ls.filter(esLeadPatch)).toHaveLength(0);
      expect(ls.filter(esSalidaPost)).toHaveLength(0);
    }

    const agendada = fetchSupabase({ rpc: leadRpc("escritura", "demo_agendada") });
    await manejarWebhookCalendly(
      entorno(reservaConUri(EVENTO_ESCRITURA), { fetchImpl: agendada, supabase: SUPA }).args,
    );
    const lsA = llamadas(agendada);
    expect(lsA.filter(esCitaPost)).toHaveLength(1);
    expect(lsA.filter(esLeadPatch)).toHaveLength(0);
    const salidasA = lsA.filter(esSalidaPost);
    expect(salidasA.map((s) => s.body?.clave)).toEqual([
      `negocio:${L1}`,
      `mover_negocio:${L1}:demo_agendada:${INV1}`,
    ]);

    for (const etapa of [null, "lead"]) {
      const fetchImpl = fetchSupabase({ rpc: leadRpc("escritura", etapa) });
      await manejarWebhookCalendly(
        entorno(reservaConUri(EVENTO_ESCRITURA), { fetchImpl, supabase: SUPA }).args,
      );
      const ls = llamadas(fetchImpl);
      const parches = ls.filter(esLeadPatch);
      expect(parches).toHaveLength(1);
      expect(parches[0].body).toEqual({ etapa_venta: "demo_agendada" });
      expect(ls.filter(esSalidaPost)).toHaveLength(2);
    }
  });

  it("RF-47 · C9 · el mismo aviso dos veces no duplica la cita ni el negocio", async () => {
    const fetchImpl = fetchSupabase({ rpc: leadRpc("escritura", "calificado") });
    const cuerpo = reservaConUri(EVENTO_ESCRITURA);
    const r1 = await manejarWebhookCalendly(entorno(cuerpo, { fetchImpl, supabase: SUPA }).args);
    const r2 = await manejarWebhookCalendly(entorno(cuerpo, { fetchImpl, supabase: SUPA }).args);
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    const ls = llamadas(fetchImpl);
    const citas = ls.filter(esCitaPost);
    const salidas = ls.filter(esSalidaPost);
    expect(citas).toHaveLength(2);
    expect(salidas).toHaveLength(4);
    for (const c of citas) {
      expect(c.url).toContain("on_conflict=id_externo");
      expect(c.body?.id_externo).toBe(INV1);
    }
    const claves = [`negocio:${L1}`, `mover_negocio:${L1}:demo_agendada:${INV1}`];
    expect(salidas.map((s) => s.body?.clave)).toEqual([...claves, ...claves]);
  });

  it("RF-47 · C10 · la cancelación vuelve a calificado", async () => {
    const fetchImpl = fetchSupabase({
      citasPatch: { status: 200, body: [{ lead_id: L1, oferta: "escritura" }] },
    });
    const { args } = entorno(cancelacionConUri(false), { fetchImpl, supabase: SUPA });
    const r = await manejarWebhookCalendly(args);
    expect(r.status).toBe(200);

    const ls = llamadas(fetchImpl);
    const supa = aSupabase(ls);
    expect(supa).toHaveLength(4);
    expect(esCitaPatch(supa[0])).toBe(true);
    expect(supa[0].url).toContain(`id_externo=eq.${encodeURIComponent(INV1)}`);
    expect(supa[0].headers.Prefer).toContain("return=representation");
    expect(supa[0].body).toEqual({ estado: "cancelada" });

    expect(esLeadPatch(supa[3])).toBe(true);
    expect(supa[3].url).toContain(`id=eq.${L1}`);
    expect(supa[3].url).toContain("etapa_venta=eq.demo_agendada");
    expect(supa[3].body).toEqual({ etapa_venta: "calificado" });

    const salidas = ls.filter(esSalidaPost);
    expect(salidas).toHaveLength(1);
    expect(salidas[0].body?.clave).toBe(`mover_negocio:${L1}:lead:${INV1}`);
    const hub = aHubspot(ls);
    expect(hub).toHaveLength(1);
    expect(propsHubspot(hub[0])).toEqual({ email: EMAIL, iapro_cita_estado: "cancelada" });
  });

  it("RF-47 · C11 · cancelar una cita del Diagnóstico o desconocida no toca la etapa", async () => {
    const casos: unknown[] = [[{ lead_id: L1, oferta: "diagnostico" }], []];
    for (const cuerpoPatch of casos) {
      const fetchImpl = fetchSupabase({ citasPatch: { status: 200, body: cuerpoPatch } });
      const { args } = entorno(cancelacionConUri(false), { fetchImpl, supabase: SUPA });
      const r = await manejarWebhookCalendly(args);
      expect(r.status).toBe(200);
      const ls = llamadas(fetchImpl);
      const patches = ls.filter(esCitaPatch);
      expect(patches).toHaveLength(1);
      expect(patches[0].url).toContain(`id_externo=eq.${encodeURIComponent(INV1)}`);
      expect(patches[0].body).toEqual({ estado: "cancelada" });
      expect(ls.filter(esLeadPatch)).toHaveLength(0);
      expect(propsHubspot(aHubspot(ls)[0])).toEqual({ email: EMAIL, iapro_cita_estado: "cancelada" });
    }
  });

  it("RF-47 · C12 · la reprogramación cancela solo la cita vieja", async () => {
    const fetchImpl = fetchSupabase({
      citasPatch: { status: 200, body: [{ lead_id: L1, oferta: "escritura" }] },
    });
    const { args } = entorno(cancelacionConUri(true), { fetchImpl, supabase: SUPA });
    const r = await manejarWebhookCalendly(args);
    expect(r.status).toBe(200);
    const ls = llamadas(fetchImpl);
    const patches = ls.filter(esCitaPatch);
    expect(patches).toHaveLength(1);
    expect(patches[0].url).toContain(`id_externo=eq.${encodeURIComponent(INV1)}`);
    expect(patches[0].body).toEqual({ estado: "cancelada" });
    expect(ls.filter(esLeadPatch)).toHaveLength(0);
    expect(aHubspot(ls)).toHaveLength(0);
  });

  it("RF-47 · C13 · sin lead en Supabase no se crea nada", async () => {
    const fetchImpl = fetchSupabase({ rpc: { status: 200, body: [] } });
    const { args, logger } = entorno(reservaConUri(EVENTO_ESCRITURA), { fetchImpl, supabase: SUPA });
    const r = await manejarWebhookCalendly(args);
    expect(r.status).toBe(200);
    const ls = llamadas(fetchImpl);
    expect(ls.filter(esRpc)).toHaveLength(1);
    expect(ls.filter(esCitaPost)).toHaveLength(0);
    expect(ls.filter(esLeadPatch)).toHaveLength(0);
    expect(ls.filter(esSalidaPost)).toHaveLength(0);
    expect(ls.filter((l) => l.metodo === "POST" && l.url.startsWith(`${BASE_SUPA}leads`))).toHaveLength(0);
    expect(lineasLog(logger).some((l) => l.includes('"evento":"cita_sin_lead"'))).toBe(true);
    expect(propsHubspot(aHubspot(ls)[0])).toEqual(PROPS_RESERVA);
  });

  it("RF-47 · C14 · si Supabase falla HubSpot igual se intenta", async () => {
    const a = fetchSupabase({ rpc: { status: 503 } });
    const ea = entorno(reservaConUri(EVENTO_ESCRITURA), { fetchImpl: a, supabase: SUPA });
    const ra = await manejarWebhookCalendly(ea.args);
    expect(ra.status).toBe(202);
    expect(ra.body).toEqual({ ok: true });
    const lsA = llamadas(a);
    expect(lsA.filter(esRpc)).toHaveLength(2);
    expect(aSupabase(lsA)).toHaveLength(2);
    expect(aHubspot(lsA)).toHaveLength(1);
    const lineaA = lineasLog(ea.logger).find((l) => l.includes('"evento":"cita_supabase_fallida"'));
    expect(lineaA).toBeDefined();
    expect(lineaA).toContain('"status":503');

    const b = fetchSupabase({ rpc: leadRpc("escritura", "calificado"), citasPost: { status: 500 } });
    const eb = entorno(reservaConUri(EVENTO_ESCRITURA), { fetchImpl: b, supabase: SUPA });
    const rb = await manejarWebhookCalendly(eb.args);
    expect(rb.status).toBe(202);
    expect(rb.body).toEqual({ ok: true });
    const lsB = llamadas(b);
    expect(lsB.filter(esCitaPost)).toHaveLength(2);
    expect(lsB.filter(esLeadPatch)).toHaveLength(0);
    expect(lsB.filter(esSalidaPost)).toHaveLength(0);
    expect(aHubspot(lsB)).toHaveLength(1);
    const lineaB = lineasLog(eb.logger).find((l) => l.includes('"evento":"cita_supabase_fallida"'));
    expect(lineaB).toBeDefined();
    expect(lineaB).toContain('"status":500');
  });

  it("RF-47 · C15 · sin Supabase el webhook es el de hoy", async () => {
    for (const extra of [{}, { supabase: null }]) {
      const fetchImpl = fetchSupabase();
      const { args, logger } = entorno(reservaConUri(EVENTO_ESCRITURA), { fetchImpl, ...extra });
      const r = await manejarWebhookCalendly(args);
      expect(r.status).toBe(200);
      const ls = llamadas(fetchImpl);
      expect(aSupabase(ls)).toHaveLength(0);
      expect(aHubspot(ls)).toHaveLength(1);
      expect(propsHubspot(aHubspot(ls)[0])).toEqual(PROPS_RESERVA);
      expect(lineasLog(logger).some((l) => l.includes('"evento":"cita_sin_supabase"'))).toBe(true);
    }
  });

  it("RF-47 · C16 · sin firma válida no se toca Supabase", async () => {
    const cuerpo = reservaConUri(EVENTO_ESCRITURA);
    const casos = [
      { extra: { firma: firmar(cuerpo, "otro-secreto") }, cuerpo, status: 401 },
      { extra: { secreto: undefined }, cuerpo, status: 503 },
      { extra: {}, cuerpo: "no es json", status: 400 },
    ];
    for (const c of casos) {
      const fetchImpl = fetchSupabase({ rpc: leadRpc("escritura", "calificado") });
      const { args } = entorno(c.cuerpo, { fetchImpl, supabase: SUPA, ...c.extra });
      const r = await manejarWebhookCalendly(args);
      expect(r.status).toBe(c.status);
      expect(aSupabase(llamadas(fetchImpl))).toHaveLength(0);
    }
  });

  it("RF-47 · C17 · una reserva sin id no se guarda a medias", async () => {
    const fetchImpl = fetchSupabase({ rpc: leadRpc("escritura", "calificado") });
    const { args, logger } = entorno(reservaConUri(EVENTO_ESCRITURA, null), { fetchImpl, supabase: SUPA });
    const r = await manejarWebhookCalendly(args);
    expect(r.status).toBe(202);
    const ls = llamadas(fetchImpl);
    expect(aSupabase(ls)).toHaveLength(0);
    expect(lineasLog(logger).some((l) => l.includes('"evento":"cita_supabase_fallida"'))).toBe(true);
    expect(aHubspot(ls)).toHaveLength(1);
    expect(propsHubspot(aHubspot(ls)[0])).toEqual(PROPS_RESERVA);
  });
});

// ---------------------------------------------------------------------------------------------
// RF-48 · avisos de la demo por la cola de salida (Supabase y HubSpot simulados por URL; nunca red real)
// ---------------------------------------------------------------------------------------------
const EMAIL_L = "cliente.prueba@ejemplo.cl";
const DUENO = "dueno@ejemplo.cl";
const URL_HS_LECTURA = `https://api.hubapi.com/crm/v3/objects/contacts/${encodeURIComponent(EMAIL_L)}?idProperty=email&properties=hs_object_id`;
const CRM_URL = "https://app.hubspot.com/contacts/52065410/record/0-1/123";

const LEAD_L = {
  id: L1,
  email: EMAIL_L,
  nombre: "Cliente Prueba",
  empresa: "Estudio Prueba",
  telefono: "+56911111111",
  rol: "titular",
  operaciones_mes: "6-15",
  mutuarias: "si",
  plazo: "este_mes",
  utm_source: "ig",
  utm_content: "e01",
  consentimiento_marketing: false,
};

function cuerpoReservaL(nombre?: string) {
  const base = JSON.parse(reservaConUri(nombre));
  base.payload.email = EMAIL_L;
  return JSON.stringify(base);
}

function cuerpoCancelacionL(rescheduled: boolean) {
  return JSON.stringify({
    event: "invitee.canceled",
    payload: { email: EMAIL_L, uri: INV1, rescheduled },
  });
}

/** Supabase con el lead completo (por la función o por un GET a `leads`) y HubSpot con su `hs_object_id`. */
function fetchAvisos(op: { salidas?: number; oferta?: string; hubspotLectura?: RespuestaSim } = {}) {
  return vi.fn<typeof fetch>(async (url, init) => {
    const u = String(url);
    const metodo = init?.method ?? "GET";
    if (u.includes("/rest/v1/rpc/lead_por_email")) {
      return respuesta({ status: 200, body: [{ ...LEAD_L, oferta: op.oferta ?? "escritura", etapa_venta: "calificado" }] });
    }
    if (u.includes("/rest/v1/citas")) {
      return metodo === "PATCH"
        ? respuesta({
            status: 200,
            body: [{ lead_id: L1, oferta: op.oferta ?? "escritura", id_externo: INV1, inicio: "2026-12-02T12:00:00.000Z" }],
          })
        : respuesta({ status: 201 });
    }
    if (u.includes("/rest/v1/leads")) {
      return metodo === "GET"
        ? respuesta({ status: 200, body: [{ ...LEAD_L, etapa_venta: "demo_agendada" }] })
        : respuesta({ status: 204 });
    }
    if (u.includes("/rest/v1/salidas")) return respuesta({ status: op.salidas ?? 201 });
    if (u === URL_HS_LECTURA) return respuesta(op.hubspotLectura ?? { status: 200, body: { properties: { hs_object_id: "123" } } });
    return respuesta({ status: 200 });
  });
}

const avisosPost = (ls: Llamada[]) => ls.filter((l) => esSalidaPost(l) && l.body?.tipo === "aviso_cita");
const carga = (l: Llamada) => l.body?.carga as { destinatario: string; asunto: string; texto: string; html: string };

describe("RF-48 · avisos de la demo", () => {
  it("RF-48 · C12 · la reserva de escritura encola los dos avisos", async () => {
    const fetchImpl = fetchAvisos();
    const { args } = entorno(cuerpoReservaL(EVENTO_ESCRITURA), { fetchImpl, supabase: SUPA, emailDueno: DUENO });
    const r = await manejarWebhookCalendly(args);
    expect(r.status).toBe(200);

    const avisos = avisosPost(llamadas(fetchImpl));
    expect(avisos.map((a) => a.body?.clave).sort()).toEqual([`aviso_cita:dueno:${INV1}`, `aviso_cita:prospecto:${INV1}`]);
    for (const a of avisos) {
      expect(a.body?.destino).toBe("correo");
      expect(a.body?.lead_id).toBe(L1);
    }
    const dueno = avisos.find((a) => a.body?.clave === `aviso_cita:dueno:${INV1}`) as Llamada;
    expect(carga(dueno).destinatario).toBe(DUENO);
    expect(carga(dueno).texto).toContain(`Contacto en el CRM: ${CRM_URL}`);
    const prospecto = avisos.find((a) => a.body?.clave === `aviso_cita:prospecto:${INV1}`) as Llamada;
    expect(carga(prospecto).destinatario).toBe(EMAIL_L);
  });

  it("RF-48 · C12 · sin hs_object_id, con HubSpot caído o sin token igual encola sin la línea del CRM", async () => {
    const casos: Array<{ extra: Record<string, unknown>; op: Parameters<typeof fetchAvisos>[0] }> = [
      { extra: {}, op: { hubspotLectura: { status: 200, body: { properties: {} } } } },
      { extra: {}, op: { hubspotLectura: { status: 500 } } },
      { extra: { token: undefined }, op: {} },
    ];
    for (const { extra, op } of casos) {
      const fetchImpl = fetchAvisos(op);
      const { args } = entorno(cuerpoReservaL(EVENTO_ESCRITURA), { fetchImpl, supabase: SUPA, emailDueno: DUENO, ...extra });
      const r = await manejarWebhookCalendly(args);
      expect([200, 202]).toContain(r.status);
      const avisos = avisosPost(llamadas(fetchImpl));
      expect(avisos).toHaveLength(2);
      const dueno = avisos.find((a) => a.body?.clave === `aviso_cita:dueno:${INV1}`) as Llamada;
      expect(carga(dueno).texto).toContain("Nombre: Cliente Prueba");
      expect(carga(dueno).texto).not.toContain("Contacto en el CRM:");
    }
  });

  it("RF-48 · C13 · el Diagnóstico no encola avisos", async () => {
    for (const nombre of ["Diagnóstico Gratuito iapro", undefined]) {
      const fetchImpl = fetchAvisos({ oferta: "diagnostico" });
      const { args } = entorno(cuerpoReservaL(nombre), { fetchImpl, supabase: SUPA, emailDueno: DUENO });
      const r = await manejarWebhookCalendly(args);
      expect(r.status).toBe(200);
      const ls = llamadas(fetchImpl);
      expect(avisosPost(ls)).toHaveLength(0);
      expect(ls.filter(esCitaPost)).toHaveLength(1);
      const hub = aHubspot(ls);
      expect(hub).toHaveLength(1);
      expect(propsHubspot(hub[0])).toEqual({ ...PROPS_RESERVA, email: EMAIL_L });
    }
  });

  it("RF-48 · C14 · la cancelación avisa y la reprogramación no", async () => {
    const cancela = fetchAvisos();
    const rc = await manejarWebhookCalendly(
      entorno(cuerpoCancelacionL(false), { fetchImpl: cancela, supabase: SUPA, emailDueno: DUENO }).args,
    );
    expect(rc.status).toBe(200);
    const avisos = avisosPost(llamadas(cancela));
    expect(avisos).toHaveLength(1);
    expect(avisos[0].body?.clave).toBe(`aviso_cita:cancelada:${INV1}`);
    expect(carga(avisos[0]).destinatario).toBe(DUENO);
    expect(carga(avisos[0]).asunto).toBe("Demo cancelada · Estudio Prueba");

    const reprograma = fetchAvisos();
    const rr = await manejarWebhookCalendly(
      entorno(cuerpoCancelacionL(true), { fetchImpl: reprograma, supabase: SUPA, emailDueno: DUENO }).args,
    );
    expect(rr.status).toBe(200);
    expect(avisosPost(llamadas(reprograma))).toHaveLength(0);

    // una cancelación del Diagnóstico tampoco avisa
    const diagnostico = fetchAvisos({ oferta: "diagnostico" });
    await manejarWebhookCalendly(
      entorno(cuerpoCancelacionL(false), { fetchImpl: diagnostico, supabase: SUPA, emailDueno: DUENO }).args,
    );
    expect(avisosPost(llamadas(diagnostico))).toHaveLength(0);
  });

  it("RF-48 · C15 · si la cola falla Calendly recibe 2xx", async () => {
    const fetchImpl = fetchAvisos({ salidas: 500 });
    const { args, logger } = entorno(cuerpoReservaL(EVENTO_ESCRITURA), { fetchImpl, supabase: SUPA, emailDueno: DUENO });
    const r = await manejarWebhookCalendly(args);
    expect([200, 202]).toContain(r.status);
    const lineaAviso = lineasLog(logger).filter((l) => l.includes('"evento":"aviso_no_encolado"'));
    expect(lineaAviso.length).toBeGreaterThanOrEqual(1);
    for (const l of lineasLog(logger)) expect(l).not.toContain(DUENO);
  });
});

// ---------------------------------------------------------------------------------------------
// #173 · demo cancelada: el negocio vuelve a «Lead» y, al reagendar, a «Demo agendada» (Spec §6.1)
// ---------------------------------------------------------------------------------------------
const INV2 = "https://api.calendly.com/scheduled_events/EV2/invitees/INV2";
const CITA_CANCELADA: RespuestaSim = { status: 200, body: [{ lead_id: L1, oferta: "escritura" }] };

const esLeadGet = (l: Llamada) => l.metodo === "GET" && l.url.startsWith(`${BASE_SUPA}leads?`);
const esMover = (l: Llamada) => esSalidaPost(l) && l.body?.tipo === "mover_negocio";
const esSalidaCrm = (l: Llamada) => esSalidaPost(l) && l.body?.destino === "crm";

const movimiento = (etapa: "lead" | "demo_agendada", cita: string) => ({
  destino: "crm",
  tipo: "mover_negocio",
  clave: `mover_negocio:${L1}:${etapa}:${cita}`,
  carga: { etapa },
  lead_id: L1,
});
const NEGOCIO = {
  destino: "crm",
  tipo: "negocio",
  clave: `negocio:${L1}`,
  carga: { etapa: "demo_agendada" },
  lead_id: L1,
};

async function atender(cuerpo: string, op: OpcionesSim) {
  const fetchImpl = fetchSupabase(op);
  const { args, logger } = entorno(cuerpo, { fetchImpl, supabase: SUPA });
  const r = await manejarWebhookCalendly(args);
  return { r, logger, ls: llamadas(fetchImpl) };
}

function esperarSoloUpsertCancelada(ls: Llamada[]) {
  const hub = aHubspot(ls);
  expect(hub).toHaveLength(1);
  expect(propsHubspot(hub[0])).toEqual({ email: EMAIL, iapro_cita_estado: "cancelada" });
}

describe("#173 · demo cancelada: el negocio vuelve a «Lead»", () => {
  it("#173 · C1 · la cancelación encola el negocio a Lead antes de la etapa", async () => {
    const { r, ls } = await atender(cancelacionConUri(false), { citasPatch: CITA_CANCELADA });

    expect(r).toEqual({ status: 200, body: { ok: true } });
    const supa = aSupabase(ls);
    expect(supa).toHaveLength(4);
    expect(esCitaPatch(supa[0])).toBe(true);
    expect(supa[0].body).toEqual({ estado: "cancelada" });

    expect(supa[1].metodo).toBe("GET");
    expect(supa[1].url.startsWith(`${BASE_SUPA}leads?id=eq.${L1}`)).toBe(true);
    expect(new URL(supa[1].url).searchParams.get("select")).toContain("etapa_venta");

    expect(supa[2].metodo).toBe("POST");
    expect(supa[2].url).toBe(`${BASE_SUPA}salidas?on_conflict=clave`);
    expect(supa[2].headers.Prefer).toBe("resolution=ignore-duplicates,return=minimal");
    expect(supa[2].body).toEqual(movimiento("lead", INV1));

    expect(esLeadPatch(supa[3])).toBe(true);
    expect(supa[3].url).toContain(`id=eq.${L1}`);
    expect(supa[3].url).toContain("etapa_venta=eq.demo_agendada");
    expect(supa[3].body).toEqual({ etapa_venta: "calificado" });

    esperarSoloUpsertCancelada(ls);
    expect(ls.indexOf(aHubspot(ls)[0])).toBeGreaterThan(ls.indexOf(supa[3]));
    for (const l of supa) {
      expect(l.url).not.toContain(EMAIL);
      expect(l.url).not.toContain(encodeURIComponent(EMAIL));
    }
  });

  it("#173 · C2 · fuera de demo agendada la cancelación no mueve el negocio", async () => {
    for (const etapa of ["demo_hecha", "prueba", "cliente", "perdido", "calificado"]) {
      const { r, ls } = await atender(cancelacionConUri(false), {
        citasPatch: CITA_CANCELADA,
        leadGet: { status: 200, body: [{ etapa_venta: etapa }] },
      });
      expect(r.status, etapa).toBe(200);
      expect(ls.filter(esLeadGet), etapa).toHaveLength(1);
      expect(ls.filter(esMover), etapa).toHaveLength(0);
      expect(ls.filter(esLeadPatch), etapa).toHaveLength(0);
      esperarSoloUpsertCancelada(ls);
    }
  });

  it("#173 · C3 · si la cola falla la etapa no se toca y Calendly recibe 202", async () => {
    const { r, ls, logger } = await atender(cancelacionConUri(false), {
      citasPatch: CITA_CANCELADA,
      salidas: () => ({ status: 500 }),
    });

    expect(r).toEqual({ status: 202, body: { ok: true } });
    expect(ls.filter(esMover).length).toBeGreaterThanOrEqual(1);
    expect(ls.filter(esLeadPatch)).toHaveLength(0);
    const fallida = lineasLog(logger).find((l) => l.includes('"evento":"cita_supabase_fallida"'));
    expect(fallida).toContain('"paso":"negocio"');
    // `aviso_dueno_sin_destinatario` (RF-48, sin `EMAIL_AVISOS_DUENO`) es el respaldo del aviso al dueño y ya trae
    // los datos del lead: es anterior a este cambio.
    for (const linea of lineasLog(logger)) {
      if (linea.includes('"evento":"aviso_dueno_sin_destinatario"')) continue;
      expect(linea).not.toContain(EMAIL);
    }
    esperarSoloUpsertCancelada(ls);
  });

  it("#173 · C4 · sin la etapa del lead no se encola ni se cambia nada", async () => {
    const { r, ls, logger } = await atender(cancelacionConUri(false), {
      citasPatch: CITA_CANCELADA,
      leadGet: { status: 503 },
    });

    expect(r).toEqual({ status: 202, body: { ok: true } });
    expect(ls.filter(esLeadGet).length).toBeGreaterThanOrEqual(1);
    expect(ls.filter(esMover)).toHaveLength(0);
    expect(ls.filter(esLeadPatch)).toHaveLength(0);
    const fallida = lineasLog(logger).find((l) => l.includes('"evento":"cita_supabase_fallida"'));
    expect(fallida).toContain('"paso":"lead"');
    esperarSoloUpsertCancelada(ls);
  });

  it("#173 · C5 · reprogramación, Diagnóstico o cita desconocida no mueven el negocio", async () => {
    const casos: { nombre: string; cuerpo: string; citas: unknown }[] = [
      { nombre: "reprogramación", cuerpo: cancelacionConUri(true), citas: CITA_CANCELADA.body },
      { nombre: "Diagnóstico", cuerpo: cancelacionConUri(false), citas: [{ lead_id: L1, oferta: "diagnostico" }] },
      { nombre: "desconocida", cuerpo: cancelacionConUri(false), citas: [] },
    ];
    for (const { nombre, cuerpo, citas } of casos) {
      const { r, ls } = await atender(cuerpo, { citasPatch: { status: 200, body: citas } });
      expect(r.status, nombre).toBe(200);
      expect(ls.filter(esCitaPatch), nombre).toHaveLength(1);
      expect(ls.filter(esLeadGet), nombre).toHaveLength(0);
      expect(ls.filter(esMover), nombre).toHaveLength(0);
      expect(ls.filter(esLeadPatch), nombre).toHaveLength(0);
    }

    // gemelo de presencia: la demo cancelada sin reprogramar sí lee, mueve y cambia la etapa
    const { ls } = await atender(cancelacionConUri(false), { citasPatch: CITA_CANCELADA });
    expect(ls.filter(esLeadGet)).toHaveLength(1);
    expect(ls.filter(esMover)).toHaveLength(1);
    expect(ls.filter(esLeadPatch)).toHaveLength(1);
  });

  it("#173 · C6 · reagendar encola el negocio de vuelta a Demo agendada", async () => {
    const cuerpo = reservaConUri(EVENTO_ESCRITURA, INV2);
    for (const etapa of ["calificado", "demo_agendada"]) {
      const { r, ls } = await atender(cuerpo, { rpc: leadRpc("escritura", etapa) });
      expect(r.status, etapa).toBe(200);
      const salidas = ls.filter(esSalidaCrm);
      expect(salidas.map((s) => s.body), etapa).toEqual([NEGOCIO, movimiento("demo_agendada", INV2)]);
      const parches = ls.filter(esLeadPatch);
      if (etapa === "calificado") {
        expect(parches.map((p) => p.body)).toEqual([{ etapa_venta: "demo_agendada" }]);
        expect(ls.indexOf(parches[0])).toBeLessThan(ls.indexOf(salidas[0]));
      } else {
        expect(parches).toHaveLength(0);
      }
    }

    for (const etapa of ["demo_hecha", "prueba", "cliente", "perdido"]) {
      const { ls } = await atender(cuerpo, { rpc: leadRpc("escritura", etapa) });
      expect(ls.filter(esCitaPost), etapa).toHaveLength(1);
      expect(ls.filter(esSalidaCrm), etapa).toHaveLength(0);
    }
  });

  it("#173 · C7 · si falla encolar el movimiento de la reserva Calendly recibe 202", async () => {
    const { r, ls, logger } = await atender(reservaConUri(EVENTO_ESCRITURA, INV2), {
      rpc: leadRpc("escritura", "calificado"),
      salidas: (fila) => ({ status: fila.tipo === "mover_negocio" ? 500 : 201 }),
    });

    expect(r).toEqual({ status: 202, body: { ok: true } });
    expect(ls.filter(esMover).length).toBeGreaterThanOrEqual(1);
    const fallida = lineasLog(logger).find((l) => l.includes('"evento":"cita_supabase_fallida"'));
    expect(fallida).toContain('"paso":"negocio"');
    for (const linea of lineasLog(logger)) expect(linea).not.toContain(EMAIL);
    const hub = aHubspot(ls);
    expect(hub).toHaveLength(1);
    expect(propsHubspot(hub[0])).toEqual(PROPS_RESERVA);
  });

  it("#173 · C12 · cancelar, reagendar y cancelar de nuevo mueven el negocio cada vez", async () => {
    const fetchImpl = fetchSupabase({ citasPatch: CITA_CANCELADA, rpc: leadRpc("escritura", "calificado") });
    for (const cuerpo of [
      cancelacionConUri(false, INV1),
      reservaConUri(EVENTO_ESCRITURA, INV2),
      cancelacionConUri(false, INV2),
    ]) {
      const r = await manejarWebhookCalendly(entorno(cuerpo, { fetchImpl, supabase: SUPA }).args);
      expect(r.status).toBe(200);
    }

    const claves = llamadas(fetchImpl)
      .filter(esMover)
      .map((l) => l.body?.clave);
    expect(claves).toEqual([
      `mover_negocio:${L1}:lead:${INV1}`,
      `mover_negocio:${L1}:demo_agendada:${INV2}`,
      `mover_negocio:${L1}:lead:${INV2}`,
    ]);
    expect(new Set(claves).size).toBe(3);
  });
});

import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import {
  bearerValido,
  leadDelToken,
  manejarBaja,
  manejarEnviadoEmail,
  manejarEventoBrevo,
  manejarPendientesEmail,
} from "@/lib/email/rutas";
import { firmarToken } from "@/lib/email/token";

const SECRETO = "prueba-prueba-prueba";
const TOKEN = "pat-prueba";
const TOKEN_BREVO = "brevo-prueba-prueba";
const SITIO = "https://sitio-prueba.cl";
// Martes 1 de diciembre de 2026, 11:00 en Chile; el sábado 28 de noviembre, fuera de horario.
const AHORA = new Date("2026-12-01T14:00:00Z");
const SABADO = new Date("2026-11-28T14:00:00Z");
const HORA = 3_600_000;
const URL_SEARCH = "https://api.hubapi.com/crm/v3/objects/contacts/search";
const URL_UPSERT = "https://api.hubapi.com/crm/v3/objects/contacts/batch/upsert";

type Props = Record<string, string | undefined>;

function firmar(cuerpo: string, ahora = AHORA, secreto = SECRETO) {
  const t = Math.floor(ahora.getTime() / 1000);
  return `t=${t},v1=${createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex")}`;
}

const json = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status });

const nuevo = (ahora = AHORA): Props => ({
  hs_object_id: "101",
  email: "ana@empresa-prueba.cl",
  firstname: "ana maría",
  company: "Empresa Prueba",
  createdate: new Date(ahora.getTime() - 3 * HORA).toISOString(),
  iapro_calificacion: "califica",
  iapro_consentimiento_marketing: "true",
  iapro_proceso_principal: "ventas",
  iapro_tamano_empresa: "11-50",
});

const agendado = (): Props => ({
  hs_object_id: "202",
  email: "beto@empresa-prueba.cl",
  iapro_calificacion: "califica",
  iapro_consentimiento_marketing: "true",
  iapro_cita_estado: "agendada",
  iapro_email_secuencia: "s1",
  iapro_email_estado: "activo",
  iapro_email_paso: "2",
  iapro_email_ultimo_envio: "2026-11-27T12:00:00.000Z",
});

/** HubSpot simulado: la 1.ª búsqueda trae los nuevos, la 2.ª los de la secuencia; los upsert responden `upsert`. */
function hubspotPendientes(nuevos: Props[], enSecuencia: Props[], opciones: { busqueda?: number; upsert?: number } = {}) {
  let busquedas = 0;
  return vi.fn<typeof fetch>(async (url) => {
    if (String(url) === URL_SEARCH) {
      if (opciones.busqueda) return new Response("{}", { status: opciones.busqueda });
      const lote = busquedas++ === 0 ? nuevos : enSecuencia;
      return json({ results: lote.map((p) => ({ properties: p })) });
    }
    return new Response("{}", { status: opciones.upsert ?? 200 });
  });
}

/** HubSpot simulado para lecturas por email o por ID: GET devuelve `lectura`, POST es el upsert. */
function hubspotLectura(lectura: Props | 404, upsert = 200) {
  return vi.fn<typeof fetch>(async (_url, init) => {
    if (init?.method === "POST") return new Response("{}", { status: upsert });
    return lectura === 404 ? new Response("{}", { status: 404 }) : json({ properties: lectura });
  });
}

const upserts = (f: ReturnType<typeof vi.fn<typeof fetch>>) =>
  f.mock.calls
    .filter(([url]) => String(url) === URL_UPSERT)
    .map(([, init]) => JSON.parse(String(init?.body)).inputs[0].properties);

const entorno = () => ({ logger: { log: vi.fn(), error: vi.fn() }, sleep: vi.fn(async () => {}) });

describe("RF-30 · POST /api/email/pendientes", () => {
  const base = (fetchImpl: typeof fetch, extra: Record<string, unknown> = {}) => ({
    ...entorno(),
    cuerpo: "",
    firma: firmar(""),
    secreto: SECRETO,
    token: TOKEN,
    sitio: SITIO,
    ahora: AHORA,
    fetchImpl,
    ...extra,
  });

  it("sin secreto responde 503 y con una firma inválida, 401", async () => {
    const f = hubspotPendientes([], []);
    expect((await manejarPendientesEmail(base(f, { secreto: undefined }))).status).toBe(503);
    expect((await manejarPendientesEmail(base(f, { firma: firmar("", AHORA, "otro") }))).status).toBe(401);
    expect((await manejarPendientesEmail(base(f, { sitio: undefined }))).status).toBe(503);
    expect(f).not.toHaveBeenCalled();
  });

  it("si HubSpot no responde, 502 para que n8n reintente", async () => {
    const f = hubspotPendientes([], [], { busqueda: 500 });
    const r = await manejarPendientesEmail(base(f));
    expect(r.status).toBe(502);
    expect(r.body).toEqual({ ok: false });
  });

  it("busca solo a quien calificó, aceptó correos y no ha entrado, creado hace entre 7 días y 2 horas", async () => {
    const f = hubspotPendientes([], []);
    await manejarPendientesEmail(base(f));
    const filtros = JSON.parse(String(f.mock.calls[0][1]?.body)).filterGroups[0].filters;
    expect(filtros).toEqual([
      { propertyName: "iapro_calificacion", operator: "EQ", value: "califica" },
      { propertyName: "iapro_consentimiento_marketing", operator: "EQ", value: "true" },
      {
        propertyName: "createdate",
        operator: "BETWEEN",
        value: String(AHORA.getTime() - 7 * 24 * HORA),
        highValue: String(AHORA.getTime() - 2 * HORA),
      },
      { propertyName: "iapro_email_estado", operator: "NOT_HAS_PROPERTY" },
    ]);
  });

  it("en horario hábil devuelve el correo 1 armado, con enlaces firmados, UTM y baja en un clic", async () => {
    const f = hubspotPendientes([nuevo()], []);
    const r = await manejarPendientesEmail(base(f));
    expect(r.status).toBe(200);
    const correos = r.body.correos as Array<Record<string, unknown>>;
    expect(correos).toHaveLength(1);
    const c = correos[0];
    expect(c).toMatchObject({ email: "ana@empresa-prueba.cl", nombre: "Ana", correo: "s1-e1" });
    expect(c.asunto).toBe("Ana, te falta elegir la hora");
    const tokenAgenda = firmarToken("101", "agendar", SECRETO);
    const tokenBaja = firmarToken("101", "baja", SECRETO);
    expect(c.texto).toContain(
      `${SITIO}/agendar?t=${tokenAgenda}&utm_source=email&utm_medium=s1&utm_campaign=secuencia-s1&utm_content=s1-e1`,
    );
    expect(c.texto).toContain(`${SITIO}/email/baja?t=${tokenBaja}`);
    expect(c.cabeceras).toEqual({
      "List-Unsubscribe": `<${SITIO}/api/email/baja?t=${tokenBaja}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    });
    // Ni el email ni el nombre van en las URL.
    expect(String(c.texto)).not.toMatch(/\?[^\s]*ana@/);
  });

  it("guarda la salida de quien agendó y no le manda nada", async () => {
    const f = hubspotPendientes([], [agendado()]);
    const r = await manejarPendientesEmail(base(f));
    expect(r.body).toEqual({ correos: [] });
    expect(upserts(f)).toEqual([
      { email: "beto@empresa-prueba.cl", iapro_email_estado: "agendo", iapro_email_agendo_desde: "s1-e2" },
    ]);
  });

  it("fuera del horario hábil no devuelve correos, pero igual guarda las transiciones", async () => {
    const f = hubspotPendientes([nuevo(SABADO)], [agendado()]);
    const r = await manejarPendientesEmail(base(f, { ahora: SABADO, firma: firmar("", SABADO) }));
    expect(r.body).toEqual({ correos: [] });
    expect(upserts(f)).toHaveLength(1);
  });
});

describe("RF-31 · POST /api/email/enviado", () => {
  const cuerpo = JSON.stringify({ email: "ana@empresa-prueba.cl", correo: "s1-e1" });
  const base = (fetchImpl: typeof fetch, extra: Record<string, unknown> = {}) => ({
    ...entorno(),
    cuerpo,
    firma: firmar(cuerpo),
    secreto: SECRETO,
    token: TOKEN,
    ahora: AHORA,
    fetchImpl,
    ...extra,
  });

  it("valida firma y cuerpo", async () => {
    const f = hubspotLectura(nuevo());
    expect((await manejarEnviadoEmail(base(f, { firma: firmar("otro") }))).status).toBe(401);
    const malo = JSON.stringify({ email: "ana@empresa-prueba.cl", correo: "s1-e9" });
    expect((await manejarEnviadoEmail(base(f, { cuerpo: malo, firma: firmar(malo) }))).status).toBe(400);
    expect((await manejarEnviadoEmail(base(f, { cuerpo: "{", firma: firmar("{") }))).status).toBe(400);
  });

  it("marca el correo 1: abre la secuencia en HubSpot", async () => {
    const f = hubspotLectura(nuevo());
    const r = await manejarEnviadoEmail(base(f));
    expect(r).toEqual({ status: 200, body: { ok: true } });
    expect(upserts(f)).toEqual([
      {
        email: "ana@empresa-prueba.cl",
        iapro_email_secuencia: "s1",
        iapro_email_paso: "1",
        iapro_email_ultimo_envio: AHORA.toISOString(),
        iapro_email_estado: "activo",
        iapro_email_clics: "0",
        iapro_interes: "frio",
      },
    ]);
  });

  it("es idempotente: una confirmación repetida no escribe", async () => {
    const f = hubspotLectura({ ...nuevo(), iapro_email_estado: "activo", iapro_email_paso: "1" });
    expect((await manejarEnviadoEmail(base(f))).status).toBe(200);
    expect(upserts(f)).toHaveLength(0);
  });

  it("un contacto que no existe responde 404", async () => {
    expect((await manejarEnviadoEmail(base(hubspotLectura(404)))).status).toBe(404);
  });
});

describe("RF-32 · POST /api/email/brevo", () => {
  const enSecuencia: Props = {
    ...nuevo(),
    iapro_email_secuencia: "s1",
    iapro_email_estado: "activo",
    iapro_email_paso: "2",
    iapro_email_ultimo_envio: "2026-12-01T12:00:00.000Z",
    iapro_email_clics: "0",
  };
  const evento = (extra: Record<string, unknown>) =>
    JSON.stringify({ email: "ana@empresa-prueba.cl", ts_event: AHORA.getTime() / 1000, ...extra });
  const base = (fetchImpl: typeof fetch, cuerpo: string, extra: Record<string, unknown> = {}) => ({
    ...entorno(),
    cuerpo,
    autorizacion: `Bearer ${TOKEN_BREVO}`,
    tokenWebhook: TOKEN_BREVO,
    token: TOKEN,
    ahora: AHORA,
    fetchImpl,
    ...extra,
  });

  it("sin token de webhook responde 503 y con un Bearer distinto, 401", async () => {
    const f = hubspotLectura(enSecuencia);
    const c = evento({ event: "click" });
    expect((await manejarEventoBrevo(base(f, c, { tokenWebhook: undefined }))).status).toBe(503);
    expect((await manejarEventoBrevo(base(f, c, { autorizacion: "Bearer otro" }))).status).toBe(401);
    expect((await manejarEventoBrevo(base(f, c, { autorizacion: null }))).status).toBe(401);
    expect(f).not.toHaveBeenCalled();
  });

  it("un clic en la agenda deja el interés en caliente", async () => {
    const f = hubspotLectura(enSecuencia);
    const r = await manejarEventoBrevo(base(f, evento({ event: "click", link: `${SITIO}/agendar?t=1.x` })));
    expect(r.status).toBe(200);
    expect(upserts(f)).toEqual([
      {
        email: "ana@empresa-prueba.cl",
        iapro_email_clics: "1",
        iapro_email_ultimo_clic: AHORA.toISOString(),
        iapro_interes: "caliente",
      },
    ]);
  });

  it("acusa con 200 y sin escribir lo que no usa: otros eventos, contactos sin secuencia o que no existen", async () => {
    for (const [lectura, cuerpo] of [
      [enSecuencia, evento({ event: "delivered" })],
      [enSecuencia, evento({ event: "proxy_open" })],
      [nuevo(), evento({ event: "click", link: "https://otro.cl" })],
      [404, evento({ event: "click" })],
    ] as const) {
      const f = hubspotLectura(lectura);
      expect((await manejarEventoBrevo(base(f, cuerpo))).status).toBe(200);
      expect(upserts(f)).toHaveLength(0);
    }
  });

  it("acepta una lista de eventos", async () => {
    const f = hubspotLectura(enSecuencia);
    const lista = `[${evento({ event: "unique_opened" })},${evento({ event: "spam" })}]`;
    expect((await manejarEventoBrevo(base(f, lista))).status).toBe(200);
    expect(upserts(f)).toHaveLength(2);
  });

  it("compara el Bearer sin importar mayúsculas del esquema", () => {
    expect(bearerValido(`bearer ${TOKEN_BREVO}`, TOKEN_BREVO)).toBe(true);
    expect(bearerValido(TOKEN_BREVO, TOKEN_BREVO)).toBe(false);
  });
});

describe("RF-33 · POST /api/email/baja", () => {
  const base = (fetchImpl: typeof fetch, tokenEnlace: string | null) => ({
    ...entorno(),
    tokenEnlace,
    secreto: SECRETO,
    token: TOKEN,
    fetchImpl,
  });

  it("con un token válido deja de baja al contacto y retira su consentimiento", async () => {
    const f = hubspotLectura({ email: "ana@empresa-prueba.cl" });
    const r = await manejarBaja(base(f, firmarToken("101", "baja", SECRETO)));
    expect(r.status).toBe(200);
    expect(String(f.mock.calls[0][0])).toContain("/crm/v3/objects/contacts/101?");
    expect(upserts(f)).toEqual([
      { email: "ana@empresa-prueba.cl", iapro_email_estado: "baja", iapro_consentimiento_marketing: "false" },
    ]);
  });

  it("un token inválido o de agenda responde 400 sin tocar HubSpot", async () => {
    const f = hubspotLectura({ email: "ana@empresa-prueba.cl" });
    expect((await manejarBaja(base(f, "101.abc"))).status).toBe(400);
    expect((await manejarBaja(base(f, firmarToken("101", "agendar", SECRETO)))).status).toBe(400);
    expect((await manejarBaja(base(f, null))).status).toBe(400);
    expect(f).not.toHaveBeenCalled();
  });
});

describe("RF-34 · lead de /agendar", () => {
  it("devuelve nombre y email del token de agenda", async () => {
    const f = hubspotLectura({ email: "ana@empresa-prueba.cl", firstname: "Ana" });
    const r = await leadDelToken(firmarToken("101", "agendar", SECRETO), {
      ...entorno(),
      secreto: SECRETO,
      token: TOKEN,
      fetchImpl: f,
    });
    expect(r).toEqual({ ok: true, nombre: "Ana", email: "ana@empresa-prueba.cl" });
  });

  it("cualquier problema termina en { ok: false }", async () => {
    const deps = { ...entorno(), secreto: SECRETO, token: TOKEN };
    expect(await leadDelToken("malo", { ...deps, fetchImpl: hubspotLectura({}) })).toEqual({ ok: false });
    expect(
      await leadDelToken(firmarToken("101", "agendar", SECRETO), { ...deps, fetchImpl: hubspotLectura(404) }),
    ).toEqual({ ok: false });
    expect(
      await leadDelToken(firmarToken("101", "agendar", SECRETO), { ...deps, token: undefined, fetchImpl: hubspotLectura({}) }),
    ).toEqual({ ok: false });
  });
});

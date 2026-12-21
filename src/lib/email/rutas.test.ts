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

describe("RF-34 · POST /api/email/pendientes", () => {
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

describe("RF-35 · POST /api/email/enviado", () => {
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

describe("RF-36 · POST /api/email/brevo", () => {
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

describe("RF-37 · POST /api/email/baja", () => {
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

describe("RF-38 · lead de /agendar", () => {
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

// ---------------------------------------------------------------------------------------------
// RN-20 · los eventos de Brevo con etiqueta `se-e<n>` se miden en Supabase, no en HubSpot
// ---------------------------------------------------------------------------------------------
describe("RN-20 · POST /api/email/brevo con etiqueta de la secuencia SE", () => {
  const SB = { url: "https://abcdefghijklmnopqrst.supabase.co", key: "sb_secret_x" };
  const LEAD_ID = "11111111-1111-4111-8111-111111111111";
  const EMAIL = "ana@empresa-prueba.cl";
  const URL_RPC = `${SB.url}/rest/v1/rpc/lead_correo_por_email`;
  const ENLACE = "https://embudo.example.cl/agendar?t=1.x";

  const fila = () => ({
    id: LEAD_ID,
    email: EMAIL,
    correo_secuencia: "se",
    correo_estado: "activo",
    correo_ultimo_envio: new Date(AHORA.getTime() - 3 * HORA).toISOString(),
    correo_ultimo_clic: null,
    correo_clics: 0,
    interes: "frio",
  });

  /** Supabase simulado: la función RPC responde `filas` (o el estado dado); las escrituras responden bien. */
  function supabaseSe(filas: unknown[] | number = [fila()]) {
    return vi.fn<typeof fetch>(async (url, init) => {
      if (String(url) === URL_RPC) {
        return typeof filas === "number" ? new Response("{}", { status: filas }) : json(filas);
      }
      return new Response(null, { status: init?.method === "POST" ? 201 : 204 });
    });
  }

  const evento = (extra: Record<string, unknown>) =>
    JSON.stringify({ email: EMAIL, ts_event: AHORA.getTime() / 1000, ...extra });
  const clicSe = () => evento({ event: "click", tags: ["se-e1"], link: ENLACE });
  const base = (fetchImpl: typeof fetch, cuerpo: string, extra: Record<string, unknown> = {}) => ({
    ...entorno(),
    cuerpo,
    autorizacion: `Bearer ${TOKEN_BREVO}`,
    tokenWebhook: TOKEN_BREVO,
    token: TOKEN,
    supabase: SB,
    ahora: AHORA,
    fetchImpl,
    ...extra,
  });

  const urls = (f: ReturnType<typeof vi.fn<typeof fetch>>) => f.mock.calls.map(([u]) => String(u));
  const escrituras = (f: ReturnType<typeof vi.fn<typeof fetch>>, metodo: string, ruta: string) =>
    f.mock.calls
      .filter(([u, init]) => init?.method === metodo && String(u).startsWith(ruta))
      .map(([u, init]) => ({
        url: String(u),
        headers: (init?.headers ?? {}) as Record<string, string>,
        body: JSON.parse(String(init?.body)) as Record<string, unknown>,
      }));
  const aHubSpot = (f: ReturnType<typeof vi.fn<typeof fetch>>) => urls(f).filter((u) => u.includes("api.hubapi.com"));

  it("RN-20 · C2 · un clic en la agenda con etiqueta se-e1 queda en Supabase", async () => {
    const f = supabaseSe();
    const r = await manejarEventoBrevo(base(f, clicSe()));
    expect(r.status).toBe(200);

    const eventos = escrituras(f, "POST", `${SB.url}/rest/v1/correo_eventos`);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].body).toEqual({
      lead_id: LEAD_ID,
      codigo: "se-e1",
      tipo: "clic",
      enlace: ENLACE,
      en: AHORA.toISOString(),
    });
    const parches = escrituras(f, "PATCH", `${SB.url}/rest/v1/leads`);
    expect(parches).toHaveLength(1);
    expect(parches[0].url).toBe(`${SB.url}/rest/v1/leads?id=eq.${LEAD_ID}`);
    expect(parches[0].body).toEqual({
      correo_clics: 1,
      correo_ultimo_clic: AHORA.toISOString(),
      interes: "caliente",
    });
    expect(aHubSpot(f)).toHaveLength(0);
  });

  it("RN-20 · C11 · un evento de la S1 sigue midiéndose en HubSpot", async () => {
    const contacto: Props = {
      ...nuevo(),
      iapro_email_secuencia: "s1",
      iapro_email_estado: "activo",
      iapro_email_paso: "2",
      iapro_email_ultimo_envio: "2026-12-01T12:00:00.000Z",
      iapro_email_clics: "0",
    };
    const f = hubspotLectura(contacto);
    const cuerpo = evento({ event: "click", tags: ["s1-e2"], link: ENLACE });
    const r = await manejarEventoBrevo(base(f, cuerpo));
    expect(r.status).toBe(200);
    expect(upserts(f)).toHaveLength(1);
    expect(upserts(f)[0]).toMatchObject({ iapro_email_clics: "1", iapro_interes: "caliente" });
    expect(urls(f).filter((u) => u.startsWith(SB.url))).toHaveLength(0);
  });

  it("RN-20 · C12 · la medición de SE no necesita HUBSPOT_TOKEN", async () => {
    const f = supabaseSe();
    const r = await manejarEventoBrevo(base(f, clicSe(), { token: undefined }));
    expect(r.status).toBe(200);
    expect(escrituras(f, "POST", `${SB.url}/rest/v1/correo_eventos`)).toHaveLength(1);
    expect(escrituras(f, "PATCH", `${SB.url}/rest/v1/leads`)).toHaveLength(1);
    expect(aHubSpot(f)).toHaveLength(0);
  });

  it("RN-20 · C13 · sin configuración de Supabase responde 503", async () => {
    const f = supabaseSe();
    const deps = base(f, clicSe(), { supabase: null });
    const r = await manejarEventoBrevo(deps);
    expect(r.status).toBe(503);
    const logs = deps.logger.error.mock.calls.map(([m]) => String(m));
    expect(logs).toContain('{"evento":"email_sin_config","ruta":"/api/email/brevo","falta":"supabase"}');
    for (const log of logs) expect(log).not.toContain(EMAIL);
    expect(f).not.toHaveBeenCalled();
  });

  it("RN-20 · C14 · Supabase caído responde 502 sin datos personales", async () => {
    const f = supabaseSe(500);
    const deps = base(f, clicSe());
    const r = await manejarEventoBrevo(deps);
    expect(r.status).toBe(502);
    const logs = deps.logger.error.mock.calls.map(([m]) => String(m));
    const fallido = logs.map((l) => JSON.parse(l) as Record<string, unknown>).find((l) => l.evento === "email_supabase_fallido");
    expect(fallido).toMatchObject({ evento: "email_supabase_fallido", status: 500, intentos: 2 });
    for (const log of logs) {
      expect(log).not.toContain(EMAIL);
      expect(log).not.toContain(SB.key);
    }
    expect(escrituras(f, "POST", `${SB.url}/rest/v1/correo_eventos`)).toHaveLength(0);
  });

  it("RN-20 · C15 · un email que no está en leads se acusa sin escribir", async () => {
    const f = supabaseSe([]);
    const r = await manejarEventoBrevo(base(f, clicSe()));
    expect(r.status).toBe(200);
    // Gemelo de presencia: la búsqueda sí se hizo.
    expect(escrituras(f, "POST", URL_RPC)).toHaveLength(1);
    expect(escrituras(f, "POST", `${SB.url}/rest/v1/correo_eventos`)).toHaveLength(0);
    expect(escrituras(f, "PATCH", `${SB.url}/rest/v1/leads`)).toHaveLength(0);
  });

  it("RN-20 · C16 · el email va en el cuerpo, nunca en la URL", async () => {
    const f = supabaseSe();
    await manejarEventoBrevo(base(f, clicSe()));
    const busqueda = escrituras(f, "POST", URL_RPC);
    expect(busqueda).toHaveLength(1);
    expect(busqueda[0].url).toBe(URL_RPC);
    expect(busqueda[0].body).toEqual({ p_email: EMAIL });
    expect(busqueda[0].headers.apikey).toBe(SB.key);
    expect(urls(f).length).toBeGreaterThanOrEqual(3);
    for (const u of urls(f)) {
      expect(u).not.toContain("@");
      expect(u).not.toContain("%40");
      expect(u).not.toContain("ana");
    }
    // La clave viaja solo en `apikey`: ni en una URL ni en otro encabezado.
    for (const [u, init] of f.mock.calls) {
      expect(String(u)).not.toContain(SB.key);
      const h = (init?.headers ?? {}) as Record<string, string>;
      expect(Object.entries(h).filter(([k, v]) => v.includes(SB.key) && k.toLowerCase() !== "apikey")).toEqual([]);
    }
  });
});

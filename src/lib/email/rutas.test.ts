import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as postBaja } from "@/app/api/email/baja/route";
import { publico } from "@/config/publico";
import { bajaCorreo } from "@/content/landing";
import { agendaDeOferta, rutaGracias } from "@/lib/calendly";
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

// ---------------------------------------------------------------------------------------------
// RN-19 · salida de la secuencia SE: la baja global, el rebote y el spam se guardan en Supabase
// ---------------------------------------------------------------------------------------------
describe("RN-19 · baja global y salida de la secuencia SE", () => {
  const SB = { url: "https://abcdefghijklmnopqrst.supabase.co", key: "sb_secret_x" };
  const LEAD_ID = "11111111-1111-4111-8111-111111111111";
  const EMAIL = "ana.prueba@ejemplo.cl";
  const NOMBRE = "Ana Prueba";
  const REST = `${SB.url}/rest/v1`;
  const RPC = /\/rest\/v1\/rpc\/lead_(correo_)?por_email$/;
  const SIN_CONFIG_BAJA =
    '{"evento":"email_sin_config","ruta":"/api/email/baja","falta":"SUPABASE_URL o SUPABASE_SECRET_KEY"}';

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  type Fetch = ReturnType<typeof vi.fn<typeof fetch>>;

  /** La fila del lead tal como la devuelven las funciones `lead_por_email` y `lead_correo_por_email`. */
  const filaLead = (o: Record<string, unknown> = {}) => ({
    id: LEAD_ID,
    email: EMAIL,
    nombre: NOMBRE,
    oferta: "escritura",
    etapa_venta: "calificado",
    correo_secuencia: "se",
    correo_estado: "activo",
    correo_paso: 3,
    correo_ultimo_envio: new Date(AHORA.getTime() - 3 * HORA).toISOString(),
    correo_ultimo_clic: null,
    correo_clics: 0,
    interes: "frio",
    ...o,
  });

  /**
   * Supabase simulado: cualquier función RPC y cualquier lectura de `leads` devuelven `filas`; el PATCH a `leads`
   * devuelve `[{ correo_paso }]` (lo que `Prefer: return=representation` entrega); las demás escrituras responden bien.
   */
  function supabase(o: { filas?: unknown[]; paso?: number | null; patch?: number } = {}) {
    return vi.fn<typeof fetch>(async (url, init) => {
      const u = String(url);
      const metodo = init?.method ?? "GET";
      if (RPC.test(u) || (metodo === "GET" && u.includes("/rest/v1/leads"))) return json(o.filas ?? [filaLead()]);
      if (metodo === "PATCH") {
        if (o.patch) return new Response("{}", { status: o.patch });
        return json([{ correo_paso: o.paso === undefined ? 1 : o.paso }]);
      }
      return new Response(null, { status: metodo === "POST" ? 201 : 204 });
    });
  }

  const llamadas = (f: Fetch) =>
    f.mock.calls.map(([u, init]) => ({
      url: String(u),
      metodo: init?.method ?? "GET",
      headers: (init?.headers ?? {}) as Record<string, string>,
      body: init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined,
    }));
  const patches = (f: Fetch) => llamadas(f).filter((c) => c.metodo === "PATCH" && c.url.startsWith(`${REST}/leads`));
  const eventosCorreo = (f: Fetch) =>
    llamadas(f).filter((c) => c.metodo === "POST" && c.url.startsWith(`${REST}/correo_eventos`));
  const aSalidas = (f: Fetch) => llamadas(f).filter((c) => c.url.startsWith(`${REST}/salidas`));
  const aHubSpot = (f: Fetch) => llamadas(f).filter((c) => c.url.includes("api.hubapi.com"));
  const aSupabase = (f: Fetch) => llamadas(f).filter((c) => c.url.startsWith(SB.url));
  const logsDe = (l: { log: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> }) =>
    [...l.log.mock.calls, ...l.error.mock.calls].map(([m]) => String(m));

  const tokenBaja = firmarToken(LEAD_ID, "baja", SECRETO);
  const baseBaja = (fetchImpl: typeof fetch, extra: Record<string, unknown> = {}) => ({
    ...entorno(),
    tokenEnlace: tokenBaja,
    secreto: SECRETO,
    token: TOKEN,
    supabase: SB,
    fetchImpl,
    ...extra,
  });

  const peticionBaja = () =>
    new Request("https://sitio-prueba.cl/api/email/baja", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ t: tokenBaja, origen: "pagina" }).toString(),
    });

  it("RN-19 · C5 · la baja del correo SE deja el consentimiento en false", async () => {
    const f = supabase({ paso: 1 });
    const r = await manejarBaja(baseBaja(f));
    expect(r.status).toBe(200);

    const parches = patches(f);
    expect(parches).toHaveLength(1);
    expect(parches[0].url).toBe(`${REST}/leads?id=eq.${LEAD_ID}`);
    expect(parches[0].body).toEqual({ correo_estado: "baja", consentimiento_marketing: false });
    const eventos = eventosCorreo(f);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].body).toEqual({ lead_id: LEAD_ID, codigo: "se-e1", tipo: "baja" });
    expect(aHubSpot(f)).toHaveLength(0);
    for (const c of llamadas(f)) {
      expect(c.url).not.toContain("@");
      expect(c.url).not.toContain("%40");
    }

    // Gemelo de presencia: el código del evento sale del paso que devuelve el propio PATCH.
    const f3 = supabase({ paso: 3 });
    await manejarBaja(baseBaja(f3));
    expect(eventosCorreo(f3)[0].body).toEqual({ lead_id: LEAD_ID, codigo: "se-e3", tipo: "baja" });

    // S3: sin paso el código es `se`.
    const sinPaso = supabase({ paso: null });
    await manejarBaja(baseBaja(sinPaso));
    expect(eventosCorreo(sinPaso)[0].body).toEqual({ lead_id: LEAD_ID, codigo: "se", tipo: "baja" });

    // Un token del otro uso no sirve para la baja y no toca nada.
    const f400 = supabase();
    const malo = await manejarBaja(baseBaja(f400, { tokenEnlace: firmarToken(LEAD_ID, "agendar", SECRETO) }));
    expect(malo.status).toBe(400);
    expect(f400).not.toHaveBeenCalled();

    // El botón de la página (formulario) vuelve a `/email/baja?listo=1`.
    const fRuta = supabase({ paso: 1 });
    vi.stubGlobal("fetch", fRuta);
    vi.stubEnv("N8N_HMAC_SECRET", SECRETO);
    vi.stubEnv("HUBSPOT_TOKEN", TOKEN);
    vi.stubEnv("SUPABASE_URL", SB.url);
    vi.stubEnv("SUPABASE_SECRET_KEY", SB.key);
    const res = await postBaja(peticionBaja());
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/email/baja?listo=1");
    expect(patches(fRuta)).toHaveLength(1);
    expect(aHubSpot(fRuta)).toHaveLength(0);
  });

  it("RN-19 · C6 · la baja de la S1 no cambia", async () => {
    const f = hubspotLectura({ email: "ana@empresa-prueba.cl" });
    const r = await manejarBaja(baseBaja(f, { tokenEnlace: firmarToken("9001", "baja", SECRETO) }));
    expect(r.status).toBe(200);
    expect(String(f.mock.calls[0][0])).toContain("/crm/v3/objects/contacts/9001?");
    expect(upserts(f)).toEqual([
      { email: "ana@empresa-prueba.cl", iapro_email_estado: "baja", iapro_consentimiento_marketing: "false" },
    ]);
    expect(aSupabase(f)).toHaveLength(0);
  });

  it("RN-19 · C7 · el token uuid resuelve el lead de la oferta", async () => {
    const deps = (f: Fetch, extra: Record<string, unknown> = {}) => ({
      ...entorno(),
      secreto: SECRETO,
      token: undefined,
      supabase: SB,
      fetchImpl: f,
      ...extra,
    });
    const f = supabase();
    const r = await leadDelToken(firmarToken(LEAD_ID, "agendar", SECRETO), deps(f));
    expect(r).toMatchObject({ ok: true, nombre: NOMBRE, email: EMAIL, oferta: "escritura" });
    expect(aHubSpot(f)).toHaveLength(0);
    for (const c of llamadas(f)) {
      expect(c.url).not.toContain("@");
      expect(c.url).not.toContain("%40");
    }

    // Con un token del uso `baja` el enlace «ya no sirve»: `{ ok: false }` y ni una llamada.
    const fBaja = supabase();
    expect(await leadDelToken(tokenBaja, deps(fBaja))).toEqual({ ok: false });
    expect(fBaja).not.toHaveBeenCalled();
    // Un lead que no existe o sin Supabase configurado tampoco resuelve.
    expect(await leadDelToken(firmarToken(LEAD_ID, "agendar", SECRETO), deps(supabase({ filas: [] })))).toEqual({
      ok: false,
    });
    expect(
      await leadDelToken(firmarToken(LEAD_ID, "agendar", SECRETO), deps(supabase(), { supabase: null })),
    ).toEqual({ ok: false });
  });

  it("RN-19 · C7 · la agenda del correo usa la oferta del lead", () => {
    // Gemelo de presencia: la regla pura ya elige el calendario y la página de gracias de la oferta.
    const agenda = agendaDeOferta("escritura", {
      diagnostico: publico.calendlyUrl,
      escritura: publico.calendlyUrlEscritura,
    });
    expect(agenda.url).toBe(publico.calendlyUrlEscritura);
    expect(rutaGracias("escritura")).toBe("/escritura/gracias");

    // El componente y la página los usan (no se pueden renderizar con vitest en ambiente node).
    const componente = readFileSync("src/components/funnel/AgendaCorreo.tsx", "utf8");
    expect(componente).toContain("agendaDeOferta(");
    expect(componente).toContain("rutaGracias(");
    expect(componente).not.toContain('router.push("/gracias")');
    const pagina = readFileSync("src/app/agendar/page.tsx", "utf8");
    expect(pagina).toContain("supabase");
    expect(pagina).toContain("oferta");
  });

  const eventoSe = (extra: Record<string, unknown>) =>
    JSON.stringify({ email: EMAIL, ts_event: AHORA.getTime() / 1000, ...extra });
  const baseBrevo = (f: typeof fetch, cuerpo: string, extra: Record<string, unknown> = {}) => ({
    ...entorno(),
    cuerpo,
    autorizacion: `Bearer ${TOKEN_BREVO}`,
    tokenWebhook: TOKEN_BREVO,
    token: undefined,
    supabase: SB,
    ahora: AHORA,
    fetchImpl: f,
    ...extra,
  });
  /** La búsqueda del lead por email: una función RPC con el email en el cuerpo, nunca en la URL. */
  const busquedas = (f: Fetch) => llamadas(f).filter((c) => c.metodo === "POST" && RPC.test(c.url));
  const sinEmailEnUrl = (f: Fetch) => {
    for (const c of llamadas(f)) {
      expect(c.url).not.toContain("@");
      expect(c.url).not.toContain("%40");
      expect(c.url).not.toContain("ana.prueba");
    }
  };

  it("RN-19 · C8 · un rebote duro de SE saca al lead", async () => {
    const f = supabase();
    const r = await manejarEventoBrevo(baseBrevo(f, eventoSe({ event: "hard_bounce", tag: "se-e3" })));
    expect(r.status).toBe(200);

    expect(busquedas(f).length).toBeGreaterThanOrEqual(1);
    for (const b of busquedas(f)) expect(b.body).toEqual({ p_email: EMAIL });
    sinEmailEnUrl(f);
    const parches = patches(f);
    expect(parches).toHaveLength(1);
    expect(parches[0].url).toBe(`${REST}/leads?id=eq.${LEAD_ID}&correo_secuencia=eq.se&correo_estado=eq.activo`);
    expect(parches[0].body).toEqual({ correo_estado: "rebote" });
    const eventos = eventosCorreo(f);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].body).toMatchObject({ lead_id: LEAD_ID, codigo: "se-e3", tipo: "rebote" });
    expect(aHubSpot(f)).toHaveLength(0);
  });

  it("RN-19 · C9 · una marca de spam de SE retira el consentimiento", async () => {
    const f = supabase();
    const r = await manejarEventoBrevo(baseBrevo(f, eventoSe({ event: "spam", tag: "se-e3" })));
    expect(r.status).toBe(200);

    const parches = patches(f);
    expect(parches).toHaveLength(1);
    expect(parches[0].url).toBe(`${REST}/leads?id=eq.${LEAD_ID}`);
    expect(parches[0].body).toEqual({ correo_estado: "queja", consentimiento_marketing: false });
    const eventos = eventosCorreo(f);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].body).toMatchObject({ lead_id: LEAD_ID, codigo: "se-e3", tipo: "queja" });
    expect(aHubSpot(f)).toHaveLength(0);
    sinEmailEnUrl(f);
  });

  it("RN-19 · C10 · la baja avisada por Brevo separa SE de la S1", async () => {
    const f = supabase();
    const r = await manejarEventoBrevo(baseBrevo(f, eventoSe({ event: "unsubscribed", tags: ["se-e3"] })));
    expect(r.status).toBe(200);
    const parches = patches(f);
    expect(parches).toHaveLength(1);
    expect(parches[0].url).toBe(`${REST}/leads?id=eq.${LEAD_ID}`);
    expect(parches[0].body).toEqual({ correo_estado: "baja", consentimiento_marketing: false });
    const eventos = eventosCorreo(f);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].body).toMatchObject({ lead_id: LEAD_ID, codigo: "se-e3", tipo: "baja" });
    expect(aHubSpot(f)).toHaveLength(0);

    // Con la etiqueta de la S1 el camino sigue siendo HubSpot y no se llama a Supabase.
    const contacto: Props = {
      ...nuevo(),
      email: EMAIL,
      iapro_email_secuencia: "s1",
      iapro_email_estado: "activo",
      iapro_email_paso: "2",
      iapro_email_ultimo_envio: "2026-12-01T12:00:00.000Z",
      iapro_email_clics: "0",
    };
    const fS1 = hubspotLectura(contacto);
    const rS1 = await manejarEventoBrevo(
      baseBrevo(fS1, eventoSe({ event: "unsubscribed", tags: ["s1-e3"] }), { token: TOKEN }),
    );
    expect(rS1.status).toBe(200);
    expect(upserts(fS1)).toEqual([
      { email: EMAIL, iapro_email_estado: "baja", iapro_consentimiento_marketing: "false" },
    ]);
    expect(aSupabase(fS1)).toHaveLength(0);
  });

  it("RN-19 · C11 · el CRM se entera por la cola, no por la app", async () => {
    const f = supabase({ paso: 1 });
    await manejarBaja(baseBaja(f));
    expect(patches(f)).toHaveLength(1);
    expect(aSalidas(f)).toHaveLength(0);
    expect(aHubSpot(f)).toHaveLength(0);

    // Lo mismo con el spam que avisa Brevo: la copia al CRM la encola el trigger de la base.
    const fSpam = supabase();
    await manejarEventoBrevo(baseBrevo(fSpam, eventoSe({ event: "spam", tag: "se-e2" })));
    expect(patches(fSpam)).toHaveLength(1);
    expect(aSalidas(fSpam)).toHaveLength(0);
    expect(aHubSpot(fSpam)).toHaveLength(0);
  });

  it("RN-19 · C12 · sin Supabase la baja avisa y no promete nada", async () => {
    // La función: 503, sin tocar HubSpot ni la red.
    const f = supabase();
    const deps = baseBaja(f, { supabase: null });
    const r = await manejarBaja(deps);
    expect(r.status).toBe(503);
    expect(f).not.toHaveBeenCalled();
    expect(logsDe(deps.logger)).toContain(SIN_CONFIG_BAJA);

    // La ruta desde la página: 303 a la página de error de la baja, con el token para reintentar.
    const fRuta = supabase();
    vi.stubGlobal("fetch", fRuta);
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.stubEnv("N8N_HMAC_SECRET", SECRETO);
    vi.stubEnv("HUBSPOT_TOKEN", TOKEN);
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SECRET_KEY", SB.key);
    const res = await postBaja(peticionBaja());
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(`/email/baja?t=${tokenBaja}&error=1`);
    expect(fRuta).not.toHaveBeenCalled();
    const logs = error.mock.calls.map(([m]) => String(m));
    expect(logs).toContain(SIN_CONFIG_BAJA);
    for (const log of logs) {
      expect(log).not.toContain(tokenBaja);
      expect(log).not.toContain(EMAIL);
      expect(log).not.toContain(NOMBRE);
    }
    // El texto que la página muestra con `?error=1` es el literal de la Spec.
    expect(bajaCorreo.error).toBe(
      "No pudimos completar la baja. Inténtalo de nuevo en unos minutos o escríbenos a contacto@iapro.cl.",
    );
  });

  it("RN-19 · C13 · un lead de la oferta escritura no entra a la S1", async () => {
    const pendientes = (f: Fetch, extra: Record<string, unknown> = {}) => ({
      ...entorno(),
      cuerpo: "",
      firma: firmar(""),
      secreto: SECRETO,
      token: TOKEN,
      sitio: SITIO,
      supabase: SB,
      ahora: AHORA,
      fetchImpl: f,
      ...extra,
    });
    /** HubSpot trae un contacto nuevo; Supabase dice qué emails son de la oferta `escritura` (S5: una sola lectura). */
    function conAmbos(o: { escritura: string[]; supabase?: number }) {
      let busquedasHubSpot = 0;
      return vi.fn<typeof fetch>(async (url, init) => {
        const u = String(url);
        if (u.startsWith(SB.url)) {
          if (o.supabase) return new Response("{}", { status: o.supabase });
          const lee = (init?.method ?? "GET") === "GET" && u.includes("oferta=eq.escritura");
          return json(lee ? o.escritura.map((email) => ({ email })) : []);
        }
        if (u === URL_SEARCH) {
          const lote = busquedasHubSpot++ === 0 ? [nuevo()] : [];
          return json({ results: lote.map((p) => ({ properties: p })) });
        }
        return new Response("{}", { status: 200 });
      });
    }
    const correos = (r: { body: Record<string, unknown> }) =>
      (r.body.correos as Array<{ correo: string }>).map((c) => c.correo);

    const f = conAmbos({ escritura: ["ana@empresa-prueba.cl"] });
    const r = await manejarPendientesEmail(pendientes(f));
    expect(r.status).toBe(200);
    expect(correos(r)).toEqual([]);
    expect(upserts(f)).toHaveLength(0);
    // La lectura de la oferta se hizo una sola vez, con los emails en el cuerpo de la respuesta y no en la URL.
    const lecturas = aSupabase(f).filter((c) => c.metodo === "GET");
    expect(lecturas).toHaveLength(1);
    expect(lecturas[0].url).toContain("oferta=eq.escritura");
    for (const c of aSupabase(f)) {
      expect(c.url).not.toContain("@");
      expect(c.url).not.toContain("%40");
    }

    // Gemelo de presencia: con oferta `diagnostico` (Supabase no lo lista) sí devuelve `s1-e1`.
    const fDiag = conAmbos({ escritura: [] });
    const rDiag = await manejarPendientesEmail(pendientes(fDiag));
    expect(correos(rDiag)).toEqual(["s1-e1"]);
    expect(aSupabase(fDiag).some((c) => c.metodo === "GET" && c.url.includes("oferta=eq.escritura"))).toBe(true);

    // Con Supabase sin configurar la S1 se comporta como hoy y lo deja en el log.
    const fSin = conAmbos({ escritura: ["ana@empresa-prueba.cl"] });
    const deps = pendientes(fSin, { supabase: null });
    const rSin = await manejarPendientesEmail(deps);
    expect(correos(rSin)).toEqual(["s1-e1"]);
    expect(aSupabase(fSin)).toHaveLength(0);
    expect(logsDe(deps.logger)).toContain('{"evento":"email_sin_supabase","ruta":"/api/email/pendientes"}');

    // S5: si Supabase no responde, nadie se queda sin avanzar: la S1 sigue como hoy.
    const fCaido = conAmbos({ escritura: ["ana@empresa-prueba.cl"], supabase: 500 });
    const rCaido = await manejarPendientesEmail(pendientes(fCaido));
    expect(rCaido.status).toBe(200);
    expect(correos(rCaido)).toEqual(["s1-e1"]);
  });
});

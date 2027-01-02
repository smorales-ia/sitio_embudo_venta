import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as postBaja } from "@/app/api/email/baja/route";
import { publico } from "@/config/publico";
import { codigoBoletin, codigoCorreoS2 } from "@/content/email-campana";
import { bajaCorreo } from "@/content/landing";
import { agendaDeOferta, rutaGracias } from "@/lib/calendly";
import { codigoCorreoS3 } from "@/lib/correos/secuencia-diagnostico";
import { codigoCorreoDelEvento, codigoSeDelEvento } from "@/lib/correos/secuencia-escritura";
import {
  bearerValido,
  leadDelToken,
  manejarBaja,
  manejarEventoBrevo,
} from "@/lib/email/rutas";
import { firmarToken } from "@/lib/email/token";

const SECRETO = "prueba-prueba-prueba";
const TOKEN = "pat-prueba";
const TOKEN_BREVO = "brevo-prueba-prueba";
const SITIO = "https://sitio-prueba.cl";
// Martes 1 de diciembre de 2026, 11:00 en Chile.
const AHORA = new Date("2026-12-01T14:00:00Z");
const HORA = 3_600_000;
const URL_UPSERT = "https://api.hubapi.com/crm/v3/objects/contacts/batch/upsert";

type Props = Record<string, string | undefined>;

const json = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status });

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

// ---------------------------------------------------------------------------------------------
// RF-61 · RF-36 y RF-37 con la S1 en Supabase: ningún evento lee ni escribe en HubSpot
// ---------------------------------------------------------------------------------------------
const SB_S1 = { url: "https://abcdefghijklmnopqrst.supabase.co", key: "sb_secret_x" };
const UUID_S1 = "00000000-0000-4000-8000-000000000001";
const EMAIL_S1 = "ana@empresa-prueba.cl";
const REST_S1 = `${SB_S1.url}/rest/v1`;
const RPC_S1 = `${REST_S1}/rpc/lead_correo_por_email`;

type FetchSimulado = ReturnType<typeof vi.fn<typeof fetch>>;

const llamadasS1 = (f: FetchSimulado) =>
  f.mock.calls.map(([u, init]) => ({
    url: String(u),
    metodo: init?.method ?? "GET",
    body: init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined,
  }));
const parchesS1 = (f: FetchSimulado) =>
  llamadasS1(f).filter((c) => c.metodo === "PATCH" && c.url.startsWith(`${REST_S1}/leads`));
const eventosS1 = (f: FetchSimulado) =>
  llamadasS1(f).filter((c) => c.metodo === "POST" && c.url.startsWith(`${REST_S1}/correo_eventos`));
const busquedasS1 = (f: FetchSimulado) => llamadasS1(f).filter((c) => c.metodo === "POST" && c.url === RPC_S1);
const aHubSpotS1 = (f: FetchSimulado) => llamadasS1(f).filter((c) => c.url.includes("api.hubapi.com"));
const sinEmailEnUrlS1 = (f: FetchSimulado) => {
  for (const c of llamadasS1(f)) {
    expect(c.url).not.toContain("@");
    expect(c.url).not.toContain("%40");
  }
};

const filaS1 = (o: Record<string, unknown> = {}) => ({
  id: UUID_S1,
  email: EMAIL_S1,
  correo_secuencia: "s1",
  correo_estado: "activo",
  correo_paso: 3,
  correo_ultimo_envio: new Date(AHORA.getTime() - 10 * 60_000).toISOString(),
  correo_ultimo_clic: null,
  correo_clics: 0,
  interes: "frio",
  ...o,
});

/**
 * Supabase simulado (RPC, lectura de `leads`, PATCH con `return=representation`) y HubSpot: `contacto` es la lectura
 * por ID (`null` = 404) y `hubspot` fuerza el estado de toda llamada a su API.
 */
function mundoS1(o: { filas?: unknown[]; contacto?: Props | null; hubspot?: number } = {}) {
  const filas = o.filas ?? [filaS1()];
  return vi.fn<typeof fetch>(async (url, init) => {
    const u = String(url);
    const metodo = init?.method ?? "GET";
    if (u.includes("api.hubapi.com")) {
      if (o.hubspot) return new Response("{}", { status: o.hubspot });
      if (metodo === "POST") return new Response("{}", { status: 200 });
      return o.contacto ? json({ properties: o.contacto }) : new Response("{}", { status: 404 });
    }
    if (u === RPC_S1 || (metodo === "GET" && u.startsWith(`${REST_S1}/leads`))) return json(filas);
    if (metodo === "PATCH") return json(filas);
    return new Response(null, { status: metodo === "POST" ? 201 : 204 });
  });
}

describe("RF-36 · POST /api/email/brevo con la S1 en Supabase", () => {
  const evento = (extra: Record<string, unknown>) =>
    JSON.stringify({ email: EMAIL_S1, ts_event: AHORA.getTime() / 1000, ...extra });
  const base = (fetchImpl: typeof fetch, cuerpo: string, extra: Record<string, unknown> = {}) => ({
    ...entorno(),
    cuerpo,
    autorizacion: `Bearer ${TOKEN_BREVO}`,
    tokenWebhook: TOKEN_BREVO,
    token: TOKEN,
    supabase: SB_S1,
    ahora: AHORA,
    fetchImpl,
    ...extra,
  });

  it("sin token de webhook responde 503 y con un Bearer distinto, 401", async () => {
    const f = mundoS1();
    const c = evento({ event: "click", tags: ["s1-e2"] });
    expect((await manejarEventoBrevo(base(f, c, { tokenWebhook: undefined }))).status).toBe(503);
    expect((await manejarEventoBrevo(base(f, c, { autorizacion: "Bearer otro" }))).status).toBe(401);
    expect((await manejarEventoBrevo(base(f, c, { autorizacion: null }))).status).toBe(401);
    expect(f).not.toHaveBeenCalled();
  });

  it("compara el Bearer sin importar mayúsculas del esquema", () => {
    expect(bearerValido(`bearer ${TOKEN_BREVO}`, TOKEN_BREVO)).toBe(true);
    expect(bearerValido(TOKEN_BREVO, TOKEN_BREVO)).toBe(false);
  });

  it("C20 · un clic con etiqueta s1-e2 queda en Supabase", async () => {
    const enlace = `${SITIO}/agendar?t=x`;
    const clic = evento({ event: "click", tags: ["s1-e2"], link: enlace });

    const f = mundoS1();
    const r = await manejarEventoBrevo(base(f, clic));
    expect(r.status).toBe(200);
    const busqueda = busquedasS1(f);
    expect(busqueda).toHaveLength(1);
    expect(busqueda[0].body).toEqual({ p_email: EMAIL_S1 });
    const eventos = eventosS1(f);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].body).toEqual({
      lead_id: UUID_S1,
      codigo: "s1-e2",
      tipo: "clic",
      enlace,
      en: AHORA.toISOString(),
    });
    const parches = parchesS1(f);
    expect(parches).toHaveLength(1);
    expect(parches[0].url).toBe(`${REST_S1}/leads?id=eq.${UUID_S1}`);
    expect(parches[0].body).toEqual({
      correo_clics: 1,
      correo_ultimo_clic: AHORA.toISOString(),
      interes: "caliente",
    });
    expect(aHubSpotS1(f)).toHaveLength(0);
    sinEmailEnUrlS1(f);

    // El mismo clic 1 minuto después del envío es de un filtro de seguridad: no se escribe nada.
    const recien = mundoS1({
      filas: [filaS1({ correo_ultimo_envio: new Date(AHORA.getTime() - 60_000).toISOString() })],
    });
    expect((await manejarEventoBrevo(base(recien, clic))).status).toBe(200);
    expect(busquedasS1(recien)).toHaveLength(1);
    expect(eventosS1(recien)).toHaveLength(0);
    expect(parchesS1(recien)).toHaveLength(0);
    expect(aHubSpotS1(recien)).toHaveLength(0);
  });

  it("C21 · rebote, queja, baja y apertura de S1 quedan en Supabase", async () => {
    const enviar = async (extra: Record<string, unknown>) => {
      const f = mundoS1();
      const r = await manejarEventoBrevo(base(f, evento(extra)));
      expect(r.status).toBe(200);
      expect(aHubSpotS1(f)).toHaveLength(0);
      sinEmailEnUrlS1(f);
      return f;
    };
    const unico = (f: FetchSimulado, tipo: string) => {
      const eventos = eventosS1(f);
      expect(eventos).toHaveLength(1);
      expect(eventos[0].body).toMatchObject({ lead_id: UUID_S1, codigo: "s1-e3", tipo });
      const parches = parchesS1(f);
      expect(parches).toHaveLength(1);
      return parches[0];
    };

    const queja = unico(await enviar({ event: "spam", tags: ["s1-e3"] }), "queja");
    expect(queja.url).toBe(`${REST_S1}/leads?id=eq.${UUID_S1}`);
    expect(queja.body).toEqual({ correo_estado: "queja", consentimiento_marketing: false });

    const rebote = unico(await enviar({ event: "hard_bounce", tags: ["s1-e3"] }), "rebote");
    expect(rebote.url).toContain(`id=eq.${UUID_S1}`);
    expect(rebote.url).toContain("correo_estado=eq.activo");
    // El filtro de SE dejaría al lead de S1 sin escribir.
    expect(rebote.url).not.toContain("correo_secuencia=eq.se");
    expect(rebote.body).toEqual({ correo_estado: "rebote" });

    const baja = unico(await enviar({ event: "unsubscribed", tags: ["s1-e3"] }), "baja");
    expect(baja.body).toEqual({ correo_estado: "baja", consentimiento_marketing: false });

    const apertura = unico(await enviar({ event: "opened", tags: ["s1-e3"] }), "apertura");
    expect(apertura.url).toBe(`${REST_S1}/leads?id=eq.${UUID_S1}`);
    expect(apertura.body).toEqual({ correo_ultima_apertura: AHORA.toISOString() });

    // Sin etiqueta de ninguna secuencia: se acusa y no se llama a nada.
    const sinEtiqueta = mundoS1();
    const r = await manejarEventoBrevo(base(sinEtiqueta, evento({ event: "click", link: "https://otro.cl" })));
    expect(r.status).toBe(200);
    expect(sinEtiqueta).not.toHaveBeenCalled();
  });

  it("acusa con 200 y sin escribir lo que no usa, y acepta una lista de eventos", async () => {
    for (const nombre of ["delivered", "proxy_open"]) {
      const f = mundoS1();
      expect((await manejarEventoBrevo(base(f, evento({ event: nombre, tags: ["s1-e2"] })))).status).toBe(200);
      expect(f).not.toHaveBeenCalled();
    }
    const desconocido = mundoS1({ filas: [] });
    expect((await manejarEventoBrevo(base(desconocido, evento({ event: "click", tags: ["s1-e2"] })))).status).toBe(200);
    expect(busquedasS1(desconocido)).toHaveLength(1);
    expect(eventosS1(desconocido)).toHaveLength(0);
    expect(parchesS1(desconocido)).toHaveLength(0);

    const f = mundoS1();
    const lista = `[${evento({ event: "unique_opened", tags: ["s1-e2"] })},${evento({ event: "spam", tags: ["s1-e2"] })}]`;
    expect((await manejarEventoBrevo(base(f, lista))).status).toBe(200);
    expect(eventosS1(f).map((e) => e.body?.tipo)).toEqual(["apertura", "queja"]);
  });
});

describe("RF-37 · POST /api/email/baja con la S1 en Supabase", () => {
  const base = (fetchImpl: typeof fetch, tokenEnlace: string | null, extra: Record<string, unknown> = {}) => ({
    ...entorno(),
    tokenEnlace,
    secreto: SECRETO,
    token: TOKEN,
    supabase: SB_S1,
    fetchImpl,
    ...extra,
  });
  const viejo = firmarToken("101", "baja", SECRETO);

  it("un token inválido o de agenda responde 400 sin llamar a nada", async () => {
    const f = mundoS1();
    expect((await manejarBaja(base(f, "101.abc"))).status).toBe(400);
    expect((await manejarBaja(base(f, firmarToken("101", "agendar", SECRETO)))).status).toBe(400);
    expect((await manejarBaja(base(f, null))).status).toBe(400);
    expect(f).not.toHaveBeenCalled();
  });

  it("C22 · RF-37: baja con el token de un correo nuevo", async () => {
    const f = mundoS1();
    const r = await manejarBaja(base(f, firmarToken(UUID_S1, "baja", SECRETO)));
    expect(r.status).toBe(200);
    const parches = parchesS1(f);
    expect(parches).toHaveLength(1);
    expect(parches[0].url).toBe(`${REST_S1}/leads?id=eq.${UUID_S1}`);
    expect(parches[0].body).toEqual({ correo_estado: "baja", consentimiento_marketing: false });
    const eventos = eventosS1(f);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].body).toEqual({ lead_id: UUID_S1, codigo: "s1-e3", tipo: "baja" });
    expect(aHubSpotS1(f)).toHaveLength(0);
  });

  it("C23 · RF-37: baja con el token de un correo viejo", async () => {
    // (a) con lead en Supabase: se lee solo el email del contacto y la baja queda en el lead.
    const f = mundoS1({ contacto: { email: EMAIL_S1 } });
    expect((await manejarBaja(base(f, viejo))).status).toBe(200);
    const [lectura] = aHubSpotS1(f);
    expect(lectura.metodo).toBe("GET");
    expect(lectura.url).toContain("/crm/v3/objects/contacts/101?");
    expect(new URL(lectura.url).searchParams.get("properties")).toBe("email");
    expect(aHubSpotS1(f)).toHaveLength(1);
    expect(busquedasS1(f)).toHaveLength(1);
    expect(busquedasS1(f)[0].body).toEqual({ p_email: EMAIL_S1 });
    const parches = parchesS1(f);
    expect(parches).toHaveLength(1);
    expect(parches[0].url).toContain(`id=eq.${UUID_S1}`);
    expect(parches[0].body).toEqual({ correo_estado: "baja", consentimiento_marketing: false });
    sinEmailEnUrlS1(f);

    // (b) sin lead en Supabase: solo el consentimiento, en el CRM.
    const sinLead = mundoS1({ filas: [], contacto: { email: EMAIL_S1 } });
    expect((await manejarBaja(base(sinLead, viejo))).status).toBe(200);
    expect(busquedasS1(sinLead)).toHaveLength(1);
    expect(upserts(sinLead)).toEqual([{ email: EMAIL_S1, iapro_consentimiento_marketing: "false" }]);
    expect(parchesS1(sinLead)).toHaveLength(0);

    // (c) HubSpot caído: 502 para reintentar.
    const caido = mundoS1({ hubspot: 503 });
    expect((await manejarBaja(base(caido, viejo))).status).toBe(502);
    expect(aHubSpotS1(caido).length).toBeGreaterThan(0);
    expect(parchesS1(caido)).toHaveLength(0);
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
   * devuelve `[{ correo_secuencia, correo_paso }]` (lo que `Prefer: return=representation` entrega); las demás escrituras responden bien.
   */
  function supabase(o: { filas?: unknown[]; paso?: number | null; patch?: number } = {}) {
    return vi.fn<typeof fetch>(async (url, init) => {
      const u = String(url);
      const metodo = init?.method ?? "GET";
      if (RPC.test(u) || (metodo === "GET" && u.includes("/rest/v1/leads"))) return json(o.filas ?? [filaLead()]);
      if (metodo === "PATCH") {
        if (o.patch) return new Response("{}", { status: o.patch });
        return json([{ correo_secuencia: "se", correo_paso: o.paso === undefined ? 1 : o.paso }]);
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
    const componente = readFileSync("src/components/funnel/AgendaCorreo.tsx", "utf8").replace(/\r\n/g, "\n");
    expect(componente).toContain("agendaDeOferta(");
    expect(componente).toContain("rutaGracias(");
    expect(componente).not.toContain('router.push("/gracias")');
    const pagina = readFileSync("src/app/agendar/page.tsx", "utf8").replace(/\r\n/g, "\n");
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

  it("RN-19 · C10 · la baja avisada por Brevo saca de SE", async () => {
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
});

// ---------------------------------------------------------------------------------------------
// RF-97 · los eventos de Brevo de S2, S3 y S4 se miden en Supabase igual que los de S1 y SE
// ---------------------------------------------------------------------------------------------
describe("RF-97 · medición de S2, S3 y S4 en el webhook de Brevo", () => {
  const UUID = "00000000-0000-4000-8000-000000000097";
  const EMAIL = "persona@empresa-prueba.cl";
  const URL_LEAD = `${REST_S1}/leads?id=eq.${UUID}`;
  const AGENDAR = `${SITIO}/agendar?t=x`;
  const BAJA = { correo_estado: "baja", consentimiento_marketing: false };
  const QUEJA = { correo_estado: "queja", consentimiento_marketing: false };

  const lead = (o: Record<string, unknown> = {}) => filaS1({ id: UUID, email: EMAIL, correo_secuencia: "s3", ...o });
  const mundo = (o: Record<string, unknown> = {}) => mundoS1({ filas: [lead(o)] });
  const cuerpo = (extra: Record<string, unknown>) =>
    JSON.stringify({ email: EMAIL, ts_event: AHORA.getTime() / 1000, ...extra });

  async function enviar(f: FetchSimulado, extra: Record<string, unknown>) {
    const deps = {
      ...entorno(),
      cuerpo: cuerpo(extra),
      autorizacion: `Bearer ${TOKEN_BREVO}`,
      tokenWebhook: TOKEN_BREVO,
      token: TOKEN,
      supabase: SB_S1,
      ahora: AHORA,
      fetchImpl: f,
    };
    const r = await manejarEventoBrevo(deps);
    return { r, deps };
  }

  const decodificadas = (f: FetchSimulado) => parchesS1(f).map((p) => ({ ...p, url: decodeURIComponent(p.url) }));

  /** Ningún evento de estas secuencias toca el CRM ni lleva el email en una URL. */
  const sinCrmNiEmail = (f: FetchSimulado) => {
    expect(aHubSpotS1(f)).toHaveLength(0);
    sinEmailEnUrlS1(f);
  };

  it("RF-97 · C1 · un evento de `s2-e1` deja su fila en `correo_eventos`", async () => {
    const f = mundo({ correo_secuencia: "s2" });
    const { r } = await enviar(f, { event: "click", tags: ["s2-e1"], link: AGENDAR });
    expect(r.status).toBe(200);

    expect(busquedasS1(f)).toHaveLength(1);
    expect(busquedasS1(f)[0].body).toEqual({ p_email: EMAIL });
    expect(eventosS1(f)).toHaveLength(1);
    expect(eventosS1(f)[0].body).toEqual({
      lead_id: UUID,
      codigo: "s2-e1",
      tipo: "clic",
      enlace: AGENDAR,
      en: AHORA.toISOString(),
    });
    const parches = decodificadas(f);
    expect(parches).toHaveLength(1);
    expect(parches[0].url).toBe(URL_LEAD);
    expect(parches[0].body).toEqual({
      correo_clics: 1,
      correo_ultimo_clic: AHORA.toISOString(),
      interes: "caliente",
    });
    sinCrmNiEmail(f);
  });

  it("RF-97 · C2 · la baja de un correo de S3 retira el consentimiento de marketing", async () => {
    for (const codigo of ["s3-e1", "s3-c1", "s3-invita"]) {
      const f = mundo();
      const { r } = await enviar(f, { event: "unsubscribed", tags: [codigo] });
      expect(r.status, codigo).toBe(200);
      expect(eventosS1(f), codigo).toHaveLength(1);
      expect(eventosS1(f)[0].body).toMatchObject({ lead_id: UUID, codigo, tipo: "baja" });
      const parches = decodificadas(f);
      expect(parches, codigo).toHaveLength(1);
      expect(parches[0].url).toBe(URL_LEAD);
      expect(parches[0].body).toEqual(BAJA);
      sinCrmNiEmail(f);
    }
  });

  it("RF-97 · C3 · una queja de S2 o del boletín retira el consentimiento", async () => {
    for (const [secuencia, codigo] of [
      ["s2", "s2-e2"],
      ["s4", "boletin-2027-01"],
    ]) {
      const f = mundo({ correo_secuencia: secuencia });
      const { r } = await enviar(f, { event: "spam", tags: [codigo] });
      expect(r.status, codigo).toBe(200);
      expect(eventosS1(f), codigo).toHaveLength(1);
      expect(eventosS1(f)[0].body).toMatchObject({ lead_id: UUID, codigo, tipo: "queja" });
      const parches = decodificadas(f);
      expect(parches, codigo).toHaveLength(1);
      expect(parches[0].url).toBe(URL_LEAD);
      expect(parches[0].body).toEqual(QUEJA);
      sinCrmNiEmail(f);
    }
  });

  it("RF-97 · C4 · el rebote duro saca a quien sigue en su segmento sin estado de salida", async () => {
    const rebotar = async (secuencia: string, estado: string | null, codigo: string) => {
      const f = mundo({ correo_secuencia: secuencia, correo_estado: estado });
      const { r } = await enviar(f, { event: "hard_bounce", tags: [codigo] });
      expect(r.status, codigo).toBe(200);
      expect(eventosS1(f), codigo).toHaveLength(1);
      expect(eventosS1(f)[0].body).toMatchObject({ lead_id: UUID, codigo, tipo: "rebote" });
      const parches = decodificadas(f);
      expect(parches, codigo).toHaveLength(1);
      expect(parches[0].body).toEqual({ correo_estado: "rebote" });
      expect(parches[0].url).toContain(`id=eq.${UUID}`);
      sinCrmNiEmail(f);
      return parches[0].url;
    };

    for (const [secuencia, estado, codigo] of [
      ["s2", "terminado", "s2-e2"],
      ["s3", null, "s3-e1"],
      ["s3", "pausado", "s3-c1"],
      ["s4", "activo", "boletin-2027-01"],
    ] as const) {
      const url = await rebotar(secuencia, estado, codigo);
      expect(url, codigo).toContain(`correo_secuencia=eq.${secuencia}`);
      expect(url, codigo).toContain("or=(correo_estado.is.null,correo_estado.not.in.(baja,rebote,queja,convertido))");
      expect(url, codigo).not.toContain("correo_estado=eq.activo");
    }

    // S1 y SE siguen como hoy.
    for (const [secuencia, codigo] of [
      ["s1", "s1-e2"],
      ["se", "se-e2"],
    ]) {
      const url = await rebotar(secuencia, "activo", codigo);
      expect(url, codigo).toContain(`correo_secuencia=eq.${secuencia}`);
      expect(url, codigo).toContain("correo_estado=eq.activo");
      expect(url, codigo).not.toContain("or=");
    }
  });

  it("RF-97 · C5 · la apertura de S2, S3 y S4 queda como la de S1", async () => {
    for (const [secuencia, codigo] of [
      ["s3", "s3-e2"],
      ["s2", "s2-e1"],
      ["s4", "boletin-2027-01"],
    ]) {
      const f = mundo({ correo_secuencia: secuencia });
      const { r } = await enviar(f, { event: "opened", tags: [codigo] });
      expect(r.status, codigo).toBe(200);
      expect(eventosS1(f), codigo).toHaveLength(1);
      expect(eventosS1(f)[0].body).toMatchObject({ lead_id: UUID, codigo, tipo: "apertura" });
      // Un solo PATCH y sin `correo_clics` ni `interes`.
      const parches = decodificadas(f);
      expect(parches, codigo).toHaveLength(1);
      expect(parches[0].url).toBe(URL_LEAD);
      expect(parches[0].body).toEqual({ correo_ultima_apertura: AHORA.toISOString() });
      sinCrmNiEmail(f);
    }
  });

  it("RF-97 · C6 · un clic de S3 a menos de 2 minutos no cuenta", async () => {
    const f = mundo({ correo_ultimo_envio: new Date(AHORA.getTime() - 60_000).toISOString() });
    const { r } = await enviar(f, { event: "click", tags: ["s3-e1"], link: AGENDAR });
    expect(r.status).toBe(200);
    expect(busquedasS1(f)).toHaveLength(1);
    expect(eventosS1(f)).toHaveLength(0);
    expect(parchesS1(f)).toHaveLength(0);
  });

  it("RF-97 · C7 · los códigos `s3-e<n>` y `s4-e<n>` de la Spec también se miden", async () => {
    const clic = mundo({ correo_secuencia: "s4" });
    const enlace = `${SITIO}/blog`;
    expect((await enviar(clic, { event: "click", tags: ["s4-e1"], link: enlace })).r.status).toBe(200);
    expect(eventosS1(clic)).toHaveLength(1);
    expect(eventosS1(clic)[0].body).toMatchObject({ lead_id: UUID, codigo: "s4-e1", tipo: "clic", enlace });
    expect(parchesS1(clic)).toHaveLength(1);
    expect(parchesS1(clic)[0].body).toEqual({
      correo_clics: 1,
      correo_ultimo_clic: AHORA.toISOString(),
      interes: "tibio",
    });

    const rebote = mundo({ correo_secuencia: "s4" });
    expect((await enviar(rebote, { event: "hard_bounce", tag: "s3-e1" })).r.status).toBe(200);
    const parches = decodificadas(rebote);
    expect(parches).toHaveLength(1);
    expect(parches[0].url).toContain("correo_secuencia=eq.s3");
    expect(parches[0].body).toEqual({ correo_estado: "rebote" });
  });

  it("RF-97 · C8 · todo código que sale por la cola se reconoce en el webhook", () => {
    const codigos = [
      ...[1, 2, 3, 4, 5, 6, 7].map((n) => `s1-e${n}`),
      ...[1, 2, 3, 4, 5].map((n) => `se-e${n}`),
      ...[1, 2, 3].map(codigoCorreoS2),
      "s3-e1",
      "s3-e12",
      "s3-c1",
      "s3-c12",
      "s3-invita",
      "s4-e1",
      "boletin-2027-01",
      "boletin-2027-12",
      // Los que arman de verdad S3 y S4 (bloques 2 y 3).
      codigoCorreoS3(1),
      codigoCorreoS3(30),
      codigoBoletin(AHORA),
      codigoBoletin(new Date("2027-10-15T15:00:00Z")),
    ];
    for (const codigo of codigos) {
      expect(codigoCorreoDelEvento({ tags: [codigo] }), codigo).toBe(codigo);
      expect(codigoCorreoDelEvento({ tag: JSON.stringify([codigo]) }), codigo).toBe(codigo);
    }
  });

  it("RF-97 · C9 · una etiqueta desconocida se sigue acusando sin escribir", async () => {
    for (const etiqueta of ["aviso-asistencia", "s5-e1", "boletin", "boletin-2027-13", "s3-x"]) {
      for (const event of ["click", "spam"]) {
        const f = mundo();
        const { r } = await enviar(f, { event, tags: [etiqueta], link: AGENDAR });
        expect(r.status, `${event} ${etiqueta}`).toBe(200);
        expect(f, `${event} ${etiqueta}`).not.toHaveBeenCalled();
      }
    }
    expect(codigoSeDelEvento({ tags: ["s2-e1"] })).toBeNull();

    // Gemelo de presencia: con una etiqueta medida, el mismo mundo sí escribe.
    const conocida = mundo();
    await enviar(conocida, { event: "spam", tags: ["s3-e1"] });
    expect(eventosS1(conocida)).toHaveLength(1);
  });

  it("RF-97 · C10 · Supabase caído con un evento de S3 responde 502", async () => {
    const f = vi.fn<typeof fetch>(async () => new Response("{}", { status: 503 }));
    const { r, deps } = await enviar(f, { event: "spam", tags: ["s3-e1"], link: AGENDAR });
    expect(r.status).toBe(502);
    expect(f).toHaveBeenCalled();
    expect(parchesS1(f)).toHaveLength(0);
    const logs = deps.logger.error.mock.calls.map(([m]) => String(m));
    expect(logs.map((l) => JSON.parse(l) as Record<string, unknown>)).toContainEqual(
      expect.objectContaining({ evento: "email_supabase_fallido", ruta: "/api/email/brevo" }),
    );
    for (const log of logs) {
      expect(log).not.toContain(EMAIL);
      expect(log).not.toContain(AGENDAR);
    }
  });

  it("RF-97 · C11 · la baja del pie de S2, S3 y S4 queda con el código de su segmento", async () => {
    for (const [secuencia, paso, codigo] of [
      ["s3", 2, "s3"],
      ["s2", null, "s2"],
      ["s4", null, "s4"],
      // S1 y SE quedan como hoy.
      ["s1", 3, "s1-e3"],
      ["se", 2, "se-e2"],
    ] as const) {
      const f = mundo({ correo_secuencia: secuencia, correo_paso: paso });
      const r = await manejarBaja({
        ...entorno(),
        tokenEnlace: firmarToken(UUID, "baja", SECRETO),
        secreto: SECRETO,
        token: TOKEN,
        supabase: SB_S1,
        fetchImpl: f,
      });
      expect(r.status, secuencia).toBe(200);
      const parches = decodificadas(f);
      expect(parches, secuencia).toHaveLength(1);
      expect(parches[0].url).toBe(URL_LEAD);
      expect(parches[0].body).toEqual(BAJA);
      expect(eventosS1(f), secuencia).toHaveLength(1);
      expect(eventosS1(f)[0].body).toEqual({ lead_id: UUID, codigo, tipo: "baja" });
      sinCrmNiEmail(f);
    }
  });
});

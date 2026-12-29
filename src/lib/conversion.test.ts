import { createHmac, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { publico } from "@/config/publico";
import { manejarConversion, TOLERANCIA_CONVERSION_S } from "@/lib/conversion";
import { firmarToken } from "@/lib/email/token";

// RF-55 y RN-21 · POST /api/conversion. Todo con fetch, sleep, reloj y logger simulados: nunca red real.
// Los secretos se generan en cada corrida y los datos son inventados.
const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => {
  try {
    return readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");
  } catch {
    return ""; // aún no existe: cada criterio falla por su aserción
  }
};

const SECRETO = randomBytes(24).toString("hex");
const SECRETO_TOKEN = randomBytes(24).toString("hex");
const OTRO_SECRETO = randomBytes(24).toString("hex");
const AHORA = new Date("2026-12-22T15:00:00.000Z");
const SB = { url: "https://abcdefghijklmnopqrst.supabase.co", key: "sb_secret_x" };
const L = "00000000-0000-4000-8000-000000000055";
const EMAIL = "cliente.prueba@ejemplo.cl";
const PRIVACIDAD = "2026-12-22T14:58:00.000Z";
const TOKEN = firmarToken(L, "saas", SECRETO_TOKEN);
const TOKEN_AGENDAR = firmarToken(L, "agendar", SECRETO_TOKEN);
const TOKEN_AJENO = firmarToken(L, "saas", OTRO_SECRETO);

const BASE = { saas: "escritura", evento: "cuenta_creada", idExterno: "cuenta-prueba-1", email: EMAIL };
const json = (o: Record<string, unknown> = {}) => JSON.stringify({ ...BASE, ...o });

function firmar(cuerpo: string, haceS = 0, secreto = SECRETO) {
  const t = Math.floor(AHORA.getTime() / 1000) - haceS;
  return `t=${t},v1=${createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex")}`;
}

const sinEspera = vi.fn(async () => {});
const loggerSimulado = () => ({ log: vi.fn(), error: vi.fn() });
type Logger = ReturnType<typeof loggerSimulado>;
const textoLogs = (l: Logger) => [...l.log.mock.calls, ...l.error.mock.calls].map((c) => c.map(String).join(" ")).join("\n");
const eventos = (calls: unknown[][]) => calls.map((c) => JSON.parse(String(c[0])) as Record<string, unknown>);
const errores = (l: Logger, nombre: string) => eventos(l.error.mock.calls).filter((e) => e.evento === nombre);
const registros = (l: Logger, nombre: string) =>
  eventos([...l.log.mock.calls, ...l.error.mock.calls]).filter((e) => e.evento === nombre);

interface Simulado {
  /** Filas que ya hay en `conversiones` para la búsqueda. */
  conversiones?: unknown[];
  /** Respuesta de `rpc/lead_por_email`. */
  porEmail?: unknown[];
  /** Fila que devuelve el GET a `leads` por id. */
  fila?: Record<string, unknown>;
  /** Estado HTTP forzado para una llamada (por defecto, la respuesta normal). */
  falla?: (url: string, metodo: string) => number | null;
}

const filaLead = (etapa_venta: string | null, crm_negocio_id: string | null = "9001") => ({
  id: L,
  etapa_venta,
  crm_negocio_id,
});

const responder = (datos: unknown, status = 200) => new Response(JSON.stringify(datos), { status });

function supabaseSimulado(o: Simulado = {}) {
  const fila = o.fila ?? filaLead("demo_hecha");
  return vi.fn<typeof fetch>(async (url, init) => {
    const u = String(url);
    const metodo = init?.method ?? "GET";
    const forzado = o.falla?.(u, metodo);
    if (forzado) return responder({}, forzado);
    if (metodo === "PATCH") return new Response(null, { status: 204 });
    if (u.includes("/rest/v1/rpc/lead_por_email")) {
      return responder(o.porEmail ?? [{ id: fila.id, oferta: "escritura", etapa_venta: fila.etapa_venta }]);
    }
    if (metodo === "GET" && u.includes("/rest/v1/conversiones?")) return responder(o.conversiones ?? []);
    if (metodo === "GET" && u.includes("/rest/v1/leads?")) return responder([fila]);
    if (metodo === "POST" && /\/rest\/v1\/leads(\?|$)/.test(u)) return responder([{ id: L }], 201);
    if (metodo === "POST") return new Response(null, { status: 201 });
    return responder([]);
  });
}
type F = ReturnType<typeof supabaseSimulado>;

const todas = (f: F) =>
  f.mock.calls.map(([url, init]) => ({
    url: String(url),
    metodo: init?.method ?? "GET",
    body: init?.body === undefined ? "" : String(init.body),
    prefer: new Headers(init?.headers).get("Prefer") ?? "",
  }));
const cuerpoDe = (c: { body: string }) => JSON.parse(c.body) as Record<string, unknown>;
const escrituras = (f: F) => todas(f).filter((c) => c.metodo !== "GET");
const parches = (f: F) => todas(f).filter((c) => c.metodo === "PATCH").map((c) => ({ ...c, json: cuerpoDe(c) }));
const posts = (f: F, ruta: string) =>
  todas(f)
    .filter((c) => c.metodo === "POST" && c.url.split("?")[0] === `${new URL(c.url).origin}/rest/v1/${ruta}`)
    .map((c) => ({ ...c, json: cuerpoDe(c) }));
const salidas = (f: F) => posts(f, "salidas");
const conversiones = (f: F) => posts(f, "conversiones");
const parchesDeEtapa = (f: F) => parches(f).filter((p) => "etapa_venta" in p.json);
const parchesDeSecuencia = (f: F) => parches(f).filter((p) => "correo_estado" in p.json);

const URL_LEAD = `${SB.url}/rest/v1/leads?id=eq.${L}`;
const URL_SE = `${URL_LEAD}&correo_secuencia=eq.se&correo_estado=eq.activo`;
const HASTA_DEMO = "or=(etapa_venta.is.null,etapa_venta.in.(lead,calificado,demo_agendada,demo_hecha))";

interface Extra {
  cuerpo?: string;
  firma?: string | null;
  secreto?: string | undefined;
  secretoToken?: string | undefined;
  supabase?: typeof SB | null;
}

/** Registro de todos los loggers de la prueba en curso: se barren al terminar (C21: nunca datos ni secretos en un log). */
const loggers: Logger[] = [];

async function convertir(fetchImpl: F, extra: Extra = {}) {
  const logger = loggerSimulado();
  loggers.push(logger);
  const cuerpo = extra.cuerpo ?? json();
  const r = await manejarConversion({
    cuerpo,
    firma: "firma" in extra ? extra.firma : firmar(cuerpo),
    secreto: "secreto" in extra ? extra.secreto : SECRETO,
    secretoToken: "secretoToken" in extra ? extra.secretoToken : SECRETO_TOKEN,
    supabase: "supabase" in extra ? extra.supabase : SB,
    ahora: AHORA,
    fetchImpl,
    sleep: sinEspera,
    logger,
  });
  return { r, logger };
}

afterEach(() => {
  const logs = loggers.splice(0).map(textoLogs).join("\n");
  for (const dato of [EMAIL, "ana@empresa-prueba.cl", TOKEN, TOKEN_AGENDAR, TOKEN_AJENO, SECRETO, SECRETO_TOKEN, SB.key]) {
    expect(logs).not.toContain(dato);
  }
});

const OK = { status: 200, body: { ok: true } };

/** Escenario de C9: cuenta creada de un lead en `demo_hecha` con negocio, encontrado por su token. */
const escenarioC9 = (o: Simulado = {}) => ({ f: supabaseSimulado(o), extra: { cuerpo: json({ token: TOKEN }) } });
/** Escenario de C11: plan contratado de un lead en `prueba`, encontrado por email. */
const escenarioC11 = () => ({
  f: supabaseSimulado({ fila: filaLead("prueba") }),
  extra: { cuerpo: json({ evento: "plan_contratado", plan: "mensual" }) },
});
/** Escenario de C13: cuenta cancelada de un lead en `prueba`. */
const escenarioC13 = () => ({
  f: supabaseSimulado({ fila: filaLead("prueba") }),
  extra: { cuerpo: json({ evento: "cuenta_cancelada" }) },
});

describe("RF-55 · POST /api/conversion", () => {
  it("RF-55 · C1 · 503 sin secreto", async () => {
    const f = supabaseSimulado();
    const { r, logger } = await convertir(f, { secreto: undefined, firma: firmar(json()) });

    expect(r).toEqual({ status: 503, body: { ok: false } });
    expect(f).not.toHaveBeenCalled();
    expect(errores(logger, "conversion_sin_config")).toEqual([
      expect.objectContaining({ falta: "CONVERSION_HMAC_SECRET" }),
    ]);
  });

  it("RF-55 · C2 · 401 sin firma", async () => {
    const casos: Extra[] = [
      { firma: null },
      { firma: firmar(json(), 0, OTRO_SECRETO) },
      { cuerpo: json().replace("cuenta-prueba-1", "cuenta-prueba-2"), firma: firmar(json()) },
    ];
    for (const extra of casos) {
      const f = supabaseSimulado();
      const { r } = await convertir(f, extra);
      expect(r).toEqual({ status: 401, body: { ok: false } });
      expect(f).not.toHaveBeenCalled();
    }
  });

  it("RF-55 · C3 · tolerancia de 5 minutos solo en la conversión", async () => {
    const dentro = supabaseSimulado();
    const a = await convertir(dentro, { firma: firmar(json(), 290) });
    expect(a.r).toEqual(OK);
    expect(dentro).toHaveBeenCalled();

    const fuera = supabaseSimulado();
    const b = await convertir(fuera, { firma: firmar(json(), 301) });
    expect(b.r).toEqual({ status: 401, body: { ok: false } });
    expect(fuera).not.toHaveBeenCalled();

    expect(TOLERANCIA_CONVERSION_S).toBe(300);
  });

  it("RF-55 · C5 · 503 sin Supabase", async () => {
    const f = supabaseSimulado();
    const { r, logger } = await convertir(f, { supabase: null });

    expect(r).toEqual({ status: 503, body: { ok: false } });
    expect(f).not.toHaveBeenCalled();
    expect(errores(logger, "conversion_sin_config")).toEqual([expect.objectContaining({ falta: "supabase" })]);
  });

  it("RF-55 · C6 · 400 con un cuerpo que no es JSON", async () => {
    const f = supabaseSimulado();
    const { r } = await convertir(f, { cuerpo: "no es json" });

    expect(r).toEqual({ status: 400, body: { ok: false } });
    expect(f).not.toHaveBeenCalled();
  });

  it("RF-55 · C7 · un cuerpo desconocido se acusa con 200 sin escribir", async () => {
    const sinEmail: Record<string, string> = { ...BASE };
    delete sinEmail.email;
    const cuerpos: Array<Record<string, string>> = [
      { ...BASE, evento: "cuenta_suspendida" },
      { ...BASE, saas: "diagnostico" },
      { ...BASE, saas: "otro" },
      sinEmail,
    ];
    for (const cuerpo of cuerpos) {
      const f = supabaseSimulado();
      const { r, logger } = await convertir(f, { cuerpo: JSON.stringify(cuerpo) });

      expect(r).toEqual(OK);
      expect(f).not.toHaveBeenCalled();
      expect(registros(logger, "conversion_ignorada")).toHaveLength(1);
      for (const valor of Object.values(cuerpo)) expect(textoLogs(logger)).not.toContain(valor);
    }
  });

  it("RF-55 · C8 · repetido no duplica", async () => {
    const f = supabaseSimulado({ conversiones: [{ id: 1 }] });
    const { r } = await convertir(f);

    expect(r).toEqual(OK);
    const busquedas = todas(f).filter((c) => c.url.startsWith(`${SB.url}/rest/v1/conversiones?`));
    expect(busquedas).toHaveLength(1);
    for (const filtro of ["saas=eq.escritura", "evento=eq.cuenta_creada", "id_externo=eq.cuenta-prueba-1"]) {
      expect(busquedas[0].url).toContain(filtro);
    }
    expect(escrituras(f)).toHaveLength(0);
  });

  it("RF-55 · C9 · cuenta creada → prueba (lead por token)", async () => {
    const { f, extra } = escenarioC9();
    const { r } = await convertir(f, extra);

    expect(r).toEqual(OK);
    expect(todas(f).filter((c) => c.url.includes("rpc/lead_por_email"))).toHaveLength(0);
    const lecturas = todas(f).filter((c) => c.metodo === "GET" && c.url.startsWith(`${SB.url}/rest/v1/leads?`));
    expect(lecturas).toHaveLength(1);
    expect(lecturas[0].url).toContain(`id=eq.${L}`);
    expect(lecturas[0].url).toContain("crm_negocio_id");

    const etapa = parchesDeEtapa(f);
    expect(etapa).toHaveLength(1);
    expect(etapa[0].url).toBe(`${URL_LEAD}&${HASTA_DEMO}`);
    expect(etapa[0].json.etapa_venta).toBe("prueba");
    expect(parches(f)).toHaveLength(2); // la etapa y la salida de la secuencia
    for (const p of parches(f)) {
      for (const columna of ["oferta", "consentimiento_marketing", "privacidad_aceptada_en"]) {
        expect(p.json).not.toHaveProperty(columna);
      }
    }
  });

  it("RF-55 · C10 · token inválido o sin secreto busca por email", async () => {
    const casos: Extra[] = [
      { cuerpo: json({ token: TOKEN_AGENDAR }) },
      { cuerpo: json({ token: TOKEN_AJENO }) },
      { cuerpo: json({ token: TOKEN }), secretoToken: undefined },
    ];
    for (const extra of casos) {
      const f = supabaseSimulado();
      const { r } = await convertir(f, extra);
      expect(r).toEqual(OK);

      const orden = todas(f);
      const rpc = orden.findIndex((c) => c.url === `${SB.url}/rest/v1/rpc/lead_por_email`);
      expect(rpc).toBeGreaterThanOrEqual(0);
      expect(orden[rpc].metodo).toBe("POST");
      expect(cuerpoDe(orden[rpc])).toEqual({ p_email: EMAIL });
      const lectura = orden.findIndex((c) => c.metodo === "GET" && c.url.startsWith(`${SB.url}/rest/v1/leads?`));
      expect(lectura).toBeGreaterThan(rpc);
      expect(orden[lectura].url).toContain(`id=eq.${L}`);
      expect(orden[lectura].url).toContain("crm_negocio_id");

      const etapa = parchesDeEtapa(f);
      expect(etapa).toHaveLength(1);
      expect(etapa[0].url).toBe(`${URL_LEAD}&${HASTA_DEMO}`);
      expect(etapa[0].json.etapa_venta).toBe("prueba");
      for (const c of orden) {
        expect(c.url).not.toContain("cliente.prueba");
        expect(c.url).not.toContain("%40");
      }
    }
  });

  it("RF-55 · C11 · plan contratado → cliente", async () => {
    const { f, extra } = escenarioC11();
    const { r } = await convertir(f, extra);

    expect(r).toEqual(OK);
    const etapa = parchesDeEtapa(f);
    expect(etapa).toHaveLength(1);
    expect(etapa[0].url).toBe(
      `${URL_LEAD}&or=(etapa_venta.is.null,etapa_venta.in.(lead,calificado,demo_agendada,demo_hecha,prueba))`,
    );
    expect(etapa[0].json.etapa_venta).toBe("cliente");
    const plan = parches(f).filter((p) => p.json.saas_plan === "mensual");
    expect(plan).toHaveLength(1);
    expect(plan[0].url.startsWith(URL_LEAD)).toBe(true);
  });

  it("RF-55 · C12 · un plan nuevo de un cliente guarda el plan sin mover etapa", async () => {
    const f = supabaseSimulado({ fila: filaLead("cliente") });
    const { r } = await convertir(f, {
      cuerpo: json({ evento: "plan_contratado", idExterno: "pago-prueba-2", plan: "anual" }),
    });

    expect(r).toEqual(OK);
    const plan = parches(f).filter((p) => p.json.saas_plan === "anual");
    expect(plan).toHaveLength(1);
    expect(plan[0].url.startsWith(URL_LEAD)).toBe(true);
    expect(parchesDeEtapa(f)).toHaveLength(0);
    expect(salidas(f)).toHaveLength(0);
  });

  it("RF-55 · C13 · cuenta cancelada → perdido", async () => {
    const { f, extra } = escenarioC13();
    const { r } = await convertir(f, extra);

    expect(r).toEqual(OK);
    expect(parches(f)).toHaveLength(1);
    expect(parches(f)[0].url).toBe(`${URL_LEAD}&etapa_venta=not.eq.perdido`);
    expect(parches(f)[0].json.etapa_venta).toBe("perdido");
    expect(parchesDeSecuencia(f)).toHaveLength(0);
  });

  it("RF-55 · C14 · una cuenta creada no retrocede a un cliente", async () => {
    const f = supabaseSimulado({ fila: filaLead("cliente", null) });
    const { r } = await convertir(f, { cuerpo: json({ idExterno: "cuenta-prueba-9" }) });

    expect(r).toEqual(OK);
    expect(parchesDeEtapa(f)).toHaveLength(0);
    expect(salidas(f)).toHaveLength(0);
    expect(conversiones(f)).toHaveLength(1);
    expect(conversiones(f)[0].json).toMatchObject({ id_externo: "cuenta-prueba-9", evento: "cuenta_creada" });
  });

  it("RF-55 · C15 · con negocio, el cambio de etapa encola moverlo", async () => {
    const casos = [
      { ...escenarioC9(), etapa: "prueba" },
      { ...escenarioC13(), etapa: "perdido" },
    ];
    for (const { f, extra, etapa } of casos) {
      await convertir(f, extra);

      const s = salidas(f);
      expect(s).toHaveLength(1);
      expect(s[0].url).toBe(`${SB.url}/rest/v1/salidas?on_conflict=clave`);
      expect(s[0].prefer).toContain("resolution=ignore-duplicates");
      expect(s[0].json).toEqual({
        destino: "crm",
        tipo: "mover_negocio",
        clave: `mover_negocio:${L}:${etapa}`,
        carga: { etapa },
        lead_id: L,
      });
    }
  });

  it("RF-55 · C16 · sin negocio, la cuenta o el plan lo crean en su etapa", async () => {
    const casos = [
      { evento: "cuenta_creada", etapa: "prueba", creaNegocio: true },
      { evento: "plan_contratado", etapa: "cliente", creaNegocio: true },
      { evento: "cuenta_cancelada", etapa: "perdido", creaNegocio: false },
    ];
    for (const { evento, etapa, creaNegocio } of casos) {
      const f = supabaseSimulado({ fila: filaLead("calificado", null) });
      const { r } = await convertir(f, { cuerpo: json({ evento }) });

      expect(r).toEqual(OK);
      expect(parchesDeEtapa(f).map((p) => p.json.etapa_venta)).toEqual([etapa]);
      const s = salidas(f);
      expect(s).toHaveLength(creaNegocio ? 1 : 0);
      if (creaNegocio) {
        expect(s[0].url).toBe(`${SB.url}/rest/v1/salidas?on_conflict=clave`);
        expect(s[0].prefer).toContain("resolution=ignore-duplicates");
        expect(s[0].json).toEqual({
          destino: "crm",
          tipo: "negocio",
          clave: `negocio:${L}`,
          carga: { etapa },
          lead_id: L,
        });
      }
    }
  });

  it("RF-55 · C17 · detiene la secuencia", async () => {
    for (const { f, extra } of [escenarioC9(), escenarioC11()]) {
      await convertir(f, extra);

      const se = parchesDeSecuencia(f);
      expect(se).toHaveLength(1);
      expect(se[0].url).toBe(URL_SE);
      expect(se[0].json).toEqual({ correo_estado: "convertido" });
    }

    const { f, extra } = escenarioC13();
    await convertir(f, extra);
    expect(parches(f)).toHaveLength(1); // el de la etapa
    expect(parches(f).filter((p) => p.url.includes("correo_secuencia"))).toHaveLength(0);
  });

  it("RF-55 · C18 · la conversión queda registrada al final", async () => {
    const { f, extra } = escenarioC11();
    await convertir(f, extra);

    expect(conversiones(f)).toHaveLength(1);
    const ultima = todas(f).at(-1)!;
    expect(ultima.metodo).toBe("POST");
    expect(ultima.url).toBe(`${SB.url}/rest/v1/conversiones?on_conflict=saas,evento,id_externo`);
    expect(ultima.prefer).toContain("resolution=ignore-duplicates");
    expect(ultima.prefer).not.toContain("merge-duplicates");
    expect(cuerpoDe(ultima)).toEqual({
      saas: "escritura",
      evento: "plan_contratado",
      id_externo: "cuenta-prueba-1",
      email: EMAIL,
      plan: "mensual",
    });
  });

  it("RF-55 · C19 · crea el lead si no existe", async () => {
    const casos = [
      { evento: "cuenta_creada", etapa: "prueba", creaNegocio: true },
      { evento: "cuenta_cancelada", etapa: "perdido", creaNegocio: false },
    ];
    for (const { evento, etapa, creaNegocio } of casos) {
      const f = supabaseSimulado({ porEmail: [] });
      const { r } = await convertir(f, { cuerpo: json({ evento, privacidadAceptadaEn: PRIVACIDAD }) });

      expect(r).toEqual(OK);
      const altas = posts(f, "leads");
      expect(altas).toHaveLength(1);
      expect(altas[0].prefer).toContain("return=representation");
      expect(altas[0].json).toMatchObject({
        email: EMAIL,
        oferta: "escritura",
        consentimiento_marketing: false,
        privacidad_aceptada_en: PRIVACIDAD,
        etapa_venta: etapa,
      });
      const s = salidas(f);
      expect(s).toHaveLength(creaNegocio ? 1 : 0);
      if (creaNegocio) {
        expect(s[0].url).toBe(`${SB.url}/rest/v1/salidas?on_conflict=clave`);
        expect(s[0].json).toEqual({
          destino: "crm",
          tipo: "negocio",
          clave: `negocio:${L}`,
          carga: { etapa },
          lead_id: L,
        });
      }
      expect(conversiones(f)).toHaveLength(1);
      expect(todas(f).at(-1)!.url).toContain("/rest/v1/conversiones?");
    }
  });

  it("RF-55 · C20 · sin privacidad aceptada no se guarda nada", async () => {
    const f = supabaseSimulado({ porEmail: [] });
    const { r, logger } = await convertir(f);

    expect(r).toEqual({ status: 422, body: { ok: false } });
    // La única llamada que no es GET es la búsqueda por email, que no escribe.
    expect(escrituras(f).map((c) => c.url)).toEqual([`${SB.url}/rest/v1/rpc/lead_por_email`]);
    expect(registros(logger, "conversion_sin_privacidad")).toHaveLength(1);
    expect(textoLogs(logger)).not.toContain(EMAIL);
  });

  it("RF-55 · C21 · Supabase caído responde 502 sin datos en el log", async () => {
    const sinBusqueda = supabaseSimulado({ falla: (u) => (u.includes("rpc/lead_por_email") ? 500 : null) });
    const a = await convertir(sinBusqueda);
    expect(a.r).toEqual({ status: 502, body: { ok: false } });
    expect(errores(a.logger, "conversion_supabase_fallido").length).toBeGreaterThan(0);
    expect(sinBusqueda.mock.calls.filter(([u]) => String(u).includes("rpc/lead_por_email"))).toHaveLength(2);
    expect(conversiones(sinBusqueda)).toHaveLength(0);

    const { f, extra } = escenarioC9({
      falla: (u, metodo) => (metodo === "POST" && u.includes("/rest/v1/conversiones") ? 500 : null),
    });
    const b = await convertir(f, extra);
    expect(b.r).toEqual({ status: 502, body: { ok: false } });
    expect(errores(b.logger, "conversion_supabase_fallido").length).toBeGreaterThan(0);
    expect(conversiones(f)).toHaveLength(2); // el intento y su reintento
    for (const dato of [EMAIL, TOKEN, SECRETO, SECRETO_TOKEN]) {
      expect(textoLogs(a.logger) + textoLogs(b.logger)).not.toContain(dato);
    }
  });

  // S5 de la spec y RN-16: el SaaS reintenta tras un 502 y el segundo intento completa lo que faltó.
  const fallaLaCola = (u: string, metodo: string) =>
    metodo === "POST" && u.includes("/rest/v1/salidas?") ? 500 : null;

  it("RF-55 · S5 · si la cola falla, la etapa no se escribe y el reintento encola mover el negocio", async () => {
    const caido = escenarioC9({ falla: fallaLaCola });
    const a = await convertir(caido.f, caido.extra);

    expect(a.r).toEqual({ status: 502, body: { ok: false } });
    expect(salidas(caido.f)).toHaveLength(2); // el intento y su reintento
    expect(parchesDeEtapa(caido.f)).toHaveLength(0);
    expect(conversiones(caido.f)).toHaveLength(0);

    const { f, extra } = escenarioC9();
    const b = await convertir(f, extra);

    expect(b.r).toEqual(OK);
    expect(salidas(f)).toHaveLength(1);
    expect(salidas(f)[0].json).toMatchObject({ tipo: "mover_negocio", clave: `mover_negocio:${L}:prueba`, lead_id: L });
    expect(parchesDeEtapa(f).map((p) => p.json.etapa_venta)).toEqual(["prueba"]);
    expect(conversiones(f)).toHaveLength(1);
  });

  it("RF-55 · S5 · el reintento de un lead recién creado, ya en su etapa y sin negocio, lo encola", async () => {
    const extra = { cuerpo: json({ privacidadAceptadaEn: PRIVACIDAD }) };
    const caido = supabaseSimulado({ porEmail: [], falla: fallaLaCola });
    const a = await convertir(caido, extra);

    expect(a.r).toEqual({ status: 502, body: { ok: false } });
    expect(posts(caido, "leads")).toHaveLength(1); // el lead alcanzó a crearse
    expect(conversiones(caido)).toHaveLength(0);

    const f = supabaseSimulado({ fila: filaLead("prueba", null) });
    const b = await convertir(f, extra);

    expect(b.r).toEqual(OK);
    expect(posts(f, "leads")).toHaveLength(0);
    expect(salidas(f)).toHaveLength(1);
    expect(salidas(f)[0].url).toBe(`${SB.url}/rest/v1/salidas?on_conflict=clave`);
    expect(salidas(f)[0].json).toEqual({
      destino: "crm",
      tipo: "negocio",
      clave: `negocio:${L}`,
      carga: { etapa: "prueba" },
      lead_id: L,
    });
    expect(parchesDeEtapa(f)).toHaveLength(0);
    expect(conversiones(f)).toHaveLength(1);
  });

  it("RF-55 · C22 · el historial y la copia al CRM quedan a los triggers y la ruta es delgada", async () => {
    const casos: Array<{ f: F; extra: Extra }> = [
      escenarioC9(),
      escenarioC13(),
      { f: supabaseSimulado({ fila: filaLead("calificado", null) }), extra: {} },
      { f: supabaseSimulado({ porEmail: [] }), extra: { cuerpo: json({ privacidadAceptadaEn: PRIVACIDAD }) } },
    ];
    for (const { f, extra } of casos) {
      await convertir(f, extra);
      expect(salidas(f)).toHaveLength(1);
      expect(salidas(f)[0].json.tipo).not.toBe("upsert_contacto");
      for (const c of todas(f)) expect(c.url).not.toContain("/rest/v1/lead_eventos");
    }

    const ruta = leer("src/app/api/conversion/route.ts");
    for (const pieza of [
      "request.text()",
      "x-iapro-firma",
      "CONVERSION_HMAC_SECRET",
      "N8N_HMAC_SECRET",
      "leerConfigSupabase",
    ]) {
      expect(ruta).toContain(pieza);
    }
    expect(ruta).not.toContain("export const runtime");
  });
});

describe("RN-21 · el embudo no cobra, no crea cuentas y no le pasa datos personales al SaaS", () => {
  const SB21 = { url: "https://supabase.ejemplo.cl", key: "sb_secret_x" };
  const L21 = "11111111-1111-4111-8111-111111111111";
  const LEAD = {
    id: L21,
    oferta: "escritura",
    etapa_venta: "demo_hecha",
    email: "ana@empresa-prueba.cl",
    nombre: "Ana Prueba",
    empresa: "Notaría Prueba",
    telefono: "+56 9 1111 1111",
  };
  const limpio = { saas: "escritura", evento: "cuenta_creada", idExterno: "cuenta-prueba-1", email: LEAD.email };
  const conPago = { ...limpio, password: "Clave-Prueba-123", tarjeta: "4111 1111 1111 1111", cvv: "987" };
  const simulado = () => supabaseSimulado({ porEmail: [LEAD], fila: LEAD });
  const llamar = (f: F, cuerpo: Record<string, string>, extra: Extra = {}) =>
    convertir(f, { cuerpo: JSON.stringify(cuerpo), supabase: SB21, ...extra });

  it("RN-21 · C2 · sin cobro ni contraseñas en el código", () => {
    for (const ruta of ["src/lib/enlaces-saas.ts", "src/lib/conversion.ts"]) {
      const texto = leer(ruta);
      expect(texto, ruta).not.toBe("");
      expect(texto, ruta).not.toMatch(/mercadopago|tarjeta|password/i);
    }
  });

  it("RN-21 · C3 · no guarda contraseñas ni datos de pago", async () => {
    const referencia = await llamar(simulado(), limpio);
    const f = simulado();
    const { r, logger } = await llamar(f, conPago);

    expect(r.status).toBe(referencia.r.status);
    expect(salidas(f)).toHaveLength(1);
    expect(conversiones(f)).toHaveLength(1);
    expect(conversiones(f)[0].url.startsWith(`${SB21.url}/rest/v1/conversiones`)).toBe(true);
    for (const clave of Object.keys(conversiones(f)[0].json)) {
      expect(["saas", "evento", "id_externo", "email", "plan", "recibido_en"]).toContain(clave);
    }
    const enviado = todas(f)
      .map((c) => `${c.url} ${c.body}`)
      .join("\n");
    for (const dato of [
      "password",
      "tarjeta",
      "cvv",
      "Clave-Prueba-123",
      "4111 1111 1111 1111",
      "4111111111111111",
    ]) {
      expect(enviado).not.toContain(dato);
      expect(textoLogs(logger)).not.toContain(dato);
    }
  });

  it("RN-21 · C4 · el embudo solo recibe: no llama al SaaS ni a un medio de pago", async () => {
    expect(new URL(publico.saasEscrituraUrl).host).toBe("juridico.iapro.cl");
    const casos = [
      { ...limpio, idExterno: "cuenta-prueba-1" },
      { ...limpio, evento: "plan_contratado", idExterno: "pago-prueba-1", plan: "plan-prueba" },
      { ...limpio, evento: "cuenta_cancelada", idExterno: "baja-prueba-1" },
    ];
    for (const cuerpo of casos) {
      const f = simulado();
      const { r } = await llamar(f, cuerpo);

      expect(r).toEqual(OK);
      expect(f).toHaveBeenCalled();
      for (const c of todas(f)) {
        expect(c.url.startsWith(`${SB21.url}/`)).toBe(true);
        expect(new URL(c.url).host).not.toContain("mercadopago");
      }
    }
  });

  it("RN-21 · C5 · la respuesta no le devuelve al SaaS datos del lead", async () => {
    const { r } = await llamar(simulado(), limpio);

    expect(r.status).toBe(200);
    const respuesta = JSON.stringify(r.body);
    for (const dato of ["Ana Prueba", "Notaría Prueba", "+56 9 1111 1111", "911111111", LEAD.email]) {
      expect(respuesta).not.toContain(dato);
    }
  });

  it("RN-21 · C6 · sin secreto no recibe nada del SaaS", async () => {
    const f = simulado();
    const { r, logger } = await llamar(f, conPago, { secreto: undefined, firma: firmar(JSON.stringify(conPago)) });

    expect(r).toEqual({ status: 503, body: { ok: false } });
    expect(f).not.toHaveBeenCalled();
    for (const dato of [LEAD.email, "Clave-Prueba-123", "4111 1111 1111 1111", "cuenta-prueba-1"]) {
      expect(textoLogs(logger)).not.toContain(dato);
    }
  });
});

import { createHmac } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { calcularPendientes, manejarEnviado, manejarPendientes } from "@/lib/recordatorios";

const SECRETO = "prueba-prueba-prueba";
const TOKEN = "pat-prueba";
const AHORA = new Date("2026-12-01T16:00:00Z");
const URL_UPSERT = "https://api.hubapi.com/crm/v3/objects/contacts/batch/upsert";
const RUTA_PENDIENTES = "/api/recordatorios/pendientes";
const RUTA_ENVIADO = "/api/recordatorios/enviado";

function firmar(cuerpo: string, secreto = SECRETO, t = Math.floor(AHORA.getTime() / 1000)) {
  const v1 = createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex");
  return `t=${t},v1=${v1}`;
}

type Props = Record<string, string | undefined>;

const ENLACE = "https://meet.google.com/aaa-bbbb-ccc";
const REPROGRAMAR = "https://calendly.com/reschedulings/AAAA";

function contacto(letra: string, inicio: string, reservada: string | undefined, extra: Props = {}): Props {
  return {
    email: `${letra}@empresa-prueba.cl`,
    firstname: "Ana",
    iapro_cita_estado: "agendada",
    iapro_cita_inicio: inicio,
    iapro_cita_reservada: reservada,
    iapro_cita_enlace: ENLACE,
    iapro_cita_reprogramar: REPROGRAMAR,
    iapro_recordatorio_24h: "",
    iapro_recordatorio_1h: "",
    ...extra,
  };
}

const A = () => contacto("a", "2026-12-02T12:00:00.000Z", "2026-11-30T15:00:00.000Z");
const B = () => contacto("b", "2026-12-02T12:00:00.000Z", "2026-12-01T13:00:00.000Z");
const C = () => contacto("c", "2026-12-01T18:00:00.000Z", "2026-11-28T12:00:00.000Z");
const D = () => contacto("d", "2026-12-01T16:30:00.000Z", "2026-11-28T12:00:00.000Z");
const E = () => contacto("e", "2026-12-01T15:55:00.000Z", "2026-11-28T12:00:00.000Z");
const F = () => contacto("f", "2026-12-01T16:50:00.000Z", "2026-12-01T15:50:00.000Z");
const G = () => contacto("g", "2026-12-02T17:00:00.000Z", "2026-11-28T12:00:00.000Z");

const resumen = (r: Array<{ contacto: Props; tipo: string }>) =>
  r.map((x) => [x.contacto.email, x.tipo]).sort();

function entorno(extra: Record<string, unknown> = {}) {
  const logger = { log: vi.fn(), error: vi.fn() };
  const sleep = vi.fn(async () => {});
  return { logger, sleep, base: { secreto: SECRETO, token: TOKEN, sleep, ahora: AHORA, logger, ...extra } };
}

const lineasLog = (logger: { log: { mock: { calls: unknown[][] } }; error: { mock: { calls: unknown[][] } } }) =>
  [...logger.log.mock.calls, ...logger.error.mock.calls].map((c) => String(c[0]));

const json = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status });

const busqueda = (...contactos: Props[]) =>
  json({ results: contactos.map((p, i) => ({ id: String(i), properties: p })) });

function fetchPendientes(...respuestas: Array<Props[] | number>) {
  const fn = vi.fn<typeof fetch>();
  for (const r of respuestas) {
    if (typeof r === "number") fn.mockResolvedValueOnce(new Response("{}", { status: r }));
    else fn.mockResolvedValueOnce(busqueda(...r));
  }
  return fn;
}

/** HubSpot para `enviado`: GET devuelve la lectura, POST es el upsert. */
function fetchEnviado(lectura: Response | (() => Response), upsert = 200) {
  return vi.fn<typeof fetch>(async (_url, init) => {
    if (init?.method === "POST") return new Response("{}", { status: upsert });
    return typeof lectura === "function" ? lectura() : lectura.clone();
  });
}

const upserts = (fetchImpl: ReturnType<typeof fetchEnviado>) =>
  fetchImpl.mock.calls.filter(([, init]) => init?.method === "POST");

const CUERPO_ENVIADO = JSON.stringify({ email: "ana@empresa-prueba.cl", tipo: "24h" });

describe("rutas de recordatorios para n8n", () => {
  it("C9 · sin secretos responde 503", async () => {
    const pend = entorno({ secreto: undefined });
    const fetchP = vi.fn<typeof fetch>();
    const rp = await manejarPendientes({ ...pend.base, firma: firmar(""), fetchImpl: fetchP });
    expect(rp.status).toBe(503);
    expect(rp.body).toEqual({ ok: false });
    expect(JSON.stringify(rp.body)).not.toMatch(/N8N|SECRET/i);
    expect(fetchP).not.toHaveBeenCalled();
    const lp = lineasLog(pend.logger).find((l) => l.includes('"evento":"recordatorios_sin_config"'));
    expect(JSON.parse(lp as string).ruta).toBe(RUTA_PENDIENTES);

    const env = entorno({ secreto: undefined });
    const fetchE = vi.fn<typeof fetch>();
    const re = await manejarEnviado({
      ...env.base,
      cuerpo: CUERPO_ENVIADO,
      firma: firmar(CUERPO_ENVIADO),
      fetchImpl: fetchE,
    });
    expect(re.status).toBe(503);
    expect(re.body).toEqual({ ok: false });
    expect(JSON.stringify(re.body)).not.toMatch(/N8N|SECRET/i);
    expect(fetchE).not.toHaveBeenCalled();
    const le = lineasLog(env.logger).find((l) => l.includes('"evento":"recordatorios_sin_config"'));
    expect(JSON.parse(le as string).ruta).toBe(RUTA_ENVIADO);
  });

  it("C10 · firma de n8n inválida (401)", async () => {
    const t = Math.floor(AHORA.getTime() / 1000);
    const firmasPendientes = [firmar("", "otro-secreto"), undefined, firmar("", SECRETO, t - 181)];
    for (const firma of firmasPendientes) {
      const { base } = entorno();
      const fetchImpl = vi.fn<typeof fetch>();
      const r = await manejarPendientes({ ...base, firma, fetchImpl });
      expect(r.status).toBe(401);
      expect(r.body).toEqual({ ok: false });
      expect(fetchImpl).not.toHaveBeenCalled();
    }
    const firmasEnviado = [
      firmar(CUERPO_ENVIADO, "otro-secreto"),
      undefined,
      firmar(CUERPO_ENVIADO, SECRETO, t - 181),
    ];
    for (const firma of firmasEnviado) {
      const { base } = entorno();
      const fetchImpl = vi.fn<typeof fetch>();
      const r = await manejarEnviado({ ...base, cuerpo: CUERPO_ENVIADO, firma, fetchImpl });
      expect(r.status).toBe(401);
      expect(r.body).toEqual({ ok: false });
      expect(fetchImpl).not.toHaveBeenCalled();
    }
  });

  it("C11 · búsqueda de citas en HubSpot", async () => {
    const pagina1 = json({ results: [], paging: { next: { after: "100" } } });
    const pagina2 = json({ results: [] });
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValueOnce(pagina1).mockResolvedValueOnce(pagina2);
    const { base } = entorno();
    await manejarPendientes({ ...base, firma: firmar(""), fetchImpl });

    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const cuerpos = fetchImpl.mock.calls.map(([url, init]) => {
      expect(String(url).endsWith("/crm/v3/objects/contacts/search")).toBe(true);
      expect(init?.method).toBe("POST");
      expect((init?.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);
      return JSON.parse(init?.body as string);
    });
    for (const cuerpo of cuerpos) {
      const filtros = cuerpo.filterGroups.flatMap((g: { filters: unknown[] }) => g.filters) as Array<
        Record<string, unknown>
      >;
      const estado = filtros.find((f) => f.propertyName === "iapro_cita_estado");
      expect(estado).toMatchObject({ operator: "EQ" });
      expect(String(estado?.value)).toBe("agendada");
      const inicio = filtros.find((f) => f.propertyName === "iapro_cita_inicio");
      expect(inicio).toMatchObject({ operator: "BETWEEN" });
      expect(String(inicio?.value)).toBe("1796140800000");
      expect(String(inicio?.highValue)).toBe("1796227200000");
      expect(cuerpo.properties).toEqual(
        expect.arrayContaining([
          "email",
          "firstname",
          "iapro_cita_inicio",
          "iapro_cita_reservada",
          "iapro_cita_enlace",
          "iapro_cita_reprogramar",
          "iapro_recordatorio_24h",
          "iapro_recordatorio_1h",
        ]),
      );
      expect(cuerpo.properties).not.toContain("iapro_consentimiento_marketing");
    }
    expect(cuerpos[0].after).toBeUndefined();
    expect(String(cuerpos[1].after)).toBe("100");
  });

  it("C12 · ventanas de RN-06 y RN-07", () => {
    const r = calcularPendientes([A(), B(), C(), D(), E(), F(), G()], AHORA);
    expect(resumen(r)).toEqual(
      [
        ["a@empresa-prueba.cl", "24h"],
        ["d@empresa-prueba.cl", "1h"],
        ["f@empresa-prueba.cl", "1h"],
      ].sort(),
    );
  });

  it("C13 · no repite lo ya enviado", () => {
    const a = { ...A(), iapro_recordatorio_24h: "2026-12-01T15:50:00.000Z" };
    const d = { ...D(), iapro_recordatorio_1h: "2026-12-01T15:40:00.000Z" };
    expect(calcularPendientes([a, d], AHORA)).toEqual([]);
    // gemelo de presencia: sin marcas sí tocan
    expect(calcularPendientes([A(), D()], AHORA)).toHaveLength(2);
  });

  it("C14 · ignora canceladas", () => {
    const a = { ...A(), iapro_cita_estado: "cancelada" };
    const d = { ...D(), iapro_cita_estado: "cancelada" };
    expect(calcularPendientes([a, d], AHORA)).toEqual([]);
    expect(calcularPendientes([A(), D()], AHORA)).toHaveLength(2);
  });

  it("C15 · no depende del consentimiento de marketing", () => {
    const a = { ...A(), iapro_consentimiento_marketing: "false" };
    const r = calcularPendientes([a], AHORA);
    expect(r).toHaveLength(1);
    expect(r[0].tipo).toBe("24h");
  });

  it("C16 · respuesta y plantilla de 24 h", async () => {
    const fetchImpl = fetchPendientes([{ ...A(), email: "ana@empresa-prueba.cl" }]);
    const { base } = entorno();
    const r = await manejarPendientes({ ...base, firma: firmar(""), fetchImpl });

    expect(r.status).toBe(200);
    const { recordatorios } = r.body as { recordatorios: Array<Record<string, string>> };
    expect(recordatorios).toHaveLength(1);
    const [rec] = recordatorios;
    expect(rec).toMatchObject({
      email: "ana@empresa-prueba.cl",
      nombre: "Ana",
      tipo: "24h",
      inicio: "2026-12-02T09:00:00-03:00",
      enlace: ENLACE,
      reprogramar: REPROGRAMAR,
      asunto: "Mañana es tu diagnóstico con iapro (09:00 hrs)",
    });
    expect(rec.cuerpo.split("\n")[0]).toContain("Ana");
    expect(rec.cuerpo).toContain("2 de diciembre");
    expect(rec.cuerpo).toContain("09:00");
    expect(rec.cuerpo).toContain(ENLACE);
    expect(rec.cuerpo).toContain(
      "Para aprovechar los 30 minutos, piensa en 1 o 2 tareas repetitivas que hoy te quitan tiempo",
    );
    expect(rec.cuerpo).toMatch(/¿No puedes\? Elige otra hora aquí\W*https:\/\/calendly\.com\/reschedulings\/AAAA/);
  });

  it("C17 · plantilla de 1 h", async () => {
    const fetchImpl = fetchPendientes([D()]);
    const { base } = entorno();
    const r = await manejarPendientes({ ...base, firma: firmar(""), fetchImpl });

    const { recordatorios } = r.body as { recordatorios: Array<Record<string, string>> };
    expect(recordatorios).toHaveLength(1);
    const [rec] = recordatorios;
    expect(rec).toMatchObject({
      tipo: "1h",
      inicio: "2026-12-01T13:30:00-03:00",
      asunto: "En 1 hora: tu diagnóstico con iapro",
    });
    expect(rec.cuerpo.split("\n")[0]).toContain("Ana");
    expect(rec.cuerpo).toContain("Te esperamos a las 13:30 hrs");
    expect(rec.cuerpo.split("\n").some((l) => l.trim() === ENLACE)).toBe(true);
    expect(rec.cuerpo).toContain(REPROGRAMAR);
  });

  describe("C18 · hora de Chile en invierno", () => {
    const tzOriginal = process.env.TZ;
    beforeAll(() => {
      process.env.TZ = "UTC";
    });
    afterAll(() => {
      if (tzOriginal === undefined) delete process.env.TZ;
      else process.env.TZ = tzOriginal;
    });

    it("C18 · hora de Chile en invierno", async () => {
      const ahora = new Date("2026-07-14T15:00:00Z");
      const c = contacto("a", "2026-07-15T14:00:00.000Z", "2026-07-10T12:00:00.000Z");
      const fetchImpl = fetchPendientes([c]);
      const { base } = entorno({ ahora });
      const r = await manejarPendientes({ ...base, firma: firmar("", SECRETO, Math.floor(ahora.getTime() / 1000)), fetchImpl });

      const { recordatorios } = r.body as { recordatorios: Array<Record<string, string>> };
      expect(recordatorios).toHaveLength(1);
      expect(recordatorios[0]).toMatchObject({
        tipo: "24h",
        inicio: "2026-07-15T10:00:00-04:00",
        asunto: "Mañana es tu diagnóstico con iapro (10:00 hrs)",
      });
      expect(recordatorios[0].cuerpo).toContain("15 de julio");
    });
  });

  it("C19 · HubSpot no disponible en pendientes", async () => {
    // (a) sin token
    const a = entorno({ token: undefined });
    const fetchA = vi.fn<typeof fetch>();
    const ra = await manejarPendientes({ ...a.base, firma: firmar(""), fetchImpl: fetchA });
    expect(ra.status).toBe(502);
    expect(ra.body).toEqual({ ok: false });
    expect(fetchA).not.toHaveBeenCalled();
    const la = lineasLog(a.logger).find((l) => l.includes('"evento":"recordatorios_hubspot_fallido"'));
    expect(la).toBeDefined();
    expect(JSON.parse(la as string).ruta).toBe(RUTA_PENDIENTES);
    expect(la).not.toContain("@");

    // (b) 500 en los 3 intentos
    const b = entorno();
    const fetchB = fetchPendientes(500, 500, 500);
    const rb = await manejarPendientes({ ...b.base, firma: firmar(""), fetchImpl: fetchB });
    expect(rb.status).toBe(502);
    expect(rb.body).toEqual({ ok: false });
    expect(fetchB).toHaveBeenCalledTimes(3);
    const lb = lineasLog(b.logger).find((l) => l.includes('"evento":"recordatorios_hubspot_fallido"'));
    expect(lb).toBeDefined();
    expect(JSON.parse(lb as string).ruta).toBe(RUTA_PENDIENTES);
    expect(lb).not.toContain("@");
  });

  it("C20 · marca el envío una sola vez", async () => {
    // (a) marca vacía: un solo upsert
    const a = entorno();
    const fetchA = fetchEnviado(() => json({ id: "1", properties: { iapro_recordatorio_24h: "" } }));
    const ra = await manejarEnviado({ ...a.base, cuerpo: CUERPO_ENVIADO, firma: firmar(CUERPO_ENVIADO), fetchImpl: fetchA });
    expect(ra.status).toBe(200);
    expect(ra.body).toEqual({ ok: true });
    const lecturas = fetchA.mock.calls.filter(([, init]) => init?.method !== "POST");
    expect(lecturas).toHaveLength(1);
    expect(String(lecturas[0][0])).toContain("idProperty=email");
    expect(String(lecturas[0][0])).toContain(encodeURIComponent("ana@empresa-prueba.cl"));
    expect((lecturas[0][1]?.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);
    const ups = upserts(fetchA);
    expect(ups).toHaveLength(1);
    expect(ups[0][0]).toBe(URL_UPSERT);
    expect(JSON.parse(ups[0][1]?.body as string).inputs[0].properties).toEqual({
      email: "ana@empresa-prueba.cl",
      iapro_recordatorio_24h: "2026-12-01T16:00:00.000Z",
    });

    // (b) ya marcada: ningún upsert
    const b = entorno();
    const fetchB = fetchEnviado(() =>
      json({ id: "1", properties: { iapro_recordatorio_24h: "2026-12-01T15:50:00.000Z" } }),
    );
    const rb = await manejarEnviado({ ...b.base, cuerpo: CUERPO_ENVIADO, firma: firmar(CUERPO_ENVIADO), fetchImpl: fetchB });
    expect(rb.status).toBe(200);
    expect(rb.body).toEqual({ ok: true });
    expect(upserts(fetchB)).toHaveLength(0);
  });

  it("C21 · cuerpo inválido o contacto inexistente", async () => {
    for (const cuerpo of [
      JSON.stringify({ email: "ana@empresa-prueba.cl", tipo: "2h" }),
      JSON.stringify({ tipo: "1h" }),
    ]) {
      const { base } = entorno();
      const fetchImpl = vi.fn<typeof fetch>();
      const r = await manejarEnviado({ ...base, cuerpo, firma: firmar(cuerpo), fetchImpl });
      expect(r.status).toBe(400);
      expect(r.body).toEqual({ ok: false });
      expect(fetchImpl).not.toHaveBeenCalled();
    }

    const cuerpo = JSON.stringify({ email: "ana@empresa-prueba.cl", tipo: "1h" });
    const { base } = entorno();
    const fetchImpl = fetchEnviado(() => new Response("{}", { status: 404 }));
    const r = await manejarEnviado({ ...base, cuerpo, firma: firmar(cuerpo), fetchImpl });
    expect(r.status).toBe(404);
    expect(r.body).toEqual({ ok: false });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(upserts(fetchImpl)).toHaveLength(0);
  });

  it("C22 · HubSpot no disponible en enviado", async () => {
    // (a) sin token
    const a = entorno({ token: undefined });
    const fetchA = vi.fn<typeof fetch>();
    const ra = await manejarEnviado({ ...a.base, cuerpo: CUERPO_ENVIADO, firma: firmar(CUERPO_ENVIADO), fetchImpl: fetchA });
    expect(ra.status).toBe(502);
    expect(ra.body).toEqual({ ok: false });
    expect(fetchA).not.toHaveBeenCalled();
    const la = lineasLog(a.logger).find((l) => l.includes('"evento":"recordatorios_hubspot_fallido"'));
    expect(la).toBeDefined();
    expect(JSON.parse(la as string).ruta).toBe(RUTA_ENVIADO);
    expect(la).not.toContain("@");

    // (b) la lectura responde 500 en los 3 intentos
    const b = entorno();
    const fetchB = fetchEnviado(() => new Response("{}", { status: 500 }));
    const rb = await manejarEnviado({ ...b.base, cuerpo: CUERPO_ENVIADO, firma: firmar(CUERPO_ENVIADO), fetchImpl: fetchB });
    expect(rb.status).toBe(502);
    expect(rb.body).toEqual({ ok: false });
    expect(fetchB).toHaveBeenCalledTimes(3);
    expect(upserts(fetchB)).toHaveLength(0);
    const lb = lineasLog(b.logger).find((l) => l.includes('"evento":"recordatorios_hubspot_fallido"'));
    expect(lb).toBeDefined();
    expect(JSON.parse(lb as string).ruta).toBe(RUTA_ENVIADO);
    expect(lb).not.toContain("@");
  });
});

// ---------------------------------------------------------------------------------------------
// RF-48 · los recordatorios de una cita de la oferta `escritura` salen con los textos de la oferta
// ---------------------------------------------------------------------------------------------
const SUPA_R = { url: "https://proyecto-prueba.supabase.co", key: "clave-prueba" };

/** HubSpot devuelve los contactos; Supabase responde `citas` con `filas` (o con un estado de error). */
function fetchOferta(contactos: Props[], citas: unknown[] | number) {
  return vi.fn<typeof fetch>(async (url) => {
    const u = String(url);
    if (u.includes(".supabase.co")) {
      return typeof citas === "number" ? new Response("{}", { status: citas }) : json(citas);
    }
    return busqueda(...contactos);
  });
}

const urlsSupabase = (f: ReturnType<typeof fetchOferta>) =>
  f.mock.calls.map(([u]) => String(u)).filter((u) => u.includes(".supabase.co"));

const contactoEscritura = (inicio: string) => contacto("a", inicio, "2026-11-30T15:00:00.000Z");
const citaDe = (email: string) => [{ leads: { email } }];

/**
 * Los textos de hoy cambiados a la regla del diseño §12.6: «demo» por «diagnóstico», el nombre de la oferta en vez
 * de «de automatización con IA», y «Ten a mano una operación tuya.» en reemplazo de la línea de las tareas
 * repetitivas (si no está, como en el de 1 h, antes del enlace para reprogramar o de la firma).
 */
function esperadoEscritura(cuerpoHoy: string) {
  const demo = cuerpoHoy
    .replaceAll("diagnóstico", "demo")
    .replaceAll("de automatización con IA", "de Escritura en un clic");
  const linea = "Ten a mano una operación tuya.";
  const repetitivas = "Para aprovechar los 30 minutos, piensa en 1 o 2 tareas repetitivas que hoy te quitan tiempo.";
  if (demo.includes(repetitivas)) return demo.replace(repetitivas, linea);
  const ancla = demo.includes("¿No puedes?") ? "¿No puedes?" : "Equipo iapro";
  const i = demo.indexOf(ancla);
  return `${demo.slice(0, i)}${linea}\n\n${demo.slice(i)}`;
}

describe("RF-48 · recordatorios de la oferta escritura", () => {
  it("RF-48 · C17 · el recordatorio de 24 h de escritura usa sus textos", async () => {
    const a = contactoEscritura("2026-12-02T12:00:00.000Z");
    const fetchImpl = fetchOferta([a], citaDe(a.email as string));
    const { base } = entorno();
    const r = await manejarPendientes({ ...base, firma: firmar(""), fetchImpl, supabase: SUPA_R } as never);
    expect(r.status).toBe(200);
    const [rec] = (r.body as { recordatorios: Array<{ tipo: string; asunto: string; cuerpo: string }> }).recordatorios;
    expect(rec.tipo).toBe("24h");
    expect(rec.asunto).toBe("Mañana es tu demo con iapro (09:00 hrs)");

    // el cuerpo de hoy sale del mismo contacto sin Supabase
    const hoy = fetchOferta([a], []);
    const rh = await manejarPendientes({ ...entorno().base, firma: firmar(""), fetchImpl: hoy, supabase: SUPA_R } as never);
    const [recHoy] = (rh.body as { recordatorios: Array<{ cuerpo: string }> }).recordatorios;
    expect(rec.cuerpo).toBe(esperadoEscritura(recHoy.cuerpo));
    expect(rec.cuerpo).not.toContain("diagnóstico");
    expect(rec.cuerpo).toContain("Te recordamos tu demo de Escritura en un clic");
    expect(rec.cuerpo).toContain("Ten a mano una operación tuya.");
    expect(rec.cuerpo).not.toContain("tareas repetitivas");
    expect(rec.cuerpo).not.toContain("automatización con IA");
    expect(rec.cuerpo).not.toMatch(/[!¡{}]/);
    const i = rec.cuerpo.indexOf("Ten a mano una operación tuya.");
    expect(i).toBeLessThan(rec.cuerpo.indexOf("¿No puedes? Elige otra hora aquí:"));
  });

  it("RF-48 · C17 · sin enlace para reprogramar la línea nueva va antes de Equipo iapro", async () => {
    const a = contactoEscritura("2026-12-02T12:00:00.000Z");
    a.iapro_cita_reprogramar = "";
    const fetchImpl = fetchOferta([a], citaDe(a.email as string));
    const r = await manejarPendientes({ ...entorno().base, firma: firmar(""), fetchImpl, supabase: SUPA_R } as never);
    const [rec] = (r.body as { recordatorios: Array<{ cuerpo: string }> }).recordatorios;
    expect(rec.cuerpo).not.toContain("¿No puedes?");
    expect(rec.cuerpo.indexOf("Ten a mano una operación tuya.")).toBeGreaterThan(-1);
    expect(rec.cuerpo.indexOf("Ten a mano una operación tuya.")).toBeLessThan(rec.cuerpo.indexOf("Equipo iapro"));
  });

  it("RF-48 · C18 · el recordatorio de 1 h de escritura usa sus textos", async () => {
    const d = contactoEscritura("2026-12-01T16:30:00.000Z");
    const fetchImpl = fetchOferta([d], citaDe(d.email as string));
    const r = await manejarPendientes({ ...entorno().base, firma: firmar(""), fetchImpl, supabase: SUPA_R } as never);
    expect(r.status).toBe(200);
    const [rec] = (r.body as { recordatorios: Array<{ tipo: string; asunto: string; cuerpo: string }> }).recordatorios;
    expect(rec.tipo).toBe("1h");
    expect(rec.asunto).toBe("En 1 hora: tu demo con iapro");
    expect(rec.cuerpo).toContain("Te esperamos a las 13:30 hrs (hora de Chile) para tu demo de Escritura en un clic.");
    expect(rec.cuerpo).toContain("Ten a mano una operación tuya.");
    expect(rec.cuerpo).not.toContain("diagnóstico");
    expect(rec.cuerpo).not.toMatch(/[!¡{}]/);

    const hoy = await manejarPendientes({
      ...entorno().base,
      firma: firmar(""),
      fetchImpl: fetchOferta([d], []),
      supabase: SUPA_R,
    } as never);
    const [recHoy] = (hoy.body as { recordatorios: Array<{ cuerpo: string }> }).recordatorios;
    expect(rec.cuerpo).toBe(esperadoEscritura(recHoy.cuerpo));
  });

  it("RF-48 · C19 · sin cita de escritura salen los textos de hoy", async () => {
    const a = contactoEscritura("2026-12-02T12:00:00.000Z");
    const conVacio = await manejarPendientes({
      ...entorno().base,
      firma: firmar(""),
      fetchImpl: fetchOferta([a], []),
      supabase: SUPA_R,
    } as never);
    const [rec] = (conVacio.body as { recordatorios: Array<{ asunto: string; cuerpo: string }> }).recordatorios;
    expect(rec.asunto).toBe("Mañana es tu diagnóstico con iapro (09:00 hrs)");
    expect(rec.cuerpo).toContain("Te recordamos tu diagnóstico de automatización con IA");
    expect(rec.cuerpo).not.toContain("Ten a mano una operación tuya.");

    // la cita de escritura es de otra persona: este contacto sigue con los textos de hoy
    const otra = await manejarPendientes({
      ...entorno().base,
      firma: firmar(""),
      fetchImpl: fetchOferta([a], citaDe("otra@empresa-prueba.cl")),
      supabase: SUPA_R,
    } as never);
    const [recOtra] = (otra.body as { recordatorios: Array<{ asunto: string }> }).recordatorios;
    expect(recOtra.asunto).toBe("Mañana es tu diagnóstico con iapro (09:00 hrs)");

    const sinSupabase = fetchOferta([a], []);
    const rs = await manejarPendientes({ ...entorno().base, firma: firmar(""), fetchImpl: sinSupabase } as never);
    const [recSin] = (rs.body as { recordatorios: Array<{ asunto: string }> }).recordatorios;
    expect(recSin.asunto).toBe("Mañana es tu diagnóstico con iapro (09:00 hrs)");
    expect(urlsSupabase(sinSupabase)).toHaveLength(0);
  });

  it("RF-48 · C20 · la oferta se lee de citas sin el email en la URL", async () => {
    const a = contactoEscritura("2026-12-02T12:00:00.000Z");
    const fetchImpl = fetchOferta([a], citaDe(a.email as string));
    await manejarPendientes({ ...entorno().base, firma: firmar(""), fetchImpl, supabase: SUPA_R } as never);
    const urls = urlsSupabase(fetchImpl);
    expect(urls.length).toBeGreaterThanOrEqual(1);
    for (const u of urls) {
      expect(u).toContain("/rest/v1/citas");
      expect(u).toContain("oferta=eq.escritura");
      expect(u).toContain("estado=eq.agendada");
      expect(u).not.toContain("@");
      expect(u).not.toContain("%40");
    }

    const caido = fetchOferta([a], 500);
    const e = entorno();
    const r = await manejarPendientes({ ...e.base, firma: firmar(""), fetchImpl: caido, supabase: SUPA_R } as never);
    expect(r.status).toBe(502);
    expect(r.body).toEqual({ ok: false });
    expect(lineasLog(e.logger).some((l) => l.includes('"evento":"recordatorios_supabase_fallido"'))).toBe(true);
  });
});

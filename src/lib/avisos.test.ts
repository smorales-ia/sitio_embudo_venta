import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { encolarAvisoCancelacion, encolarAvisosReserva } from "@/lib/avisos";

// RF-48 · avisos de la demo por la cola de salida. Todo con `fetch` simulado: nunca red real ni Supabase real.

const SUPA = { url: "https://proyecto-prueba.supabase.co", key: "clave-prueba" };
const URL_SALIDAS = "https://proyecto-prueba.supabase.co/rest/v1/salidas?on_conflict=clave";
const DUENO = "dueno@ejemplo.cl";
const CRM = "https://app.hubspot.com/contacts/52065410/record/0-1/123";

const L = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "cliente.prueba@ejemplo.cl",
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

const K = {
  idExterno: "inv-1",
  inicio: "2026-12-02T12:00:00.000Z",
  enlace: "https://meet.google.com/aaa-bbbb-ccc",
  reprogramar: "https://calendly.com/reschedulings/AAAA",
};

type EntradaReserva = Parameters<typeof encolarAvisosReserva>[0];
type EntradaCancelacion = Parameters<typeof encolarAvisoCancelacion>[0];
const reservaDe = (x: unknown) => x as EntradaReserva;
const cancelacionDe = (x: unknown) => x as EntradaCancelacion;

function entorno(extra: Record<string, unknown> = {}, estado = 201) {
  const fetchImpl = vi.fn<typeof fetch>(async () => new Response("{}", { status: estado }));
  const logger = { log: vi.fn(), error: vi.fn() };
  const sleep = vi.fn(async () => {});
  const deps = { supabase: SUPA, emailDueno: DUENO, fetchImpl, sleep, logger, ...extra } as Parameters<
    typeof encolarAvisosReserva
  >[1];
  return { fetchImpl, logger, deps };
}

interface PostSalida {
  url: string;
  headers: Record<string, string>;
  fila: {
    destino: string;
    tipo: string;
    clave: string;
    lead_id: string;
    carga: { destinatario: string; asunto: string; html: string; texto: string; cabeceras?: Record<string, string> };
  };
}

function posts(fetchImpl: ReturnType<typeof entorno>["fetchImpl"]): PostSalida[] {
  return fetchImpl.mock.calls
    .filter(([url, init]) => String(url) === URL_SALIDAS && init?.method === "POST")
    .map(([url, init]) => ({
      url: String(url),
      headers: (init?.headers ?? {}) as Record<string, string>,
      fila: JSON.parse(init?.body as string),
    }));
}

const lineas = (logger: { log: { mock: { calls: unknown[][] } }; error: { mock: { calls: unknown[][] } } }) =>
  [...logger.log.mock.calls, ...logger.error.mock.calls].map((c) => String(c[0]));

const porClave = (ps: PostSalida[], clave: string) => ps.find((p) => p.fila.clave === clave);

/** Cada fragmento aparece en el texto, en el orden dado. */
function enOrden(texto: string, fragmentos: string[]) {
  let desde = 0;
  for (const f of fragmentos) {
    const i = texto.indexOf(f, desde);
    expect(i, `falta «${f}» (en orden)`).toBeGreaterThanOrEqual(0);
    desde = i + f.length;
  }
}

describe("RF-48 · avisos de la demo", () => {
  it("RF-48 · C1 · los textos de email-escritura.ts están tal cual en el diseño §12.6", async () => {
    const diseno = readFileSync(join(process.cwd(), "docs/embudo-escritura/01-diseno-construccion.md"), "utf8").replace(/\r\n/g, "\n");
    const plantillas = [
      "Tu demo de Escritura en un clic quedó agendada",
      "Hola {nombre}.",
      "Nos vemos el {fecha} a las {hora} (hora de Chile).",
      "Para que la demo sea con tu caso, ten a mano una operación: la ODE, la hoja resumen y la resolución del subsidio.",
      "Si quieres ver tu propia matriz funcionando, tenla en Word.",
      "Enlace de la videollamada: {enlace}.",
      "Si necesitas mover la hora: {reprogramar}.",
      "Demo agendada · {estudio} · {fecha} {hora}",
      "Demo cancelada · {estudio}",
      "La demo del {fecha} a las {hora} (hora de Chile) quedó cancelada.",
      "Ten a mano una operación tuya",
    ];
    for (const p of plantillas) expect(diseno, p).toContain(p);

    // Los textos armados salen sin marcadores sueltos, sin exclamaciones y sin el posicionamiento prohibido.
    const e = entorno();
    await encolarAvisosReserva(reservaDe({ lead: L, cita: K, contactoCrmUrl: CRM }), e.deps);
    const c = entorno();
    await encolarAvisoCancelacion(cancelacionDe({ lead: L, cita: K }), c.deps);
    const armados = [...posts(e.fetchImpl), ...posts(c.fetchImpl)].flatMap((p) => [p.fila.carga.asunto, p.fila.carga.texto]);
    expect(armados).toHaveLength(6);
    for (const t of armados) {
      expect(t).not.toMatch(/[!¡{}]/);
      expect(t).not.toContain("IA que redacta");
    }
  });

  it("RF-48 · C2 · arma los dos avisos con la hora de Chile: prospecto", async () => {
    const { fetchImpl, deps } = entorno();
    await encolarAvisosReserva(reservaDe({ lead: L, cita: K, contactoCrmUrl: CRM }), deps);
    const p = porClave(posts(fetchImpl), "aviso_cita:prospecto:inv-1");
    expect(p).toBeDefined();
    expect(p?.fila.destino).toBe("correo");
    expect(p?.fila.tipo).toBe("aviso_cita");
    expect(p?.fila.lead_id).toBe(L.id);
    expect(p?.fila.carga.destinatario).toBe("cliente.prueba@ejemplo.cl");
    expect(p?.fila.carga.asunto).toBe("Tu demo de Escritura en un clic quedó agendada");
    enOrden(p?.fila.carga.texto ?? "", [
      "Hola Cliente Prueba.",
      "Nos vemos el miércoles 2 de diciembre a las 09:00 (hora de Chile).",
      "Para que la demo sea con tu caso, ten a mano una operación: la ODE, la hoja resumen y la resolución del subsidio.",
      "Si quieres ver tu propia matriz funcionando, tenla en Word.",
      "Enlace de la videollamada: https://meet.google.com/aaa-bbbb-ccc",
      "Si necesitas mover la hora: https://calendly.com/reschedulings/AAAA",
    ]);
    expect(p?.fila.carga.html).toContain('href="https://meet.google.com/aaa-bbbb-ccc"');
  });

  it("RF-48 · C3 · arma los dos avisos con la hora de Chile: dueño", async () => {
    const { fetchImpl, deps } = entorno();
    await encolarAvisosReserva(reservaDe({ lead: L, cita: K, contactoCrmUrl: CRM }), deps);
    const ps = posts(fetchImpl);
    expect(ps).toHaveLength(2);
    const d = porClave(ps, "aviso_cita:dueno:inv-1");
    expect(d).toBeDefined();
    expect(d?.fila.destino).toBe("correo");
    expect(d?.fila.tipo).toBe("aviso_cita");
    expect(d?.fila.lead_id).toBe(L.id);
    expect(d?.fila.carga.destinatario).toBe(DUENO);
    expect(d?.fila.carga.asunto).toBe("Demo agendada · Estudio Prueba · miércoles 2 de diciembre 09:00");
    enOrden(d?.fila.carga.texto ?? "", [
      "Nombre: Cliente Prueba",
      "Estudio: Estudio Prueba",
      "Email: cliente.prueba@ejemplo.cl",
      "Celular: +56911111111",
      "Rol: Abogado/a titular o socio/a",
      "Operaciones al mes: 6 a 15",
      "Mutuarias: Sí, escrituramos para mutuarias o bancos",
      "Plazo: Este mes",
      "Origen: ig / e01",
      "Videollamada: https://meet.google.com/aaa-bbbb-ccc",
      `Contacto en el CRM: ${CRM}`,
    ]);
  });

  it("RF-48 · C3 · un valor fuera de la tabla de preguntas se muestra tal cual", async () => {
    const { fetchImpl, deps } = entorno();
    await encolarAvisosReserva(reservaDe({ lead: { ...L, plazo: "valor-raro" }, cita: K }), deps);
    const d = porClave(posts(fetchImpl), "aviso_cita:dueno:inv-1");
    expect(d?.fila.carga.texto).toContain("Plazo: valor-raro");
  });

  it("RF-48 · C4 · la hora de Chile cambia con el horario de invierno", async () => {
    const { fetchImpl, deps } = entorno();
    await encolarAvisosReserva(reservaDe({ lead: L, cita: { ...K, inicio: "2026-07-01T14:00:00.000Z" } }), deps);
    const ps = posts(fetchImpl);
    expect(porClave(ps, "aviso_cita:prospecto:inv-1")?.fila.carga.texto).toContain(
      "Nos vemos el miércoles 1 de julio a las 10:00 (hora de Chile).",
    );
    expect(porClave(ps, "aviso_cita:dueno:inv-1")?.fila.carga.asunto).toBe(
      "Demo agendada · Estudio Prueba · miércoles 1 de julio 10:00",
    );
  });

  it("RF-48 · C5 · sin EMAIL_AVISOS_DUENO solo encola el del prospecto", async () => {
    for (const emailDueno of [undefined, ""]) {
      const { fetchImpl, logger, deps } = entorno({ emailDueno });
      await encolarAvisosReserva(reservaDe({ lead: L, cita: K, contactoCrmUrl: CRM }), deps);
      const ps = posts(fetchImpl);
      expect(ps).toHaveLength(1);
      expect(ps[0].fila.clave).toBe("aviso_cita:prospecto:inv-1");
      const linea = lineas(logger).find((l) => l.includes('"evento":"aviso_dueno_sin_destinatario"'));
      expect(linea).toBeDefined();
      const datos = JSON.parse(linea as string);
      expect(datos.clave).toBe("aviso_cita:dueno:inv-1");
      expect(datos.asunto).toBe("Demo agendada · Estudio Prueba · miércoles 2 de diciembre 09:00");
      expect(datos.texto).toContain("Nombre: Cliente Prueba");
    }
  });

  it("RF-48 · C6 · la cancelación avisa al dueño", async () => {
    const { fetchImpl, deps } = entorno();
    await encolarAvisoCancelacion(cancelacionDe({ lead: L, cita: K }), deps);
    const ps = posts(fetchImpl);
    expect(ps).toHaveLength(1);
    expect(ps[0].fila.destino).toBe("correo");
    expect(ps[0].fila.tipo).toBe("aviso_cita");
    expect(ps[0].fila.clave).toBe("aviso_cita:cancelada:inv-1");
    expect(ps[0].fila.carga.destinatario).toBe(DUENO);
    expect(ps[0].fila.carga.asunto).toBe("Demo cancelada · Estudio Prueba");
    expect(ps[0].fila.carga.texto).toContain("La demo del miércoles 2 de diciembre a las 09:00 (hora de Chile) quedó cancelada.");
    for (const f of [
      "Nombre: Cliente Prueba",
      "Estudio: Estudio Prueba",
      "Email: cliente.prueba@ejemplo.cl",
      "Celular: +56911111111",
    ]) {
      expect(ps[0].fila.carga.texto).toContain(f);
    }

    const sin = entorno({ emailDueno: undefined });
    await encolarAvisoCancelacion(cancelacionDe({ lead: L, cita: K }), sin.deps);
    expect(posts(sin.fetchImpl)).toHaveLength(0);
    const linea = lineas(sin.logger).find((l) => l.includes('"evento":"aviso_dueno_sin_destinatario"'));
    expect(linea).toBeDefined();
    expect(JSON.parse(linea as string).clave).toBe("aviso_cita:cancelada:inv-1");
  });

  it("RF-48 · C7 · los avisos no dependen del consentimiento de marketing", async () => {
    const { fetchImpl, deps } = entorno();
    await encolarAvisosReserva(reservaDe({ lead: { ...L, consentimiento_marketing: false }, cita: K }), deps);
    const ps = posts(fetchImpl);
    expect(ps.map((p) => p.fila.clave).sort()).toEqual(["aviso_cita:dueno:inv-1", "aviso_cita:prospecto:inv-1"]);
    for (const p of ps) {
      expect(JSON.stringify(p.fila.carga.cabeceras ?? {})).not.toContain("List-Unsubscribe");
      expect(JSON.stringify(p.fila.carga)).not.toContain("List-Unsubscribe");
    }
  });

  it("RF-48 · C8 · el HTML escapa los datos de la persona", async () => {
    const { fetchImpl, deps } = entorno();
    await encolarAvisosReserva(
      reservaDe({ lead: { ...L, nombre: "Cliente <b>Prueba</b>", empresa: "Estudio & Cía" }, cita: K }),
      deps,
    );
    const ps = posts(fetchImpl);
    expect(ps).toHaveLength(2);
    for (const p of ps) {
      expect(p.fila.carga.html).toContain("Cliente &lt;b&gt;Prueba&lt;/b&gt;");
      expect(p.fila.carga.html).not.toContain("<b>Prueba</b>");
    }
    expect(porClave(ps, "aviso_cita:dueno:inv-1")?.fila.carga.html).toContain("Estudio &amp; Cía");
  });

  it("RF-48 · C9 · sin Supabase el aviso queda en los logs y no lanza", async () => {
    const caido = entorno({}, 500);
    await expect(
      encolarAvisosReserva(reservaDe({ lead: L, cita: K, contactoCrmUrl: CRM }), caido.deps),
    ).resolves.toBeUndefined();
    const sin = entorno({ supabase: null });
    await expect(
      encolarAvisosReserva(reservaDe({ lead: L, cita: K, contactoCrmUrl: CRM }), sin.deps),
    ).resolves.toBeUndefined();
    expect(sin.fetchImpl).not.toHaveBeenCalled();

    for (const e of [caido, sin]) {
      const fallidas = lineas(e.logger).filter((l) => l.includes('"evento":"aviso_no_encolado"'));
      expect(fallidas).toHaveLength(2);
      const datos = fallidas.map((l) => JSON.parse(l));
      expect(datos.map((d) => d.clave).sort()).toEqual(["aviso_cita:dueno:inv-1", "aviso_cita:prospecto:inv-1"]);
      for (const d of datos) {
        expect(typeof d.asunto).toBe("string");
        expect(typeof d.texto).toBe("string");
      }
      for (const l of lineas(e.logger)) expect(l).not.toContain(DUENO);
    }
  });

  it("RF-48 · C10 · la misma cita no crea avisos nuevos", async () => {
    const { fetchImpl, deps } = entorno();
    await encolarAvisosReserva(reservaDe({ lead: L, cita: K }), deps);
    await encolarAvisosReserva(reservaDe({ lead: L, cita: K }), deps);
    const ps = posts(fetchImpl);
    expect(ps).toHaveLength(4);
    expect(ps.map((p) => p.fila.clave).sort()).toEqual([
      "aviso_cita:dueno:inv-1",
      "aviso_cita:dueno:inv-1",
      "aviso_cita:prospecto:inv-1",
      "aviso_cita:prospecto:inv-1",
    ]);
    for (const p of ps) expect(p.headers.Prefer).toContain("resolution=ignore-duplicates");
  });

  it("RF-48 · C11 · sin enlaces ni UTM omite esas líneas", async () => {
    const { utm_source: _s, utm_content: _c, ...sinUtm } = L;
    const { fetchImpl, deps } = entorno();
    await encolarAvisosReserva(
      reservaDe({ lead: sinUtm, cita: { idExterno: "inv-1", inicio: K.inicio } }),
      deps,
    );
    const ps = posts(fetchImpl);
    expect(ps).toHaveLength(2);
    const pro = porClave(ps, "aviso_cita:prospecto:inv-1")?.fila.carga.texto ?? "";
    const due = porClave(ps, "aviso_cita:dueno:inv-1")?.fila.carga.texto ?? "";
    expect(pro).not.toContain("Enlace de la videollamada:");
    expect(pro).not.toContain("Si necesitas mover la hora:");
    for (const rotulo of ["Origen:", "Videollamada:", "Contacto en el CRM:"]) expect(due).not.toContain(rotulo);
    // gemelo de presencia: las líneas que sí tienen dato siguen
    expect(due).toContain("Nombre: Cliente Prueba");
    for (const t of [pro, due]) expect(t).not.toMatch(/undefined|null|[{}]/);
  });
});

// RF-96 · aviso al dueño cuando la salida `crm:importar_estado_s1` queda `fallida`. Misma cañería, mismo `fetch`
// simulado. La pasada se importa así porque la crea la construcción: la prueba falla por su ausencia y no por los tipos.

type PasadaImportacion = (deps: Record<string, unknown>) => Promise<void>;

async function pasadaImportacion(deps: Record<string, unknown>) {
  const m = (await import("@/lib/avisos")) as unknown as { pasadaAvisoImportacionS1?: PasadaImportacion };
  expect(typeof m.pasadaAvisoImportacionS1, "falta pasadaAvisoImportacionS1 en avisos.ts").toBe("function");
  return m.pasadaAvisoImportacionS1!(deps);
}

const SUPA_96 = { url: SUPA.url, key: "sb_secret_prueba181" };
const ID_FALLIDA = "00000000-0000-4000-8000-000000000008";
const ID_OTRA = "00000000-0000-4000-8000-000000000009";
const CLAVE_AVISO = `aviso_importacion_s1:${ID_FALLIDA}`;
const ASUNTO_96 = "Los correos de seguimiento del Diagnóstico están detenidos";
const fallida = (id = ID_FALLIDA, error: string | null = "HubSpot respondió 503") => ({ id, error });

/** `salidas` en memoria: las filas fallidas de la importación y los avisos, con la `clave` única. */
function mundo96(o: { fallidas?: ReturnType<typeof fallida>[]; emailDueno?: string; supabase?: unknown } = {}) {
  const estado = {
    fallidas: o.fallidas ?? [fallida()],
    /** Estado HTTP de la lectura de fallidas, de la lectura por clave y del alta. */
    lectura: 200,
    busqueda: 200,
    alta: 201,
    claves: new Set<string>(),
  };
  const fetchImpl = vi.fn<typeof fetch>(async (url, init) => {
    const u = new URL(String(url));
    if (init?.method === "POST") {
      if (estado.alta >= 300) return new Response("{}", { status: estado.alta });
      estado.claves.add((JSON.parse(String(init.body)) as { clave: string }).clave);
      return new Response(null, { status: estado.alta });
    }
    if (u.searchParams.get("tipo") === "eq.importar_estado_s1") {
      return new Response(JSON.stringify(estado.fallidas), { status: estado.lectura });
    }
    const clave = u.searchParams.get("clave")?.replace(/^eq\./, "") ?? "";
    const filas = estado.claves.has(clave) ? [{ id: "fila-aviso" }] : [];
    return new Response(JSON.stringify(filas), { status: estado.busqueda });
  });
  const logger = { log: vi.fn(), error: vi.fn() };
  const deps: Record<string, unknown> = {
    supabase: "supabase" in o ? o.supabase : SUPA_96,
    emailDueno: "emailDueno" in o ? o.emailDueno : DUENO,
    fetchImpl,
    sleep: vi.fn(async () => {}),
    logger,
  };
  return { estado, fetchImpl, logger, deps };
}

const lecturasDe = (f: ReturnType<typeof mundo96>["fetchImpl"]) =>
  f.mock.calls.filter(([, init]) => (init?.method ?? "GET") === "GET").map(([url]) => new URL(String(url)));
const altasDe = (f: ReturnType<typeof mundo96>["fetchImpl"]) => f.mock.calls.filter(([, init]) => init?.method === "POST");
const json = (llamadas: unknown[][]) => llamadas.map((c) => JSON.parse(String(c[0])) as Record<string, unknown>);
const conEvento = (llamadas: unknown[][], evento: string) => json(llamadas).filter((l) => l.evento === evento);

describe("RF-96 · aviso de la importación de S1 fallida", () => {
  it("RF-96 · C3 · avisa cuando la importación de S1 queda fallida", async () => {
    const m = mundo96();
    await pasadaImportacion(m.deps);

    const [primeraUrl, primerInit] = m.fetchImpl.mock.calls[0];
    expect(primerInit?.method ?? "GET").toBe("GET");
    const primera = new URL(String(primeraUrl));
    expect(primera.pathname).toBe("/rest/v1/salidas");
    expect(primera.searchParams.get("tipo")).toBe("eq.importar_estado_s1");
    expect(primera.searchParams.get("estado")).toBe("eq.fallida");
    expect(primera.searchParams.get("select")?.split(",").sort()).toEqual(["error", "id"]);

    const busqueda = lecturasDe(m.fetchImpl).find((u) => u.searchParams.has("clave"));
    expect(busqueda?.pathname).toBe("/rest/v1/salidas");
    expect(busqueda?.searchParams.get("clave")).toBe(`eq.${CLAVE_AVISO}`);
    expect(busqueda?.searchParams.get("select")).toBe("id");
    expect(busqueda?.searchParams.get("limit")).toBe("1");
    // Solo filtros `eq.` (spec S4: los modelos de integración no conocen otros).
    for (const u of lecturasDe(m.fetchImpl)) {
      for (const [campo, valor] of u.searchParams) {
        if (!["select", "order", "limit"].includes(campo)) expect(valor, campo).toMatch(/^eq\./);
      }
    }

    expect(altasDe(m.fetchImpl)).toHaveLength(1);
    const [alta] = posts(m.fetchImpl);
    expect(alta.url).toBe(URL_SALIDAS);
    expect(alta.headers.Prefer).toBe("resolution=ignore-duplicates,return=minimal");
    expect(alta.fila).toEqual({
      destino: "correo",
      tipo: "aviso_importacion_s1",
      clave: CLAVE_AVISO,
      carga: expect.any(Object),
    });
    expect(alta.fila).not.toHaveProperty("lead_id");
    expect(Object.keys(alta.fila.carga).sort()).toEqual(["asunto", "destinatario", "html", "texto"]);
    expect(alta.fila.carga.destinatario).toBe(DUENO);
    expect(alta.fila.carga.asunto).toBe(ASUNTO_96);
    expect(alta.fila.carga.texto).toContain("Motivo del último intento: HubSpot respondió 503");
    for (const [url] of m.fetchImpl.mock.calls) expect(String(url)).not.toContain("/rest/v1/leads");

    // Sin motivo guardado, el aviso sale igual.
    for (const error of [null, ""]) {
      const sin = mundo96({ fallidas: [fallida(ID_FALLIDA, error)] });
      await pasadaImportacion(sin.deps);
      expect(posts(sin.fetchImpl)[0]?.fila.carga.texto).toContain("Motivo del último intento: sin detalle");
    }
  });

  it("RF-96 · C4 · no avisa dos veces por la misma salida", async () => {
    const m = mundo96();
    await pasadaImportacion(m.deps);
    expect(altasDe(m.fetchImpl)).toHaveLength(1);

    m.fetchImpl.mockClear();
    await pasadaImportacion(m.deps);
    expect(altasDe(m.fetchImpl)).toHaveLength(0);
    expect(lecturasDe(m.fetchImpl).map((u) => u.searchParams.get("clave"))).toContain(`eq.${CLAVE_AVISO}`);
    expect([...m.estado.claves]).toEqual([CLAVE_AVISO]);
    // El cierre del correo promete que, si vuelve a fallar, el motivo queda en los logs: esta es esa línea.
    const yaAvisado = conEvento(m.logger.log.mock.calls, "aviso_importacion_s1_ya_avisado");
    expect(yaAvisado).toHaveLength(1);
    expect(yaAvisado[0]).toMatchObject({ salida: ID_FALLIDA, motivo: "HubSpot respondió 503" });

    // Gemelo: otra salida fallida en la segunda pasada sí se avisa, con su propia clave.
    const g = mundo96();
    await pasadaImportacion(g.deps);
    g.fetchImpl.mockClear();
    g.estado.fallidas = [fallida(), fallida(ID_OTRA)];
    await pasadaImportacion(g.deps);
    expect(posts(g.fetchImpl).map((p) => p.fila.clave)).toEqual([`aviso_importacion_s1:${ID_OTRA}`]);
  });

  it("RF-96 · C5 · sin EMAIL_AVISOS_DUENO queda solo en los logs", async () => {
    for (const emailDueno of [undefined, "  "]) {
      const m = mundo96({ emailDueno });
      await expect(pasadaImportacion(m.deps)).resolves.toBeUndefined();
      expect(altasDe(m.fetchImpl)).toHaveLength(0);
      const avisadas = conEvento(m.logger.log.mock.calls, "aviso_importacion_s1_sin_destinatario");
      expect(avisadas).toHaveLength(1);
      expect(avisadas[0].salida).toBe(ID_FALLIDA);
      expect(avisadas[0].asunto).toBe(ASUNTO_96);
      expect(avisadas[0].texto).toContain("HubSpot respondió 503");
    }
  });

  it("RF-96 · C6 · sin salida fallida no avisa nada", async () => {
    const m = mundo96({ fallidas: [] });
    await pasadaImportacion(m.deps);
    expect(m.fetchImpl).toHaveBeenCalledTimes(1);
    expect(lecturasDe(m.fetchImpl)).toHaveLength(1);
    expect(altasDe(m.fetchImpl)).toHaveLength(0);
    for (const l of lineas(m.logger)) expect(l).not.toContain("aviso_importacion_s1");
  });

  it("RF-96 · C7 · si Supabase o la cola fallan queda en los logs y se reintenta", async () => {
    // (a) la lectura de fallidas no responde (2 intentos).
    const a = mundo96();
    a.estado.lectura = 503;
    await expect(pasadaImportacion(a.deps)).resolves.toBeUndefined();
    expect(a.fetchImpl).toHaveBeenCalledTimes(2);
    expect(altasDe(a.fetchImpl)).toHaveLength(0);
    expect(conEvento(a.logger.error.mock.calls, "aviso_importacion_s1_supabase_fallido")).toEqual([
      expect.objectContaining({ status: 503, intentos: 2 }),
    ]);

    // Igual si falla la lectura que mira si ya se avisó: sin encolar.
    const a2 = mundo96();
    a2.estado.busqueda = 503;
    await expect(pasadaImportacion(a2.deps)).resolves.toBeUndefined();
    expect(altasDe(a2.fetchImpl)).toHaveLength(0);
    expect(conEvento(a2.logger.error.mock.calls, "aviso_importacion_s1_supabase_fallido")).toEqual([
      expect.objectContaining({ status: 503 }),
    ]);

    // (b) el alta falla (2 intentos) y la pasada siguiente la hace con la misma clave.
    const b = mundo96();
    b.estado.alta = 503;
    await expect(pasadaImportacion(b.deps)).resolves.toBeUndefined();
    expect(altasDe(b.fetchImpl)).toHaveLength(2);
    expect(conEvento(b.logger.error.mock.calls, "aviso_no_encolado")).toEqual([
      expect.objectContaining({ clave: CLAVE_AVISO, asunto: ASUNTO_96, texto: expect.any(String) }),
    ]);
    b.fetchImpl.mockClear();
    b.estado.alta = 201;
    await pasadaImportacion(b.deps);
    expect(posts(b.fetchImpl).map((p) => p.fila.clave)).toEqual([CLAVE_AVISO]);

    // (c) sin configuración de Supabase.
    const c = mundo96({ supabase: null });
    await expect(pasadaImportacion(c.deps)).resolves.toBeUndefined();
    expect(c.fetchImpl).not.toHaveBeenCalled();
    const sinConfig = json(c.logger.log.mock.calls.concat(c.logger.error.mock.calls)).filter(
      (l) => l.evento === "aviso_no_encolado",
    );
    expect(sinConfig).toHaveLength(1);
    expect(typeof sinConfig[0].motivo).toBe("string");
  });

  it("RF-96 · C8 · el aviso no lleva secretos y su clave no depende del reloj", async () => {
    const error = "HubSpot respondió 401";
    const claves: string[] = [];
    const registros: string[] = [];
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      for (const instante of ["2026-12-15T13:00:00.000Z", "2027-01-20T09:30:00.000Z"]) {
        vi.setSystemTime(new Date(instante));
        const m = mundo96({ fallidas: [fallida(ID_FALLIDA, error)] });
        await pasadaImportacion({ ...m.deps, ahora: new Date(instante) });
        expect(altasDe(m.fetchImpl)).toHaveLength(1);
        const cuerpo = String(altasDe(m.fetchImpl)[0][1]?.body);
        for (const prohibido of ["sb_secret_prueba181", "Bearer", "apikey"]) expect(cuerpo).not.toContain(prohibido);
        const fila = JSON.parse(cuerpo) as { clave: string; carga: Record<string, unknown> };
        expect(fila.carga.destinatario).toBe(DUENO);
        delete fila.carga.destinatario;
        expect(JSON.stringify(fila)).not.toContain(DUENO);
        claves.push(fila.clave);
        registros.push(...lineas(m.logger));
      }
    } finally {
      vi.useRealTimers();
    }
    expect(claves).toEqual([CLAVE_AVISO, CLAVE_AVISO]);

    // En los logs: sin destinatario, y con destinatario pero con el alta caída.
    const sin = mundo96({ fallidas: [fallida(ID_FALLIDA, error)], emailDueno: undefined });
    await pasadaImportacion(sin.deps);
    const caida = mundo96({ fallidas: [fallida(ID_FALLIDA, error)] });
    caida.estado.alta = 503;
    await pasadaImportacion(caida.deps);
    for (const m of [sin, caida]) {
      expect(lineas(m.logger).length).toBeGreaterThan(0);
      registros.push(...lineas(m.logger));
    }

    // Y el camino de la red caída (que `pedirSupabase` se traga y registra como `supabaseFallido`).
    const roto = mundo96({ fallidas: [fallida(ID_FALLIDA, error)] });
    const reventado = {
      ...roto.deps,
      fetchImpl: vi.fn<typeof fetch>(() => {
        throw new Error("red caída");
      }),
    };
    await expect(pasadaImportacion(reventado)).resolves.toBeUndefined();
    expect(lineas(roto.logger).length).toBeGreaterThan(0);
    registros.push(...lineas(roto.logger));

    // Y el `catch` general de la pasada, el único punto donde una edición futura podría colar el mensaje de un error:
    // revienta dentro del `try` con un centinela con forma de secreto y se afirma que la línea no lo lleva.
    const inesperado = mundo96({ fallidas: [fallida(ID_FALLIDA, error)] });
    const conTrimRoto = {
      ...inesperado.deps,
      emailDueno: {
        trim() {
          throw new Error("sb_secret_prueba181");
        },
      },
    };
    await expect(pasadaImportacion(conTrimRoto)).resolves.toBeUndefined();
    const general = conEvento(inesperado.logger.error.mock.calls, "aviso_importacion_s1_supabase_fallido");
    expect(general).toContainEqual({ evento: "aviso_importacion_s1_supabase_fallido", motivo: "inesperado" });
    expect(lineas(inesperado.logger).length).toBeGreaterThan(0);
    registros.push(...lineas(inesperado.logger));
    for (const l of registros) {
      for (const prohibido of ["sb_secret_prueba181", "Bearer", "apikey", DUENO]) expect(l).not.toContain(prohibido);
    }
  });
});

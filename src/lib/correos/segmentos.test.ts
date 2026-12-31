import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { pasadaSegmentos, SEGMENTOS, segmentoDe, transicionSegmento } from "@/lib/correos/segmentos";
import { CALIFICACIONES } from "@/lib/lead";
import { manejarPendientesSalidas } from "@/lib/salidas";

// RF-62 y RN-24 · el segmento de correo de cada lead del Diagnóstico. Todo con fetch, sleep, reloj y logger simulados:
// nunca red real ni la base de producción. La migración se prueba por su texto.
const SB = { url: "https://abcdefghijklmnopqrst.supabase.co", key: "sb_secret_x" };
const SECRETO = "prueba-prueba-prueba";
const AHORA = new Date("2027-01-05T15:00:00.000Z");
const EMAIL = "prueba@example.com";
const NOMBRE = "Cliente Prueba";
const L1 = "11111111-1111-4111-8111-111111111111";
const L2 = "22222222-2222-4222-8222-222222222222";
const L3 = "33333333-3333-4333-8333-333333333333";

const H = 3_600_000;
const D = 24 * H;
const hace = (ms: number) => new Date(AHORA.getTime() - ms).toISOString();
const en = (ms: number) => new Date(AHORA.getTime() + ms).toISOString();

type Fila = Parameters<typeof segmentoDe>[0];
type Datos = Record<string, unknown>;

/** El lead base de las dos specs; lo que un caso no dice es igual a esto. */
const datosBase = (o: Datos = {}): Datos => ({
  id: L2,
  email: EMAIL,
  nombre: NOMBRE,
  oferta: "diagnostico",
  calificacion: "califica",
  consentimiento_marketing: true,
  citas: [],
  lead_eventos: [],
  correo_secuencia: null,
  correo_estado: null,
  correo_paso: null,
  correo_agendo_desde: null,
  etapa_venta: null,
  creado_en: hace(1 * D),
  ...o,
});
const lead = (o: Datos = {}) => datosBase(o) as unknown as Fila;

const segmento = (o: Datos = {}) => segmentoDe(lead(o), AHORA);
const transicion = (o: Datos = {}) => transicionSegmento(lead(o), AHORA);

const citaFutura = { estado: "agendada", inicio: en(2 * D) };
const citaPasada = { estado: "agendada", inicio: hace(3 * D) };
const cancelada = { estado: "cancelada", inicio: hace(1 * D) };

// ---------------------------------------------------------------------------------------------
// Supabase simulado y ayudas de la pasada
// ---------------------------------------------------------------------------------------------

const sinEspera = vi.fn(async () => {});
const loggerSimulado = () => ({ log: vi.fn(), error: vi.fn() });
type Log = ReturnType<typeof loggerSimulado>;
const jsonDe = (m: ReturnType<typeof vi.fn>) =>
  m.mock.calls.map((c) => JSON.parse(String(c[0])) as Record<string, unknown>);
const textoLogs = (l: Log) => [...l.log.mock.calls, ...l.error.mock.calls].map((c) => String(c[0])).join("\n");

const url = (u: unknown) => decodeURIComponent(String(u));
const esImportacion = (u: string) => u.includes("/rest/v1/salidas?") && u.includes("clave=eq.crm:importar_estado_s1");
/**
 * La lectura de segmentos pide `correo_secuencia` dentro de `lead_eventos` y no se limita a la oferta `escritura`: la de
 * SE, que sí se limita, puede pedir la misma columna.
 */
const esLecturaSegmentos = (u: string) =>
  u.includes("/rest/v1/leads?") && !u.includes("oferta=eq.escritura") && /lead_eventos\([^)]*correo_secuencia/.test(u);

interface Simulado {
  /** Filas de la salida `importar_estado_s1` (por defecto, ya `hecha`). */
  importacion?: unknown[];
  leads?: unknown[];
  /** Respuesta de error de la lectura de segmentos. */
  lecturaFalla?: { status: number; cuerpo: unknown };
  /** id de lead cuyo PATCH responde 500. */
  patchFalla?: string;
}

function simular(o: Simulado = {}) {
  return vi.fn<typeof fetch>(async (entrada, init) => {
    const u = url(entrada);
    const metodo = init?.method ?? "GET";
    if (metodo === "PATCH") {
      if (o.patchFalla && u.includes(`id=eq.${o.patchFalla}`)) return new Response("{}", { status: 500 });
      return new Response(null, { status: 204 });
    }
    if (metodo === "POST") return new Response(null, { status: 201 });
    if (esImportacion(u)) return new Response(JSON.stringify(o.importacion ?? [{ estado: "hecha" }]), { status: 200 });
    if (esLecturaSegmentos(u)) {
      if (o.lecturaFalla) {
        return new Response(JSON.stringify(o.lecturaFalla.cuerpo), { status: o.lecturaFalla.status });
      }
      return new Response(JSON.stringify(o.leads ?? []), { status: 200 });
    }
    return new Response("[]", { status: 200 });
  });
}
type F = ReturnType<typeof simular>;

const gets = (f: F) => f.mock.calls.filter(([, i]) => (i?.method ?? "GET") === "GET").map(([u]) => url(u));
const lecturasSegmentos = (f: F) => gets(f).filter(esLecturaSegmentos);
const parches = (f: F) =>
  f.mock.calls
    .filter(([, i]) => i?.method === "PATCH")
    .map(([u, i]) => ({
      url: String(u),
      headers: (i?.headers ?? {}) as Record<string, string>,
      body: JSON.parse(String(i?.body)) as Record<string, unknown>,
    }));
const urlLead = (id: string) => `${SB.url}/rest/v1/leads?id=eq.${id}`;
const parchesDe = (f: F, id: string) => parches(f).filter((p) => p.url === urlLead(id));

async function correr(o: Simulado = {}) {
  const f = simular(o);
  const logger = loggerSimulado();
  await expect(
    pasadaSegmentos({ supabase: SB, fetchImpl: f, sleep: sinEspera, ahora: AHORA, logger }),
  ).resolves.not.toThrow();
  return { f, logger };
}

/** `L1` de RF-62 · C8: debe quedar en `s3`. */
const filaL1 = () => datosBase({ id: L1, calificacion: "no_es_momento" });

function firmar(cuerpo: string, secreto = SECRETO) {
  const t = Math.floor(AHORA.getTime() / 1000);
  return `t=${t},v1=${createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex")}`;
}

async function pasadaDeLaCola(f: F, o: { sitio?: string; firma?: string } = {}) {
  const logger = loggerSimulado();
  const r = await manejarPendientesSalidas({
    cuerpo: "",
    firma: o.firma ?? firmar(""),
    secreto: SECRETO,
    supabase: SB,
    crm: null,
    sitio: o.sitio ?? "",
    ahora: AHORA,
    fetchImpl: f,
    sleep: sinEspera,
    logger,
  });
  return { r, logger };
}

// ---------------------------------------------------------------------------------------------
// RF-62
// ---------------------------------------------------------------------------------------------

describe("RF-62 · el segmento (función pura)", () => {
  it("RF-62 · C1 · cada combinación de calificación, cita y asistencia da el segmento esperado", () => {
    const tabla: Array<[string, Datos, string | null]> = [
      ["a", {}, "s1"],
      ["b", { citas: [citaFutura] }, "s2"],
      ["c", { calificacion: "no_es_momento" }, "s3"],
      ["d", { calificacion: "no_es_momento", citas: [citaFutura] }, "s2"],
      ["e", { calificacion: "no_es_para_ti" }, "s4"],
      ["f", { calificacion: "no_es_para_ti", citas: [citaFutura] }, "s2"],
      ["g", { correo_secuencia: "s1", correo_estado: "terminado", creado_en: hace(20 * D) }, "s3"],
      ["h", { correo_secuencia: "s1", correo_estado: "activo", creado_en: hace(20 * D) }, "s1"],
      ["i", { creado_en: hace(2 * H) }, "s1"],
      ["j", { creado_en: hace(7 * D) }, "s1"],
      ["k", { creado_en: hace(1 * H) }, null],
      ["l", { calificacion: "pendiente" }, null],
    ];
    for (const [fila, datos, esperado] of tabla) {
      expect(segmento(datos), `fila ${fila}`).toBe(esperado);
      for (const asistio of [true, false, null]) {
        expect(segmento({ ...datos, asistio }), `fila ${fila}, asistio ${asistio}`).toBe(esperado);
      }
    }
  });

  it("RF-62 · C2 · fuera de la ventana de S1 entra a s3", () => {
    for (const dias of [8, 60]) {
      const datos = { creado_en: hace(dias * D) };
      expect(segmento(datos), `${dias} días`).toBe("s3");
      expect(transicion(datos), `${dias} días`).toEqual({ correo_secuencia: "s3" });
    }
  });

  it("RF-62 · C3 · sin consentimiento queda en ninguna", () => {
    for (const consentimiento of [false, null]) {
      for (const calificacion of CALIFICACIONES) {
        for (const citas of [[], [citaFutura]]) {
          expect(
            segmento({ consentimiento_marketing: consentimiento, calificacion, citas }),
            `${consentimiento} ${calificacion} ${citas.length}`,
          ).toBe("ninguna");
        }
      }
    }
  });

  it("RF-62 · C4 · nunca devuelve dos segmentos", () => {
    expect([...SEGMENTOS]).toEqual(["s1", "s2", "s3", "s4", "ninguna"]);
    const citas = [
      [],
      [citaFutura],
      [citaPasada],
      [{ estado: "hecha", inicio: hace(3 * D) }],
      [cancelada],
    ];
    const correos: Array<[string | null, string | null]> = [
      [null, null],
      ["s1", "activo"],
      ["s1", "terminado"],
      ["s1", "agendo"],
      ["s2", "terminado"],
      ["s3", null],
      ["se", "activo"],
      ["se", "terminado"],
    ];
    const fallas: string[] = [];
    let probadas = 0;
    for (const consentimiento_marketing of [true, false, null])
      for (const calificacion of CALIFICACIONES)
        for (const c of citas)
          for (const asistio of [true, false, null])
            for (const [correo_secuencia, correo_estado] of correos)
              for (const lead_eventos of [[], [{ correo_secuencia: "s3" }]]) {
                const datos = {
                  consentimiento_marketing,
                  calificacion,
                  citas: c,
                  asistio,
                  correo_secuencia,
                  correo_estado,
                  lead_eventos,
                };
                probadas += 1;
                const a: unknown = segmento(datos);
                const b: unknown = segmento(datos);
                const valido = a === null || (SEGMENTOS as readonly unknown[]).includes(a);
                if (!valido || a !== b) fallas.push(JSON.stringify(datos));
              }
    expect(probadas).toBe(3 * CALIFICACIONES.length * 5 * 3 * 8 * 2);
    expect(fallas).toEqual([]);
  });

  it("RF-62 · C5 · la oferta escritura sin SE no se toca", () => {
    for (const correo_secuencia of [null, "s3"]) {
      expect(segmento({ oferta: "escritura", correo_secuencia }), String(correo_secuencia)).toBeNull();
    }
  });

  it("RF-62 · C6 · mientras dura SE no se toca y al terminar vuelve a s3", () => {
    const se: Datos = {
      oferta: "escritura",
      correo_secuencia: "se",
      etapa_venta: "calificado",
      lead_eventos: [{ correo_secuencia: "s3" }],
    };
    const terminada: Datos = { ...se, correo_estado: "terminado", correo_paso: 3 };
    const activa: Datos = { ...se, correo_estado: "activo", correo_paso: 1 };

    // (a) y (b): SE sin terminar no se toca.
    expect(segmento(activa), "a").toBeNull();
    expect(segmento({ ...activa, oferta: "diagnostico", citas: [citaFutura] }), "b").toBeNull();
    // (c) y (d): terminada y con historial del Diagnóstico.
    expect(segmento(terminada), "c").toBe("s3");
    expect(transicion(terminada), "c").toEqual({ correo_secuencia: "s3" });
    expect(segmento({ ...terminada, lead_eventos: [{ correo_secuencia: "s4" }] }), "d").toBe("s3");
    // (e): nunca estuvo en el Diagnóstico.
    for (const lead_eventos of [[], [{ correo_secuencia: null }]]) {
      expect(segmento({ ...terminada, lead_eventos }), "e").toBeNull();
      expect(segmento({ ...terminada, lead_eventos, consentimiento_marketing: false }), "i").toBeNull();
    }
    // (f): con la demo por delante o recién hecha SE todavía no terminó; con los 5 correos, sí.
    expect(segmento({ ...terminada, etapa_venta: "demo_hecha" }), "f").toBeNull();
    expect(segmento({ ...terminada, etapa_venta: "demo_agendada" }), "f").toBeNull();
    expect(segmento({ ...terminada, etapa_venta: "demo_hecha", correo_paso: 5 }), "f").toBe("s3");
    // (g): quien convirtió no vuelve.
    for (const etapa_venta of ["cliente", "prueba"]) {
      expect(segmento({ ...terminada, etapa_venta }), `g ${etapa_venta}`).toBeNull();
    }
    // (h)
    expect(segmento({ ...terminada, consentimiento_marketing: false }), "h").toBe("ninguna");
  });
});

describe("RF-62 · la pasada que lo guarda", () => {
  it("RF-62 · C8 · guarda el segmento que cambió", async () => {
    const { f } = await correr({ leads: [filaL1()] });

    const lecturas = lecturasSegmentos(f);
    expect(lecturas).toHaveLength(1);
    expect(lecturas[0].startsWith(`${SB.url}/rest/v1/leads?`)).toBe(true);
    for (const trozo of ["diagnostico", "terminado", "citas(", "lead_eventos("]) {
      expect(lecturas[0]).toContain(trozo);
    }
    for (const prohibido of ["email", "nombre", EMAIL]) expect(lecturas[0]).not.toContain(prohibido);

    const p = parches(f);
    expect(p).toHaveLength(1);
    expect(p[0].url).toBe(urlLead(L1));
    expect(p[0].headers.apikey).toBe(SB.key);
    expect(p[0].body).toEqual({ correo_secuencia: "s3" });
  });

  it("RF-62 · C9 · sin cambio no escribe", async () => {
    const { f } = await correr({
      leads: [
        datosBase({ id: L1, correo_secuencia: "s4", calificacion: "no_es_para_ti" }),
        datosBase({ id: L2, calificacion: "pendiente" }),
      ],
    });
    expect(lecturasSegmentos(f)).toHaveLength(1);
    expect(parches(f)).toHaveLength(0);
  });

  it("RF-62 · C10 · la app no escribe el historial ni la cola a mano", async () => {
    const { f } = await correr({ leads: [filaL1()] });
    expect(parches(f)).toHaveLength(1);
    const escrituras = f.mock.calls.filter(([, i]) => (i?.method ?? "GET") !== "GET").map(([u]) => String(u));
    for (const u of escrituras) {
      expect(u).not.toContain("/rest/v1/lead_eventos");
      expect(u).not.toContain("/rest/v1/salidas");
    }
  });

  it("RF-62 · C13 · el segmento espera la copia del estado de S1", async () => {
    for (const importacion of [[], [{ estado: "pendiente" }], [{ estado: "fallida" }]]) {
      const caso = JSON.stringify(importacion);
      const { f, logger } = await correr({ importacion, leads: [filaL1()] });
      expect(gets(f).filter(esImportacion), caso).toHaveLength(1);
      expect(gets(f).filter((u) => u.includes("lead_eventos(")), caso).toHaveLength(0);
      expect(parches(f), caso).toHaveLength(0);
      expect(jsonDe(logger.log), caso).toContainEqual(
        expect.objectContaining({ evento: "segmentos_esperando_importacion" }),
      );
    }
  });

  it("RF-62 · C14 · sin la migración no escribe y lo deja en el log", async () => {
    const { f, logger } = await correr({
      leads: [filaL1()],
      lecturaFalla: {
        status: 400,
        cuerpo: { code: "42703", message: "column lead_eventos_1.correo_secuencia does not exist" },
      },
    });
    expect(lecturasSegmentos(f).length).toBeGreaterThanOrEqual(1);
    expect(parches(f)).toHaveLength(0);
    expect(jsonDe(logger.log)).toContainEqual(expect.objectContaining({ evento: "segmentos_sin_migracion" }));

    // Gemelo: otro 400 no se confunde con la migración sin aplicar.
    const otro = await correr({ lecturaFalla: { status: 400, cuerpo: { code: "PGRST100", message: "x" } } });
    expect(parches(otro.f)).toHaveLength(0);
    expect(textoLogs(otro.logger)).not.toContain("segmentos_sin_migracion");
    expect(otro.logger.error).toHaveBeenCalled();
  });

  it("RF-62 · C15 · si Supabase no lee, la pasada sigue sin escribir", async () => {
    const { f, logger } = await correr({ leads: [filaL1()], lecturaFalla: { status: 500, cuerpo: {} } });
    expect(lecturasSegmentos(f).length).toBeGreaterThanOrEqual(1);
    expect(parches(f)).toHaveLength(0);
    expect(jsonDe(logger.error)).toContainEqual(
      expect.objectContaining({ evento: "segmentos_supabase_fallido", status: 500 }),
    );
    expect(textoLogs(logger)).not.toContain(EMAIL);
    expect(textoLogs(logger)).not.toContain(NOMBRE);
  });

  it("RF-62 · C16 · un PATCH fallido no detiene a los demás", async () => {
    const { f, logger } = await correr({
      leads: [filaL1(), datosBase({ id: L2, calificacion: "no_es_para_ti" })],
      patchFalla: L1,
    });
    expect(parchesDe(f, L1).length).toBeGreaterThanOrEqual(1);
    expect(parchesDe(f, L2)).toHaveLength(1);
    expect(parchesDe(f, L2)[0].body).toEqual({ correo_secuencia: "s4" });
    expect(jsonDe(logger.error)).toContainEqual(
      expect.objectContaining({ evento: "segmento_no_marcado", lead_id: L1, status: 500 }),
    );
    expect(textoLogs(logger)).not.toContain(EMAIL);
    expect(textoLogs(logger)).not.toContain(NOMBRE);
  });

  it("RF-62 · C17 · la misma pasada de la cola recalcula el segmento", async () => {
    const f = simular({ leads: [filaL1()] });
    const { r } = await pasadaDeLaCola(f);
    expect(r.status).toBe(200);
    expect(r.body).toHaveProperty("salidas");
    expect(lecturasSegmentos(f)).toHaveLength(1);
    expect(parches(f)).toHaveLength(1);
    expect(parches(f)[0].url).toBe(urlLead(L1));
    expect(parches(f)[0].body).toEqual({ correo_secuencia: "s3" });

    const sinFirma = simular({ leads: [filaL1()] });
    const rechazo = await pasadaDeLaCola(sinFirma, { firma: firmar("", "otro-secreto-distinto") });
    expect(rechazo.r.status).toBe(401);
    expect(sinFirma.mock.calls.filter(([u]) => String(u).includes("/rest/v1/leads"))).toHaveLength(0);
  });

  it("RF-62 · C18 · el segmento se decide antes que el correo", async () => {
    const f = simular({ leads: [filaL1()] });
    await pasadaDeLaCola(f, { sitio: "https://sitio-prueba.cl" });

    const llamadas = f.mock.calls.map(([u, i]) => ({ url: url(u), metodo: i?.method ?? "GET" }));
    const marca = llamadas.findIndex((c) => c.metodo === "PATCH" && c.url === urlLead(L1));
    const se = llamadas.findIndex(
      (c) => c.metodo === "GET" && c.url.includes("/rest/v1/leads") && c.url.includes("oferta=eq.escritura"),
    );
    const colaCrm = llamadas.findIndex((c) => c.url.includes("destino=eq.crm") && !esImportacion(c.url));
    const lectura = llamadas.findIndex((c) => esLecturaSegmentos(c.url));
    expect(marca, "PATCH del segmento").toBeGreaterThanOrEqual(0);
    expect(se, "lectura de SE").toBeGreaterThanOrEqual(0);
    expect(marca).toBeLessThan(se);
    // Después de la pasada `crm`, que es la que hace la copia del estado de S1.
    expect(colaCrm).toBeGreaterThanOrEqual(0);
    expect(lectura).toBeGreaterThan(colaCrm);
  });

  it("RF-62 · C19 · el segmento no habla con el CRM", () => {
    const fuente = readFileSync(new URL("./segmentos.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
    expect(fuente).toContain("pasadaSegmentos");
    for (const prohibido of [
      "@/lib/hubspot",
      "@/lib/email/rutas",
      "@/lib/proveedores",
      "api.hubapi.com",
      "HUBSPOT_TOKEN",
    ]) {
      expect(fuente, prohibido).not.toContain(prohibido);
    }
  });
});

describe("RF-62 · la migración de la campaña", () => {
  const sql = readFileSync(
    new URL("../../../supabase/migrations/20261230120000_campana_segmentos.sql", import.meta.url),
    "utf8",
  )
    .replace(/\r\n/g, "\n")
    .replace(/--[^\n]*/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ");
  const ultimo = (patron: RegExp) => [...sql.matchAll(patron)].at(-1)?.[0] ?? "";

  it("RF-62 · C11 · cada cambio de segmento deja su fila en lead_eventos", () => {
    expect(sql).toMatch(/alter table public\.lead_eventos [^;]*add column if not exists correo_secuencia text/);

    const funcion = ultimo(/create or replace function public\.leads_registrar_evento\(\).*?\$\$.*?\$\$/g);
    const alta = /insert into public\.lead_eventos \(([^)]*)\) values \(([^)]*)\)/.exec(funcion);
    expect(alta, "inserta en lead_eventos").not.toBeNull();
    const lista = (t: string | undefined) => (t ?? "").split(",").map((c) => c.trim());
    const columnas = ["paso_embudo", "calificacion", "etapa_venta", "oferta", "correo_secuencia"];
    expect(lista(alta?.[1])).toEqual(["lead_id", ...columnas]);
    expect(lista(alta?.[2])).toEqual(["new.id", ...columnas.map((c) => `new.${c}`)]);

    const trigger = ultimo(/create trigger leads_evento_cambio [^;]*;/g);
    expect(trigger).toContain("after update on public.leads");
    expect(trigger).toContain("execute function public.leads_registrar_evento()");
    for (const c of columnas) expect(trigger, c).toContain(`old.${c} is distinct from new.${c}`);
  });

  it("RF-62 · C12 · cada cambio de segmento encola la copia al CRM", () => {
    const trigger = ultimo(/create trigger leads_crm_cambio [^;]*;/g);
    expect(trigger).toContain("old.correo_secuencia is distinct from new.correo_secuencia");
    expect(trigger).toContain("execute function public.leads_encolar_crm()");
  });
});

// ---------------------------------------------------------------------------------------------
// RN-24
// ---------------------------------------------------------------------------------------------

describe("RN-24 · un solo segmento por persona y sus transiciones", () => {
  it("RN-24 · C1 · sin consentimiento queda en ninguna y gana a la cita y a S1", () => {
    const datos = { citas: [citaFutura], correo_secuencia: "s1", correo_estado: "activo" };
    const no = { ...datos, consentimiento_marketing: false };
    expect(segmento(no)).toBe("ninguna");
    expect(transicion(no)).toEqual({ correo_secuencia: "ninguna", correo_estado: "baja" });
    const nulo = { ...datos, consentimiento_marketing: null, correo_estado: "agendo" };
    expect(segmento(nulo)).toBe("ninguna");
    expect(transicion(nulo)).toEqual({ correo_secuencia: "ninguna" });
  });

  it("RN-24 · C2 · la oferta escritura no se toca mientras dura SE", () => {
    const casos: Datos[] = [
      { correo_secuencia: "se", correo_estado: "activo" },
      {},
      { correo_secuencia: "s3", lead_eventos: [{ correo_secuencia: "s3" }] },
    ];
    for (const caso of casos) {
      const datos = { oferta: "escritura", ...caso };
      expect(segmento(datos), JSON.stringify(caso)).toBeNull();
      expect(transicion(datos), JSON.stringify(caso)).toBeNull();
    }
  });

  it("RN-24 · C3 · s1 quien cumple RN-09", () => {
    expect(segmento({ creado_en: hace(3 * D) })).toBe("s1");
    expect(segmento({ creado_en: hace(2 * H) })).toBe("s1");
    expect(segmento({ creado_en: hace(1 * H) })).toBeNull();
    expect(transicion({ creado_en: hace(3 * D) })).toEqual({ correo_secuencia: "s1" });
  });

  it("RN-24 · C4 · fuera de la ventana de RN-09 y sin cita va a s3", () => {
    for (const dias of [8, 60]) {
      expect(segmento({ creado_en: hace(dias * D) })).toBe("s3");
      expect(transicion({ creado_en: hace(dias * D) })).toEqual({ correo_secuencia: "s3" });
    }
  });

  it("RN-24 · C5 · quien va en S1 sigue en S1 fuera de la ventana", () => {
    const datos = { correo_secuencia: "s1", correo_estado: "activo", correo_paso: 3, creado_en: hace(20 * D) };
    expect(segmento(datos)).toBe("s1");
    expect(transicion(datos)).toBeNull();
  });

  it("RN-24 · C6 · quien agenda pasa a s2 y sale de S1 con agendo_desde", () => {
    const datos = {
      correo_secuencia: "s1",
      correo_estado: "activo",
      correo_paso: 3,
      citas: [{ estado: "agendada", inicio: en(1 * D) }],
    };
    expect(segmento(datos)).toBe("s2");
    expect(transicion(datos)).toEqual({
      correo_secuencia: "s2",
      correo_estado: "agendo",
      correo_agendo_desde: "s1-e3",
    });
    expect(transicion({ ...datos, correo_estado: "agendo", correo_agendo_desde: "s1-e3" })).toEqual({
      correo_secuencia: "s2",
    });
  });

  it("RN-24 · C7 · una cita hecha también es s2", () => {
    const datos = { creado_en: hace(1 * H), citas: [{ estado: "hecha", inicio: hace(1 * H) }] };
    expect(segmento(datos)).toBe("s2");
    expect(transicion(datos)).toEqual({ correo_secuencia: "s2" });
  });

  it("RN-24 · C8 · la cita gana sobre la calificación: nunca dos segmentos", () => {
    const citas = [citaFutura];
    const enS1 = { citas, correo_secuencia: "s1", correo_estado: "terminado", correo_paso: 7 };
    for (const datos of [{ citas, calificacion: "no_es_para_ti" }, { citas, calificacion: "no_es_momento" }, enS1]) {
      expect(segmento(datos), JSON.stringify(datos)).toBe("s2");
    }
    expect(transicion(enS1)).toEqual({
      correo_secuencia: "s2",
      correo_estado: "agendo",
      correo_agendo_desde: "s1-e7",
    });
  });

  it("RN-24 · C9 · s4 no es para ti y s3 todavía no es el momento", () => {
    for (const citas of [[], [cancelada]]) {
      for (const [calificacion, esperado] of [
        ["no_es_para_ti", "s4"],
        ["no_es_momento", "s3"],
      ]) {
        expect(segmento({ citas, calificacion }), calificacion).toBe(esperado);
        expect(transicion({ citas, calificacion }), calificacion).toEqual({ correo_secuencia: esperado });
      }
    }
  });

  it("RN-24 · C10 · terminó S1 sin agendar pasa a s3", () => {
    const datos = { correo_secuencia: "s1", correo_estado: "terminado", correo_paso: 7, creado_en: hace(30 * D) };
    expect(segmento(datos)).toBe("s3");
    expect(transicion(datos)).toEqual({ correo_secuencia: "s3" });
  });

  it("RN-24 · C11 · terminó S2 pasa a s3 y reagendar lo devuelve a s2", () => {
    const vieja = { estado: "agendada", inicio: hace(20 * D) };
    const datos = { correo_secuencia: "s2", correo_estado: "terminado", citas: [vieja] };
    expect(segmento(datos)).toBe("s3");
    const conNueva = { ...datos, citas: [vieja, citaFutura] };
    expect(segmento(conNueva)).toBe("s2");
    expect(transicion(conNueva)).toEqual({ correo_estado: "agendo" });
  });

  it("RN-24 · C12 · desde s3 solo una cita futura lleva a s2", () => {
    const datos = { calificacion: "no_es_momento", correo_secuencia: "s3", correo_estado: "pausado" };
    expect(segmento({ ...datos, citas: [{ estado: "agendada", inicio: hace(30 * D) }] })).toBe("s3");
    const futura = { ...datos, citas: [{ estado: "agendada", inicio: en(3 * D) }] };
    expect(segmento(futura)).toBe("s2");
    expect(segmento({ ...datos, citas: [{ estado: "agendada", inicio: null }] })).toBe("s2");
    expect(transicion(futura)).toEqual({ correo_secuencia: "s2", correo_estado: "agendo" });
  });

  it("RN-24 · C13 · cancela y le quedan correos: vuelve a s1 en su paso", () => {
    const datos = {
      creado_en: hace(20 * D),
      correo_estado: "agendo",
      correo_paso: 3,
      correo_agendo_desde: "s1-e3",
      citas: [cancelada],
    };
    const desdeS2 = { ...datos, correo_secuencia: "s2" };
    const desdeS1 = { ...datos, correo_secuencia: "s1" };
    expect(segmento(desdeS2)).toBe("s1");
    expect(segmento(desdeS1)).toBe("s1");
    expect(transicion(desdeS2)).toEqual({ correo_secuencia: "s1", correo_estado: "activo" });
    expect(transicion(desdeS1)).toEqual({ correo_estado: "activo" });
  });

  it("RN-24 · C14 · cancela sin correos de S1 pendientes pasa a s3", () => {
    const base = { correo_secuencia: "s2", citas: [cancelada] };
    expect(segmento({ ...base, correo_estado: "agendo", correo_paso: 7, correo_agendo_desde: "s1-e7" })).toBe("s3");
    expect(segmento({ ...base, creado_en: hace(10 * D) })).toBe("s3");
    expect(segmento({ ...base, creado_en: hace(3 * D) })).toBe("s1");
    expect(transicion({ ...base, creado_en: hace(3 * D) })).toEqual({ correo_secuencia: "s1" });
  });

  it("RN-24 · C15 · nadie revive y la regla no usa la red", () => {
    const red = vi.fn();
    vi.stubGlobal("fetch", red);
    try {
      // `baja` no va en esta lista: con la casilla de marketing marcada, la oferta `diagnostico` sale de ella (Spec
      // RN-27). Lo cubren RN-27 · C1, C3 y C4 en `secuencia-diagnostico.test.ts`.
      for (const correo_estado of ["rebote", "queja", "convertido"]) {
        const datos = { correo_secuencia: "s1", citas: [citaFutura], correo_estado };
        expect(segmento(datos), correo_estado).toBeNull();
        expect(transicion(datos), correo_estado).toBeNull();
      }
      expect(red).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("RN-24 · C16 · con consentimiento y sin nada por delante va a s3", () => {
    const datos = {
      correo_secuencia: "s1",
      correo_estado: "agendo",
      correo_paso: 4,
      correo_agendo_desde: "s1-e4",
      creado_en: hace(40 * D),
    };
    expect(segmento(datos)).toBe("s3");
    expect(transicion(datos)).toEqual({ correo_secuencia: "s3" });
  });

  it("RN-24 · C17 · la lista de RN-24 no deshace la vuelta de SE a s3", () => {
    const datos = {
      oferta: "escritura",
      correo_secuencia: "s3",
      correo_estado: "terminado",
      correo_paso: 3,
      lead_eventos: [{ correo_secuencia: "s3" }, { correo_secuencia: "se" }, { correo_secuencia: "s3" }],
    };
    for (const caso of [{}, { consentimiento_marketing: false }, { citas: [citaFutura] }]) {
      expect(segmento({ ...datos, ...caso }), JSON.stringify(caso)).toBeNull();
      expect(transicion({ ...datos, ...caso }), JSON.stringify(caso)).toBeNull();
    }
    expect(segmento({ ...datos, oferta: "diagnostico" })).toBe("s3");
    expect(transicion({ ...datos, oferta: "diagnostico" })).toBeNull();
  });

  it("RN-24 · C18 · la pasada guarda la transición completa", async () => {
    const { f } = await correr({
      leads: [
        datosBase({
          correo_secuencia: "s1",
          correo_estado: "activo",
          correo_paso: 3,
          citas: [{ estado: "agendada", inicio: en(1 * D) }],
        }),
        datosBase({
          id: L3,
          oferta: "escritura",
          correo_secuencia: "se",
          correo_estado: "terminado",
          correo_paso: 3,
          etapa_venta: "calificado",
          lead_eventos: [{ correo_secuencia: "s3" }],
        }),
      ],
    });

    expect(parches(f)).toHaveLength(2);
    expect(parchesDe(f, L2)).toHaveLength(1);
    expect(parchesDe(f, L2)[0].body).toEqual({
      correo_secuencia: "s2",
      correo_estado: "agendo",
      correo_agendo_desde: "s1-e3",
    });
    expect(parchesDe(f, L3)).toHaveLength(1);
    expect(parchesDe(f, L3)[0].body).toEqual({ correo_secuencia: "s3" });
    expect(lecturasSegmentos(f)).toHaveLength(1);
    expect(lecturasSegmentos(f)[0]).toMatch(/citas\([^)]*\binicio\b[^)]*\)/);
    for (const [u] of f.mock.calls) expect(url(u)).not.toContain(EMAIL);
  });

  it("RN-24 · C19 · nadie pierde su paso: el segmento espera la importación", async () => {
    for (const estado of ["pendiente", "fallida"]) {
      const { f, logger } = await correr({
        importacion: [{ estado }],
        leads: [datosBase({ creado_en: hace(20 * D) })],
      });
      expect(gets(f).filter(esImportacion), estado).toHaveLength(1);
      expect(parches(f), estado).toHaveLength(0);
      expect(jsonDe(logger.log), estado).toContainEqual(
        expect.objectContaining({ evento: "segmentos_esperando_importacion" }),
      );
      expect(textoLogs(logger)).not.toContain(EMAIL);
      expect(textoLogs(logger)).not.toContain(NOMBRE);
    }
  });
});

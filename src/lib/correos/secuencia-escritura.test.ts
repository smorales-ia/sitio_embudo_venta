import { describe, expect, it, vi } from "vitest";
import { empresa } from "@/config/empresa";
import { armarCorreoSe } from "@/content/email-escritura";
import { firmarToken, leerToken } from "@/lib/email/token";
import {
  armarSalidaSecuencia,
  codigoSeDelEvento,
  interesDecaidoSe,
  marcaDelEnvio,
  medirEventoSe,
  pasadaSecuenciaEscritura,
  salidaSe,
  siguienteCorreoSe,
  transicionSe,
  type FilaLeadSe,
} from "@/lib/correos/secuencia-escritura";

// RF-53 · secuencia SE de la oferta `escritura`: la app decide leyendo Supabase, arma 5 correos y los deja en la cola de
// salida. Todo con fetch, sleep, reloj y logger simulados: nunca red real ni la base de producción.
const SB = { url: "https://abcdefghijklmnopqrst.supabase.co", key: "sb_secret_x" };
const SECRETO = "secreto-de-prueba";
const SITIO = "https://ejemplo.cl";
const EMAIL = "ana.prueba@ejemplo.cl";
const NOMBRE = "Ana Prueba";
const UUID = "11111111-1111-4111-8111-111111111111";
const uid = (n: number) => `11111111-1111-4111-8111-${String(n).padStart(12, "0")}`;

const H = 3_600_000;
const D = 24 * H;
// Diciembre de 2026: Chile está en UTC-3.
const MARTES_10 = new Date("2026-12-15T13:00:00.000Z");
const MARTES_09 = new Date("2026-12-15T12:00:00.000Z");
const MARTES_0830 = new Date("2026-12-15T11:30:00.000Z");
const SABADO_10 = new Date("2026-12-19T13:00:00.000Z");
const VIERNES_1830 = new Date("2026-12-18T21:30:00.000Z");

const sinEspera = vi.fn(async () => {});
const loggerSimulado = () => ({ log: vi.fn(), error: vi.fn() });
const hace = (ahora: Date, ms: number) => new Date(ahora.getTime() - ms).toISOString();

interface FilaLead {
  id: string;
  [k: string]: unknown;
}

/** Una fila de `leads` con sus `citas` y `lead_eventos` embebidas, como la devuelve PostgREST. */
function lead(ahora: Date, o: Record<string, unknown> = {}): FilaLead {
  return {
    id: UUID,
    email: EMAIL,
    nombre: NOMBRE,
    empresa: "Estudio Prueba",
    oferta: "escritura",
    calificacion: "califica",
    consentimiento_marketing: true,
    etapa_venta: "calificado",
    operaciones_mes: "6-15",
    correo_secuencia: null,
    correo_paso: null,
    correo_estado: null,
    correo_ultimo_envio: null,
    correo_clics: null,
    creado_en: hace(ahora, 3 * H),
    citas: [],
    lead_eventos: [],
    ...o,
  };
}

/** Un lead que ya recibió correos de SE hasta `paso`, de hace tanto tiempo (creado hace 12 días). */
const enSe = (ahora: Date, id: string, o: Record<string, unknown>): FilaLead =>
  lead(ahora, { id, creado_en: hace(ahora, 12 * D), correo_secuencia: "se", correo_estado: "activo", ...o });

interface Simulado {
  leads?: unknown[];
  /** Estado con que responde la escritura en `salidas`. */
  salidasStatus?: number;
}

/** Supabase simulado: todo GET de `leads` devuelve las filas; el resto de lecturas, vacío; las escrituras se registran. */
function supabaseSimulado(o: Simulado = {}) {
  return vi.fn<typeof fetch>(async (url, init) => {
    const u = String(url);
    const metodo = init?.method ?? "GET";
    if (metodo === "GET") {
      return new Response(JSON.stringify(u.includes("/rest/v1/leads?") ? (o.leads ?? []) : []), { status: 200 });
    }
    if (u.includes("/rest/v1/salidas") && o.salidasStatus) return new Response("{}", { status: o.salidasStatus });
    return new Response(null, { status: metodo === "POST" ? 201 : 204 });
  });
}

type F = ReturnType<typeof supabaseSimulado>;
const cuerpoDe = (init: RequestInit | undefined) => JSON.parse(String(init?.body)) as Record<string, unknown>;
const escrituras = (f: F, metodo: "POST" | "PATCH", ruta: string) =>
  f.mock.calls
    .filter(([url, init]) => init?.method === metodo && String(url).includes(ruta))
    .map(([url, init]) => ({ url: String(url), headers: (init?.headers ?? {}) as Record<string, string>, body: cuerpoDe(init) }));
const salidas = (f: F) => escrituras(f, "POST", "/rest/v1/salidas");
const parchesLeads = (f: F) => escrituras(f, "PATCH", "/rest/v1/leads?");
const eventosCorreo = (f: F) => escrituras(f, "POST", "/rest/v1/correo_eventos");
const lecturasLeads = (f: F) =>
  f.mock.calls
    .filter(([url, init]) => (init?.method ?? "GET") === "GET" && String(url).includes("/rest/v1/leads?"))
    .map(([url]) => String(url));
const claves = (f: F) => salidas(f).map((s) => s.body.clave);
const parchesDe = (f: F, id: string) => parchesLeads(f).filter((p) => p.url.includes(`id=eq.${id}`));

async function correr(leads: unknown[], ahora: Date, extra: Simulado = {}) {
  const f = supabaseSimulado({ leads, ...extra });
  const logger = loggerSimulado();
  await pasadaSecuenciaEscritura({
    supabase: SB,
    sitio: SITIO,
    secreto: SECRETO,
    ahora,
    fetchImpl: f,
    sleep: sinEspera,
    logger,
  });
  return { f, logger };
}

/**
 * Dice si el filtro `or=(…)` de la lectura dejaría pasar la fila, como PostgREST: admite `and`, `or`, `eq`, `neq`, `lt`,
 * `gte`, `is.null` y `not.is.null`, y comparar un nulo nunca es verdadero. También sirve el filtro por un recurso
 * embebido (`alias:lead_eventos(…)` con `alias.columna=eq.valor`): sin filas que calcen, el alias queda nulo. Un
 * operador que no conoce hace fallar la prueba.
 */
function admiteLaLectura(url: string, fila: Record<string, unknown>): boolean {
  const params = new URL(url).searchParams;
  const valorDe = (columna: string): unknown => {
    const alias = new RegExp(`(?:^|,)${columna}:(\\w+)\\(`).exec(params.get("select") ?? "");
    if (!alias) return fila[columna] ?? null;
    const condiciones = [...params].filter(([clave]) => clave.startsWith(`${columna}.`));
    const filas = ((fila[alias[1]] ?? []) as Record<string, unknown>[]).filter((f) =>
      condiciones.every(([clave, condicion]) => {
        if (!condicion.startsWith("eq.")) throw new Error(`filtro no contemplado: ${clave}=${condicion}`);
        return String(f[clave.slice(columna.length + 1)]) === condicion.slice(3);
      }),
    );
    return filas.length > 0 ? filas : null;
  };
  const partes = (texto: string) => {
    const lista: string[] = [];
    let nivel = 0;
    let desde = 0;
    [...texto].forEach((c, i) => {
      if (c === "(") nivel++;
      if (c === ")") nivel--;
      if (c === "," && nivel === 0) {
        lista.push(texto.slice(desde, i));
        desde = i + 1;
      }
    });
    return [...lista, texto.slice(desde)];
  };
  const cumple = (expr: string): boolean => {
    const grupo = /^(and|or)\((.*)\)$/.exec(expr);
    if (grupo) return grupo[1] === "and" ? partes(grupo[2]).every(cumple) : partes(grupo[2]).some(cumple);
    const [columna, operador, ...resto] = expr.split(".");
    const valor = resto.join(".");
    const actual = valorDe(columna);
    if (operador === "is" && valor === "null") return actual === null;
    if (operador === "not" && valor === "is.null") return actual !== null;
    if (!["eq", "neq", "lt", "gte"].includes(operador)) throw new Error(`filtro no contemplado: ${expr}`);
    if (actual === null) return false;
    if (operador === "eq") return String(actual) === valor;
    if (operador === "neq") return String(actual) !== valor;
    const [a, b] = typeof actual === "number" ? [actual, Number(valor)] : [String(actual), valor];
    return operador === "lt" ? a < b : a >= b;
  };
  const filtro = new URL(url).searchParams.get("or");
  return filtro === null || cumple(`or${filtro}`);
}

describe("RF-53 · secuencia SE: entrada, mínimos y armado de 5 correos", () => {
  it("C1 · quién entra a SE recibe se-e1", async () => {
    const { f } = await correr([lead(MARTES_10)], MARTES_10);

    const lectura = lecturasLeads(f);
    expect(lectura.length).toBeGreaterThanOrEqual(1);
    expect(lectura[0]).toContain("oferta=eq.escritura");
    expect(lectura[0]).toContain("limit=50");

    const encoladas = salidas(f);
    expect(encoladas).toHaveLength(1);
    expect(encoladas[0].url).toContain("on_conflict=clave");
    expect(encoladas[0].body).toMatchObject({
      destino: "correo",
      tipo: "secuencia",
      clave: `secuencia:${UUID}:se-e1`,
      lead_id: UUID,
      carga: { destinatario: EMAIL, etiqueta: "se-e1" },
    });
    const carga = encoladas[0].body.carga as Record<string, unknown>;
    for (const campo of ["asunto", "html", "texto"]) {
      expect(typeof carga[campo]).toBe("string");
      expect((carga[campo] as string).length).toBeGreaterThan(0);
    }
    expect(carga.cabeceras).toEqual(expect.objectContaining({ "List-Unsubscribe": expect.any(String) }));
  });

  it("C2 · quién no entra a SE", async () => {
    const baseline = lead(MARTES_10, { id: uid(9) }); // gemelo de presencia: este sí entra
    const excluidos = [
      lead(MARTES_10, { id: uid(1), oferta: "diagnostico" }),
      lead(MARTES_10, { id: uid(2), calificacion: "no_es_para_ti" }),
      lead(MARTES_10, { id: uid(3), consentimiento_marketing: false }),
      lead(MARTES_10, { id: uid(4), citas: [{ estado: "agendada" }] }),
      lead(MARTES_10, { id: uid(5), citas: [{ estado: "hecha" }] }),
      lead(MARTES_10, { id: uid(6), creado_en: hace(MARTES_10, 1 * H) }),
      lead(MARTES_10, { id: uid(7), creado_en: hace(MARTES_10, 8 * D) }),
      lead(MARTES_10, { id: uid(8), correo_estado: "baja" }),
    ];
    const { f } = await correr([...excluidos, baseline], MARTES_10);

    expect(claves(f)).toEqual([`secuencia:${uid(9)}:se-e1`]);
    expect(parchesLeads(f).every((p) => p.url.includes(`id=eq.${uid(9)}`))).toBe(true);
    expect(parchesDe(f, uid(9))).toHaveLength(1);
    expect(eventosCorreo(f).map((e) => e.body.lead_id)).toEqual([uid(9)]);
    for (const e of excluidos) {
      expect(parchesDe(f, e.id)).toHaveLength(0);
    }
  });

  it("C3 · idempotente por clave y marca en Supabase", async () => {
    const f = supabaseSimulado({ leads: [lead(MARTES_10)] });
    const deps = { supabase: SB, sitio: SITIO, secreto: SECRETO, fetchImpl: f, sleep: sinEspera, logger: loggerSimulado() };
    await pasadaSecuenciaEscritura({ ...deps, ahora: MARTES_10 });
    const diezMinutos = new Date(MARTES_10.getTime() + 10 * 60_000);
    await pasadaSecuenciaEscritura({ ...deps, ahora: diezMinutos });

    const encoladas = salidas(f);
    expect(encoladas).toHaveLength(2);
    for (const s of encoladas) {
      expect(s.body.clave).toBe(`secuencia:${UUID}:se-e1`);
      expect(s.headers.Prefer).toContain("resolution=ignore-duplicates");
    }

    const parches = parchesDe(f, UUID);
    expect(parches).toHaveLength(2);
    expect(parches[0].body).toMatchObject({
      correo_secuencia: "se",
      correo_paso: 1,
      correo_estado: "activo",
      correo_ultimo_envio: MARTES_10.toISOString(),
      correo_clics: 0,
      interes: "frio",
    });
    const eventos = eventosCorreo(f);
    expect(eventos.length).toBeGreaterThanOrEqual(1);
    expect(eventos[0].body).toMatchObject({ lead_id: UUID, codigo: "se-e1", tipo: "enviado" });
  });

  it("C4 · se-e2 a los 3 días", async () => {
    const a = enSe(MARTES_10, uid(1), { correo_paso: 1, correo_ultimo_envio: hace(MARTES_10, 3 * D) });
    const b = enSe(MARTES_10, uid(2), { correo_paso: 1, correo_ultimo_envio: hace(MARTES_10, 2 * D) });
    const { f } = await correr([a, b], MARTES_10);

    expect(claves(f)).toEqual([`secuencia:${uid(1)}:se-e2`]);
    expect(salidas(f)[0].body).toMatchObject({ carga: { etiqueta: "se-e2" } });
    expect(parchesDe(f, uid(1))).toHaveLength(1);
    expect(parchesDe(f, uid(1))[0].body).toMatchObject({ correo_paso: 2 });
    expect(parchesDe(f, uid(2))).toHaveLength(0);
  });

  it("C5 · se-e3 a los 7 días y cierra la rama", async () => {
    const a = enSe(MARTES_10, uid(1), { correo_paso: 2, correo_ultimo_envio: hace(MARTES_10, 7 * D) });
    const cerrado = enSe(MARTES_10, uid(2), {
      correo_paso: 3,
      correo_estado: "terminado",
      correo_ultimo_envio: hace(MARTES_10, 14 * D),
    });
    const { f } = await correr([a, cerrado], MARTES_10);

    expect(claves(f)).toEqual([`secuencia:${uid(1)}:se-e3`]);
    expect(parchesDe(f, uid(1))[0].body).toMatchObject({ correo_paso: 3, correo_estado: "terminado" });
    expect(parchesDe(f, uid(2))).toHaveLength(0);
  });

  it("C6 · rama demo hecha manda se-e4", async () => {
    const demoHecha = (id: string, o: Record<string, unknown>) =>
      enSe(MARTES_10, id, {
        etapa_venta: "demo_hecha",
        citas: [{ estado: "hecha" }],
        lead_eventos: [
          { etapa_venta: "calificado", creado_en: hace(MARTES_10, 10 * D) },
          { etapa_venta: "demo_hecha", creado_en: hace(MARTES_10, 2 * D) },
        ],
        correo_ultimo_envio: hace(MARTES_10, 5 * D),
        ...o,
      });
    const entran = [
      demoHecha(uid(1), { correo_estado: "agendo", correo_paso: 1 }),
      demoHecha(uid(2), { correo_estado: "terminado", correo_paso: 3 }),
    ];
    const salen = [
      demoHecha(uid(3), { correo_estado: "baja", correo_paso: 1 }),
      demoHecha(uid(4), { correo_estado: "rebote", correo_paso: 1 }),
      demoHecha(uid(5), { correo_estado: "queja", correo_paso: 1 }),
    ];
    const { f } = await correr([...entran, ...salen], MARTES_10);

    expect(claves(f).sort()).toEqual([`secuencia:${uid(1)}:se-e4`, `secuencia:${uid(2)}:se-e4`]);
    for (const l of entran) {
      expect(parchesDe(f, l.id)).toHaveLength(1);
      expect(parchesDe(f, l.id)[0].body).toMatchObject({ correo_paso: 4, correo_estado: "activo" });
    }
    for (const l of salen) expect(parchesDe(f, l.id)).toHaveLength(0);
    expect(salidas(f).every((s) => (s.body.carga as { etiqueta: string }).etiqueta === "se-e4")).toBe(true);
  });

  it("C7 · se-e5 a los 7 días y nunca con prueba", async () => {
    const base = {
      correo_paso: 4,
      correo_ultimo_envio: hace(MARTES_10, 7 * D),
      lead_eventos: [{ etapa_venta: "demo_hecha", creado_en: hace(MARTES_10, 9 * D) }],
    };
    const a = enSe(MARTES_10, uid(1), { ...base, etapa_venta: "demo_hecha" });
    const conPrueba = enSe(MARTES_10, uid(2), {
      ...base,
      etapa_venta: "prueba",
      lead_eventos: [...base.lead_eventos, { etapa_venta: "prueba", creado_en: hace(MARTES_10, 3 * D) }],
    });
    const { f } = await correr([a, conPrueba], MARTES_10);

    expect(claves(f)).toEqual([`secuencia:${uid(1)}:se-e5`]);
    expect(parchesDe(f, uid(1))[0].body).toMatchObject({ correo_paso: 5, correo_estado: "terminado" });
    expect(parchesDe(f, uid(2)).map((p) => p.body)).toEqual([{ correo_estado: "convertido" }]);
  });

  it("RF-61 · C27: SE en demo_hecha no lee el paso de S1", async () => {
    // Desde RF-61 `correo_paso` también guarda el paso de S1: a quien viene de S1, SE lo trata como sin empezar.
    const demoHecha = (id: string, o: Record<string, unknown>) =>
      lead(MARTES_10, {
        id,
        creado_en: hace(MARTES_10, 30 * D),
        etapa_venta: "demo_hecha",
        citas: [{ estado: "hecha" }],
        lead_eventos: [{ etapa_venta: "demo_hecha", creado_en: hace(MARTES_10, 2 * D) }],
        correo_estado: "terminado",
        correo_ultimo_envio: hace(MARTES_10, 3 * D),
        ...o,
      });
    const deS1 = [
      demoHecha(uid(1), { correo_secuencia: "s1", correo_paso: 7 }),
      demoHecha(uid(2), { correo_secuencia: "s1", correo_paso: 4 }),
    ];
    // Gemelo: quien ya recibió los 5 correos de SE no recibe otro ni ocupa un cupo de la página.
    const completoSe = demoHecha(uid(3), { correo_secuencia: "se", correo_paso: 5 });

    for (const l of deS1) {
      expect(siguienteCorreoSe(l as unknown as FilaLeadSe, MARTES_10), `paso ${String(l.correo_paso)}`).toBe(4);
    }
    expect(siguienteCorreoSe(completoSe as unknown as FilaLeadSe, MARTES_10)).toBeNull();

    const { f } = await correr([...deS1, completoSe], MARTES_10);
    const url = lecturasLeads(f)[0];
    for (const l of deS1) expect(admiteLaLectura(url, l), `paso ${String(l.correo_paso)}`).toBe(true);
    expect(admiteLaLectura(url, completoSe)).toBe(false);

    expect(claves(f)).toEqual([`secuencia:${uid(1)}:se-e4`, `secuencia:${uid(2)}:se-e4`]);
    for (const l of deS1) {
      expect(parchesDe(f, l.id)).toHaveLength(1);
      expect(parchesDe(f, l.id)[0].body).toMatchObject({ correo_secuencia: "se", correo_paso: 4, correo_estado: "activo" });
    }
    expect(parchesDe(f, uid(3))).toHaveLength(0);
  });

  it("RF-61 · C27 · quien terminó la S1 y pasó a s3 sigue recibiendo se-e4 al llegar a demo_hecha", async () => {
    // Terminó la S1 (paso 7), el segmento lo pasó a s3 sin tocar paso ni estado y nunca estuvo en SE: el paso es de la
    // S1, así que no le puede quitar el cupo en la lectura de SE.
    const deS1EnS3 = lead(MARTES_10, {
      creado_en: hace(MARTES_10, 40 * D),
      etapa_venta: "demo_hecha",
      citas: [{ estado: "hecha" }],
      correo_secuencia: "s3",
      correo_estado: "terminado",
      correo_paso: 7,
      correo_ultimo_envio: hace(MARTES_10, 10 * D),
      lead_eventos: [{ etapa_venta: "demo_hecha", correo_secuencia: "s3", creado_en: hace(MARTES_10, 12 * D) }],
    });

    expect(siguienteCorreoSe(deS1EnS3 as unknown as FilaLeadSe, MARTES_10)).toBe(4);

    const { f } = await correr([deS1EnS3], MARTES_10);
    expect(admiteLaLectura(lecturasLeads(f)[0], deS1EnS3)).toBe(true);

    expect(claves(f)).toEqual([`secuencia:${UUID}:se-e4`]);
    expect(parchesDe(f, UUID)).toHaveLength(1);
    expect(parchesDe(f, UUID)[0].body).toMatchObject({ correo_secuencia: "se", correo_paso: 4, correo_estado: "activo" });
  });

  it("RF-62 · C6 · quien terminó SE completa y volvió a s3 no recibe otra vez se-e4", async () => {
    // Las dos vienen de s3 y pasaron por SE: la fila `se` de `lead_eventos` la dejó el trigger al entrar.
    const volvioAs3 = (id: string, correo_paso: number) =>
      lead(MARTES_10, {
        id,
        creado_en: hace(MARTES_10, 40 * D),
        etapa_venta: "demo_hecha",
        citas: [{ estado: "hecha" }],
        correo_secuencia: "s3",
        correo_estado: "terminado",
        correo_paso,
        correo_ultimo_envio: hace(MARTES_10, 10 * D),
        lead_eventos: [
          { etapa_venta: "calificado", correo_secuencia: "se", creado_en: hace(MARTES_10, 30 * D) },
          { etapa_venta: "demo_hecha", correo_secuencia: null, creado_en: hace(MARTES_10, 12 * D) },
        ],
      });
    const completa = volvioAs3(uid(1), 5);
    // Gemelo de presencia: quien cerró la rama corta (se-e3) y después tuvo su demo sí recibe se-e4.
    const ramaCorta = volvioAs3(uid(2), 3);

    expect(siguienteCorreoSe(completa as unknown as FilaLeadSe, MARTES_10)).toBeNull();
    expect(siguienteCorreoSe(ramaCorta as unknown as FilaLeadSe, MARTES_10)).toBe(4);

    const { f } = await correr([completa, ramaCorta], MARTES_10);
    const url = lecturasLeads(f)[0];
    expect(admiteLaLectura(url, ramaCorta)).toBe(true);
    expect(admiteLaLectura(url, completa)).toBe(false);

    expect(claves(f)).toEqual([`secuencia:${uid(2)}:se-e4`]);
    expect(parchesDe(f, uid(2))).toHaveLength(1);
    expect(parchesDe(f, uid(1))).toHaveLength(0);
    expect(eventosCorreo(f).map((e) => e.body.lead_id)).toEqual([uid(2)]);
  });

  it("C8 · nunca dos correos con menos de 2 días", async () => {
    const demoHecha = (id: string, ultimo: string) =>
      enSe(MARTES_10, id, {
        etapa_venta: "demo_hecha",
        correo_estado: "agendo",
        correo_paso: 1,
        lead_eventos: [{ etapa_venta: "demo_hecha", creado_en: hace(MARTES_10, 2 * D) }],
        correo_ultimo_envio: ultimo,
      });
    const ayer = demoHecha(uid(1), hace(MARTES_10, 1 * D));
    const dosDias = demoHecha(uid(2), hace(MARTES_10, 2 * D));
    const { f } = await correr([ayer, dosDias], MARTES_10);

    expect(claves(f)).toEqual([`secuencia:${uid(2)}:se-e4`]);
    expect(parchesDe(f, uid(1))).toHaveLength(0);
  });

  it("C9 · RN-11 horario hábil de Chile", async () => {
    for (const fuera of [SABADO_10, MARTES_0830, VIERNES_1830]) {
      const { f } = await correr([lead(fuera)], fuera);
      expect(salidas(f)).toHaveLength(0);
      expect(parchesLeads(f)).toHaveLength(0);
      expect(eventosCorreo(f)).toHaveLength(0);
    }
    const { f } = await correr([lead(MARTES_09)], MARTES_09);
    expect(claves(f)).toEqual([`secuencia:${UUID}:se-e1`]);
  });

  it("C10 · asuntos y botones literales del diseño §12.7", () => {
    const literales = [
      { asunto: "Así sale una escritura en menos de 5 minutos", boton: "Agendar una demo" },
      { asunto: "Lo que cambió en un estudio de Valparaíso", boton: "Agendar una demo" },
      { asunto: "Pruébalo con tu propia operación, gratis", boton: "Crear mi cuenta gratis" },
      { asunto: "Tu operación, ahora en tu cuenta", boton: "Crear mi cuenta gratis" },
      { asunto: "¿Qué te frenó?", boton: "Agendar 15 minutos" },
    ];
    const datos = {
      nombre: "Ana",
      operaciones: "6 a 15",
      enlaceAgenda: "https://ejemplo.cl/agendar?t=abc",
      enlaceBaja: "https://ejemplo.cl/email/baja?t=def",
      enlacePrivacidad: "https://ejemplo.cl/legal/privacidad",
      enlaceSaas: "https://juridico.iapro.cl/crear-cuenta?origen=embudo",
    };
    literales.forEach((esperado, i) => {
      const correo = armarCorreoSe(i + 1, datos);
      expect(correo.asunto).toBe(esperado.asunto);
      expect(correo.html).toContain(esperado.boton);
      expect(correo.texto).toContain(esperado.boton);
      for (const parte of [datos.enlaceBaja, datos.enlacePrivacidad, empresa.razonSocial, empresa.domicilio, empresa.emailPrivacidad]) {
        expect(correo.html).toContain(parte);
        expect(correo.texto).toContain(parte);
      }
      for (const texto of [correo.asunto, correo.html, correo.texto]) {
        expect(texto).not.toMatch(/IA que redacta/i);
        expect(texto).not.toMatch(/\b(OpenAI|Anthropic|Claude|GPT|Gemini)\b/i);
      }
    });
  });

  it("C11 · enlaces con token y UTM, sin datos personales", () => {
    const salida = armarSalidaSecuencia({
      lead: { id: UUID, email: EMAIL, nombre: NOMBRE, empresa: "Estudio Prueba", operaciones_mes: "6-15" },
      numero: 1,
      sitio: SITIO,
      secreto: SECRETO,
    });
    const tokenAgenda = firmarToken(UUID, "agendar", SECRETO);
    const tokenBaja = firmarToken(UUID, "baja", SECRETO);
    const enlaceAgenda = `${SITIO}/agendar?t=${tokenAgenda}&utm_source=email&utm_medium=se&utm_campaign=secuencia-se&utm_content=se-e1`;
    const enlaceBaja = `${SITIO}/email/baja?t=${tokenBaja}`;

    expect(salida.texto).toContain(enlaceAgenda);
    expect(salida.html.includes(enlaceAgenda) || salida.html.includes(enlaceAgenda.replaceAll("&", "&amp;"))).toBe(true);
    expect(salida.texto).toContain(enlaceBaja);
    expect(salida.html).toContain(enlaceBaja);
    // La cabecera de un clic apunta a la ruta de API (recibe el POST del lector de correo, RFC 8058), no a la página.
    expect(salida.cabeceras["List-Unsubscribe"]).toBe(`<${SITIO}/api/email/baja?t=${tokenBaja}>`);
    expect(salida.cabeceras["List-Unsubscribe"]).not.toContain(enlaceBaja);
    expect(salida.texto).not.toContain(`${SITIO}/api/email/baja`);
    expect(salida.html).not.toContain(`${SITIO}/api/email/baja`);
    expect(salida.cabeceras["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
    expect(salida.etiqueta).toBe("se-e1");
    expect(salida.destinatario).toBe(EMAIL);

    expect(leerToken(tokenAgenda, "agendar", SECRETO)).toBe(UUID);
    expect(leerToken(tokenAgenda, "baja", SECRETO)).toBeNull();

    const urls = [...salida.html.matchAll(/https?:\/\/[^\s"'<>)]+/g), ...salida.texto.matchAll(/https?:\/\/[^\s"'<>)]+/g)].map((m) => m[0]);
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      for (const dato of ["@", "%40", "ana.prueba", "Ana%20Prueba", "Ana+Prueba", "AnaPrueba"]) {
        expect(url).not.toContain(dato);
      }
    }
  });

  it("RF-54 · C5 · el botón al SaaS de SE lleva el token saas", () => {
    const datosLead = { id: UUID, email: EMAIL, nombre: NOMBRE, empresa: "Estudio Prueba", operaciones_mes: "6-15" };
    const token = firmarToken(UUID, "saas", SECRETO);

    for (let n = 1; n <= 5; n++) {
      const salida = armarSalidaSecuencia({ lead: datosLead, numero: n, sitio: SITIO, secreto: SECRETO });
      const esperada = `https://juridico.iapro.cl/crear-cuenta?origen=embudo&l=${token}&utm_source=email&utm_medium=se&utm_campaign=secuencia-se&utm_content=se-e${n}`;
      // Los correos 3 y 4 traen el botón al SaaS; si otro también lo trae, cumple lo mismo.
      if (n === 3 || n === 4) {
        expect(salida.texto).toContain(esperada);
        expect(salida.html.includes(esperada) || salida.html.includes(esperada.replaceAll("&", "&amp;"))).toBe(true);
      }
      for (const cuerpo of [salida.html, salida.texto]) {
        for (const url of cuerpo.match(/https:\/\/juridico\.iapro\.cl[^\s"'<>)]*/g) ?? []) {
          const limpia = url.replaceAll("&amp;", "&");
          expect(limpia).toBe(esperada);
          const l = new URL(limpia).searchParams.get("l");
          expect(leerToken(l, "saas", SECRETO)).toBe(UUID);
          expect(leerToken(l, "agendar", SECRETO)).toBeNull();
          for (const dato of ["@", "%40", "ana.prueba", "Ana%20Prueba", "Ana+Prueba"]) expect(url).not.toContain(dato);
        }
      }
    }
  });

  it("C12 · botón al SaaS sin datos personales y caso solo confirmado", () => {
    const datosLead = { id: UUID, email: EMAIL, nombre: NOMBRE, empresa: "Estudio Prueba", operaciones_mes: "6-15" };

    for (const n of [3, 4]) {
      const salida = armarSalidaSecuencia({ lead: datosLead, numero: n, sitio: SITIO, secreto: SECRETO });
      for (const texto of [salida.html, salida.texto]) {
        const crear = texto.match(/https:\/\/juridico\.iapro\.cl[^\s"'<>)]*/g) ?? [];
        expect(crear.length).toBeGreaterThan(0);
        for (const url of crear) {
          expect(url).toMatch(/^https:\/\/juridico\.iapro\.cl\/crear-cuenta\?origen=embudo&/);
          expect(url).toContain(`utm_content=se-e${n}`);
          for (const dato of ["@", "%40", "ana.prueba", "Ana%20Prueba", "Ana+Prueba"]) expect(url).not.toContain(dato);
        }
      }
    }

    const e2 = armarCorreoSe(2, {
      nombre: "Ana",
      operaciones: "6 a 15",
      enlaceAgenda: "https://ejemplo.cl/agendar?t=abc",
      enlaceBaja: "https://ejemplo.cl/email/baja?t=def",
      enlacePrivacidad: "https://ejemplo.cl/legal/privacidad",
      enlaceSaas: "https://juridico.iapro.cl/crear-cuenta?origen=embudo",
      casoConfirmado: false,
    });
    expect(e2.html).not.toContain("Valparaíso");
    expect(e2.texto).not.toContain("Valparaíso");
    expect(e2.texto).toMatch(/primera semana/i);
    // El asunto es literal del diseño y sí nombra Valparaíso.
    expect(e2.asunto).toBe("Lo que cambió en un estudio de Valparaíso");
  });

  it("C13 · lo que viene del lead va escapado", () => {
    for (let n = 1; n <= 5; n++) {
      const correo = armarCorreoSe(n, {
        nombre: "Ana <script>alert(1)</script>",
        operaciones: "6 a 15",
        enlaceAgenda: "https://ejemplo.cl/agendar?t=abc",
        enlaceBaja: "https://ejemplo.cl/email/baja?t=def",
        enlacePrivacidad: "https://ejemplo.cl/legal/privacidad",
        enlaceSaas: "https://juridico.iapro.cl/crear-cuenta?origen=embudo",
      });
      expect(correo.html).toContain("&lt;script&gt;");
      expect(correo.html).not.toContain("<script>");
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// RN-20 · medición por clic de la secuencia SE: eventos de Brevo → `correo_eventos` e `interes` de `leads`
// ---------------------------------------------------------------------------------------------------------------------
const EN_MEDICION = new Date("2026-12-15T15:00:00.000Z");
const ENLACE_VIDEOS = "https://embudo.example.cl/escritura/videos";
const ENLACE_AGENDA = "https://embudo.example.cl/agendar?t=1.x";
const URL_RPC = `${SB.url}/rest/v1/rpc/lead_correo_por_email`;

/** La fila que devuelve `lead_correo_por_email`: un lead de SE con 3 horas desde su último correo. */
const filaCorreo = (o: Record<string, unknown> = {}) => ({
  id: UUID,
  email: EMAIL,
  correo_secuencia: "se",
  correo_estado: "activo",
  correo_ultimo_envio: hace(EN_MEDICION, 3 * H),
  correo_ultimo_clic: null,
  correo_clics: 0,
  interes: "frio",
  ...o,
});

/** Supabase simulado para la medición: la función RPC devuelve las filas dadas; las escrituras se registran. */
function supabaseMedicion(filas: unknown[]) {
  return vi.fn<typeof fetch>(async (url, init) => {
    const metodo = init?.method ?? "GET";
    if (String(url) === URL_RPC) return new Response(JSON.stringify(filas), { status: 200 });
    return new Response(null, { status: metodo === "POST" ? 201 : 204 });
  });
}

async function medir(fila: Record<string, unknown> | null, evento: string, enlace?: string, codigo = "se-e2") {
  const f = supabaseMedicion(fila ? [fila] : []);
  const logger = loggerSimulado();
  const r = await medirEventoSe({
    supabase: SB,
    evento,
    codigo,
    email: EMAIL,
    fecha: EN_MEDICION,
    enlace,
    fetchImpl: f,
    sleep: sinEspera,
    logger,
  });
  return { f, r, logger };
}

describe("RN-20 · medición por clic de la secuencia SE", () => {
  it("RN-20 · C1 · el código sale de tags o de tag", () => {
    expect(codigoSeDelEvento({ tags: ["se-e3"] })).toBe("se-e3");
    expect(codigoSeDelEvento({ tag: '["se-e3"]' })).toBe("se-e3");
    expect(codigoSeDelEvento({ tags: ["s1-e3"] })).toBeNull();
    expect(codigoSeDelEvento({ event: "click" })).toBeNull();
    // `tag` también puede venir como texto simple, y solo existen se-e1 a se-e5.
    expect(codigoSeDelEvento({ tag: "se-e5" })).toBe("se-e5");
    expect(codigoSeDelEvento({ tags: ["se-e6"] })).toBeNull();
  });

  it("RN-20 · C3 · el primer clic en otro enlace deja tibio", async () => {
    const { f, r } = await medir(filaCorreo(), "click", ENLACE_VIDEOS);
    expect(r.ok).toBe(true);
    const parches = parchesLeads(f);
    expect(parches).toHaveLength(1);
    expect(parches[0].url).toBe(`${SB.url}/rest/v1/leads?id=eq.${UUID}`);
    expect(parches[0].body).toEqual({
      correo_clics: 1,
      correo_ultimo_clic: EN_MEDICION.toISOString(),
      interes: "tibio",
    });
    expect(eventosCorreo(f)).toHaveLength(1);
  });

  it("RN-20 · C4 · dos clics dejan caliente", async () => {
    const { f } = await medir(filaCorreo({ correo_clics: 1, interes: "tibio" }), "click", ENLACE_VIDEOS);
    const parches = parchesLeads(f);
    expect(parches).toHaveLength(1);
    expect(parches[0].body).toMatchObject({ correo_clics: 2, interes: "caliente" });
  });

  it("RN-20 · C5 · un clic en el enlace del SaaS deja caliente", async () => {
    const { f } = await medir(
      filaCorreo(),
      "click",
      "https://juridico.iapro.cl/crear-cuenta?origen=embudo&utm_source=email",
    );
    const parches = parchesLeads(f);
    expect(parches).toHaveLength(1);
    expect(parches[0].body).toMatchObject({ correo_clics: 1, interes: "caliente" });
  });

  it("RN-20 · C6 · el clic que no cuenta no escribe nada", async () => {
    // Gemelo de presencia: el mismo clic, 3 horas después del envío, sí escribe.
    const cuenta = await medir(filaCorreo(), "click", ENLACE_VIDEOS);
    expect(eventosCorreo(cuenta.f)).toHaveLength(1);
    expect(parchesLeads(cuenta.f)).toHaveLength(1);

    const casos: [Record<string, unknown>, string][] = [
      [filaCorreo({ correo_ultimo_envio: hace(EN_MEDICION, 90_000) }), ENLACE_VIDEOS],
      [filaCorreo(), "https://embudo.example.cl/email/baja?t=1.x"],
      [filaCorreo(), "https://embudo.example.cl/legal/privacidad"],
    ];
    for (const [fila, enlace] of casos) {
      const { f, r } = await medir(fila, "click", enlace);
      expect(r.ok).toBe(true);
      expect(eventosCorreo(f)).toHaveLength(0);
      expect(parchesLeads(f)).toHaveLength(0);
    }
  });

  it("RN-20 · C7 · la apertura solo se guarda", async () => {
    const { f, r } = await medir(filaCorreo({ interes: "tibio" }), "unique_opened");
    expect(r.ok).toBe(true);
    const eventos = eventosCorreo(f);
    expect(eventos).toHaveLength(1);
    expect(eventos[0].body).toMatchObject({ lead_id: UUID, codigo: "se-e2", tipo: "apertura" });
    expect(parchesLeads(f)).toHaveLength(0);
  });

  it("RN-20 · C8 · rebote y queja quedan como evento", async () => {
    for (const [evento, tipo] of [
      ["hard_bounce", "rebote"],
      ["spam", "queja"],
      ["unsubscribed", "baja"],
    ] as const) {
      const { f } = await medir(filaCorreo(), evento);
      const eventos = eventosCorreo(f);
      expect(eventos).toHaveLength(1);
      expect(eventos[0].body).toMatchObject({ lead_id: UUID, codigo: "se-e2", tipo });
      // Quién sale de la secuencia y qué se escribe en `leads` lo decide RN-19 (bloque 5): aquí solo se mide el evento.
    }
  });

  it("RN-20 · C9 · el decaimiento es a 7 y 30 días", () => {
    const ahora = EN_MEDICION;
    expect(interesDecaidoSe({ interes: "caliente", correo_ultimo_clic: hace(ahora, 8 * D) }, ahora)).toBe("tibio");
    expect(interesDecaidoSe({ interes: "tibio", correo_ultimo_clic: hace(ahora, 31 * D) }, ahora)).toBe("frio");
    expect(interesDecaidoSe({ interes: "caliente", correo_ultimo_clic: hace(ahora, 6 * D) }, ahora)).toBeUndefined();
  });

  it("RN-20 · C10 · la pasada guarda el interés decaído", async () => {
    const reciente = hace(MARTES_10, D); // no toca ningún correo: se-e2 pide 3 días
    const leads = [
      enSe(MARTES_10, uid(1), { correo_paso: 1, correo_ultimo_envio: reciente, interes: "caliente", correo_ultimo_clic: hace(MARTES_10, 8 * D) }),
      enSe(MARTES_10, uid(2), { correo_paso: 1, correo_ultimo_envio: reciente, interes: "tibio", correo_ultimo_clic: hace(MARTES_10, 31 * D) }),
      enSe(MARTES_10, uid(3), { correo_paso: 1, correo_ultimo_envio: reciente, interes: "caliente", correo_ultimo_clic: hace(MARTES_10, 6 * D) }),
    ];
    const { f } = await correr(leads, MARTES_10);
    expect(parchesDe(f, uid(1)).map((p) => p.body)).toEqual([{ interes: "tibio" }]);
    expect(parchesDe(f, uid(1))[0].url).toBe(`${SB.url}/rest/v1/leads?id=eq.${uid(1)}`);
    expect(parchesDe(f, uid(2)).map((p) => p.body)).toEqual([{ interes: "frio" }]);
    // Gemelo de presencia: quien aún no cumple los 7 días queda como estaba.
    expect(parchesDe(f, uid(3))).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// RN-19 · salida de la secuencia SE: quien agenda, convierte, se da de baja, rebota o marca spam no vuelve
// ---------------------------------------------------------------------------------------------------------------------
describe("RN-19 · salida de la secuencia SE", () => {
  /** El PATCH condicional que saca de SE a un lead `activo`: la condición también va en el filtro de la URL. */
  const URL_SALIDA = `${SB.url}/rest/v1/leads?id=eq.${UUID}&correo_secuencia=eq.se&correo_estado=eq.activo`;
  /** Un lead `activo` en SE que ya recibió se-e2, de hace 3 días (todavía no le toca se-e3, que pide 7). */
  const activoEnPaso2 = (o: Record<string, unknown> = {}) =>
    enSe(MARTES_10, UUID, { correo_paso: 2, correo_ultimo_envio: hace(MARTES_10, 3 * D), ...o });

  it("RF-55 · C23 · convertido saca de SE solo a un activo", () => {
    expect(salidaSe("convertido")).toEqual({ cuerpo: { correo_estado: "convertido" }, soloActivo: true });
    expect(salidaSe("baja")).toEqual({
      cuerpo: { correo_estado: "baja", consentimiento_marketing: false },
      soloActivo: false,
    });
    expect(salidaSe("apertura")).toBeNull();
  });

  it("RN-19 · C1 · quien ya salió no vuelve a la secuencia", async () => {
    const estados = ["agendo", "convertido", "baja", "rebote", "queja", "terminado"];
    const fuera = estados.map((estado, i) =>
      enSe(MARTES_10, uid(i + 1), {
        correo_paso: 2,
        correo_estado: estado,
        correo_ultimo_envio: hace(MARTES_10, 8 * D),
      }),
    );
    // Gemelo de presencia: un lead nuevo de la misma pasada sí entra con se-e1.
    const entra = lead(MARTES_10, { id: uid(9) });
    const { f } = await correr([...fuera, entra], MARTES_10);

    expect(claves(f)).toEqual([`secuencia:${uid(9)}:se-e1`]);
    for (const l of fuera) {
      expect(transicionSe(l as unknown as FilaLeadSe, MARTES_10)).toBeNull();
      expect(parchesDe(f, l.id)).toHaveLength(0);
      expect(eventosCorreo(f).filter((e) => e.body.lead_id === l.id)).toHaveLength(0);
    }
    expect(parchesDe(f, uid(9))).toHaveLength(1);
  });

  it("RN-19 · C2 · un lead de otra secuencia no entra a SE", async () => {
    const deLaS1 = lead(MARTES_10, { id: uid(1), correo_secuencia: "s1", correo_estado: null });
    // Gemelo de presencia: el mismo lead sin secuencia ajena sí entra.
    const libre = lead(MARTES_10, { id: uid(9) });
    const { f } = await correr([deLaS1, libre], MARTES_10);

    expect(claves(f)).toEqual([`secuencia:${uid(9)}:se-e1`]);
    expect(parchesDe(f, uid(1))).toHaveLength(0);
    expect(eventosCorreo(f).some((e) => e.body.lead_id === uid(1))).toBe(false);
  });

  it("RF-62 · C7 · quien viene de s3 o s4 entra a SE", () => {
    const fila = (o: Record<string, unknown>) =>
      lead(MARTES_10, { etapa_venta: null, creado_en: hace(MARTES_10, 1 * D), ...o }) as unknown as FilaLeadSe;

    for (const correo_secuencia of ["s3", "s4", "ninguna"]) {
      expect(siguienteCorreoSe(fila({ correo_secuencia }), MARTES_10), correo_secuencia).toBe(1);
    }
    for (const correo_secuencia of ["s1", "s2"]) {
      expect(siguienteCorreoSe(fila({ correo_secuencia }), MARTES_10), correo_secuencia).toBeNull();
    }
    const viejo = fila({ correo_secuencia: "s3", creado_en: hace(MARTES_10, 8 * D) });
    expect(siguienteCorreoSe(viejo, MARTES_10)).toBeNull();
    expect(marcaDelEnvio(fila({ correo_secuencia: "s3" }), 1, MARTES_10)).toMatchObject({
      correo_secuencia: "se",
      correo_clics: 0,
      interes: "frio",
    });
  });

  it("RN-25 · C4 · la entrada a SE también espera 2 días desde el último correo", async () => {
    // Todos los segmentos desde los que se entra a SE (RF-62 · Respuesta P2), no solo quien no tiene ninguno.
    for (const correo_secuencia of [null, "s3", "s4", "ninguna"]) {
      const reciente = lead(MARTES_10, { id: uid(1), correo_secuencia, correo_ultimo_envio: hace(MARTES_10, 1 * D) });
      const gemelo = lead(MARTES_10, { id: uid(2), correo_secuencia, correo_ultimo_envio: hace(MARTES_10, 2 * D) });
      const { f } = await correr([reciente, gemelo], MARTES_10);

      expect(claves(f), String(correo_secuencia)).toEqual([`secuencia:${uid(2)}:se-e1`]);
      expect(parchesDe(f, uid(1)), String(correo_secuencia)).toHaveLength(0);
      expect(parchesDe(f, uid(2))).toHaveLength(1);
    }
  });

  it("RN-19 · C3 · quien agenda sale con su último correo", async () => {
    const { f } = await correr([activoEnPaso2({ citas: [{ estado: "agendada" }] })], MARTES_10);

    const parches = parchesLeads(f);
    expect(parches).toHaveLength(1);
    expect(parches[0].url).toBe(URL_SALIDA);
    expect(parches[0].body).toEqual({ correo_estado: "agendo", correo_agendo_desde: "se-e2" });
    expect(salidas(f)).toHaveLength(0);

    // Gemelo de presencia: una cita cancelada no es haber agendado.
    const cancelada = await correr([activoEnPaso2({ citas: [{ estado: "cancelada" }] })], MARTES_10);
    expect(parchesLeads(cancelada.f)).toHaveLength(0);
  });

  it("RN-19 · C4 · quien convierte sale de la secuencia", async () => {
    for (const etapa of ["prueba", "cliente"]) {
      const { f } = await correr([activoEnPaso2({ etapa_venta: etapa })], MARTES_10);
      const parches = parchesLeads(f);
      expect(parches).toHaveLength(1);
      expect(parches[0].url).toBe(URL_SALIDA);
      expect(parches[0].body).toEqual({ correo_estado: "convertido" });
      expect(salidas(f)).toHaveLength(0);
    }

    // Gemelo de presencia: con una etapa que no es de conversión no se escribe ninguna salida.
    const { f } = await correr([activoEnPaso2({ etapa_venta: "demo_agendada" })], MARTES_10);
    expect(parchesLeads(f)).toHaveLength(0);
  });
});

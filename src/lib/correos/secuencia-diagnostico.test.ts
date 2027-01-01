import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { armarCorreoS2, armarInvitacionS3, armarQuincenalS3, contenidoS3, type CatalogoS3 } from "@/content/email-campana";
import { armarCorreoS1, TOTAL_CORREOS_S1 } from "@/content/email-s1";
import { ESPERA_DIAS_S1, pasadaSecuenciaDiagnostico } from "@/lib/correos/secuencia-diagnostico";
import { pasadaSegmentos, segmentoDe, transicionSegmento } from "@/lib/correos/segmentos";
import { firmarToken } from "@/lib/email/token";
import { leadDelContacto } from "@/lib/embudo";
import { leadSchema } from "@/lib/lead";
import { toLeadRow } from "@/lib/supabase";

// RF-65 · el banco de casos de S3 (diseño §6.4) trae demostraciones del pilar 1: para ver la rotación se cambia solo el catálogo de `contenidoS3`; la
// elección y el armado son los reales. Con `catalogo` en null (todas las demás pruebas) no cambia nada.
const banco = vi.hoisted(() => ({ catalogo: null as unknown }));
vi.mock("@/content/email-campana", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/content/email-campana")>();
  return {
    ...real,
    contenidoS3: (...[n, proceso, catalogo]: Parameters<typeof real.contenidoS3>) =>
      real.contenidoS3(n, proceso, (banco.catalogo as typeof catalogo) ?? catalogo),
  };
});

// RF-61 · el motor de S1 sobre Supabase: la app decide leyendo `leads`, arma y encola. Supabase simulado, reloj
// inyectado, datos inventados.
const SB = { url: "https://abcdefghijklmnopqrst.supabase.co", key: "sb_secret_x" };
const REST = `${SB.url}/rest/v1`;
const SITIO = "https://sitio-prueba.cl";
const SECRETO = "secreto-de-prueba";
// Martes 29 de diciembre de 2026, 10:00 en Chile.
const AHORA = new Date("2026-12-29T13:00:00.000Z");
const ID = "00000000-0000-4000-8000-000000000001";
const EMAIL = "ana@empresa-prueba.cl";
const TELEFONO = "+56900000000";
const HORA = 3_600_000;
const DIA = 24 * HORA;
const CLAVE_E1 = `secuencia:${ID}:s1-e1`;

/** La fila de Ana como la entrega PostgREST (C9); `cambios` pisa cualquier campo. */
function filaLeadS1(ahora: Date, cambios: Record<string, unknown> = {}) {
  return {
    id: ID,
    email: EMAIL,
    nombre: "Ana Prueba",
    empresa: "Empresa Prueba",
    oferta: "diagnostico",
    calificacion: "califica",
    consentimiento_marketing: true,
    proceso_principal: "ventas",
    tamano_empresa: "11-50",
    telefono: TELEFONO,
    citas: [] as Array<{ estado: string }>,
    correo_secuencia: null,
    correo_estado: null,
    correo_paso: null,
    correo_ultimo_envio: null,
    correo_ultimo_clic: null,
    interes: null,
    creado_en: new Date(ahora.getTime() - 3 * HORA).toISOString(),
    ...cambios,
  };
}

const hace = (ms: number, ahora = AHORA) => new Date(ahora.getTime() - ms).toISOString();

/** Un lead que ya va en la secuencia: `activo`, en el paso `paso`, con el último envío hace `envio` ms. */
const enS1 = (paso: number, envio: number, cambios: Record<string, unknown> = {}) =>
  filaLeadS1(AHORA, {
    correo_secuencia: "s1",
    correo_estado: "activo",
    correo_paso: paso,
    correo_ultimo_envio: hace(envio),
    creado_en: hace(30 * DIA),
    ...cambios,
  });

function supabaseSimulado(filas: unknown[], o: { salidas?: number; patch?: number } = {}) {
  return vi.fn<typeof fetch>(async (url, init) => {
    const u = String(url);
    const metodo = init?.method ?? "GET";
    if (metodo === "GET") {
      return new Response(JSON.stringify(u.startsWith(`${REST}/leads?`) ? filas : []), { status: 200 });
    }
    if (metodo === "PATCH") {
      return o.patch ? new Response("{}", { status: o.patch }) : new Response(null, { status: 204 });
    }
    if (o.salidas && u.startsWith(`${REST}/salidas`)) return new Response("{}", { status: o.salidas });
    return new Response(null, { status: 201 });
  });
}
type F = ReturnType<typeof supabaseSimulado>;

const llamadas = (f: F) =>
  f.mock.calls.map(([u, init]) => ({
    url: String(u),
    metodo: init?.method ?? "GET",
    headers: (init?.headers ?? {}) as Record<string, string>,
    body: init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined,
  }));
const salidas = (f: F) => llamadas(f).filter((c) => c.metodo === "POST" && c.url.startsWith(`${REST}/salidas`));
const parches = (f: F) => llamadas(f).filter((c) => c.metodo === "PATCH" && c.url.startsWith(`${REST}/leads`));
const eventos = (f: F) => llamadas(f).filter((c) => c.metodo === "POST" && c.url.startsWith(`${REST}/correo_eventos`));
const lecturasLeads = (f: F) => llamadas(f).filter((c) => c.metodo === "GET" && c.url.startsWith(`${REST}/leads?`));
// La lectura de S1 (la de S2 puede ir en la misma petición o en otra, también de `leads`).
const lecturasS1 = (f: F) => lecturasLeads(f).filter((c) => decodeURIComponent(c.url).includes("correo_secuencia.eq.s1"));

type Carga = {
  destinatario: string;
  asunto: string;
  html: string;
  texto: string;
  etiqueta: string;
  cabeceras: Record<string, string>;
};
const cargaDe = (f: F) => salidas(f)[0].body?.carga as Carga;

async function pasada(f: F, extra: { ahora?: Date; importacionS1Hecha?: boolean } = {}) {
  const logger = { log: vi.fn(), error: vi.fn() };
  await pasadaSecuenciaDiagnostico({
    supabase: SB,
    sitio: SITIO,
    secreto: SECRETO,
    ahora: AHORA,
    importacionS1Hecha: true,
    fetchImpl: f,
    sleep: vi.fn(async () => {}),
    logger,
    ...extra,
  });
  return logger;
}
const textoLogs = (l: { log: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> }) =>
  [...l.log.mock.calls, ...l.error.mock.calls].map(([m]) => String(m)).join("\n");

describe("RF-61 · S1 sobre Supabase", () => {
  it("C8 · S1 no decide sin la importación hecha", async () => {
    const f = supabaseSimulado([filaLeadS1(AHORA)]);
    const logger = await pasada(f, { importacionS1Hecha: false });
    expect(f).not.toHaveBeenCalled();
    expect(textoLogs(logger)).toContain("s1_esperando_importacion");
    expect(textoLogs(logger)).not.toContain(EMAIL);
  });

  it("C9 · S1 con el estado en Supabase: entra y recibe s1-e1", async () => {
    // Sin segmento y con el segmento `s1` ya calculado (RF-62).
    for (const fila of [filaLeadS1(AHORA), filaLeadS1(AHORA, { correo_secuencia: "s1" })]) {
      const f = supabaseSimulado([fila]);
      await pasada(f);

      const lecturas = lecturasS1(f);
      expect(lecturas).toHaveLength(1);
      expect(decodeURIComponent(lecturas[0].url)).toContain("citas(");
      // Todo se lee de `leads` con sus tablas embebidas: nada se pide aparte ni por lead.
      expect(llamadas(f).filter((c) => c.metodo === "GET")).toHaveLength(lecturasLeads(f).length);
      // Una de S1, una de S2, desde RF-65 una de S3 y, desde RF-66, una de S4.
      expect(lecturasLeads(f).length).toBeLessThanOrEqual(4);

      const encoladas = salidas(f);
      expect(encoladas).toHaveLength(1);
      expect(encoladas[0].body).toMatchObject({
        destino: "correo",
        tipo: "secuencia",
        clave: CLAVE_E1,
        lead_id: ID,
      });

      const utm = "utm_source=email&utm_medium=s1&utm_campaign=secuencia-s1&utm_content=s1-e1";
      const esperado = armarCorreoS1(1, {
        nombre: "Ana",
        empresa: "Empresa Prueba",
        proceso: "ventas",
        tamano: "11-50",
        enlaceAgenda: `${SITIO}/agendar?t=${firmarToken(ID, "agendar", SECRETO)}&${utm}`,
        enlaceBaja: `${SITIO}/email/baja?t=${firmarToken(ID, "baja", SECRETO)}`,
        enlacePrivacidad: `${SITIO}/legal/privacidad`,
      });
      const carga = cargaDe(f);
      expect(carga.destinatario).toBe(EMAIL);
      expect(carga.etiqueta).toBe("s1-e1");
      expect(carga.asunto).toBe(esperado.asunto);
      expect(carga.html).toBe(esperado.html);
      expect(carga.texto).toBe(esperado.texto);
      expect(JSON.stringify(carga)).not.toContain(TELEFONO);

      const marcas = parches(f);
      expect(marcas).toHaveLength(1);
      expect(marcas[0].url).toBe(`${REST}/leads?id=eq.${ID}`);
      expect(marcas[0].body).toEqual({
        correo_secuencia: "s1",
        correo_paso: 1,
        correo_estado: "activo",
        correo_ultimo_envio: AHORA.toISOString(),
        correo_clics: 0,
        interes: "frio",
      });
      const enviados = eventos(f);
      expect(enviados).toHaveLength(1);
      expect(enviados[0].body).toMatchObject({ lead_id: ID, codigo: "s1-e1", tipo: "enviado" });

      // Orden (RO-06): primero se encola, después se marca y al final el evento.
      const orden = llamadas(f)
        .filter((c) => c.metodo !== "GET")
        .map((c) => `${c.metodo} ${c.url.slice(REST.length + 1).split("?")[0]}`);
      expect(orden).toEqual(["POST salidas", "PATCH leads", "POST correo_eventos"]);
    }
  });

  it("C10 · RN-09 y RN-19: quién no entra", async () => {
    // Gemelo de presencia: la fila base sí entra.
    const base = supabaseSimulado([filaLeadS1(AHORA)]);
    await pasada(base);
    expect(salidas(base)).toHaveLength(1);

    const casos: Array<Record<string, unknown>> = [
      { oferta: "escritura" },
      { calificacion: "no_es_momento" },
      { consentimiento_marketing: false },
      { citas: [{ estado: "agendada" }] },
      { citas: [{ estado: "hecha" }] },
      { creado_en: hace(HORA) },
      { creado_en: hace(8 * DIA) },
      { correo_estado: "terminado" },
      { correo_secuencia: "se" },
    ];
    for (const cambios of casos) {
      const f = supabaseSimulado([filaLeadS1(AHORA, cambios)]);
      await pasada(f);
      expect(salidas(f), JSON.stringify(cambios)).toHaveLength(0);
      expect(parches(f), JSON.stringify(cambios)).toHaveLength(0);
    }
  });

  it("C11 · RN-10: los mismos mínimos y el 7 termina", async () => {
    const minimos: Array<[number, number]> = [
      [2, 2],
      [3, 2],
      [4, 3],
      [5, 3],
      [6, 4],
      [7, 7],
    ];
    for (const [n, dias] of minimos) {
      const fila = enS1(n - 1, dias * DIA);

      const antes = supabaseSimulado([fila]);
      await pasada(antes, { ahora: new Date(AHORA.getTime() - 60_000) });
      expect(lecturasS1(antes), `e${n} antes`).toHaveLength(1);
      expect(salidas(antes), `e${n} antes`).toHaveLength(0);
      expect(parches(antes), `e${n} antes`).toHaveLength(0);

      const justo = supabaseSimulado([fila]);
      await pasada(justo);
      expect(salidas(justo), `e${n}`).toHaveLength(1);
      expect(salidas(justo)[0].body).toMatchObject({ clave: `secuencia:${ID}:s1-e${n}` });
      expect(cargaDe(justo).etiqueta).toBe(`s1-e${n}`);
      const marcas = parches(justo);
      expect(marcas, `e${n}`).toHaveLength(1);
      expect(marcas[0].url).toBe(`${REST}/leads?id=eq.${ID}`);
      expect(marcas[0].body).toMatchObject({
        correo_paso: n,
        correo_estado: n === 7 ? "terminado" : "activo",
        correo_ultimo_envio: AHORA.toISOString(),
      });
      // Solo el correo 1 estrena la medición.
      expect(marcas[0].body).not.toHaveProperty("correo_clics");
      expect(marcas[0].body).not.toHaveProperty("interes");
    }

    const despues = supabaseSimulado([enS1(7, 30 * DIA)]);
    await pasada(despues);
    expect(lecturasS1(despues)).toHaveLength(1);
    expect(salidas(despues)).toHaveLength(0);
  });

  it("C12 · RN-11: fuera del horario hábil no hace nada", async () => {
    const sabado = new Date("2026-12-26T13:00:00.000Z"); // 10:00 en Chile
    const tarde = new Date("2026-12-29T21:00:00.000Z"); // 18:00 en Chile
    for (const ahora of [sabado, tarde]) {
      const f = supabaseSimulado([filaLeadS1(ahora)]);
      await pasada(f, { ahora });
      expect(f).not.toHaveBeenCalled();
    }
    const habil = supabaseSimulado([filaLeadS1(AHORA)]);
    await pasada(habil);
    expect(salidas(habil)).toHaveLength(1);
  });

  it("C13 · RN-13: enlaces con token del lead y sus UTM", async () => {
    const f = supabaseSimulado([enS1(1, 2 * DIA)]);
    await pasada(f);
    const carga = cargaDe(f);
    const tokenBaja = firmarToken(ID, "baja", SECRETO);
    const agenda = `${SITIO}/agendar?t=${firmarToken(ID, "agendar", SECRETO)}&utm_source=email&utm_medium=s1&utm_campaign=secuencia-s1&utm_content=s1-e2`;
    const html = carga.html.replaceAll("&amp;", "&");
    expect(html).toContain(agenda);
    expect(html).toContain(`${SITIO}/email/baja?t=${tokenBaja}`);
    expect(carga.cabeceras).toEqual({
      "List-Unsubscribe": `<${SITIO}/api/email/baja?t=${tokenBaja}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    });
    const urls = [html, carga.texto, ...Object.values(carga.cabeceras)].join(" ").match(/https?:\/\/[^\s"<>]+/g) ?? [];
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      const sinToken = url.replace(/t=[^&]+/, "t=");
      expect(sinToken).not.toContain("@");
      expect(sinToken).not.toContain("%40");
      expect(sinToken).not.toContain("Ana");
    }
  });

  it("C14 · RN-14 y RN-12: agendar, retirar el consentimiento y el interés que baja", async () => {
    // Gemelo de presencia: sin cita y con consentimiento, a este lead le tocaría `s1-e5`.
    const normal = supabaseSimulado([enS1(4, 10 * DIA)]);
    await pasada(normal);
    expect(salidas(normal)).toHaveLength(1);

    const agendo = supabaseSimulado([enS1(4, 10 * DIA, { citas: [{ estado: "agendada" }] })]);
    await pasada(agendo);
    const a = parches(agendo);
    expect(a).toHaveLength(1);
    for (const trozo of [`id=eq.${ID}`, "correo_secuencia=eq.s1", "correo_estado=eq.activo"]) {
      expect(a[0].url).toContain(trozo);
    }
    expect(a[0].body).toEqual({ correo_estado: "agendo", correo_agendo_desde: "s1-e4" });
    expect(salidas(agendo)).toHaveLength(0);

    const retiro = supabaseSimulado([enS1(4, 10 * DIA, { consentimiento_marketing: false })]);
    await pasada(retiro);
    // La lectura no puede dejar fuera a quien retiró el consentimiento: hay que sacarlo de la secuencia.
    expect(lecturasS1(retiro)[0].url).not.toMatch(/&consentimiento_marketing=(is|eq)\.true/);
    const r = parches(retiro);
    expect(r).toHaveLength(1);
    expect(r[0].url).toContain(`id=eq.${ID}`);
    expect(r[0].body).toEqual({ correo_estado: "baja" });
    expect(salidas(retiro)).toHaveLength(0);

    const enfria = supabaseSimulado([enS1(4, DIA, { interes: "caliente", correo_ultimo_clic: hace(8 * DIA) })]);
    await pasada(enfria);
    const e = parches(enfria);
    expect(e).toHaveLength(1);
    expect(e[0].url).toContain(`id=eq.${ID}`);
    expect(e[0].body).toEqual({ interes: "tibio" });
    expect(salidas(enfria)).toHaveLength(0);
  });

  it("RF-61: la página de S1 no deja fuera a quien va a mitad", async () => {
    const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
    const filas = (desde: number, cuantas: number, crear: (id: string) => Record<string, unknown>) =>
      Array.from({ length: cuantas }, (_, i) => crear(uid(desde + i)));
    const porEntrar = (id: string) => filaLeadS1(AHORA, { id });
    const yaAgendo = (id: string) => enS1(4, 10 * DIA, { id, citas: [{ estado: "agendada" }] });
    const idsAgendo = (f: F) =>
      parches(f)
        .filter((p) => p.body?.correo_estado === "agendo")
        .map((p) => new URL(p.url).searchParams.get("id"));

    // (b) El tope es de correos: de 60 que deben recibir s1-e1 salen exactamente 50, y solo esos quedan marcados.
    const entran = supabaseSimulado(filas(1, 60, porEntrar));
    await pasada(entran);

    // (a) La lectura trae mucho más que una tanda de correos.
    const url = lecturasS1(entran)[0].url;
    expect(url).not.toMatch(/[?&]limit=50(&|$)/);
    expect(url).toMatch(/[?&]limit=1000(&|$)/);

    expect(salidas(entran)).toHaveLength(50);
    expect(salidas(entran).every((s) => s.body?.destino === "correo")).toBe(true);
    expect(parches(entran)).toHaveLength(50);
    expect(eventos(entran)).toHaveLength(50);

    // (c) Las transiciones no se topan.
    const agendan = supabaseSimulado(filas(1, 60, yaAgendo));
    await pasada(agendan);
    expect(salidas(agendan)).toHaveLength(0);
    expect(parches(agendan)).toHaveLength(60);
    expect(idsAgendo(agendan)).toEqual(Array.from({ length: 60 }, (_, i) => `eq.${uid(i + 1)}`));

    // Tampoco se topan las que vienen detrás del correo 50: llegar al tope no corta la pasada.
    const mezcla = supabaseSimulado([...filas(1, 55, porEntrar), ...filas(101, 5, yaAgendo)]);
    await pasada(mezcla);
    expect(salidas(mezcla)).toHaveLength(50);
    expect(idsAgendo(mezcla)).toEqual(Array.from({ length: 5 }, (_, i) => `eq.${uid(101 + i)}`));
  });

  it("C15 · RO-06: un fallo a mitad de camino no duplica el correo", async () => {
    const sinCola = supabaseSimulado([filaLeadS1(AHORA)], { salidas: 500 });
    const logger = await pasada(sinCola);
    expect(salidas(sinCola).length).toBeGreaterThan(0);
    expect(parches(sinCola)).toHaveLength(0);
    expect(eventos(sinCola)).toHaveLength(0);
    expect(textoLogs(logger)).toContain("secuencia_no_encolada");
    expect(textoLogs(logger)).not.toContain(EMAIL);

    // Se encola, pero no se marca: la pasada siguiente pide la misma clave.
    const sinMarca = supabaseSimulado([filaLeadS1(AHORA)], { patch: 500 });
    await pasada(sinMarca);
    await pasada(sinMarca);
    const encoladas = salidas(sinMarca);
    expect(encoladas).toHaveLength(2);
    for (const s of encoladas) {
      expect(s.body?.clave).toBe(CLAVE_E1);
      expect(s.headers.Prefer).toContain("resolution=ignore-duplicates");
    }
  });
});

describe("RN-25 · S1: un correo de marketing cada 2 días por persona", () => {
  const ID_BETO = "00000000-0000-4000-8000-000000000002";
  const BETO = { id: ID_BETO, email: "beto@empresa-prueba.cl" };
  const conLead = (f: F, id: string) => ({
    salidas: salidas(f).filter((c) => c.body?.lead_id === id),
    parches: parches(f).filter((c) => c.url.includes(`id=eq.${id}`)),
    eventos: eventos(f).filter((c) => c.body?.lead_id === id),
  });

  it("RN-25 · C2 · nunca dos correos de marketing con menos de 2 días", async () => {
    // La entrada a S1 con y sin el segmento ya calculado (RF-62): en ninguna de las dos se salta la regla.
    for (const correo_secuencia of [null, "s1"]) {
      const ana = filaLeadS1(AHORA, { correo_secuencia, correo_ultimo_envio: hace(DIA + 23 * HORA) });
      const beto = filaLeadS1(AHORA, { ...BETO, correo_secuencia, correo_ultimo_envio: hace(2 * DIA) });
      const f = supabaseSimulado([ana, beto]);
      await pasada(f);

      const encoladas = salidas(f);
      expect(encoladas, String(correo_secuencia)).toHaveLength(1);
      expect(encoladas[0].body).toMatchObject({
        destino: "correo",
        tipo: "secuencia",
        lead_id: ID_BETO,
        carga: { etiqueta: "s1-e1" },
      });
      expect(conLead(f, ID_BETO).parches).toHaveLength(1);
      expect(conLead(f, ID).parches).toHaveLength(0);
      expect(conLead(f, ID).eventos).toHaveLength(0);
    }
  });

  it("RN-25 · C3 · un recordatorio no desplaza un correo", async () => {
    const manana = new Date(AHORA.getTime() + DIA).toISOString();
    const ana = enS1(1, 2 * DIA + HORA, { citas: [{ estado: "cancelada", inicio: manana }] });
    const f = supabaseSimulado([ana]);
    await pasada(f);

    const encoladas = salidas(f);
    expect(encoladas).toHaveLength(1);
    expect(encoladas[0].body).toMatchObject({
      destino: "correo",
      tipo: "secuencia",
      lead_id: ID,
      carga: { etiqueta: "s1-e2" },
    });
    for (const { url } of llamadas(f)) {
      expect(url).not.toContain("api.hubapi.com");
      expect(url).not.toContain("aviso_cita");
      expect(url).not.toContain("recordatorio");
    }
  });

  it("RN-25 · C5 · los mínimos de RN-10 siguen valiendo", async () => {
    // A Ana la deja pasar RN-25 (más de 2 días), pero `s1-e4` pide 3.
    const f = supabaseSimulado([enS1(3, 2 * DIA + HORA), enS1(3, 3 * DIA, BETO)]);
    await pasada(f);

    const encoladas = salidas(f);
    expect(encoladas).toHaveLength(1);
    expect(encoladas[0].body).toMatchObject({ lead_id: ID_BETO, carga: { etiqueta: "s1-e4" } });
    expect(conLead(f, ID).parches).toHaveLength(0);
  });

  it("RN-25 · C6 · el horario hábil de RN-11 sigue valiendo", async () => {
    const sabado = new Date("2026-12-26T13:00:00.000Z"); // 10:00 en Chile
    const betoEn = (ahora: Date) => enS1(3, 3 * DIA, { ...BETO, correo_ultimo_envio: hace(3 * DIA, ahora) });

    const f = supabaseSimulado([betoEn(sabado)]);
    await pasada(f, { ahora: sabado });
    expect(salidas(f)).toHaveLength(0);
    expect(parches(f)).toHaveLength(0);

    // Gemelo de presencia: la misma fila en día hábil sí recibe su correo.
    const habil = supabaseSimulado([betoEn(AHORA)]);
    await pasada(habil);
    expect(salidas(habil)).toHaveLength(1);
  });
});

describe("RN-26 · S2: silencio hasta el fin de la cita y ramas por asistencia (RF-64)", () => {
  const CITA_1 = "00000000-0000-4000-8000-0000000000c1";
  const CITA_2 = "00000000-0000-4000-8000-0000000000c2";
  const CITA_3 = "00000000-0000-4000-8000-0000000000c3";
  const ID_BETO = "00000000-0000-4000-8000-000000000002";
  // Lunes 28 de diciembre, 10:00 en Chile. La cita termina 30 minutos después (13:30Z).
  const INICIO = "2026-12-28T13:00:00+00:00";
  // La marca de asistencia de la cita común: 14:10Z.
  const MARCA = "2026-12-28T14:10:00+00:00";
  // Fin + 2 h 5 min.
  const DOS_HORAS = "2026-12-28T15:35:00.000Z";

  const cita = (cambios: Record<string, unknown> = {}) => ({
    id: CITA_1,
    estado: "agendada",
    inicio: INICIO,
    ...cambios,
  });
  const evento = (codigo: string, en: string, tipo = "enviado") => ({ codigo, tipo, en });

  /** Ana en S2, como la entrega PostgREST (datos comunes de la spec). */
  const filaS2 = (cambios: Record<string, unknown> = {}) =>
    filaLeadS1(AHORA, {
      correo_secuencia: "s2",
      correo_estado: "agendo",
      correo_paso: 3,
      correo_agendo_desde: "s1-e3",
      correo_ultimo_envio: "2026-12-24T14:00:00+00:00",
      creado_en: "2026-12-18T13:00:00+00:00",
      citas: [cita()],
      asistio: null,
      asistio_en: null,
      correo_eventos: [],
      ...cambios,
    });
  const asistio = (cambios: Record<string, unknown> = {}) => filaS2({ asistio: true, asistio_en: MARCA, ...cambios });
  const noLlego = (cambios: Record<string, unknown> = {}) => filaS2({ asistio: false, asistio_en: MARCA, ...cambios });

  /** Una corrida de la pasada con una sola fila, a la hora dada. */
  async function correr(fila: unknown, ahora: string) {
    const f = supabaseSimulado([fila]);
    const logger = await pasada(f, { ahora: new Date(ahora) });
    return { f, logger };
  }

  function sinSalida(f: F, motivo: string) {
    expect(salidas(f), motivo).toHaveLength(0);
    expect(parches(f), motivo).toHaveLength(0);
    expect(eventos(f), motivo).toHaveLength(0);
  }

  /** La única salida de la corrida es el correo `codigo` de la cita `citaId`. */
  function unaSalida(f: F, codigo: string, citaId = CITA_1, motivo: string = codigo) {
    const encoladas = salidas(f);
    expect(encoladas, motivo).toHaveLength(1);
    expect(encoladas[0].body, motivo).toMatchObject({
      destino: "correo",
      tipo: "secuencia",
      lead_id: ID,
      clave: `secuencia:${ID}:${codigo}:${citaId}`,
      carga: { etiqueta: codigo, destinatario: EMAIL },
    });
  }

  /** El único PATCH de la corrida, al lead de Ana, con ese cuerpo exacto. */
  function unParche(f: F, cuerpo: Record<string, unknown>, motivo = "") {
    const marcas = parches(f);
    expect(marcas, motivo).toHaveLength(1);
    expect(marcas[0].url, motivo).toContain(`id=eq.${ID}`);
    expect(marcas[0].body, motivo).toEqual(cuerpo);
  }

  it("RN-26 · C1 · S2 calla antes de la cita", async () => {
    const casos: Array<[string, Record<string, unknown>, string]> = [
      ["(a) cita futura", {}, "2026-12-21T14:00:00.000Z"],
      ["(b) cita en curso", {}, "2026-12-28T13:20:00.000Z"],
      ["(c) fin + 1 h 59 min", { asistio: true, asistio_en: MARCA }, "2026-12-28T15:29:00.000Z"],
      [
        "(d) marca de otra cita",
        { asistio: true, asistio_en: "2026-12-20T15:00:00+00:00", citas: [cita({ inicio: "2027-01-04T13:00:00+00:00" })] },
        "2026-12-29T13:00:00.000Z",
      ],
      ["cita sin inicio", { asistio: true, asistio_en: MARCA, citas: [cita({ inicio: null })] }, DOS_HORAS],
      ["sin citas", { asistio: true, asistio_en: MARCA, citas: [] }, DOS_HORAS],
    ];
    for (const [motivo, cambios, ahora] of casos) {
      const { f } = await correr(filaS2(cambios), ahora);
      sinSalida(f, motivo);
      for (const { url } of llamadas(f)) {
        expect(url, motivo).not.toContain("recordatorio");
        expect(url, motivo).not.toContain("api.hubapi.com");
      }
    }

    // Gemelo de presencia: a las 2 horas justas del fin, con la marca de esta cita, el correo sale.
    const { f } = await correr(asistio(), "2026-12-28T15:30:00.000Z");
    unaSalida(f, "s2-e1");
  });

  it("RN-26 · C2 · asistió: un solo correo", async () => {
    const variantes: Array<[string, Record<string, unknown>]> = [
      ["correo_estado agendo", {}],
      ["correo_estado nulo", { correo_estado: null }],
      ["cita hecha", { citas: [cita({ estado: "hecha" })] }],
    ];
    for (const [motivo, cambios] of variantes) {
      const { f } = await correr(asistio(cambios), DOS_HORAS);
      unaSalida(f, "s2-e1", CITA_1, motivo);
      expect(cargaDe(f).asunto, motivo).toBe("Ana, lo que vimos hoy y por dónde partir");
      expect(cargaDe(f).texto, motivo).toContain("Empresa Prueba");
      unParche(f, { correo_ultimo_envio: DOS_HORAS, correo_estado: "terminado" }, motivo);

      const enviados = eventos(f);
      expect(enviados, motivo).toHaveLength(1);
      expect(enviados[0].body, motivo).toEqual({ lead_id: ID, codigo: "s2-e1", tipo: "enviado", en: DOS_HORAS });

      // Orden (RO-06): primero se encola, después se marca y al final el evento.
      const orden = llamadas(f)
        .filter((c) => c.metodo !== "GET")
        .map((c) => `${c.metodo} ${c.url.slice(REST.length + 1).split("?")[0]}`);
      expect(orden, motivo).toEqual(["POST salidas", "PATCH leads", "POST correo_eventos"]);

      // La asistencia, las citas y lo ya enviado vienen en la misma lectura de `leads`: nada se pide aparte.
      const gets = llamadas(f).filter((c) => c.metodo === "GET");
      expect(gets.every((c) => c.url.startsWith(`${REST}/leads?`)), motivo).toBe(true);
      // La de S2: desde RF-65, la de S3 también embebe `correo_eventos`.
      const lecturas = gets
        .map((c) => decodeURIComponent(c.url))
        .filter((u) => u.includes("correo_eventos(") && u.includes("correo_secuencia=eq.s2"));
      expect(lecturas, motivo).toHaveLength(1);
      const embebido = (tabla: string) => new RegExp(`${tabla}\\(([^)]*)\\)`).exec(lecturas[0])?.[1].split(",") ?? [];
      expect(embebido("citas"), motivo).toEqual(expect.arrayContaining(["id", "estado", "inicio"]));
      expect(embebido("correo_eventos"), motivo).toEqual(expect.arrayContaining(["codigo", "tipo", "en"]));
      const columnas = /select=([^&]*)/.exec(lecturas[0])?.[1].split(",") ?? [];
      expect(columnas, motivo).toEqual(expect.arrayContaining(["asistio", "asistio_en"]));
      expect(lecturas[0], motivo).toMatch(/s2/);
    }

    const sinNombre = await correr(asistio({ nombre: null }), DOS_HORAS);
    unaSalida(sinNombre.f, "s2-e1");
    expect(cargaDe(sinNombre.f).asunto).toBe("Lo que vimos hoy y por dónde partir");

    const repetido = await correr(asistio({ correo_eventos: [evento("s2-e1", "2026-12-28T15:35:00+00:00")] }), DOS_HORAS);
    sinSalida(repetido.f, "s2-e1 ya salió para esta cita");
  });

  it("RN-26 · C3 · no asistió: dos correos", async () => {
    const e2Enviado = {
      correo_ultimo_envio: "2026-12-28T15:35:00+00:00",
      correo_eventos: [evento("s2-e2", "2026-12-28T15:35:00+00:00")],
    };

    // (i) Primero `s2-e2`, sin terminar la secuencia.
    const i = await correr(noLlego(), DOS_HORAS);
    unaSalida(i.f, "s2-e2");
    expect(cargaDe(i.f).asunto).toBe("Ana, ¿lo dejamos para otro día?");
    unParche(i.f, { correo_ultimo_envio: DOS_HORAS });
    expect(eventos(i.f).map((c) => c.body)).toEqual([{ lead_id: ID, codigo: "s2-e2", tipo: "enviado", en: DOS_HORAS }]);

    // (ii) Antes del fin + 3 días no sale nada, tampoco cuando RN-25 ya lo dejaría pasar (31T13:00Z).
    for (const ahora of ["2026-12-30T14:00:00.000Z", "2026-12-31T13:00:00.000Z"]) {
      const ii = await correr(noLlego(e2Enviado), ahora);
      sinSalida(ii.f, ahora);
    }

    // (iii) Desde el fin + 3 días sale `s2-e3` y S2 termina.
    const tres = "2026-12-31T14:00:00.000Z";
    const iii = await correr(noLlego(e2Enviado), tres);
    unaSalida(iii.f, "s2-e3");
    expect(cargaDe(iii.f).asunto).toBe("Última vez que te escribo por esto");
    unParche(iii.f, { correo_ultimo_envio: tres, correo_estado: "terminado" });
    expect(eventos(iii.f).map((c) => c.body)).toEqual([{ lead_id: ID, codigo: "s2-e3", tipo: "enviado", en: tres }]);

    // (iv) Sin `s2-e2` enviado (ni un evento de otro tipo u otro correo), nunca sale `s2-e3`.
    const sinEnvio = [[], [evento("s2-e2", "2026-12-28T15:35:00+00:00", "abierto"), evento("s1-e3", "2026-12-28T16:00:00+00:00")]];
    for (const correo_eventos of sinEnvio) {
      const iv = await correr(noLlego({ correo_eventos }), tres);
      unaSalida(iv.f, "s2-e2");
      unParche(iv.f, { correo_ultimo_envio: tres });
    }
  });

  it("RN-26 · C4 · sin marca de asistencia no manda nada", async () => {
    const ahora = "2026-12-31T14:00:00.000Z";
    const casos: Array<[string, Record<string, unknown>]> = [
      ["(a) sin marca", {}],
      ["(b) sí, marcada a las 72 h + 1 min", { asistio: true, asistio_en: "2026-12-31T13:31:00+00:00" }],
      ["(b) no, marcada a las 72 h + 1 min", { asistio: false, asistio_en: "2026-12-31T13:31:00+00:00" }],
    ];
    for (const [motivo, cambios] of casos) {
      const { f } = await correr(filaS2(cambios), ahora);
      sinSalida(f, motivo);
    }

    // Gemelo de presencia: marcada justo a las 72 horas del fin, todavía cuenta.
    const { f } = await correr(asistio({ asistio_en: "2026-12-31T13:30:00+00:00" }), ahora);
    unaSalida(f, "s2-e1");
  });

  it("RN-26 · C5 · a los 15 días sin marca S2 termina", async () => {
    const casos: Array<[string, Record<string, unknown>]> = [
      ["sin marca", {}],
      ["marca tardía", { asistio: true, asistio_en: "2026-12-31T13:31:00+00:00" }],
    ];
    for (const [motivo, cambios] of casos) {
      // Fin + 14 días 23 h 55 min.
      const antes = await correr(filaS2(cambios), "2027-01-12T13:25:00.000Z");
      sinSalida(antes.f, motivo);

      // Fin + 15 días y 5 minutos: S2 termina sin mandar nada.
      const despues = await correr(filaS2(cambios), "2027-01-12T13:35:00.000Z");
      unParche(despues.f, { correo_estado: "terminado" }, motivo);
      expect(salidas(despues.f), motivo).toHaveLength(0);
      expect(eventos(despues.f), motivo).toHaveLength(0);
    }
  });

  it("RN-26 · C6 · enlaces de S2 con token y UTM", async () => {
    const tokenBaja = firmarToken(ID, "baja", SECRETO);
    const cabeceras = {
      "List-Unsubscribe": `<${SITIO}/api/email/baja?t=${tokenBaja}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    };
    const agenda = (codigo: string) =>
      `${SITIO}/agendar?t=${firmarToken(ID, "agendar", SECRETO)}&utm_source=email&utm_medium=s2&utm_content=${codigo}`;
    const corridas: Array<[number, unknown, string]> = [
      [1, asistio(), DOS_HORAS],
      [2, noLlego(), DOS_HORAS],
      [
        3,
        noLlego({
          correo_ultimo_envio: "2026-12-28T15:35:00+00:00",
          correo_eventos: [evento("s2-e2", "2026-12-28T15:35:00+00:00")],
        }),
        "2026-12-31T14:00:00.000Z",
      ],
    ];

    for (const [numero, fila, ahora] of corridas) {
      const codigo = `s2-e${numero}`;
      const { f } = await correr(fila, ahora);
      unaSalida(f, codigo);
      const carga = cargaDe(f);
      const html = carga.html.replaceAll("&amp;", "&");

      expect(carga.cabeceras, codigo).toEqual(cabeceras);
      expect(html, codigo).toContain(`${SITIO}/email/baja?t=${tokenBaja}`);
      // Los textos son los del bloque 1, con el primer nombre, la empresa y el proceso del lead.
      const esperado = armarCorreoS2(numero, {
        nombre: "Ana",
        empresa: "Empresa Prueba",
        proceso: "ventas",
        tamano: "11-50",
        enlaceAgenda: agenda(codigo),
        enlaceBaja: `${SITIO}/email/baja?t=${tokenBaja}`,
        enlacePrivacidad: `${SITIO}/legal/privacidad`,
      });
      expect(carga.asunto, codigo).toBe(esperado.asunto);
      expect(carga.texto, codigo).toBe(esperado.texto);
      expect(carga.html, codigo).toBe(esperado.html);
      if (numero > 1) expect(html, codigo).toContain(agenda(codigo));

      const urls = [html, carga.texto, ...Object.values(carga.cabeceras)].join(" ").match(/https?:\/\/[^\s"<>]+/g) ?? [];
      expect(urls.length, codigo).toBeGreaterThan(0);
      for (const url of urls) {
        const sinToken = url.replace(/t=[^&>]+/, "t=");
        expect(sinToken, codigo).not.toContain("@");
        expect(sinToken, codigo).not.toContain("%40");
        expect(sinToken, codigo).not.toContain("Ana");
      }
      expect(JSON.stringify(carga), codigo).not.toContain(TELEFONO);
    }
  });

  it("RN-26 · C7 · quién no recibe S2", async () => {
    const variantes: Array<[string, Record<string, unknown>]> = [
      ["sin consentimiento", { consentimiento_marketing: false }],
      ["consentimiento nulo", { consentimiento_marketing: null }],
      ...["baja", "terminado", "rebote", "queja", "convertido", "activo", "pausado"].map(
        (estado): [string, Record<string, unknown>] => [`correo_estado ${estado}`, { correo_estado: estado }],
      ),
      ["cita cancelada", { citas: [cita({ estado: "cancelada" })] }],
    ];
    for (const [motivo, cambios] of variantes) {
      const { f } = await correr(asistio(cambios), DOS_HORAS);
      sinSalida(f, motivo);
    }

    // En `s3` no recibe nada de S2; lo que le toque de S3 es de RF-65.
    const enS3 = await correr(asistio({ correo_secuencia: "s3" }), DOS_HORAS);
    expect(salidas(enS3.f).filter((c) => String(c.body?.clave).includes(":s2-e"))).toHaveLength(0);

    // Gemelo de presencia: la misma fila sin ningún cambio sí recibe su correo.
    const { f } = await correr(asistio(), DOS_HORAS);
    unaSalida(f, "s2-e1");
  });

  it("RN-26 · C8 · RN-11 y RN-25 también en S2", async () => {
    // (a) Lunes 19:00 en Chile.
    const tarde = await correr(asistio(), "2026-12-28T22:00:00.000Z");
    sinSalida(tarde.f, "fuera del horario hábil");

    // (b) Otro correo de marketing hace menos de 2 días.
    const reciente = asistio({ correo_ultimo_envio: "2026-12-27T13:00:00+00:00" });
    const antes = await correr(reciente, DOS_HORAS);
    sinSalida(antes.f, "RN-25");

    const despues = await correr(reciente, "2026-12-29T13:05:00.000Z");
    unaSalida(despues.f, "s2-e1");
  });

  it("RN-26 · C9 · reagendar vuelve a S2 desde cero", async () => {
    const vieja = cita({ inicio: "2026-12-21T13:00:00+00:00" });
    const nueva = cita({ id: CITA_2 });
    const cancelada = cita({ id: CITA_3, estado: "cancelada", inicio: "2027-01-04T13:00:00+00:00" });
    const correo_eventos = [
      evento("s2-e2", "2026-12-21T15:35:00+00:00"),
      evento("s2-e3", "2026-12-24T14:00:00+00:00"),
    ];
    // La cita actual es la agendada de inicio más tardío, venga en el orden que venga.
    for (const citas of [[vieja, nueva], [nueva, vieja], [cancelada, nueva, vieja]]) {
      const { f } = await correr(noLlego({ citas, correo_eventos }), DOS_HORAS);
      unaSalida(f, "s2-e2", CITA_2, citas.map((c) => c.id).join(" · "));
      unParche(f, { correo_ultimo_envio: DOS_HORAS });
    }
  });

  it("RN-26 · C10 · un fallo al encolar no marca ni duplica", async () => {
    const beto = noLlego({ id: ID_BETO, email: "beto@empresa-prueba.cl", nombre: "Beto Prueba" });
    const sano = supabaseSimulado([noLlego(), beto]);
    // Solo falla el encolado de Ana.
    const roto = vi.fn<typeof fetch>(async (url, init) => {
      const falla = String(url).startsWith(`${REST}/salidas`) && String(init?.body).includes(ID);
      return falla ? new Response("{}", { status: 500 }) : sano(url, init);
    });

    const logger = await pasada(roto, { ahora: new Date(DOS_HORAS) });
    expect(salidas(roto).some((c) => c.body?.lead_id === ID)).toBe(true);
    expect(parches(roto).filter((c) => c.url.includes(`id=eq.${ID}`))).toHaveLength(0);
    expect(eventos(roto).filter((c) => c.body?.lead_id === ID)).toHaveLength(0);
    // La pasada sigue con los demás.
    expect(parches(roto).filter((c) => c.url.includes(`id=eq.${ID_BETO}`))).toHaveLength(1);
    expect(eventos(roto).filter((c) => c.body?.lead_id === ID_BETO)).toHaveLength(1);

    const lineas = textoLogs(logger).split("\n").filter((l) => l.includes("s2-e2"));
    expect(lineas.map((l) => (JSON.parse(l) as { lead_id?: string }).lead_id)).toContain(ID);
    expect(textoLogs(logger)).not.toContain(EMAIL);
    expect(textoLogs(logger)).not.toContain("Ana");

    const otra = await correr(noLlego(), DOS_HORAS);
    unaSalida(otra.f, "s2-e2");
    const fallida = salidas(roto).find((c) => c.body?.lead_id === ID);
    expect(salidas(otra.f)[0].body?.clave).toBe(fallida?.body?.clave);
  });
});

describe("RN-27 · la baja manda: solo se sale de ella marcando la casilla otra vez", () => {
  // Martes 5 de enero de 2027, 11:00 en Chile (hábil).
  const HOY = new Date("2027-01-05T14:00:00.000Z");
  const ID_L = "00000000-0000-4000-8000-000000000027";
  const ID_OTRO = "00000000-0000-4000-8000-000000000028";
  const HACE_TRES_DIAS = "2027-01-02T14:00:00Z";

  /** El lead `L` de la spec; `cambios` pisa cualquier campo. */
  const lead = (cambios: Record<string, unknown> = {}) => ({
    id: ID_L,
    oferta: "diagnostico",
    calificacion: "califica",
    consentimiento_marketing: false as boolean | null,
    correo_secuencia: "ninguna",
    correo_estado: "baja" as string | null,
    correo_paso: 3 as number | null,
    correo_agendo_desde: null,
    etapa_venta: null,
    creado_en: "2026-12-01T13:00:00Z",
    citas: [] as Array<{ estado: string; inicio: string }>,
    lead_eventos: [],
    ...cambios,
  });

  /** La misma fila como la leen las pasadas, con sus datos personales. */
  const fila = (cambios: Record<string, unknown> = {}) => ({
    ...lead(),
    email: EMAIL,
    nombre: "Ana Prueba",
    empresa: "Empresa Prueba",
    telefono: TELEFONO,
    ...cambios,
  });

  const ningunaSalida = (f: F) => {
    expect(salidas(f)).toHaveLength(0);
    expect(parches(f)).toHaveLength(0);
    expect(eventos(f)).toHaveLength(0);
  };

  async function segmentos(f: F) {
    const logger = { log: vi.fn(), error: vi.fn() };
    await pasadaSegmentos({
      supabase: SB,
      ahora: HOY,
      importacionS1Hecha: true,
      fetchImpl: f,
      sleep: vi.fn(async () => {}),
      logger,
    });
    return logger;
  }

  it("RN-27 · C1 · sin la casilla, la baja se queda", () => {
    const contacto = {
      nombre: "Ana Prueba",
      email: EMAIL,
      empresa: "Empresa Prueba",
      consentimientoMarketing: false,
    };
    const row = toLeadRow(
      leadSchema.parse(leadDelContacto(contacto, "2027-01-05T14:00:00.000Z", null, "diagnostico")),
    );
    expect(row.consentimiento_marketing).toBe(false);
    expect(Object.keys(row).filter((k) => k.startsWith("correo_"))).toEqual([]);

    expect(transicionSegmento(lead(), HOY)).toBeNull();
    expect(transicionSegmento(lead({ correo_secuencia: "s1" }), HOY)).toStrictEqual({ correo_secuencia: "ninguna" });
  });

  it("RN-27 · C2 · ningún correo para quien está en baja", async () => {
    const enS1ConCasilla = fila({
      correo_secuencia: "s1",
      consentimiento_marketing: true,
      creado_en: HACE_TRES_DIAS,
    });
    const enS2 = fila({
      id: ID_OTRO,
      correo_secuencia: "s2",
      citas: [{ estado: "agendada", inicio: "2027-01-04T13:00:00Z" }],
    });
    const f = supabaseSimulado([enS1ConCasilla, enS2]);
    await pasada(f, { ahora: HOY });
    expect(lecturasLeads(f).length).toBeGreaterThan(0);
    ningunaSalida(f);

    // Gemelo de presencia: la primera fila, fuera de la baja y sin correos enviados, sí recibe.
    const sinBaja = supabaseSimulado([{ ...enS1ConCasilla, correo_estado: null, correo_paso: null }]);
    await pasada(sinBaja, { ahora: HOY });
    expect(salidas(sinBaja)).toHaveLength(1);
  });

  it("RN-27 · C3 · con la casilla marcada otra vez sale de la baja", () => {
    const marcada = (cambios: Record<string, unknown> = {}) => lead({ consentimiento_marketing: true, ...cambios });
    const casos = [
      { motivo: "(a) pasada la ventana", l: marcada(), esperado: { correo_secuencia: "s3", correo_estado: null } },
      {
        motivo: "(b) dentro de los 7 días",
        l: marcada({ creado_en: HACE_TRES_DIAS }),
        esperado: { correo_secuencia: "s1", correo_estado: null },
      },
      {
        motivo: "(c) no es para ti",
        l: marcada({ calificacion: "no_es_para_ti", correo_secuencia: "s4" }),
        esperado: { correo_estado: null },
      },
      {
        motivo: "(d) no es el momento",
        l: marcada({ calificacion: "no_es_momento" }),
        esperado: { correo_secuencia: "s3", correo_estado: null },
      },
    ];
    for (const { motivo, l, esperado } of casos) {
      const cambio = transicionSegmento(l, HOY);
      expect(cambio, motivo).toStrictEqual(esperado);
      expect(cambio, motivo).not.toHaveProperty("calificacion");
    }
    expect(segmentoDe(marcada(), HOY)).toBe("s3");
  });

  it("RN-27 · C4 · rebote, queja, convertido y SE no cambian", () => {
    const casos = [
      ...["rebote", "queja", "convertido"].map((correo_estado) =>
        lead({ consentimiento_marketing: true, correo_estado }),
      ),
      lead({ consentimiento_marketing: true, oferta: "escritura", correo_secuencia: "se" }),
      lead({ consentimiento_marketing: null }),
    ];
    expect(casos).toHaveLength(5);
    for (const l of casos) {
      expect(transicionSegmento(l, HOY), JSON.stringify(l)).toBeNull();
    }
  });

  it("RN-27 · C5 · la pasada de segmentos guarda la vuelta", async () => {
    const filas = [fila({ consentimiento_marketing: true }), fila({ id: ID_OTRO })];
    const f = supabaseSimulado(filas);
    await segmentos(f);

    const marcas = parches(f);
    expect(marcas).toHaveLength(1);
    expect(marcas[0].url).toBe(`${REST}/leads?id=eq.${ID_L}`);
    expect(marcas[0].body).toStrictEqual({ correo_secuencia: "s3", correo_estado: null });
    for (const { url } of llamadas(f)) {
      expect(url).not.toContain("@");
      expect(url).not.toContain("%40");
    }

    const conFallo = supabaseSimulado(filas, { patch: 500 });
    const logger = await segmentos(conFallo);
    const logs = textoLogs(logger);
    const fallos = logs
      .split("\n")
      .map((l) => JSON.parse(l) as Record<string, unknown>)
      .filter((l) => l.evento === "segmento_no_marcado");
    expect(fallos).toHaveLength(1);
    expect(fallos[0]).toMatchObject({ lead_id: ID_L });
    expect(logs).not.toContain(EMAIL);
    expect(logs).not.toContain("Ana");
  });

  it("RN-27 · C6 · el celular nunca va en un correo", async () => {
    const f = supabaseSimulado([
      fila({
        consentimiento_marketing: true,
        correo_estado: null,
        correo_secuencia: "s1",
        correo_paso: null,
        creado_en: HACE_TRES_DIAS,
      }),
    ]);
    await pasada(f, { ahora: HOY });

    expect(salidas(f)).toHaveLength(1);
    expect(salidas(f)[0].body).toMatchObject({ clave: `secuencia:${ID_L}:s1-e1` });
    for (const [url, init] of f.mock.calls) {
      const peticion = `${decodeURIComponent(String(url))} ${String(init?.body ?? "")}`;
      for (const prohibido of [TELEFONO, TELEFONO.slice(1), "telefono"]) {
        expect(peticion).not.toContain(prohibido);
      }
    }
    for (const ruta of ["../../content/email-campana.ts", "./segmentos.ts", "./secuencia-diagnostico.ts"]) {
      expect(readFileSync(new URL(ruta, import.meta.url), "utf8").replace(/\r\n/g, "\n"), ruta).not.toMatch(/telefono|celular/);
    }
  });

  it("RN-27 · C14 · quien vuelve dentro de los 7 días retoma S1 donde iba", async () => {
    // Salió de la baja: casilla marcada, sin estado, con 3 correos ya recibidos y el alta hace 3 días.
    const deVuelta = (cambios: Record<string, unknown> = {}) =>
      fila({
        consentimiento_marketing: true,
        correo_secuencia: "s1",
        correo_estado: null,
        correo_paso: 3,
        creado_en: HACE_TRES_DIAS,
        correo_ultimo_envio: hace(ESPERA_DIAS_S1[4] * DIA, HOY),
        ...cambios,
      });

    const f = supabaseSimulado([deVuelta()]);
    await pasada(f, { ahora: HOY });
    expect(salidas(f).map((c) => c.body?.clave)).toEqual([`secuencia:${ID_L}:s1-e4`]);
    const marcas = parches(f);
    expect(marcas).toHaveLength(1);
    expect(marcas[0].url).toBe(`${REST}/leads?id=eq.${ID_L}`);
    // Sin `correo_clics` ni `interes`: no es el correo 1, no estrena contadores.
    expect(marcas[0].body).toStrictEqual({
      correo_secuencia: "s1",
      correo_paso: 4,
      correo_estado: "activo",
      correo_ultimo_envio: HOY.toISOString(),
    });
    expect(eventos(f)).toHaveLength(1);
    expect(eventos(f)[0].body).toMatchObject({ lead_id: ID_L, codigo: "s1-e4", tipo: "enviado" });

    // Una hora antes del mínimo de RN-10 (ya pasados los 2 días de RN-25) todavía no sale nada.
    const antes = supabaseSimulado([deVuelta({ correo_ultimo_envio: hace(ESPERA_DIAS_S1[4] * DIA - HORA, HOY) })]);
    await pasada(antes, { ahora: HOY });
    expect(lecturasS1(antes)).toHaveLength(1);
    ningunaSalida(antes);

    // Con la secuencia completa no vuelve a empezar.
    const completa = supabaseSimulado([
      deVuelta({ correo_paso: TOTAL_CORREOS_S1, correo_ultimo_envio: hace(10 * DIA, HOY) }),
    ]);
    await pasada(completa, { ahora: HOY });
    expect(lecturasS1(completa)).toHaveLength(1);
    ningunaSalida(completa);
  });
});

describe("RF-65 · S3: un correo cada 15 días, la invitación cada 2 meses y la pausa a los 90 días", () => {
  // Martes 12 de enero de 2027, 10:00 en Chile.
  const HOY = new Date("2027-01-12T13:00:00.000Z");
  // La spec usa `id: "lead-s3"`, que `firmarToken` rechaza (RN-13: número o uuid): aquí va un uuid inventado.
  const ID_L = "00000000-0000-4000-8000-000000000065";
  const EMAIL_L = "ana@ejemplo.cl";
  const CLAVE = (n: number, id = ID_L) => `secuencia:${id}:s3-e${n}`;

  type Envio = { codigo: string; tipo: string; en: string };
  const envio = (n: number, en: string): Envio => ({ codigo: `s3-e${n}`, tipo: "enviado", en });
  /** `s3-e1` a `s3-e<k>`, uno cada 15 días, el último en `ultimo`. */
  const enviados = (k: number, ultimo = "2026-12-28T13:00:00Z"): Envio[] =>
    Array.from({ length: k }, (_, i) => envio(i + 1, new Date(Date.parse(ultimo) - (k - 1 - i) * 15 * DIA).toISOString()));

  /** El lead `L` de la spec con `eventos` ya enviados; `correo_ultimo_envio` es el del último. */
  const lead = (eventosS3: Envio[] = [], cambios: Record<string, unknown> = {}) => ({
    id: ID_L,
    email: EMAIL_L,
    nombre: "Ana Prueba" as string | null,
    empresa: "Empresa Prueba",
    telefono: TELEFONO,
    oferta: "diagnostico",
    calificacion: "no_es_momento",
    proceso_principal: "atencion" as string | null,
    tamano_empresa: null,
    correo_secuencia: "s3",
    correo_estado: null as string | null,
    correo_paso: null,
    consentimiento_marketing: true,
    fecha_consentimiento: "2026-09-01T13:00:00Z",
    correo_ultimo_envio: eventosS3.at(-1)?.en ?? null,
    correo_ultimo_clic: null as string | null,
    correo_pausado_en: null as string | null,
    interes: null,
    creado_en: "2026-09-01T13:00:00Z",
    citas: [] as Array<Record<string, unknown>>,
    correo_eventos: eventosS3,
    ...cambios,
  });

  const esLecturaS3 = (url: string) =>
    url.startsWith(`${REST}/leads?`) && /correo_secuencia[=.]eq\.s3/.test(decodeURIComponent(url));
  const lecturasS3 = (f: F) => llamadas(f).filter((c) => c.metodo === "GET" && esLecturaS3(c.url));
  const etiquetas = (f: F) => salidas(f).map((c) => (c.body?.carga as Carga).etiqueta);
  const deS3 = (f: F) => etiquetas(f).filter((e) => e.startsWith("s3-e"));

  /** Supabase simulado: la lectura de S3 trae `filas`; las de S1 y S2, `s1` (vacías salvo que se pida). */
  function supabaseS3(filas: unknown[], o: { salidas?: number; lecturaS3?: Response; s1?: unknown[] } = {}) {
    return vi.fn<typeof fetch>(async (url, init) => {
      const u = String(url);
      const metodo = init?.method ?? "GET";
      if (metodo === "GET") {
        if (esLecturaS3(u)) return o.lecturaS3?.clone() ?? Response.json(filas);
        const esS1 = u.startsWith(`${REST}/leads?`) && decodeURIComponent(u).includes("correo_secuencia.eq.s1");
        return Response.json(esS1 ? (o.s1 ?? []) : []);
      }
      if (metodo === "PATCH") return new Response(null, { status: 204 });
      if (o.salidas && u.startsWith(`${REST}/salidas`)) return new Response("{}", { status: o.salidas });
      return new Response(null, { status: 201 });
    });
  }

  async function correr(fila: unknown, ahora = HOY) {
    const f = supabaseS3([fila]);
    const logger = await pasada(f, { ahora });
    return { f, logger };
  }

  /** La única salida de la pasada es `s3-e<n>` de L. */
  function unaS3(f: F, n: number, motivo = `s3-e${n}`) {
    const encoladas = salidas(f);
    expect(encoladas, motivo).toHaveLength(1);
    expect(encoladas[0].body, motivo).toMatchObject({
      destino: "correo",
      tipo: "secuencia",
      lead_id: ID_L,
      clave: CLAVE(n),
      carga: { etiqueta: `s3-e${n}`, destinatario: EMAIL_L },
    });
  }

  function sinSalidaNiParche(f: F, motivo = "") {
    expect(lecturasS3(f), motivo).toHaveLength(1);
    expect(salidas(f), motivo).toHaveLength(0);
    expect(parches(f), motivo).toHaveLength(0);
    expect(eventos(f), motivo).toHaveLength(0);
  }

  const enlaces = (codigo: string, id = ID_L) => ({
    enlaceAgenda: `${SITIO}/agendar?t=${firmarToken(id, "agendar", SECRETO)}&utm_source=email&utm_medium=s3&utm_content=${codigo}`,
    enlaceBaja: `${SITIO}/email/baja?t=${firmarToken(id, "baja", SECRETO)}`,
    enlacePrivacidad: `${SITIO}/legal/privacidad`,
  });
  const datos = (codigo: string, proceso: "atencion" | undefined = "atencion") => ({
    nombre: "Ana",
    empresa: "Empresa Prueba",
    proceso,
    tamano: undefined,
    ...enlaces(codigo),
  });

  // pilar 1: una demostración, que es lo que manda el quincenal de S3. El boletín solo manda pilar 2 (§6.4).
  const caso = (id: string) => ({
    asunto: `Asunto ${id}`,
    caso: `Caso ${id}`,
    idea: `Idea ${id}`,
    pilar: 1 as const,
    confirmado: true,
  });
  const catalogo = (cambios: Partial<CatalogoS3>): CatalogoS3 => ({
    atencion: [],
    documentos: [],
    datos: [],
    ventas: [],
    contenido: [],
    otro: [],
    ...cambios,
  });
  async function conCatalogo(c: CatalogoS3, hacer: () => Promise<void>) {
    banco.catalogo = c;
    try {
      await hacer();
    } finally {
      banco.catalogo = null;
    }
  }

  const ACTIVO = { correo_estado: "activo" };
  const pausado = (cambios: Record<string, unknown> = {}) =>
    lead(enviados(6), {
      correo_estado: "pausado",
      correo_pausado_en: "2027-01-02T13:00:00Z",
      correo_ultimo_clic: "2026-12-20T13:00:00Z",
      ...cambios,
    });

  it("RF-65 · C1 · S3 cada 15 días: el primero sale al entrar", async () => {
    const { f } = await correr(lead([], { correo_ultimo_envio: "2027-01-09T13:00:00Z" }));

    unaS3(f, 1);
    const marcas = parches(f);
    expect(marcas).toHaveLength(1);
    expect(marcas[0].url).toBe(`${REST}/leads?id=eq.${ID_L}`);
    expect(marcas[0].body).toStrictEqual({ correo_ultimo_envio: HOY.toISOString() });
    expect(eventos(f).map((c) => c.body)).toStrictEqual([
      { lead_id: ID_L, codigo: "s3-e1", tipo: "enviado", en: HOY.toISOString() },
    ]);
    const orden = llamadas(f)
      .filter((c) => c.metodo !== "GET")
      .map((c) => `${c.metodo} ${c.url.slice(REST.length + 1).split("?")[0]}`);
    expect(orden).toEqual(["POST salidas", "PATCH leads", "POST correo_eventos"]);
  });

  it("RF-65 · C2 · S3 cada 15 días: ni un día antes", async () => {
    const antes = await correr(lead([envio(1, "2026-12-29T13:00:00Z")]));
    sinSalidaNiParche(antes.f, "14 días");

    const justo = await correr(lead([envio(1, "2026-12-28T13:00:00Z")]));
    unaS3(justo.f, 2);
  });

  it("RF-65 · C3 · la invitación cada 2 meses", async () => {
    const clic = { correo_ultimo_clic: "2026-12-20T13:00:00Z" };
    for (const [k, n] of [
      [4, 5],
      [8, 9],
      [12, 13],
    ]) {
      const { f } = await correr(lead(enviados(k), clic));
      unaS3(f, n);
      const carga = cargaDe(f);
      const esperado = armarInvitacionS3(datos(`s3-e${n}`));
      expect(carga.html).toBe(esperado.html);
      expect(carga.texto).toBe(esperado.texto);
      expect(carga.html).toContain(`${SITIO}/agendar?t=`);
      expect(carga.html).toContain(`utm_source=email&amp;utm_medium=s3&amp;utm_content=s3-e${n}`);
      expect(carga.asunto).toBe("Ana, ¿lo vemos juntos en 30 minutos?");
    }

    const sinNombre = await correr(lead(enviados(4), { nombre: null }));
    unaS3(sinNombre.f, 5);
    expect(cargaDe(sinNombre.f).asunto).toBe("¿Lo vemos juntos en 30 minutos?");
  });

  it("RF-65 · C4 · el quincenal no lleva botón de agenda", async () => {
    const tokenBaja = firmarToken(ID_L, "baja", SECRETO);
    for (const k of [0, 1, 2, 3, 5]) {
      const { f } = await correr(lead(enviados(k)));
      unaS3(f, k + 1);
      const carga = cargaDe(f);
      expect(carga.html).not.toContain("/agendar");
      expect(carga.texto).not.toContain("/agendar");
      expect(carga.html).toContain(`${SITIO}/email/baja?t=${tokenBaja}`);
      expect(carga.cabeceras).toStrictEqual({
        "List-Unsubscribe": `<${SITIO}/api/email/baja?t=${tokenBaja}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      });
    }
  });

  it("RF-65 · C5 · rota los contenidos del proceso sin repetir", async () => {
    const prueba = catalogo({ atencion: [caso("A1"), caso("A2"), caso("A3")], ventas: [caso("V1")] });
    await conCatalogo(prueba, async () => {
      const vistos: string[] = [];
      for (const [n, q] of [
        [1, 1],
        [2, 2],
        [3, 3],
        [4, 4],
        [6, 5],
        [7, 6],
      ]) {
        const { f } = await correr(lead(enviados(n - 1), { correo_ultimo_clic: "2026-12-20T13:00:00Z" }));
        unaS3(f, n);
        const esperado = armarQuincenalS3(contenidoS3(q - 1, "atencion", prueba), datos(`s3-e${n}`));
        expect(cargaDe(f).html, `n = ${n}`).toBe(esperado.html);
        expect(cargaDe(f).asunto, `n = ${n}`).toBe(esperado.asunto);
        vistos.push(cargaDe(f).asunto);
      }
      expect(vistos).toEqual(["A1", "A2", "A3", "A1", "A2", "A3"].map((id) => `Asunto ${id}`));
    });
  });

  it("RF-65 · C6 · sin proceso le toca la rotación general", async () => {
    // Con un solo proceso en el banco, la general y la de `atencion` coincidirían: por eso hay tres.
    const prueba = catalogo({ atencion: [caso("A1")], documentos: [caso("D1")], ventas: [caso("V1")] });
    await conCatalogo(prueba, async () => {
      for (const proceso_principal of [null, "desconocido"]) {
        const { f } = await correr(lead([envio(1, "2026-12-28T13:00:00Z")], { proceso_principal }));
        unaS3(f, 2);
        const esperado = armarQuincenalS3(contenidoS3(1, undefined, prueba), datos("s3-e2", undefined));
        expect(cargaDe(f).html, String(proceso_principal)).toBe(esperado.html);
        expect(cargaDe(f).asunto, String(proceso_principal)).toBe("Asunto D1");
      }
    });
  });

  it("RF-65 · C7 · se pausa a los 90 días sin clic", async () => {
    const viejos = (primero: string) => [envio(1, primero), envio(6, "2026-12-28T13:00:00Z")];

    // 91 días y el borde exacto de 90.
    for (const primero of ["2026-10-13T13:00:00Z", "2026-10-14T13:00:00Z"]) {
      const { f } = await correr(lead(viejos(primero)));
      expect(salidas(f), primero).toHaveLength(0);
      expect(eventos(f), primero).toHaveLength(0);
      const marcas = parches(f);
      expect(marcas, primero).toHaveLength(1);
      const url = new URL(marcas[0].url);
      expect(url.searchParams.get("id"), primero).toBe(`eq.${ID_L}`);
      expect(url.searchParams.get("correo_secuencia"), primero).toBe("eq.s3");
      expect(marcas[0].body, primero).toStrictEqual({ correo_estado: "pausado", correo_pausado_en: HOY.toISOString() });
    }

    // Un clic de hace 89 días, o la casilla dejada hace poco, corren el plazo.
    for (const cambios of [
      { correo_ultimo_clic: "2026-10-15T13:00:00Z" },
      { fecha_consentimiento: "2026-12-01T13:00:00Z" },
    ]) {
      const { f } = await correr(lead(viejos("2026-10-13T13:00:00Z"), cambios));
      unaS3(f, 7, JSON.stringify(cambios));
      expect(parches(f).map((p) => p.body)).toStrictEqual([{ correo_ultimo_envio: HOY.toISOString() }]);
    }

    // Sin ningún correo de S3 nadie se pausa.
    const nuevo = await correr(lead([], { fecha_consentimiento: "2026-06-01T13:00:00Z" }));
    unaS3(nuevo.f, 1);
    expect(parches(nuevo.f).map((p) => p.body)).toStrictEqual([{ correo_ultimo_envio: HOY.toISOString() }]);
  });

  it("RF-65 · C8 · pausado no recibe nada", async () => {
    const { f } = await correr(pausado());
    sinSalidaNiParche(f);
  });

  /** El único PATCH es la vuelta a `activo`, sin correo en esa pasada. */
  function reactivada(f: F) {
    const marcas = parches(f);
    expect(marcas).toHaveLength(1);
    const url = new URL(marcas[0].url);
    expect(url.searchParams.get("id")).toBe(`eq.${ID_L}`);
    expect(url.searchParams.get("correo_estado")).toBe("eq.pausado");
    expect(marcas[0].body).toStrictEqual({ correo_estado: "activo" });
    expect(salidas(f)).toHaveLength(0);
    expect(eventos(f)).toHaveLength(0);
  }

  /** La lectura pide lo que la decisión necesita y no deja fuera a los pausados. */
  function lecturaCompleta(f: F) {
    const url = decodeURIComponent(lecturasS3(f)[0].url);
    const select = /select=([^&]*)/.exec(url)?.[1] ?? "";
    for (const columna of [
      "correo_estado",
      "correo_ultimo_clic",
      "correo_ultimo_envio",
      "correo_pausado_en",
      "fecha_consentimiento",
      "consentimiento_marketing",
      "proceso_principal",
      "citas(",
    ]) {
      expect(select).toContain(columna);
    }
    const filtros = url.replace(/select=[^&]*/, "");
    if (/correo_estado[=.]/.test(filtros)) expect(filtros).toContain("pausado");
  }

  it("RF-65 · C9 · un clic la reactiva", async () => {
    const clic = { correo_ultimo_clic: "2027-01-11T13:00:00Z" };
    const { f } = await correr(pausado(clic));
    reactivada(f);
    lecturaCompleta(f);

    const despues = await correr(pausado({ ...clic, ...ACTIVO }));
    unaS3(despues.f, 7);
  });

  it("RF-65 · C10 · volver a dejar la casilla la reactiva y sigue en S3", async () => {
    const casilla = { fecha_consentimiento: "2027-01-11T20:00:00Z" };
    const { f } = await correr(pausado(casilla));
    reactivada(f);
    lecturaCompleta(f);

    const despues = await correr(pausado({ ...casilla, ...ACTIVO }));
    unaS3(despues.f, 7);
    for (const etiqueta of etiquetas(despues.f)) expect(etiqueta).not.toMatch(/^(boletin|s4-)/);
  });

  it("RF-65 · C11 · quién recibe S3 y quién no", async () => {
    const base = (cambios: Record<string, unknown>) => lead([envio(1, "2026-12-23T13:00:00Z")], cambios);
    const futura = { estado: "agendada", inicio: "2027-01-20T13:00:00Z" };

    for (const cambios of [
      {},
      { correo_estado: "terminado" },
      { correo_estado: "agendo" },
      { correo_estado: "activo" },
      { oferta: "escritura" },
      { citas: [{ estado: "cancelada", inicio: "2027-01-20T13:00:00Z" }] },
      { citas: [{ estado: "hecha", inicio: "2027-01-04T13:00:00Z" }] },
    ]) {
      const { f } = await correr(base(cambios));
      expect(deS3(f), JSON.stringify(cambios)).toEqual(["s3-e2"]);
    }

    for (const cambios of [
      ...["baja", "rebote", "queja", "convertido"].map((correo_estado) => ({ correo_estado })),
      { consentimiento_marketing: false },
      ...["s1", "s2", "s4"].map((correo_secuencia) => ({ correo_secuencia })),
      { citas: [futura] },
      { citas: [{ estado: "agendada", inicio: null }] },
    ]) {
      const { f } = await correr(base(cambios));
      expect(lecturasS3(f), JSON.stringify(cambios)).toHaveLength(1);
      expect(deS3(f), JSON.stringify(cambios)).toEqual([]);
    }
  });

  it("RF-65 · C12 · RN-25, RN-11 y la importación también en S3", async () => {
    const reciente = await correr(lead([], { correo_ultimo_envio: "2027-01-11T13:00:00Z" }));
    sinSalidaNiParche(reciente.f, "RN-25");

    const sabado = await correr(lead(), new Date("2027-01-16T13:00:00.000Z"));
    expect(lecturasS3(sabado.f)).toHaveLength(0);
    const sinImportar = supabaseS3([lead()]);
    await pasada(sinImportar, { ahora: HOY, importacionS1Hecha: false });
    expect(lecturasS3(sinImportar)).toHaveLength(0);

    // Gemelo de presencia: en día hábil y con la importación hecha se lee y sale.
    const habil = await correr(lead());
    expect(lecturasS3(habil.f)).toHaveLength(1);
    unaS3(habil.f, 1);
  });

  it("RF-65 · C13 · si Supabase falla S3 no frena a nadie", async () => {
    const ID_S1 = "00000000-0000-4000-8000-000000000066";
    const s1 = filaLeadS1(HOY, { id: ID_S1, email: "beto@ejemplo.cl" });
    for (const [status, cuerpo, evento] of [
      [400, { code: "42703", message: "column leads.correo_pausado_en does not exist" }, "secuencia_sin_migracion"],
      [500, {}, "secuencia_supabase_fallido"],
    ] as const) {
      const f = supabaseS3([lead()], { s1: [s1], lecturaS3: Response.json(cuerpo, { status }) });
      const logger = await pasada(f, { ahora: HOY });

      expect(etiquetas(f), evento).toEqual(["s1-e1"]);
      const lineas = textoLogs(logger)
        .split("\n")
        .filter(Boolean)
        .map((l) => JSON.parse(l) as Record<string, unknown>)
        .filter((l) => l.secuencia === "s3");
      expect(lineas.map((l) => l.evento), evento).toEqual([evento]);
      for (const dato of [EMAIL_L, "beto@ejemplo.cl", "Ana Prueba"]) expect(textoLogs(logger)).not.toContain(dato);
    }
  });

  it("RF-65 · C14 · un fallo al encolar no marca ni duplica", async () => {
    const roto = supabaseS3([lead()], { salidas: 500 });
    await pasada(roto, { ahora: HOY });
    expect(salidas(roto).length).toBeGreaterThan(0);
    for (const s of salidas(roto)) expect(s.body?.clave).toBe(CLAVE(1));
    expect(parches(roto)).toHaveLength(0);
    expect(eventos(roto)).toHaveLength(0);

    const sano = await correr(lead());
    unaS3(sano.f, 1);
    expect(salidas(sano.f)[0].headers.Prefer).toContain("resolution=ignore-duplicates");
  });

  it("RF-65 · C15 · tope de 50 y sin celular ni email en la URL", async () => {
    const uid = (i: number) => `00000000-0000-4000-8000-${String(6500 + i).padStart(12, "0")}`;
    const filas = Array.from({ length: 51 }, (_, i) => lead([], { id: uid(i) }));
    const f = supabaseS3(filas);
    await pasada(f, { ahora: HOY });

    expect(deS3(f)).toEqual(Array.from({ length: 50 }, () => "s3-e1"));
    expect(parches(f)).toHaveLength(50);
    expect(eventos(f)).toHaveLength(50);
    const claves = ["asunto", "cabeceras", "destinatario", "etiqueta", "html", "nombre", "texto"];
    for (const s of salidas(f)) expect(Object.keys(s.body?.carga as object).sort()).toEqual(claves);
    for (const { url, body } of llamadas(f)) {
      expect(JSON.stringify(body ?? {})).not.toContain(TELEFONO);
      expect(url).not.toContain("@");
      expect(url).not.toContain("%40");
    }
  });
});

describe("RF-66 · S4: el boletín mensual", () => {
  // Lunes 1 de febrero de 2027, 10:00 en Chile.
  const A = new Date("2027-02-01T13:00:00.000Z");
  // La spec usa `id: "lead-s4"`, que `firmarToken` rechaza (RN-13: número o uuid): aquí va su uuid inventado.
  const ID_B = "00000000-0000-4000-8000-000000000066";
  const EMAIL_B = "pedro@ejemplo.cl";
  const CLAVE = (mes: string, id = ID_B) => `secuencia:${id}:boletin-${mes}`;

  const boletin = (cambios: Record<string, unknown> = {}) => ({
    id: ID_B,
    email: EMAIL_B,
    nombre: "Pedro Prueba",
    empresa: null,
    oferta: "diagnostico",
    calificacion: "no_es_para_ti",
    proceso_principal: null,
    consentimiento_marketing: true,
    correo_secuencia: "s4",
    correo_estado: null,
    correo_ultimo_envio: null,
    boletin_ultimo_envio: "2027-01-04T14:00:00Z" as string | null,
    citas: [],
    correo_eventos: [],
    ...cambios,
  });

  const lecturasS4 = (f: F) =>
    lecturasLeads(f).filter((c) => decodeURIComponent(c.url).includes("correo_secuencia=eq.s4"));
  const boletines = (f: F) =>
    salidas(f).filter((c) => (c.body?.carga as Carga).etiqueta.startsWith("boletin-"));

  async function correr(cambios: Record<string, unknown> = {}, ahora = A) {
    const f = supabaseSimulado([boletin(cambios)]);
    const logger = await pasada(f, { ahora });
    return { f, logger };
  }

  /** La única salida de la pasada es el boletín del mes. */
  function unBoletin(f: F, mes: string, motivo = mes) {
    expect(salidas(f), motivo).toHaveLength(1);
    expect(salidas(f)[0].body, motivo).toMatchObject({ clave: CLAVE(mes), lead_id: ID_B });
  }

  /** La lectura de S4 se hizo y no encoló nada. */
  function sinBoletin(f: F, motivo: string) {
    expect(lecturasS4(f), motivo).toHaveLength(1);
    expect(boletines(f), motivo).toHaveLength(0);
  }

  it("RF-66 · C17 · S4 recibe solo el boletín", async () => {
    const { f } = await correr();

    expect(lecturasS4(f)).toHaveLength(1);
    const url = decodeURIComponent(lecturasS4(f)[0].url);
    expect(url).toContain("consentimiento_marketing=is.true");
    expect(lecturasS4(f)[0].url).not.toContain("@");
    expect(lecturasS4(f)[0].url).not.toContain("%40");

    expect(salidas(f)).toHaveLength(1);
    expect(salidas(f)[0].body).toMatchObject({
      destino: "correo",
      tipo: "secuencia",
      lead_id: ID_B,
      clave: CLAVE("2027-02"),
    });
    const carga = cargaDe(f);
    expect(carga.etiqueta).toBe("boletin-2027-02");
    expect(carga.destinatario).toBe(EMAIL_B);
    expect(carga.asunto).toBe("Una idea de automatización para tu pyme · febrero");
    expect(Object.keys(carga).sort()).toEqual([
      "asunto",
      "cabeceras",
      "destinatario",
      "etiqueta",
      "html",
      "nombre",
      "texto",
    ]);

    expect(parches(f)).toHaveLength(1);
    expect(parches(f)[0].url).toBe(`${REST}/leads?id=eq.${ID_B}`);
    expect(parches(f)[0].body).toStrictEqual({
      correo_ultimo_envio: A.toISOString(),
      boletin_ultimo_envio: A.toISOString(),
    });
    expect(eventos(f)).toHaveLength(1);
    expect(eventos(f)[0].body).toStrictEqual({
      lead_id: ID_B,
      codigo: "boletin-2027-02",
      tipo: "enviado",
      en: A.toISOString(),
    });

    // Orden (RO-06): primero se encola, después se marca y al final el evento.
    const escrituras = llamadas(f)
      .filter((c) => c.metodo !== "GET")
      .map((c) => c.url);
    expect(escrituras).toEqual([salidas(f)[0].url, parches(f)[0].url, eventos(f)[0].url]);
  });

  it("RF-66 · C18 · el boletín no lleva llamado a agendar", async () => {
    const { f } = await correr();
    unBoletin(f, "2027-02");
    const carga = cargaDe(f);
    for (const prohibido of ["/agendar", "Elegir", "agendar"]) {
      expect(carga.html, prohibido).not.toContain(prohibido);
      expect(carga.texto, prohibido).not.toContain(prohibido);
    }
    expect(carga.texto).toContain(`${SITIO}/email/baja?t=`);
    expect(carga.html).toContain(`${SITIO}/email/baja?t=`);
    expect(carga.cabeceras["List-Unsubscribe"]).toContain("/api/email/baja?t=");
    expect(carga.cabeceras["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
  });

  it("RF-66 · C19 · un solo boletín por mes calendario", async () => {
    const enviado = { boletin_ultimo_envio: "2027-02-01T13:00:00Z" };
    const mismoMes = await correr(enviado, new Date("2027-02-26T13:00:00.000Z"));
    sinBoletin(mismoMes.f, "26 de febrero");

    const marzo = await correr(enviado, new Date("2027-03-01T13:00:00.000Z"));
    unBoletin(marzo.f, "2027-03");
    expect(cargaDe(marzo.f).asunto).toBe("Una idea de automatización para tu pyme · marzo");

    const primero = await correr({ boletin_ultimo_envio: null });
    unBoletin(primero.f, "2027-02", "sin boletín previo");
  });

  it("RF-66 · C20 · RN-25 también en el boletín", async () => {
    const unDia = await correr({ boletin_ultimo_envio: null, correo_ultimo_envio: "2027-01-31T13:00:00Z" });
    sinBoletin(unDia.f, "1 día");

    const dosDias = await correr({ boletin_ultimo_envio: null, correo_ultimo_envio: "2027-01-30T13:00:00Z" });
    unBoletin(dosDias.f, "2027-02", "2 días");

    const otroMes = await correr(
      { boletin_ultimo_envio: "2027-03-31T13:00:00Z", correo_ultimo_envio: null },
      new Date("2027-04-01T13:00:00.000Z"),
    );
    sinBoletin(otroMes.f, "otro mes, 1 día");
  });

  it("RF-66 · C21 · quién recibe el boletín y quién no", async () => {
    const no: Array<Record<string, unknown>> = [
      ...["baja", "rebote", "queja", "convertido", "pausado"].map((correo_estado) => ({ correo_estado })),
      { consentimiento_marketing: false },
      { correo_secuencia: "s3" },
      { correo_secuencia: "ninguna" },
    ];
    for (const cambios of no) {
      const { f } = await correr(cambios);
      sinBoletin(f, JSON.stringify(cambios));
    }

    const si: Array<Record<string, unknown>> = [
      { correo_estado: "activo" },
      { correo_estado: "terminado" },
      { correo_estado: "agendo" },
      { oferta: "escritura" },
    ];
    for (const cambios of si) {
      const { f } = await correr(cambios);
      expect(boletines(f), JSON.stringify(cambios)).toHaveLength(1);
      expect(boletines(f)[0].body?.clave, JSON.stringify(cambios)).toBe(CLAVE("2027-02"));
    }
  });

  it("RF-66 · C22 · horario hábil e importación también en S4", async () => {
    // Gemelo: en horario hábil y con la importación hecha, S4 sí se lee.
    const habil = await correr();
    expect(lecturasS4(habil.f)).toHaveLength(1);

    const sabado = await correr({}, new Date("2027-02-06T13:00:00.000Z"));
    expect(lecturasS4(sabado.f)).toHaveLength(0);
    expect(salidas(sabado.f)).toHaveLength(0);

    const sinImportacion = supabaseSimulado([boletin()]);
    await pasada(sinImportacion, { ahora: A, importacionS1Hecha: false });
    expect(lecturasS4(sinImportacion)).toHaveLength(0);
    expect(salidas(sinImportacion)).toHaveLength(0);
  });

  it("RF-66 · C23 · si Supabase o la cola fallan nadie se queda esperando", async () => {
    const lecturaRota = (status: number, cuerpo: string) =>
      vi.fn<typeof fetch>(async (url, init) => {
        const u = String(url);
        if ((init?.method ?? "GET") === "GET") {
          if (decodeURIComponent(u).includes("correo_secuencia=eq.s4")) return new Response(cuerpo, { status });
          return Response.json([]);
        }
        return new Response(null, { status: 201 });
      });

    for (const [status, cuerpo, evento] of [
      [400, JSON.stringify({ code: "42703" }), "secuencia_sin_migracion"],
      [500, "{}", "secuencia_supabase_fallido"],
    ] as const) {
      const f = lecturaRota(status, cuerpo);
      const logger = await pasada(f, { ahora: A });
      expect(boletines(f), evento).toHaveLength(0);
      const lineas = textoLogs(logger)
        .split("\n")
        .filter(Boolean)
        .map((l) => JSON.parse(l) as Record<string, unknown>)
        .filter((l) => l.secuencia === "s4");
      expect(lineas.map((l) => l.evento), evento).toEqual([evento]);
      expect(textoLogs(logger)).not.toContain(EMAIL_B);
      expect(textoLogs(logger)).not.toContain("Pedro");
    }

    const roto = supabaseSimulado([boletin()], { salidas: 500 });
    await pasada(roto, { ahora: A });
    expect(salidas(roto).length).toBeGreaterThan(0);
    for (const s of salidas(roto)) expect(s.body?.clave).toBe(CLAVE("2027-02"));
    expect(parches(roto)).toHaveLength(0);
    expect(eventos(roto)).toHaveLength(0);

    const sano = await correr();
    unBoletin(sano.f, "2027-02");
  });

  it("RF-66 · C24 · tope de 50 boletines por pasada", async () => {
    const uid = (i: number) => `00000000-0000-4000-8000-${String(6600 + i).padStart(12, "0")}`;
    const f = supabaseSimulado(Array.from({ length: 51 }, (_, i) => boletin({ id: uid(i) })));
    await pasada(f, { ahora: A });
    expect(salidas(f).map((c) => (c.body?.carga as Carga).etiqueta)).toEqual(
      Array.from({ length: 50 }, () => "boletin-2027-02"),
    );
  });
});

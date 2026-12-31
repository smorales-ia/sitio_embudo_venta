import { describe, expect, it, vi } from "vitest";
import { armarCorreoS1 } from "@/content/email-s1";
import { pasadaSecuenciaDiagnostico } from "@/lib/correos/secuencia-diagnostico";
import { firmarToken } from "@/lib/email/token";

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

      const lecturas = lecturasLeads(f);
      expect(lecturas).toHaveLength(1);
      expect(decodeURIComponent(lecturas[0].url)).toContain("citas(");
      expect(llamadas(f).filter((c) => c.metodo === "GET")).toHaveLength(1);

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
      expect(lecturasLeads(antes), `e${n} antes`).toHaveLength(1);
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
    expect(lecturasLeads(despues)).toHaveLength(1);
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
    expect(lecturasLeads(retiro)[0].url).not.toMatch(/&consentimiento_marketing=(is|eq)\.true/);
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
    const url = lecturasLeads(entran)[0].url;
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

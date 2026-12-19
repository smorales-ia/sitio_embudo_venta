import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { ProveedorCrm } from "@/lib/proveedores/crm";
import { crearProveedorCrm } from "@/lib/proveedores/elegir";
import { encolarSalida, manejarPendientesSalidas } from "@/lib/salidas";

// RF-44 · la cola de salida: lo que `pendientes` entrega a n8n (correo, social) y lo que la propia app manda al CRM.
// Todo con fetch, sleep, reloj, logger y ProveedorCrm simulados: nunca red real.
const RAIZ = new URL("../../", import.meta.url);
const SECRETO = "prueba-prueba-prueba";
const SB = { url: "https://abcdefghijklmnopqrst.supabase.co", key: "sb_secret_x" };
const AHORA = new Date("2026-12-15T13:00:00.000Z");
const EMAIL = "cliente.prueba@ejemplo.cl";
const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;

function firmar(cuerpo: string, ahora = AHORA, secreto = SECRETO) {
  const t = Math.floor(ahora.getTime() / 1000);
  return `t=${t},v1=${createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex")}`;
}

const sinEspera = vi.fn(async () => {});
const loggerSimulado = () => ({ log: vi.fn(), error: vi.fn() });
const crmSimulado = (resultado: () => Promise<{ idExterno: string }> = async () => ({ idExterno: "501" })) =>
  ({
    upsertContacto: vi.fn(resultado),
    crearNegocio: vi.fn(),
    moverNegocio: vi.fn(),
    negociosModificadosDesde: vi.fn(),
  }) satisfies ProveedorCrm;

type Lectura = unknown[] | number;
interface Simulado {
  correoSocial?: Lectura;
  crm?: Lectura;
  otros?: (url: string) => unknown[];
}
const responder = (l: Lectura) =>
  typeof l === "number" ? new Response("{}", { status: l }) : new Response(JSON.stringify(l), { status: 200 });

/** Supabase simulado: reparte cada GET según el filtro de la URL y acepta todo PATCH. */
function supabaseSimulado(o: Simulado = {}) {
  return vi.fn<typeof fetch>(async (url, init) => {
    const u = String(url);
    if ((init?.method ?? "GET") === "PATCH") return new Response(null, { status: 204 });
    if (u.includes("destino=in.(correo,social)")) return responder(o.correoSocial ?? []);
    if (u.includes("tipo=eq.upsert_contacto")) return responder(o.crm ?? []);
    return responder(o.otros?.(u) ?? []);
  });
}

type F = ReturnType<typeof supabaseSimulado>;
const lecturas = (f: F) =>
  f.mock.calls.filter(([, init]) => (init?.method ?? "GET") === "GET").map(([url]) => String(url));
const parches = (f: F) =>
  f.mock.calls
    .filter(([, init]) => init?.method === "PATCH")
    .map(([url, init]) => ({ url: String(url), body: JSON.parse(String(init?.body)) as Record<string, unknown> }));
const parcheDe = (f: F, n: number) => parches(f).filter((p) => p.url.includes(`id=eq.${id(n)}`));
const textoLogs = (l: ReturnType<typeof loggerSimulado>) =>
  [...l.log.mock.calls, ...l.error.mock.calls].map((c) => String(c[0])).join("\n");
const eventos = (l: ReturnType<typeof loggerSimulado>) =>
  l.error.mock.calls.map((c) => JSON.parse(String(c[0])) as Record<string, unknown>);

async function pasada(fetchImpl: F, extra: { crm?: ProveedorCrm | null } = {}) {
  const logger = loggerSimulado();
  const r = await manejarPendientesSalidas({
    cuerpo: "",
    firma: firmar(""),
    secreto: SECRETO,
    supabase: SB,
    crm: null,
    ahora: AHORA,
    fetchImpl,
    sleep: sinEspera,
    logger,
    ...extra,
  });
  return { r, logger };
}

const cargaCorreo = {
  destinatario: EMAIL,
  nombre: "Cliente",
  asunto: "Asunto de prueba",
  html: "<p>Hola</p>",
  texto: "Hola",
  cabeceras: { "List-Unsubscribe": "<https://sitio-prueba.cl/baja?t=x>" },
  etiqueta: "aviso-cita-prospecto",
  telefono: "+56 9 1111 1111",
};
const filaCorreo = (n: number, carga: Record<string, unknown>, intentos = 0) => ({
  id: id(n),
  destino: "correo",
  tipo: "aviso_cita",
  intentos,
  carga,
});
const filaCrm = (n: number, intentos: number, leads: Record<string, unknown>) => ({
  id: id(n),
  tipo: "upsert_contacto",
  intentos,
  creado_en: "2026-12-15T12:00:00.000Z",
  leads,
});
const leadSincronizado = {
  email: EMAIL,
  hubspot_sincronizado: true,
  hubspot_intento_en: "2026-12-15T12:00:01.000Z",
};
const leadPendiente = { email: EMAIL, hubspot_sincronizado: false, hubspot_intento_en: null };

describe("RF-44 · cola de salida", () => {
  it("C4 · pide hasta 50 pendientes con menos de 5 intentos", async () => {
    const f = supabaseSimulado();
    const { r } = await pasada(f);

    expect(r).toEqual({ status: 200, body: { salidas: [] } });
    const urls = lecturas(f);
    const url = urls.find((u) => u.includes("destino=in.(correo,social)"));
    expect(url).toBeDefined();
    expect(url!.startsWith("https://abcdefghijklmnopqrst.supabase.co/rest/v1/salidas?")).toBe(true);
    for (const trozo of ["estado=eq.pendiente", "intentos=lt.5", "order=creado_en.asc", "limit=50"]) {
      expect(url).toContain(trozo);
    }
    expect(url).not.toContain("destino=eq.crm");
    const init = f.mock.calls.find(([u]) => String(u) === url)?.[1];
    expect((init?.headers as Record<string, string>).apikey).toBe("sb_secret_x");
    for (const u of urls) {
      expect(u).not.toContain("@");
      expect(u).not.toContain("%40");
    }
  });

  it("C5 · arma cada destino: correo", async () => {
    const completa = filaCorreo(1, cargaCorreo);
    const { r } = await pasada(supabaseSimulado({ correoSocial: [completa] }));
    expect(r.status).toBe(200);
    expect((r.body.salidas as unknown[])[0]).toEqual({
      id: id(1),
      destino: "correo",
      tipo: "aviso_cita",
      destinatario: EMAIL,
      nombre: "Cliente",
      asunto: "Asunto de prueba",
      html: "<p>Hola</p>",
      texto: "Hola",
      cabeceras: { "List-Unsubscribe": "<https://sitio-prueba.cl/baja?t=x>" },
      etiqueta: "aviso-cita-prospecto",
    });

    const minima = filaCorreo(1, { destinatario: EMAIL, asunto: "Asunto de prueba", html: "<p>Hola</p>", texto: "Hola" });
    const { r: r2 } = await pasada(supabaseSimulado({ correoSocial: [minima] }));
    const salida = (r2.body.salidas as Array<Record<string, unknown>>)[0];
    expect(salida.nombre).toBe("");
    expect(salida.cabeceras).toEqual({});
    expect(salida.etiqueta).toBe("aviso_cita");
  });

  it("C6 · arma cada destino: social", async () => {
    const fila = {
      id: id(2),
      destino: "social",
      tipo: "respuesta_comentario",
      intentos: 1,
      carga: { red: "instagram", id: "17900000000000001", texto: "Te dejo el enlace", nombre_mostrado: "Cliente Prueba" },
    };
    const { r } = await pasada(supabaseSimulado({ correoSocial: [fila] }));
    expect((r.body.salidas as unknown[])[0]).toEqual({
      id: id(2),
      destino: "social",
      tipo: "respuesta_comentario",
      red: "instagram",
      objetivo: "17900000000000001",
      texto: "Te dejo el enlace",
    });
  });

  it("C7 · una carga incompleta no se entrega y suma un intento", async () => {
    const sinAsunto = filaCorreo(1, { destinatario: EMAIL, html: "<p>Hola</p>", texto: "Hola" }, 2);
    const sinTexto = {
      id: id(2),
      destino: "social",
      tipo: "respuesta_comentario",
      intentos: 0,
      carga: { red: "instagram", id: "17900000000000001" },
    };
    const f = supabaseSimulado({ correoSocial: [sinAsunto, sinTexto] });
    const { r } = await pasada(f);

    expect(r).toEqual({ status: 200, body: { salidas: [] } });
    for (const [n, intentos] of [
      [1, 2],
      [2, 0],
    ] as const) {
      const p = parcheDe(f, n);
      expect(p).toHaveLength(1);
      expect(p[0].url).toContain("/rest/v1/salidas");
      expect(p[0].url).toContain("estado=eq.pendiente");
      expect(p[0].url).toContain(`intentos=eq.${intentos}`);
      expect(p[0].body.intentos).toBe(intentos + 1);
      expect(typeof p[0].body.error).toBe("string");
      expect((p[0].body.error as string).length).toBeGreaterThan(0);
    }
  });

  it("C8 · nace hecha si HubSpot ya sincronizó", async () => {
    const f = supabaseSimulado({ crm: [filaCrm(3, 0, leadSincronizado)] });
    const crm = crmSimulado();
    const { r } = await pasada(f, { crm });

    const lecturaCrm = lecturas(f).find((u) => u.includes("tipo=eq.upsert_contacto"));
    expect(lecturaCrm).toBeDefined();
    for (const trozo of ["destino=eq.crm", "estado=eq.pendiente", "intentos=lt.5", "limit=50", "leads("]) {
      expect(lecturaCrm).toContain(trozo);
    }
    expect(crm.upsertContacto).not.toHaveBeenCalled();
    expect(JSON.stringify(r.body.salidas)).not.toContain(id(3));
    const p = parcheDe(f, 3);
    expect(p).toHaveLength(1);
    expect(p[0].url).toContain("estado=eq.pendiente");
    expect(p[0].body).toEqual({ estado: "hecha", hecha_en: "2026-12-15T13:00:00.000Z" });
  });

  it("C9 · reintenta lo que HubSpot no recibió, también el paso 2 de un lead ya sincronizado", async () => {
    const viejo = { ...leadSincronizado, hubspot_intento_en: "2026-12-15T11:00:00.000Z" };
    const f = supabaseSimulado({ crm: [filaCrm(3, 0, viejo), filaCrm(4, 0, leadPendiente)] });
    const crm = crmSimulado();
    const { r } = await pasada(f, { crm });

    expect(crm.upsertContacto).toHaveBeenCalledTimes(2);
    expect(crm.upsertContacto).toHaveBeenCalledWith(viejo);
    expect(crm.upsertContacto).toHaveBeenCalledWith(leadPendiente);
    expect(r.body.salidas).toEqual([]);
    for (const n of [3, 4]) {
      const p = parcheDe(f, n);
      expect(p).toHaveLength(1);
      expect(p[0].body).toEqual({ estado: "hecha", hecha_en: "2026-12-15T13:00:00.000Z", id_externo: "501" });
    }
  });

  it("C10 · un fallo del CRM suma un intento y no bloquea la pasada", async () => {
    const f = supabaseSimulado({ crm: [filaCrm(4, 1, leadPendiente)] });
    const crm = crmSimulado(async () => {
      throw new Error("HubSpot respondió 503");
    });
    const { r, logger } = await pasada(f, { crm });

    expect(r.status).toBe(200);
    const p = parcheDe(f, 4);
    expect(p).toHaveLength(1);
    expect(p[0].url).toContain("intentos=eq.1");
    expect(p[0].body).toEqual({ intentos: 2, error: "HubSpot respondió 503" });
    expect(eventos(logger)).toContainEqual(
      expect.objectContaining({ evento: "salida_fallida", destino: "crm", id: id(4) }),
    );
    expect(textoLogs(logger)).not.toContain(EMAIL);
  });

  it("C11 · con el CRM en ninguno no se manda nada al CRM", async () => {
    const viejo = { ...leadSincronizado };
    const f = supabaseSimulado({ crm: [filaCrm(3, 0, viejo), filaCrm(4, 0, leadPendiente)] });
    const { r } = await pasada(f, { crm: null });

    const p3 = parcheDe(f, 3);
    expect(p3).toHaveLength(1);
    expect(p3[0].body).toEqual({ estado: "hecha", hecha_en: "2026-12-15T13:00:00.000Z" });
    expect(parcheDe(f, 4)).toHaveLength(0);
    expect(JSON.stringify(r.body.salidas)).not.toContain(id(3));
    expect(JSON.stringify(r.body.salidas)).not.toContain(id(4));
  });

  it("C6 · de punta a punta con el CRM sin token: crearProveedorCrm({}) deja la salida pendiente, sin PATCH ni intentos", async () => {
    const f = supabaseSimulado({ crm: [filaCrm(4, 2, leadPendiente)] });
    const { r } = await pasada(f, { crm: crearProveedorCrm({}) });

    expect(r.status).toBe(200);
    expect(lecturas(f).some((u) => u.includes("tipo=eq.upsert_contacto"))).toBe(true);
    expect(parches(f)).toHaveLength(0);
    expect(parcheDe(f, 4)).toHaveLength(0);
  });

  it("C12 · no entrega más de 5 intentos: el quinto la deja fallida", async () => {
    const f = supabaseSimulado({ crm: [filaCrm(4, 4, leadPendiente)] });
    const crm = crmSimulado(async () => {
      throw new Error("HubSpot respondió 503");
    });
    await pasada(f, { crm });

    const p = parcheDe(f, 4);
    expect(p).toHaveLength(1);
    expect(p[0].url).toContain("intentos=eq.4");
    expect(p[0].body.intentos).toBe(5);
    expect(p[0].body.estado).toBe("fallida");
    expect(typeof p[0].body.error).toBe("string");
    expect((p[0].body.error as string).length).toBeGreaterThan(0);
    const urls = lecturas(f).filter((u) => u.includes("/rest/v1/salidas"));
    expect(urls.length).toBeGreaterThan(0);
    for (const u of urls) expect(u).toContain("intentos=lt.5");
  });

  it("C13 · Supabase caído responde 502 tras un reintento", async () => {
    const f = supabaseSimulado({ correoSocial: 503 });
    const { r, logger } = await pasada(f);

    expect(r).toEqual({ status: 502, body: { ok: false } });
    expect(lecturas(f).filter((u) => u.includes("destino=in.(correo,social)"))).toHaveLength(2);
    expect(eventos(logger)).toContainEqual(
      expect.objectContaining({ evento: "salidas_supabase_fallido", status: 503 }),
    );
  });

  it("C25 · las salidas de negocio esperan pendientes sin sumar intentos", async () => {
    const negocio = { id: id(5), destino: "crm", tipo: "negocio", estado: "pendiente", intentos: 0, carga: { etapa: "demo_agendada" } };
    const mover = { id: id(6), destino: "crm", tipo: "mover_negocio", estado: "pendiente", intentos: 0, carga: { etapa: "cliente" } };
    const f = supabaseSimulado({ otros: () => [negocio, mover] });
    const crm = crmSimulado();
    const { r } = await pasada(f, { crm });

    expect(r).toEqual({ status: 200, body: { salidas: [] } });
    expect(crm.upsertContacto).not.toHaveBeenCalled();
    expect(crm.crearNegocio).not.toHaveBeenCalled();
    expect(crm.moverNegocio).not.toHaveBeenCalled();
    expect(parcheDe(f, 5)).toHaveLength(0);
    expect(parcheDe(f, 6)).toHaveLength(0);
  });
});

describe("RF-44 · alta de salidas y migración", () => {
  const entrada = {
    destino: "correo",
    tipo: "aviso_cita",
    clave: "aviso_cita:prospecto:ev-1",
    carga: { destinatario: EMAIL },
    leadId: id(9),
  } as const;

  it("C18 · idempotente por clave", async () => {
    const ok = vi.fn<typeof fetch>(async () => new Response(null, { status: 201 }));
    await encolarSalida(entrada, SB, { fetchImpl: ok, sleep: sinEspera });
    await encolarSalida(entrada, SB, { fetchImpl: ok, sleep: sinEspera });

    expect(ok).toHaveBeenCalledTimes(2);
    for (const [url, init] of ok.mock.calls) {
      expect(String(url)).toBe("https://abcdefghijklmnopqrst.supabase.co/rest/v1/salidas?on_conflict=clave");
      expect(init?.method).toBe("POST");
      expect((init?.headers as Record<string, string>).Prefer).toContain("resolution=ignore-duplicates");
      expect(JSON.parse(String(init?.body))).toEqual({
        destino: "correo",
        tipo: "aviso_cita",
        clave: "aviso_cita:prospecto:ev-1",
        carga: { destinatario: EMAIL },
        lead_id: id(9),
      });
    }

    const caido = vi.fn<typeof fetch>(async () => new Response("{}", { status: 503 }));
    const r = await encolarSalida(entrada, SB, { fetchImpl: caido, sleep: sinEspera });
    expect(r).toMatchObject({ ok: false });
    expect(caido).toHaveBeenCalledTimes(2);
  });

  it("C19 · la tabla salidas guarda el id externo", () => {
    const sql = readFileSync(new URL("supabase/migrations/20261214120000_embudo_escritura.sql", RAIZ), "utf8").replace(/\r\n/g, "\n");
    const bloque = sql.match(/create table if not exists public\.salidas \(([\s\S]*?)\n\);/i);
    expect(bloque).not.toBeNull();
    expect(bloque![1]).toMatch(/^\s*id_externo text\b/m);
  });
});

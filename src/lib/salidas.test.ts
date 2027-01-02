import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { ProveedorCrm } from "@/lib/proveedores/crm";
import { crearProveedorCrm } from "@/lib/proveedores/elegir";
import { crearProveedorCrmHubspot } from "@/lib/proveedores/hubspot-crm";
import { encolarMoverNegocio, encolarSalida, manejarPendientesSalidas } from "@/lib/salidas";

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
    if (u.includes("destino=eq.crm")) return responder(o.crm ?? []);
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

async function pasada(
  fetchImpl: F,
  extra: { crm?: ProveedorCrm | null; sitio?: string; supabase?: { url: string; key: string }; emailDueno?: string } = {},
) {
  const logger = loggerSimulado();
  const r = await manejarPendientesSalidas({
    cuerpo: "",
    firma: firmar(""),
    secreto: SECRETO,
    supabase: SB,
    crm: null,
    sitio: "https://sitio-prueba.cl",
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

    const lecturaCrm = lecturas(f).find((u) => u.includes("destino=eq.crm"));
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
    expect(lecturas(f).some((u) => u.includes("destino=eq.crm"))).toBe(true);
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
    // Ni la lectura por `clave` del estado de la importación de S1 (RF-61) ni la de las importaciones ya `fallida` para
    // el aviso al dueño (RF-96) son lecturas de la cola: no entregan nada.
    const urls = lecturas(f).filter(
      (u) => u.includes("/rest/v1/salidas") && !u.includes("clave=") && !u.includes("tipo=eq.importar_estado_s1&estado=eq.fallida"),
    );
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

});

// ---------------------------------------------------------------------------------------------
// RF-51 · negocio en «Demo agendada» y movimientos por la cola
// ---------------------------------------------------------------------------------------------

const ID_LEAD = id(7);
const filaNegocio = (n: number, tipo: "negocio" | "mover_negocio", intentos: number, etapa: string, leads: Record<string, unknown>) => ({
  id: id(n),
  tipo,
  intentos,
  creado_en: "2026-12-15T12:00:00.000Z",
  lead_id: ID_LEAD,
  carga: { etapa },
  leads,
});
// Lead ya sincronizado por RF-15 después de nacer la salida: `naceHecha` no debe aplicarse a un negocio.
const leadSinNegocio = {
  email: EMAIL,
  empresa: "Estudio Prueba",
  hubspot_sincronizado: true,
  hubspot_intento_en: "2026-12-15T12:00:01.000Z",
  crm_negocio_id: null,
};
const leadConNegocio = { ...leadSinNegocio, crm_negocio_id: "9001" };

const crmNegocios = (crear: () => Promise<{ idExterno: string }> = async () => ({ idExterno: "9001" })) =>
  ({
    upsertContacto: vi.fn(async () => ({ idExterno: "501" })),
    crearNegocio: vi.fn(crear),
    moverNegocio: vi.fn(async () => {}),
    negociosModificadosDesde: vi.fn(),
  }) satisfies ProveedorCrm;

const aLeads = (f: F) => parches(f).filter((p) => new URL(p.url).pathname === "/rest/v1/leads");
const aSalidas = (f: F) => parches(f).filter((p) => new URL(p.url).pathname === "/rest/v1/salidas");

describe("RF-51 · negocio y movimientos por la cola", () => {
  it("RF-51 · C3 · la salida de negocio crea el negocio y guarda crm_negocio_id", async () => {
    const f = supabaseSimulado({ crm: [filaNegocio(5, "negocio", 0, "demo_agendada", leadSinNegocio)] });
    const crm = crmNegocios();
    const { r } = await pasada(f, { crm });

    const lecturaCrm = lecturas(f).find((u) => u.includes("destino=eq.crm"));
    expect(lecturaCrm).toBeDefined();
    const tipos = /tipo=in\.\(([^)]*)\)/.exec(lecturaCrm!)?.[1].split(",");
    expect(tipos).toEqual(expect.arrayContaining(["upsert_contacto", "negocio", "mover_negocio"]));
    for (const trozo of [
      "estado=eq.pendiente",
      "intentos=lt.5",
      "order=creado_en.asc",
      "limit=50",
      "crm_negocio_id",
      "lead_id",
    ]) {
      expect(lecturaCrm).toContain(trozo);
    }
    expect(lecturaCrm).not.toContain("tipo=eq.upsert_contacto");

    expect(crm.crearNegocio).toHaveBeenCalledTimes(1);
    expect(crm.crearNegocio).toHaveBeenCalledWith(leadSinNegocio, "demo_agendada");
    expect(crm.moverNegocio).not.toHaveBeenCalled();
    expect(crm.upsertContacto).not.toHaveBeenCalled();

    const todos = parches(f);
    expect(todos).toHaveLength(2);
    expect(todos[0].url).toContain(`/rest/v1/leads?id=eq.${ID_LEAD}`);
    expect(todos[0].url).toContain("crm_negocio_id=is.null");
    expect(todos[0].body).toEqual({ crm_negocio_id: "9001" });
    expect(todos[1].url).toContain("/rest/v1/salidas");
    expect(todos[1].url).toContain(`id=eq.${id(5)}`);
    expect(todos[1].url).toContain("estado=eq.pendiente");
    expect(todos[1].body).toEqual({ estado: "hecha", hecha_en: "2026-12-15T13:00:00.000Z", id_externo: "9001" });
    expect(r).toEqual({ status: 200, body: { salidas: [] } });
  });

  it("RF-51 · C4 · con el negocio ya creado la salida se cierra sin llamar al CRM", async () => {
    const f = supabaseSimulado({ crm: [filaNegocio(5, "negocio", 0, "demo_agendada", leadConNegocio)] });
    const crm = crmNegocios();
    const { r } = await pasada(f, { crm });

    expect(lecturas(f).some((u) => u.includes("destino=eq.crm"))).toBe(true); // la pasada sí corrió
    expect(crm.crearNegocio).not.toHaveBeenCalled();
    expect(crm.moverNegocio).not.toHaveBeenCalled();
    expect(aLeads(f)).toHaveLength(0);
    expect(parches(f)).toHaveLength(1);
    const p = parcheDe(f, 5);
    expect(p).toHaveLength(1);
    expect(p[0].body).toEqual({ estado: "hecha", hecha_en: "2026-12-15T13:00:00.000Z", id_externo: "9001" });
    expect(r).toEqual({ status: 200, body: { salidas: [] } });
  });

  it("RF-51 · C5 · la salida de mover_negocio mueve el negocio guardado", async () => {
    const f = supabaseSimulado({ crm: [filaNegocio(6, "mover_negocio", 0, "cliente", leadConNegocio)] });
    const crm = crmNegocios();
    await pasada(f, { crm });

    expect(crm.moverNegocio).toHaveBeenCalledTimes(1);
    expect(crm.moverNegocio).toHaveBeenCalledWith("9001", "cliente");
    expect(crm.crearNegocio).not.toHaveBeenCalled();
    expect(aLeads(f)).toHaveLength(0);
    expect(parches(f)).toHaveLength(1);
    expect(parcheDe(f, 6)[0].body).toEqual({ estado: "hecha", hecha_en: "2026-12-15T13:00:00.000Z", id_externo: "9001" });
  });

  it("RF-51 · C6 · mover sin negocio suma un intento y no bloquea la pasada", async () => {
    const f = supabaseSimulado({ crm: [filaNegocio(6, "mover_negocio", 1, "cliente", leadSinNegocio)] });
    const crm = crmNegocios();
    const { r, logger } = await pasada(f, { crm });

    expect(crm.moverNegocio).not.toHaveBeenCalled();
    expect(crm.crearNegocio).not.toHaveBeenCalled();
    const p = aSalidas(f);
    expect(p).toHaveLength(1);
    expect(p[0].url).toContain(`id=eq.${id(6)}`);
    expect(p[0].url).toContain("intentos=eq.1");
    expect(p[0].body).toEqual({ intentos: 2, error: "El lead no tiene negocio en el CRM" });
    expect(r).toEqual({ status: 200, body: { salidas: [] } });
    expect(eventos(logger)).toContainEqual(expect.objectContaining({ evento: "salida_fallida", destino: "crm", id: id(6) }));
    expect(textoLogs(logger)).not.toContain(EMAIL);
  });

  it("RF-51 · C7 · encolarMoverNegocio es idempotente por clave", async () => {
    const ok = vi.fn<typeof fetch>(async () => new Response(null, { status: 201 }));
    const opciones = { fetchImpl: ok, sleep: sinEspera };
    const lead = "00000000-0000-4000-8000-000000000009";
    await encolarMoverNegocio({ leadId: lead, etapa: "prueba" }, SB, opciones);
    await encolarMoverNegocio({ leadId: lead, etapa: "prueba" }, SB, opciones);
    await encolarMoverNegocio({ leadId: lead, etapa: "cliente" }, SB, opciones);

    expect(ok).toHaveBeenCalledTimes(3);
    const cuerpos = ok.mock.calls.map(([, init]) => JSON.parse(String(init?.body)) as Record<string, unknown>);
    for (const [url, init] of ok.mock.calls) {
      expect(String(url)).toBe("https://abcdefghijklmnopqrst.supabase.co/rest/v1/salidas?on_conflict=clave");
      expect(init?.method).toBe("POST");
      expect((init?.headers as Record<string, string>).Prefer).toBe("resolution=ignore-duplicates,return=minimal");
    }
    const de = (etapa: string) => ({
      destino: "crm",
      tipo: "mover_negocio",
      clave: `mover_negocio:${lead}:${etapa}`,
      carga: { etapa },
      lead_id: lead,
    });
    expect(cuerpos[0]).toEqual(de("prueba"));
    expect(cuerpos[1]).toEqual(de("prueba"));
    expect(cuerpos[2]).toEqual(de("cliente"));
    expect(cuerpos[0].clave).toBe(cuerpos[1].clave);
    expect(cuerpos[2].clave).not.toBe(cuerpos[0].clave);
  });

  it("RF-51 · C8 · calificado no encola un movimiento", async () => {
    const ok = vi.fn<typeof fetch>(async () => new Response(null, { status: 201 }));
    const lead = "00000000-0000-4000-8000-000000000009";
    await expect(
      encolarMoverNegocio({ leadId: lead, etapa: "calificado" }, SB, { fetchImpl: ok, sleep: sinEspera }),
    ).resolves.not.toThrow();
    expect(ok).not.toHaveBeenCalled();

    // gemelo de presencia: con una etapa del pipeline la misma llamada sí escribe
    await encolarMoverNegocio({ leadId: lead, etapa: "demo_hecha" }, SB, { fetchImpl: ok, sleep: sinEspera });
    expect(ok).toHaveBeenCalledTimes(1);
  });

  it("RF-51 · C10 · sin el pipeline la salida espera pendiente sin gastar intentos", async () => {
    const hubspot = vi.fn<typeof fetch>(async (url) =>
      String(url) === "https://api.hubapi.com/crm/v3/pipelines/deals"
        ? new Response(JSON.stringify({ results: [{ id: "p-ventas", label: "Pipeline de ventas", stages: [] }] }), { status: 200 })
        : String(url).includes("/crm/v3/objects/contacts/")
          ? new Response(JSON.stringify({ properties: { hs_object_id: "501" } }), { status: 200 })
          : new Response("{}", { status: 404 }),
    );
    const crm = crearProveedorCrmHubspot({ token: "pat-123", fetchImpl: hubspot, sleep: sinEspera });
    const f = supabaseSimulado({ crm: [filaNegocio(5, "negocio", 0, "demo_agendada", leadSinNegocio)] });
    const { r, logger } = await pasada(f, { crm });

    expect(r).toEqual({ status: 200, body: { salidas: [] } });
    // gemelo de presencia: el adaptador sí buscó el pipeline y la pasada sí leyó la cola
    expect(hubspot.mock.calls.some(([u]) => String(u) === "https://api.hubapi.com/crm/v3/pipelines/deals")).toBe(true);
    expect(lecturas(f).some((u) => u.includes("destino=eq.crm"))).toBe(true);
    expect(hubspot.mock.calls.filter(([, init]) => init?.method === "POST")).toHaveLength(0);
    expect(parches(f)).toHaveLength(0);
    expect(textoLogs(logger)).toContain('"evento":"crm_sin_pipeline"');
    expect(textoLogs(logger)).not.toContain(EMAIL);
    expect(textoLogs(logger)).not.toContain("pat-123");
  });
});

// ---------------------------------------------------------------------------------------------
// #173 · el movimiento del negocio lleva la cita en su clave y la entrega acepta volver atrás
// ---------------------------------------------------------------------------------------------
describe("#173 · movimiento del negocio por cita", () => {
  it("#173 · C8 · la clave del movimiento lleva la cita y cada ciclo cuenta", async () => {
    const ok = vi.fn<typeof fetch>(async () => new Response(null, { status: 201 }));
    const opciones = { fetchImpl: ok, sleep: sinEspera };
    const lead = "00000000-0000-4000-8000-000000000001";
    const inv1 = "https://api.calendly.com/scheduled_events/EV1/invitees/INV1";
    const inv2 = "https://api.calendly.com/scheduled_events/EV2/invitees/INV2";
    await encolarMoverNegocio({ leadId: lead, etapa: "lead", cita: inv1 }, SB, opciones);
    await encolarMoverNegocio({ leadId: lead, etapa: "lead", cita: inv1 }, SB, opciones);
    await encolarMoverNegocio({ leadId: lead, etapa: "lead", cita: inv2 }, SB, opciones);
    await encolarMoverNegocio({ leadId: lead, etapa: "demo_agendada", cita: inv2 }, SB, opciones);
    await encolarMoverNegocio({ leadId: lead, etapa: "prueba" }, SB, opciones);
    await encolarMoverNegocio({ leadId: lead, etapa: "calificado", cita: inv1 }, SB, opciones);

    expect(ok).toHaveBeenCalledTimes(5);
    const cuerpos = ok.mock.calls.map(([, init]) => JSON.parse(String(init?.body)) as Record<string, unknown>);
    expect(cuerpos.map((c) => c.clave)).toEqual([
      `mover_negocio:${lead}:lead:${inv1}`,
      `mover_negocio:${lead}:lead:${inv1}`,
      `mover_negocio:${lead}:lead:${inv2}`,
      `mover_negocio:${lead}:demo_agendada:${inv2}`,
      `mover_negocio:${lead}:prueba`,
    ]);
    // la cita solo entra en la clave: la fila sigue siendo la de siempre
    expect(cuerpos[0]).toEqual({
      destino: "crm",
      tipo: "mover_negocio",
      clave: `mover_negocio:${lead}:lead:${inv1}`,
      carga: { etapa: "lead" },
      lead_id: lead,
    });
    for (const [url, init] of ok.mock.calls) {
      expect(String(url)).toBe(`${SB.url}/rest/v1/salidas?on_conflict=clave`);
      expect(init?.method).toBe("POST");
      expect((init?.headers as Record<string, string>).Prefer).toBe("resolution=ignore-duplicates,return=minimal");
    }
  });

  it("#173 · C9 · mover_negocio a lead mueve el negocio guardado", async () => {
    const f = supabaseSimulado({ crm: [filaNegocio(6, "mover_negocio", 0, "lead", leadConNegocio)] });
    const crm = crmNegocios();
    await pasada(f, { crm });

    expect(crm.moverNegocio).toHaveBeenCalledTimes(1);
    expect(crm.moverNegocio).toHaveBeenCalledWith("9001", "lead");
    expect(crm.crearNegocio).not.toHaveBeenCalled();
    expect(parches(f)).toHaveLength(1);
    expect(parcheDe(f, 6)[0].body).toEqual({ estado: "hecha", hecha_en: "2026-12-15T13:00:00.000Z", id_externo: "9001" });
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

// ---------------------------------------------------------------------------------------------
// RF-61 · la copia del estado de S1 (una vez), S1 detrás de ella y el estado de correo hacia el CRM
// ---------------------------------------------------------------------------------------------

/** Lo que `estadoCorreoS1()` del adaptador devuelve de Ana (Spec RF-61 · C5). */
const ESTADO_S1 = {
  email: EMAIL,
  paso: 3,
  estado: "activo",
  ultimoEnvio: "2026-12-12T13:00:00.000Z",
  ultimaApertura: "2026-12-13T13:00:00.000Z",
  clics: 1,
  interes: "tibio",
};
const filaImportacion = (intentos: number) => ({
  id: id(8),
  tipo: "importar_estado_s1",
  intentos,
  creado_en: "2026-12-15T12:00:00.000Z",
  lead_id: null,
  carga: {},
  leads: null,
});
const crmConEstado = (leer: () => Promise<never> = async () => [ESTADO_S1] as never) =>
  Object.assign(crmSimulado(), { estadoCorreoS1: vi.fn(leer) });
const crmCaido = () =>
  crmConEstado(async () => {
    throw new Error("HubSpot respondió 503");
  });
const URL_IMPORTAR = `${SB.url}/rest/v1/rpc/importar_estado_s1`;
const esLecturaDeImportacion = (u: string) => decodeURIComponent(u).includes("clave=eq.crm:importar_estado_s1");

/** Como `supabaseSimulado`, más la función de la copia (`rpc`: su estado) y las escrituras POST. */
function conImportacion(o: Simulado & { rpc?: number } = {}) {
  return vi.fn<typeof fetch>(async (url, init) => {
    const u = String(url);
    const metodo = init?.method ?? "GET";
    if (metodo === "PATCH") return new Response(null, { status: 204 });
    if (u === URL_IMPORTAR) {
      return new Response(JSON.stringify({ actualizados: 1, sin_lead: 0 }), { status: o.rpc ?? 200 });
    }
    if (metodo === "POST") return new Response(null, { status: 201 });
    if (u.includes("destino=in.(correo,social)")) return responder(o.correoSocial ?? []);
    if (u.includes("destino=eq.crm")) return responder(o.crm ?? []);
    return responder(o.otros?.(u) ?? []);
  });
}
const llamadasImportar = (f: F) => f.mock.calls.filter(([u]) => String(u) === URL_IMPORTAR);

describe("RF-61 · copia del estado de S1 por la cola", () => {
  it("C6 · la importación copia por email y cierra la salida", async () => {
    const f = conImportacion({ crm: [filaImportacion(0)] });
    const orden: string[] = [];
    const registrado = vi.fn<typeof fetch>(async (url, init) => {
      if (String(url) === URL_IMPORTAR) orden.push("rpc");
      if (init?.method === "PATCH" && String(url).includes(`id=eq.${id(8)}`)) orden.push("patch");
      return f(url, init);
    });
    const crm = crmConEstado(async () => {
      orden.push("estado");
      return [ESTADO_S1] as never;
    });
    const { r, logger } = await pasada(registrado, { crm });

    expect(r.status).toBe(200);
    expect(crm.estadoCorreoS1).toHaveBeenCalledTimes(1);
    expect(orden).toEqual(["estado", "rpc", "patch"]);

    const rpc = llamadasImportar(registrado);
    expect(rpc).toHaveLength(1);
    expect(rpc[0][1]?.method).toBe("POST");
    const cuerpo = JSON.parse(String(rpc[0][1]?.body)) as { p_filas: unknown[] };
    expect(cuerpo.p_filas).toHaveLength(1);
    expect(JSON.stringify(cuerpo.p_filas)).toContain(EMAIL);
    for (const [u] of registrado.mock.calls) {
      expect(String(u)).not.toContain("@");
      expect(String(u)).not.toContain("%40");
    }

    const cierre = parcheDe(registrado, 8);
    expect(cierre).toHaveLength(1);
    expect(cierre[0].url).toContain("/rest/v1/salidas");
    expect(cierre[0].url).toContain("estado=eq.pendiente");
    expect(cierre[0].body).toMatchObject({ estado: "hecha", hecha_en: AHORA.toISOString() });

    const registros = [...logger.log.mock.calls, ...logger.error.mock.calls].map((c) => String(c[0]));
    const importado = registros.find((l) => l.includes("s1_importado"));
    expect(importado).toBeDefined();
    expect(Object.values(JSON.parse(importado!) as Record<string, unknown>).some((v) => typeof v === "number")).toBe(true);
    expect(textoLogs(logger)).not.toContain(EMAIL);
  });

  it("C7 · sin CRM espera y un fallo suma un intento", async () => {
    for (const crm of [null, crmSimulado()]) {
      const f = conImportacion({ crm: [filaImportacion(2)] });
      await pasada(f, { crm });
      expect(lecturas(f).some((u) => u.includes("destino=eq.crm"))).toBe(true);
      expect(parcheDe(f, 8)).toHaveLength(0);
      expect(llamadasImportar(f)).toHaveLength(0);
    }

    const lanza = conImportacion({ crm: [filaImportacion(2)] });
    await pasada(lanza, { crm: crmCaido() });
    const p = parcheDe(lanza, 8);
    expect(p).toHaveLength(1);
    expect(p[0].url).toContain("intentos=eq.2");
    expect(p[0].body).toEqual({ intentos: 3, error: "HubSpot respondió 503" });
    expect(llamadasImportar(lanza)).toHaveLength(0);

    const sinFuncion = conImportacion({ crm: [filaImportacion(2)], rpc: 503 });
    await pasada(sinFuncion, { crm: crmConEstado() });
    expect(llamadasImportar(sinFuncion)).toHaveLength(2);
    const q = parcheDe(sinFuncion, 8);
    expect(q).toHaveLength(1);
    expect(q[0].body.intentos).toBe(3);
    expect(q[0].body).not.toHaveProperty("estado");

    const ultimo = conImportacion({ crm: [filaImportacion(4)] });
    await pasada(ultimo, { crm: crmCaido() });
    expect(parcheDe(ultimo, 8)[0].body).toMatchObject({ intentos: 5, estado: "fallida" });

    // Ya `hecha`: la cola no la vuelve a entregar (solo lee las pendientes).
    const hecha = conImportacion({ otros: (u) => (esLecturaDeImportacion(u) ? [{ estado: "hecha" }] : []) });
    const crm = crmConEstado();
    await pasada(hecha, { crm });
    expect(lecturas(hecha).find((u) => u.includes("destino=eq.crm"))).toContain("estado=eq.pendiente");
    expect(crm.estadoCorreoS1).not.toHaveBeenCalled();
    expect(llamadasImportar(hecha)).toHaveLength(0);
  });

  it("C8 · la cola le pasa a S1 el estado de la importación", async () => {
    const leadS1 = {
      id: id(7),
      email: EMAIL,
      nombre: "Ana Prueba",
      empresa: "Empresa Prueba",
      oferta: "diagnostico",
      calificacion: "califica",
      consentimiento_marketing: true,
      proceso_principal: "ventas",
      tamano_empresa: "11-50",
      citas: [],
      correo_secuencia: null,
      correo_estado: null,
      correo_paso: null,
      correo_ultimo_envio: null,
      correo_ultimo_clic: null,
      interes: null,
      creado_en: "2026-12-15T10:00:00.000Z",
    };
    const clavesS1 = (f: F) =>
      f.mock.calls
        .filter(([u, init]) => init?.method === "POST" && String(u).includes("/rest/v1/salidas"))
        .map(([, init]) => (JSON.parse(String(init?.body)) as { clave: string }).clave)
        .filter((clave) => /^secuencia:.*:s1-e/.test(clave));
    const mundo = (importacion: unknown[] | number) => {
      const interno = conImportacion({
        otros: (u) => (u.includes("/rest/v1/leads?") && !u.includes("oferta=eq.escritura") ? [leadS1] : []),
      });
      return vi.fn<typeof fetch>(async (url, init) =>
        esLecturaDeImportacion(String(url)) ? responder(importacion) : interno(url, init),
      );
    };

    for (const importacion of [[{ estado: "pendiente" }], [{ estado: "fallida" }], [], 500]) {
      const f = mundo(importacion);
      const { r } = await pasada(f);
      expect(r.status).toBe(200);
      const urls = lecturas(f);
      const lectura = urls.findIndex(esLecturaDeImportacion);
      const cola = urls.findIndex((u) => u.includes("destino=eq.crm") && !esLecturaDeImportacion(u));
      expect(cola).toBeGreaterThanOrEqual(0);
      expect(lectura, JSON.stringify(importacion)).toBeGreaterThan(cola);
      expect(urls[lectura]).toContain("/rest/v1/salidas?");
      expect(clavesS1(f), JSON.stringify(importacion)).toEqual([]);
    }

    const hecha = mundo([{ estado: "hecha" }]);
    await pasada(hecha);
    expect(clavesS1(hecha)).toEqual([`secuencia:${id(7)}:s1-e1`]);
  });

  it("C19 · la pasada crm lleva el estado de correo al adaptador", async () => {
    const correo = {
      correo_secuencia: "s1",
      correo_paso: 3,
      correo_estado: "activo",
      correo_ultimo_envio: "2026-12-12T13:00:00.000Z",
      correo_ultima_apertura: "2026-12-13T13:00:00.000Z",
      correo_ultimo_clic: "2026-12-13T13:05:00.000Z",
      correo_clics: 2,
      correo_agendo_desde: null,
      interes: "tibio",
    };
    const f = supabaseSimulado({ crm: [filaCrm(4, 0, { ...leadPendiente, ...correo })] });
    const crm = crmSimulado();
    await pasada(f, { crm });

    const lecturaCrm = lecturas(f).find((u) => u.includes("destino=eq.crm"));
    const columnas = /leads\(([^)]*)\)/.exec(lecturaCrm ?? "")?.[1].split(",");
    expect(columnas).toEqual(expect.arrayContaining(Object.keys(correo)));
    expect(crm.upsertContacto).toHaveBeenCalledTimes(1);
    expect(crm.upsertContacto).toHaveBeenCalledWith(expect.objectContaining(correo));
  });
});

// RF-96 · la misma pasada que deja la importación de S1 en `fallida` encola el aviso al dueño.
describe("RF-96 · aviso de la importación desde la pasada de la cola", () => {
  const SB_96 = { url: "https://proyecto-prueba.supabase.co", key: "sb_secret_prueba181" };
  const URL_ALTA = `${SB_96.url}/rest/v1/salidas?on_conflict=clave`;
  const DUENO = "dueno@ejemplo.cl";
  const esLecturaDeFallidas = (u: string) => u.includes("estado=eq.fallida");

  it("RF-96 · C9 · la pasada que deja la importación fallida encola el aviso", async () => {
    const orden: string[] = [];
    let fallida = false;
    const interno = conImportacion({ crm: [filaImportacion(4)] });
    const f = vi.fn<typeof fetch>(async (url, init) => {
      const u = String(url);
      const metodo = init?.method ?? "GET";
      if (metodo === "PATCH" && u.includes(`id=eq.${id(8)}`) && String(init?.body).includes('"fallida"')) {
        fallida = true;
        orden.push("patch");
      }
      if (metodo === "POST" && u === URL_ALTA) orden.push("aviso");
      if (metodo === "GET" && esLecturaDeFallidas(u)) {
        return responder(fallida ? [{ id: id(8), error: "HubSpot respondió 503" }] : []);
      }
      return interno(url, init);
    });

    const { r } = await pasada(f, { crm: crmCaido(), supabase: SB_96, emailDueno: DUENO, sitio: undefined });

    const cierre = parcheDe(f, 8);
    expect(cierre).toHaveLength(1);
    expect(cierre[0].body).toEqual({ intentos: 5, error: "HubSpot respondió 503", estado: "fallida" });

    const altas = f.mock.calls.filter(([u, init]) => init?.method === "POST" && String(u) === URL_ALTA);
    expect(altas).toHaveLength(1);
    const alta = JSON.parse(String(altas[0][1]?.body)) as { clave: string; carga: { texto: string } };
    expect(alta.clave).toBe(`aviso_importacion_s1:${id(8)}`);
    expect(alta.carga.texto).toContain("HubSpot respondió 503");
    expect(orden).toEqual(["patch", "aviso"]);
    expect(r).toEqual({ status: 200, body: { salidas: [] } });
  });

  it("RF-96 · C10 · si el aviso falla la cola responde igual", async () => {
    const mundo = (fallidas: Lectura) => {
      const interno = conImportacion({ correoSocial: [filaCorreo(1, cargaCorreo)] });
      return vi.fn<typeof fetch>(async (url, init) =>
        (init?.method ?? "GET") === "GET" && esLecturaDeFallidas(String(url)) ? responder(fallidas) : interno(url, init),
      );
    };
    const extra = { supabase: SB_96, emailDueno: DUENO };

    const sinAviso = await pasada(mundo([]), extra);
    const conFallo = await pasada(mundo(503), extra);

    expect(conFallo.r.status).toBe(200);
    expect((conFallo.r.body.salidas as Array<{ id: string }>).map((s) => s.id)).toEqual([id(1)]);
    expect(conFallo.r).toEqual(sinAviso.r);
    expect(eventos(conFallo.logger)).toContainEqual(
      expect.objectContaining({ evento: "aviso_importacion_s1_supabase_fallido", status: 503 }),
    );
  });
});

// RF-53 · la secuencia SE corre dentro de la pasada de n8n (cada 10 minutos), igual que la pasada `crm`.
describe("RF-53 · la pasada de la cola corre la secuencia SE", () => {
  const leadSe = {
    id: id(7),
    email: EMAIL,
    nombre: "Cliente Prueba",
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
    creado_en: "2026-12-15T10:00:00.000Z",
    citas: [],
    lead_eventos: [],
  };
  const claveE1 = `secuencia:${id(7)}:se-e1`;

  /** Supabase simulado con la lectura de `leads`; `salidasPost` fija el estado de toda escritura en `salidas`. */
  function conSecuencia(o: { correoSocial?: unknown[]; salidasPost?: number } = {}) {
    return vi.fn<typeof fetch>(async (url, init) => {
      const u = String(url);
      const metodo = init?.method ?? "GET";
      if (metodo === "PATCH") return new Response(null, { status: 204 });
      if (metodo === "POST") {
        return new Response(o.salidasPost && u.includes("/rest/v1/salidas") ? "{}" : null, { status: o.salidasPost ?? 201 });
      }
      if (u.includes("destino=in.(correo,social)")) return responder(o.correoSocial ?? []);
      if (u.includes("/rest/v1/leads?")) return responder([leadSe]);
      return responder([]);
    });
  }
  const escrituras = (f: ReturnType<typeof conSecuencia>, metodo: string, ruta: string) =>
    f.mock.calls
      .filter(([url, init]) => init?.method === metodo && String(url).includes(ruta))
      .map(([url, init]) => ({ url: String(url), body: JSON.parse(String(init?.body)) as Record<string, unknown> }));

  it("C1 · la pasada de n8n encola se-e1 y marca el lead", async () => {
    const f = conSecuencia();
    const { r } = await pasada(f);

    expect(r.status).toBe(200);
    const encoladas = escrituras(f, "POST", "/rest/v1/salidas");
    expect(encoladas).toHaveLength(1);
    expect(encoladas[0].body).toMatchObject({ destino: "correo", tipo: "secuencia", clave: claveE1, lead_id: id(7) });
    const marcas = escrituras(f, "PATCH", "/rest/v1/leads?");
    expect(marcas).toHaveLength(1);
    expect(marcas[0].url).toContain(`id=eq.${id(7)}`);
    expect(marcas[0].body).toMatchObject({ correo_secuencia: "se", correo_paso: 1 });
  });

  it("C14 · si Supabase falla la pasada sigue y el lead no avanza", async () => {
    const f = conSecuencia({ correoSocial: [filaCorreo(1, cargaCorreo)], salidasPost: 500 });
    const { r, logger } = await pasada(f);

    expect(r.status).toBe(200);
    expect((r.body.salidas as unknown[]).length).toBe(1);
    expect((r.body.salidas as Array<{ id: string }>)[0].id).toBe(id(1));
    expect(escrituras(f, "PATCH", "/rest/v1/leads?")).toHaveLength(0);
    expect(escrituras(f, "POST", "/rest/v1/correo_eventos")).toHaveLength(0);
    const logs = textoLogs(logger);
    expect(logs).toContain(
      `{"evento":"secuencia_no_encolada","clave":"${claveE1}","lead_id":"${id(7)}","codigo":"se-e1","status":500}`,
    );
    expect(logs).not.toContain(EMAIL);
    expect(logs).not.toContain("Cliente Prueba");
  });

  it("C15 · sin sitio la cola sigue funcionando", async () => {
    const f = conSecuencia({ correoSocial: [filaCorreo(1, cargaCorreo)] });
    const { r, logger } = await pasada(f, { sitio: undefined });

    expect(r.status).toBe(200);
    expect((r.body.salidas as unknown[]).length).toBe(1);
    expect(escrituras(f, "POST", "/rest/v1/salidas")).toHaveLength(0);
    expect(escrituras(f, "PATCH", "/rest/v1/leads?")).toHaveLength(0);
    expect(textoLogs(logger)).toContain('{"evento":"secuencia_sin_config","falta":"sitio"}');
  });
});

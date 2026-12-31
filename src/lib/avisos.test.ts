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

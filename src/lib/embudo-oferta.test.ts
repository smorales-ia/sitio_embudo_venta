import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { pasoAgenda, preguntas, descarte } from "@/content/landing";
import { calificar } from "@/lib/calificacion";
import { SECUENCIA, flujoDe, flujoDiagnostico, pasoTrasPlazo, secuenciaDe } from "@/lib/embudo";
import { enviarLead } from "@/lib/enviarLead";
import { leadDelContacto } from "@/lib/embudo";
import { flujoEscritura } from "@/lib/ofertas/escritura";
import { agendaDeOferta, rutaGracias } from "@/lib/calendly";

const contacto = {
  nombre: "Cliente Prueba",
  email: "cliente.prueba@estudio-prueba.cl",
  empresa: "Estudio Prueba",
  aceptaPrivacidad: true,
  consentimientoMarketing: false,
};
const fecha = "2026-12-16T12:00:00.000Z";
const utm = { source: "instagram", content: "video-01" };

describe("RF-46 · flujo por oferta", () => {
  it("RF-46 · C5 · sin oferta el flujo es el del Diagnóstico de hoy", () => {
    expect(flujoDe(undefined)).toBe(flujoDiagnostico);
    expect(flujoDe("diagnostico")).toBe(flujoDiagnostico);
    expect(flujoDe("escritura")).toBe(flujoEscritura);
    expect(flujoDiagnostico.oferta).toBe("diagnostico");
    expect(flujoDiagnostico.preguntas[0]).toBe(preguntas.rol);
    expect(flujoDiagnostico.preguntas[1]).toBe(preguntas.tamano);
    expect(flujoDiagnostico.preguntas[2]).toBe(preguntas.proceso);
    expect(flujoDiagnostico.preguntas[3]).toBe(preguntas.plazo);
    expect(flujoDiagnostico.preguntas).toHaveLength(4);
    expect(flujoDiagnostico.calificar).toBe(calificar);
    expect(flujoDiagnostico.descarte).toBe(descarte);
    expect(flujoDiagnostico.etiquetaEmpresa).toBe("Empresa");
    expect(flujoDiagnostico.agenda).toEqual({ titulo: pasoAgenda.titulo, texto: pasoAgenda.texto });
  });

  it("RF-46 · P1 · C1 · el flujo del Diagnóstico declara oferta diagnostico", () => {
    expect(flujoDe(undefined)).toBe(flujoDiagnostico);
    expect(flujoDe("diagnostico")).toBe(flujoDiagnostico);
    expect(flujoDe(undefined).oferta).toBe("diagnostico");
    expect(flujoDe("diagnostico").oferta).toBe("diagnostico");
    expect(flujoDe("escritura").oferta).toBe("escritura");
    expect([...flujoDiagnostico.preguntas]).toEqual([
      preguntas.rol,
      preguntas.tamano,
      preguntas.proceso,
      preguntas.plazo,
    ]);
    expect(flujoDiagnostico.calificar).toBe(calificar);
    expect(flujoDiagnostico.descarte).toBe(descarte);
    expect(flujoDiagnostico.etiquetaEmpresa).toBe("Empresa");
    expect(flujoDiagnostico.agenda).toEqual({ titulo: pasoAgenda.titulo, texto: pasoAgenda.texto });
    expect(flujoDiagnostico.encabezado).toBeUndefined();
  });

  it("RF-46 · P1 · C5 · /empezar ve la misma agenda y la misma página de gracias", () => {
    const urls = {
      diagnostico: "https://calendly.com/iapro-prueba/diagnostico",
      escritura: "https://calendly.com/iapro-prueba/demo-escritura",
    };
    const oferta = flujoDe(undefined).oferta;
    expect(rutaGracias(oferta)).toBe("/gracias");
    const agenda = agendaDeOferta(oferta, urls);
    expect(agenda).toEqual(agendaDeOferta(undefined, urls));
    expect(agenda.titulo).toBe(pasoAgenda.titulo);
    expect(agenda.texto).toBe(pasoAgenda.texto);
  });

  it("RF-46 · P1 · C6 · las 4 llamadas de Funnel llevan la oferta del flujo", () => {
    const funnel = readFileSync("src/components/funnel/Funnel.tsx", "utf8").replace(/\r\n/g, "\n");
    expect(funnel.split("enviarLead(").length - 1).toBe(4);
    const lineas = funnel.split("\n");
    for (const nombre of ["leadDelContacto", "leadDeLasPreguntas", "leadDelCelular", "leadDelAgendado"]) {
      const re = new RegExp(`${nombre}\\([^;]*(flujo|flujoDe\\(oferta\\))\\.oferta\\)`);
      expect(
        lineas.some((l) => re.test(l)),
        nombre,
      ).toBe(true);
    }
    expect(readFileSync("src/app/empezar/page.tsx", "utf8").replace(/\r\n/g, "\n")).toContain("<Funnel />");
  });

  it("RF-46 · C6 · 7 pantallas y solo quien califica ve el celular", () => {
    const sec = secuenciaDe(flujoEscritura);
    expect([...sec]).toEqual(["contacto", "rol", "operaciones", "mutuarias", "plazo", "celular", "agenda"]);
    expect(sec).toHaveLength(7);
    expect([...secuenciaDe(flujoDiagnostico)]).toEqual([...SECUENCIA]);

    const base = { rol: "titular", operaciones: "6-15", mutuarias: "si", plazo: "este_mes" } as const;
    expect(pasoTrasPlazo(flujoEscritura.calificar(base))).toBe("celular");
    expect(pasoTrasPlazo(flujoEscritura.calificar({ ...base, rol: "otro" }))).toBe("no_es_para_ti");
    expect(pasoTrasPlazo(flujoEscritura.calificar({ ...base, plazo: "explorando" }))).toBe("no_es_momento");
  });
});

describe("RF-46 · envío del lead", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("RF-46 · C10 · el lead de la oferta sale con oferta y nunca bloquea", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 202 }));
    vi.stubGlobal("fetch", fetchMock);
    await enviarLead(leadDelContacto(contacto, fecha, utm, "escritura"), "");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/lead");
    expect(init.method).toBe("POST");
    const cuerpo = JSON.parse(init.body);
    expect(cuerpo.oferta).toBe("escritura");
    expect("website" in cuerpo).toBe(false);

    await enviarLead(leadDelContacto(contacto, fecha, utm, "escritura"), "bot");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).website).toBe("bot");

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("red caída")));
    await expect(enviarLead(leadDelContacto(contacto, fecha, utm, "escritura"), "")).resolves.toBeUndefined();
  });
});

describe("RF-46 · estructura", () => {
  const leer = (ruta: string) => readFileSync(ruta, "utf8").replace(/\r\n/g, "\n");

  it("RF-46 · C11 · Funnel toma todo del flujo y /empezar sigue igual", () => {
    expect(leer("src/app/escritura/empezar/page.tsx")).toContain('<Funnel oferta="escritura" />');
    expect(leer("src/app/escritura/empezar/page.tsx")).toContain("export const metadata");
    expect(leer("src/app/empezar/page.tsx")).toContain("<Funnel />");

    const funnel = leer("src/components/funnel/Funnel.tsx");
    for (const linea of funnel.split("\n").filter((l) => l.includes('from "@/content/landing"'))) {
      for (const nombre of ["preguntas", "descarte", "encabezado", "pasoAgenda"]) {
        expect(linea, nombre).not.toMatch(new RegExp(`\\b${nombre}\\b`));
      }
    }
    expect(funnel).not.toContain('from "@/lib/calificacion"');
    expect(funnel).not.toContain('paso: "');
    for (const llamada of [
      "leadDelContacto(",
      "leadDeLasPreguntas(",
      "leadDelCelular(",
      "leadDelAgendado(",
      'trackPixel("Lead")',
      'trackPixel("Schedule")',
    ]) {
      expect(funnel).toContain(llamada);
    }

    const agenda = leer("src/components/funnel/ScheduleStep.tsx");
    expect(agenda).not.toContain("{pasoAgenda.titulo}");
    expect(agenda).not.toContain("{pasoAgenda.texto}");

    for (const ruta of [
      "src/app/escritura/empezar/page.tsx",
      "src/components/funnel/Funnel.tsx",
      "src/components/funnel/Encabezado.tsx",
      "src/components/funnel/ContactStep.tsx",
      "src/components/funnel/ScheduleStep.tsx",
    ]) {
      const t = leer(ruta);
      for (const prohibido of ["@/lib/supabase", "@/lib/hubspot", "@/lib/registroLead"]) {
        expect(t, `${ruta} ${prohibido}`).not.toContain(prohibido);
      }
    }
  });
});

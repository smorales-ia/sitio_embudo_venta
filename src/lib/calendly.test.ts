import { describe, expect, it } from "vitest";
import {
  agendaDeOferta,
  buildCalendlyUrl,
  esOrigenCalendly,
  esReservaCalendly,
  esUrlCalendlyValida,
  rutaGracias,
} from "@/lib/calendly";
import { publico } from "@/config/publico";
import { pasoAgenda } from "@/content/landing";

describe("Calendly", () => {
  it("arma la URL de Calendly con nombre, email y UTM", () => {
    const url = new URL(
      buildCalendlyUrl("https://calendly.com/iapro/diagnostico?hide_event_type_details=1", {
        nombre: "Ana Pérez",
        email: "ana@empresa.cl",
        utm: { source: "instagram", campaign: "dic" },
      }),
    );
    expect(url.origin + url.pathname).toBe("https://calendly.com/iapro/diagnostico");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      hide_event_type_details: "1",
      name: "Ana Pérez",
      email: "ana@empresa.cl",
      utm_source: "instagram",
      utm_campaign: "dic",
    });
  });

  it("solo acepta mensajes de calendly.com", () => {
    expect(esOrigenCalendly("https://calendly.com")).toBe(true);
    expect(esOrigenCalendly("https://assets.calendly.com")).toBe(true);
    expect(esOrigenCalendly("https://calendly.com.evil.example")).toBe(false);
    expect(esOrigenCalendly("http://calendly.com")).toBe(false);
    expect(esReservaCalendly({ origin: "https://calendly.com", data: { event: "calendly.event_scheduled" } })).toBe(
      true,
    );
    expect(esReservaCalendly({ origin: "https://evil.example", data: { event: "calendly.event_scheduled" } })).toBe(
      false,
    );
    expect(esReservaCalendly({ origin: "https://calendly.com", data: { event: "calendly.page_height" } })).toBe(false);
  });

  it("RF-47 · C1 · calendlyUrlEscritura es un enlace válido y el del Diagnóstico no cambia", () => {
    expect(esUrlCalendlyValida(publico.calendlyUrlEscritura)).toBe(true);
    expect(publico.calendlyUrl).toBe("https://calendly.com/sergio-morales-iapro/30min");
  });

  it("RF-47 · C2 · escritura sin enlace válido no tiene agenda", () => {
    const diagnostico = "https://calendly.com/ejemplo/30min";
    for (const escritura of [undefined, "", "https://ejemplo.cl/agenda"]) {
      const agenda = agendaDeOferta("escritura", { diagnostico, escritura });
      expect(agenda.url).toBeNull();
      expect(agenda.titulo).toBe("Elige la hora de tu demo");
      expect(agenda.texto).toBe("Son 30 minutos por videollamada. Te llega la invitación a tu correo apenas reserves.");
    }
  });

  it("RF-47 · C3 · cada oferta usa su enlace y el Diagnóstico no cambia", () => {
    const urls = {
      diagnostico: "https://calendly.com/ejemplo/30min",
      escritura: "https://calendly.com/ejemplo/demo-escritura",
    };
    expect(agendaDeOferta("escritura", urls).url).toBe("https://calendly.com/ejemplo/demo-escritura");
    for (const oferta of ["diagnostico", undefined] as const) {
      const agenda = agendaDeOferta(oferta, urls);
      expect(agenda.url).toBe("https://calendly.com/ejemplo/30min");
      expect(agenda.titulo).toBe(pasoAgenda.titulo);
      expect(agenda.texto).toBe(pasoAgenda.texto);
    }
    expect(pasoAgenda.titulo).toBe("Elige la hora de tu diagnóstico");
  });

  it("C1 · con oferta escritura la ruta de gracias es /escritura/gracias", () => {
    expect(rutaGracias("escritura")).toBe("/escritura/gracias");
    expect(rutaGracias("diagnostico")).toBe("/gracias");
    expect(rutaGracias()).toBe("/gracias");
  });
});

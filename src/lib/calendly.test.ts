import { describe, expect, it } from "vitest";
import { buildCalendlyUrl, esOrigenCalendly, esReservaCalendly } from "@/lib/calendly";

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
});


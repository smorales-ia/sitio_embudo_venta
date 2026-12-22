import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ORDEN_ETAPAS,
  esAvance,
  etapaAAplicar,
  etapaTrasCancelarDemo,
  filtroEtapaExacta,
  filtroEtapasAnteriores,
} from "@/lib/etapas";
import { ETAPAS_VENTA, type EtapaVenta } from "@/lib/proveedores/crm";

// RN-18 · orden de las etapas de venta: la app nunca retrocede. Lógica pura: sin red ni datos personales.
const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => {
  try {
    return readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");
  } catch {
    return ""; // aún no existe: cada criterio falla por su aserción
  }
};

const ORDEN: EtapaVenta[] = ["lead", "calificado", "demo_agendada", "demo_hecha", "prueba", "cliente"];
const ORIGENES = ["app", "crm", "conversion"] as const;

describe("RN-18 · etapas de venta", () => {
  it("C1 · el orden del embudo son las seis etapas y perdido queda fuera", () => {
    expect([...ORDEN_ETAPAS]).toEqual(ORDEN);
    expect([...ORDEN_ETAPAS]).not.toContain("perdido");
    for (const e of ETAPAS_VENTA) {
      expect(e === "perdido" || (ORDEN_ETAPAS as readonly string[]).includes(e)).toBe(true);
    }
  });

  it("C2 · esAvance solo mira hacia adelante", () => {
    for (let i = 0; i < ORDEN.length - 1; i++) expect(esAvance(ORDEN[i], ORDEN[i + 1])).toBe(true);
    for (const e of ORDEN) expect(esAvance(null, e)).toBe(true);
    expect(esAvance("lead", "cliente")).toBe(true);
    for (let i = 0; i < ORDEN.length; i++) {
      for (let j = 0; j < i; j++) expect(esAvance(ORDEN[i], ORDEN[j])).toBe(false);
      expect(esAvance(ORDEN[i], ORDEN[i])).toBe(false);
    }
    expect(esAvance("cliente", "prueba")).toBe(false);
    expect(esAvance("demo_hecha", "calificado")).toBe(false);
    expect(esAvance("calificado", "lead")).toBe(false);
    expect(esAvance("prueba", "prueba")).toBe(false);
    expect(esAvance("prueba", "perdido")).toBe(false);
    expect(esAvance("perdido", "cliente")).toBe(false);
    expect(esAvance(null, "perdido")).toBe(false);
  });

  it("C3 · no retrocede", () => {
    expect(etapaAAplicar("demo_hecha", "calificado", "crm")).toBeNull();
    expect(etapaAAplicar("demo_hecha", "lead", "crm")).toBeNull();
    expect(etapaAAplicar("demo_hecha", "prueba", "crm")).toBe("prueba");
  });

  it("C4 · perdido solo desde el CRM o la conversión", () => {
    for (const actual of [null, "lead", "calificado", "demo_agendada", "demo_hecha", "prueba", "cliente"] as const) {
      expect(etapaAAplicar(actual, "perdido", "app")).toBeNull();
      expect(etapaAAplicar(actual, "perdido", "crm")).toBe("perdido");
      expect(etapaAAplicar(actual, "perdido", "conversion")).toBe("perdido");
    }
  });

  it("C5 · de perdido solo se sale desde el CRM o la conversión", () => {
    expect(etapaAAplicar("perdido", "prueba", "app")).toBeNull();
    expect(etapaAAplicar("perdido", "prueba", "crm")).toBe("prueba");
    expect(etapaAAplicar("perdido", "prueba", "conversion")).toBe("prueba");
  });

  it("C6 · la misma etapa no se vuelve a escribir", () => {
    for (const origen of ORIGENES) expect(etapaAAplicar("prueba", "prueba", origen)).toBeNull();
  });

  it("C7 · cancelación vuelve a calificado", () => {
    expect(etapaTrasCancelarDemo("demo_agendada")).toBe("calificado");
    for (const e of [null, "lead", "calificado", "demo_hecha", "prueba", "cliente", "perdido"] as const) {
      expect(etapaTrasCancelarDemo(e)).toBeNull();
    }
  });

  it("C8 · el filtro repite la condición en la base", () => {
    expect(filtroEtapasAnteriores("demo_agendada")).toBe("or=(etapa_venta.is.null,etapa_venta.in.(lead,calificado))");
    expect(filtroEtapasAnteriores("lead")).toBe("etapa_venta=is.null");
    expect(filtroEtapasAnteriores("cliente")).toBe(
      "or=(etapa_venta.is.null,etapa_venta.in.(lead,calificado,demo_agendada,demo_hecha,prueba))",
    );
    expect(filtroEtapasAnteriores("perdido")).toBe("etapa_venta=not.eq.perdido");
    for (let i = 1; i < ORDEN.length; i++) {
      const lista = filtroEtapasAnteriores(ORDEN[i]).match(/in\.\(([^)]*)\)/)?.[1]?.split(",") ?? null;
      expect(lista).toEqual(ORDEN.slice(0, i));
    }
    expect(filtroEtapaExacta("demo_agendada")).toBe("etapa_venta=eq.demo_agendada");
  });

  it("C9 · un valor que no es una etapa no se aplica y no lanza", () => {
    const rara = "Negociación" as EtapaVenta;
    expect(() => etapaAAplicar("calificado", rara, "crm")).not.toThrow();
    expect(etapaAAplicar("calificado", rara, "crm")).toBeNull();
    expect(etapaAAplicar("calificado", "" as EtapaVenta, "crm")).toBeNull();
    expect(etapaAAplicar(rara, "prueba", "crm")).toBeNull();
  });

  it("C10 · etapas.ts es lógica pura y el webhook usa sus reglas", () => {
    const etapas = leer("src/lib/etapas.ts");
    expect(etapas.length).toBeGreaterThan(0);
    for (const prohibido of [
      "fetch(",
      "process.env",
      '"use client"',
      "lib/supabase",
      "lib/hubspot",
      "lib/salidas",
      "lib/registroLead",
    ]) {
      expect(etapas).not.toContain(prohibido);
    }
    expect(etapas).toMatch(/import[^;]*\bETAPAS_VENTA\b[^;]*from\s+["']@\/lib\/proveedores\/crm["']/);

    const webhook = leer("src/lib/calendly-webhook.ts");
    expect(webhook.length).toBeGreaterThan(0);
    expect(webhook).toMatch(/from\s+["']@\/lib\/etapas["']/);
    expect(webhook).not.toContain("ETAPAS_ANTES_DE_LA_DEMO");
    expect(webhook).not.toContain("or=(etapa_venta.is.null,etapa_venta.in.(lead,calificado))");
    expect(webhook).not.toContain("etapa_venta=eq.demo_agendada");
  });
});

import { describe, expect, it } from "vitest";
import * as frecuencia from "@/lib/correos/frecuencia";

// RN-25 · frecuencia máxima de un correo de marketing cada 2 días por persona. Función pura, reloj inyectado.
const AHORA = new Date("2026-12-29T13:00:00.000Z");
const MINUTO = 60_000;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;
const hace = (ms: number) => new Date(AHORA.getTime() - ms).toISOString();

describe("RN-25 · regla de frecuencia", () => {
  it("RN-25 · C1 · 2 días corridos desde el último correo de marketing", () => {
    const casos: Array<[string, Array<string | null>, boolean]> = [
      ["sin envíos", [], true],
      ["un nulo", [null], true],
      ["fecha ilegible", ["no-es-fecha"], true],
      ["hace 1 día 23 h 59 min", [hace(DIA + 23 * HORA + 59 * MINUTO)], false],
      ["hace 2 días justos", [hace(2 * DIA)], true],
      ["5 días y 1 día", [hace(5 * DIA), hace(DIA)], false],
      ["1 día y 5 días", [hace(DIA), hace(5 * DIA)], false],
      ["3 días y un nulo", [hace(3 * DIA), null], true],
    ];
    for (const [nombre, envios, esperado] of casos) {
      expect(frecuencia.puedeRecibirMarketing(envios, AHORA), nombre).toBe(esperado);
    }
    // La constante de la regla (48 horas corridas) se exporta desde el mismo módulo; el nombre lo elige quien construye.
    expect(Object.values(frecuencia)).toContain(172_800_000);
  });
});

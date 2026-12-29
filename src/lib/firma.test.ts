import { createHmac, randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { TOLERANCIA_FIRMA_S, verificarFirma } from "@/lib/firma";

// Firma HMAC compartida (`t=<unix>,v1=<hex>`). Secreto generado en la prueba: nunca uno real.
const SECRETO = randomBytes(24).toString("hex");
const AHORA = new Date("2026-12-22T15:00:00.000Z");
const CUERPO = "{}";

const firmarHace = (segundos: number) => {
  const t = Math.floor(AHORA.getTime() / 1000) - segundos;
  return `t=${t},v1=${createHmac("sha256", SECRETO).update(`${t}.${CUERPO}`).digest("hex")}`;
};

describe("RF-55 · tolerancia de la firma", () => {
  it("RF-55 · C4 · la tolerancia compartida no cambia", () => {
    const base = { cuerpo: CUERPO, secreto: SECRETO, ahora: AHORA };

    expect(verificarFirma({ ...base, firma: firmarHace(179) })).toBe(true);
    expect(verificarFirma({ ...base, firma: firmarHace(181) })).toBe(false);
    expect(verificarFirma({ ...base, firma: firmarHace(299), toleranciaS: 300 })).toBe(true);
    expect(TOLERANCIA_FIRMA_S).toBe(180);
  });
});

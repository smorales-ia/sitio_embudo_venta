import { describe, expect, it } from "vitest";
import {
  clicNoCuenta,
  enHorarioHabil,
  interesDecaido,
  interesTrasClic,
  tipoEventoBrevo,
} from "@/lib/correos/motor";

// RF-61 · las reglas comunes de S1 y SE (RN-11 y RN-12), con los nombres de las columnas de Supabase.
// Martes 1 de diciembre de 2026, 11:00 en Chile (UTC-3).
const AHORA = new Date("2026-12-01T14:00:00Z");
const DIA = 86_400_000;
const hace = (ms: number) => new Date(AHORA.getTime() - ms).toISOString();
const SITIO = "https://sitio-prueba.cl";

describe("RN-11 · horario hábil", () => {
  it("de lunes a viernes, de 9:00 a 18:00 en Chile", () => {
    expect(enHorarioHabil(AHORA)).toBe(true);
    expect(enHorarioHabil(new Date("2026-12-01T11:59:00Z"))).toBe(false); // 8:59
    expect(enHorarioHabil(new Date("2026-12-01T12:00:00Z"))).toBe(true); // 9:00
    expect(enHorarioHabil(new Date("2026-12-01T21:00:00Z"))).toBe(false); // 18:00
    expect(enHorarioHabil(new Date("2026-11-28T14:00:00Z"))).toBe(false); // sábado
    expect(enHorarioHabil(new Date("2026-11-29T14:00:00Z"))).toBe(false); // domingo
  });
});

describe("RN-12 · interés y clics", () => {
  it("el interés baja con el tiempo sin clics", () => {
    const caliente = (dias: number) => ({ interes: "caliente", correo_ultimo_clic: hace(dias * DIA) });
    expect(interesDecaido(caliente(6), AHORA)).toBeUndefined();
    expect(interesDecaido(caliente(8), AHORA)).toBe("tibio");
    expect(interesDecaido(caliente(31), AHORA)).toBe("frio");
    expect(interesDecaido({ interes: "tibio", correo_ultimo_clic: hace(20 * DIA) }, AHORA)).toBeUndefined();
    expect(interesDecaido({ interes: "tibio", correo_ultimo_clic: hace(31 * DIA) }, AHORA)).toBe("frio");
    expect(interesDecaido({ interes: "frio", correo_ultimo_clic: null }, AHORA)).toBeUndefined();
  });

  it("un clic en la agenda o el segundo clic calientan", () => {
    expect(interesTrasClic(1, true)).toBe("caliente");
    expect(interesTrasClic(1, false)).toBe("tibio");
    expect(interesTrasClic(2, false)).toBe("caliente");
  });

  it("no cuentan los clics de los filtros de seguridad ni los del pie", () => {
    const enviado = { correo_ultimo_envio: hace(10 * 60_000) };
    expect(clicNoCuenta(enviado, AHORA, `${SITIO}/agendar?t=1.x`)).toBe(false);
    expect(clicNoCuenta({ correo_ultimo_envio: hace(60_000) }, AHORA, `${SITIO}/agendar?t=1.x`)).toBe(true);
    expect(clicNoCuenta(enviado, AHORA, `${SITIO}/email/baja?t=1.x`)).toBe(true);
    expect(clicNoCuenta(enviado, AHORA, `${SITIO}/legal/privacidad`)).toBe(true);
  });

  it("solo usa los eventos que sirven: las aperturas por proxy no cuentan", () => {
    expect(tipoEventoBrevo("click")).toBe("clic");
    expect(tipoEventoBrevo("unique_opened")).toBe("apertura");
    expect(tipoEventoBrevo("hard_bounce")).toBe("rebote");
    expect(tipoEventoBrevo("unsubscribed")).toBe("baja");
    expect(tipoEventoBrevo("proxy_open")).toBeNull();
    expect(tipoEventoBrevo("soft_bounce")).toBeNull();
    expect(tipoEventoBrevo("delivered")).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { firmarToken, leerToken } from "@/lib/email/token";

const SECRETO = "prueba-prueba-prueba";

describe("RN-13 · token de los enlaces", () => {
  it("devuelve el ID del contacto para el mismo uso", () => {
    const t = firmarToken("12345", "agendar", SECRETO);
    expect(t).toMatch(/^12345\.[A-Za-z0-9_-]+$/);
    expect(leerToken(t, "agendar", SECRETO)).toBe("12345");
  });

  it("un token de agenda no sirve para dar de baja, ni al revés", () => {
    expect(leerToken(firmarToken("12345", "agendar", SECRETO), "baja", SECRETO)).toBeNull();
    expect(leerToken(firmarToken("12345", "baja", SECRETO), "agendar", SECRETO)).toBeNull();
  });

  it("rechaza tokens alterados, de otro secreto o mal formados", () => {
    const t = firmarToken("12345", "baja", SECRETO);
    expect(leerToken(t.replace("12345", "12346"), "baja", SECRETO)).toBeNull();
    expect(leerToken(t, "baja", "otro-secreto-de-prueba")).toBeNull();
    expect(leerToken(`${t}x`, "baja", SECRETO)).toBeNull();
    expect(leerToken("ana@empresa.cl.abc", "baja", SECRETO)).toBeNull();
    expect(leerToken("", "baja", SECRETO)).toBeNull();
    expect(leerToken(undefined, "baja", SECRETO)).toBeNull();
  });

  it("no lleva datos personales: solo acepta un ID numérico", () => {
    expect(() => firmarToken("ana@empresa.cl", "baja", SECRETO)).toThrow();
  });
});

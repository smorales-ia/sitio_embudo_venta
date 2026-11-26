import { describe, expect, it } from "vitest";
import { calificar, pasoTrasPreguntas } from "@/lib/calificacion";
import type { Respuestas } from "@/lib/lead";

const base: Respuestas = { rol: "dueno", tamano: "2-10", proceso: "atencion", plazo: "este_mes" };

describe("calificar", () => {
  it("califica a un dueño de pyme con plazo", () => {
    expect(calificar(base)).toBe("califica");
  });

  it.each(["dueno", "gerente", "empleado"] as const)("rol %s no descarta por sí solo", (rol) => {
    expect(calificar({ ...base, rol })).toBe("califica");
  });

  it("estudiante → no es para ti", () => {
    expect(calificar({ ...base, rol: "estudiante" })).toBe("no_es_para_ti");
  });

  it("'no es para ti' tiene prioridad sobre 'todavía no'", () => {
    expect(calificar({ rol: "estudiante", tamano: "1", plazo: "explorando" })).toBe("no_es_para_ti");
  });

  it("'Solo yo' → todavía no es el momento", () => {
    expect(calificar({ ...base, tamano: "1" })).toBe("no_es_momento");
  });

  it("'Solo estoy explorando' → todavía no es el momento", () => {
    expect(calificar({ ...base, plazo: "explorando" })).toBe("no_es_momento");
  });

  it.each(["2-10", "11-50", "51-200", "200+"] as const)("tamaño %s califica", (tamano) => {
    expect(calificar({ ...base, tamano })).toBe("califica");
  });

  it.each(["este_mes", "1-3_meses", "3-6_meses"] as const)("plazo %s califica", (plazo) => {
    expect(calificar({ ...base, plazo })).toBe("califica");
  });

  it("el proceso principal nunca descarta", () => {
    for (const proceso of ["atencion", "documentos", "datos", "ventas", "contenido", "otro"] as const) {
      expect(calificar({ ...base, proceso })).toBe("califica");
    }
  });
});

describe("pasoTrasPreguntas", () => {
  it("quien califica pasa a la agenda", () => {
    expect(pasoTrasPreguntas("califica")).toBe("agenda");
  });

  it("quien es descartado queda en 'preguntas'", () => {
    expect(pasoTrasPreguntas("no_es_para_ti")).toBe("preguntas");
    expect(pasoTrasPreguntas("no_es_momento")).toBe("preguntas");
  });
});

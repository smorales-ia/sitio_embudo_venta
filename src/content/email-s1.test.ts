import { describe, expect, it } from "vitest";
import { TOTAL_CORREOS_S1, armarCorreoS1, primerNombre, varianteCorreo2, type DatosCorreo } from "@/content/email-s1";
import { PROCESOS, TAMANOS } from "@/lib/lead";

const DATOS: DatosCorreo = {
  nombre: "Ana",
  empresa: "Empresa Prueba",
  proceso: "atencion",
  tamano: "11-50",
  enlaceAgenda: "https://sitio-prueba.cl/agendar?t=1.abc&utm_content=s1-e1",
  enlaceBaja: "https://sitio-prueba.cl/email/baja?t=1.def",
  enlacePrivacidad: "https://sitio-prueba.cl/legal/privacidad",
};

const numeros = Array.from({ length: TOTAL_CORREOS_S1 }, (_, i) => i + 1);

describe("§2.6.1 · los 7 correos de S1", () => {
  it("cada correo tiene asunto, saludo, botón de agenda, firma y el pie legal con la baja", () => {
    for (const n of numeros) {
      const c = armarCorreoS1(n, DATOS);
      expect(c.asunto.length).toBeGreaterThan(5);
      expect(c.texto.startsWith("Hola Ana:")).toBe(true);
      expect(c.texto).toContain(DATOS.enlaceAgenda);
      expect(c.texto).toContain("Equipo iapro");
      expect(c.texto).toContain(DATOS.enlaceBaja);
      expect(c.texto).toContain(DATOS.enlacePrivacidad);
      expect(c.texto).toContain("iapro SpA");
      expect(c.html).toContain('href="https://sitio-prueba.cl/agendar?t=1.abc&amp;utm_content=s1-e1"');
      expect(c.html).toContain("date de baja con un clic");
    }
  });

  it("sin exclamaciones ni marcadores sin completar (tono del proyecto)", () => {
    for (const n of numeros) {
      for (const proceso of PROCESOS) {
        for (const tamano of TAMANOS) {
          const c = armarCorreoS1(n, { ...DATOS, proceso, tamano });
          const todo = `${c.asunto}\n${c.vistaPrevia}\n${c.texto}`;
          expect(todo).not.toMatch(/[!¡]/);
          expect(todo).not.toMatch(/\{|\}|\[DATO REAL/);
        }
      }
    }
  });

  it("sin nombre ni empresa, el saludo y los asuntos siguen bien escritos", () => {
    const sin = { ...DATOS, nombre: "", empresa: "" };
    expect(armarCorreoS1(1, sin).asunto).toBe("Te falta elegir la hora de tu diagnóstico");
    expect(armarCorreoS1(7, sin).asunto).toBe("¿Dejamos tu diagnóstico para más adelante?");
    expect(armarCorreoS1(1, DATOS).asunto).toBe("Ana, te falta elegir la hora");
    for (const n of numeros) {
      const c = armarCorreoS1(n, sin);
      expect(c.texto.startsWith("Hola:")).toBe(true);
      expect(c.texto).not.toMatch(/en \.|en :|trabaja  /);
    }
    expect(armarCorreoS1(1, sin).texto).toContain("cómo trabaja tu empresa");
    expect(armarCorreoS1(1, DATOS).texto).toContain("cómo trabaja Empresa Prueba");
  });

  it("escapa lo que viene del lead en el HTML", () => {
    const c = armarCorreoS1(1, { ...DATOS, nombre: '<img src=x onerror="alert(1)">', empresa: "<b>Hack</b>" });
    expect(c.html).not.toContain("<img src=x");
    expect(c.html).not.toContain("<b>Hack</b>");
    expect(c.html).toContain("&lt;b&gt;Hack&lt;/b&gt;");
  });

  it("el correo 2 cuenta el caso confirmado de cada proceso; sin proceso, el bloque genérico", () => {
    const asuntos = new Set<string>();
    for (const proceso of PROCESOS) {
      const v = varianteCorreo2(proceso);
      expect(v.confirmado).toBe(true);
      expect(v.asunto).not.toBe("Una tarea repetida, resuelta");
      expect(armarCorreoS1(2, { ...DATOS, proceso }).asunto).toBe(v.asunto);
      asuntos.add(v.asunto);
    }
    expect(asuntos.size).toBe(PROCESOS.length);
    expect(armarCorreoS1(2, { ...DATOS, proceso: "atencion" }).asunto).toBe(
      "Lo que pasa con los mensajes de las once de la noche",
    );
    expect(varianteCorreo2(undefined).asunto).toBe("Una tarea repetida, resuelta");
  });

  it("el correo 3 cambia según el proceso y el 4 según el tamaño", () => {
    expect(armarCorreoS1(3, { ...DATOS, proceso: "datos" }).asunto).toBe("Automatizar el desorden");
    expect(armarCorreoS1(3, { ...DATOS, proceso: undefined }).asunto).toBe(
      "Cuando el proceso vive en la cabeza de una persona",
    );
    expect(armarCorreoS1(4, { ...DATOS, tamano: "2-10" }).texto).toContain("son 30 horas al mes");
    expect(armarCorreoS1(4, { ...DATOS, tamano: "11-50" }).texto).toContain("son 100 horas al mes");
    expect(armarCorreoS1(4, { ...DATOS, tamano: "200+" }).texto).toContain("son 240 horas al mes");
  });

  it("no existe un correo 8", () => {
    expect(() => armarCorreoS1(8, DATOS)).toThrow();
  });
});

describe("primerNombre", () => {
  it("toma la primera palabra con mayúscula inicial", () => {
    expect(primerNombre("  juan pérez ")).toBe("Juan");
    expect(primerNombre("Ana")).toBe("Ana");
    expect(primerNombre("ñuñoa")).toBe("Ñuñoa");
    expect(primerNombre("")).toBe("");
    expect(primerNombre(undefined)).toBe("");
  });
});

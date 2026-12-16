import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { publico } from "@/config/publico";
import * as contenido from "@/content/escritura";
import { INSTAGRAM_URL } from "@/content/landing";
import { toHubSpotProperties } from "@/lib/hubspot";
import { pasoTrasPreguntas } from "@/lib/calificacion";
import {
  leadSchema,
  MUTUARIAS_ESCRITURA,
  OPERACIONES_ESCRITURA,
  PLAZOS_ESCRITURA,
  ROLES_ESCRITURA,
  type RespuestasEscritura,
} from "@/lib/lead";
import { toLeadRow } from "@/lib/supabase";
import { calificarEscritura, descarteEscritura } from "@/lib/ofertas/escritura";

type R = Required<RespuestasEscritura>;
const r = (rol: R["rol"], operaciones: R["operaciones"], mutuarias: R["mutuarias"], plazo: R["plazo"]): R => ({
  rol,
  operaciones,
  mutuarias,
  plazo,
});

const descarteTextos = () => {
  const d = (contenido as unknown as { descarte?: Record<string, Record<string, string>> }).descarte;
  return {
    noEsParaTi: d?.noEsParaTi,
    noEsMomento: d?.noEsMomento,
  };
};

describe("calificarEscritura · RN-17", () => {
  it("C1 · otro gana", () => {
    expect(calificarEscritura(r("otro", "6-15", "si", "este_mes"))).toBe("no_es_para_ti");
    expect(calificarEscritura(r("otro", "ninguna", "no", "explorando"))).toBe("no_es_para_ti");
  });

  it("C2 · no hago escrituras descarta", () => {
    expect(calificarEscritura(r("titular", "6-15", "no", "este_mes"))).toBe("no_es_para_ti");
    expect(calificarEscritura(r("procurador", "ninguna", "no", "explorando"))).toBe("no_es_para_ti");
  });

  it("C3 · ninguna o mirando es no es momento", () => {
    expect(calificarEscritura(r("titular", "ninguna", "si", "este_mes"))).toBe("no_es_momento");
    expect(calificarEscritura(r("abogado", "16-40", "a_veces", "explorando"))).toBe("no_es_momento");
    expect(calificarEscritura(r("abogado", "ninguna", "a_veces", "explorando"))).toBe("no_es_momento");
  });

  it("C4 · lo demás califica", () => {
    const roles = ["titular", "abogado", "procurador"] as const;
    const ops = ["1-5", "6-15", "16-40", "41+"] as const;
    const mut = ["si", "a_veces"] as const;
    const plazos = ["este_mes", "1-3_meses"] as const;
    let n = 0;
    for (const rol of roles)
      for (const o of ops)
        for (const m of mut)
          for (const p of plazos) {
            n++;
            expect(calificarEscritura(r(rol, o, m, p))).toBe("califica");
          }
    expect(n).toBe(48);

    let califica = 0;
    let total = 0;
    for (const rol of ROLES_ESCRITURA)
      for (const o of OPERACIONES_ESCRITURA)
        for (const m of MUTUARIAS_ESCRITURA)
          for (const p of PLAZOS_ESCRITURA) {
            total++;
            const res = calificarEscritura(r(rol, o, m, p));
            expect(["califica", "no_es_para_ti", "no_es_momento"]).toContain(res);
            if (res === "califica") califica++;
          }
    expect(total).toBe(180);
    expect(califica).toBe(48);
  });

  it("C5 · el descartado queda en Supabase y en el CRM con paso preguntas y su motivo", () => {
    const casos: Array<[R, "no_es_para_ti" | "no_es_momento"]> = [
      [r("otro", "1-5", "si", "este_mes"), "no_es_para_ti"],
      [r("titular", "ninguna", "si", "este_mes"), "no_es_momento"],
    ];
    for (const [respuestas, esperado] of casos) {
      const res = calificarEscritura(respuestas);
      const lead = leadSchema.parse({
        email: "prueba@ejemplo.cl",
        paso: pasoTrasPreguntas(res),
        oferta: "escritura",
        respuestasEscritura: respuestas,
        calificacion: res,
      });
      const fila = toLeadRow(lead);
      expect(fila.paso_embudo).toBe("preguntas");
      expect(fila.calificacion).toBe(esperado);
      expect(fila.oferta).toBe("escritura");
      expect(fila.rol).toBe(respuestas.rol);
      expect(fila.mutuarias).toBe(respuestas.mutuarias);

      const props = toHubSpotProperties(lead);
      expect(props.iapro_paso_embudo).toBe("preguntas");
      expect(props.iapro_calificacion).toBe(esperado);
      for (const clave of ["iapro_rol", "iapro_plazo", "iapro_tamano_empresa", "iapro_proceso_principal"]) {
        expect(Object.keys(props)).not.toContain(clave);
      }
    }
  });
});

describe("descarte de la oferta escritura", () => {
  it("C6 · los textos de descarte están tal cual en §12.4", () => {
    const doc = readFileSync("docs/embudo-escritura/01-diseno-construccion.md", "utf8");
    const { noEsParaTi, noEsMomento } = descarteTextos();
    expect(noEsParaTi?.titulo).toBe("Esto es para estudios que escrituran mutuos hipotecarios");
    expect(noEsParaTi?.boton).toBe("Ver cómo funciona");
    expect(noEsMomento?.titulo).toBe("Cuando tengas la primera operación, aquí estamos");
    expect(noEsMomento?.boton).toBe("Probar gratis 14 días");
    for (const bloque of [noEsParaTi, noEsMomento]) {
      for (const campo of ["titulo", "texto", "boton"]) {
        const valor = bloque?.[campo];
        expect(typeof valor).toBe("string");
        expect(doc).toContain(valor as string);
      }
    }
  });

  it("C7 · no es para ti lleva a los videos", () => {
    const { noEsParaTi } = descarteTextos();
    const res = descarteEscritura("no_es_para_ti", "https://juridico.iapro.cl");
    expect(noEsParaTi).toBeDefined();
    expect(res).toEqual({
      titulo: noEsParaTi?.titulo,
      texto: noEsParaTi?.texto,
      boton: noEsParaTi?.boton,
      href: "/escritura/videos",
    });
  });

  it("C8 · no es el momento lleva a la prueba gratis", () => {
    const { noEsMomento } = descarteTextos();
    expect(noEsMomento).toBeDefined();
    for (const url of ["https://juridico.iapro.cl/", "https://juridico.iapro.cl"]) {
      expect(descarteEscritura("no_es_momento", url)).toEqual({
        titulo: noEsMomento?.titulo,
        texto: noEsMomento?.texto,
        boton: noEsMomento?.boton,
        href: "https://juridico.iapro.cl/crear-cuenta",
      });
    }
  });

  it("C9 · el descarte de la oferta no lleva a Instagram", () => {
    const url = "https://juridico.iapro.cl";
    const resultados = [descarteEscritura("no_es_para_ti", url), descarteEscritura("no_es_momento", url)];
    for (const res of resultados) {
      expect(Object.keys(res).sort()).toEqual(["boton", "href", "texto", "titulo"]);
      for (const campo of [res.titulo, res.texto, res.boton, res.href]) {
        expect(campo.length).toBeGreaterThan(0);
        expect(campo.toLowerCase()).not.toContain("instagram");
        expect(campo.toLowerCase()).not.toContain("@iapro.cl");
        expect(campo).not.toContain("IA que redacta");
      }
      expect(res.href).not.toBe(INSTAGRAM_URL);
    }
  });

  it("C10 · la URL del SaaS por defecto es la de la Spec", () => {
    expect(publico.saasEscrituraUrl).toBe("https://juridico.iapro.cl");
    expect(publico.calendlyUrl).toBe("https://calendly.com/sergio-morales-iapro/30min");
  });
});

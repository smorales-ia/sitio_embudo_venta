import { describe, expect, it } from "vitest";
import { calificar } from "@/lib/calificacion";
import { SECUENCIA, leadDelCelular, pasoTrasPlazo } from "@/lib/embudo";
import { leadSchema } from "@/lib/lead";

describe("embudo", () => {
  it("C6 · el celular va entre el plazo y la agenda", () => {
    expect(SECUENCIA).toEqual(["contacto", "rol", "tamano", "proceso", "plazo", "celular", "agenda"]);
    expect(SECUENCIA[SECUENCIA.indexOf("celular") - 1]).toBe("plazo");
    expect(SECUENCIA[SECUENCIA.indexOf("celular") + 1]).toBe("agenda");
  });

  it("C7 · solo quien califica ve el celular", () => {
    expect(pasoTrasPlazo("califica")).toBe("celular");
    expect(pasoTrasPlazo("no_es_para_ti")).toBe("no_es_para_ti");
    expect(pasoTrasPlazo("no_es_momento")).toBe("no_es_momento");
  });

  it("C7 · el resultado de calificar decide el paso (estudiante y explorando no ven el celular)", () => {
    const ok = { rol: "gerente", tamano: "51-200", proceso: "documentos", plazo: "1-3_meses" } as const;
    expect(pasoTrasPlazo(calificar(ok))).toBe("celular");
    expect(pasoTrasPlazo(calificar({ ...ok, rol: "estudiante" }))).toBe("no_es_para_ti");
    expect(pasoTrasPlazo(calificar({ ...ok, plazo: "explorando" }))).toBe("no_es_momento");
  });

  it("C8 · la 4.ª llamada lleva solo email, paso agenda y celular", () => {
    const lead = leadDelCelular("ana@empresa.cl", "+56912345678");
    expect(lead).toEqual({ email: "ana@empresa.cl", paso: "agenda", telefono: "+56912345678" });
    expect(Object.keys(lead).sort()).toEqual(["email", "paso", "telefono"]);
    expect(leadSchema.safeParse(lead).success).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { preguntas } from "@/content/landing";
import {
  PLAZOS,
  PROCESOS,
  ROLES,
  TAMANOS,
  contactoSchema,
  erroresPorCampo,
  honeypotLleno,
  leadSchema,
  normalizarTelefono,
} from "@/lib/lead";
import { toHubSpotProperties } from "@/lib/hubspot";

const contactoValido = {
  email: "Ana@Empresa.cl ",
  paso: "contacto",
  nombre: "Ana",
  telefono: "+56 9 1234 5678",
  empresa: "Inmobiliaria Sur",
  aceptaPrivacidad: true,
  consentimientoMarketing: false,
  fechaConsentimiento: "2026-11-25T14:00:00.000Z",
  calificacion: "pendiente",
  utm: { source: "instagram", content: "video-07" },
};

describe("normalizarTelefono", () => {
  it.each([
    ["+56 9 1234 5678", "+56912345678"],
    ["9 1234 5678", "+56912345678"],
    ["56912345678", "+56912345678"],
    ["+56 (9) 1234-5678", "+56912345678"],
    ["+54 11 2345 6789", "+541123456789"],
    ["+56 ", "+56"],
    ["", ""],
  ])("%s → %s", (entrada, salida) => {
    expect(normalizarTelefono(entrada)).toBe(salida);
  });
});

describe("contactoSchema (paso 1 en el navegador)", () => {
  it("acepta un contacto válido y normaliza email y teléfono", () => {
    const r = contactoSchema.safeParse({
      nombre: " Ana ",
      email: "ANA@EMPRESA.CL",
      telefono: "+56 9 1234 5678",
      empresa: "Sur",
      aceptaPrivacidad: true,
      consentimientoMarketing: true,
    });
    expect(r.success).toBe(true);
    expect(r.data).toMatchObject({ nombre: "Ana", email: "ana@empresa.cl", telefono: "+56912345678" });
  });

  it("devuelve mensajes en español por campo", () => {
    const r = contactoSchema.safeParse({
      nombre: "",
      email: "no-es-email",
      telefono: "+56 ",
      empresa: "",
      aceptaPrivacidad: false,
      consentimientoMarketing: false,
    });
    expect(r.success).toBe(false);
    const errores = erroresPorCampo(r.error!);
    expect(errores.nombre).toBe("Escribe tu nombre.");
    expect(errores.email).toMatch(/email válido/);
    expect(errores.telefono).toMatch(/WhatsApp válido/);
    expect(errores.empresa).toMatch(/empresa/);
    expect(errores.aceptaPrivacidad).toMatch(/política de privacidad/);
  });
});

describe("leadSchema (POST /api/lead)", () => {
  it("acepta el lead del paso 1", () => {
    expect(leadSchema.safeParse(contactoValido).success).toBe(true);
  });

  it("acepta una actualización mínima con solo email y paso", () => {
    const r = leadSchema.safeParse({ email: "ana@empresa.cl", paso: "agendado", calificacion: "califica" });
    expect(r.success).toBe(true);
  });

  it("exige el email", () => {
    expect(leadSchema.safeParse({ paso: "agendado" }).success).toBe(false);
  });

  it("exige aceptar la privacidad en el paso de contacto", () => {
    const r = leadSchema.safeParse({ ...contactoValido, aceptaPrivacidad: false });
    expect(r.success).toBe(false);
    expect(erroresPorCampo(r.error!).aceptaPrivacidad).toBeDefined();
  });

  it("rechaza valores de selección fuera de la tabla de HubSpot", () => {
    const r = leadSchema.safeParse({
      email: "ana@empresa.cl",
      paso: "preguntas",
      respuestas: { rol: "Dueño/a o socio/a" },
    });
    expect(r.success).toBe(false);
  });

  it("rechaza fechas que no son ISO", () => {
    expect(leadSchema.safeParse({ ...contactoValido, fechaConsentimiento: "25/11/2026" }).success).toBe(false);
  });

  it("descarta campos desconocidos", () => {
    const r = leadSchema.safeParse({ ...contactoValido, hackeo: "x" });
    expect(r.success && "hackeo" in r.data).toBe(false);
  });
});

describe("honeypotLleno", () => {
  it("detecta el campo trampa lleno", () => {
    expect(honeypotLleno({ website: "http://spam.example" })).toBe(true);
  });
  it("ignora el campo vacío o ausente", () => {
    expect(honeypotLleno({ website: "  " })).toBe(false);
    expect(honeypotLleno({ email: "a@b.cl" })).toBe(false);
    expect(honeypotLleno(null)).toBe(false);
  });
});

describe("opciones del contenido vs. valores internos de HubSpot", () => {
  it("cada pregunta usa exactamente los valores de la tabla de propiedades", () => {
    expect(preguntas.rol.opciones.map((o) => o.value)).toEqual([...ROLES]);
    expect(preguntas.tamano.opciones.map((o) => o.value)).toEqual([...TAMANOS]);
    expect(preguntas.proceso.opciones.map((o) => o.value)).toEqual([...PROCESOS]);
    expect(preguntas.plazo.opciones.map((o) => o.value)).toEqual([...PLAZOS]);
  });
});

describe("toHubSpotProperties", () => {
  it("mapea el paso 1 a propiedades estándar e iapro_*", () => {
    const lead = leadSchema.parse(contactoValido);
    expect(toHubSpotProperties(lead)).toEqual({
      email: "ana@empresa.cl",
      firstname: "Ana",
      phone: "+56912345678",
      company: "Inmobiliaria Sur",
      lifecyclestage: "lead",
      iapro_paso_embudo: "contacto",
      iapro_calificacion: "pendiente",
      iapro_consentimiento_marketing: "false",
      iapro_fecha_consentimiento: "2026-11-25T14:00:00.000Z",
      iapro_utm_source: "instagram",
      iapro_utm_content: "video-07",
    });
  });

  it("mapea las respuestas y la calificación sin reenviar datos de contacto", () => {
    const lead = leadSchema.parse({
      email: "ana@empresa.cl",
      paso: "agenda",
      respuestas: { rol: "gerente", tamano: "51-200", proceso: "documentos", plazo: "1-3_meses" },
      calificacion: "califica",
    });
    expect(toHubSpotProperties(lead)).toEqual({
      email: "ana@empresa.cl",
      iapro_paso_embudo: "agenda",
      iapro_calificacion: "califica",
      iapro_rol: "gerente",
      iapro_tamano_empresa: "51-200",
      iapro_proceso_principal: "documentos",
      iapro_plazo: "1-3_meses",
    });
  });

  it("solo envía las propiedades que vienen (paso agendado)", () => {
    const lead = leadSchema.parse({ email: "ana@empresa.cl", paso: "agendado" });
    expect(toHubSpotProperties(lead)).toEqual({ email: "ana@empresa.cl", iapro_paso_embudo: "agendado" });
  });

  it("marca el consentimiento de marketing como 'true'", () => {
    const lead = leadSchema.parse({ ...contactoValido, consentimientoMarketing: true });
    expect(toHubSpotProperties(lead).iapro_consentimiento_marketing).toBe("true");
  });
});

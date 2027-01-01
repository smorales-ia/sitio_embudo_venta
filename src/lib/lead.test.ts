import { describe, expect, it } from "vitest";
import { pasoCelular, pasoContacto, preguntas } from "@/content/landing";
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
  telefonoSchema,
} from "@/lib/lead";
import { toHubSpotProperties } from "@/lib/hubspot";
import { flujoDe, leadDeLasPreguntas, leadDelAgendado, leadDelCelular, leadDelContacto } from "@/lib/embudo";

const contactoValido = {
  email: "Ana@Empresa.cl ",
  paso: "contacto",
  nombre: "Ana",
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
  it("C1 · contactoSchema acepta un contacto sin teléfono", () => {
    const base = {
      nombre: " Ana Prueba ",
      email: "ANA@EMPRESA.CL",
      empresa: "Empresa Prueba",
      aceptaPrivacidad: true,
      consentimientoMarketing: false,
    };
    const conTelefono = contactoSchema.safeParse({ ...base, telefono: "+56 9 1234 5678" });
    expect(conTelefono.success).toBe(true);
    expect(conTelefono.data?.email).toBe("ana@empresa.cl");
    expect(conTelefono.data?.nombre).toBe("Ana Prueba");
    expect("telefono" in conTelefono.data!).toBe(false);

    const sinTelefono = contactoSchema.safeParse(base);
    expect(sinTelefono.success).toBe(true);
    expect("telefono" in sinTelefono.data!).toBe(false);
  });

  it("C2 · contactoSchema da mensajes por campo sin teléfono", () => {
    const r = contactoSchema.safeParse({
      nombre: "",
      email: "no-es-email",
      empresa: "",
      aceptaPrivacidad: false,
      consentimientoMarketing: false,
    });
    expect(r.success).toBe(false);
    const errores = erroresPorCampo(r.error!);
    expect(Object.keys(errores).sort()).toEqual(["aceptaPrivacidad", "email", "empresa", "nombre"]);
    expect(errores.nombre).toBe("Escribe tu nombre.");
    expect(errores.email).toBe("Escribe un email válido, por ejemplo nombre@tuempresa.cl.");
    expect(errores.empresa).toBe("Escribe el nombre de tu empresa.");
    expect(errores.aceptaPrivacidad).toBe("Para continuar debes aceptar la política de privacidad.");
  });
});

describe("textos del paso de contacto y del celular", () => {
  it("C3 · textos del paso de contacto y de la pantalla del celular", () => {
    expect(Object.keys(pasoContacto.campos)).toEqual(["nombre", "email", "empresa"]);
    expect("telefono" in pasoContacto.errores).toBe(false);
    expect(pasoCelular.titulo).toBe("Último paso antes de elegir tu hora");
    expect(pasoCelular.etiqueta).toBe("Tu celular (WhatsApp)");
    expect(pasoCelular.ayuda).toBe(
      "Solo lo usamos para avisarte si hay que mover la reunión o si no logras entrar a la videollamada. Nada de publicidad.",
    );
    expect(pasoCelular.boton).toBe("Ver horarios disponibles");
    expect(pasoCelular.error).toBe("Escribe un WhatsApp válido con código de país, por ejemplo +56 9 1234 5678.");
    expect(pasoCelular.prefijo).toBe("+56 ");
    expect(pasoCelular.placeholder).toBe("+56 9 1234 5678");
  });
});

describe("telefonoSchema", () => {
  it.each(["9 1234 5678", "+56 9 1234 5678", "56912345678"])("C4 · normaliza con +56 por defecto (%s)", (entrada) => {
    const r = telefonoSchema.safeParse(entrada);
    expect(r.success).toBe(true);
    expect(r.data).toBe("+56912345678");
  });

  it.each(["+56 ", "123"])("C5 · rechaza con el mensaje de hoy (%s)", (entrada) => {
    const r = telefonoSchema.safeParse(entrada);
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe(pasoCelular.error);
    expect(r.error?.issues[0].message).toBe(
      "Escribe un WhatsApp válido con código de país, por ejemplo +56 9 1234 5678.",
    );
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
  it("C12 · el paso de contacto no envía phone", () => {
    const props = toHubSpotProperties(leadSchema.parse(contactoValido));
    expect("phone" in props).toBe(false);
    expect(props).toMatchObject({
      lifecyclestage: "lead",
      iapro_paso_embudo: "contacto",
      iapro_calificacion: "pendiente",
    });
  });

  it("mapea el paso 1 a propiedades estándar e iapro_*", () => {
    const lead = leadSchema.parse(contactoValido);
    expect(toHubSpotProperties(lead)).toEqual({
      email: "ana@empresa.cl",
      firstname: "Ana",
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

describe("oferta escritura en leadSchema (RF-42)", () => {
  const cuerpoEscritura = {
    email: "cliente.prueba@estudio-prueba.cl",
    paso: "preguntas",
    oferta: "escritura",
    calificacion: "califica",
    respuestasEscritura: { rol: "titular", operaciones: "6-15", mutuarias: "si", plazo: "este_mes" },
  };

  it("C1 · leadSchema acepta oferta y respuestas de escritura", () => {
    const r = leadSchema.safeParse(cuerpoEscritura);
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.oferta).toBe("escritura");
    expect(r.data.respuestasEscritura).toEqual({
      rol: "titular",
      operaciones: "6-15",
      mutuarias: "si",
      plazo: "este_mes",
    });
  });

  it("C2 · cada respuesta de escritura acepta solo los valores de la tabla", () => {
    const tabla: Record<string, string[]> = {
      rol: ["titular", "abogado", "procurador", "otro"],
      operaciones: ["1-5", "6-15", "16-40", "41+", "ninguna"],
      mutuarias: ["si", "a_veces", "no"],
      plazo: ["este_mes", "1-3_meses", "explorando"],
    };
    for (const [campo, valores] of Object.entries(tabla)) {
      for (const valor of valores) {
        const r = leadSchema.safeParse({
          email: "cliente.prueba@estudio-prueba.cl",
          paso: "preguntas",
          oferta: "escritura",
          respuestasEscritura: { [campo]: valor },
        });
        expect(r.success, `${campo}=${valor}`).toBe(true);
      }
    }
    const fuera: Array<[string, string]> = [
      ["rol", "dueno"],
      ["operaciones", "100"],
      ["mutuarias", "tal_vez"],
      ["plazo", "3-6_meses"],
    ];
    for (const [campo, valor] of fuera) {
      const r = leadSchema.safeParse({
        email: "cliente.prueba@estudio-prueba.cl",
        paso: "preguntas",
        oferta: "escritura",
        respuestasEscritura: { [campo]: valor },
      });
      expect(r.success, `${campo}=${valor}`).toBe(false);
      if (!r.success) expect(erroresPorCampo(r.error)).toHaveProperty(`respuestasEscritura.${campo}`);
    }
  });

  it("C3 · sin oferta leadSchema no cambia", () => {
    const sinOferta = leadSchema.parse(contactoValido);
    expect("oferta" in sinOferta).toBe(false);
    expect("respuestasEscritura" in sinOferta).toBe(false);

    const preguntas = leadSchema.parse({
      email: "ana@empresa.cl",
      paso: "preguntas",
      respuestas: { rol: "dueno", tamano: "1", proceso: "ventas", plazo: "explorando" },
    });
    expect("oferta" in preguntas).toBe(false);
    expect("respuestasEscritura" in preguntas).toBe(false);

    const ignorada = leadSchema.parse({
      email: "ana@empresa.cl",
      paso: "preguntas",
      respuestas: { rol: "dueno", tamano: "1", proceso: "ventas", plazo: "explorando" },
      respuestasEscritura: { rol: "titular" },
    });
    expect("oferta" in ignorada).toBe(false);
    expect("respuestasEscritura" in ignorada).toBe(false);
  });

  it("C4 · oferta acepta solo diagnostico y escritura", () => {
    const mala = leadSchema.safeParse({ email: "ana@empresa.cl", paso: "agendado", oferta: "otra" });
    expect(mala.success).toBe(false);
    if (!mala.success) expect(erroresPorCampo(mala.error)).toHaveProperty("oferta");

    const buena = leadSchema.safeParse({ email: "ana@empresa.cl", paso: "agendado", oferta: "diagnostico" });
    expect(buena.success).toBe(true);
    if (buena.success) expect(buena.data.oferta).toBe("diagnostico");
  });
});

describe("RF-46 · cuerpos de POST /api/lead por oferta", () => {
  const email = "cliente.prueba@estudio-prueba.cl";
  const fecha = "2026-12-16T12:00:00.000Z";
  const utm = { source: "instagram", content: "video-01" };
  const contacto = {
    nombre: "Cliente Prueba",
    email,
    empresa: "Estudio Prueba",
    aceptaPrivacidad: true,
    consentimientoMarketing: false,
  };
  const respuestas = { rol: "titular", operaciones: "6-15", mutuarias: "si", plazo: "este_mes" } as const;

  it("RF-46 · C7 · el flujo de escritura manda oferta en las 4 llamadas", () => {
    const c1 = leadDelContacto(contacto, fecha, utm, "escritura");
    const c2 = leadDeLasPreguntas(email, respuestas, "califica", "escritura");
    const c3 = leadDelCelular(email, "+56911111111", "escritura");
    const c4 = leadDelAgendado(email, "escritura");
    expect(c1).toEqual({
      email,
      paso: "contacto",
      nombre: "Cliente Prueba",
      empresa: "Estudio Prueba",
      aceptaPrivacidad: true,
      consentimientoMarketing: false,
      fechaConsentimiento: fecha,
      calificacion: "pendiente",
      utm,
      oferta: "escritura",
    });
    expect(c2).toEqual({
      email,
      paso: "agenda",
      respuestasEscritura: respuestas,
      calificacion: "califica",
      oferta: "escritura",
    });
    expect("respuestas" in c2).toBe(false);
    expect(c3).toEqual({ email, paso: "agenda", telefono: "+56911111111", oferta: "escritura" });
    expect(c4).toEqual({ email, paso: "agendado", calificacion: "califica", oferta: "escritura" });
    for (const c of [c1, c2, c3, c4]) {
      const r = leadSchema.safeParse(c);
      expect(r.success).toBe(true);
      if (r.success) expect(r.data.oferta).toBe("escritura");
    }
    const parseado = leadSchema.parse(c2);
    const props = toHubSpotProperties(parseado);
    for (const clave of ["iapro_rol", "iapro_plazo", "iapro_tamano_empresa", "iapro_proceso_principal"]) {
      expect(Object.keys(props)).not.toContain(clave);
    }
  });

  it("RF-46 · C8 · el descartado de la oferta queda en preguntas con su motivo", () => {
    const malas = { ...respuestas, rol: "otro" } as const;
    const c = leadDeLasPreguntas(email, malas, "no_es_para_ti", "escritura");
    expect(c).toEqual({
      email,
      paso: "preguntas",
      respuestasEscritura: malas,
      calificacion: "no_es_para_ti",
      oferta: "escritura",
    });
    expect(leadSchema.safeParse(c).success).toBe(true);
    const m = leadDeLasPreguntas(email, malas, "no_es_momento", "escritura");
    expect(m.paso).toBe("preguntas");
    expect(m.calificacion).toBe("no_es_momento");
  });

  const resp = { rol: "gerente", tamano: "51-200", proceso: "documentos", plazo: "1-3_meses" } as const;
  const cuatroDelDiagnostico = () => {
    const oferta = flujoDe(undefined).oferta;
    return [
      leadDelContacto(contacto, fecha, utm, oferta),
      leadDeLasPreguntas(email, resp, "califica", oferta),
      leadDelCelular(email, "+56911111111", oferta),
      leadDelAgendado(email, oferta),
    ] as const;
  };

  it("RF-46 · P1 · C3 · el descartado del Diagnóstico también declara la oferta", () => {
    const oferta = flujoDe(undefined).oferta;
    const c = leadDeLasPreguntas(email, resp, "no_es_para_ti", oferta);
    expect(c).toEqual({
      email,
      paso: "preguntas",
      respuestas: resp,
      calificacion: "no_es_para_ti",
      oferta: "diagnostico",
    });
    const m = leadDeLasPreguntas(email, resp, "no_es_momento", oferta);
    expect(m.paso).toBe("preguntas");
    expect(m.calificacion).toBe("no_es_momento");
    expect(m.oferta).toBe("diagnostico");
    for (const x of [c, m]) expect(leadSchema.safeParse(x).success).toBe(true);
  });

  it("RF-46 · P1 · C4 · declarar la oferta no cambia lo que va a HubSpot", () => {
    for (const c of cuatroDelDiagnostico()) {
      const { oferta: _oferta, ...sinOferta } = c;
      const con = toHubSpotProperties(leadSchema.parse(c));
      const sin = toHubSpotProperties(leadSchema.parse(sinOferta));
      expect(con).toEqual(sin);
      for (const clave of Object.keys(con)) expect(clave).not.toContain("oferta");
    }
  });

  it("RF-46 · P1 · C2 · el Diagnóstico manda oferta diagnostico en las 4 llamadas", () => {
    const [c1, c2, c3, c4] = cuatroDelDiagnostico();
    expect(c1).toEqual({
      email,
      paso: "contacto",
      nombre: "Cliente Prueba",
      empresa: "Estudio Prueba",
      aceptaPrivacidad: true,
      consentimientoMarketing: false,
      fechaConsentimiento: fecha,
      calificacion: "pendiente",
      utm,
      oferta: "diagnostico",
    });
    expect(c2).toEqual({ email, paso: "agenda", respuestas: resp, calificacion: "califica", oferta: "diagnostico" });
    expect(c3).toEqual({ email, paso: "agenda", telefono: "+56911111111", oferta: "diagnostico" });
    expect(c4).toEqual({ email, paso: "agendado", calificacion: "califica", oferta: "diagnostico" });
    for (const c of [c1, c2, c3, c4]) {
      expect("respuestasEscritura" in c).toBe(false);
      const r = leadSchema.safeParse(c);
      expect(r.success).toBe(true);
      if (r.success) expect(r.data.oferta).toBe("diagnostico");
    }
  });

  it("RF-46 · sin oferta explícita los cuerpos siguen sin la clave", () => {
    const c1 = leadDelContacto(contacto, fecha, utm);
    const c2 = leadDeLasPreguntas(email, resp, "califica");
    const c3 = leadDelCelular(email, "+56911111111");
    const c4 = leadDelAgendado(email);
    expect(c1).toEqual({
      email,
      paso: "contacto",
      nombre: "Cliente Prueba",
      empresa: "Estudio Prueba",
      aceptaPrivacidad: true,
      consentimientoMarketing: false,
      fechaConsentimiento: fecha,
      calificacion: "pendiente",
      utm,
    });
    expect(c2).toEqual({ email, paso: "agenda", respuestas: resp, calificacion: "califica" });
    expect(c3).toEqual({ email, paso: "agenda", telefono: "+56911111111" });
    expect(c4).toEqual({ email, paso: "agendado", calificacion: "califica" });
    for (const c of [c1, c2, c3, c4]) {
      expect("oferta" in c).toBe(false);
      expect("respuestasEscritura" in c).toBe(false);
    }
    expect(leadDelContacto(contacto, fecha, null).utm ?? null).toBeNull();
  });
});

describe("RF-66 · el alta del boletín en leadSchema", () => {
  const ALTA = {
    email: "pedro@ejemplo.cl",
    paso: "contacto",
    aceptaPrivacidad: true,
    consentimientoMarketing: true,
    fechaConsentimiento: "2027-02-01T12:59:00.000Z",
    calificacion: "no_es_para_ti",
    correoSecuencia: "s4",
  };

  it("RF-66 · C1 · el alta del boletín no pide teléfono ni preguntas", () => {
    const conDeMas = {
      ...ALTA,
      telefono: "+56900000000",
      nombre: "Pedro",
      empresa: "Empresa Prueba",
      respuestas: { rol: "dueno" },
      oferta: "escritura",
    };
    for (const cuerpo of [ALTA, conDeMas]) {
      const r = leadSchema.safeParse(cuerpo);
      expect(r.success).toBe(true);
      expect(r.data?.email).toBe("pedro@ejemplo.cl");
      expect(r.data).toHaveProperty("correoSecuencia", "s4");
      for (const clave of ["telefono", "nombre", "empresa", "respuestas", "respuestasEscritura", "oferta"]) {
        expect(r.data, clave).not.toHaveProperty(clave);
      }
    }
  });

  it("RF-66 · C3 · sin privacidad o sin la casilla de marketing no se guarda nada", () => {
    const { consentimientoMarketing: _sinCasilla, ...sinMarketing } = ALTA;
    const casos: Array<[string, Record<string, unknown>, string]> = [
      ["a", { ...ALTA, aceptaPrivacidad: false }, "aceptaPrivacidad"],
      ["b", { ...ALTA, consentimientoMarketing: false }, "consentimientoMarketing"],
      ["c", sinMarketing, "consentimientoMarketing"],
      ["d", { ...ALTA, calificacion: "califica" }, "calificacion"],
      ["e", { ...ALTA, paso: "preguntas" }, ""],
      ["f", { ...ALTA, correoSecuencia: "s1" }, "correoSecuencia"],
    ];
    for (const [caso, cuerpo, campo] of casos) {
      const r = leadSchema.safeParse(cuerpo);
      expect(r.success, caso).toBe(false);
      if (!r.success && campo) expect(erroresPorCampo(r.error), caso).toHaveProperty(campo);
      if (!r.success && caso === "a") {
        expect(erroresPorCampo(r.error).aceptaPrivacidad).toBe(
          "Para continuar debes aceptar la política de privacidad.",
        );
      }
    }
    expect(leadSchema.safeParse(ALTA).data).toHaveProperty("correoSecuencia", "s4");
  });
});

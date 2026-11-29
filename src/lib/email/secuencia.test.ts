import { describe, expect, it } from "vitest";
import {
  enHorarioHabil,
  numeroCorreo,
  propiedadesEnvio,
  propiedadesEvento,
  siguienteCorreo,
  tipoEventoBrevo,
  transicion,
} from "@/lib/email/secuencia";

// Martes 1 de diciembre de 2026, 11:00 en Chile (UTC-3).
const AHORA = new Date("2026-12-01T14:00:00Z");
const HORA = 3_600_000;
const DIA = 24 * HORA;
const hace = (ms: number) => new Date(AHORA.getTime() - ms).toISOString();

type Props = Record<string, string | undefined>;

const nuevo = (extra: Props = {}): Props => ({
  hs_object_id: "101",
  email: "ana@empresa-prueba.cl",
  firstname: "Ana",
  createdate: hace(3 * HORA),
  iapro_calificacion: "califica",
  iapro_consentimiento_marketing: "true",
  ...extra,
});

const activo = (paso: number, envio: number, extra: Props = {}): Props =>
  nuevo({
    iapro_email_secuencia: "s1",
    iapro_email_estado: "activo",
    iapro_email_paso: String(paso),
    iapro_email_ultimo_envio: hace(envio),
    ...extra,
  });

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

describe("RN-09 y RN-10 · qué correo toca", () => {
  it("entra con el correo 1 quien calificó hace entre 2 horas y 7 días", () => {
    expect(siguienteCorreo(nuevo(), AHORA)).toBe(1);
    expect(siguienteCorreo(nuevo({ createdate: hace(2 * HORA) }), AHORA)).toBe(1);
    expect(siguienteCorreo(nuevo({ createdate: hace(HORA) }), AHORA)).toBeNull();
    expect(siguienteCorreo(nuevo({ createdate: hace(8 * DIA) }), AHORA)).toBeNull();
  });

  it("nunca entra sin consentimiento, sin calificar, con cita o sin email", () => {
    expect(siguienteCorreo(nuevo({ iapro_consentimiento_marketing: "false" }), AHORA)).toBeNull();
    expect(siguienteCorreo(nuevo({ iapro_consentimiento_marketing: undefined }), AHORA)).toBeNull();
    expect(siguienteCorreo(nuevo({ iapro_calificacion: "no_es_momento" }), AHORA)).toBeNull();
    expect(siguienteCorreo(nuevo({ iapro_cita_estado: "agendada" }), AHORA)).toBeNull();
    expect(siguienteCorreo(nuevo({ email: undefined }), AHORA)).toBeNull();
  });

  it("respeta la espera mínima desde el correo anterior", () => {
    expect(siguienteCorreo(activo(1, 2 * DIA - 1), AHORA)).toBeNull();
    expect(siguienteCorreo(activo(1, 2 * DIA), AHORA)).toBe(2);
    expect(siguienteCorreo(activo(3, 3 * DIA - HORA), AHORA)).toBeNull();
    expect(siguienteCorreo(activo(3, 3 * DIA), AHORA)).toBe(4);
    expect(siguienteCorreo(activo(5, 4 * DIA), AHORA)).toBe(6);
    expect(siguienteCorreo(activo(6, 6 * DIA), AHORA)).toBeNull();
    expect(siguienteCorreo(activo(6, 7 * DIA), AHORA)).toBe(7);
  });

  it("después del correo 7 o fuera de la secuencia no toca nada", () => {
    expect(siguienteCorreo(activo(7, 30 * DIA), AHORA)).toBeNull();
    for (const estado of ["terminado", "agendo", "baja", "rebote", "queja", "pausado"]) {
      expect(siguienteCorreo(activo(2, 10 * DIA, { iapro_email_estado: estado }), AHORA)).toBeNull();
    }
  });

  it("un contacto activo que agendó no recibe más correos", () => {
    expect(siguienteCorreo(activo(2, 10 * DIA, { iapro_cita_estado: "agendada" }), AHORA)).toBeNull();
  });
});

describe("RN-13 y RN-14 · transiciones", () => {
  it("al agendar sale de la secuencia y guarda el último correo que recibió", () => {
    expect(transicion(activo(3, DIA, { iapro_cita_estado: "agendada" }), AHORA)).toEqual({
      email: "ana@empresa-prueba.cl",
      iapro_email_estado: "agendo",
      iapro_email_agendo_desde: "s1-e3",
    });
  });

  it("si retiró el consentimiento queda de baja", () => {
    expect(transicion(activo(2, DIA, { iapro_consentimiento_marketing: "false" }), AHORA)).toMatchObject({
      iapro_email_estado: "baja",
    });
  });

  it("el interés baja con el tiempo sin clics", () => {
    const caliente = (dias: number) =>
      activo(2, DIA, { iapro_interes: "caliente", iapro_email_ultimo_clic: hace(dias * DIA) });
    expect(transicion(caliente(6), AHORA)).toBeNull();
    expect(transicion(caliente(8), AHORA)).toEqual({ email: "ana@empresa-prueba.cl", iapro_interes: "tibio" });
    expect(transicion(caliente(31), AHORA)).toEqual({ email: "ana@empresa-prueba.cl", iapro_interes: "frio" });
    const tibio = activo(2, DIA, { iapro_interes: "tibio", iapro_email_ultimo_clic: hace(20 * DIA) });
    expect(transicion(tibio, AHORA)).toBeNull();
  });

  it("sin cambios o fuera de la secuencia no escribe nada", () => {
    expect(transicion(activo(2, DIA, { iapro_interes: "frio" }), AHORA)).toBeNull();
    expect(transicion(nuevo({ iapro_cita_estado: "agendada" }), AHORA)).toBeNull();
  });
});

describe("RF-31 · propiedades del envío", () => {
  it("el correo 1 abre la secuencia con interés frío y sin clics", () => {
    expect(propiedadesEnvio(nuevo(), 1, AHORA)).toEqual({
      email: "ana@empresa-prueba.cl",
      iapro_email_secuencia: "s1",
      iapro_email_paso: "1",
      iapro_email_ultimo_envio: AHORA.toISOString(),
      iapro_email_estado: "activo",
      iapro_email_clics: "0",
      iapro_interes: "frio",
    });
  });

  it("el correo 7 termina la secuencia y no toca los clics", () => {
    const props = propiedadesEnvio(activo(6, 7 * DIA, { iapro_email_clics: "3" }), 7, AHORA);
    expect(props).toMatchObject({ iapro_email_paso: "7", iapro_email_estado: "terminado" });
    expect(props).not.toHaveProperty("iapro_email_clics");
  });

  it("es idempotente y nunca revive a quien se dio de baja", () => {
    expect(propiedadesEnvio(activo(3, DIA), 3, AHORA)).toBeNull();
    expect(propiedadesEnvio(activo(3, DIA), 2, AHORA)).toBeNull();
    for (const estado of ["baja", "rebote", "queja", "agendo", "terminado", "pausado"]) {
      expect(propiedadesEnvio(activo(1, DIA, { iapro_email_estado: estado }), 2, AHORA)).toBeNull();
    }
    // Sin estado solo puede entrar con el correo 1.
    expect(propiedadesEnvio(nuevo(), 2, AHORA)).toBeNull();
  });
});

describe("RF-32 y RN-12 · eventos de Brevo", () => {
  const enviado = (extra: Props = {}) => activo(2, 10 * 60_000, extra);
  const SITIO = "https://sitio-prueba.cl";

  it("el clic en el enlace de agenda deja el interés en caliente", () => {
    expect(propiedadesEvento(enviado(), "clic", AHORA, `${SITIO}/agendar?t=1.x`)).toEqual({
      email: "ana@empresa-prueba.cl",
      iapro_email_clics: "1",
      iapro_email_ultimo_clic: AHORA.toISOString(),
      iapro_interes: "caliente",
    });
  });

  it("un primer clic en otro enlace deja tibio; el segundo, caliente", () => {
    expect(propiedadesEvento(enviado(), "clic", AHORA, "https://otro.cl")).toMatchObject({ iapro_interes: "tibio" });
    expect(propiedadesEvento(enviado({ iapro_email_clics: "1" }), "clic", AHORA, "https://otro.cl")).toMatchObject({
      iapro_email_clics: "2",
      iapro_interes: "caliente",
    });
  });

  it("no cuenta los clics de los filtros de seguridad ni los del pie", () => {
    const recien = activo(2, 60_000);
    expect(propiedadesEvento(recien, "clic", AHORA, `${SITIO}/agendar?t=1.x`)).toBeNull();
    expect(propiedadesEvento(enviado(), "clic", AHORA, `${SITIO}/email/baja?t=1.x`)).toBeNull();
    expect(propiedadesEvento(enviado(), "clic", AHORA, `${SITIO}/legal/privacidad`)).toBeNull();
  });

  it("la apertura solo guarda la fecha", () => {
    expect(propiedadesEvento(enviado(), "apertura", AHORA, undefined)).toEqual({
      email: "ana@empresa-prueba.cl",
      iapro_email_ultima_apertura: AHORA.toISOString(),
    });
  });

  it("spam y baja retiran el consentimiento; el rebote saca de la secuencia", () => {
    expect(propiedadesEvento(enviado(), "spam", AHORA, undefined)).toMatchObject({
      iapro_email_estado: "queja",
      iapro_consentimiento_marketing: "false",
    });
    expect(propiedadesEvento(enviado(), "baja", AHORA, undefined)).toMatchObject({
      iapro_email_estado: "baja",
      iapro_consentimiento_marketing: "false",
    });
    expect(propiedadesEvento(enviado(), "rebote", AHORA, undefined)).toMatchObject({ iapro_email_estado: "rebote" });
  });

  it("ignora a quien no está en la secuencia", () => {
    expect(propiedadesEvento(nuevo(), "clic", AHORA, "https://otro.cl")).toBeNull();
  });

  it("solo usa los eventos que sirven: las aperturas por proxy no cuentan", () => {
    expect(tipoEventoBrevo("click")).toBe("clic");
    expect(tipoEventoBrevo("unique_opened")).toBe("apertura");
    expect(tipoEventoBrevo("hard_bounce")).toBe("rebote");
    expect(tipoEventoBrevo("proxy_open")).toBeNull();
    expect(tipoEventoBrevo("soft_bounce")).toBeNull();
    expect(tipoEventoBrevo("delivered")).toBeNull();
  });

  it("lee el código del correo", () => {
    expect(numeroCorreo("s1-e1")).toBe(1);
    expect(numeroCorreo("s1-e7")).toBe(7);
    expect(numeroCorreo("s1-e8")).toBeNull();
    expect(numeroCorreo("s2-e1")).toBeNull();
  });
});

/**
 * Reglas de la secuencia S1 de email marketing (Spec §2.6, RN-09 a RN-14). Funciones puras:
 * reciben el contacto tal como lo devuelve HubSpot y la hora, y dicen qué toca. Ningún flujo
 * de n8n decide nada de esto.
 */
import type { HubSpotProperties, PropiedadesContacto } from "@/lib/hubspot";
import { PROCESOS, TAMANOS, type Proceso, type Tamano } from "@/lib/lead";
import { TOTAL_CORREOS_S1 } from "@/content/email-s1";

const MINUTO = 60_000;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;

export const ESTADOS_EMAIL = ["activo", "terminado", "agendo", "baja", "rebote", "queja", "pausado"] as const;
export type EstadoEmail = (typeof ESTADOS_EMAIL)[number];

export const INTERESES = ["frio", "tibio", "caliente"] as const;
export type Interes = (typeof INTERESES)[number];

/** RN-09: entra quien calificó entre 7 días y 2 horas antes de ahora. */
export const ENTRADA_DESDE_MS = 7 * DIA;
export const ENTRADA_HASTA_MS = 2 * HORA;

/** RN-10: espera mínima, en días corridos, desde el correo anterior enviado. */
export const ESPERA_DIAS: Readonly<Record<number, number>> = { 2: 2, 3: 2, 4: 3, 5: 3, 6: 4, 7: 7 };

/** RN-12: un clic que llega antes de esto desde el envío lo hizo un filtro de seguridad. */
export const CLIC_ROBOT_MS = 2 * MINUTO;

/** RN-12: un interés `caliente` baja a `tibio` a los 7 días sin clic, y `tibio` baja a `frio` a los 30. */
export const CALIENTE_DURA_MS = 7 * DIA;
export const TIBIO_DURA_MS = 30 * DIA;

/** Propiedades que se piden a HubSpot para decidir la secuencia. */
export const PROPIEDADES_EMAIL = [
  "hs_object_id",
  "email",
  "firstname",
  "company",
  "createdate",
  "iapro_calificacion",
  "iapro_consentimiento_marketing",
  "iapro_proceso_principal",
  "iapro_tamano_empresa",
  "iapro_cita_estado",
  "iapro_email_secuencia",
  "iapro_email_estado",
  "iapro_email_paso",
  "iapro_email_ultimo_envio",
  "iapro_email_ultimo_clic",
  "iapro_email_clics",
  "iapro_interes",
];

/** Milisegundos de una fecha de HubSpot (ISO 8601 o milisegundos en texto); NaN si no sirve. */
export function aMs(valor: string | null | undefined): number {
  if (!valor) return Number.NaN;
  return /^\d+$/.test(valor) ? Number(valor) : Date.parse(valor);
}

const entero = (valor: string | null | undefined): number => {
  const n = Number(valor);
  return Number.isInteger(n) && n >= 0 ? n : 0;
};

export const codigoCorreo = (numero: number) => `s1-e${numero}`;

/** Número de un código `s1-e<n>` (1 a 7), o null. */
export function numeroCorreo(codigo: string): number | null {
  const m = /^s1-e([1-7])$/.exec(codigo);
  return m ? Number(m[1]) : null;
}

export function procesoDe(c: PropiedadesContacto): Proceso | undefined {
  return (PROCESOS as readonly string[]).includes(c.iapro_proceso_principal ?? "")
    ? (c.iapro_proceso_principal as Proceso)
    : undefined;
}

export function tamanoDe(c: PropiedadesContacto): Tamano | undefined {
  return (TAMANOS as readonly string[]).includes(c.iapro_tamano_empresa ?? "")
    ? (c.iapro_tamano_empresa as Tamano)
    : undefined;
}

/** RN-11: los correos salen de lunes a viernes, de 9:00 a 18:00, hora de Chile. */
export function enHorarioHabil(ahora: Date): boolean {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Santiago",
    weekday: "short",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(ahora);
  const dia = partes.find((p) => p.type === "weekday")?.value ?? "";
  const hora = Number(partes.find((p) => p.type === "hour")?.value ?? "0");
  return !["Sat", "Sun"].includes(dia) && hora >= 9 && hora < 18;
}

/** True si el contacto puede recibir correos de marketing (RN-09, ley 21.719). */
function puedeRecibir(c: PropiedadesContacto): boolean {
  return (
    c.iapro_consentimiento_marketing === "true" &&
    c.iapro_calificacion === "califica" &&
    c.iapro_cita_estado !== "agendada" &&
    !!c.email
  );
}

/**
 * El número del correo que le toca ahora al contacto, o null (RN-09 y RN-10).
 * No mira el horario hábil: eso lo aplica quien arma el lote.
 */
export function siguienteCorreo(c: PropiedadesContacto, ahora: Date): number | null {
  if (!puedeRecibir(c)) return null;
  const ahoraMs = ahora.getTime();
  const estado = c.iapro_email_estado ?? "";

  if (!estado) {
    const creado = aMs(c.createdate);
    if (Number.isNaN(creado)) return null;
    const edad = ahoraMs - creado;
    return edad >= ENTRADA_HASTA_MS && edad <= ENTRADA_DESDE_MS ? 1 : null;
  }

  if (estado !== "activo") return null;
  const paso = entero(c.iapro_email_paso);
  if (paso < 1 || paso >= TOTAL_CORREOS_S1) return null;
  const ultimo = aMs(c.iapro_email_ultimo_envio);
  if (Number.isNaN(ultimo)) return null;
  const siguiente = paso + 1;
  return ahoraMs - ultimo >= ESPERA_DIAS[siguiente] * DIA ? siguiente : null;
}

/**
 * Cambios de estado de un contacto en la secuencia que toca guardar ahora (RN-13 y RN-14),
 * o null si no hay ninguno: salir al agendar, salir si retiró el consentimiento y bajar el interés.
 */
export function transicion(c: PropiedadesContacto, ahora: Date): HubSpotProperties | null {
  if (!c.email || c.iapro_email_secuencia !== "s1") return null;
  const cambios: HubSpotProperties = {};
  const estado = c.iapro_email_estado ?? "";

  if (estado === "activo" && c.iapro_cita_estado === "agendada") {
    cambios.iapro_email_estado = "agendo";
    const paso = entero(c.iapro_email_paso);
    if (paso >= 1) cambios.iapro_email_agendo_desde = codigoCorreo(paso);
  } else if (estado === "activo" && c.iapro_consentimiento_marketing !== "true") {
    cambios.iapro_email_estado = "baja";
  }

  const interes = interesDecaido(c, ahora);
  if (interes && interes !== c.iapro_interes) cambios.iapro_interes = interes;

  return Object.keys(cambios).length > 0 ? { email: c.email, ...cambios } : null;
}

/** Interés después de que pasa el tiempo sin clics (RN-12); undefined si no cambia. */
export function interesDecaido(c: PropiedadesContacto, ahora: Date): Interes | undefined {
  const actual = c.iapro_interes;
  if (actual !== "caliente" && actual !== "tibio") return undefined;
  const ultimo = aMs(c.iapro_email_ultimo_clic);
  const sinClic = Number.isNaN(ultimo) ? Number.POSITIVE_INFINITY : ahora.getTime() - ultimo;
  if (sinClic > TIBIO_DURA_MS) return "frio";
  if (actual === "caliente" && sinClic > CALIENTE_DURA_MS) return "tibio";
  return undefined;
}

/** Interés después de un clic válido (RN-12): `caliente` si fue en el enlace de agenda o ya suma 2 clics. */
export function interesTrasClic(clicsTotales: number, enAgenda: boolean): Interes {
  return enAgenda || clicsTotales >= 2 ? "caliente" : "tibio";
}

/** Propiedades del correo enviado (RF-35). null si el contacto ya no debe cambiar. */
export function propiedadesEnvio(
  c: PropiedadesContacto,
  numero: number,
  ahora: Date,
): HubSpotProperties | null {
  if (!c.email) return null;
  const estado = c.iapro_email_estado ?? "";
  // Solo avanza a quien sigue activo (o recién entra con el correo 1): una confirmación tardía
  // nunca revive a quien agendó, terminó, se dio de baja, rebotó o se quejó.
  if (estado ? estado !== "activo" : numero !== 1) return null;
  if (entero(c.iapro_email_paso) >= numero) return null; // idempotente
  const props: HubSpotProperties = {
    email: c.email,
    iapro_email_secuencia: "s1",
    iapro_email_paso: String(numero),
    iapro_email_ultimo_envio: ahora.toISOString(),
    iapro_email_estado: numero >= TOTAL_CORREOS_S1 ? "terminado" : "activo",
  };
  if (numero === 1) {
    props.iapro_email_clics = "0";
    props.iapro_interes = "frio";
  }
  return props;
}

export const TIPOS_EVENTO = ["apertura", "clic", "rebote", "spam", "baja"] as const;
export type TipoEvento = (typeof TIPOS_EVENTO)[number];

/** Evento de Brevo → tipo de la app. Lo que no está aquí se ignora (entregas, rebotes blandos, aperturas por proxy). */
const EVENTOS_BREVO: Readonly<Record<string, TipoEvento>> = {
  opened: "apertura",
  unique_opened: "apertura",
  click: "clic",
  hard_bounce: "rebote",
  spam: "spam",
  unsubscribed: "baja",
};

export function tipoEventoBrevo(evento: string): TipoEvento | null {
  return EVENTOS_BREVO[evento] ?? null;
}

/** RN-12: un clic que no cuenta (filtro de seguridad, enlace de baja o de la política). */
export function clicNoCuenta(c: PropiedadesContacto, fecha: Date, enlace: string | undefined): boolean {
  if (enlace && /\/email\/baja|\/legal\//.test(enlace)) return true;
  const envio = aMs(c.iapro_email_ultimo_envio);
  return !Number.isNaN(envio) && fecha.getTime() - envio < CLIC_ROBOT_MS;
}

/** Propiedades que deja un evento de Brevo en el contacto (RF-36), o null si no cambia nada. */
export function propiedadesEvento(
  c: PropiedadesContacto,
  tipo: TipoEvento,
  fecha: Date,
  enlace: string | undefined,
): HubSpotProperties | null {
  if (!c.email || c.iapro_email_secuencia !== "s1") return null;
  const base = { email: c.email };

  switch (tipo) {
    case "apertura":
      return { ...base, iapro_email_ultima_apertura: fecha.toISOString() };
    case "clic": {
      if (clicNoCuenta(c, fecha, enlace)) return null;
      const clics = entero(c.iapro_email_clics) + 1;
      return {
        ...base,
        iapro_email_clics: String(clics),
        iapro_email_ultimo_clic: fecha.toISOString(),
        iapro_interes: interesTrasClic(clics, !!enlace && enlace.includes("/agendar")),
      };
    }
    case "rebote":
      return { ...base, iapro_email_estado: "rebote" };
    case "spam":
      return { ...base, iapro_email_estado: "queja", iapro_consentimiento_marketing: "false" };
    case "baja":
      return { ...base, iapro_email_estado: "baja", iapro_consentimiento_marketing: "false" };
  }
}

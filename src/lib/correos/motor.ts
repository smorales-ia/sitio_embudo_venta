/**
 * Reglas comunes de las secuencias de correo (Spec RF-61 · §2.7): las usan la S1 del Diagnóstico
 * (`secuencia-diagnostico.ts`) y la SE de la oferta `escritura` (`secuencia-escritura.ts`). Funciones puras sobre las
 * columnas de Supabase (`leads.correo_*`, `interes`), con el reloj inyectado: el horario hábil (RN-11), el interés y
 * su decaimiento (RN-12), el clic que no cuenta y el tipo de evento de Brevo (RF-36). Ninguna regla vive en n8n (RN-15).
 */

const MINUTO = 60_000;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;

export const INTERESES = ["frio", "tibio", "caliente"] as const;
export type Interes = (typeof INTERESES)[number];

/** RN-12: un clic que llega antes de esto desde el envío lo hizo un filtro de seguridad. */
export const CLIC_ROBOT_MS = 2 * MINUTO;

/** RN-12: un interés `caliente` baja a `tibio` a los 7 días sin clic, y `tibio` baja a `frio` a los 30. */
export const CALIENTE_DURA_MS = 7 * DIA;
export const TIBIO_DURA_MS = 30 * DIA;

/** Código (y etiqueta de Brevo) del correo `numero` de la S1 del Diagnóstico (RF-39, RF-61). */
export const codigoCorreoS1 = (numero: number) => `s1-e${numero}`;

/** Milisegundos de una fecha de Supabase (ISO 8601); NaN si no sirve. */
export const aMs = (valor: string | null | undefined): number => (valor ? Date.parse(valor) : Number.NaN);

/** El paso en que va la secuencia (`leads.correo_paso`); 0 si todavía no empezó. */
export const paso = (valor: number | null | undefined): number =>
  typeof valor === "number" && Number.isInteger(valor) && valor > 0 ? valor : 0;

/** Una cita en estos estados significa que la persona ya agendó: no entra a la secuencia o sale de ella (RN-14, RF-53). */
export const CITA_OCUPA: ReadonlySet<string> = new Set(["agendada", "hecha"]);

/** True si alguna de las `citas` del lead ocupa (`agendada` o `hecha`). */
export const yaAgendo = (citas: ReadonlyArray<{ estado?: string | null }> | null | undefined): boolean =>
  (citas ?? []).some((c) => CITA_OCUPA.has(c.estado ?? ""));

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

/** Interés después de que pasa el tiempo sin clics (RN-12); undefined si no cambia. Solo baja, nunca sube. */
export function interesDecaido(
  lead: { interes?: string | null; correo_ultimo_clic?: string | null },
  ahora: Date,
): "tibio" | "frio" | undefined {
  const actual = lead.interes;
  if (actual !== "caliente" && actual !== "tibio") return undefined;
  const ultimo = aMs(lead.correo_ultimo_clic);
  const sinClic = Number.isNaN(ultimo) ? Number.POSITIVE_INFINITY : ahora.getTime() - ultimo;
  if (sinClic > TIBIO_DURA_MS) return "frio";
  if (actual === "caliente" && sinClic > CALIENTE_DURA_MS) return "tibio";
  return undefined;
}

/** Interés después de un clic válido (RN-12): `caliente` si fue en un enlace que calienta o ya suma 2 clics. */
export function interesTrasClic(clicsTotales: number, enAgenda: boolean): Interes {
  return enAgenda || clicsTotales >= 2 ? "caliente" : "tibio";
}

/** RN-12: un clic que no cuenta (filtro de seguridad, enlace de baja o de la política). */
export function clicNoCuenta(
  lead: { correo_ultimo_envio?: string | null },
  fecha: Date,
  enlace: string | undefined,
): boolean {
  if (enlace && /\/email\/baja|\/legal\//.test(enlace)) return true;
  const envio = aMs(lead.correo_ultimo_envio);
  return !Number.isNaN(envio) && fecha.getTime() - envio < CLIC_ROBOT_MS;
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

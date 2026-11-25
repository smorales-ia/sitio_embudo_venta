/** Utilidades del widget de Calendly (paso de agenda). */
import type { Utm } from "@/lib/lead";
import { utmToParams } from "@/lib/utm";

export const CALENDLY_SCRIPT_SRC = "https://assets.calendly.com/assets/external/widget.js";

/** URL del evento con nombre, email y UTM precargados. */
export function buildCalendlyUrl(
  base: string,
  datos: { nombre?: string; email?: string; utm?: Utm | null },
): string {
  const url = new URL(base);
  if (datos.nombre) url.searchParams.set("name", datos.nombre);
  if (datos.email) url.searchParams.set("email", datos.email);
  for (const [clave, valor] of Object.entries(utmToParams(datos.utm))) {
    url.searchParams.set(clave, valor);
  }
  return url.toString();
}

/** True si el origen es calendly.com o un subdominio (https). */
export function esOrigenCalendly(origin: string): boolean {
  try {
    const { protocol, hostname } = new URL(origin);
    return protocol === "https:" && (hostname === "calendly.com" || hostname.endsWith(".calendly.com"));
  } catch {
    return false;
  }
}

/** True si el mensaje de window es la confirmación de una reserva en Calendly. */
export function esReservaCalendly(evento: { origin: string; data: unknown }): boolean {
  if (!esOrigenCalendly(evento.origin)) return false;
  const data = evento.data;
  return (
    typeof data === "object" &&
    data !== null &&
    (data as { event?: unknown }).event === "calendly.event_scheduled"
  );
}

/** URL válida de Calendly (https://calendly.com/...). */
export function esUrlCalendlyValida(valor: string | undefined): valor is string {
  if (!valor) return false;
  try {
    return esOrigenCalendly(new URL(valor).origin);
  } catch {
    return false;
  }
}

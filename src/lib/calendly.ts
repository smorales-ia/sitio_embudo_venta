/** Utilidades del widget de Calendly (paso de agenda). */
import { pasoAgenda } from "@/content/landing";
import { flujoDe } from "@/lib/embudo";
import type { Oferta, Utm } from "@/lib/lead";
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

/** Enlaces de Calendly de cada oferta (ya resueltos entre la variable NEXT_PUBLIC_* y `publico.ts`). */
export interface UrlsAgenda {
  diagnostico?: string;
  escritura?: string;
}

/** Lo que muestra el paso de agenda: el enlace válido de la oferta (o `null`) y su título y texto. */
export interface AgendaOferta {
  url: string | null;
  titulo: string;
  texto: string;
  /** Textos del aviso «en configuración» (RF-07) de la oferta. */
  sinConfigurarTitulo: string;
  sinConfigurarTexto: string;
}

/**
 * Agenda de la oferta (Spec RF-47): `escritura` usa solo su propio enlace, nunca el del Diagnóstico; sin enlace
 * válido, `url` es `null` y el paso muestra «La agenda está en configuración» (RF-07). Sin oferta, lo de siempre.
 */
/** Página de gracias tras reservar (Spec RF-08, RF-49): `escritura` va a la suya; sin oferta, la del Diagnóstico. */
export function rutaGracias(oferta?: Oferta): string {
  return oferta === "escritura" ? "/escritura/gracias" : "/gracias";
}

export function agendaDeOferta(oferta: Oferta | undefined, urls: UrlsAgenda): AgendaOferta {
  const enlace = oferta === "escritura" ? urls.escritura : urls.diagnostico;
  const { titulo, texto, sinConfigurarTitulo, sinConfigurarTexto } = flujoDe(oferta).agenda;
  return {
    url: esUrlCalendlyValida(enlace) ? enlace : null,
    titulo,
    texto,
    sinConfigurarTitulo: sinConfigurarTitulo ?? pasoAgenda.sinConfigurarTitulo,
    sinConfigurarTexto: sinConfigurarTexto ?? pasoAgenda.sinConfigurarTexto,
  };
}

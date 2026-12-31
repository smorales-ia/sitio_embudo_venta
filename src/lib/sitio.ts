/**
 * Enlaces del sitio iapro.cl (Home y /documentos, RF-01 y RF-40; /escritura, RF-45).
 * Todo botón de agendar lleva al embudo de su oferta con los UTM de la visita; si la visita no trae, con los del sitio
 * (docs/contenido/sitio-iapro-v3.md, «Decisiones del equipo»). Solo pasan los utm_*: nunca otro parámetro.
 */
import type { Utm } from "@/lib/lead";
import { parseUtm, utmToParams } from "@/lib/utm";

export type PaginaSitio = "home" | "documentos" | "escritura";

/** Rutas que usan el encabezado con menú y el footer del sitio; el resto (el embudo) queda como estaba. */
export const RUTAS_SITIO: readonly string[] = ["/", "/documentos", "/escritura"];

/** Embudo al que lleva el botón de agendar de cada página: la oferta `escritura` tiene el suyo (Spec RF-45). */
const EMBUDO: Record<PaginaSitio, string> = {
  home: "/empezar",
  documentos: "/empezar",
  escritura: "/escritura/empezar",
};

export function utmSitio(pagina: PaginaSitio): Utm {
  return { source: "sitio_web", medium: "referral", content: pagina };
}

export function enlaceAgendar(search: string, pagina: PaginaSitio): string {
  const utm = parseUtm(search) ?? utmSitio(pagina);
  return `${EMBUDO[pagina]}?${new URLSearchParams(utmToParams(utm)).toString()}`;
}

export function esRutaDelSitio(pathname: string | null | undefined): boolean {
  return RUTAS_SITIO.includes((pathname ?? "").replace(/(.)\/+$/, "$1"));
}

/**
 * A dónde lleva el wordmark «iapro» del encabezado del embudo: en `/escritura/*`, a `/escritura`; en el resto, a
 * `/empezar` (Spec §6.1, «El logo lleva a la oferta en que estás»). `/escrituras` no es la oferta `escritura`.
 */
export function inicioDeLaOferta(pathname: string | null | undefined): string {
  const ruta = (pathname ?? "").replace(/(.)\/+$/, "$1");
  return ruta === "/escritura" || ruta.startsWith("/escritura/") ? "/escritura" : "/empezar";
}

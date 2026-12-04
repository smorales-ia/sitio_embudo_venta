/**
 * Enlaces del sitio iapro.cl (Home y /documentos, RF-01 y RF-40).
 * Todo botón de agendar lleva a /empezar con los UTM de la visita; si la visita no trae, con los del sitio
 * (docs/contenido/sitio-iapro-v3.md, «Decisiones del equipo»). Solo pasan los utm_*: nunca otro parámetro.
 */
import type { Utm } from "@/lib/lead";
import { parseUtm, utmToParams } from "@/lib/utm";

export type PaginaSitio = "home" | "documentos";

/** Rutas que usan el encabezado con menú y el footer del sitio; el resto (el embudo) queda como estaba. */
export const RUTAS_SITIO: readonly string[] = ["/", "/documentos"];

export function utmSitio(pagina: PaginaSitio): Utm {
  return { source: "sitio_web", medium: "referral", content: pagina };
}

export function enlaceAgendar(search: string, pagina: PaginaSitio): string {
  const utm = parseUtm(search) ?? utmSitio(pagina);
  return `/empezar?${new URLSearchParams(utmToParams(utm)).toString()}`;
}

export function esRutaDelSitio(pathname: string | null | undefined): boolean {
  return RUTAS_SITIO.includes((pathname ?? "").replace(/(.)\/+$/, "$1"));
}

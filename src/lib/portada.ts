/**
 * Enlace del botón de la portada (RF-01): lleva a /empezar con los UTM de la visita.
 * Si la visita no trae UTM, usa los del enlace «Banner del sitio web» de
 * docs/contenido/perfil-instagram.md (tabla de enlaces). Solo pasan los utm_*: nunca otro parámetro.
 */
import type { Utm } from "@/lib/lead";
import { parseUtm, utmToParams } from "@/lib/utm";

export const UTM_PORTADA: Utm = { source: "sitio_web", medium: "referral", content: "banner" };

export function enlaceDiagnostico(search: string): string {
  const utm = parseUtm(search) ?? UTM_PORTADA;
  return `/empezar?${new URLSearchParams(utmToParams(utm)).toString()}`;
}

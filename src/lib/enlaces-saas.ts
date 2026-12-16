/**
 * Enlaces de entrada al SaaS de la oferta `escritura` (Spec RF-54, diseño docs/embudo-escritura/01-diseno-construccion.md §9.1).
 * `<saasEscrituraUrl>/crear-cuenta?origen=embudo&utm_*`. Aquí solo el caso de una visita anónima (la landing, Spec
 * RF-45): va sin `l`. Solo pasan los utm_* de la visita (o los del sitio): nunca otro parámetro ni un dato personal.
 */
import { publico } from "@/config/publico";
import { utmSitio } from "@/lib/sitio";
import { parseUtm, utmToParams } from "@/lib/utm";

/** Se escribe así para que Next la fije al compilar (también en el navegador). */
const SAAS_ESCRITURA_ENV = process.env.NEXT_PUBLIC_SAAS_ESCRITURA_URL;

/** URL del SaaS sin «/» final: la variable pública con valor manda; si no, la de publico.ts. */
export function urlSaasEscritura(env: string | undefined): string {
  return (env?.trim() || publico.saasEscrituraUrl).replace(/\/+$/, "");
}

/** URL del SaaS ya resuelta (variable pública con prioridad, Spec RF-54): la usan quienes no leen variables, como el descarte. */
export const SAAS_ESCRITURA_URL = urlSaasEscritura(SAAS_ESCRITURA_ENV);

/** «Probar gratis 14 días» de una visita anónima: sin `l`, con los UTM de la visita o los del sitio. */
export function enlacePruebaEscritura(search: string, base: string | undefined = SAAS_ESCRITURA_ENV): string {
  const utm = parseUtm(search) ?? utmSitio("escritura");
  const params = new URLSearchParams({ origen: "embudo", ...utmToParams(utm) });
  return `${urlSaasEscritura(base)}/crear-cuenta?${params.toString()}`;
}

/** «Ver planes y precios»: la página /precios del SaaS. */
export function enlacePreciosEscritura(base: string | undefined = SAAS_ESCRITURA_ENV): string {
  return `${urlSaasEscritura(base)}/precios`;
}

/**
 * Enlaces de entrada al SaaS de la oferta `escritura` (Spec RF-54, diseño docs/embudo-escritura/01-diseno-construccion.md §9.1).
 * `<saasEscrituraUrl>/crear-cuenta?origen=embudo[&l=<token>]&utm_*`. Nunca otro parámetro ni un dato personal.
 * - `enlaceEntradaSaas`: el enlace general. `l` es el token `<id del lead>.<firma>` con el uso «saas» (RN-13), que
 *   firma el **servidor** (los correos SE) y llega aquí ya armado: este archivo lo importa el navegador, así que no
 *   firma ni lee el secreto. Un valor sin forma de token (un email, un nombre, vacío) se omite: sin lead, sin `l`.
 * - `enlacePruebaEscritura`: la visita anónima de la landing (Spec RF-45), sin `l`, con los UTM de la visita o los del
 *   sitio.
 */
import { publico } from "@/config/publico";
import type { Utm } from "@/lib/lead";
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

/** La forma que acepta `leerToken` (`src/lib/email/token.ts`): id numérico o uuid, punto y firma base64url. */
const FORMA_TOKEN =
  /^(?:\d{1,20}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.[A-Za-z0-9_-]{16,32}$/i;

/**
 * Enlace de entrada al SaaS (Spec RF-54): `origen=embudo`, el token `l` si tiene forma de token y los utm_* que traiga
 * `utm`, en ese orden.
 */
export function enlaceEntradaSaas(
  entrada: { utm: Utm | null; token?: string | null },
  base: string | undefined = SAAS_ESCRITURA_ENV,
): string {
  const token = entrada.token?.trim();
  const params = new URLSearchParams({ origen: "embudo" });
  if (token && FORMA_TOKEN.test(token)) params.set("l", token);
  for (const [clave, valor] of Object.entries(utmToParams(entrada.utm))) params.set(clave, valor);
  return `${urlSaasEscritura(base)}/crear-cuenta?${params.toString()}`;
}

/** «Probar gratis 14 días» de una visita anónima: sin `l`, con los UTM de la visita o los del sitio. */
export function enlacePruebaEscritura(search: string, base: string | undefined = SAAS_ESCRITURA_ENV): string {
  return enlaceEntradaSaas({ utm: parseUtm(search) ?? utmSitio("escritura") }, base);
}

/** «Ver planes y precios»: la página /precios del SaaS. */
export function enlacePreciosEscritura(base: string | undefined = SAAS_ESCRITURA_ENV): string {
  return `${urlSaasEscritura(base)}/precios`;
}

/**
 * Token de los enlaces de los correos (Spec RN-13): `<id de HubSpot>.<firma>`.
 * No lleva datos personales: solo el ID del contacto y una firma HMAC-SHA256 que depende
 * del uso («agendar» o «baja»), así un token de un uso no sirve para el otro.
 * La clave se deriva de `N8N_HMAC_SECRET`: no hace falta otro secreto.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const USOS_TOKEN = ["agendar", "baja"] as const;
export type UsoToken = (typeof USOS_TOKEN)[number];

const ETIQUETA_CLAVE = "iapro-email-token-v1";
/** Bytes de la firma (128 bits), en base64url. */
const BYTES_FIRMA = 16;

function clave(secreto: string): Buffer {
  return createHmac("sha256", secreto).update(ETIQUETA_CLAVE).digest();
}

function firma(id: string, uso: UsoToken, secreto: string): Buffer {
  return createHmac("sha256", clave(secreto)).update(`${uso}:${id}`).digest().subarray(0, BYTES_FIRMA);
}

/** Arma el token de un contacto para un uso. */
export function firmarToken(id: string, uso: UsoToken, secreto: string): string {
  if (!/^\d+$/.test(id)) throw new Error("El ID de HubSpot debe ser numérico");
  return `${id}.${firma(id, uso, secreto).toString("base64url")}`;
}

/** Devuelve el ID del contacto si el token es válido para ese uso; si no, null. */
export function leerToken(token: string | null | undefined, uso: UsoToken, secreto: string): string | null {
  if (!token) return null;
  const partes = /^(\d{1,20})\.([A-Za-z0-9_-]{16,32})$/.exec(token.trim());
  if (!partes) return null;
  const [, id, recibidaTexto] = partes;
  const recibida = Buffer.from(recibidaTexto, "base64url");
  const esperada = firma(id, uso, secreto);
  if (recibida.length !== esperada.length || !timingSafeEqual(recibida, esperada)) return null;
  return id;
}

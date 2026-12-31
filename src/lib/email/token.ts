/**
 * Token de los enlaces de los correos (Spec RN-13): `<id>.<firma>`.
 * No lleva datos personales: solo el ID y una firma HMAC-SHA256 que depende
 * del uso («agendar», «baja», «saas» o «asistencia»), así un token de un uso no sirve para otro.
 * «saas» es el `l` del enlace de entrada al SaaS de la oferta `escritura` (Spec RF-54): lo firma el servidor y
 * `src/lib/enlaces-saas.ts` lo recibe ya armado.
 * «asistencia» es el `t` de los dos botones del aviso al dueño (Spec RF-63): firma el uuid del lead y solo sirve para
 * marcar si llegó a la reunión, nunca para dar de baja ni para agendar.
 * El id es el del contacto de HubSpot (numérico, secuencia S1 · §2.6) o el uuid del lead de Supabase
 * (secuencia SE de la oferta `escritura`, cuyo estado vive solo en Supabase · Spec RF-53).
 * La clave se deriva de `N8N_HMAC_SECRET`: no hace falta otro secreto.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const USOS_TOKEN = ["agendar", "baja", "saas", "asistencia"] as const;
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

/** Un ID de contacto de HubSpot (numérico) o un uuid de un lead de Supabase: nada más entra al token. */
const ID = /^(?:\d{1,20}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

/** Arma el token de un contacto o de un lead para un uso. */
export function firmarToken(id: string, uso: UsoToken, secreto: string): string {
  if (!ID.test(id)) throw new Error("El ID debe ser numérico o un uuid");
  return `${id}.${firma(id, uso, secreto).toString("base64url")}`;
}

/** Devuelve el ID del contacto o del lead si el token es válido para ese uso; si no, null. */
export function leerToken(token: string | null | undefined, uso: UsoToken, secreto: string): string | null {
  if (!token) return null;
  const partes =
    /^(\d{1,20}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.([A-Za-z0-9_-]{16,32})$/i.exec(
      token.trim(),
    );
  if (!partes) return null;
  const [, id, recibidaTexto] = partes;
  const recibida = Buffer.from(recibidaTexto, "base64url");
  const esperada = firma(id, uso, secreto);
  if (recibida.length !== esperada.length || !timingSafeEqual(recibida, esperada)) return null;
  return id;
}

/**
 * Verificación de firmas HMAC-SHA256 con el formato `t=<unix>,v1=<hex>` (Calendly y n8n).
 * Se firma `<t>.<cuerpo crudo>` con el secreto compartido; el cuerpo vacío firma `<t>.`.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

/** Lo que devuelve la lógica de una ruta firmada; el Route Handler solo lo transforma en `Response`. */
export interface RespuestaRuta {
  status: number;
  body: Record<string, unknown>;
}

/** Tolerancia de la marca de tiempo, en segundos (3 minutos). */
export const TOLERANCIA_FIRMA_S = 180;

/** Separa el encabezado en `t` y las firmas `v1`. Devuelve null si está mal formado. */
function leerEncabezado(encabezado: string): { t: number; v1: string[] } | null {
  let t: number | undefined;
  const v1: string[] = [];
  for (const parte of encabezado.split(",")) {
    const i = parte.indexOf("=");
    if (i < 0) continue;
    const clave = parte.slice(0, i).trim();
    const valor = parte.slice(i + 1).trim();
    if (clave === "t" && /^\d+$/.test(valor)) t = Number(valor);
    else if (clave === "v1" && valor) v1.push(valor);
  }
  if (t === undefined || v1.length === 0) return null;
  return { t, v1 };
}

/**
 * True si la firma calza con el cuerpo crudo y el secreto, y su marca de tiempo está a
 * no más de `toleranciaS` segundos de `ahora` (por defecto, los 180 s compartidos de Calendly y n8n;
 * la conversión del SaaS pide 300 s, Spec RF-55). La comparación es en tiempo constante.
 */
export function verificarFirma(opciones: {
  cuerpo: string;
  firma: string | null | undefined;
  secreto: string;
  ahora: Date;
  toleranciaS?: number;
}): boolean {
  if (!opciones.firma) return false;
  const leido = leerEncabezado(opciones.firma);
  if (!leido) return false;

  const tolerancia = opciones.toleranciaS ?? TOLERANCIA_FIRMA_S;
  const ahoraS = Math.floor(opciones.ahora.getTime() / 1000);
  if (Math.abs(ahoraS - leido.t) > tolerancia) return false;

  const esperado = createHmac("sha256", opciones.secreto)
    .update(`${leido.t}.${opciones.cuerpo}`)
    .digest();

  return leido.v1.some((hex) => {
    if (!/^[0-9a-f]+$/i.test(hex)) return false;
    const recibido = Buffer.from(hex, "hex");
    return recibido.length === esperado.length && timingSafeEqual(recibido, esperado);
  });
}

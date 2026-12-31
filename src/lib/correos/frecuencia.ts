/**
 * Frecuencia máxima de los correos de marketing (Spec RN-25 · §2.7): una persona recibe a lo más un correo de
 * marketing cada 2 días, sumando todas las secuencias y las dos ofertas. Una persona es una fila de `leads` por email,
 * así que su `correo_ultimo_envio` ya suma la S1 del Diagnóstico y la SE de `escritura`; una secuencia que guarde su
 * envío en otra columna (el boletín, `boletin_ultimo_envio`) suma esa fecha a la lista.
 *
 * Los recordatorios de la cita (§2.4) y los avisos de la demo (`aviso_cita`) son mensajes de servicio (RN-08): no
 * cuentan y esta regla nunca los atrasa. Solo suma una espera: los mínimos de RN-10 y RF-53 y el horario hábil de
 * RN-11 siguen decidiendo igual. Función pura, con el reloj inyectado.
 */
import { aMs } from "@/lib/correos/motor";

/** RN-25: 2 días corridos (48 horas) entre dos correos de marketing a la misma persona. */
export const MINIMO_ENTRE_MARKETING_MS = 2 * 24 * 3_600_000;

/**
 * True si ya pasaron 2 días desde el envío de marketing más reciente de la persona (el borde exacto vale). Una fecha
 * nula o que no se puede leer se ignora; sin ninguna fecha válida, puede recibir.
 */
export function puedeRecibirMarketing(envios: ReadonlyArray<string | null | undefined>, ahora: Date): boolean {
  const validos = envios.map(aMs).filter((ms) => !Number.isNaN(ms));
  if (validos.length === 0) return true;
  return ahora.getTime() - Math.max(...validos) >= MINIMO_ENTRE_MARKETING_MS;
}

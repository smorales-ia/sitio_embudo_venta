/**
 * Interfaz de la agenda (Spec RF-43, diseño docs/embudo-escritura/01-diseno-construccion.md §5).
 * Solo servidor; la herramienta se elige con AGENDA_PROVEEDOR (ver elegir.ts).
 */
import type { Utm } from "@/lib/lead";

/** Una cita tal como queda en la tabla `citas` (diseño §4.2). */
export interface Cita {
  oferta: string;
  proveedor: string;
  idExterno: string;
  inicio: string;
  estado: "agendada" | "cancelada" | "hecha";
  enlace?: string;
  reprogramar?: string;
  reservadaEn?: string;
}

export interface ProveedorAgenda {
  /** Enlace de reserva de la oferta con los datos precargados (como `src/lib/calendly.ts` para el Diagnóstico). */
  urlReserva(oferta: string, prefill: { nombre?: string; email?: string; utm?: Utm | null }): string;
  /** Lee el aviso de la herramienta ya verificado; `null` si no es una cita que la app use. */
  leerEvento(webhook: unknown): Cita | null;
}

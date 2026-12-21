/**
 * Orden de las etapas de venta de la oferta `escritura` (Spec §6.5 · RN-18), en un solo lugar.
 *
 * Las etapas solo avanzan en línea (`lead` → `calificado` → `demo_agendada` → `demo_hecha` → `prueba` → `cliente`);
 * la app nunca retrocede una etapa que el responsable movió a mano en el CRM, `perdido` queda fuera de la línea y lo
 * pone el responsable o una conversión del SaaS (RF-55), y la única vuelta atrás automática es la cancelación de la
 * demo (RF-47: `demo_agendada` → `calificado`).
 *
 * Lógica pura: sin red, sin variables del servidor y sin datos personales. La usan el webhook de Calendly (RF-47) y la
 * ruta que recibe las etapas del CRM (RF-52); la lista de valores válidos no se repite aquí, se importa del modelo.
 */
import { ETAPAS_VENTA, type EtapaVenta } from "@/lib/proveedores/crm";

/** Las seis etapas en línea, en orden de avance. `perdido` no está: no es parte de la cadena (RN-18). */
export const ORDEN_ETAPAS = [
  "lead",
  "calificado",
  "demo_agendada",
  "demo_hecha",
  "prueba",
  "cliente",
] as const satisfies readonly EtapaVenta[];

/** Quién propone el cambio de etapa: la app sola, el responsable en el CRM (RF-52) o el SaaS (RF-55). */
export type OrigenEtapa = "app" | "crm" | "conversion";

/** Orígenes que mandan sobre `perdido`: el responsable en el CRM y la conversión del SaaS (RN-18). */
const ORIGENES_CON_PERDIDO: readonly OrigenEtapa[] = ["crm", "conversion"];

const esEtapa = (valor: unknown): valor is EtapaVenta =>
  typeof valor === "string" && (ETAPAS_VENTA as readonly string[]).includes(valor);

/** Posición en la línea del embudo; `null` (sin etapa todavía) va antes de `lead` y lo de fuera de la línea, `-1`. */
const posicion = (etapa: EtapaVenta | null): number =>
  etapa === null ? -1 : (ORDEN_ETAPAS as readonly string[]).indexOf(etapa);

/**
 * `true` solo si `nueva` está más adelante que `actual` en la línea del embudo. Sin etapa todavía (`null`) cuenta como
 * antes de `lead`. La misma etapa, una anterior o cualquier par que incluya `perdido` no son avance.
 */
export function esAvance(actual: EtapaVenta | null, nueva: EtapaVenta): boolean {
  if (nueva === "perdido" || actual === "perdido") return false;
  if (!esEtapa(nueva)) return false;
  if (actual !== null && !esEtapa(actual)) return false;
  const i = posicion(actual);
  const j = posicion(nueva);
  if (j < 0 || (actual !== null && i < 0)) return false;
  return j > i;
}

/**
 * La etapa que hay que escribir, o `null` si no se escribe nada. Aplica los avances, descarta los retrocesos y la
 * repetición de la misma etapa, deja `perdido` (y la salida de `perdido`) solo en manos del CRM o de la conversión, y
 * devuelve `null` sin lanzar ante un valor que no es una etapa (RN-16: un dato raro no rompe a quien la llama).
 */
export function etapaAAplicar(
  actual: EtapaVenta | null,
  propuesta: EtapaVenta,
  origen: OrigenEtapa,
): EtapaVenta | null {
  if (!esEtapa(propuesta)) return null;
  if (actual !== null && !esEtapa(actual)) return null;
  if (actual === propuesta) return null;
  const mandaSobrePerdido = ORIGENES_CON_PERDIDO.includes(origen);
  if (propuesta === "perdido") return mandaSobrePerdido ? propuesta : null;
  if (actual === "perdido") return mandaSobrePerdido ? propuesta : null;
  return esAvance(actual, propuesta) ? propuesta : null;
}

/**
 * La etapa que deja una demo cancelada: `calificado` solo si la cita estaba agendada (RF-47). En cualquier otra etapa
 * no se toca nada: es la única vuelta atrás automática de todo el embudo.
 */
export function etapaTrasCancelarDemo(actual: EtapaVenta | null): EtapaVenta | null {
  return actual === "demo_agendada" ? "calificado" : null;
}

/**
 * Fragmento de consulta de PostgREST que repite la condición de RN-18 en la base: el `PATCH` solo toca al lead que
 * sigue en una etapa anterior a `nueva`, así que nunca retrocede una etapa que cambió entre la lectura y la escritura.
 * Para `perdido` basta con que el lead no esté ya `perdido`.
 */
export function filtroEtapasAnteriores(nueva: EtapaVenta): string {
  if (nueva === "perdido") return "etapa_venta=not.eq.perdido";
  const i = posicion(nueva);
  // `lead` (y cualquier valor fuera de la línea) solo avanza desde «sin etapa todavía».
  if (i <= 0) return "etapa_venta=is.null";
  return `or=(etapa_venta.is.null,etapa_venta.in.(${ORDEN_ETAPAS.slice(0, i).join(",")}))`;
}

/** Fragmento de consulta de PostgREST para escribir solo si el lead sigue exactamente en esa etapa. */
export function filtroEtapaExacta(etapa: EtapaVenta): string {
  return `etapa_venta=eq.${etapa}`;
}

/**
 * El fragmento que acompaña al `PATCH` de la etapa que `etapaAAplicar` ya aprobó, mirando también de dónde sale el
 * lead: desde `perdido` solo el responsable (o una conversión) lo mueve, y `filtroEtapasAnteriores` no lo deja pasar
 * porque `perdido` está fuera de la línea del embudo. Así la condición de la base dice lo mismo que la regla y un
 * avance aprobado nunca se pierde sin que nadie se entere.
 */
export function filtroEtapaAplicable(actual: EtapaVenta | null, nueva: EtapaVenta): string {
  if (actual === "perdido") return filtroEtapaExacta("perdido");
  return filtroEtapasAnteriores(nueva);
}

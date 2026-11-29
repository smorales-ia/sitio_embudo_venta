/**
 * Recorrido del embudo en /empezar (lógica pura, sin React).
 *
 * contacto → 4 preguntas → celular (solo quien califica, Spec RF-24) → agenda.
 * Quien es descartado va a su pantalla de descarte sin pasar por el celular.
 */
import type { Resultado } from "@/lib/calificacion";
import type { LeadInput } from "@/lib/lead";

export const PREGUNTAS = ["rol", "tamano", "proceso", "plazo"] as const;
export type ClavePregunta = (typeof PREGUNTAS)[number];

/** Pantallas con barra de progreso, en orden ("Paso n de 7"). */
export const SECUENCIA = ["contacto", ...PREGUNTAS, "celular", "agenda"] as const;
export type PasoSecuencia = (typeof SECUENCIA)[number];

export type PasoDescarte = Exclude<Resultado, "califica">;
export type Paso = PasoSecuencia | PasoDescarte;

/** Pantalla que sigue a la pregunta de plazo: el celular si califica; si no, su descarte. */
export function pasoTrasPlazo(resultado: Resultado): "celular" | PasoDescarte {
  return resultado === "califica" ? "celular" : resultado;
}

/**
 * 4.ª llamada a POST /api/lead (Spec RF-15 y RF-24): solo el email (llave del upsert),
 * el paso y el celular ya validado. No reenvía respuestas, calificación ni datos de contacto.
 */
export function leadDelCelular(
  email: string,
  telefono: string,
): { email: string; paso: "agenda"; telefono: string } & LeadInput {
  return { email, paso: "agenda", telefono };
}

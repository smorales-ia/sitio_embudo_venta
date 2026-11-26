/**
 * Reglas de descarte del Peldaño 1 (docs/decisiones-equipo.md).
 *
 * - "no es para ti": rol = estudiante. Tiene prioridad sobre "todavía no".
 * - "todavía no es el momento": tamaño = "Solo yo" o plazo = "Solo estoy explorando".
 * - En cualquier otro caso, califica y pasa a la agenda.
 */
import type { Calificacion, PasoEmbudo, Respuestas } from "@/lib/lead";

export type Resultado = Exclude<Calificacion, "pendiente">;

export function calificar(respuestas: Respuestas): Resultado {
  if (respuestas.rol === "estudiante") return "no_es_para_ti";
  if (respuestas.tamano === "1" || respuestas.plazo === "explorando") return "no_es_momento";
  return "califica";
}

/**
 * Paso del embudo que se registra en HubSpot al terminar las preguntas.
 * Quien califica llega a la agenda; quien es descartado se queda en "preguntas"
 * (el motivo queda en iapro_calificacion).
 */
export function pasoTrasPreguntas(resultado: Resultado): PasoEmbudo {
  return resultado === "califica" ? "agenda" : "preguntas";
}

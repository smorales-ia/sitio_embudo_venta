/**
 * Calificación y descarte de la oferta `escritura` (Spec RN-17, diseño docs/embudo-escritura/01-diseno-construccion.md
 * §12.3 y §12.4). Lógica pura que corre en el navegador: no importa nada del servidor ni lee variables; la URL del SaaS
 * la resuelve quien llama.
 *
 * - "no es para ti": rol = otro (gana sobre todo) o mutuarias = no.
 * - "todavía no es el momento": operaciones = ninguna o plazo = explorando.
 * - En cualquier otro caso, califica y pasa a la agenda de la demo.
 *
 * El descartado igual se registra con `paso = preguntas` y su motivo (`pasoTrasPreguntas` de calificacion.ts).
 */
import { descarte } from "@/content/escritura";
import type { Resultado } from "@/lib/calificacion";
import type { RespuestasEscritura } from "@/lib/lead";

export function calificarEscritura(respuestas: RespuestasEscritura): Resultado {
  if (respuestas.rol === "otro") return "no_es_para_ti";
  if (respuestas.mutuarias === "no") return "no_es_para_ti";
  if (respuestas.operaciones === "ninguna" || respuestas.plazo === "explorando") return "no_es_momento";
  return "califica";
}

/** Props de `DiscardScreen` para un descarte de la oferta. */
export interface DescarteEscritura {
  titulo: string;
  texto: string;
  boton: string;
  href: string;
}

/**
 * Pantalla de descarte: «no es para ti» lleva a los videos y «todavía no es el momento» a la prueba gratis del SaaS
 * (`<saasUrl>/crear-cuenta`, Spec RF-54). Ninguna lleva a Instagram.
 */
export function descarteEscritura(
  resultado: Exclude<Resultado, "califica">,
  saasUrl: string,
): DescarteEscritura {
  if (resultado === "no_es_para_ti") {
    return { ...descarte.noEsParaTi, href: "/escritura/videos" };
  }
  return { ...descarte.noEsMomento, href: `${saasUrl.replace(/\/+$/, "")}/crear-cuenta` };
}

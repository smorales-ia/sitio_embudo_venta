/**
 * Calificación y descarte de la oferta `escritura` (Spec RN-17, diseño docs/embudo-escritura/01-diseno-construccion.md
 * §12.3 y §12.4). Lógica pura que corre en el navegador: no importa nada del servidor; `descarteEscritura` recibe la
 * URL del SaaS de quien llama.
 *
 * - "no es para ti": rol = otro (gana sobre todo) o mutuarias = no.
 * - "todavía no es el momento": operaciones = ninguna o plazo = explorando.
 * - En cualquier otro caso, califica y pasa a la agenda de la demo.
 *
 * El descartado igual se registra con `paso = preguntas` y su motivo (`pasoTrasPreguntas` de calificacion.ts).
 *
 * `flujoEscritura` (Spec RF-46) junta textos, preguntas, calificación y descarte para el `Funnel` de
 * /escritura/empezar, con la URL del SaaS ya resuelta en `src/lib/enlaces-saas.ts` (la variable pública
 * `NEXT_PUBLIC_SAAS_ESCRITURA_URL` manda, Spec RF-54; este archivo no lee variables: RN-17).
 */
import { descarte, flujo, preguntas } from "@/content/escritura";
import type { Resultado } from "@/lib/calificacion";
import type { FlujoOferta } from "@/lib/embudo";
import { enlaceEntradaSaas, SAAS_ESCRITURA_URL } from "@/lib/enlaces-saas";
import type { RespuestasEscritura } from "@/lib/lead";
import { utmSitio } from "@/lib/sitio";

/** Orden de las 4 preguntas de la oferta (diseño §12.3). */
export const PREGUNTAS_ESCRITURA = ["rol", "operaciones", "mutuarias", "plazo"] as const;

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
 * con el enlace de entrada de RF-54, sin `l` (sin lead a mano en el navegador) y con los UTM del sitio y
 * `utm_content=escritura-descarte` (Respuestas de Sergio RF-54 · P1 y P2). Ninguna lleva a Instagram.
 */
export function descarteEscritura(
  resultado: Exclude<Resultado, "califica">,
  saasUrl: string,
): DescarteEscritura {
  if (resultado === "no_es_para_ti") {
    return { ...descarte.noEsParaTi, href: "/escritura/videos" };
  }
  const utm = { ...utmSitio("escritura"), content: "escritura-descarte" };
  return { ...descarte.noEsMomento, href: enlaceEntradaSaas({ utm }, saasUrl) };
}

/** Flujo por pasos de la oferta `escritura` (Spec RF-46): lo elige `flujoDe("escritura")`. */
export const flujoEscritura: FlujoOferta = {
  oferta: "escritura",
  encabezado: flujo.encabezado,
  etiquetaEmpresa: flujo.etiquetaEmpresa,
  preguntas: PREGUNTAS_ESCRITURA.map((id) => preguntas[id]),
  calificar: calificarEscritura,
  descarte: {
    noEsParaTi: descarteEscritura("no_es_para_ti", SAAS_ESCRITURA_URL),
    noEsMomento: descarteEscritura("no_es_momento", SAAS_ESCRITURA_URL),
  },
  agenda: flujo.agenda,
};

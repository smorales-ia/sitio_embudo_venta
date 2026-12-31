/**
 * Lo que muestra /escritura/gracias (Spec RF-49): los pasos, la sección del video «Cómo funciona» solo con un ID
 * válido y el botón de la prueba gratis solo con la URL del SaaS (vacío = oculto). Lógica pura, sin process.env:
 * la página le pasa los valores ya resueltos. El botón usa el enlace de entrada al SaaS de RF-54, sin `l` y con los UTM
 * del sitio y `utm_content=escritura-gracias` (Respuestas de Sergio RF-54 · P1 y P2).
 */
import { gracias } from "@/content/escritura";
import { enlaceEntradaSaas } from "@/lib/enlaces-saas";
import { utmSitio } from "@/lib/sitio";

/** UTM del botón de prueba gratis de /escritura/gracias. */
const UTM_GRACIAS = { ...utmSitio("escritura"), content: "escritura-gracias" };

/** ID de YouTube: 11 caracteres `[A-Za-z0-9_-]` (igual que /gracias, Spec RF-10). */
export function esIdYoutube(id: string | undefined): id is string {
  return typeof id === "string" && /^[A-Za-z0-9_-]{11}$/.test(id);
}

/** Iframe del video, sin cookies de YouTube; se carga solo tras el clic en la fachada (Spec RN-22). */
export function urlEmbedYoutube(id: string): string {
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=1`;
}

export interface VideoGracias {
  id: string;
  titulo: string;
  boton: string;
  embed: string;
}

export interface Gracias {
  pasos: readonly string[];
  video: VideoGracias | null;
  prueba: { texto: string; href: string } | null;
}

export function armarGracias({ videoId, saasUrl }: { videoId?: string; saasUrl?: string }): Gracias {
  const id = videoId?.trim();
  const [correo, operacion, verVideo] = gracias.pasos;
  const video = esIdYoutube(id)
    ? { id, titulo: gracias.videoTitulo, boton: gracias.videoBoton, embed: urlEmbedYoutube(id) }
    : null;
  const saas = saasUrl?.trim();
  return {
    pasos: video ? [correo, operacion, verVideo] : [correo, operacion],
    video,
    prueba: saas ? { texto: gracias.boton, href: enlaceEntradaSaas({ utm: UTM_GRACIAS }, saas) } : null,
  };
}

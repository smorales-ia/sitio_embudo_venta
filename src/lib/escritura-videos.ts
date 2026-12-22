/**
 * Lo que muestra /escritura/videos (Spec RF-56, RN-22): una tarjeta por cada video con un ID de YouTube válido (vacío o
 * inválido = esa tarjeta no aparece) y los dos botones de decisión con `utm_content=videos`. Lógica pura, sin
 * process.env: la página le pasa los IDs ya resueltos.
 */
import { videos } from "@/content/escritura";
import { enlacePruebaEscritura } from "@/lib/enlaces-saas";
import { esIdYoutube } from "@/lib/escritura-gracias";
import { enlaceAgendar, utmSitio } from "@/lib/sitio";
import { parseUtm, utmToParams } from "@/lib/utm";

/** Miniatura del video para la fachada: es una imagen, no un script ni un iframe (Spec RF-56, diseño §10). */
export function urlMiniaturaYoutube(id: string): string {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export interface TarjetaDeVideo {
  id: string;
  titulo: string;
  queVes: string;
  duracion: string;
  boton: string;
  miniatura: string;
}

export interface PaginaVideos {
  titulo: string;
  texto: string;
  tarjetas: TarjetaDeVideo[];
}

/** Las tarjetas van en el orden de `videos.videos`: primero «Cómo funciona», después «Cómo hacer una escritura». */
export function armarVideos({ idComoFunciona, idComoHacer }: { idComoFunciona?: string; idComoHacer?: string }): PaginaVideos {
  const tarjetas: TarjetaDeVideo[] = [];
  [idComoFunciona, idComoHacer].forEach((crudo, i) => {
    const id = crudo?.trim();
    if (!esIdYoutube(id)) return;
    const video = videos.videos[i];
    tarjetas.push({
      id,
      titulo: video.titulo,
      queVes: video.queVes,
      duracion: video.duracion,
      boton: videos.boton,
      miniatura: urlMiniaturaYoutube(id),
    });
  });
  return { titulo: videos.titulo, texto: videos.texto, tarjetas };
}

/**
 * Destinos de «Agendar una demo» y «Probar gratis»: los UTM de la visita (o los del sitio, si no trae) con
 * `utm_content=videos` en lugar del suyo. Solo pasan los utm_*: nunca otro parámetro ni un dato personal, y la prueba
 * va sin token (visita anónima, como en la landing).
 */
export function enlacesVideos(search: string, base?: string): { demo: string; prueba: string } {
  const utm = { ...(parseUtm(search) ?? utmSitio("escritura")), content: "videos" };
  const conVideos = `?${new URLSearchParams(utmToParams(utm)).toString()}`;
  return {
    demo: enlaceAgendar(conVideos, "escritura"),
    prueba: enlacePruebaEscritura(conVideos, base),
  };
}

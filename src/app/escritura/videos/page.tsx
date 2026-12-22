import type { Metadata } from "next";
import { BotonesVideos } from "@/components/escritura/BotonesVideos";
import { TarjetaVideo } from "@/components/escritura/TarjetaVideo";
import { publico, urlSitio, valorPublico } from "@/config/publico";
import { videos } from "@/content/escritura";
import { armarVideos } from "@/lib/escritura-videos";

/** Dirección pública del sitio para la imagen social; sin ella, Next usa su respaldo local al compilar. */
const sitioUrl = urlSitio();

export const metadata: Metadata = {
  metadataBase: sitioUrl ? new URL(sitioUrl) : null,
  title: videos.titulo,
  description: videos.texto,
  openGraph: {
    title: videos.titulo,
    description: videos.texto,
    images: ["/iapro-logo.png"],
  },
  twitter: { title: videos.titulo, description: videos.texto },
};

/**
 * /escritura/videos (Spec RF-56, RN-22): página de llegada de anuncios. Título, texto, una tarjeta por cada video con
 * ID válido (sin ninguno quedan el texto y los botones) y al final los dos botones de decisión. Antes del clic solo se
 * ve la miniatura: el reproductor se carga cuando la persona aprieta «Ver el video». Los valores públicos se leen en
 * el build (NEXT_PUBLIC_* queda fijado al compilar). Usa el encabezado y el pie del embudo, sin menú.
 */
export default function EscrituraVideosPage() {
  const { titulo, texto, tarjetas } = armarVideos({
    idComoFunciona: valorPublico(
      process.env.NEXT_PUBLIC_VIDEO_COMO_FUNCIONA_YOUTUBE_ID,
      publico.videoComoFuncionaYoutubeId,
    ),
    idComoHacer: valorPublico(
      process.env.NEXT_PUBLIC_VIDEO_COMO_HACER_ESCRITURA_YOUTUBE_ID,
      publico.videoComoHacerEscrituraYoutubeId,
    ),
  });

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 pb-12">
      <h1 className="max-w-3xl text-[1.75rem] leading-tight font-extrabold tracking-tight text-primary sm:text-4xl">
        {titulo}
      </h1>
      <p className="mt-3 max-w-2xl text-lg leading-relaxed text-muted">{texto}</p>

      {tarjetas.length > 0 && (
        <ul className={`mt-8 grid gap-6 ${tarjetas.length > 1 ? "md:grid-cols-2" : "max-w-2xl"}`}>
          {tarjetas.map((tarjeta) => (
            <li key={tarjeta.id}>
              <TarjetaVideo tarjeta={tarjeta} />
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8">
        <BotonesVideos />
      </div>
    </div>
  );
}

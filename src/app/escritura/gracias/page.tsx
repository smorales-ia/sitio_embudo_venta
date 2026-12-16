import type { Metadata } from "next";
import { VideoYoutube } from "@/components/escritura/VideoYoutube";
import { botonPrimario, Tarjeta } from "@/components/funnel/ui";
import { publico, valorPublico } from "@/config/publico";
import { gracias } from "@/content/escritura";
import { urlSaasEscritura } from "@/lib/enlaces-saas";
import { armarGracias } from "@/lib/escritura-gracias";

export const metadata: Metadata = {
  title: gracias.metaTitulo,
  robots: { index: false, follow: false },
};

/**
 * /escritura/gracias (Spec RF-49): llega aquí quien reservó su demo en /escritura/empezar. Los valores públicos se
 * leen en el build (NEXT_PUBLIC_* queda fijado al compilar). El botón de prueba va al SaaS tal cual hasta RF-54.
 */
export default function EscrituraGraciasPage() {
  const { pasos, video, prueba } = armarGracias({
    videoId: valorPublico(process.env.NEXT_PUBLIC_VIDEO_COMO_FUNCIONA_YOUTUBE_ID, publico.videoComoFuncionaYoutubeId),
    saasUrl: urlSaasEscritura(process.env.NEXT_PUBLIC_SAAS_ESCRITURA_URL),
  });

  return (
    <div className="mx-auto max-w-xl px-4 pt-4 pb-10">
      <Tarjeta>
        <p className="mb-3 inline-flex size-11 items-center justify-center rounded-full bg-primary-soft text-xl text-primary" aria-hidden="true">
          ✓
        </p>
        <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-tight text-primary">{gracias.titulo}</h1>
        <ol className="mt-5 flex flex-col gap-3">
          {pasos.map((texto, i) => (
            <li key={texto} className="flex items-start gap-3 text-lg text-ink">
              <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-on-primary">
                {i + 1}
              </span>
              <span>{texto}</span>
            </li>
          ))}
        </ol>

        {video && (
          <section className="mt-7" aria-labelledby="video-como-funciona">
            <h2 id="video-como-funciona" className="mb-3 text-lg font-bold text-primary">
              {video.titulo}
            </h2>
            <VideoYoutube id={video.id} titulo={video.titulo} boton={video.boton} />
          </section>
        )}

        {prueba && (
          <a href={prueba.href} className={`${botonPrimario} mt-7`}>
            {prueba.texto}
          </a>
        )}
      </Tarjeta>
    </div>
  );
}

import type { Metadata } from "next";
import { Tarjeta } from "@/components/funnel/ui";
import { gracias } from "@/content/landing";
import { publico, valorPublico } from "@/config/publico";

export const metadata: Metadata = {
  title: gracias.metaTitulo,
  robots: { index: false, follow: false },
};

/** ID de YouTube (11 caracteres). Se lee en el build: NEXT_PUBLIC_* queda fijado al compilar. */
function videoId(): string | undefined {
  const id = valorPublico(process.env.NEXT_PUBLIC_VIDEO_GRACIAS_YOUTUBE_ID, publico.videoGraciasYoutubeId);
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : undefined;
}

export default function GraciasPage() {
  const video = videoId();
  const logos = gracias.pruebaSocial.logos;
  // El paso del video solo aparece cuando hay video.
  const pasos = [gracias.pasos.correo, ...(video ? [gracias.pasos.video] : []), gracias.pasos.tarea];

  return (
    <div className="mx-auto max-w-xl px-4 pt-4 pb-10">
      <Tarjeta>
        <p className="mb-3 inline-flex size-11 items-center justify-center rounded-full bg-primary-soft text-xl text-primary" aria-hidden="true">
          ✓
        </p>
        <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-tight text-primary">
          {gracias.titulo}
        </h1>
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
          <section className="mt-7" aria-label={gracias.videoTitulo}>
            <div className="aspect-video overflow-hidden rounded-brand bg-ink">
              <iframe
                className="h-full w-full"
                src={`https://www.youtube-nocookie.com/embed/${video}?rel=0`}
                title={gracias.videoTitulo}
                loading="lazy"
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          </section>
        )}
      </Tarjeta>

      {logos.length > 0 && (
        <section className="mt-8 text-center">
          <h2 className="text-base font-semibold text-muted">{gracias.pruebaSocial.titulo}</h2>
          <ul className="mt-4 flex flex-wrap items-center justify-center gap-6">
            {logos.map((logo) => (
              <li key={logo.nombre}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={logo.src} alt={logo.nombre} className="h-8 w-auto opacity-80 grayscale" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

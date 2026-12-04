import type { Metadata } from "next";
import Link from "next/link";
import { BotonAgendar } from "@/components/sitio/BotonAgendar";
import {
  Botones,
  botonContornoClaro,
  botonCta,
  EnlaceWhatsApp,
  Pasos,
  PreguntasFrecuentes,
  Seccion,
  Tarjetas,
} from "@/components/sitio/ui";
import { documentos, whatsapp } from "@/content/sitio";
import { publico, valorPublico } from "@/config/publico";

export const metadata: Metadata = {
  title: { absolute: documentos.seo.titulo },
  description: documentos.seo.descripcion,
  openGraph: { title: documentos.seo.titulo, description: documentos.seo.descripcion },
  twitter: { title: documentos.seo.titulo, description: documentos.seo.descripcion },
};

/** ID de YouTube (11 caracteres) del video demo. Se lee en el build: NEXT_PUBLIC_* queda fijado al compilar. */
function videoId(): string | undefined {
  const id = valorPublico(process.env.NEXT_PUBLIC_VIDEO_DOCUMENTOS_YOUTUBE_ID, publico.videoDocumentosYoutubeId);
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : undefined;
}

/** /documentos (RF-40): landing de iapro Documentos, copy v3 §3. Agendar la demo va a /empezar con los UTM. */
export default function DocumentosPage() {
  const { hero, industrias, video, comoFunciona, confianza, demo, faq, ctaFinal } = documentos;
  const idVideo = videoId();
  return (
    <>
      <section className="fondo-oscuro bg-primary px-4 py-14 text-white sm:py-20">
        <div className="mx-auto max-w-5xl">
          <p className="mb-3 text-sm font-semibold tracking-wide text-accent uppercase">{hero.etiqueta}</p>
          <h1 className="max-w-3xl text-4xl leading-tight font-extrabold tracking-tight sm:text-5xl">
            {hero.titular}
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-white/90">{hero.subtitulo}</p>
          <Botones>
            <BotonAgendar pagina="documentos" className={botonCta}>
              {hero.botonPrincipal}
            </BotonAgendar>
            <Link href="#como-funciona" className={botonContornoClaro}>
              {hero.botonSecundario}
            </Link>
          </Botones>
        </div>
      </section>

      <Seccion etiqueta={industrias.etiqueta} titulo={industrias.titulo} subtitulo={industrias.parrafo}>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {industrias.lista.map((industria) => (
            <li key={industria.nombre} className="rounded-brand-lg border border-line bg-surface p-5">
              <h3 className="text-lg font-bold text-primary">
                <span aria-hidden="true">{industria.icono} </span>
                {industria.nombre}
              </h3>
              <p className="mt-2 leading-relaxed text-ink">
                <strong className="text-primary">{industrias.etiquetaDocumentos}</strong> {industria.documentos}
              </p>
              <p className="mt-2 leading-relaxed text-ink">
                <strong className="text-primary">{industrias.etiquetaPropuesta}</strong> {industria.propuesta}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-muted">{industrias.nota}</p>
      </Seccion>

      {idVideo && (
        <Seccion fondo="claro" etiqueta={video.etiqueta} titulo={video.titulo} subtitulo={video.descripcion}>
          <div className="mt-8 aspect-video overflow-hidden rounded-brand bg-ink">
            <iframe
              className="h-full w-full"
              src={`https://www.youtube-nocookie.com/embed/${idVideo}?rel=0`}
              title={video.titulo}
              loading="lazy"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
          <p className="mt-6 text-lg font-semibold text-primary">{video.textoBajo}</p>
          <Botones>
            <BotonAgendar pagina="documentos" className={botonCta}>
              {video.boton}
            </BotonAgendar>
          </Botones>
        </Seccion>
      )}

      <Seccion
        id="como-funciona"
        fondo={idVideo ? "blanco" : "claro"}
        etiqueta={comoFunciona.etiqueta}
        titulo={comoFunciona.titulo}
      >
        <Pasos pasos={comoFunciona.pasos} />
      </Seccion>

      <Seccion
        fondo={idVideo ? "claro" : "blanco"}
        etiqueta={confianza.etiqueta}
        titulo={confianza.titulo}
        subtitulo={confianza.parrafo}
      >
        <Tarjetas items={confianza.puntos} />
        <p className="mt-6 text-sm text-muted">{confianza.disclaimer}</p>
      </Seccion>

      <Seccion
        fondo={idVideo ? "blanco" : "claro"}
        etiqueta={demo.etiqueta}
        titulo={demo.titulo}
        subtitulo={demo.parrafo}
      >
        <ul className="mt-6 flex flex-col gap-2">
          {demo.bullets.map((bullet) => (
            <li key={bullet} className="flex items-start gap-2 text-ink">
              <span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-full bg-accent" />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
        <Botones>
          <BotonAgendar pagina="documentos" className={botonCta}>
            {demo.boton}
          </BotonAgendar>
        </Botones>
      </Seccion>

      <Seccion fondo={idVideo ? "claro" : "blanco"} titulo={faq.etiqueta}>
        <PreguntasFrecuentes preguntas={faq.preguntas} />
      </Seccion>

      <section className="fondo-oscuro bg-primary px-4 py-14 text-center text-white">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-2xl leading-tight font-extrabold sm:text-3xl">{ctaFinal.titulo}</h2>
          <p className="mt-3 text-lg leading-relaxed text-white/90">{ctaFinal.parrafo}</p>
          <Botones centrado>
            <BotonAgendar pagina="documentos" className={botonCta}>
              {ctaFinal.botonPrincipal}
            </BotonAgendar>
            <EnlaceWhatsApp href={whatsapp.escribirDocumentos} className={botonContornoClaro}>
              {ctaFinal.botonSecundario}
            </EnlaceWhatsApp>
          </Botones>
        </div>
      </section>
    </>
  );
}

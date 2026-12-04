import type { Metadata } from "next";
import Link from "next/link";
import { BotonAgendar } from "@/components/sitio/BotonAgendar";
import {
  Botones,
  botonContorno,
  botonContornoClaro,
  botonCta,
  EnlaceWhatsApp,
  Etiqueta,
  Pasos,
  PreguntasFrecuentes,
  Seccion,
  Tarjetas,
} from "@/components/sitio/ui";
import { home, whatsapp } from "@/content/sitio";

export const metadata: Metadata = {
  title: { absolute: home.seo.titulo },
  description: home.seo.descripcion,
  openGraph: { title: home.seo.titulo, description: home.seo.descripcion },
  twitter: { title: home.seo.titulo, description: home.seo.descripcion },
};

/** Home de iapro.cl (RF-01): copy v3 §2. Todo botón de agendar va a /empezar con los UTM. */
export default function HomePage() {
  const { hero, porQue, caminos, proceso, agenda, casos, ctaIntermedio, faq, ctaFinal } = home;
  return (
    <>
      <section className="fondo-oscuro bg-primary px-4 py-14 text-white sm:py-20">
        <div className="mx-auto max-w-5xl">
          <h1 className="max-w-3xl text-4xl leading-tight font-extrabold tracking-tight sm:text-5xl">
            {hero.titular}
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-white/90">{hero.subtitulo}</p>
          <Botones>
            <BotonAgendar pagina="home" className={botonCta}>
              {hero.botonPrincipal}
            </BotonAgendar>
            <Link href="#productos" className={botonContornoClaro}>
              {hero.botonSecundario}
            </Link>
          </Botones>
        </div>
      </section>

      <Seccion etiqueta={porQue.etiqueta} titulo={porQue.titulo} subtitulo={porQue.parrafo}>
        <Tarjetas items={porQue.bloques} />
      </Seccion>

      <Seccion fondo="claro" etiqueta={caminos.etiqueta} titulo={caminos.titulo}>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <article
            id="servicios"
            className="scroll-mt-4 rounded-brand-lg border-2 border-primary bg-surface p-6 sm:col-span-2"
          >
            <Etiqueta>{caminos.servicios.etiqueta}</Etiqueta>
            <h3 className="text-2xl font-extrabold text-primary">{caminos.servicios.titulo}</h3>
            <p className="mt-3 leading-relaxed text-muted">{caminos.servicios.descripcion}</p>
            <ul className="mt-4 flex flex-col gap-2">
              {caminos.servicios.ejemplos.map((ejemplo) => (
                <li key={ejemplo} className="flex items-start gap-2 text-ink">
                  <span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-full bg-accent" />
                  <span>{ejemplo}</span>
                </li>
              ))}
            </ul>
            <Botones>
              <BotonAgendar pagina="home" className={botonCta}>
                {caminos.servicios.boton}
              </BotonAgendar>
            </Botones>
          </article>

          <article id="productos" className="scroll-mt-4 rounded-brand-lg border border-line bg-surface p-6">
            <Etiqueta>{caminos.productos.etiqueta}</Etiqueta>
            <h3 className="text-xl font-extrabold text-primary">{caminos.productos.titulo}</h3>
            <p className="mt-3 leading-relaxed text-muted">{caminos.productos.descripcion}</p>
            <div className="mt-4 rounded-brand border border-line bg-bg p-4">
              <p className="font-bold text-primary">
                <span aria-hidden="true">{caminos.productos.tarjeta.icono} </span>
                {caminos.productos.tarjeta.titulo}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-ink">{caminos.productos.tarjeta.texto}</p>
            </div>
            <Botones>
              <Link href="/documentos" className={botonContorno}>
                {caminos.productos.boton}
              </Link>
            </Botones>
          </article>
        </div>
      </Seccion>

      <Seccion etiqueta={proceso.etiqueta} titulo={proceso.titulo}>
        <Pasos pasos={proceso.pasos} />
      </Seccion>

      <Seccion fondo="claro" etiqueta={agenda.etiqueta} titulo={agenda.titulo} subtitulo={agenda.parrafo}>
        <Botones>
          <BotonAgendar pagina="home" className={botonCta}>
            {agenda.boton}
          </BotonAgendar>
        </Botones>
      </Seccion>

      <Seccion etiqueta={casos.etiqueta} titulo={casos.titulo}>
        <article className="mt-8 rounded-brand-lg border border-line bg-bg p-6">
          <p className="inline-block rounded-full bg-primary px-3 py-1 text-xs font-bold tracking-widest text-white">
            {casos.demo.etiqueta}
          </p>
          <h3 className="mt-3 text-xl font-bold text-primary">{casos.demo.titulo}</h3>
          <p className="mt-2 leading-relaxed text-muted">{casos.demo.descripcion}</p>
          <Botones>
            <EnlaceWhatsApp href={whatsapp.casoDemo} className={botonCta}>
              {casos.boton}
            </EnlaceWhatsApp>
          </Botones>
        </article>
      </Seccion>

      <section className="fondo-oscuro bg-primary px-4 py-14 text-center text-white">
        <div className="mx-auto max-w-3xl">
          <p className="font-semibold text-accent">{ctaIntermedio.pretitulo}</p>
          <h2 className="mt-2 text-2xl leading-tight font-extrabold sm:text-3xl">{ctaIntermedio.titulo}</h2>
          <Botones centrado>
            <BotonAgendar pagina="home" className={botonCta}>
              {ctaIntermedio.botonPrincipal}
            </BotonAgendar>
            <EnlaceWhatsApp href={whatsapp.escribirHome} className={botonContornoClaro}>
              {ctaIntermedio.botonSecundario}
            </EnlaceWhatsApp>
          </Botones>
        </div>
      </section>

      <Seccion fondo="claro" titulo={faq.etiqueta} subtitulo={faq.subtitulo}>
        <PreguntasFrecuentes preguntas={faq.preguntas} />
      </Seccion>

      <section className="bg-surface px-4 py-14 text-center">
        <div className="mx-auto max-w-3xl">
          <p className="font-semibold text-accent-strong">{ctaFinal.pretitulo}</p>
          <h2 className="mt-2 text-2xl leading-tight font-extrabold text-primary sm:text-3xl">{ctaFinal.titulo}</h2>
          <p className="mt-3 text-lg leading-relaxed text-muted">{ctaFinal.parrafo}</p>
          <Botones centrado>
            <BotonAgendar pagina="home" className={botonCta}>
              {ctaFinal.botonPrincipal}
            </BotonAgendar>
            <EnlaceWhatsApp href={whatsapp.escribirHome} className={botonContorno}>
              {ctaFinal.botonSecundario}
            </EnlaceWhatsApp>
          </Botones>
        </div>
      </section>
    </>
  );
}

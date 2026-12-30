import type { Metadata } from "next";
import { BotonPruebaEscritura } from "@/components/escritura/BotonPruebaEscritura";
import { BotonAgendar } from "@/components/sitio/BotonAgendar";
import {
  Botones,
  botonContorno,
  botonContornoClaro,
  botonCta,
  Pasos,
  PreguntasFrecuentes,
  Seccion,
} from "@/components/sitio/ui";
import { urlSitio } from "@/config/publico";
import { landing } from "@/content/escritura";
import { enlacePreciosEscritura } from "@/lib/enlaces-saas";

/** Base de la imagen social desde la dirección pública del sitio; sin ella, Next usa su respaldo local al compilar. */
const baseDelSitio = (url: string | undefined): URL | null => (url ? new URL(url) : null);

export const metadata: Metadata = {
  metadataBase: baseDelSitio(urlSitio()),
  title: { absolute: landing.metaTitulo },
  description: landing.metaDescripcion,
  openGraph: { title: landing.metaTitulo, description: landing.metaDescripcion, images: ["/iapro-logo.png"] },
  twitter: { title: landing.metaTitulo, description: landing.metaDescripcion },
};

/** Lista con viñeta naranja, para las listas cortas de la landing. */
function Lista({ items }: { items: readonly string[] }) {
  return (
    <ul className="mt-4 flex flex-col gap-3">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3 leading-relaxed text-ink">
          <span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-full bg-accent" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * /escritura (Spec RF-45): landing de venta de «Escritura en un clic», en el orden del diseño §7. La demo va a
 * /escritura/empezar con los UTM de la visita; la prueba gratis, al alta del SaaS (RF-54, sin token).
 * La prueba social queda fuera hasta TBD-21.
 */
export default function EscrituraPage() {
  const pasos = landing.pasos.map((paso, i) => ({
    numero: String(i + 1).padStart(2, "0"),
    titulo: paso.titulo,
    descripcion: paso.texto,
  }));
  return (
    <>
      <section className="fondo-oscuro bg-primary px-4 py-8 text-white sm:py-20">
        <div className="mx-auto max-w-5xl">
          <h1 className="max-w-3xl text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl">
            {landing.titulo}
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-white/90 sm:mt-4 sm:text-lg">
            {landing.subtitulo}
          </p>
          <Botones>
            <BotonAgendar pagina="escritura" className={botonCta}>
              {landing.botonDemo}
            </BotonAgendar>
            <BotonPruebaEscritura className={botonContornoClaro}>{landing.botonPrueba}</BotonPruebaEscritura>
          </Botones>
          <p className="mt-3 text-sm text-white/90">{landing.notaPrueba}</p>
        </div>
      </section>

      <Seccion titulo={landing.entregablesTitulo}>
        <ul className="mt-8 grid gap-4 sm:grid-cols-3">
          {landing.entregables.map((entregable) => (
            <li key={entregable.titulo} className="flex flex-col rounded-brand-lg border border-line bg-surface p-5">
              <span aria-hidden="true" className="mb-3 block h-1.5 w-10 rounded-full bg-accent" />
              <h3 className="text-lg font-bold text-primary">{entregable.titulo}</h3>
              <p className="mt-2 leading-relaxed text-muted">{entregable.texto}</p>
              <p className="mt-4 rounded-brand bg-accent-soft px-3 py-2 text-sm font-semibold text-accent-strong">
                {entregable.tiempo}
              </p>
            </li>
          ))}
        </ul>
      </Seccion>

      <Seccion fondo="claro" titulo={landing.comoFuncionaTitulo}>
        <Pasos pasos={pasos} />
      </Seccion>

      <Seccion>
        <div className="grid gap-8 sm:grid-cols-2">
          <div>
            <h2 className="text-2xl leading-tight font-extrabold tracking-tight text-primary sm:text-3xl">
              {landing.paraQuienTitulo}
            </h2>
            <Lista items={landing.paraQuien} />
          </div>
          <div>
            <h2 className="text-2xl leading-tight font-extrabold tracking-tight text-primary sm:text-3xl">
              {landing.paraQuienNoTitulo}
            </h2>
            <Lista items={landing.paraQuienNo} />
          </div>
        </div>
      </Seccion>

      <Seccion fondo="claro" titulo={landing.resguardosTitulo}>
        <Lista items={landing.resguardos} />
      </Seccion>

      <Seccion titulo={landing.preciosTitulo} subtitulo={landing.preciosTexto}>
        <Botones>
          <a href={enlacePreciosEscritura()} className={botonContorno}>
            {landing.preciosBoton}
          </a>
        </Botones>
      </Seccion>

      <Seccion fondo="claro" titulo={landing.faqTitulo}>
        <PreguntasFrecuentes preguntas={landing.faq} />
      </Seccion>

      <section className="fondo-oscuro bg-primary px-4 py-14 text-center text-white">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-2xl leading-tight font-extrabold sm:text-3xl">{landing.cierreTitulo}</h2>
          <p className="mt-3 text-lg leading-relaxed text-white/90">{landing.cierreTexto}</p>
          <Botones centrado>
            <BotonAgendar pagina="escritura" className={botonCta}>
              {landing.botonDemo}
            </BotonAgendar>
            <BotonPruebaEscritura className={botonContornoClaro}>{landing.botonPrueba}</BotonPruebaEscritura>
          </Botones>
        </div>
      </section>
    </>
  );
}

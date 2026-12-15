import { Boton, Titulo } from '@/components/ui'
import { Pasos } from './pasos'
import { VideoTarjeta } from './video-tarjeta'
import { Pie } from './pie'

export function GraciasPantalla({
  titulo,
  pasos,
  videoTitulo,
  videoDuracion,
  videoReproducir,
  boton,
  botonHref,
  nombreSitio,
}: {
  titulo: string
  pasos: readonly string[]
  videoTitulo: string
  videoDuracion: string
  videoReproducir: string
  boton: string
  botonHref: string
  nombreSitio: string
}) {
  return (
    <>
      <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 pb-12 pt-6 md:pt-12">
        <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-full bg-(--color-ok) text-(--color-primario-texto)">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5 10 17.5 19 7" />
          </svg>
        </span>
        <Titulo>{titulo}</Titulo>
        <Pasos pasos={pasos} />
        <VideoTarjeta titulo={videoTitulo} duracion={videoDuracion} etiquetaReproducir={videoReproducir} />
        <Boton variante="acento" href={botonHref}>
          {boton}
        </Boton>
      </main>
      <Pie nombre={nombreSitio} />
    </>
  )
}

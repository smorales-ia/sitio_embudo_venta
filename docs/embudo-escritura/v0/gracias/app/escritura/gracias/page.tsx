import type { Metadata } from 'next'
import { GraciasPantalla } from '@/components/escritura/gracias-pantalla'
import { gracias, sitio } from '@/content/escritura'

export const metadata: Metadata = {
  title: `${gracias.titulo} · ${sitio.nombre}`,
  robots: { index: false },
}

export default function GraciasPage() {
  return (
    <GraciasPantalla
      titulo={gracias.titulo}
      pasos={gracias.pasos}
      videoTitulo={gracias.videoTitulo}
      videoDuracion={gracias.videoDuracion}
      videoReproducir={gracias.videoReproducir}
      boton={gracias.boton}
      botonHref={gracias.botonHref}
      nombreSitio={sitio.nombre}
    />
  )
}

import { PantallaVideos } from '@/components/escritura/pantalla-videos'
import { acciones, marca, pie, reproductor, videos } from '@/content/escritura'

export default function Page() {
  return (
    <PantallaVideos
      marca={marca.nombre}
      marcaHref={marca.inicioHref}
      titulo={videos.titulo}
      texto={videos.texto}
      videos={videos.videos}
      textoReproducir={reproductor.reproducir}
      textoCargando={reproductor.cargando}
      agendar={acciones.agendar}
      probar={acciones.probar}
      pie={pie}
    />
  )
}

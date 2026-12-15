import { Seccion, Texto, Titulo } from '@/components/ui'
import { Acciones } from './acciones'
import { Encabezado } from './encabezado'
import { Pie } from './pie'
import { TarjetaVideo } from './tarjeta-video'

type Video = { titulo: string; queVes: string; duracion: string }
type Accion = { texto: string; href: string }

type PantallaVideosProps = {
  marca: string
  marcaHref: string
  titulo: string
  texto: string
  videos: readonly Video[]
  textoReproducir: string
  textoCargando: string
  agendar: Accion
  probar: Accion
  pie: { marca: string; producto: string }
}

export function PantallaVideos(props: PantallaVideosProps) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-hidden">
      <Encabezado marca={props.marca} href={props.marcaHref} />
      <main className="flex-1">
        <Seccion className="pt-6 pb-4">
          <div className="flex max-w-2xl flex-col gap-3">
            <Titulo nivel={1}>{props.titulo}</Titulo>
            <Texto suave className="text-lg">
              {props.texto}
            </Texto>
          </div>
        </Seccion>
        <Seccion className="pt-0">
          <div className="grid gap-6 md:grid-cols-2">
            {props.videos.map((video) => (
              <TarjetaVideo
                key={video.titulo}
                titulo={video.titulo}
                queVes={video.queVes}
                duracion={video.duracion}
                textoReproducir={props.textoReproducir}
                textoCargando={props.textoCargando}
              />
            ))}
          </div>
        </Seccion>
        <Seccion className="pb-12">
          <Acciones agendar={props.agendar} probar={props.probar} />
        </Seccion>
      </main>
      <Pie marca={props.pie.marca} producto={props.pie.producto} />
    </div>
  )
}

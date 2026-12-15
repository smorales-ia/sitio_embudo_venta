import { Texto, Titulo } from "@/components/ui"
import { BotonesAccion } from "./botones-accion"

export function Cierre({
  titulo,
  texto,
  botonDemo,
  botonPrueba,
  notaPrueba,
  hrefDemo,
  hrefPrueba,
}: {
  titulo: string
  texto: string
  botonDemo: string
  botonPrueba: string
  notaPrueba: string
  hrefDemo: string
  hrefPrueba: string
}) {
  return (
    <section aria-labelledby="cierre-titulo" className="bg-(--color-fondo)">
      <div className="mx-auto flex max-w-3xl flex-col gap-5 px-5 py-14 sm:px-8 sm:py-20">
        <Titulo nivel={2} id="cierre-titulo">
          {titulo}
        </Titulo>
        <Texto suave>{texto}</Texto>
        <BotonesAccion
          botonDemo={botonDemo}
          botonPrueba={botonPrueba}
          notaPrueba={notaPrueba}
          hrefDemo={hrefDemo}
          hrefPrueba={hrefPrueba}
        />
      </div>
    </section>
  )
}

import { Boton, Texto } from "@/components/ui"

export function BotonDemo({ href, texto }: { href: string; texto: string }) {
  return (
    <Boton href={href} variante="primario">
      {texto}
    </Boton>
  )
}

export function BotonPrueba({ href, texto }: { href: string; texto: string }) {
  return (
    <Boton href={href} variante="acento">
      {texto}
    </Boton>
  )
}

export function BotonesAccion({
  botonDemo,
  botonPrueba,
  notaPrueba,
  hrefDemo,
  hrefPrueba,
}: {
  botonDemo: string
  botonPrueba: string
  notaPrueba: string
  hrefDemo: string
  hrefPrueba: string
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-3 sm:flex-row">
        <BotonDemo href={hrefDemo} texto={botonDemo} />
        <BotonPrueba href={hrefPrueba} texto={botonPrueba} />
      </div>
      <Texto pequeno suave>
        {notaPrueba}
      </Texto>
    </div>
  )
}

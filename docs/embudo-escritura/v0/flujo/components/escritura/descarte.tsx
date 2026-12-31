import type { Ref } from 'react'
import { Boton, Tarjeta, Texto, Titulo, type Variante } from '@/components/ui'

export function Descarte({
  textos,
  tituloRef,
}: {
  textos: { titulo: string; texto: string; boton: string; href: string; variante: Variante }
  tituloRef?: Ref<HTMLHeadingElement>
}) {
  return (
    <Tarjeta className="flex flex-col gap-4">
      <Titulo ref={tituloRef}>{textos.titulo}</Titulo>
      <Texto>{textos.texto}</Texto>
      <Boton href={textos.href} variante={textos.variante}>
        {textos.boton}
      </Boton>
    </Tarjeta>
  )
}

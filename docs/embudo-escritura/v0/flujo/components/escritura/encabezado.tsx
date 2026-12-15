import type { Ref } from 'react'
import { Texto, Titulo } from '@/components/ui'

export function Encabezado({
  titulo,
  texto,
  tituloRef,
}: {
  titulo: string
  texto: string
  tituloRef?: Ref<HTMLHeadingElement>
}) {
  return (
    <header className="flex flex-col gap-2">
      <Titulo nivel={1} ref={tituloRef}>
        {titulo}
      </Titulo>
      <Texto className="text-sm sm:text-base">{texto}</Texto>
    </header>
  )
}

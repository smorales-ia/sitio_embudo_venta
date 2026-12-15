import type { Ref } from 'react'
import { Seccion, Texto } from '@/components/ui'

export function PasoAgenda({
  textos,
  tituloRef,
}: {
  textos: { titulo: string; texto: string; marcador: string }
  tituloRef?: Ref<HTMLHeadingElement>
}) {
  return (
    <Seccion titulo={textos.titulo} tituloRef={tituloRef}>
      <Texto>{textos.texto}</Texto>
      <div className="flex h-[600px] w-full items-center justify-center rounded-(--radio) border-2 border-dashed border-(--color-borde) bg-(--color-superficie) p-6">
        <p className="text-center text-base font-semibold text-(--color-texto-suave)">
          {textos.marcador}
        </p>
      </div>
    </Seccion>
  )
}

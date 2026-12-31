import type { ReactNode } from 'react'
import { Seccion, Tarjeta, Titulo } from '@/components/ui'

type VistaCorreoProps = {
  id: string
  nombrePlantilla: string
  etiquetaRemitente: string
  remitente: string
  etiquetaAsunto: string
  asunto: string
  etiquetaHtml: string
  etiquetaTextoPlano: string
  textoPlano: string
  children: ReactNode
}

export function VistaCorreo({
  id,
  nombrePlantilla,
  etiquetaRemitente,
  remitente,
  etiquetaAsunto,
  asunto,
  etiquetaHtml,
  etiquetaTextoPlano,
  textoPlano,
  children,
}: VistaCorreoProps) {
  return (
    <Seccion id={id} titulo={nombrePlantilla}>
      <Tarjeta>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-base leading-relaxed">
          <dt className="font-semibold text-(--color-texto-suave)">{etiquetaRemitente}</dt>
          <dd className="text-(--color-texto)">{remitente}</dd>
          <dt className="font-semibold text-(--color-texto-suave)">{etiquetaAsunto}</dt>
          <dd className="text-pretty font-medium text-(--color-texto)">{asunto}</dd>
        </dl>
      </Tarjeta>
      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,640px)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-2">
          <Titulo nivel={3}>{etiquetaHtml}</Titulo>
          <div className="min-w-0 overflow-hidden rounded-(--radio) border border-(--color-borde)">{children}</div>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Titulo nivel={3}>{etiquetaTextoPlano}</Titulo>
          <pre className="min-w-0 whitespace-pre-wrap break-words rounded-(--radio) border border-(--color-borde) bg-(--color-superficie) p-4 font-mono text-sm leading-relaxed text-(--color-texto)">
            {textoPlano}
          </pre>
        </div>
      </div>
    </Seccion>
  )
}

import type { Ref } from 'react'
import { Boton, Seccion } from '@/components/ui'
import type { Opcion } from '@/content/escritura'

export function PasoPregunta({
  titulo,
  opciones,
  seleccion,
  onElegir,
  tituloRef,
}: {
  titulo: string
  opciones: readonly Opcion[]
  seleccion?: string
  onElegir: (valor: string) => void
  tituloRef?: Ref<HTMLHeadingElement>
}) {
  return (
    <Seccion titulo={titulo} tituloRef={tituloRef}>
      <ul className="flex flex-col gap-3">
        {opciones.map((opcion) => {
          const elegida = seleccion === opcion.valor
          return (
            <li key={opcion.valor}>
              <Boton
                variante="secundario"
                aria-pressed={elegida}
                onClick={() => onElegir(opcion.valor)}
                className={`min-h-14 justify-between gap-3 text-left ${
                  elegida ? 'border-(--color-primario) bg-(--color-superficie)' : ''
                }`}
              >
                <span>{opcion.etiqueta}</span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  className="size-5 shrink-0 text-(--color-texto-suave)"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M7.5 4.5 13 10l-5.5 5.5" />
                </svg>
              </Boton>
            </li>
          )
        })}
      </ul>
    </Seccion>
  )
}

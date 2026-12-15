'use client'

import { Tarjeta } from '@/components/ui'

export function VideoTarjeta({
  titulo,
  duracion,
  etiquetaReproducir,
  onReproducir,
}: {
  titulo: string
  duracion: string
  etiquetaReproducir: string
  onReproducir?: () => void
}) {
  return (
    <Tarjeta>
      <div className="relative flex aspect-video w-full items-center justify-center bg-(--color-primario)">
        <button
          type="button"
          onClick={onReproducir}
          aria-label={`${etiquetaReproducir}: ${titulo}`}
          className="flex size-16 items-center justify-center rounded-full bg-(--color-acento) text-(--color-texto) shadow-lg transition hover:scale-105 focus-visible:outline-(--color-primario-texto)"
        >
          <svg viewBox="0 0 24 24" className="ml-1 size-7" fill="currentColor" aria-hidden="true">
            <path d="M7 4.5v15a1 1 0 0 0 1.52.85l12-7.5a1 1 0 0 0 0-1.7l-12-7.5A1 1 0 0 0 7 4.5Z" />
          </svg>
        </button>
      </div>
      <div className="flex items-center justify-between gap-3 bg-(--color-superficie) px-4 py-3">
        <p className="text-base font-semibold leading-snug text-(--color-texto)">{titulo}</p>
        <p className="shrink-0 text-sm text-(--color-texto-suave)">{duracion}</p>
      </div>
    </Tarjeta>
  )
}

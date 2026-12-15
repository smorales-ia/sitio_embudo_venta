'use client'

import { useState } from 'react'
import { Tarjeta, Texto, Titulo } from '@/components/ui'

type TarjetaVideoProps = {
  titulo: string
  queVes: string
  duracion: string
  textoReproducir: string
  textoCargando: string
  onReproducir?: () => void
}

export function TarjetaVideo({
  titulo,
  queVes,
  duracion,
  textoReproducir,
  textoCargando,
  onReproducir,
}: TarjetaVideoProps) {
  const [activo, setActivo] = useState(false)

  function reproducir() {
    setActivo(true)
    onReproducir?.()
  }

  return (
    <Tarjeta>
      <div className="aspect-video w-full">
        {activo ? (
          <div
            className="flex h-full w-full items-center justify-center bg-superficie px-4 text-center text-base text-texto-suave"
            role="status"
          >
            {textoCargando}
          </div>
        ) : (
          <button
            type="button"
            onClick={reproducir}
            aria-label={`${textoReproducir}: ${titulo}`}
            className="group flex h-full w-full items-center justify-center bg-primario focus-visible:outline-offset-[-6px]"
          >
            <span className="flex size-16 items-center justify-center rounded-full bg-acento text-acento-texto transition-transform group-hover:scale-105">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="ml-1 size-7 fill-current">
                <path d="M7 4.5v15l12-7.5-12-7.5z" />
              </svg>
            </span>
          </button>
        )}
      </div>
      <div className="flex flex-col gap-2 p-5">
        <Titulo nivel={2}>{titulo}</Titulo>
        <Texto suave>{queVes}</Texto>
        <p className="text-sm font-semibold text-texto">{duracion}</p>
      </div>
    </Tarjeta>
  )
}

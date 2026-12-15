'use client'

import type { FormEvent, Ref } from 'react'
import { Boton, Seccion, Texto } from '@/components/ui'
import { campoClase } from './paso-contacto'

export function PasoCelular({
  textos,
  valor,
  onCambiar,
  onContinuar,
  tituloRef,
}: {
  textos: { titulo: string; etiqueta: string; ayuda: string; boton: string; placeholder: string }
  valor: string
  onCambiar: (valor: string) => void
  onContinuar: () => void
  tituloRef?: Ref<HTMLHeadingElement>
}) {
  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    onContinuar()
  }

  return (
    <Seccion titulo={textos.titulo} tituloRef={tituloRef}>
      <form onSubmit={enviar} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="celular" className="text-sm font-semibold text-(--color-texto)">
            {textos.etiqueta}
          </label>
          <input
            id="celular"
            name="celular"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            pattern="[+0-9 ]{8,16}"
            placeholder={textos.placeholder}
            aria-describedby="celular-ayuda"
            value={valor}
            onChange={(e) => onCambiar(e.target.value)}
            className={campoClase}
          />
          <Texto id="celular-ayuda" className="text-sm">
            {textos.ayuda}
          </Texto>
        </div>
        <Boton type="submit" variante="primario">
          {textos.boton}
        </Boton>
      </form>
    </Seccion>
  )
}

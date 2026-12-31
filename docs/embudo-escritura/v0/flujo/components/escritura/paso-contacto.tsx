'use client'

import type { FormEvent } from 'react'
import { Boton, Enlace } from '@/components/ui'

export type DatosContacto = {
  nombre: string
  email: string
  estudio: string
  privacidad: boolean
  novedades: boolean
}

type Textos = {
  campos: { nombre: string; email: string; estudio: string }
  privacidad: { antes: string; enlace: string; href: string }
  novedades: string
  boton: string
}

export const campoClase =
  'min-h-12 w-full rounded-(--radio) border-2 border-(--color-borde) bg-(--color-fondo) px-4 text-base text-(--color-texto) placeholder:text-(--color-texto-suave) focus-visible:border-(--color-primario) focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-(--color-primario)/30'

const casillaClase =
  'mt-0.5 size-5 shrink-0 accent-(--color-primario) focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--color-primario)'

export function PasoContacto({
  textos,
  valores,
  onCambiar,
  onContinuar,
}: {
  textos: Textos
  valores: DatosContacto
  onCambiar: (valores: DatosContacto) => void
  onContinuar: () => void
}) {
  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    onContinuar()
  }

  const campos = [
    { id: 'nombre', etiqueta: textos.campos.nombre, tipo: 'text', autoComplete: 'name' },
    { id: 'email', etiqueta: textos.campos.email, tipo: 'email', autoComplete: 'email' },
    { id: 'estudio', etiqueta: textos.campos.estudio, tipo: 'text', autoComplete: 'organization' },
  ] as const

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4">
      {campos.map((campo) => (
        <div key={campo.id} className="flex flex-col gap-1.5">
          <label htmlFor={campo.id} className="text-sm font-semibold text-(--color-texto)">
            {campo.etiqueta}
          </label>
          <input
            id={campo.id}
            name={campo.id}
            type={campo.tipo}
            autoComplete={campo.autoComplete}
            required
            value={valores[campo.id]}
            onChange={(e) => onCambiar({ ...valores, [campo.id]: e.target.value })}
            className={campoClase}
          />
        </div>
      ))}

      <div className="flex flex-col gap-3 pt-1">
        <div className="flex items-start gap-3">
          <input
            id="privacidad"
            name="privacidad"
            type="checkbox"
            required
            checked={valores.privacidad}
            onChange={(e) => onCambiar({ ...valores, privacidad: e.target.checked })}
            className={casillaClase}
          />
          <label htmlFor="privacidad" className="text-sm leading-relaxed text-(--color-texto)">
            {textos.privacidad.antes}
            <Enlace href={textos.privacidad.href}>{textos.privacidad.enlace}</Enlace>
          </label>
        </div>
        <div className="flex items-start gap-3">
          <input
            id="novedades"
            name="novedades"
            type="checkbox"
            checked={valores.novedades}
            onChange={(e) => onCambiar({ ...valores, novedades: e.target.checked })}
            className={casillaClase}
          />
          <label htmlFor="novedades" className="text-sm leading-relaxed text-(--color-texto-suave)">
            {textos.novedades}
          </label>
        </div>
      </div>

      <Boton type="submit" variante="primario">
        {textos.boton}
      </Boton>
    </form>
  )
}

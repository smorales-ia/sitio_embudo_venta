'use client'

import { useEffect, useRef, useState } from 'react'
import { Boton } from '@/components/ui'
import { flujo } from '@/content/escritura'
import { Encabezado } from '@/components/escritura/encabezado'
import { BarraProgreso } from '@/components/escritura/barra-progreso'
import { PasoContacto, type DatosContacto } from '@/components/escritura/paso-contacto'
import { PasoPregunta } from '@/components/escritura/paso-pregunta'
import { PasoCelular } from '@/components/escritura/paso-celular'
import { PasoAgenda } from '@/components/escritura/paso-agenda'
import { Descarte } from '@/components/escritura/descarte'

type Pregunta = keyof typeof flujo.preguntas
type Paso = 'contacto' | Pregunta | 'celular' | 'agenda' | 'noEsParaTi' | 'noEsMomento'

const ORDEN: readonly Paso[] = ['contacto', 'rol', 'operaciones', 'mutuarias', 'plazo', 'celular', 'agenda']
const SIGUIENTE: Record<Pregunta, Paso> = {
  rol: 'operaciones',
  operaciones: 'mutuarias',
  mutuarias: 'plazo',
  plazo: 'celular',
}

function destinoDe(pregunta: Pregunta, valor: string): Paso {
  if (pregunta === 'rol' && valor === 'otro') return 'noEsParaTi'
  if (pregunta === 'mutuarias' && valor === 'no') return 'noEsParaTi'
  if (pregunta === 'operaciones' && valor === 'ninguna') return 'noEsMomento'
  if (pregunta === 'plazo' && valor === 'explorando') return 'noEsMomento'
  return SIGUIENTE[pregunta]
}

const contactoInicial: DatosContacto = {
  nombre: '',
  email: '',
  estudio: '',
  privacidad: false,
  novedades: false,
}

export default function EmpezarPage() {
  const [historial, setHistorial] = useState<Paso[]>(['contacto'])
  const [contacto, setContacto] = useState<DatosContacto>(contactoInicial)
  const [respuestas, setRespuestas] = useState<Partial<Record<Pregunta, string>>>({})
  const [celular, setCelular] = useState('')

  const paso = historial[historial.length - 1]
  const tituloPaso = useRef<HTMLHeadingElement>(null)
  const tituloPagina = useRef<HTMLHeadingElement>(null)
  const montado = useRef(false)

  useEffect(() => {
    if (!montado.current) {
      montado.current = true
      return
    }
    window.scrollTo({ top: 0 })
    const destino = tituloPaso.current ?? tituloPagina.current
    destino?.focus({ preventScroll: true })
  }, [historial.length, paso])

  function ir(siguiente: Paso) {
    setHistorial((h) => [...h, siguiente])
  }

  function atras() {
    setHistorial((h) => (h.length > 1 ? h.slice(0, -1) : h))
  }

  function responder(pregunta: Pregunta, valor: string) {
    setRespuestas((r) => ({ ...r, [pregunta]: valor }))
    ir(destinoDe(pregunta, valor))
  }

  const numero = ORDEN.indexOf(paso) + 1
  const enBarra = numero > 0
  const mostrarAtras = historial.length > 1

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-5 px-4 pt-5 pb-12 sm:pt-10">
      <Encabezado
        titulo={flujo.encabezado.titulo}
        texto={flujo.encabezado.texto}
        tituloRef={tituloPagina}
      />

      {(enBarra || mostrarAtras) && (
        <div className="flex items-end gap-4">
          {mostrarAtras && (
            <Boton variante="secundario" tamano="compacto" onClick={atras} className="shrink-0">
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12.5 4.5 7 10l5.5 5.5" />
              </svg>
              {flujo.navegacion.atras}
            </Boton>
          )}
          {enBarra && (
            <div className="min-w-0 flex-1">
              <BarraProgreso
                actual={numero}
                total={flujo.progreso.total}
                prefijo={flujo.progreso.prefijo}
                separador={flujo.progreso.separador}
              />
            </div>
          )}
        </div>
      )}

      {paso === 'contacto' && (
        <PasoContacto
          textos={flujo.contacto}
          valores={contacto}
          onCambiar={setContacto}
          onContinuar={() => ir('rol')}
        />
      )}

      {(paso === 'rol' || paso === 'operaciones' || paso === 'mutuarias' || paso === 'plazo') && (
        <PasoPregunta
          key={paso}
          titulo={flujo.preguntas[paso].titulo}
          opciones={flujo.preguntas[paso].opciones}
          seleccion={respuestas[paso]}
          onElegir={(valor) => responder(paso, valor)}
          tituloRef={tituloPaso}
        />
      )}

      {paso === 'celular' && (
        <PasoCelular
          textos={flujo.celular}
          valor={celular}
          onCambiar={setCelular}
          onContinuar={() => ir('agenda')}
          tituloRef={tituloPaso}
        />
      )}

      {paso === 'agenda' && <PasoAgenda textos={flujo.agenda} tituloRef={tituloPaso} />}

      {(paso === 'noEsParaTi' || paso === 'noEsMomento') && (
        <Descarte key={paso} textos={flujo.descarte[paso]} tituloRef={tituloPaso} />
      )}
    </main>
  )
}

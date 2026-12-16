import { rellenar, secuenciaE1 as c } from '@/content/escritura'
import { BotonCorreo, MarcadorVideo, MarcoCorreo, ParrafoCorreo, textoPlanoPie, type EnlacesPie } from './base'

export type SecuenciaE1Props = EnlacesPie & {
  nombre: string
  operaciones: string | number
  enlaceAgendar: string
}

export function asuntoSecuenciaE1(): string {
  return c.asunto
}

export function SecuenciaE1({ nombre, operaciones, enlaceAgendar, ...pie }: SecuenciaE1Props) {
  return (
    <MarcoCorreo {...pie}>
      <ParrafoCorreo>{rellenar(c.saludo, { nombre })}</ParrafoCorreo>
      <ParrafoCorreo>{rellenar(c.parrafo, { operaciones })}</ParrafoCorreo>
      <MarcadorVideo />
      <BotonCorreo href={enlaceAgendar}>{c.boton}</BotonCorreo>
    </MarcoCorreo>
  )
}

export function textoPlanoSecuenciaE1({ nombre, operaciones, enlaceAgendar, ...pie }: SecuenciaE1Props): string {
  return [
    rellenar(c.saludo, { nombre }),
    rellenar(c.parrafo, { operaciones }),
    `${c.boton}: ${enlaceAgendar}`,
    textoPlanoPie(pie),
  ].join('\n\n')
}

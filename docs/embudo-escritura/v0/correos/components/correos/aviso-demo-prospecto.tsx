import { avisoDemoProspecto as c, rellenar } from '@/content/escritura'
import { BotonCorreo, EnlaceCorreo, MarcoCorreo, ParrafoCorreo, textoPlanoPie, type EnlacesPie } from './base'

export type AvisoDemoProspectoProps = EnlacesPie & {
  nombre: string
  fecha: string
  hora: string
  enlace: string
  reprogramar: string
}

export function asuntoAvisoDemoProspecto(): string {
  return c.asunto
}

export function AvisoDemoProspecto({ nombre, fecha, hora, enlace, reprogramar, ...pie }: AvisoDemoProspectoProps) {
  const [antesDelEnlace] = c.reprogramar.split('{reprogramar}')
  return (
    <MarcoCorreo {...pie}>
      <ParrafoCorreo>{rellenar(c.saludo, { nombre })}</ParrafoCorreo>
      <ParrafoCorreo>{rellenar(c.cuerpo, { fecha, hora })}</ParrafoCorreo>
      <BotonCorreo href={enlace}>{c.boton}</BotonCorreo>
      <ParrafoCorreo suave>
        {antesDelEnlace}
        <EnlaceCorreo href={reprogramar}>{reprogramar}</EnlaceCorreo>
      </ParrafoCorreo>
    </MarcoCorreo>
  )
}

export function textoPlanoAvisoDemoProspecto({
  nombre,
  fecha,
  hora,
  enlace,
  reprogramar,
  ...pie
}: AvisoDemoProspectoProps): string {
  return [
    rellenar(c.saludo, { nombre }),
    rellenar(c.cuerpo, { fecha, hora }),
    `${c.boton}: ${enlace}`,
    rellenar(c.reprogramar, { reprogramar }),
    textoPlanoPie(pie),
  ].join('\n\n')
}

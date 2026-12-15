import { secuenciaE3 as c } from '@/content/escritura'
import { BotonCorreo, EnlaceCorreo, MarcoCorreo, ParrafoCorreo, textoPlanoPie, type EnlacesPie } from './base'

export type SecuenciaE3Props = EnlacesPie & {
  nombre: string
  enlaceCrearCuenta: string
  enlaceAgendar: string
}

export function asuntoSecuenciaE3(): string {
  return c.asunto
}

// El texto aprobado no incluye saludo; `nombre` queda disponible para el envío (campo «Para»).
export function SecuenciaE3({ enlaceCrearCuenta, enlaceAgendar, enlaceBaja, enlacePrivacidad }: SecuenciaE3Props) {
  return (
    <MarcoCorreo enlaceBaja={enlaceBaja} enlacePrivacidad={enlacePrivacidad}>
      <ParrafoCorreo>{c.parrafo}</ParrafoCorreo>
      <BotonCorreo href={enlaceCrearCuenta} variante="acento">
        {c.botonAcento}
      </BotonCorreo>
      <ParrafoCorreo>
        <EnlaceCorreo href={enlaceAgendar}>{c.enlaceSecundario}</EnlaceCorreo>
      </ParrafoCorreo>
    </MarcoCorreo>
  )
}

export function textoPlanoSecuenciaE3({
  enlaceCrearCuenta,
  enlaceAgendar,
  enlaceBaja,
  enlacePrivacidad,
}: SecuenciaE3Props): string {
  return [
    c.parrafo,
    `${c.botonAcento}: ${enlaceCrearCuenta}`,
    `${c.enlaceSecundario}: ${enlaceAgendar}`,
    textoPlanoPie({ enlaceBaja, enlacePrivacidad }),
  ].join('\n\n')
}

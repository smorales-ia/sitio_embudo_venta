import type { CSSProperties } from 'react'
import { avisoDemoDueno as c, rellenar } from '@/content/escritura'
import { EnlaceCorreo, MarcoCorreo, textoPlanoPie, type EnlacesPie } from './base'
import { temaCorreo as t } from './tema'

export type AvisoDemoDuenoProps = EnlacesPie & {
  nombre: string
  estudio: string
  email: string
  celular: string
  rol: string
  operacionesAlMes: string
  mutuarias: string
  plazo: string
  origen: string
  fecha: string
  hora: string
  videollamada: string
  contactoCrm: string
}

type Campo = keyof typeof c.campos
const enlaces: ReadonlySet<Campo> = new Set<Campo>(['videollamada', 'contactoCrm'])
const orden = Object.keys(c.campos) as Campo[]

export function asuntoAvisoDemoDueno({ estudio, fecha, hora }: Pick<AvisoDemoDuenoProps, 'estudio' | 'fecha' | 'hora'>) {
  return rellenar(c.asunto, { estudio, fecha, hora })
}

const celda: CSSProperties = {
  padding: '10px 12px',
  borderBottom: `1px solid ${t.borde}`,
  fontSize: '15px',
  lineHeight: '1.45',
  verticalAlign: 'top',
  textAlign: 'left',
}

export function AvisoDemoDueno({ enlaceBaja, enlacePrivacidad, ...datos }: AvisoDemoDuenoProps) {
  return (
    <MarcoCorreo enlaceBaja={enlaceBaja} enlacePrivacidad={enlacePrivacidad}>
      <table
        width="100%"
        cellPadding={0}
        cellSpacing={0}
        border={0}
        style={{
          width: '100%',
          margin: '0 0 20px',
          border: `1px solid ${t.borde}`,
          borderRadius: t.radio,
          borderCollapse: 'separate',
          borderSpacing: 0,
          overflow: 'hidden',
        }}
      >
        <tbody>
          {orden.map((campo) => (
            <tr key={campo}>
              <th
                scope="row"
                style={{
                  ...celda,
                  width: '40%',
                  backgroundColor: t.superficie,
                  color: t.textoSuave,
                  fontWeight: 600,
                }}
              >
                {c.campos[campo]}
              </th>
              <td style={{ ...celda, color: t.texto }}>
                {enlaces.has(campo) ? (
                  <EnlaceCorreo href={datos[campo]}>{datos[campo]}</EnlaceCorreo>
                ) : (
                  datos[campo]
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </MarcoCorreo>
  )
}

export function textoPlanoAvisoDemoDueno({ enlaceBaja, enlacePrivacidad, ...datos }: AvisoDemoDuenoProps): string {
  const filas = orden.map((campo) => `${c.campos[campo]}: ${datos[campo]}`).join('\n')
  return [filas, textoPlanoPie({ enlaceBaja, enlacePrivacidad })].join('\n\n')
}

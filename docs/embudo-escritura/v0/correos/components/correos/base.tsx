import type { CSSProperties, ReactNode } from 'react'
import { pieLegal, remitente } from '@/content/escritura'
import { temaCorreo as t } from './tema'

export type EnlacesPie = {
  enlaceBaja: string
  enlacePrivacidad: string
}

const enlaceEstilo: CSSProperties = { color: t.primario, textDecoration: 'underline' }

export function MarcoCorreo({ children, enlaceBaja, enlacePrivacidad }: EnlacesPie & { children: ReactNode }) {
  return (
    <table
      role="presentation"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      border={0}
      style={{ width: '100%', backgroundColor: t.superficie, fontFamily: t.fuente }}
    >
      <tbody>
        <tr>
          <td align="center" style={{ padding: '24px 8px' }}>
            <table
              role="presentation"
              width="600"
              cellPadding={0}
              cellSpacing={0}
              border={0}
              style={{
                width: '100%',
                maxWidth: '600px',
                backgroundColor: t.fondo,
                border: `1px solid ${t.borde}`,
                borderRadius: t.radio,
                borderCollapse: 'separate',
                overflow: 'hidden',
              }}
            >
              <tbody>
                <tr>
                  <td
                    style={{
                      backgroundColor: t.primario,
                      color: t.primarioTexto,
                      padding: '18px 24px',
                      fontSize: '18px',
                      fontWeight: 700,
                      letterSpacing: '0.02em',
                    }}
                  >
                    {remitente.nombre}
                  </td>
                </tr>
                <tr>
                  <td style={{ padding: '28px 24px 8px', color: t.texto, fontSize: '16px', lineHeight: '1.55' }}>
                    {children}
                  </td>
                </tr>
                <tr>
                  <td
                    style={{
                      padding: '20px 24px',
                      backgroundColor: t.superficie,
                      borderTop: `1px solid ${t.borde}`,
                      color: t.textoSuave,
                      fontSize: '14px',
                      lineHeight: '1.5',
                    }}
                  >
                    {pieLegal.motivo}{' '}
                    <a href={enlaceBaja} style={enlaceEstilo}>
                      {pieLegal.dejarDeRecibir}
                    </a>
                    {pieLegal.separador}
                    <a href={enlacePrivacidad} style={enlaceEstilo}>
                      {pieLegal.politicaPrivacidad}
                    </a>
                    {pieLegal.separador}
                    {pieLegal.firma}
                  </td>
                </tr>
              </tbody>
            </table>
          </td>
        </tr>
      </tbody>
    </table>
  )
}

export function ParrafoCorreo({ children, suave = false }: { children: ReactNode; suave?: boolean }) {
  return (
    <p style={{ margin: '0 0 20px', color: suave ? t.textoSuave : t.texto, fontSize: '16px', lineHeight: '1.55' }}>
      {children}
    </p>
  )
}

export function EnlaceCorreo({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} style={{ ...enlaceEstilo, wordBreak: 'break-all' }}>
      {children}
    </a>
  )
}

export function BotonCorreo({
  href,
  variante = 'primario',
  children,
}: {
  href: string
  variante?: 'primario' | 'acento'
  children: ReactNode
}) {
  const fondo = variante === 'acento' ? t.acento : t.primario
  const texto = variante === 'acento' ? t.acentoTexto : t.primarioTexto
  return (
    <table role="presentation" cellPadding={0} cellSpacing={0} border={0} style={{ margin: '0 0 20px' }}>
      <tbody>
        <tr>
          <td style={{ backgroundColor: fondo, borderRadius: t.radio }}>
            <a
              href={href}
              style={{
                display: 'inline-block',
                padding: '14px 24px',
                color: texto,
                fontSize: '16px',
                fontWeight: 700,
                textDecoration: 'none',
                borderRadius: t.radio,
              }}
            >
              {children}
            </a>
          </td>
        </tr>
      </tbody>
    </table>
  )
}

export function MarcadorVideo() {
  // Bloque de color en lugar de la miniatura del video: no se cargan imágenes externas.
  return (
    <table
      role="presentation"
      width="100%"
      cellPadding={0}
      cellSpacing={0}
      border={0}
      aria-hidden="true"
      style={{ width: '100%', margin: '0 0 20px' }}
    >
      <tbody>
        <tr>
          <td
            align="center"
            valign="middle"
            height={240}
            style={{ height: '240px', backgroundColor: t.primario, borderRadius: t.radio }}
          >
            <table role="presentation" cellPadding={0} cellSpacing={0} border={0}>
              <tbody>
                <tr>
                  <td
                    width={56}
                    height={56}
                    align="center"
                    valign="middle"
                    style={{ width: '56px', height: '56px', backgroundColor: t.acento, borderRadius: '28px' }}
                  >
                    <span
                      style={{
                        display: 'inline-block',
                        width: 0,
                        height: 0,
                        marginLeft: '5px',
                        borderTop: '10px solid transparent',
                        borderBottom: '10px solid transparent',
                        borderLeft: `16px solid ${t.acentoTexto}`,
                      }}
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </td>
        </tr>
      </tbody>
    </table>
  )
}

export function textoPlanoPie({ enlaceBaja, enlacePrivacidad }: EnlacesPie): string {
  return [
    '—',
    pieLegal.motivo,
    `${pieLegal.dejarDeRecibir}: ${enlaceBaja}`,
    `${pieLegal.politicaPrivacidad}: ${enlacePrivacidad}`,
    pieLegal.firma,
  ].join('\n')
}

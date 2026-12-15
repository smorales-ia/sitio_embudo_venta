// Los clientes de correo no leen variables CSS, así que este objeto replica los valores de :root en app/globals.css.
// Si cambias un color del tema, cámbialo en ambos lugares.
export const temaCorreo = {
  fondo: '#ffffff',
  texto: '#0B2447',
  textoSuave: '#4B5A6E',
  primario: '#0B2447',
  primarioTexto: '#ffffff',
  acento: '#E88C30',
  acentoTexto: '#ffffff',
  superficie: '#F4F6F9',
  borde: '#D9DEE6',
  radio: '12px',
  fuente: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
} as const

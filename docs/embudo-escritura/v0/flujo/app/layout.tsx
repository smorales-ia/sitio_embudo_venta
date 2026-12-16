import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Agenda tu demo de Escritura en un clic',
  description:
    'Son 30 minutos por videollamada, con tu propia matriz si quieres.',
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#0B2447',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es-CL" className="bg-(--color-fondo)">
      <body className="font-sans antialiased">{children}</body>
    </html>
  )
}

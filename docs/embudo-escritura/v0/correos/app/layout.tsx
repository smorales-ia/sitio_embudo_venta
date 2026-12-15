import type { Metadata, Viewport } from 'next'
import { paginaCorreos, producto } from '@/content/escritura'
import './globals.css'

export const metadata: Metadata = {
  title: `${paginaCorreos.titulo} · ${producto.nombre}`,
  description: paginaCorreos.descripcion,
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
      <body className="font-sans antialiased">
        {children}
      </body>
    </html>
  )
}

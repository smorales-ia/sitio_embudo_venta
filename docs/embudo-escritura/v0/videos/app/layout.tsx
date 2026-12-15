import type { Metadata, Viewport } from 'next'
import { videos } from '@/content/escritura'
import './globals.css'

export const metadata: Metadata = {
  title: videos.titulo,
  description: videos.texto,
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#ffffff',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es-CL" className="bg-fondo">
      <body className="font-sans text-texto antialiased">
        {children}
      </body>
    </html>
  )
}

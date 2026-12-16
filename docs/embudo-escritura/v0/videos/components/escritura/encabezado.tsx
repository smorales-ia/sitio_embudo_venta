import { Enlace } from '@/components/ui'

export function Encabezado({ marca, href }: { marca: string; href: string }) {
  return (
    <header className="border-b border-borde">
      <div className="mx-auto flex w-full max-w-5xl items-center px-4 py-4 sm:px-6">
        <Enlace href={href} className="text-xl font-bold tracking-tight">
          {marca}
        </Enlace>
      </div>
    </header>
  )
}

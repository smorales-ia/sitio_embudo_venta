import type { ReactNode } from 'react'

type Variante = 'primario' | 'acento' | 'secundario'

const variantes: Record<Variante, string> = {
  primario: 'bg-(--color-primario) text-(--color-primario-texto) border-(--color-primario) hover:opacity-90',
  // El texto blanco sobre --color-acento no alcanza contraste AA (2,6:1); se usa --color-texto (6,3:1).
  acento: 'bg-(--color-acento) text-(--color-texto) border-(--color-acento) hover:brightness-105',
  secundario: 'bg-(--color-fondo) text-(--color-texto) border-(--color-borde) hover:bg-(--color-superficie)',
}

const baseBoton =
  'inline-flex min-h-12 w-full items-center justify-center rounded-(--radio) border-2 px-5 py-3 text-center text-base font-semibold leading-snug transition sm:w-auto'

export function Boton({
  variante = 'primario',
  href,
  children,
  onClick,
}: {
  variante?: Variante
  href?: string
  children: ReactNode
  onClick?: () => void
}) {
  const clases = `${baseBoton} ${variantes[variante]}`
  if (href) {
    return (
      <a href={href} className={clases}>
        {children}
      </a>
    )
  }
  return (
    <button type="button" onClick={onClick} className={clases}>
      {children}
    </button>
  )
}

export function Tarjeta({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-(--radio) border border-(--color-borde) bg-(--color-fondo)">
      {children}
    </div>
  )
}

export function Seccion({ titulo, children }: { titulo?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      {titulo ? <h2 className="text-lg font-semibold text-(--color-texto) text-balance">{titulo}</h2> : null}
      {children}
    </section>
  )
}

export function Titulo({ children }: { children: ReactNode }) {
  return (
    <h1 className="text-3xl font-bold leading-tight tracking-tight text-(--color-texto) text-balance md:text-4xl">
      {children}
    </h1>
  )
}

export function Texto({ children, suave = false }: { children: ReactNode; suave?: boolean }) {
  return (
    <p
      className={`text-base leading-relaxed text-pretty ${suave ? 'text-(--color-texto-suave)' : 'text-(--color-texto)'}`}
    >
      {children}
    </p>
  )
}

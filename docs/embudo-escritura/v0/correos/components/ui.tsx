import type { ReactNode } from 'react'

const foco =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-acento)'

const variantesBoton = {
  primario: 'bg-(--color-primario) text-(--color-primario-texto) hover:opacity-90',
  acento: 'bg-(--color-acento) text-(--color-acento-texto) hover:opacity-90',
  secundario:
    'bg-(--color-fondo) text-(--color-texto) border border-(--color-borde) hover:bg-(--color-superficie)',
} as const

type BotonProps = {
  variante?: keyof typeof variantesBoton
  children: ReactNode
} & ({ href: string; onClick?: never } | { href?: never; onClick: () => void })

export function Boton({ variante = 'primario', children, href, onClick }: BotonProps) {
  const clases = `inline-flex min-h-11 items-center justify-center rounded-(--radio) px-5 text-base font-semibold transition-opacity ${foco} ${variantesBoton[variante]}`
  if (href !== undefined) {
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
    <div className="rounded-(--radio) border border-(--color-borde) bg-(--color-fondo) p-4 md:p-6">{children}</div>
  )
}

export function Titulo({ nivel = 2, id, children }: { nivel?: 1 | 2 | 3; id?: string; children: ReactNode }) {
  if (nivel === 1) {
    return (
      <h1 id={id} className="text-balance text-3xl font-bold leading-tight text-(--color-texto) md:text-4xl">
        {children}
      </h1>
    )
  }
  if (nivel === 3) {
    return (
      <h3 id={id} className="text-sm font-semibold uppercase tracking-wide text-(--color-texto-suave)">
        {children}
      </h3>
    )
  }
  return (
    <h2 id={id} className="text-balance text-xl font-bold text-(--color-texto) md:text-2xl">
      {children}
    </h2>
  )
}

export function Texto({ suave = false, children }: { suave?: boolean; children: ReactNode }) {
  return (
    <p
      className={`text-pretty text-base leading-relaxed ${suave ? 'text-(--color-texto-suave)' : 'text-(--color-texto)'}`}
    >
      {children}
    </p>
  )
}

export function Enlace({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className={`rounded-sm font-medium text-(--color-primario) underline underline-offset-4 ${foco}`}
    >
      {children}
    </a>
  )
}

export function Seccion({ id, titulo, children }: { id: string; titulo: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={`${id}-titulo`} id={id} className="flex scroll-mt-6 flex-col gap-4">
      <Titulo id={`${id}-titulo`}>{titulo}</Titulo>
      {children}
    </section>
  )
}

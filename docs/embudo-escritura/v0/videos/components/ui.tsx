import type { ComponentProps, ReactNode } from 'react'

type Variante = 'primario' | 'acento' | 'secundario'

const variantes: Record<Variante, string> = {
  primario: 'bg-primario text-primario-texto hover:opacity-90',
  acento: 'bg-acento text-acento-texto hover:opacity-90',
  secundario: 'border border-borde bg-fondo text-texto hover:bg-superficie',
}

const base =
  'inline-flex min-h-12 w-full items-center justify-center rounded-tema px-5 py-3 text-center text-base font-semibold leading-snug transition-colors sm:w-auto'

type BotonProps = {
  variante?: Variante
  children: ReactNode
  className?: string
} & (
  | ({ href: string } & Omit<ComponentProps<'a'>, 'className' | 'children'>)
  | ({ href?: undefined } & Omit<ComponentProps<'button'>, 'className' | 'children'>)
)

export function Boton({ variante = 'primario', className = '', children, ...props }: BotonProps) {
  const clases = `${base} ${variantes[variante]} ${className}`
  if (typeof props.href === 'string') {
    return (
      <a className={clases} {...(props as ComponentProps<'a'>)}>
        {children}
      </a>
    )
  }
  return (
    <button type="button" className={clases} {...(props as ComponentProps<'button'>)}>
      {children}
    </button>
  )
}

export function Tarjeta({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <article className={`flex flex-col overflow-hidden rounded-tema border border-borde bg-fondo ${className}`}>
      {children}
    </article>
  )
}

export function Titulo({
  nivel = 2,
  children,
  className = '',
}: {
  nivel?: 1 | 2 | 3
  children: ReactNode
  className?: string
}) {
  const estilos = {
    1: 'text-3xl font-bold leading-tight sm:text-4xl',
    2: 'text-xl font-bold leading-snug',
    3: 'text-lg font-semibold leading-snug',
  }[nivel]
  const Etiqueta = `h${nivel}` as const
  return <Etiqueta className={`text-balance text-texto ${estilos} ${className}`}>{children}</Etiqueta>
}

export function Texto({
  children,
  suave = false,
  className = '',
}: {
  children: ReactNode
  suave?: boolean
  className?: string
}) {
  return (
    <p className={`text-pretty text-base leading-relaxed ${suave ? 'text-texto-suave' : 'text-texto'} ${className}`}>
      {children}
    </p>
  )
}

export function Enlace({
  href,
  children,
  className = '',
}: {
  href: string
  children: ReactNode
  className?: string
}) {
  return (
    <a href={href} className={`rounded-sm font-semibold text-texto underline-offset-4 hover:underline ${className}`}>
      {children}
    </a>
  )
}

export function Seccion({
  titulo,
  children,
  className = '',
}: {
  titulo?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 ${className}`}>
      {titulo ? <Titulo>{titulo}</Titulo> : null}
      {children}
    </section>
  )
}

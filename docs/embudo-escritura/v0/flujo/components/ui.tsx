import type { ComponentPropsWithoutRef, ReactNode, Ref } from 'react'

const foco =
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--color-primario)'

const variantes = {
  primario:
    'bg-(--color-primario) text-(--color-primario-texto) border-(--color-primario) hover:opacity-90',
  acento:
    'bg-(--color-acento) text-(--color-acento-texto) border-(--color-acento) hover:opacity-90',
  secundario:
    'bg-(--color-fondo) text-(--color-texto) border-(--color-borde) hover:border-(--color-primario) hover:bg-(--color-superficie)',
} as const

export type Variante = keyof typeof variantes

const baseBoton = `inline-flex items-center rounded-(--radio) border-2 font-semibold leading-snug transition-colors ${foco}`
const tamanos = {
  normal: 'min-h-12 w-full justify-center px-5 py-3 text-base',
  compacto: 'min-h-11 w-auto justify-center gap-1.5 px-3 py-2 text-sm',
} as const

type BotonProps = { variante?: Variante; tamano?: keyof typeof tamanos; className?: string } & (
  | ({ href: string } & Omit<ComponentPropsWithoutRef<'a'>, 'className'>)
  | ({ href?: undefined } & Omit<ComponentPropsWithoutRef<'button'>, 'className'>)
)

export function Boton({
  variante = 'primario',
  tamano = 'normal',
  className = '',
  ...props
}: BotonProps) {
  const clases = `${baseBoton} ${tamanos[tamano]} ${variantes[variante]} ${className}`
  if (props.href !== undefined) {
    return <a {...props} className={clases} />
  }
  const { type = 'button', ...resto } = props
  return <button type={type} {...resto} className={clases} />
}

export function Tarjeta({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-(--radio) border border-(--color-borde) bg-(--color-superficie) p-5 ${className}`}
    >
      {children}
    </div>
  )
}

export function Titulo({
  children,
  nivel = 2,
  ref,
  className = '',
}: {
  children: ReactNode
  nivel?: 1 | 2
  ref?: Ref<HTMLHeadingElement>
  className?: string
}) {
  const estilo =
    nivel === 1
      ? 'text-2xl font-bold leading-tight tracking-tight sm:text-3xl'
      : 'text-xl font-bold leading-snug sm:text-2xl'
  const Etiqueta = nivel === 1 ? 'h1' : 'h2'
  return (
    <Etiqueta
      ref={ref}
      tabIndex={-1}
      className={`text-balance text-(--color-texto) outline-none ${estilo} ${className}`}
    >
      {children}
    </Etiqueta>
  )
}

export function Texto({
  children,
  className = '',
  id,
}: {
  children: ReactNode
  className?: string
  id?: string
}) {
  return (
    <p id={id} className={`text-pretty text-base leading-relaxed text-(--color-texto-suave) ${className}`}>
      {children}
    </p>
  )
}

export function Seccion({
  titulo,
  tituloRef,
  children,
}: {
  titulo: ReactNode
  tituloRef?: Ref<HTMLHeadingElement>
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-5">
      <Titulo ref={tituloRef}>{titulo}</Titulo>
      {children}
    </section>
  )
}

export function Enlace({
  className = '',
  ...props
}: ComponentPropsWithoutRef<'a'>) {
  return (
    <a
      {...props}
      className={`font-semibold text-(--color-primario) underline underline-offset-2 hover:no-underline rounded-sm ${foco} ${className}`}
    />
  )
}

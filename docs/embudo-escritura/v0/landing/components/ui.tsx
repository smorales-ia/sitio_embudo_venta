import type { ReactNode } from "react"

const foco =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-acento)"

type Variante = "primario" | "acento" | "secundario"

const variantes: Record<Variante, string> = {
  primario:
    "bg-(--color-primario) text-(--color-primario-texto) hover:opacity-90",
  acento: "bg-(--color-acento) text-(--color-acento-texto) hover:opacity-90",
  secundario:
    "border border-(--color-borde) bg-(--color-fondo) text-(--color-texto) hover:bg-(--color-superficie)",
}

export function Boton({
  href,
  variante = "primario",
  children,
  className = "",
}: {
  href: string
  variante?: Variante
  children: ReactNode
  className?: string
}) {
  return (
    <a
      href={href}
      className={`inline-flex min-h-12 items-center justify-center rounded-(--radio) px-5 py-3 text-center text-base font-semibold leading-snug transition-colors ${variantes[variante]} ${foco} ${className}`}
    >
      {children}
    </a>
  )
}

export function Enlace({
  href,
  children,
  className = "",
}: {
  href: string
  children: ReactNode
  className?: string
}) {
  return (
    <a
      href={href}
      className={`rounded-sm underline-offset-4 hover:underline ${foco} ${className}`}
    >
      {children}
    </a>
  )
}

export function Tarjeta({
  children,
  className = "",
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={`flex flex-col gap-3 rounded-(--radio) border border-(--color-borde) bg-(--color-fondo) p-5 ${className}`}
    >
      {children}
    </div>
  )
}

export function Titulo({
  nivel = 2,
  id,
  children,
  className = "",
}: {
  nivel?: 1 | 2 | 3
  id?: string
  children: ReactNode
  className?: string
}) {
  const estilos = {
    1: "text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl",
    2: "text-2xl font-bold leading-tight tracking-tight sm:text-3xl",
    3: "text-lg font-semibold leading-snug",
  }[nivel]
  const Etiqueta = `h${nivel}` as const
  return (
    <Etiqueta
      id={id}
      className={`text-balance text-(--color-texto) ${estilos} ${className}`}
    >
      {children}
    </Etiqueta>
  )
}

export function Texto({
  children,
  suave = false,
  pequeno = false,
  className = "",
}: {
  children: ReactNode
  suave?: boolean
  pequeno?: boolean
  className?: string
}) {
  return (
    <p
      className={`text-pretty leading-relaxed ${pequeno ? "text-sm" : "text-base"} ${suave ? "text-(--color-texto-suave)" : "text-(--color-texto)"} ${className}`}
    >
      {children}
    </p>
  )
}

export function Seccion({
  id,
  titulo,
  children,
  superficie = false,
  className = "",
}: {
  id: string
  titulo?: ReactNode
  children: ReactNode
  superficie?: boolean
  className?: string
}) {
  const tituloId = `${id}-titulo`
  return (
    <section
      id={id}
      aria-labelledby={titulo ? tituloId : undefined}
      className={superficie ? "bg-(--color-superficie)" : "bg-(--color-fondo)"}
    >
      <div
        className={`mx-auto flex max-w-6xl flex-col gap-8 px-5 py-14 sm:px-8 sm:py-20 ${className}`}
      >
        {titulo ? (
          <Titulo nivel={2} id={tituloId}>
            {titulo}
          </Titulo>
        ) : null}
        {children}
      </div>
    </section>
  )
}

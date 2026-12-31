import { Boton, Texto } from "@/components/ui"

export function Precios({
  titulo,
  texto,
  boton,
  href,
}: {
  titulo: string
  texto: string
  boton: string
  href: string
}) {
  return (
    <section
      aria-labelledby="precios-titulo"
      className="border-y border-(--color-borde) bg-(--color-fondo)"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-5 px-5 py-14 sm:px-8 sm:py-20">
        <h2
          id="precios-titulo"
          className="text-balance text-3xl font-bold leading-tight tracking-tight text-(--color-texto) sm:text-5xl"
        >
          {titulo}
        </h2>
        <Texto suave className="max-w-2xl">
          {texto}
        </Texto>
        <Boton href={href} variante="secundario">
          {boton}
        </Boton>
      </div>
    </section>
  )
}

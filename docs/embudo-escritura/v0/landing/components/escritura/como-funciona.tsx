import { Seccion, Texto, Titulo } from "@/components/ui"

type Paso = { readonly titulo: string; readonly texto: string }

export function ComoFunciona({
  titulo,
  pasos,
}: {
  titulo: string
  pasos: readonly Paso[]
}) {
  return (
    <Seccion id="como-funciona" titulo={titulo}>
      <ol className="grid gap-8 md:grid-cols-3">
        {pasos.map((paso, i) => (
          <li key={paso.titulo} className="flex gap-4 md:flex-col">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-(--color-primario) text-base font-bold text-(--color-primario-texto)"
            >
              {i + 1}
            </span>
            <div className="flex flex-col gap-2">
              <Titulo nivel={3}>{paso.titulo}</Titulo>
              <Texto suave>{paso.texto}</Texto>
            </div>
          </li>
        ))}
      </ol>
    </Seccion>
  )
}

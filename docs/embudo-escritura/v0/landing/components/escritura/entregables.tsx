import { Seccion, Tarjeta, Texto, Titulo } from "@/components/ui"

type Entregable = {
  readonly titulo: string
  readonly texto: string
  readonly tiempo: string
}

export function Entregables({
  titulo,
  entregables,
}: {
  titulo: string
  entregables: readonly Entregable[]
}) {
  return (
    <Seccion id="entregables" titulo={titulo} superficie>
      <ul className="grid gap-4 md:grid-cols-3">
        {entregables.map((e) => (
          <li key={e.titulo} className="flex">
            <Tarjeta className="w-full">
              <Titulo nivel={3}>{e.titulo}</Titulo>
              <Texto suave>{e.texto}</Texto>
              <Texto className="mt-auto border-t border-(--color-borde) pt-3 font-semibold text-(--color-ok)">
                {e.tiempo}
              </Texto>
            </Tarjeta>
          </li>
        ))}
      </ul>
    </Seccion>
  )
}

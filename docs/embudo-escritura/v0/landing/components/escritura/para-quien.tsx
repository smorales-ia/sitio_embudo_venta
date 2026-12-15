import { Tarjeta, Texto, Titulo } from "@/components/ui"

export function ParaQuien({
  titulo,
  lista,
  tituloNo,
  listaNo,
}: {
  titulo: string
  lista: readonly string[]
  tituloNo: string
  listaNo: readonly string[]
}) {
  return (
    <section aria-label={titulo} className="bg-(--color-superficie)">
      <div className="mx-auto grid max-w-6xl gap-4 px-5 py-14 sm:px-8 sm:py-20 md:grid-cols-2">
        <Columna titulo={titulo} lista={lista} marca="bg-(--color-ok)" />
        <Columna titulo={tituloNo} lista={listaNo} marca="bg-(--color-borde)" />
      </div>
    </section>
  )
}

function Columna({
  titulo,
  lista,
  marca,
}: {
  titulo: string
  lista: readonly string[]
  marca: string
}) {
  return (
    <Tarjeta className="gap-5 p-6">
      <Titulo nivel={2}>{titulo}</Titulo>
      <ul className="flex flex-col gap-4">
        {lista.map((item) => (
          <li key={item} className="flex gap-3">
            <span
              aria-hidden="true"
              className={`mt-2.5 size-2 shrink-0 rounded-full ${marca}`}
            />
            <Texto>{item}</Texto>
          </li>
        ))}
      </ul>
    </Tarjeta>
  )
}

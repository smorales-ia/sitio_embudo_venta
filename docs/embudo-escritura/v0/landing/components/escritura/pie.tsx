import { Enlace } from "@/components/ui"

type ItemPie = { readonly texto: string; readonly href: string }

export function Pie({
  marca,
  etiqueta,
  enlaces,
}: {
  marca: string
  etiqueta: string
  enlaces: readonly ItemPie[]
}) {
  return (
    <footer className="bg-(--color-primario) text-(--color-primario-texto)">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <span className="text-lg font-bold tracking-tight">{marca}</span>
        <nav aria-label={etiqueta}>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {enlaces.map((e) => (
              <li key={e.href}>
                <Enlace href={e.href}>{e.texto}</Enlace>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  )
}

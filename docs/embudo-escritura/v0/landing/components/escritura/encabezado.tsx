import { Enlace } from "@/components/ui"

type ItemMenu = { readonly texto: string; readonly href: string }

export function Encabezado({
  marca,
  marcaHref,
  menuEtiqueta,
  menu,
  actual,
}: {
  marca: string
  marcaHref: string
  menuEtiqueta: string
  menu: readonly ItemMenu[]
  actual: string
}) {
  return (
    <header className="border-b border-(--color-borde) bg-(--color-fondo)">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3 sm:px-8">
        <Enlace
          href={marcaHref}
          className="text-xl font-bold tracking-tight text-(--color-primario) hover:no-underline"
        >
          {marca}
        </Enlace>
        <nav aria-label={menuEtiqueta}>
          <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            {menu.map((item) => {
              const esActual = item.href === actual
              return (
                <li key={item.href}>
                  <Enlace
                    href={item.href}
                    className={
                      esActual
                        ? "font-semibold text-(--color-texto) underline decoration-(--color-acento) decoration-2"
                        : "text-(--color-texto-suave)"
                    }
                  >
                    <span aria-current={esActual ? "page" : undefined}>
                      {item.texto}
                    </span>
                  </Enlace>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
    </header>
  )
}

import { Seccion, Tarjeta, Texto } from "@/components/ui"

type Cita = { readonly cita: string; readonly autor: string }

export function PruebaSocial({
  datos,
}: {
  datos: { readonly titulo: string; readonly items: readonly Cita[] } | null
}) {
  // se muestra cuando exista el dato validado
  if (!datos) return null

  return (
    <Seccion id="prueba-social" titulo={datos.titulo} superficie>
      <ul className="grid gap-4 md:grid-cols-2">
        {datos.items.map((item) => (
          <li key={item.autor}>
            <Tarjeta>
              <blockquote>
                <Texto>{item.cita}</Texto>
              </blockquote>
              <Texto pequeno suave>
                {item.autor}
              </Texto>
            </Tarjeta>
          </li>
        ))}
      </ul>
    </Seccion>
  )
}

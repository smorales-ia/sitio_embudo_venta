import { Texto, Titulo } from "@/components/ui"
import { BotonesAccion } from "./botones-accion"

export function HeroEscritura({
  titulo,
  subtitulo,
  botonDemo,
  botonPrueba,
  notaPrueba,
  hrefDemo,
  hrefPrueba,
}: {
  titulo: string
  subtitulo: string
  botonDemo: string
  botonPrueba: string
  notaPrueba: string
  hrefDemo: string
  hrefPrueba: string
}) {
  return (
    <section className="bg-(--color-fondo)">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-14 pt-8 sm:px-8 sm:pt-14 lg:grid-cols-2 lg:pb-20">
        <div className="flex flex-col gap-5">
          <Titulo nivel={1}>{titulo}</Titulo>
          <Texto suave>{subtitulo}</Texto>
          <BotonesAccion
            botonDemo={botonDemo}
            botonPrueba={botonPrueba}
            notaPrueba={notaPrueba}
            hrefDemo={hrefDemo}
            hrefPrueba={hrefPrueba}
          />
        </div>
        <MarcadorCaptura />
      </div>
    </section>
  )
}

function MarcadorCaptura() {
  const filas = [
    { ancho: "w-3/4", ok: true },
    { ancho: "w-1/2", ok: true },
    { ancho: "w-2/3", ok: false },
    { ancho: "w-5/6", ok: true },
  ]
  return (
    <div
      aria-hidden="true"
      className="hidden rounded-(--radio) bg-(--color-primario) p-4 lg:block"
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="flex aspect-[3/4] flex-col gap-2 rounded-(--radio) bg-(--color-superficie) p-4">
          <div className="h-2 w-1/3 rounded-full bg-(--color-borde)" />
          {Array.from({ length: 9 }).map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full bg-(--color-borde) ${i % 3 === 2 ? "w-2/3" : "w-full"}`}
            />
          ))}
        </div>
        <div className="flex flex-col gap-3 rounded-(--radio) bg-(--color-fondo) p-4">
          {filas.map((fila, i) => (
            <div
              key={i}
              className="flex flex-col gap-2 border-b border-(--color-borde) pb-3 last:border-b-0"
            >
              <div className="h-1.5 w-1/3 rounded-full bg-(--color-borde)" />
              <div className="flex items-center gap-2">
                <div
                  className={`h-3 rounded-sm bg-(--color-superficie) ${fila.ancho}`}
                />
                <span
                  className={`ml-auto size-3 shrink-0 rounded-full ${fila.ok ? "bg-(--color-ok)" : "border-2 border-(--color-acento)"}`}
                />
              </div>
            </div>
          ))}
          <div className="mt-auto h-8 rounded-(--radio) bg-(--color-acento)" />
        </div>
      </div>
    </div>
  )
}

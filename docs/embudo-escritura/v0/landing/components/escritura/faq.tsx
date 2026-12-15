import { Seccion, Texto } from "@/components/ui"

type Pregunta = { readonly pregunta: string; readonly respuesta: string }

export function Faq({
  titulo,
  preguntas,
}: {
  titulo: string
  preguntas: readonly Pregunta[]
}) {
  return (
    <Seccion id="faq" titulo={titulo} superficie className="max-w-3xl">
      <div className="flex flex-col gap-3">
        {preguntas.map((p) => (
          <details
            key={p.pregunta}
            className="group rounded-(--radio) border border-(--color-borde) bg-(--color-fondo)"
          >
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-(--radio) px-5 py-4 text-base font-semibold text-(--color-texto) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-acento)">
              <span className="text-pretty">{p.pregunta}</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="size-5 shrink-0 text-(--color-texto-suave) transition-transform group-open:rotate-180"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 8l5 5 5-5" />
              </svg>
            </summary>
            <div className="px-5 pb-5">
              <Texto suave>{p.respuesta}</Texto>
            </div>
          </details>
        ))}
      </div>
    </Seccion>
  )
}

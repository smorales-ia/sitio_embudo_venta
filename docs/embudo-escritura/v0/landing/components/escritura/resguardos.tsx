import { Seccion, Texto } from "@/components/ui"

export function Resguardos({
  titulo,
  resguardos,
}: {
  titulo: string
  resguardos: readonly string[]
}) {
  return (
    <Seccion id="resguardos" titulo={titulo}>
      <ul className="grid gap-x-10 gap-y-5 md:grid-cols-2">
        {resguardos.map((item) => (
          <li key={item} className="flex gap-3">
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              className="mt-0.5 size-5 shrink-0 text-(--color-ok)"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 10.5l4 4 8-9" />
            </svg>
            <Texto>{item}</Texto>
          </li>
        ))}
      </ul>
    </Seccion>
  )
}

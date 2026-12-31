import { Texto } from '@/components/ui'

export function Pasos({ pasos }: { pasos: readonly string[] }) {
  return (
    <ol className="flex flex-col gap-4">
      {pasos.map((paso, indice) => (
        <li key={paso} className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-(--color-superficie) text-sm font-bold text-(--color-primario) ring-1 ring-(--color-borde)"
          >
            {indice + 1}
          </span>
          <div className="pt-0.5">
            <Texto>{paso}</Texto>
          </div>
        </li>
      ))}
    </ol>
  )
}

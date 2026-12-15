export function BarraProgreso({
  actual,
  total,
  prefijo,
  separador,
}: {
  actual: number
  total: number
  prefijo: string
  separador: string
}) {
  const texto = `${prefijo} ${actual} ${separador} ${total}`
  const porcentaje = Math.round((actual / total) * 100)
  return (
    <div className="flex flex-col gap-2">
      <p id="progreso-texto" className="text-sm font-semibold text-(--color-texto)">
        {texto}
      </p>
      <div
        role="progressbar"
        aria-labelledby="progreso-texto"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={actual}
        aria-valuetext={texto}
        className="h-2 w-full overflow-hidden rounded-full bg-(--color-superficie) ring-1 ring-(--color-borde) ring-inset"
      >
        <div
          className="h-full rounded-full bg-(--color-acento) transition-[width] duration-300"
          style={{ width: `${porcentaje}%` }}
        />
      </div>
    </div>
  )
}

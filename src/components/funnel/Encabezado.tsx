import { encabezado } from "@/content/landing";

export function Encabezado() {
  return (
    <header className="mb-6">
      <p className="mb-3 inline-block rounded-full bg-accent-soft px-3 py-1 text-sm font-semibold text-accent-strong">
        {encabezado.etiqueta}
      </p>
      <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-tight text-primary sm:text-4xl">
        {encabezado.titular}
      </h1>
      <p className="mt-3 text-lg leading-relaxed text-muted">{encabezado.subtitulo}</p>
      <ol className="mt-3 space-y-2">
        {encabezado.teLlevas.map((item, i) => (
          <li key={item} className="flex items-start gap-3 text-base leading-snug text-ink">
            <span
              aria-hidden="true"
              className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-bold text-accent-strong"
            >
              {i + 1}
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ol>
      <h2 className="sr-only">{encabezado.publicoLabel}</h2>
      <ul className="mt-4 flex flex-wrap gap-2">
        {encabezado.publico.map((p) => (
          <li
            key={p}
            className="rounded-full border border-line bg-surface px-3 py-1 text-sm font-medium text-ink"
          >
            {p}
          </li>
        ))}
      </ul>
    </header>
  );
}

import type { ReactNode } from "react";
import type { Pregunta } from "@/content/sitio";

/** Botón principal del sitio: naranjo iapro con texto azul marino (contraste AA). */
export const botonCta =
  "inline-flex min-h-12 w-full items-center justify-center rounded-brand bg-accent px-6 py-3 text-center text-base font-semibold text-primary shadow-sm transition-colors hover:bg-accent-hover sm:w-auto";

/** Botón secundario sobre fondo claro. */
export const botonContorno =
  "inline-flex min-h-12 w-full items-center justify-center rounded-brand border-2 border-primary px-6 py-3 text-center text-base font-semibold text-primary transition-colors hover:bg-primary-soft sm:w-auto";

/** Botón secundario sobre el azul marino. */
export const botonContornoClaro =
  "inline-flex min-h-12 w-full items-center justify-center rounded-brand border-2 border-white px-6 py-3 text-center text-base font-semibold text-white transition-colors hover:bg-white/10 sm:w-auto";

const fondos = {
  blanco: "bg-surface",
  claro: "bg-bg",
  oscuro: "fondo-oscuro bg-primary text-white",
} as const;

export type Fondo = keyof typeof fondos;

export function Etiqueta({ children, oscuro = false }: { children: ReactNode; oscuro?: boolean }) {
  return (
    <p
      className={`mb-2 text-sm font-semibold tracking-wide uppercase ${oscuro ? "text-accent" : "text-accent-strong"}`}
    >
      {children}
    </p>
  );
}

export function Seccion({
  id,
  fondo = "blanco",
  etiqueta,
  titulo,
  subtitulo,
  children,
}: {
  id?: string;
  fondo?: Fondo;
  etiqueta?: string;
  titulo?: string;
  subtitulo?: string;
  children?: ReactNode;
}) {
  const oscuro = fondo === "oscuro";
  return (
    <section id={id} className={`${fondos[fondo]} px-4 py-12 sm:py-16`}>
      <div className="mx-auto max-w-5xl">
        {etiqueta && <Etiqueta oscuro={oscuro}>{etiqueta}</Etiqueta>}
        {titulo && (
          <h2
            className={`text-2xl leading-tight font-extrabold tracking-tight sm:text-3xl ${oscuro ? "text-white" : "text-primary"}`}
          >
            {titulo}
          </h2>
        )}
        {subtitulo && (
          <p className={`mt-3 max-w-3xl text-lg leading-relaxed ${oscuro ? "text-white/90" : "text-muted"}`}>
            {subtitulo}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}

/** Fila de botones: uno bajo el otro en el teléfono, en línea desde sm. */
export function Botones({ children, centrado = false }: { children: ReactNode; centrado?: boolean }) {
  return (
    <div className={`mt-6 flex flex-col gap-3 sm:flex-row ${centrado ? "sm:justify-center" : ""}`}>{children}</div>
  );
}

export function Pasos({ pasos }: { pasos: readonly { numero: string; titulo: string; descripcion: string }[] }) {
  return (
    <ol className="mt-8 grid gap-4 sm:grid-cols-3">
      {pasos.map((paso) => (
        <li key={paso.numero} className="rounded-brand-lg border border-line bg-surface p-5">
          <p className="text-3xl font-extrabold text-accent-strong" aria-hidden="true">
            {paso.numero}
          </p>
          <h3 className="mt-2 text-lg font-bold text-primary">{paso.titulo}</h3>
          <p className="mt-2 leading-relaxed text-muted">{paso.descripcion}</p>
        </li>
      ))}
    </ol>
  );
}

export function Tarjetas({ items }: { items: readonly { titulo: string; texto: string }[] }) {
  return (
    <ul className="mt-8 grid gap-4 sm:grid-cols-3">
      {items.map((item) => (
        <li key={item.titulo} className="rounded-brand-lg border border-line bg-surface p-5">
          <span aria-hidden="true" className="mb-3 block h-1.5 w-10 rounded-full bg-accent" />
          <h3 className="text-lg font-bold text-primary">{item.titulo}</h3>
          <p className="mt-2 leading-relaxed text-muted">{item.texto}</p>
        </li>
      ))}
    </ul>
  );
}

/** Preguntas frecuentes con <details>: se abren sin JavaScript y con teclado. */
export function PreguntasFrecuentes({ preguntas }: { preguntas: readonly Pregunta[] }) {
  return (
    <div className="mt-8 flex flex-col gap-3">
      {preguntas.map((p) => (
        <details key={p.pregunta} className="group rounded-brand border border-line bg-surface">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-semibold text-primary [&::-webkit-details-marker]:hidden">
            <span>{p.pregunta}</span>
            <span aria-hidden="true" className="text-xl text-accent-strong transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <p className="px-4 pb-4 leading-relaxed text-ink">{p.respuesta}</p>
        </details>
      ))}
    </div>
  );
}

export function EnlaceWhatsApp({ href, className, children }: { href: string; className: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
}

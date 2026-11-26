import type { ReactNode } from "react";
import { navegacion, progreso } from "@/content/landing";

/** Título de cada paso. Recibe el foco al cambiar de pantalla (data-focus-target). */
export function TituloPaso({
  children,
  principal = false,
  id,
}: {
  children: ReactNode;
  principal?: boolean;
  id?: string;
}) {
  const Tag = principal ? "h1" : "h2";
  return (
    <Tag
      id={id}
      tabIndex={-1}
      data-focus-target
      className="text-2xl leading-tight font-bold text-ink sm:text-[1.75rem]"
    >
      {children}
    </Tag>
  );
}

export function BarraProgreso({ actual, total }: { actual: number; total: number }) {
  const porcentaje = Math.round((actual / total) * 100);
  const texto = progreso.texto(actual, total);
  return (
    <div className="mb-6">
      <p className="mb-2 text-sm font-medium text-muted" aria-hidden="true">
        {texto}
      </p>
      <div
        role="progressbar"
        aria-label="Progreso del formulario"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={actual}
        aria-valuetext={texto}
        className="h-2 w-full overflow-hidden rounded-full bg-primary-soft"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out motion-reduce:transition-none"
          style={{ width: `${porcentaje}%` }}
        />
      </div>
    </div>
  );
}

export function BotonAtras({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-6 inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-brand px-2 font-medium text-primary hover:underline"
    >
      <span aria-hidden="true">←</span> {navegacion.atras}
    </button>
  );
}

export const botonPrimario =
  "inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-brand bg-primary px-6 py-3 text-base font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60";

export function Tarjeta({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-brand-lg border border-line bg-surface p-5 shadow-[0_1px_3px_rgba(28,26,46,0.06)] sm:p-7">
      {children}
    </div>
  );
}

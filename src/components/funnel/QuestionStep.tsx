"use client";

import { useId } from "react";
import type { Pregunta } from "@/content/landing";
import { BotonAtras, TituloPaso } from "@/components/funnel/ui";

interface Props<V extends string> {
  pregunta: Pregunta<V>;
  valor: V | undefined;
  onSelect: (valor: V) => void;
  onBack: () => void;
}

/** Una pregunta por pantalla; cada opción es un botón grande que avanza al elegirlo. */
export function QuestionStep<V extends string>({ pregunta, valor, onSelect, onBack }: Props<V>) {
  const tituloId = useId();
  return (
    <div>
      <TituloPaso principal id={tituloId}>
        {pregunta.titulo}
      </TituloPaso>
      <div role="group" aria-labelledby={tituloId} className="mt-5 flex flex-col gap-3">
        {pregunta.opciones.map((opcion) => {
          const elegida = opcion.value === valor;
          return (
            <button
              key={opcion.value}
              type="button"
              aria-pressed={elegida}
              onClick={() => onSelect(opcion.value)}
              className={`flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-brand border-2 px-4 py-3 text-left text-base font-medium transition-colors ${
                elegida
                  ? "border-primary bg-primary-soft text-primary"
                  : "border-line bg-surface text-ink hover:border-primary hover:bg-primary-soft/60"
              }`}
            >
              <span>{opcion.label}</span>
              <span aria-hidden="true" className={elegida ? "text-primary" : "text-line-strong"}>
                →
              </span>
            </button>
          );
        })}
      </div>
      <BotonAtras onClick={onBack} />
    </div>
  );
}

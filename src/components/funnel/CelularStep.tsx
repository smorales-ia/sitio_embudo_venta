"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { pasoCelular } from "@/content/landing";
import { telefonoSchema } from "@/lib/lead";
import { BotonAtras, TituloPaso, botonPrimario } from "@/components/funnel/ui";

interface Props {
  valor: string;
  onChange: (valor: string) => void;
  /** Recibe el celular ya normalizado (+56…). */
  onSubmit: (telefono: string) => void;
  onBack: () => void;
}

/** Celular (WhatsApp) de quien califica, antes de la agenda (Spec RF-24). Obligatorio. */
export function CelularStep({ valor, onChange, onSubmit, onBack }: Props) {
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const uid = useId();
  const idCampo = `${uid}-telefono`;
  const idAyuda = `${uid}-ayuda`;
  const idError = `${uid}-error`;
  const t = pasoCelular;

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const resultado = telefonoSchema.safeParse(valor);
    if (!resultado.success) {
      setError(resultado.error.issues[0]?.message ?? t.error);
      inputRef.current?.focus();
      return;
    }
    setError(null);
    onSubmit(resultado.data);
  };

  return (
    <div>
      <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
        <TituloPaso principal>{t.titulo}</TituloPaso>

        <div>
          <label htmlFor={idCampo} className="block font-semibold text-ink">
            {t.etiqueta}
          </label>
          <input
            ref={inputRef}
            id={idCampo}
            name="telefono"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            maxLength={25}
            required
            value={valor}
            onChange={(e) => {
              onChange(e.target.value);
              if (error) setError(null);
            }}
            placeholder={t.placeholder}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${idAyuda} ${idError}` : idAyuda}
            className={`mt-1.5 block w-full rounded-brand border bg-surface px-3.5 py-3 text-base text-ink placeholder:text-muted/70 ${
              error ? "border-error" : "border-line-strong"
            }`}
          />
          <p id={idAyuda} className="mt-1.5 text-sm text-muted">
            {t.ayuda}
          </p>
          {error && (
            <p id={idError} role="alert" className="mt-1.5 text-sm font-medium text-error">
              {error}
            </p>
          )}
        </div>

        <button type="submit" className={botonPrimario}>
          {t.boton}
        </button>
      </form>
      <BotonAtras onClick={onBack} />
    </div>
  );
}

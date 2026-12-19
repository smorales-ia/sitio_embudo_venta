"use client";

import Link from "next/link";
import { useId, useRef, useState, type FormEvent, type InputHTMLAttributes } from "react";
import { pasoContacto } from "@/content/landing";
import { contactoSchema, erroresPorCampo, type Contacto, type ContactoForm } from "@/lib/lead";
import { TituloPaso, botonPrimario } from "@/components/funnel/ui";

type Campo = keyof ContactoForm;
const ORDEN: Campo[] = ["nombre", "email", "empresa", "aceptaPrivacidad"];

interface Props {
  valores: ContactoForm;
  onChange: (valores: ContactoForm) => void;
  trampa: string;
  onTrampa: (valor: string) => void;
  onSubmit: (contacto: Contacto) => void;
  /** Etiqueta del campo empresa de la oferta (Spec RF-46); por defecto, la de landing.ts. */
  etiquetaEmpresa?: string;
}

export function ContactStep({
  valores,
  onChange,
  trampa,
  onTrampa,
  onSubmit,
  etiquetaEmpresa = pasoContacto.campos.empresa.label,
}: Props) {
  const [errores, setErrores] = useState<Partial<Record<Campo, string>>>({});
  const formRef = useRef<HTMLFormElement>(null);
  const uid = useId();
  const id = (campo: string) => `${uid}-${campo}`;
  const t = pasoContacto;

  const actualizar = <K extends Campo>(campo: K, valor: ContactoForm[K]) => {
    onChange({ ...valores, [campo]: valor });
    if (errores[campo]) setErrores((e) => ({ ...e, [campo]: undefined }));
  };

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const resultado = contactoSchema.safeParse(valores);
    if (!resultado.success) {
      const nuevos = erroresPorCampo(resultado.error) as Partial<Record<Campo, string>>;
      setErrores(nuevos);
      const primero = ORDEN.find((c) => nuevos[c]);
      if (primero) formRef.current?.querySelector<HTMLElement>(`#${CSS.escape(id(primero))}`)?.focus();
      return;
    }
    setErrores({});
    onSubmit(resultado.data);
  };

  const input =
    "mt-1.5 block w-full rounded-brand border bg-surface px-3.5 py-3 text-base text-ink placeholder:text-muted/70 aria-[invalid=true]:border-error";

  const campoTexto = (
    campo: "nombre" | "email" | "empresa",
    extra: InputHTMLAttributes<HTMLInputElement>,
  ) => {
    const error = errores[campo];
    return (
      <div>
        <label htmlFor={id(campo)} className="block font-semibold text-ink">
          {campo === "empresa" ? etiquetaEmpresa : t.campos[campo].label}
        </label>
        <input
          id={id(campo)}
          name={campo}
          value={valores[campo]}
          onChange={(e) => actualizar(campo, e.target.value)}
          placeholder={t.campos[campo].placeholder || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? id(`${campo}-error`) : undefined}
          className={`${input} ${error ? "border-error" : "border-line-strong"}`}
          {...extra}
        />
        {error && (
          <p id={id(`${campo}-error`)} className="mt-1.5 text-sm font-medium text-error">
            {error}
          </p>
        )}
      </div>
    );
  };

  const hayErrores = Object.values(errores).some(Boolean);

  return (
    <form ref={formRef} onSubmit={enviar} noValidate className="flex flex-col gap-5">
      <TituloPaso>{t.titulo}</TituloPaso>

      {hayErrores && (
        <p role="alert" className="rounded-brand bg-error-soft px-3.5 py-2.5 text-sm font-medium text-error">
          {t.errores.resumen}
        </p>
      )}

      {campoTexto("nombre", { type: "text", autoComplete: "name", maxLength: 100, required: true })}
      {campoTexto("email", {
        type: "email",
        autoComplete: "email",
        inputMode: "email",
        autoCapitalize: "none",
        spellCheck: false,
        maxLength: 254,
        required: true,
      })}
      {campoTexto("empresa", { type: "text", autoComplete: "organization", maxLength: 150, required: true })}

      {/* Campo trampa (honeypot): oculto para personas y lectores de pantalla. */}
      <div className="sr-only-trap" aria-hidden="true">
        <label htmlFor={id("website")}>{t.trampa}</label>
        <input
          id={id("website")}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={trampa}
          onChange={(e) => onTrampa(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-3">
        <div>
          <div className="flex items-start gap-3">
            <input
              id={id("aceptaPrivacidad")}
              type="checkbox"
              checked={valores.aceptaPrivacidad === true}
              onChange={(e) => actualizar("aceptaPrivacidad", e.target.checked)}
              aria-invalid={errores.aceptaPrivacidad ? true : undefined}
              aria-describedby={errores.aceptaPrivacidad ? id("aceptaPrivacidad-error") : undefined}
              required
              className="mt-0.5 size-5 shrink-0 cursor-pointer accent-primary"
            />
            <label htmlFor={id("aceptaPrivacidad")} className="cursor-pointer text-ink">
              {t.privacidad.antes}
              <Link
                href="/legal/privacidad"
                target="_blank"
                className="font-medium text-primary underline underline-offset-2"
              >
                {t.privacidad.link}
              </Link>
              {t.privacidad.despues}
            </label>
          </div>
          {errores.aceptaPrivacidad && (
            <p id={id("aceptaPrivacidad-error")} className="mt-1.5 text-sm font-medium text-error">
              {errores.aceptaPrivacidad}
            </p>
          )}
        </div>

        <div className="flex items-start gap-3">
          <input
            id={id("consentimientoMarketing")}
            type="checkbox"
            checked={valores.consentimientoMarketing}
            onChange={(e) => actualizar("consentimientoMarketing", e.target.checked)}
            className="mt-0.5 size-5 shrink-0 cursor-pointer accent-primary"
          />
          <label htmlFor={id("consentimientoMarketing")} className="cursor-pointer text-ink">
            {t.marketing}
          </label>
        </div>
      </div>

      <button type="submit" className={botonPrimario}>
        {t.boton}
      </button>
    </form>
  );
}

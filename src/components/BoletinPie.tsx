"use client";

import Link from "next/link";
import { useId, useRef, useState, type FormEvent, type Ref } from "react";
import { pasoContacto } from "@/content/landing";
import { boletinPie } from "@/content/sitio";
import { botonCta } from "@/components/sitio/ui";
import { suscribirBoletin, type BoletinForm, type EstadoBoletin } from "@/lib/boletin";

type Campo = keyof BoletinForm;
const ORDEN: Campo[] = ["email", "aceptaPrivacidad", "consentimientoMarketing"];

const INICIAL: BoletinForm = { email: "", aceptaPrivacidad: false, consentimientoMarketing: false };

interface VistaProps {
  estado: EstadoBoletin;
  errores: Partial<Record<string, string>>;
  valores?: BoletinForm;
  trampa?: string;
  onCambio?: (valores: BoletinForm) => void;
  onTrampa?: (valor: string) => void;
  onEnviar?: (e: FormEvent<HTMLFormElement>) => void;
  formRef?: Ref<HTMLFormElement>;
  /** Prefijo de los id de los campos (lo da `useId` en `BoletinPie`). */
  uid?: string;
}

const input =
  "mt-1.5 block w-full rounded-brand border bg-surface px-3.5 py-3 text-base text-ink placeholder:text-muted/70 focus-visible:outline-accent";
// La etiqueta de cada casilla lleva `min-h-11 py-2.5` (blanco de toque de 44 px a 375 px); `mt-3` deja la casilla
// alineada con la primera línea de texto, que empieza tras ese `py-2.5`.
const casilla = "mt-3 size-5 shrink-0 cursor-pointer accent-accent focus-visible:outline-accent";
// Contorno claro sobre el azul marino del pie: la fila se ve inválida sin sumar un texto propio (supuesto S6).
const filaInvalida = "ring-2 ring-error-soft";
const errorCampo = "mt-1.5 inline-block rounded-brand bg-error-soft px-2.5 py-1 text-sm font-medium text-error";

/**
 * Lo que se ve del boletín del pie en cada estado (Spec RF-66): el formulario con sus errores, el botón deshabilitado
 * mientras envía y el aviso de listo. Textos de `boletinPie` (copy §2.10 y Respuesta P2) y de `/empezar`.
 */
export function BoletinPieVista({
  estado,
  errores,
  valores = INICIAL,
  trampa = "",
  onCambio,
  onTrampa,
  onEnviar,
  formRef,
  uid = "boletin",
}: VistaProps) {
  const t = pasoContacto;
  const id = (campo: string) => `${uid}-${campo}`;
  const cambiar = <K extends Campo>(campo: K, valor: BoletinForm[K]) => onCambio?.({ ...valores, [campo]: valor });

  if (estado === "listo") {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-lg font-bold text-white">{boletinPie.titulo}</p>
        <p role="status" className="font-semibold text-white">
          {boletinPie.listo}
        </p>
      </div>
    );
  }

  const enviando = estado === "enviando";
  const hayErrores = Object.values(errores).some(Boolean);

  return (
    <form ref={formRef} onSubmit={onEnviar} noValidate className="flex flex-col gap-4">
      <p className="text-lg font-bold text-white">{boletinPie.titulo}</p>

      {hayErrores && (
        <p role="alert" className="rounded-brand bg-error-soft px-3.5 py-2.5 text-sm font-medium text-error">
          {t.errores.resumen}
        </p>
      )}

      <div>
        <label htmlFor={id("email")} className="block font-semibold text-white">
          {t.campos.email.label}
        </label>
        <input
          id={id("email")}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          required
          value={valores.email}
          onChange={(e) => cambiar("email", e.target.value)}
          placeholder={t.campos.email.placeholder}
          aria-invalid={errores.email ? true : undefined}
          aria-describedby={errores.email ? id("email-error") : undefined}
          className={`${input} ${errores.email ? "border-error" : "border-line-strong"}`}
        />
        {errores.email && (
          <p id={id("email-error")} className={errorCampo}>
            {errores.email}
          </p>
        )}
      </div>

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
          onChange={(e) => onTrampa?.(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-3">
        <div>
          <div className="flex items-start gap-3">
            <input
              id={id("aceptaPrivacidad")}
              type="checkbox"
              checked={valores.aceptaPrivacidad}
              onChange={(e) => cambiar("aceptaPrivacidad", e.target.checked)}
              aria-invalid={errores.aceptaPrivacidad ? true : undefined}
              aria-describedby={errores.aceptaPrivacidad ? id("aceptaPrivacidad-error") : undefined}
              required
              className={casilla}
            />
            <label htmlFor={id("aceptaPrivacidad")} className="min-h-11 cursor-pointer py-2.5 text-white">
              {t.privacidad.antes}
              <Link href="/legal/privacidad" target="_blank" className="font-semibold underline underline-offset-2">
                {t.privacidad.link}
              </Link>
              {t.privacidad.despues}
            </label>
          </div>
          {errores.aceptaPrivacidad && (
            <p id={id("aceptaPrivacidad-error")} className={errorCampo}>
              {errores.aceptaPrivacidad}
            </p>
          )}
        </div>

        {/* Sin texto propio bajo esta casilla: el contorno de la fila, aria-invalid y el resumen de arriba lo dicen (supuesto S6). */}
        <div
          className={`-mx-2 flex items-start gap-3 rounded-brand px-2 ${errores.consentimientoMarketing ? filaInvalida : ""}`}
        >
          <input
            id={id("consentimientoMarketing")}
            type="checkbox"
            checked={valores.consentimientoMarketing}
            onChange={(e) => cambiar("consentimientoMarketing", e.target.checked)}
            aria-invalid={errores.consentimientoMarketing ? true : undefined}
            required
            className={casilla}
          />
          <label htmlFor={id("consentimientoMarketing")} className="min-h-11 cursor-pointer py-2.5 text-white">
            {t.marketing}
          </label>
        </div>
      </div>

      <button type="submit" disabled={enviando} className={`${botonCta} disabled:cursor-not-allowed disabled:opacity-60`}>
        {enviando ? boletinPie.enviando : boletinPie.boton}
      </button>
    </form>
  );
}

/** El boletín del pie del sitio: guarda lo que se escribe, valida, envía por `POST /api/lead` y muestra el resultado. */
export function BoletinPie() {
  const [valores, setValores] = useState<BoletinForm>(INICIAL);
  const [trampa, setTrampa] = useState("");
  const [estado, setEstado] = useState<EstadoBoletin>("inicial");
  const [errores, setErrores] = useState<Partial<Record<string, string>>>({});
  const formRef = useRef<HTMLFormElement>(null);
  const uid = useId();

  const cambiar = (nuevos: BoletinForm) => {
    setValores(nuevos);
    // Al corregir un campo se le quita el error, como en `/empezar`.
    setErrores((e) => {
      const quedan = { ...e };
      for (const campo of ORDEN) if (nuevos[campo] !== valores[campo]) delete quedan[campo];
      return quedan;
    });
  };

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (estado === "enviando") return;
    setEstado("enviando");
    const resultado = await suscribirBoletin(valores, trampa);
    const nuevos = resultado.errores ?? {};
    setErrores(nuevos);
    setEstado(resultado.estado);
    const primero = ORDEN.find((c) => nuevos[c]);
    if (primero) formRef.current?.querySelector<HTMLElement>(`#${CSS.escape(`${uid}-${primero}`)}`)?.focus();
  };

  return (
    <BoletinPieVista
      estado={estado}
      errores={errores}
      valores={valores}
      trampa={trampa}
      onCambio={cambiar}
      onTrampa={setTrampa}
      onEnviar={(e) => void enviar(e)}
      formRef={formRef}
      uid={uid}
    />
  );
}

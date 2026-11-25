"use client";

import { useEffect, useRef } from "react";
import { pasoAgenda } from "@/content/landing";
import type { Utm } from "@/lib/lead";
import {
  CALENDLY_SCRIPT_SRC,
  buildCalendlyUrl,
  esReservaCalendly,
  esUrlCalendlyValida,
} from "@/lib/calendly";
import { BotonAtras, TituloPaso } from "@/components/funnel/ui";
import { publico, valorPublico } from "@/config/publico";

declare global {
  interface Window {
    Calendly?: {
      initInlineWidget: (opciones: { url: string; parentElement: HTMLElement }) => void;
    };
  }
}

const CALENDLY_URL = valorPublico(process.env.NEXT_PUBLIC_CALENDLY_URL, publico.calendlyUrl);

let scriptPromesa: Promise<void> | null = null;

/** Carga el script de Calendly una sola vez y solo cuando se llega a este paso. */
function cargarScriptCalendly(): Promise<void> {
  if (window.Calendly) return Promise.resolve();
  scriptPromesa ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = CALENDLY_SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromesa = null;
      script.remove();
      reject(new Error("No se pudo cargar Calendly"));
    };
    document.body.appendChild(script);
  });
  return scriptPromesa;
}

interface Props {
  nombre: string;
  email: string;
  utm: Utm | null;
  onScheduled: () => void;
  onBack: () => void;
}

export function ScheduleStep({ nombre, email, utm, onScheduled, onBack }: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const onScheduledRef = useRef(onScheduled);
  const configurado = esUrlCalendlyValida(CALENDLY_URL);
  const url = configurado ? buildCalendlyUrl(CALENDLY_URL, { nombre, email, utm }) : null;

  useEffect(() => {
    onScheduledRef.current = onScheduled;
  }, [onScheduled]);

  useEffect(() => {
    if (!url) return;
    let cancelado = false;
    cargarScriptCalendly()
      .then(() => {
        const el = contenedor.current;
        if (cancelado || !el || !window.Calendly) return;
        el.replaceChildren();
        window.Calendly.initInlineWidget({ url, parentElement: el });
      })
      .catch((err: unknown) => console.error(err));
    return () => {
      cancelado = true;
    };
  }, [url]);

  useEffect(() => {
    if (!url) return;
    let reservado = false;
    const alRecibir = (evento: MessageEvent) => {
      if (reservado || !esReservaCalendly(evento)) return;
      reservado = true;
      onScheduledRef.current();
    };
    window.addEventListener("message", alRecibir);
    return () => window.removeEventListener("message", alRecibir);
  }, [url]);

  return (
    <div>
      <TituloPaso principal>{pasoAgenda.titulo}</TituloPaso>
      <p className="mt-3 text-lg leading-relaxed text-muted">{pasoAgenda.texto}</p>

      {url ? (
        <div className="relative mt-5 -mx-5 sm:mx-0">
          <p className="absolute inset-x-0 top-10 text-center text-muted" aria-hidden="true">
            {pasoAgenda.cargando}
          </p>
          <div
            ref={contenedor}
            className="relative h-[700px] min-w-[320px] overflow-hidden sm:rounded-brand"
            aria-label={pasoAgenda.iframeTitulo}
            role="region"
          />
        </div>
      ) : (
        <div role="status" className="mt-5 rounded-brand border border-line bg-primary-soft p-4">
          <p className="font-semibold text-primary">{pasoAgenda.sinConfigurarTitulo}</p>
          <p className="mt-1 text-ink">{pasoAgenda.sinConfigurarTexto}</p>
        </div>
      )}

      <BotonAtras onClick={onBack} />
    </div>
  );
}

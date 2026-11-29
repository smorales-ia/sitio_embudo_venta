"use client";

import { useEffect, useRef } from "react";
import { pasoAgenda } from "@/content/landing";
import { CALENDLY_SCRIPT_SRC, esReservaCalendly } from "@/lib/calendly";

declare global {
  interface Window {
    Calendly?: {
      initInlineWidget: (opciones: { url: string; parentElement: HTMLElement }) => void;
    };
  }
}

let scriptPromesa: Promise<void> | null = null;

/** Carga el script de Calendly una sola vez y solo cuando se muestra el calendario. */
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
  /** URL del evento ya armada con `buildCalendlyUrl`. */
  url: string;
  onScheduled: () => void;
}

/** Widget de Calendly incrustado; avisa una sola vez cuando se confirma la reserva. */
export function CalendlyInline({ url, onScheduled }: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const onScheduledRef = useRef(onScheduled);

  useEffect(() => {
    onScheduledRef.current = onScheduled;
  }, [onScheduled]);

  useEffect(() => {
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
  );
}

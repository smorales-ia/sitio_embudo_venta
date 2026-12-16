"use client";

import { pasoAgenda } from "@/content/landing";
import type { Utm } from "@/lib/lead";
import { buildCalendlyUrl, esUrlCalendlyValida } from "@/lib/calendly";
import { CalendlyInline } from "@/components/funnel/CalendlyInline";
import { BotonAtras, TituloPaso } from "@/components/funnel/ui";
import { publico, valorPublico } from "@/config/publico";

const CALENDLY_URL = valorPublico(process.env.NEXT_PUBLIC_CALENDLY_URL, publico.calendlyUrl);

interface Props {
  nombre: string;
  email: string;
  utm: Utm | null;
  onScheduled: () => void;
  onBack: () => void;
  /** Título y texto de la agenda de la oferta (Spec RF-46); por defecto, los de landing.ts. */
  titulo?: string;
  texto?: string;
}

export function ScheduleStep({
  nombre,
  email,
  utm,
  onScheduled,
  onBack,
  titulo = pasoAgenda.titulo,
  texto = pasoAgenda.texto,
}: Props) {
  const configurado = esUrlCalendlyValida(CALENDLY_URL);
  const url = configurado ? buildCalendlyUrl(CALENDLY_URL, { nombre, email, utm }) : null;

  return (
    <div>
      <TituloPaso principal>{titulo}</TituloPaso>
      <p className="mt-3 text-lg leading-relaxed text-muted">{texto}</p>

      {url ? (
        <CalendlyInline url={url} onScheduled={onScheduled} />
      ) : (
        <AgendaSinConfigurar />
      )}

      <BotonAtras onClick={onBack} />
    </div>
  );
}

/** Aviso de RF-07 cuando no hay enlace de Calendly válido. */
export function AgendaSinConfigurar() {
  return (
    <div role="status" className="mt-5 rounded-brand border border-line bg-primary-soft p-4">
      <p className="font-semibold text-primary">{pasoAgenda.sinConfigurarTitulo}</p>
      <p className="mt-1 text-ink">{pasoAgenda.sinConfigurarTexto}</p>
    </div>
  );
}

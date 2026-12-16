"use client";

import { pasoAgenda } from "@/content/landing";
import type { Oferta, Utm } from "@/lib/lead";
import { agendaDeOferta, buildCalendlyUrl } from "@/lib/calendly";
import { CalendlyInline } from "@/components/funnel/CalendlyInline";
import { BotonAtras, TituloPaso } from "@/components/funnel/ui";
import { publico, valorPublico } from "@/config/publico";

/** Enlace de Calendly de cada oferta: la variable NEXT_PUBLIC_* con valor manda sobre `publico.ts` (Spec RF-47). */
const URLS_AGENDA = {
  diagnostico: valorPublico(process.env.NEXT_PUBLIC_CALENDLY_URL, publico.calendlyUrl),
  escritura: valorPublico(process.env.NEXT_PUBLIC_CALENDLY_URL_ESCRITURA, publico.calendlyUrlEscritura),
};

interface Props {
  nombre: string;
  email: string;
  utm: Utm | null;
  onScheduled: () => void;
  onBack: () => void;
  /** Oferta del embudo (Spec RF-47): elige el enlace y los textos de la agenda; sin ella, los del Diagnóstico. */
  oferta?: Oferta;
}

export function ScheduleStep({ nombre, email, utm, onScheduled, onBack, oferta }: Props) {
  const agenda = agendaDeOferta(oferta, URLS_AGENDA);
  const url = agenda.url ? buildCalendlyUrl(agenda.url, { nombre, email, utm }) : null;

  return (
    <div>
      <TituloPaso principal>{agenda.titulo}</TituloPaso>
      <p className="mt-3 text-lg leading-relaxed text-muted">{agenda.texto}</p>

      {url ? (
        <CalendlyInline url={url} onScheduled={onScheduled} />
      ) : (
        <AgendaSinConfigurar titulo={agenda.sinConfigurarTitulo} texto={agenda.sinConfigurarTexto} />
      )}

      <BotonAtras onClick={onBack} />
    </div>
  );
}

/** Aviso de RF-07 cuando no hay enlace de Calendly válido; sin textos, los del Diagnóstico. */
export function AgendaSinConfigurar({ titulo, texto }: { titulo?: string; texto?: string } = {}) {
  return (
    <div role="status" className="mt-5 rounded-brand border border-line bg-primary-soft p-4">
      <p className="font-semibold text-primary">{titulo ?? pasoAgenda.sinConfigurarTitulo}</p>
      <p className="mt-1 text-ink">{texto ?? pasoAgenda.sinConfigurarTexto}</p>
    </div>
  );
}

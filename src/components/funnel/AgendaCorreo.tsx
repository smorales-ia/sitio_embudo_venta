"use client";

import { useRouter } from "next/navigation";
import type { Oferta, Utm } from "@/lib/lead";
import { agendaDeOferta, buildCalendlyUrl, rutaGracias } from "@/lib/calendly";
import { CalendlyInline } from "@/components/funnel/CalendlyInline";
import { AgendaSinConfigurar } from "@/components/funnel/ScheduleStep";
import { TituloPaso } from "@/components/funnel/ui";
import { publico, valorPublico } from "@/config/publico";

/** Enlace de Calendly de cada oferta: la variable NEXT_PUBLIC_* con valor manda sobre `publico.ts` (Spec RF-47). */
const URLS_AGENDA = {
  diagnostico: valorPublico(process.env.NEXT_PUBLIC_CALENDLY_URL, publico.calendlyUrl),
  escritura: valorPublico(process.env.NEXT_PUBLIC_CALENDLY_URL_ESCRITURA, publico.calendlyUrlEscritura),
};

interface Props {
  nombre: string;
  email: string;
  utm: Utm;
  /** Oferta del lead del token (Spec RF-47): elige el enlace, los textos y la página de gracias de la agenda. */
  oferta?: Oferta;
}

/**
 * Calendario de `/agendar` (Spec RF-38), para quien llega desde un correo de la secuencia S1 o de la secuencia SE de
 * la oferta `escritura`, que usa su propio enlace y su propia página de gracias (Spec RF-47 · RF-49).
 * No escribe en HubSpot: la reserva la guarda el webhook de Calendly (RF-25), así las UTM del
 * correo no pisan las del lead.
 */
export function AgendaCorreo({ nombre, email, utm, oferta }: Props) {
  const router = useRouter();
  const agenda = agendaDeOferta(oferta, URLS_AGENDA);
  const url = agenda.url ? buildCalendlyUrl(agenda.url, { nombre, email, utm }) : null;

  return (
    <div>
      <TituloPaso principal>{agenda.titulo}</TituloPaso>
      <p className="mt-3 text-lg leading-relaxed text-muted">{agenda.texto}</p>
      {url ? (
        <CalendlyInline url={url} onScheduled={() => router.push(rutaGracias(oferta))} />
      ) : (
        <AgendaSinConfigurar titulo={agenda.sinConfigurarTitulo} texto={agenda.sinConfigurarTexto} />
      )}
    </div>
  );
}

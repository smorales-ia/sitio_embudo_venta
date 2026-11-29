"use client";

import { useRouter } from "next/navigation";
import { pasoAgenda } from "@/content/landing";
import type { Utm } from "@/lib/lead";
import { buildCalendlyUrl, esUrlCalendlyValida } from "@/lib/calendly";
import { CalendlyInline } from "@/components/funnel/CalendlyInline";
import { AgendaSinConfigurar } from "@/components/funnel/ScheduleStep";
import { TituloPaso } from "@/components/funnel/ui";
import { publico, valorPublico } from "@/config/publico";

const CALENDLY_URL = valorPublico(process.env.NEXT_PUBLIC_CALENDLY_URL, publico.calendlyUrl);

interface Props {
  nombre: string;
  email: string;
  utm: Utm;
}

/**
 * Calendario de `/agendar` (Spec RF-38), para quien llega desde un correo de la secuencia S1.
 * No escribe en HubSpot: la reserva la guarda el webhook de Calendly (RF-25), así las UTM del
 * correo no pisan las del lead.
 */
export function AgendaCorreo({ nombre, email, utm }: Props) {
  const router = useRouter();
  const url = esUrlCalendlyValida(CALENDLY_URL) ? buildCalendlyUrl(CALENDLY_URL, { nombre, email, utm }) : null;

  return (
    <div>
      <TituloPaso principal>{pasoAgenda.titulo}</TituloPaso>
      <p className="mt-3 text-lg leading-relaxed text-muted">{pasoAgenda.texto}</p>
      {url ? <CalendlyInline url={url} onScheduled={() => router.push("/gracias")} /> : <AgendaSinConfigurar />}
    </div>
  );
}

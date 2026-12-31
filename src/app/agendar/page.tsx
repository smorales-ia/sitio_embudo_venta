import type { Metadata } from "next";
import { Suspense } from "react";
import { AgendaCorreo } from "@/components/funnel/AgendaCorreo";
import { DiscardScreen } from "@/components/funnel/DiscardScreen";
import { Tarjeta } from "@/components/funnel/ui";
import { agendaCorreo, pasoAgenda } from "@/content/landing";
import { leadDelToken } from "@/lib/email/rutas";
import { utmSchema, type Utm } from "@/lib/lead";
import { leerConfigSupabase } from "@/lib/supabase";

export const metadata: Metadata = {
  title: agendaCorreo.metaTitulo,
  robots: { index: false, follow: false },
};

type Parametros = Promise<Record<string, string | string[] | undefined>>;

const primero = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** UTM del enlace del correo; las que no son válidas se descartan. */
function utmDe(p: Record<string, string | string[] | undefined>): Utm {
  const r = utmSchema.safeParse({
    source: primero(p.utm_source),
    medium: primero(p.utm_medium),
    campaign: primero(p.utm_campaign),
    content: primero(p.utm_content),
  });
  return r.success ? r.data : {};
}

async function Agenda({ searchParams }: { searchParams: Parametros }) {
  const p = await searchParams;
  const lead = await leadDelToken(primero(p.t), {
    secreto: process.env.N8N_HMAC_SECRET,
    token: process.env.HUBSPOT_TOKEN,
    // El token con el uuid de un lead se resuelve en Supabase, que es el cerebro de la oferta (Spec RF-53 · RN-19).
    supabase: leerConfigSupabase(process.env),
  });

  if (!lead.ok) {
    return (
      <DiscardScreen
        titulo={agendaCorreo.noValidoTitulo}
        texto={agendaCorreo.noValidoTexto}
        boton={agendaCorreo.noValidoBoton}
        href="/empezar"
      />
    );
  }
  // La oferta del lead elige el calendario y la página de gracias (Spec RF-47); sin ella, las del Diagnóstico.
  return <AgendaCorreo nombre={lead.nombre} email={lead.email} utm={utmDe(p)} oferta={lead.oferta} />;
}

/** `/agendar?t=<token>`: el botón de los correos de la secuencia S1 lleva aquí (Spec RF-38). */
export default function AgendarPage({ searchParams }: { searchParams: Parametros }) {
  return (
    <div className="mx-auto max-w-xl px-4 pt-4 pb-10">
      <Tarjeta>
        <Suspense fallback={<p className="text-muted">{pasoAgenda.cargando}</p>}>
          <Agenda searchParams={searchParams} />
        </Suspense>
      </Tarjeta>
    </div>
  );
}

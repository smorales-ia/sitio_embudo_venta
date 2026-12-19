/**
 * POST /api/calendly: webhooks de Calendly (reserva, reprogramación y cancelación) → Supabase (Spec RF-47) y HubSpot;
 * una demo de Escritura en un clic encola además sus avisos a la persona y al dueño (Spec RF-48).
 * La firma se verifica sobre el cuerpo crudo antes de leerlo (Spec RF-25).
 *
 * Corre en Node.js: con `cacheComponents` activo Next.js 16 no admite el export `runtime`.
 */
import { manejarWebhookCalendly } from "@/lib/calendly-webhook";
import { leerConfigSupabase } from "@/lib/supabase";

export async function POST(request: Request): Promise<Response> {
  const cuerpo = await request.text();
  const r = await manejarWebhookCalendly({
    cuerpo,
    firma: request.headers.get("calendly-webhook-signature"),
    secreto: process.env.CALENDLY_WEBHOOK_SECRET,
    token: process.env.HUBSPOT_TOKEN,
    supabase: leerConfigSupabase(process.env),
    emailDueno: process.env.EMAIL_AVISOS_DUENO,
  });
  return Response.json(r.body, { status: r.status });
}

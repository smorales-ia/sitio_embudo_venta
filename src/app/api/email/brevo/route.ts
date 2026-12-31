/**
 * POST /api/email/brevo: webhook de Brevo con las aperturas, clics, rebotes, marcas de spam y
 * bajas de los correos de la secuencia S1 (Spec RF-36) y de la secuencia SE de la oferta `escritura`,
 * que se mide en Supabase (Spec RN-20). Exige `Authorization: Bearer <BREVO_WEBHOOK_TOKEN>`.
 *
 * Corre en Node.js: con `cacheComponents` activo Next.js 16 no admite el export `runtime`.
 */
import { manejarEventoBrevo } from "@/lib/email/rutas";
import { leerConfigSupabase } from "@/lib/supabase";

export async function POST(request: Request): Promise<Response> {
  const cuerpo = await request.text();
  const r = await manejarEventoBrevo({
    cuerpo,
    autorizacion: request.headers.get("authorization"),
    tokenWebhook: process.env.BREVO_WEBHOOK_TOKEN,
    token: process.env.HUBSPOT_TOKEN,
    supabase: leerConfigSupabase(process.env),
  });
  return Response.json(r.body, { status: r.status });
}

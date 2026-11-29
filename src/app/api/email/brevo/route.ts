/**
 * POST /api/email/brevo: webhook de Brevo con las aperturas, clics, rebotes, marcas de spam y
 * bajas de los correos de la secuencia S1 (Spec RF-36). Exige `Authorization: Bearer
 * <BREVO_WEBHOOK_TOKEN>`.
 *
 * Corre en Node.js: con `cacheComponents` activo Next.js 16 no admite el export `runtime`.
 */
import { manejarEventoBrevo } from "@/lib/email/rutas";

export async function POST(request: Request): Promise<Response> {
  const cuerpo = await request.text();
  const r = await manejarEventoBrevo({
    cuerpo,
    autorizacion: request.headers.get("authorization"),
    tokenWebhook: process.env.BREVO_WEBHOOK_TOKEN,
    token: process.env.HUBSPOT_TOKEN,
  });
  return Response.json(r.body, { status: r.status });
}

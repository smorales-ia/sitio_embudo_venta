/**
 * POST /api/email/enviado: n8n confirma que Brevo aceptó un correo de la secuencia S1 y la app
 * avanza el paso en HubSpot una sola vez (Spec RF-35). Firmado con HMAC-SHA256 en `X-Iapro-Firma`.
 *
 * Corre en Node.js: con `cacheComponents` activo Next.js 16 no admite el export `runtime`.
 */
import { manejarEnviadoEmail } from "@/lib/email/rutas";

export async function POST(request: Request): Promise<Response> {
  const cuerpo = await request.text();
  const r = await manejarEnviadoEmail({
    cuerpo,
    firma: request.headers.get("x-iapro-firma"),
    secreto: process.env.N8N_HMAC_SECRET,
    token: process.env.HUBSPOT_TOKEN,
  });
  return Response.json(r.body, { status: r.status });
}

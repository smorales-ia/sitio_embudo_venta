/**
 * POST /api/recordatorios/enviado: n8n confirma que envió un recordatorio y la app lo marca
 * en HubSpot una sola vez (Spec RF-27). Firmado con HMAC-SHA256 en `X-Iapro-Firma`.
 *
 * Corre en Node.js: con `cacheComponents` activo Next.js 16 no admite el export `runtime`.
 */
import { manejarEnviado } from "@/lib/recordatorios";

export async function POST(request: Request): Promise<Response> {
  const cuerpo = await request.text();
  const r = await manejarEnviado({
    cuerpo,
    firma: request.headers.get("x-iapro-firma"),
    secreto: process.env.N8N_HMAC_SECRET,
    token: process.env.HUBSPOT_TOKEN,
  });
  return Response.json(r.body, { status: r.status });
}

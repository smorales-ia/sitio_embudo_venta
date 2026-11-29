/**
 * POST /api/email/pendientes: n8n pregunta qué correos de la secuencia S1 tocan ahora (Spec RF-34).
 * Firmado con HMAC-SHA256 en `X-Iapro-Firma` sobre `<t>.<cuerpo>` (cuerpo vacío).
 *
 * Corre en Node.js: con `cacheComponents` activo Next.js 16 no admite el export `runtime`.
 */
import { urlSitio } from "@/config/publico";
import { manejarPendientesEmail } from "@/lib/email/rutas";

export async function POST(request: Request): Promise<Response> {
  const cuerpo = await request.text();
  const r = await manejarPendientesEmail({
    cuerpo,
    firma: request.headers.get("x-iapro-firma"),
    secreto: process.env.N8N_HMAC_SECRET,
    token: process.env.HUBSPOT_TOKEN,
    sitio: urlSitio(),
  });
  return Response.json(r.body, { status: r.status, headers: { "Cache-Control": "no-store" } });
}

/**
 * GET /api/recordatorios/pendientes: n8n pregunta qué recordatorios de la cita tocan ahora
 * (Spec RF-26); las citas de la oferta `escritura` salen con sus textos (Spec RF-48).
 * Firmado con HMAC-SHA256 en `X-Iapro-Firma` sobre `<t>.` (cuerpo vacío).
 *
 * Lee el encabezado de la petición, así que no se prerenderiza con `cacheComponents`.
 * Corre en Node.js: con `cacheComponents` activo Next.js 16 no admite el export `runtime`.
 */
import { manejarPendientes } from "@/lib/recordatorios";
import * as baseDeDatos from "@/lib/supabase";

export async function GET(request: Request): Promise<Response> {
  const r = await manejarPendientes({
    firma: request.headers.get("x-iapro-firma"),
    secreto: process.env.N8N_HMAC_SECRET,
    token: process.env.HUBSPOT_TOKEN,
    supabase: baseDeDatos.leerConfigSupabase(process.env),
  });
  return Response.json(r.body, { status: r.status, headers: { "Cache-Control": "no-store" } });
}

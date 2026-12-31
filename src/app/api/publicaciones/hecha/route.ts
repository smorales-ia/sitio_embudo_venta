/**
 * POST /api/publicaciones/hecha: n8n confirma una publicación subida a Meta (`{ id, idExterno }`) o fallida
 * (`{ id, error }`). Idempotente: una publicación que ya no está programada no cambia (Spec RF-58).
 * Firmado con HMAC-SHA256 en `X-Iapro-Firma` sobre `<t>.<cuerpo>`.
 *
 * Corre en Node.js: con `cacheComponents` activo Next.js 16 no admite el export `runtime`.
 */
import { manejarPublicacionHecha } from "@/lib/publicaciones";
import { leerConfigSupabase } from "@/lib/supabase";

export async function POST(request: Request): Promise<Response> {
  const cuerpo = await request.text();
  const r = await manejarPublicacionHecha({
    cuerpo,
    firma: request.headers.get("x-iapro-firma"),
    secreto: process.env.N8N_HMAC_SECRET,
    supabase: leerConfigSupabase(process.env),
  });
  return Response.json(r.body, { status: r.status, headers: { "Cache-Control": "no-store" } });
}

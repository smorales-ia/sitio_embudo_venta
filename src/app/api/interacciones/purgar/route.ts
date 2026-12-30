/**
 * POST /api/interacciones/purgar: n8n (`embudo-salidas`, una vez al día) pide borrar de `interacciones` lo recibido
 * hace más de 90 días (Spec RN-23, Respuesta R2 del issue #142). Responde `{ ok, borradas }`.
 * Firmado con HMAC-SHA256 en `X-Iapro-Firma` sobre `<t>.<cuerpo>`.
 *
 * Corre en Node.js: con `cacheComponents` activo Next.js 16 no admite el export `runtime`.
 */
import { manejarPurgaInteracciones } from "@/lib/interacciones";
import { leerConfigSupabase } from "@/lib/supabase";

export async function POST(request: Request): Promise<Response> {
  const cuerpo = await request.text();
  const r = await manejarPurgaInteracciones({
    cuerpo,
    firma: request.headers.get("x-iapro-firma"),
    secreto: process.env.N8N_HMAC_SECRET,
    supabase: leerConfigSupabase(process.env),
  });
  return Response.json(r.body, { status: r.status, headers: { "Cache-Control": "no-store" } });
}

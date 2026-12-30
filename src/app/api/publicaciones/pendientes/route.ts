/**
 * POST /api/publicaciones/pendientes: n8n pide cada hora las publicaciones vencidas de Instagram y Facebook, ya armadas,
 * y en la misma pasada la app resuelve las de LinkedIn con un aviso al dueño (Spec RF-58 · TBD-18).
 * Firmado con HMAC-SHA256 en `X-Iapro-Firma` sobre `<t>.<cuerpo>` (cuerpo vacío).
 *
 * Corre en Node.js: con `cacheComponents` activo Next.js 16 no admite el export `runtime`.
 */
import { manejarPendientesPublicaciones } from "@/lib/publicaciones";
import { leerConfigSupabase } from "@/lib/supabase";

export async function POST(request: Request): Promise<Response> {
  const cuerpo = await request.text();
  const r = await manejarPendientesPublicaciones({
    cuerpo,
    firma: request.headers.get("x-iapro-firma"),
    secreto: process.env.N8N_HMAC_SECRET,
    supabase: leerConfigSupabase(process.env),
    emailDueno: process.env.EMAIL_AVISOS_DUENO,
  });
  return Response.json(r.body, { status: r.status, headers: { "Cache-Control": "no-store" } });
}

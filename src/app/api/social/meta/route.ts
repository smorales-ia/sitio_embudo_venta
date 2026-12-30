/**
 * GET|POST /api/social/meta: webhook de Meta para Instagram y Facebook (Spec RF-59).
 * - GET: el reto de verificación de la suscripción; responde `hub.challenge` solo con `META_VERIFY_TOKEN`.
 * - POST: comentarios y mensajes. La firma `X-Hub-Signature-256` se verifica con `META_APP_SECRET` sobre el cuerpo
 *   crudo antes de leerlo; la decisión y la cola de salida están en `src/lib/social.ts`.
 * Un solo limitador para todo el proceso: más de 60 eventos por minuto se acusan con 200 y se descartan.
 *
 * Lee la petición, así que no se prerenderiza con `cacheComponents`.
 * Corre en Node.js: con `cacheComponents` activo Next.js 16 no admite el export `runtime`.
 */
import { crearLimitador, manejarVerificacionMeta, manejarWebhookMeta } from "@/lib/social";
import { leerConfigSupabase } from "@/lib/supabase";

const limitador = crearLimitador();

export async function GET(request: Request): Promise<Response> {
  const r = manejarVerificacionMeta({
    parametros: new URL(request.url).searchParams,
    tokenVerificacion: process.env.META_VERIFY_TOKEN,
  });
  return new Response(r.body, {
    status: r.status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request): Promise<Response> {
  const cuerpo = await request.text();
  const r = await manejarWebhookMeta({
    cuerpo,
    firma: request.headers.get("x-hub-signature-256"),
    secreto: process.env.META_APP_SECRET,
    supabase: leerConfigSupabase(process.env),
    limitador,
  });
  return Response.json(r.body, { status: r.status, headers: { "Cache-Control": "no-store" } });
}

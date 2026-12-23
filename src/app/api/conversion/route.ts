/**
 * POST /api/conversion: el SaaS «Escritura en un clic» avisa que alguien creó su cuenta, contrató un plan o canceló
 * (Spec RF-55). La app decide qué etapa aplica, qué se encola hacia el CRM y si el lead sale de la secuencia.
 * Firmado con HMAC-SHA256 en `X-Iapro-Firma` sobre `<t>.<cuerpo crudo>` con `CONVERSION_HMAC_SECRET` (5 minutos de
 * tolerancia); el token `l` del lead se lee con `N8N_HMAC_SECRET`. Sin el secreto responde 503 y no guarda nada.
 *
 * Corre en Node.js: con `cacheComponents` activo Next.js 16 no admite el export de runtime.
 */
import { manejarConversion } from "@/lib/conversion";
import { leerConfigSupabase } from "@/lib/supabase";

export async function POST(request: Request): Promise<Response> {
  const cuerpo = await request.text();
  const r = await manejarConversion({
    cuerpo,
    firma: request.headers.get("x-iapro-firma"),
    secreto: process.env.CONVERSION_HMAC_SECRET,
    secretoToken: process.env.N8N_HMAC_SECRET,
    supabase: leerConfigSupabase(process.env),
  });
  return Response.json(r.body, { status: r.status, headers: { "Cache-Control": "no-store" } });
}

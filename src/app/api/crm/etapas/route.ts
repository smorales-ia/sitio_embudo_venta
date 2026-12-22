/**
 * POST /api/crm/etapas: n8n (`embudo-crm-etapas`) dispara cada hora la pasada que trae al cerebro las etapas que el
 * responsable movió a mano en el pipeline del CRM (Spec RF-52). La app es la que le pregunta al CRM y la que decide
 * qué etapa se aplica (RN-18); n8n solo manda el disparo firmado.
 * Firmado con HMAC-SHA256 en `X-Iapro-Firma` sobre `<t>.<cuerpo crudo>`.
 *
 * Corre en Node.js: con `cacheComponents` activo Next.js 16 no admite el export `runtime`.
 */
import { manejarEtapasCrm } from "@/lib/crm-etapas";
import { crearProveedorCrm } from "@/lib/proveedores/elegir";
import { leerConfigSupabase } from "@/lib/supabase";

export async function POST(request: Request): Promise<Response> {
  const cuerpo = await request.text();
  const r = await manejarEtapasCrm({
    cuerpo,
    firma: request.headers.get("x-iapro-firma"),
    secreto: process.env.N8N_HMAC_SECRET,
    supabase: leerConfigSupabase(process.env),
    crm: crearProveedorCrm(process.env, { logger: console }),
  });
  return Response.json(r.body, { status: r.status, headers: { "Cache-Control": "no-store" } });
}

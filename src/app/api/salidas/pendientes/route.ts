/**
 * POST /api/salidas/pendientes: n8n pide cada 10 minutos las salidas `correo` y `social` pendientes, ya armadas, y en
 * la misma pasada la app manda las salidas `crm` con su adaptador (Spec RF-44; Respuesta RF-44 · P1).
 * Firmado con HMAC-SHA256 en `X-Iapro-Firma` sobre `<t>.<cuerpo>` (cuerpo vacío).
 *
 * Corre en Node.js: con `cacheComponents` activo Next.js 16 no admite el export `runtime`.
 */
import { urlSitio } from "@/config/publico";
import { crearProveedorCrm } from "@/lib/proveedores/elegir";
import { manejarPendientesSalidas } from "@/lib/salidas";
import { leerConfigSupabase } from "@/lib/supabase";

export async function POST(request: Request): Promise<Response> {
  const cuerpo = await request.text();
  const r = await manejarPendientesSalidas({
    cuerpo,
    firma: request.headers.get("x-iapro-firma"),
    secreto: process.env.N8N_HMAC_SECRET,
    supabase: leerConfigSupabase(process.env),
    crm: crearProveedorCrm(process.env, { logger: console }),
    // Para los enlaces firmados de la secuencia SE (Spec RF-53); sin ella la cola sigue y la secuencia espera.
    sitio: urlSitio(),
    // Destinatario del aviso de asistencia al dueño (Spec RF-63); sin él, el aviso no se lee ni se encola.
    emailDueno: process.env.EMAIL_AVISOS_DUENO,
  });
  return Response.json(r.body, { status: r.status, headers: { "Cache-Control": "no-store" } });
}

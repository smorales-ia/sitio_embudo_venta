/**
 * POST /api/cita/asistencia: el dueño marca si la persona llegó a la reunión (Spec RF-63), con el token de uso
 * «asistencia» (RN-13) y la respuesta `r` = `si` o `no`. Sirve para dos casos, como `POST /api/email/baja`:
 * - el formulario de `/cita/asistencia` (`origen=pagina`): vuelve a esa página con `?resultado=…`, o con el mismo
 *   token para reintentar si Supabase no respondió o falta configuración;
 * - sin `origen`: responde JSON con su código.
 * Solo POST: los filtros de seguridad del correo abren los enlaces solos, y un GET nunca marca nada.
 *
 * Corre en Node.js: con `cacheComponents` activo Next.js 16 no admite el export `runtime`.
 */
import { manejarAsistencia, resultadoPantalla, RUTA_PANTALLA_ASISTENCIA } from "@/lib/correos/asistencia";
import { leerConfigSupabase } from "@/lib/supabase";

export async function POST(request: Request): Promise<Response> {
  const url = new URL(request.url);
  let tokenEnlace = url.searchParams.get("t");
  let respuesta = url.searchParams.get("r");
  let desdePagina = false;

  const tipo = request.headers.get("content-type") ?? "";
  if (tipo.includes("application/x-www-form-urlencoded") || tipo.includes("multipart/form-data")) {
    const form = await request.formData().catch(() => null);
    const t = form?.get("t");
    const r = form?.get("r");
    if (typeof t === "string") tokenEnlace = t;
    if (typeof r === "string") respuesta = r;
    desdePagina = form?.get("origen") === "pagina";
  }

  const r = await manejarAsistencia({
    tokenEnlace,
    respuesta,
    secreto: process.env.N8N_HMAC_SECRET,
    supabase: leerConfigSupabase(process.env),
  });

  if (desdePagina) {
    // Location relativa: no depende del host que traiga la petición detrás del proxy de Railway.
    const resultado = resultadoPantalla(r, respuesta);
    const query = new URLSearchParams(resultado ? { resultado } : { t: tokenEnlace ?? "" });
    return new Response(null, {
      status: 303,
      headers: { Location: `${RUTA_PANTALLA_ASISTENCIA}?${query.toString()}` },
    });
  }
  return Response.json(r.body, { status: r.status, headers: { "Cache-Control": "no-store" } });
}

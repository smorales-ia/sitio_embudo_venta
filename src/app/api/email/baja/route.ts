/**
 * POST /api/email/baja: da de baja del email marketing al contacto del token (Spec RF-37).
 * Sirve para dos casos:
 * - el botón de `/email/baja` (formulario con el campo `t`): vuelve a esa página con `?listo=1`
 *   o `?error=1`;
 * - la baja en un clic del lector de correo (RFC 8058, `t` en el query string): responde JSON.
 * Nunca da de baja con un GET, porque los filtros de seguridad abren los enlaces solos.
 *
 * Corre en Node.js: con `cacheComponents` activo Next.js 16 no admite el export `runtime`.
 */
import { manejarBaja } from "@/lib/email/rutas";
import { leerConfigSupabase } from "@/lib/supabase";

export async function POST(request: Request): Promise<Response> {
  const url = new URL(request.url);
  let tokenEnlace = url.searchParams.get("t");
  let desdePagina = false;

  const tipo = request.headers.get("content-type") ?? "";
  if (tipo.includes("application/x-www-form-urlencoded") || tipo.includes("multipart/form-data")) {
    const form = await request.formData().catch(() => null);
    const campo = form?.get("t");
    if (typeof campo === "string" && campo) {
      tokenEnlace = campo;
      desdePagina = form?.get("origen") === "pagina";
    }
  }

  const r = await manejarBaja({
    tokenEnlace,
    secreto: process.env.N8N_HMAC_SECRET,
    token: process.env.HUBSPOT_TOKEN,
    // El token con el uuid de un lead es de la secuencia SE y se da de baja en Supabase (Spec RN-19).
    supabase: leerConfigSupabase(process.env),
  });

  if (desdePagina) {
    // Location relativa: no depende del host que traiga la petición detrás del proxy de Railway.
    const query = new URLSearchParams(r.status === 200 ? { listo: "1" } : { t: tokenEnlace ?? "", error: "1" });
    return new Response(null, { status: 303, headers: { Location: `/email/baja?${query.toString()}` } });
  }
  return Response.json(r.body, { status: r.status });
}

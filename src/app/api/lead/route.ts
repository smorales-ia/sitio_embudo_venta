/**
 * POST /api/lead: recibe el lead del formulario, lo guarda primero en Supabase (fuente principal)
 * y después en HubSpot (upsert por email). Ver src/lib/registroLead.ts.
 *
 * Corre en Node.js: con `cacheComponents` activo Next.js 16 no admite el export
 * `runtime` y usa siempre el runtime de Node.js.
 */
import { erroresPorCampo, honeypotLleno, leadSchema } from "@/lib/lead";
import { registrarLead } from "@/lib/registroLead";
import { leerConfigSupabase } from "@/lib/supabase";

export async function POST(request: Request): Promise<Response> {
  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json({ ok: false, error: "El cuerpo debe ser JSON." }, { status: 400 });
  }

  // Campo trampa lleno: probablemente un bot. Respondemos como si todo saliera bien.
  if (honeypotLleno(cuerpo)) {
    return Response.json({ ok: true });
  }

  const parsed = leadSchema.safeParse(cuerpo);
  if (!parsed.success) {
    return Response.json(
      { ok: false, error: "Datos inválidos.", campos: erroresPorCampo(parsed.error) },
      { status: 400 },
    );
  }

  const resultado = await registrarLead(parsed.data, {
    supabase: leerConfigSupabase(process.env),
    hubspot: { token: process.env.HUBSPOT_TOKEN },
  });
  return Response.json(
    {
      ok: true,
      guardadoEnSupabase: resultado.guardadoEnSupabase,
      guardadoEnHubSpot: resultado.guardadoEnHubSpot,
    },
    { status: resultado.status },
  );
}

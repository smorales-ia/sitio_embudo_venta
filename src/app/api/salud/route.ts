/**
 * GET /api/salud: dice si la app y Supabase responden, sin devolver datos.
 * El servicio cron `supabase-despierto` de Railway la llama una vez al día (Spec RF-33) para que el
 * proyecto gratis de Supabase no se pause por inactividad (se pausa tras 7 días sin uso).
 */
import { connection } from "next/server";
import { leerConfigSupabase, supabaseResponde } from "@/lib/supabase";

export async function GET(): Promise<Response> {
  // Siempre en el momento de la petición: nunca se prerenderiza en el build.
  await connection();

  const config = leerConfigSupabase(process.env);
  if (!config) return Response.json({ ok: true, supabase: "sin_configurar" });

  const responde = await supabaseResponde(config);
  return Response.json(
    { ok: responde, supabase: responde ? "ok" : "error" },
    { status: responde ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * GET /api/salud: dice si la app y Supabase responden, sin devolver datos (Spec RF-33).
 * El flujo `supabase-despierto` del n8n de iapro la llama una vez al día para que el proyecto gratis de Supabase
 * no se pause por inactividad (se pausa tras 7 días sin uso). Todo lo que no es `ok` responde 503, y con eso el
 * flujo avisa por correo. Desde RF-94 suma `configuracion`: booleanos y estados cerrados, nunca un valor.
 */
import { connection } from "next/server";
import { respuestaSalud } from "@/lib/salud";

export async function GET(): Promise<Response> {
  // Siempre en el momento de la petición: nunca se prerenderiza en el build.
  await connection();

  const { status, cuerpo } = await respuestaSalud(process.env);
  return Response.json(cuerpo, { status, headers: { "Cache-Control": "no-store" } });
}

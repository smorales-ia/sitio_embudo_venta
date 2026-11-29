/**
 * Orden del registro de un lead (decisión de Sergio, 28-nov-2026):
 * 1. Supabase, la fuente principal (upsert por email en `leads`).
 * 2. HubSpot, la copia de trabajo del CRM (processLead, sin cambios).
 * 3. Si Supabase guardó, se anota ahí si HubSpot quedó al día, para poder reenviar lo pendiente.
 * Si una de las dos falla, la otra igual se intenta y el lead completo queda en los logs.
 * Nunca lanza: la persona nunca queda bloqueada.
 */
import type { Lead } from "@/lib/lead";
import { processLead, type ProcessLeadDeps } from "@/lib/hubspot";
import { toLeadRow, upsertLeadRow, type SupabaseConfig, type SupabaseOptions } from "@/lib/supabase";

export interface RegistroDeps {
  supabase: SupabaseConfig | null;
  supabaseOptions?: SupabaseOptions;
  hubspot: ProcessLeadDeps;
  logger?: Pick<Console, "log" | "error">;
  ahora?: () => Date;
}

export interface RegistroResult {
  /** 200 si quedó en Supabase y en HubSpot; 202 si alguno falló (el lead queda en los logs). */
  status: 200 | 202;
  guardadoEnSupabase: boolean;
  guardadoEnHubSpot: boolean;
}

export async function registrarLead(lead: Lead, deps: RegistroDeps): Promise<RegistroResult> {
  const logger = deps.logger ?? console;
  const ahora = deps.ahora ?? (() => new Date());
  const fila = toLeadRow(lead, ahora());

  let guardadoEnSupabase = false;
  if (!deps.supabase) {
    logger.log(
      JSON.stringify({ evento: "lead_sin_supabase", motivo: "Falta SUPABASE_URL o SUPABASE_SECRET_KEY", fila }),
    );
  } else {
    const resultado = await upsertLeadRow(fila, deps.supabase, deps.supabaseOptions);
    guardadoEnSupabase = resultado.ok;
    if (!resultado.ok) {
      logger.error(
        JSON.stringify({
          evento: "lead_supabase_fallido",
          motivo: resultado.error,
          status: resultado.status,
          intentos: resultado.attempts,
          fila,
        }),
      );
    }
  }

  const hubspot = await processLead(lead, { ...deps.hubspot, logger });

  if (deps.supabase && guardadoEnSupabase) {
    const marca = await upsertLeadRow(
      { email: lead.email, hubspot_sincronizado: hubspot.guardadoEnHubSpot, hubspot_intento_en: ahora().toISOString() },
      deps.supabase,
      deps.supabaseOptions,
    );
    if (!marca.ok) {
      logger.error(
        JSON.stringify({ evento: "lead_marca_hubspot_fallida", motivo: marca.error, status: marca.status }),
      );
    }
  }

  return {
    status: guardadoEnSupabase && hubspot.guardadoEnHubSpot ? 200 : 202,
    guardadoEnSupabase,
    guardadoEnHubSpot: hubspot.guardadoEnHubSpot,
  };
}

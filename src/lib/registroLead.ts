/**
 * Orden del registro de un lead (decisión de Sergio, 28-nov-2026):
 * 1. Supabase, la fuente principal (upsert por email en `leads`).
 * 2. HubSpot, la copia de trabajo del CRM (processLead, sin cambios).
 * 3. Si Supabase guardó, se anota ahí si HubSpot quedó al día, para poder reenviar lo pendiente.
 * Si una de las dos falla, la otra igual se intenta y el lead completo queda en los logs.
 * Nunca lanza: la persona nunca queda bloqueada.
 *
 * El alta del boletín desde el pie del sitio (Spec RF-66, `correoSecuencia = s4`) primero busca el email
 * (`lead_por_email`, el email en el cuerpo): si ya es lead solo guarda la casilla de marketing con su fecha y no le
 * cambia la calificación, el segmento ni el paso (Respuesta RF-66 · P3); si no lo es, sigue el camino de siempre.
 * Si Supabase no responde no se sabe si ya era lead: HubSpot recibe solo la casilla y el alta queda en los logs.
 */
import type { Lead } from "@/lib/lead";
import { processLead, type ProcessLeadDeps, type ProcessLeadResult } from "@/lib/hubspot";
import {
  actualizarLeadPorId,
  buscarLeadPorEmail,
  toLeadRow,
  upsertLeadRow,
  type LeadRow,
  type SupabaseConfig,
  type SupabaseOptions,
} from "@/lib/supabase";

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

type Logger = Pick<Console, "log" | "error">;

const SIN_CONFIG_SUPABASE = "Falta SUPABASE_URL o SUPABASE_SECRET_KEY";

/**
 * El lead que va a HubSpot cuando no se puede pisar nada: solo el email y la casilla de marketing con su fecha. Va sin
 * `paso` a propósito: `toHubSpotProperties` solo manda lo que viene, así que no salen `lifecyclestage`,
 * `iapro_paso_embudo` ni `iapro_calificacion`.
 */
const soloConsentimiento = (lead: Lead): Lead =>
  ({
    email: lead.email,
    consentimientoMarketing: lead.consentimientoMarketing,
    fechaConsentimiento: lead.fechaConsentimiento,
  }) as unknown as Lead;

const resultadoDe = (guardadoEnSupabase: boolean, hubspot: ProcessLeadResult): RegistroResult => ({
  status: guardadoEnSupabase && hubspot.guardadoEnHubSpot ? 200 : 202,
  guardadoEnSupabase,
  guardadoEnHubSpot: hubspot.guardadoEnHubSpot,
});

/**
 * El alta del boletín cuando no puede seguir el camino de siempre: Supabase sin configurar o caído, o el email ya es
 * lead. Devuelve null si el email todavía no es lead: ahí el alta se guarda como un lead nuevo.
 */
async function altaBoletinSinPisar(
  lead: Lead,
  fila: LeadRow,
  deps: RegistroDeps,
  logger: Logger,
): Promise<RegistroResult | null> {
  const aHubSpot = () => processLead(soloConsentimiento(lead), { ...deps.hubspot, logger });

  if (!deps.supabase) {
    logger.log(JSON.stringify({ evento: "lead_sin_supabase", motivo: SIN_CONFIG_SUPABASE, fila }));
    return resultadoDe(false, await aHubSpot());
  }

  const busqueda = await buscarLeadPorEmail(lead.email, deps.supabase, deps.supabaseOptions);
  if (!busqueda.ok) {
    logger.error(
      JSON.stringify({
        evento: "lead_supabase_fallido",
        motivo: busqueda.error,
        status: busqueda.status,
        intentos: busqueda.attempts,
        fila,
      }),
    );
    return resultadoDe(false, await aHubSpot());
  }
  if (busqueda.id === null) return null;

  // Ya es lead (Respuesta RF-66 · P3): solo la casilla de marketing y su fecha.
  const cambios: LeadRow = { consentimiento_marketing: true };
  if (lead.fechaConsentimiento !== undefined) cambios.fecha_consentimiento = lead.fechaConsentimiento;
  const parche = await actualizarLeadPorId(busqueda.id, cambios, deps.supabase, deps.supabaseOptions);
  if (!parche.ok) {
    logger.error(
      JSON.stringify({
        evento: "lead_supabase_fallido",
        motivo: parche.error,
        status: parche.status,
        intentos: parche.attempts,
        fila: { email: lead.email, ...cambios },
      }),
    );
  }
  // Sin la marca de HubSpot: aquí solo viajó la casilla. El cambio de la casilla encola la copia completa al CRM
  // (trigger `leads_crm_cambio`) y, como la marca queda más vieja que esa salida, la cola la entrega (`naceHecha`).
  return resultadoDe(parche.ok, await aHubSpot());
}

export async function registrarLead(lead: Lead, deps: RegistroDeps): Promise<RegistroResult> {
  const logger = deps.logger ?? console;
  const ahora = deps.ahora ?? (() => new Date());
  const fila = toLeadRow(lead, ahora());

  if (lead.correoSecuencia !== undefined) {
    const alta = await altaBoletinSinPisar(lead, fila, deps, logger);
    if (alta) return alta;
  }

  let guardadoEnSupabase = false;
  if (!deps.supabase) {
    logger.log(JSON.stringify({ evento: "lead_sin_supabase", motivo: SIN_CONFIG_SUPABASE, fila }));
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

  return resultadoDe(guardadoEnSupabase, hubspot);
}

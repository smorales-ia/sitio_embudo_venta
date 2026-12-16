/**
 * Webhook de Calendly (Spec RF-25 y RF-29): guarda en HubSpot la cita vigente de cada lead.
 * Desde la Spec RF-47, con Supabase configurado, antes de HubSpot guarda la cita en `citas` con la oferta del evento
 * y, si es una demo de Escritura en un clic, mueve `leads.etapa_venta` y encola el negocio del CRM.
 * Sin dependencias de Next.js para poder probarlo con fetch, reloj y logger simulados.
 */
import { z } from "zod";
import { verificarFirma, type RespuestaRuta } from "@/lib/firma";
import { buildUpsertBody, upsertContact, type HubSpotProperties, type UpsertOptions } from "@/lib/hubspot";
import { emailSchema, type Oferta } from "@/lib/lead";
import { encolarSalida, pedirSupabase, type OpcionesSalidas } from "@/lib/salidas";
import type { SupabaseConfig } from "@/lib/supabase";

export const RUTA_CALENDLY = "/api/calendly";

/** Nombre exacto del evento de Calendly de la oferta `escritura` (diseño §0 D10): sus citas son de esa oferta. */
export const EVENTO_DEMO_ESCRITURA = "Demo Escritura en un clic";

type Logger = Pick<Console, "log" | "error">;

export interface WebhookCalendlyDeps extends Omit<UpsertOptions, "token"> {
  /** Cuerpo crudo tal como llegó (la firma se calcula sobre él). */
  cuerpo: string;
  /** Encabezado `Calendly-Webhook-Signature`. */
  firma: string | null | undefined;
  /** Clave de firma del webhook (la variable la lee el Route Handler). */
  secreto: string | undefined;
  /** `HUBSPOT_TOKEN`. */
  token: string | undefined;
  /** `leerConfigSupabase(process.env)`; `null` o ausente = la cita queda solo en HubSpot, como antes de RF-47. */
  supabase?: SupabaseConfig | null;
  ahora?: Date;
  logger?: Logger;
}

const fechaIso = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)))
  .transform((v) => new Date(v).toISOString());

/** Campo opcional que nunca invalida el aviso: si no sirve, queda `null` (lo de HubSpot sigue como antes). */
const textoOpcional = z.string().trim().min(1).max(500).nullish().catch(null);

const sobreSchema = z.object({ event: z.string(), payload: z.unknown() });

const reservaSchema = z.object({
  email: emailSchema,
  created_at: fechaIso,
  reschedule_url: z.url().nullish(),
  /** URI del invitado en Calendly: el `id_externo` de la cita (una reprogramación trae uno nuevo). */
  uri: textoOpcional,
  scheduled_event: z.object({
    start_time: fechaIso,
    /** Nombre del evento: dice la oferta de la cita (Spec RF-47). */
    name: textoOpcional,
    location: z.object({ join_url: z.url().nullish() }).nullish(),
  }),
});

const cancelacionSchema = z.object({
  email: emailSchema,
  uri: textoOpcional,
  rescheduled: z.boolean().nullish(),
});

const ok = (status = 200): RespuestaRuta => ({ status, body: { ok: true } });
const fallo = (status: number): RespuestaRuta => ({ status, body: { ok: false } });

/** Propiedades de la reserva: la cita vigente con sus dos marcas de recordatorio vacías. */
function propiedadesReserva(reserva: z.infer<typeof reservaSchema>): HubSpotProperties {
  const props: HubSpotProperties = {
    email: reserva.email,
    iapro_cita_inicio: reserva.scheduled_event.start_time,
    iapro_cita_estado: "agendada",
    iapro_cita_reservada: reserva.created_at,
    iapro_recordatorio_24h: "",
    iapro_recordatorio_1h: "",
  };
  const enlace = reserva.scheduled_event.location?.join_url;
  if (enlace) props.iapro_cita_enlace = enlace;
  if (reserva.reschedule_url) props.iapro_cita_reprogramar = reserva.reschedule_url;
  return props;
}

/** Escribe en HubSpot; sin token o tras el fallo definitivo, deja el dato en los logs y responde 202. */
async function guardarCita(
  properties: HubSpotProperties,
  deps: WebhookCalendlyDeps,
  logger: Logger,
): Promise<RespuestaRuta> {
  if (!deps.token) {
    logger.log(
      JSON.stringify({
        evento: "cita_sin_hubspot",
        motivo: "Falta HUBSPOT_TOKEN",
        payload: buildUpsertBody(properties),
      }),
    );
    return ok(202);
  }

  const resultado = await upsertContact(properties, {
    token: deps.token,
    fetchImpl: deps.fetchImpl,
    sleep: deps.sleep,
    maxRetries: deps.maxRetries,
    baseDelayMs: deps.baseDelayMs,
  });
  if (resultado.ok) return ok();

  logger.error(
    JSON.stringify({
      evento: "cita_hubspot_fallida",
      motivo: resultado.error,
      status: resultado.status,
      intentos: resultado.attempts,
      payload: buildUpsertBody(properties),
    }),
  );
  return ok(202);
}

// ---------------------------------------------------------------------------------------------
// Supabase (Spec RF-47): la cita en `citas`, la etapa de venta y el negocio del CRM, antes de HubSpot
// ---------------------------------------------------------------------------------------------

/** Etapas desde las que una demo agendada avanza (RN-18: las etapas solo avanzan). */
const ETAPAS_ANTES_DE_LA_DEMO = new Set<string | null>([null, "lead", "calificado"]);

const leadRpcSchema = z.array(
  z.object({ id: z.string().min(1), oferta: z.string().nullish(), etapa_venta: z.string().nullish() }),
);
const citaCanceladaSchema = z.array(z.object({ lead_id: z.string().min(1), oferta: z.string().nullish() }));

/** La oferta de la cita sale del nombre del evento; otro nombre o ninguno = el Diagnóstico. */
function ofertaDelEvento(nombre: string | null | undefined): Oferta {
  return nombre?.trim() === EVENTO_DEMO_ESCRITURA ? "escritura" : "diagnostico";
}

const urlRest = (config: SupabaseConfig, recurso: string) => `${config.url}/rest/v1/${recurso}`;

/** Registra que la cita no quedó completa en Supabase, sin datos personales. Devuelve `false` (falló). */
function supabaseFallida(logger: Logger, paso: string, r: { status?: number; attempts?: number } = {}): false {
  logger.error(
    JSON.stringify({ evento: "cita_supabase_fallida", paso, status: r.status ?? null, intentos: r.attempts ?? 0 }),
  );
  return false;
}

/** Reserva: busca el lead (el email va en el cuerpo, nunca en la URL), guarda la cita y, si es de la oferta, avanza. */
async function reservaEnSupabase(
  reserva: z.infer<typeof reservaSchema>,
  config: SupabaseConfig,
  op: OpcionesSalidas,
  logger: Logger,
): Promise<boolean> {
  if (!reserva.uri) return supabaseFallida(logger, "cita_sin_id");
  const oferta = ofertaDelEvento(reserva.scheduled_event.name);

  const busqueda = await pedirSupabase(
    urlRest(config, "rpc/lead_por_email"),
    "POST",
    config,
    op,
    { p_email: reserva.email },
    undefined,
    true,
  );
  if (!busqueda.ok) return supabaseFallida(logger, "lead", busqueda);
  const leads = leadRpcSchema.safeParse(busqueda.datos);
  if (!leads.success) return supabaseFallida(logger, "lead", busqueda);
  const lead = leads.data[0];
  if (!lead) {
    // RN-05: sin el formulario (privacidad aceptada) no se crea el lead; la cita queda solo en HubSpot.
    logger.log(JSON.stringify({ evento: "cita_sin_lead", oferta }));
    return true;
  }

  const cita = await pedirSupabase(
    urlRest(config, "citas?on_conflict=id_externo"),
    "POST",
    config,
    op,
    {
      lead_id: lead.id,
      oferta,
      proveedor: "calendly",
      id_externo: reserva.uri,
      inicio: reserva.scheduled_event.start_time,
      estado: "agendada",
      enlace: reserva.scheduled_event.location?.join_url ?? null,
      reprogramar: reserva.reschedule_url ?? null,
      reservada_en: reserva.created_at,
    },
    "resolution=merge-duplicates,return=minimal",
  );
  if (!cita.ok) return supabaseFallida(logger, "cita", cita);
  if (oferta !== "escritura") return true;

  const etapa = lead.etapa_venta ?? null;
  if (ETAPAS_ANTES_DE_LA_DEMO.has(etapa)) {
    // El filtro repite la condición en la base: nunca retrocede una etapa que cambió entre la lectura y la escritura.
    const avance = await pedirSupabase(
      urlRest(
        config,
        `leads?id=eq.${encodeURIComponent(lead.id)}&or=(etapa_venta.is.null,etapa_venta.in.(lead,calificado))`,
      ),
      "PATCH",
      config,
      op,
      { etapa_venta: "demo_agendada" },
      "return=minimal",
    );
    if (!avance.ok) return supabaseFallida(logger, "etapa", avance);
  } else if (etapa !== "demo_agendada") {
    return true;
  }

  const negocio = await encolarSalida(
    { destino: "crm", tipo: "negocio", clave: `negocio:${lead.id}`, carga: { etapa: "demo_agendada" }, leadId: lead.id },
    config,
    op,
  );
  return negocio.ok ? true : supabaseFallida(logger, "negocio", negocio);
}

/** Cancelación: la cita queda `cancelada`; si era una demo de la oferta (y no una reprogramación), vuelve a `calificado`. */
async function cancelacionEnSupabase(
  cancelacion: z.infer<typeof cancelacionSchema>,
  config: SupabaseConfig,
  op: OpcionesSalidas,
  logger: Logger,
): Promise<boolean> {
  if (!cancelacion.uri) return supabaseFallida(logger, "cita_sin_id");

  const cita = await pedirSupabase(
    urlRest(config, `citas?id_externo=eq.${encodeURIComponent(cancelacion.uri)}&estado=eq.agendada&select=lead_id,oferta`),
    "PATCH",
    config,
    op,
    { estado: "cancelada" },
    "return=representation",
    true,
  );
  if (!cita.ok) return supabaseFallida(logger, "cita", cita);
  // Una reprogramación cancela solo la cita vieja: la nueva llega con su propio invitee.created.
  if (cancelacion.rescheduled) return true;

  const filas = citaCanceladaSchema.safeParse(cita.datos);
  if (!filas.success) return supabaseFallida(logger, "cita", cita);
  const demo = filas.data.find((f) => f.oferta === "escritura");
  if (!demo) return true;

  // RN-18: la única vuelta atrás automática, y solo desde `demo_agendada`.
  const vuelta = await pedirSupabase(
    urlRest(config, `leads?id=eq.${encodeURIComponent(demo.lead_id)}&etapa_venta=eq.demo_agendada`),
    "PATCH",
    config,
    op,
    { etapa_venta: "calificado" },
    "return=minimal",
  );
  return vuelta.ok ? true : supabaseFallida(logger, "etapa", vuelta);
}

/** Corre lo de Supabase si está configurado; `false` si algo falló (la respuesta pasa a 202). Nunca lanza. */
async function enSupabase(
  deps: WebhookCalendlyDeps,
  logger: Logger,
  accion: (config: SupabaseConfig, op: OpcionesSalidas) => Promise<boolean>,
): Promise<boolean> {
  if (!deps.supabase) {
    logger.log(JSON.stringify({ evento: "cita_sin_supabase", motivo: "Falta SUPABASE_URL o SUPABASE_SECRET_KEY" }));
    return true;
  }
  try {
    return await accion(deps.supabase, { fetchImpl: deps.fetchImpl, sleep: deps.sleep });
  } catch {
    return supabaseFallida(logger, "inesperado");
  }
}

/**
 * Atiende un webhook de Calendly. Nunca lanza y nunca devuelve detalles internos:
 * 503 sin secreto, 401 sin firma válida, 400 si el cuerpo no sirve, 200 o 202 en lo demás
 * (202 si Supabase o HubSpot no guardaron: el aviso igual queda en los logs).
 */
export async function manejarWebhookCalendly(deps: WebhookCalendlyDeps): Promise<RespuestaRuta> {
  const logger = deps.logger ?? console;

  if (!deps.secreto) {
    logger.error(JSON.stringify({ evento: "recordatorios_sin_config", ruta: RUTA_CALENDLY }));
    return fallo(503);
  }

  const firmaValida = verificarFirma({
    cuerpo: deps.cuerpo,
    firma: deps.firma,
    secreto: deps.secreto,
    ahora: deps.ahora ?? new Date(),
  });
  if (!firmaValida) return fallo(401);

  let datos: unknown;
  try {
    datos = JSON.parse(deps.cuerpo);
  } catch {
    return fallo(400);
  }
  const sobre = sobreSchema.safeParse(datos);
  if (!sobre.success) return fallo(400);

  if (sobre.data.event === "invitee.created") {
    const reserva = reservaSchema.safeParse(sobre.data.payload);
    if (!reserva.success) return fallo(400);
    const supabaseOk = await enSupabase(deps, logger, (config, op) => reservaEnSupabase(reserva.data, config, op, logger));
    const r = await guardarCita(propiedadesReserva(reserva.data), deps, logger);
    return supabaseOk ? r : ok(202);
  }

  if (sobre.data.event === "invitee.canceled") {
    const cancelacion = cancelacionSchema.safeParse(sobre.data.payload);
    if (!cancelacion.success) return fallo(400);
    const supabaseOk = await enSupabase(deps, logger, (config, op) =>
      cancelacionEnSupabase(cancelacion.data, config, op, logger),
    );
    // Una reprogramación cancela la cita vieja: la nueva llega con su propio invitee.created.
    if (cancelacion.data.rescheduled) return supabaseOk ? ok() : ok(202);
    const r = await guardarCita({ email: cancelacion.data.email, iapro_cita_estado: "cancelada" }, deps, logger);
    return supabaseOk ? r : ok(202);
  }

  // Otros eventos de Calendly no son de la cita: se acusan recibo sin escribir nada.
  return ok();
}

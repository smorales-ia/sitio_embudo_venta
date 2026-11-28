/**
 * Webhook de Calendly (Spec RF-25 y RF-29): guarda en HubSpot la cita vigente de cada lead.
 * Sin dependencias de Next.js para poder probarlo con fetch, reloj y logger simulados.
 */
import { z } from "zod";
import { verificarFirma, type RespuestaRuta } from "@/lib/firma";
import { buildUpsertBody, upsertContact, type HubSpotProperties, type UpsertOptions } from "@/lib/hubspot";
import { emailSchema } from "@/lib/lead";

export const RUTA_CALENDLY = "/api/calendly";

export interface WebhookCalendlyDeps extends Omit<UpsertOptions, "token"> {
  /** Cuerpo crudo tal como llegó (la firma se calcula sobre él). */
  cuerpo: string;
  /** Encabezado `Calendly-Webhook-Signature`. */
  firma: string | null | undefined;
  /** Clave de firma del webhook (la variable la lee el Route Handler). */
  secreto: string | undefined;
  /** `HUBSPOT_TOKEN`. */
  token: string | undefined;
  ahora?: Date;
  logger?: Pick<Console, "log" | "error">;
}

const fechaIso = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)))
  .transform((v) => new Date(v).toISOString());

const sobreSchema = z.object({ event: z.string(), payload: z.unknown() });

const reservaSchema = z.object({
  email: emailSchema,
  created_at: fechaIso,
  reschedule_url: z.url().nullish(),
  scheduled_event: z.object({
    start_time: fechaIso,
    location: z.object({ join_url: z.url().nullish() }).nullish(),
  }),
});

const cancelacionSchema = z.object({
  email: emailSchema,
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
  logger: Pick<Console, "log" | "error">,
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

/**
 * Atiende un webhook de Calendly. Nunca lanza y nunca devuelve detalles internos:
 * 503 sin secreto, 401 sin firma válida, 400 si el cuerpo no sirve, 200 o 202 en lo demás.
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
    return guardarCita(propiedadesReserva(reserva.data), deps, logger);
  }

  if (sobre.data.event === "invitee.canceled") {
    const cancelacion = cancelacionSchema.safeParse(sobre.data.payload);
    if (!cancelacion.success) return fallo(400);
    // Una reprogramación cancela la cita vieja: la nueva llega con su propio invitee.created.
    if (cancelacion.data.rescheduled) return ok();
    return guardarCita({ email: cancelacion.data.email, iapro_cita_estado: "cancelada" }, deps, logger);
  }

  // Otros eventos de Calendly no son de la cita: se acusan recibo sin escribir nada.
  return ok();
}

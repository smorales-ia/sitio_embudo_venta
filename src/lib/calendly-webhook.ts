/**
 * Webhook de Calendly (Spec RF-25 y RF-29): guarda en HubSpot la cita vigente de cada lead.
 * Desde la Spec RF-47, con Supabase configurado, antes de HubSpot guarda la cita en `citas` con la oferta del evento
 * y, si es una demo de Escritura en un clic, mueve `leads.etapa_venta` y encola el negocio del CRM.
 * Desde la Spec RF-48, una demo de Escritura en un clic encola además sus avisos: al reservar, a la persona y al dueño;
 * al cancelar (no al reprogramar), al dueño.
 * Sin dependencias de Next.js para poder probarlo con fetch, reloj y logger simulados.
 */
import { z } from "zod";
import {
  encolarAvisoCancelacion,
  encolarAvisosReserva,
  type AvisosDeps,
  type CitaAviso,
  type LeadAviso,
} from "@/lib/avisos";
import {
  etapaAAplicar,
  etapaTrasCancelarDemo,
  filtroEtapaExacta,
  filtroEtapasAnteriores,
} from "@/lib/etapas";
import { verificarFirma, type RespuestaRuta } from "@/lib/firma";
import {
  buildUpsertBody,
  leerContactoPorEmail,
  upsertContact,
  type HubSpotProperties,
  type UpsertOptions,
} from "@/lib/hubspot";
import { emailSchema, type Oferta } from "@/lib/lead";
import type { EtapaVenta } from "@/lib/proveedores/crm";
import { encolarMoverNegocio, encolarSalida, pedirSupabase, type OpcionesSalidas } from "@/lib/salidas";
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
  /** `EMAIL_AVISOS_DUENO`: a quién van los avisos de la demo al dueño (Spec RF-48); vacío = quedan en los logs. */
  emailDueno?: string | undefined;
  ahora?: Date;
  logger?: Logger;
}

/** Portal de HubSpot de iapro: el enlace al contacto en el aviso al dueño (skill plataforma-datos). */
const PORTAL_HUBSPOT = "52065410";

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

/** Etapa de venta de una demo reservada (Spec RF-47); desde dónde se puede avanzar hasta ella lo decide RN-18. */
const ETAPA_DEMO = "demo_agendada";

/** Dato del lead para los avisos (RF-48): si no sirve, queda `null` y nunca invalida la cita. */
const datoLead = z.string().nullish().catch(null);

const leadRpcSchema = z.array(
  z.object({
    id: z.string().min(1),
    oferta: z.string().nullish(),
    etapa_venta: z.string().nullish(),
    email: datoLead,
    nombre: datoLead,
    empresa: datoLead,
    telefono: datoLead,
    rol: datoLead,
    operaciones_mes: datoLead,
    mutuarias: datoLead,
    plazo: datoLead,
    utm_source: datoLead,
    utm_content: datoLead,
  }),
);
type FilaLead = z.infer<typeof leadRpcSchema>[number];
const citaCanceladaSchema = z.array(z.object({ lead_id: z.string().min(1), oferta: z.string().nullish() }));

/** Avisos de la demo que salen después de HubSpot (el del dueño lleva el enlace al contacto en el CRM). */
interface AvisosPendientes {
  reserva?: { lead: LeadAviso; cita: CitaAviso };
  cancelacion?: { leadId: string; idExterno: string };
}

/** Los datos del lead para los avisos; `null` si la lectura no los trajo (sin ellos los avisos no se arman). */
function leadAviso(fila: FilaLead): LeadAviso | null {
  if (!fila.email) return null;
  return { ...fila, email: fila.email };
}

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
  avisos: AvisosPendientes,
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

  // RF-48: la demo quedó guardada; sus avisos salen después de HubSpot.
  const datos = leadAviso(lead);
  if (datos) {
    avisos.reserva = {
      lead: datos,
      cita: {
        idExterno: reserva.uri,
        inicio: reserva.scheduled_event.start_time,
        enlace: reserva.scheduled_event.location?.join_url ?? null,
        reprogramar: reserva.reschedule_url ?? null,
      },
    };
  } else {
    logger.log(JSON.stringify({ evento: "aviso_sin_datos_del_lead" }));
  }

  const etapa = (lead.etapa_venta ?? null) as EtapaVenta | null;
  // RN-18 (src/lib/etapas.ts): la reserva solo avanza desde una etapa anterior a la demo.
  const nueva = etapaAAplicar(etapa, ETAPA_DEMO, "app");
  if (nueva !== null) {
    // El filtro repite la condición en la base: nunca retrocede una etapa que cambió entre la lectura y la escritura.
    const avance = await pedirSupabase(
      urlRest(config, `leads?id=eq.${encodeURIComponent(lead.id)}&${filtroEtapasAnteriores(nueva)}`),
      "PATCH",
      config,
      op,
      { etapa_venta: nueva },
      "return=minimal",
    );
    if (!avance.ok) return supabaseFallida(logger, "etapa", avance);
  } else if (etapa !== ETAPA_DEMO) {
    return true;
  }

  const negocio = await encolarSalida(
    { destino: "crm", tipo: "negocio", clave: `negocio:${lead.id}`, carga: { etapa: "demo_agendada" }, leadId: lead.id },
    config,
    op,
  );
  if (!negocio.ok) return supabaseFallida(logger, "negocio", negocio);

  // Spec §6.1 (#173): tras una cancelación el negocio quedó en «Lead»; al reagendar vuelve solo a «Demo agendada».
  // La clave lleva la cita: cada ciclo cuenta y el mismo aviso repetido no encola dos veces.
  const vuelta = await encolarMoverNegocio({ leadId: lead.id, etapa: ETAPA_DEMO, cita: reserva.uri }, config, op);
  return vuelta.ok ? true : supabaseFallida(logger, "negocio", vuelta);
}

const etapaLeadSchema = z.array(z.object({ etapa_venta: z.string().nullish() }));

/**
 * Cancelación: la cita queda `cancelada`; si era una demo de la oferta (y no una reprogramación) y el lead sigue en
 * `demo_agendada`, encola el negocio de vuelta a «Lead» y después lo deja en `calificado` (Spec §6.1, RF-47, RN-18).
 */
async function cancelacionEnSupabase(
  cancelacion: z.infer<typeof cancelacionSchema>,
  config: SupabaseConfig,
  op: OpcionesSalidas,
  logger: Logger,
  avisos: AvisosPendientes,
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
  avisos.cancelacion = { leadId: demo.lead_id, idExterno: cancelacion.uri };

  // La etapa actual del lead, por su id (el email nunca va en la URL): sin ella no se encola ni se cambia nada.
  const lectura = await pedirSupabase(
    urlRest(config, `leads?id=eq.${encodeURIComponent(demo.lead_id)}&select=etapa_venta`),
    "GET",
    config,
    op,
  );
  if (!lectura.ok) return supabaseFallida(logger, "lead", lectura);
  const etapas = etapaLeadSchema.safeParse(lectura.datos);
  if (!etapas.success) return supabaseFallida(logger, "lead", lectura);
  const actual = (etapas.data[0]?.etapa_venta ?? null) as EtapaVenta | null;

  // RN-18 (src/lib/etapas.ts): la única vuelta atrás automática, y solo desde `demo_agendada`.
  const anterior = etapaTrasCancelarDemo(actual);
  if (anterior === null) return true;

  // Spec §6.1 (#173) y RO-06: el negocio vuelve a «Lead» y se encola antes del PATCH que lo condiciona; si la cola
  // falla, el lead y el negocio quedan los dos en `demo_agendada`.
  const mover = await encolarMoverNegocio({ leadId: demo.lead_id, etapa: "lead", cita: cancelacion.uri }, config, op);
  if (!mover.ok) return supabaseFallida(logger, "negocio", mover);

  const vuelta = await pedirSupabase(
    urlRest(config, `leads?id=eq.${encodeURIComponent(demo.lead_id)}&${filtroEtapaExacta(ETAPA_DEMO)}`),
    "PATCH",
    config,
    op,
    { etapa_venta: anterior },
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

// ---------------------------------------------------------------------------------------------
// Avisos de la demo (Spec RF-48): por la cola de salida; si fallan, quedan en los logs y Calendly recibe 2xx
// ---------------------------------------------------------------------------------------------

const depsAvisos = (deps: WebhookCalendlyDeps, logger: Logger): AvisosDeps => ({
  supabase: deps.supabase ?? null,
  emailDueno: deps.emailDueno,
  fetchImpl: deps.fetchImpl,
  sleep: deps.sleep,
  logger,
});

/** Enlace al contacto en el CRM con el `hs_object_id` que devuelve HubSpot; `null` si no se puede leer. */
async function urlContactoCrm(email: string, deps: WebhookCalendlyDeps): Promise<string | null> {
  if (!deps.token) return null;
  try {
    const lectura = await leerContactoPorEmail(email, ["hs_object_id"], {
      token: deps.token,
      fetchImpl: deps.fetchImpl,
      sleep: deps.sleep,
      maxRetries: deps.maxRetries,
      baseDelayMs: deps.baseDelayMs,
    });
    const id = lectura.ok && lectura.encontrado ? lectura.contacto.hs_object_id : null;
    return id && /^\d+$/.test(id) ? `https://app.hubspot.com/contacts/${PORTAL_HUBSPOT}/record/0-1/${id}` : null;
  } catch {
    return null;
  }
}

/** Datos del lead para el aviso de cancelación (el email va en el cuerpo, nunca en la URL); `null` si no se pueden leer. */
async function leerLeadAviso(
  email: string,
  leadId: string,
  config: SupabaseConfig,
  op: OpcionesSalidas,
): Promise<LeadAviso | null> {
  try {
    const r = await pedirSupabase(urlRest(config, "rpc/lead_por_email"), "POST", config, op, { p_email: email }, undefined, true);
    const filas = r.ok ? leadRpcSchema.safeParse(r.datos) : null;
    const fila = filas?.success ? filas.data.find((f) => f.id === leadId) : undefined;
    return fila ? leadAviso(fila) : null;
  } catch {
    return null;
  }
}

async function avisarReserva(
  aviso: NonNullable<AvisosPendientes["reserva"]>,
  email: string,
  deps: WebhookCalendlyDeps,
  logger: Logger,
): Promise<void> {
  // El enlace al CRM solo va en el aviso al dueño: sin `EMAIL_AVISOS_DUENO` no se le pregunta a HubSpot.
  const contactoCrmUrl = deps.emailDueno?.trim() ? await urlContactoCrm(email, deps) : null;
  await encolarAvisosReserva({ ...aviso, contactoCrmUrl }, depsAvisos(deps, logger));
}

/** Sin `EMAIL_AVISOS_DUENO` no lee nada más: el aviso queda en los logs con lo que ya se sabe. */
async function avisarCancelacion(
  aviso: NonNullable<AvisosPendientes["cancelacion"]>,
  email: string,
  deps: WebhookCalendlyDeps,
  logger: Logger,
): Promise<void> {
  const datos =
    deps.emailDueno?.trim() && deps.supabase
      ? await leerLeadAviso(email, aviso.leadId, deps.supabase, { fetchImpl: deps.fetchImpl, sleep: deps.sleep })
      : null;
  await encolarAvisoCancelacion(
    { lead: datos ?? { id: aviso.leadId, email }, cita: { idExterno: aviso.idExterno } },
    depsAvisos(deps, logger),
  );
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
    const avisos: AvisosPendientes = {};
    const supabaseOk = await enSupabase(deps, logger, (config, op) =>
      reservaEnSupabase(reserva.data, config, op, logger, avisos),
    );
    const r = await guardarCita(propiedadesReserva(reserva.data), deps, logger);
    if (avisos.reserva) await avisarReserva(avisos.reserva, reserva.data.email, deps, logger);
    return supabaseOk ? r : ok(202);
  }

  if (sobre.data.event === "invitee.canceled") {
    const cancelacion = cancelacionSchema.safeParse(sobre.data.payload);
    if (!cancelacion.success) return fallo(400);
    const avisos: AvisosPendientes = {};
    const supabaseOk = await enSupabase(deps, logger, (config, op) =>
      cancelacionEnSupabase(cancelacion.data, config, op, logger, avisos),
    );
    // Una reprogramación cancela la cita vieja: la nueva llega con su propio invitee.created (y sus avisos).
    if (cancelacion.data.rescheduled) return supabaseOk ? ok() : ok(202);
    const r = await guardarCita({ email: cancelacion.data.email, iapro_cita_estado: "cancelada" }, deps, logger);
    if (avisos.cancelacion) await avisarCancelacion(avisos.cancelacion, cancelacion.data.email, deps, logger);
    return supabaseOk ? r : ok(202);
  }

  // Otros eventos de Calendly no son de la cita: se acusan recibo sin escribir nada.
  return ok();
}

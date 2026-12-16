/**
 * Avisos de la demo de la oferta `escritura` (Spec RF-48): al reservar, un correo a la persona y otro al dueño con los
 * datos del lead; al cancelar, un aviso al dueño. La app los arma y los deja en la cola de salida (`salidas`, destino
 * `correo`, tipo `aviso_cita`); n8n los entrega (Spec RF-44). Son de servicio: no miran el consentimiento de marketing
 * (RN-08). Si la cola no está o falla, el aviso queda completo en los logs y nada se interrumpe (RN-16).
 * Sin dependencias de Next.js: la variable `EMAIL_AVISOS_DUENO` la lee el Route Handler.
 */
import {
  avisoCancelacionDueno,
  avisoReservaDueno,
  avisoReservaProspecto,
  type CorreoAviso,
  type DatosDueno,
} from "@/content/email-escritura";
import { preguntas } from "@/content/escritura";
import type { Cita } from "@/lib/proveedores/agenda";
import { diaChile, horaChile } from "@/lib/recordatorios";
import { encolarSalida, type OpcionesSalidas } from "@/lib/salidas";
import type { SupabaseConfig } from "@/lib/supabase";

type Logger = Pick<Console, "log" | "error">;

/** Lo que los avisos usan del lead (columnas de `leads`); lo que falta se omite. */
export interface LeadAviso {
  id: string;
  email: string;
  nombre?: string | null;
  empresa?: string | null;
  telefono?: string | null;
  rol?: string | null;
  operaciones_mes?: string | null;
  mutuarias?: string | null;
  plazo?: string | null;
  utm_source?: string | null;
  utm_content?: string | null;
}

/** La cita del aviso (campos de `Cita`); sin enlace o sin enlace para reprogramar, esa línea se omite. */
export type CitaAviso = Pick<Cita, "idExterno" | "inicio"> & {
  enlace?: string | null;
  reprogramar?: string | null;
};

export interface EntradaAvisosReserva {
  lead: LeadAviso;
  cita: CitaAviso;
  /** Enlace al contacto en el CRM; sin él, esa línea se omite. */
  contactoCrmUrl?: string | null;
}

export interface EntradaAvisoCancelacion {
  lead: LeadAviso;
  cita: Pick<CitaAviso, "idExterno"> & Partial<CitaAviso>;
}

export interface AvisosDeps extends OpcionesSalidas {
  /** Configuración de Supabase (la lee el Route Handler); `null` = el aviso queda en los logs. */
  supabase: SupabaseConfig | null;
  /** `EMAIL_AVISOS_DUENO`; vacío = el aviso al dueño queda en los logs. Su valor nunca va a un log. */
  emailDueno: string | undefined;
  logger?: Logger;
}

type Destino = "prospecto" | "dueno" | "cancelada";

/** Llave idempotente por cita: la misma cita nunca crea dos avisos del mismo tipo. */
const claveAviso = (destino: Destino, idExterno: string) => `aviso_cita:${destino}:${idExterno}`;

const texto = (v: string | null | undefined) => v?.trim() ?? "";

/** Etiqueta de una respuesta (diseño §12.3); un valor que no está en la tabla se muestra tal cual. */
function etiqueta(opciones: ReadonlyArray<{ value: string; label: string }>, valor: string | null | undefined) {
  const v = texto(valor);
  return opciones.find((o) => o.value === v)?.label ?? v;
}

/** Los datos del lead listos para el aviso al dueño. */
function datosDueno(lead: LeadAviso): DatosDueno {
  return {
    nombre: texto(lead.nombre),
    estudio: texto(lead.empresa),
    email: texto(lead.email),
    celular: texto(lead.telefono),
    rol: etiqueta(preguntas.rol.opciones, lead.rol),
    operaciones: etiqueta(preguntas.operaciones.opciones, lead.operaciones_mes),
    mutuarias: etiqueta(preguntas.mutuarias.opciones, lead.mutuarias),
    plazo: etiqueta(preguntas.plazo.opciones, lead.plazo),
    origen: [texto(lead.utm_source), texto(lead.utm_content)].filter(Boolean).join(" / "),
  };
}

interface Aviso {
  clave: string;
  leadId: string;
  destinatario: string;
  correo: CorreoAviso;
}

/** Deja el aviso en los logs con su texto (nunca el correo del destinatario). */
function aLosLogs(logger: Logger, evento: string, aviso: Aviso, detalle: Record<string, unknown> = {}) {
  logger.error(
    JSON.stringify({
      evento,
      clave: aviso.clave,
      lead_id: aviso.leadId,
      ...detalle,
      asunto: aviso.correo.asunto,
      texto: aviso.correo.texto,
    }),
  );
}

/** Encola un aviso en `salidas`; si no hay Supabase o falla, queda en los logs. Nunca lanza. */
async function encolar(aviso: Aviso, deps: AvisosDeps, logger: Logger): Promise<void> {
  if (!deps.supabase) {
    aLosLogs(logger, "aviso_no_encolado", aviso, { motivo: "Falta SUPABASE_URL o SUPABASE_SECRET_KEY" });
    return;
  }
  const r = await encolarSalida(
    {
      destino: "correo",
      tipo: "aviso_cita",
      clave: aviso.clave,
      leadId: aviso.leadId,
      carga: {
        destinatario: aviso.destinatario,
        asunto: aviso.correo.asunto,
        html: aviso.correo.html,
        texto: aviso.correo.texto,
      },
    },
    deps.supabase,
    { fetchImpl: deps.fetchImpl, sleep: deps.sleep },
  );
  if (!r.ok) aLosLogs(logger, "aviso_no_encolado", aviso, { status: r.status ?? null, intentos: r.attempts });
}

/** El aviso al dueño: sin `EMAIL_AVISOS_DUENO` no se encola y queda en los logs. */
async function encolarAlDueno(
  clave: string,
  leadId: string,
  correo: CorreoAviso,
  deps: AvisosDeps,
  logger: Logger,
): Promise<void> {
  const destinatario = deps.emailDueno?.trim();
  if (!destinatario) {
    logger.log(
      JSON.stringify({ evento: "aviso_dueno_sin_destinatario", clave, lead_id: leadId, asunto: correo.asunto, texto: correo.texto }),
    );
    return;
  }
  await encolar({ clave, leadId, destinatario, correo }, deps, logger);
}

const fallaInesperada = (logger: Logger, idExterno: string | undefined) =>
  logger.error(JSON.stringify({ evento: "aviso_no_encolado", motivo: "inesperado", cita: idExterno ?? null }));

/** Al reservar: el aviso a la persona y el aviso al dueño. Nunca lanza. */
export async function encolarAvisosReserva(entrada: EntradaAvisosReserva, deps: AvisosDeps): Promise<void> {
  const logger = deps.logger ?? console;
  try {
    const { lead, cita } = entrada;
    const inicio = new Date(cita.inicio);
    const fecha = diaChile(inicio);
    const hora = horaChile(inicio);
    const enlace = texto(cita.enlace);

    await encolar(
      {
        clave: claveAviso("prospecto", cita.idExterno),
        leadId: lead.id,
        destinatario: lead.email,
        correo: avisoReservaProspecto({
          nombre: texto(lead.nombre),
          fecha,
          hora,
          enlace,
          reprogramar: texto(cita.reprogramar),
        }),
      },
      deps,
      logger,
    );

    const dueno = avisoReservaDueno({
      ...datosDueno(lead),
      videollamada: enlace,
      contactoCrm: texto(entrada.contactoCrmUrl),
      fecha,
      hora,
    });
    await encolarAlDueno(claveAviso("dueno", cita.idExterno), lead.id, dueno, deps, logger);
  } catch {
    fallaInesperada(logger, entrada?.cita?.idExterno);
  }
}

/** Al cancelar (no al reprogramar): el aviso al dueño. Nunca lanza. */
export async function encolarAvisoCancelacion(entrada: EntradaAvisoCancelacion, deps: AvisosDeps): Promise<void> {
  const logger = deps.logger ?? console;
  try {
    const { lead, cita } = entrada;
    const inicio = cita.inicio ? new Date(cita.inicio) : null;
    const correo = avisoCancelacionDueno({
      ...datosDueno(lead),
      ...(inicio ? { fecha: diaChile(inicio), hora: horaChile(inicio) } : {}),
    });
    await encolarAlDueno(claveAviso("cancelada", cita.idExterno), lead.id, correo, deps, logger);
  } catch {
    fallaInesperada(logger, entrada?.cita?.idExterno);
  }
}

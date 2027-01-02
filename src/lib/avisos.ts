/**
 * Avisos de servicio al dueño y a la persona. Todos se arman en la app y se dejan en la cola de salida (`salidas`,
 * destino `correo`); n8n los entrega (Spec RF-44). No miran el consentimiento de marketing (RN-08) y, si la cola no
 * está o falla, quedan completos en los logs sin interrumpir nada (RN-16).
 * - Avisos de la demo de la oferta `escritura` (Spec RF-48, tipo `aviso_cita`): al reservar, un correo a la persona y
 *   otro al dueño con los datos del lead; al cancelar, un aviso al dueño.
 * - Aviso de la copia del estado de S1 (Spec RF-96, tipo `aviso_importacion_s1`): cuando la salida
 *   `crm:importar_estado_s1` queda `fallida` tras sus 5 intentos, un solo correo al dueño con el motivo del último
 *   intento y cómo reintentarla. La propia fila del aviso en `salidas` es la marca de que ya se avisó.
 * Sin dependencias de Next.js: la variable `EMAIL_AVISOS_DUENO` la lee el Route Handler.
 */
import { z } from "zod";
import { armarAvisoImportacionS1, avisoImportacionS1 } from "@/content/email-campana";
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
import {
  encolarSalida,
  MAX_SALIDAS_POR_PASADA,
  pedirSupabase,
  TIPO_IMPORTAR_S1,
  type OpcionesSalidas,
} from "@/lib/salidas";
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

/** Tipo de las salidas de los avisos de la demo (Spec RF-48). */
const TIPO_AVISO_CITA = "aviso_cita";

/** Llave idempotente por cita: la misma cita nunca crea dos avisos del mismo tipo. */
const claveAviso = (destino: Destino, idExterno: string) => `${TIPO_AVISO_CITA}:${destino}:${idExterno}`;

const SIN_SUPABASE = "Falta SUPABASE_URL o SUPABASE_SECRET_KEY";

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
  /** Tipo de la salida; por defecto, el de los avisos de la demo. */
  tipo?: string;
  /** Lead del aviso; el de la importación de S1 (RF-96) no tiene lead y va sin `lead_id`. */
  leadId?: string;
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
    aLosLogs(logger, "aviso_no_encolado", aviso, { motivo: SIN_SUPABASE });
    return;
  }
  const r = await encolarSalida(
    {
      destino: "correo",
      tipo: aviso.tipo ?? TIPO_AVISO_CITA,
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

// ---------------------------------------------------------------------------------------------
// Aviso de la copia del estado de S1 que se rindió (Spec RF-96), dentro de POST /api/salidas/pendientes
// ---------------------------------------------------------------------------------------------

/** Tipo de la salida del aviso; su clave lleva el id de la salida fallida, así el aviso sale una sola vez por salida. */
export const TIPO_AVISO_IMPORTACION_S1 = "aviso_importacion_s1";
export const claveAvisoImportacionS1 = (salidaId: string) => `${TIPO_AVISO_IMPORTACION_S1}:${salidaId}`;

const EVENTO_IMPORTACION_FALLIDO = "aviso_importacion_s1_supabase_fallido";

const filaFallidaSchema = z.object({ id: z.string().min(1), error: z.string().nullable().optional() });

/** Las salidas de la copia del estado de S1 que ya se rindieron (`fallida`): solo filtros `eq.` (S4 de la spec). */
const urlFallidas = (config: SupabaseConfig) =>
  `${config.url}/rest/v1/salidas?select=id,error&tipo=eq.${TIPO_IMPORTAR_S1}&estado=eq.fallida` +
  `&order=creado_en.asc&limit=${MAX_SALIDAS_POR_PASADA}`;

/** Si ya existe el aviso de esa salida: la propia fila en `salidas` es la marca de «ya se avisó». */
const urlAvisoExistente = (config: SupabaseConfig, clave: string) =>
  `${config.url}/rest/v1/salidas?select=id&clave=eq.${encodeURIComponent(clave)}&limit=1`;

/** Registra que Supabase no respondió, sin datos personales ni valores de la carga. */
const supabaseFallido = (logger: Logger, r: { status?: number; attempts: number }) =>
  logger.error(JSON.stringify({ evento: EVENTO_IMPORTACION_FALLIDO, status: r.status ?? null, intentos: r.attempts }));

/**
 * Avisa al dueño de cada copia del estado de S1 que quedó `fallida` (Spec RF-96), una sola vez por salida: la clave
 * `aviso_importacion_s1:<id>` se recalcula igual en cada pasada, así que ni dos pasadas a la vez mandan dos correos.
 * Sin `EMAIL_AVISOS_DUENO` el aviso queda en los logs; si Supabase o la cola fallan, la pasada siguiente lo reintenta
 * con la misma clave. Los logs nunca llevan el destinatario ni la clave de Supabase. Nunca lanza.
 */
export async function pasadaAvisoImportacionS1(deps: AvisosDeps): Promise<void> {
  const logger = deps.logger ?? console;
  const config = deps.supabase;
  if (!config) {
    logger.error(JSON.stringify({ evento: "aviso_no_encolado", tipo: TIPO_AVISO_IMPORTACION_S1, motivo: SIN_SUPABASE }));
    return;
  }
  const op: OpcionesSalidas = { fetchImpl: deps.fetchImpl, sleep: deps.sleep };

  try {
    const lectura = await pedirSupabase(urlFallidas(config), "GET", config, op);
    if (!lectura.ok) return supabaseFallido(logger, lectura);

    const destinatario = deps.emailDueno?.trim();
    for (const cruda of Array.isArray(lectura.datos) ? lectura.datos : []) {
      const fila = filaFallidaSchema.safeParse(cruda);
      if (!fila.success) continue;
      const { id } = fila.data;
      // El motivo es la columna `error` de la salida; sin ella, «sin detalle», igual que `cuerpoIntentoFallido`.
      const correo = armarAvisoImportacionS1(fila.data.error ?? "");

      if (!destinatario) {
        logger.log(
          JSON.stringify({
            evento: "aviso_importacion_s1_sin_destinatario",
            salida: id,
            asunto: correo.asunto,
            texto: correo.texto,
          }),
        );
        continue;
      }

      const clave = claveAvisoImportacionS1(id);
      const yaAvisada = await pedirSupabase(urlAvisoExistente(config, clave), "GET", config, op);
      if (!yaAvisada.ok) {
        supabaseFallido(logger, yaAvisada);
        continue;
      }
      if (Array.isArray(yaAvisada.datos) && yaAvisada.datos.length > 0) {
        // El aviso ya salió y no llega otro: el cierre del correo promete que el motivo queda en los logs, así que
        // esta es la línea que lo cumple. Se repite en cada pasada mientras la salida siga `fallida`.
        logger.log(
          JSON.stringify({
            evento: "aviso_importacion_s1_ya_avisado",
            salida: id,
            motivo: fila.data.error?.trim() || avisoImportacionS1.sinMotivo,
          }),
        );
        continue;
      }

      await encolar({ clave, tipo: TIPO_AVISO_IMPORTACION_S1, destinatario, correo }, deps, logger);
    }
  } catch {
    logger.error(JSON.stringify({ evento: EVENTO_IMPORTACION_FALLIDO, motivo: "inesperado" }));
  }
}

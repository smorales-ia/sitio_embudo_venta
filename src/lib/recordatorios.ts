/**
 * Recordatorios de la cita para n8n (Spec RF-26, RF-27, RF-29 y RN-06 a RN-08).
 * La app decide qué recordatorio toca y lo arma; n8n solo pregunta, envía y confirma.
 * Los recordatorios son mensajes de servicio: no miran el consentimiento de marketing (RN-08).
 */
import { z } from "zod";
import { recordatorio1h, recordatorio24h } from "@/content/recordatorios";
import { verificarFirma, type RespuestaRuta } from "@/lib/firma";
import {
  buscarContactos,
  leerContactoPorEmail,
  upsertContact,
  type PropiedadesContacto,
  type UpsertOptions,
} from "@/lib/hubspot";
import { emailSchema } from "@/lib/lead";

export const RUTA_PENDIENTES = "/api/recordatorios/pendientes";
export const RUTA_ENVIADO = "/api/recordatorios/enviado";

export const TIPOS_RECORDATORIO = ["24h", "1h"] as const;
export type TipoRecordatorio = (typeof TIPOS_RECORDATORIO)[number];

const ZONA_CHILE = "America/Santiago";
const MINUTO = 60_000;
const HORA = 60 * MINUTO;

/** Marca de HubSpot de cada tipo de recordatorio. */
const MARCA: Record<TipoRecordatorio, string> = {
  "24h": "iapro_recordatorio_24h",
  "1h": "iapro_recordatorio_1h",
};

/** Propiedades que se piden a HubSpot para decidir y armar los recordatorios. */
export const PROPIEDADES_CITA = [
  "email",
  "firstname",
  "iapro_cita_estado",
  "iapro_cita_inicio",
  "iapro_cita_reservada",
  "iapro_cita_enlace",
  "iapro_cita_reprogramar",
  "iapro_recordatorio_24h",
  "iapro_recordatorio_1h",
];

/** Milisegundos de una fecha de HubSpot (ISO 8601 o milisegundos en texto); NaN si no sirve. */
function aMs(valor: string | null | undefined): number {
  if (!valor) return Number.NaN;
  return /^\d+$/.test(valor) ? Number(valor) : Date.parse(valor);
}

/**
 * Qué recordatorio toca a cada contacto en `ahora` (función pura):
 * - 24 h (RN-06): desde 24 h antes del inicio (incluido) hasta 3 h antes (excluido), si la
 *   reserva se hizo 26 h o más antes del inicio y no tiene `iapro_recordatorio_24h`.
 * - 1 h (RN-07): dentro de los 60 minutos previos al inicio, sin `iapro_recordatorio_1h`;
 *   pasado el inicio ya no toca.
 * En ambos casos la cita debe estar `agendada`.
 */
export function calcularPendientes<T extends PropiedadesContacto>(
  contactos: T[],
  ahora: Date,
): Array<{ contacto: T; tipo: TipoRecordatorio }> {
  const resultado: Array<{ contacto: T; tipo: TipoRecordatorio }> = [];
  const ahoraMs = ahora.getTime();

  for (const contacto of contactos) {
    if (contacto.iapro_cita_estado !== "agendada") continue;
    const inicio = aMs(contacto.iapro_cita_inicio);
    if (Number.isNaN(inicio)) continue;
    const falta = inicio - ahoraMs;
    if (falta <= 0) continue;

    if (falta <= HORA) {
      if (!contacto.iapro_recordatorio_1h) resultado.push({ contacto, tipo: "1h" });
      continue;
    }

    const reservada = aMs(contacto.iapro_cita_reservada);
    const reservoConTiempo = !Number.isNaN(reservada) && inicio - reservada >= 26 * HORA;
    if (falta <= 24 * HORA && falta > 3 * HORA && reservoConTiempo && !contacto.iapro_recordatorio_24h) {
      resultado.push({ contacto, tipo: "24h" });
    }
  }

  return resultado;
}

/** Partes de una fecha en hora de Chile. */
function partesChile(fecha: Date) {
  const partes = new Intl.DateTimeFormat("es-CL", {
    timeZone: ZONA_CHILE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(fecha);
  const valor = (tipo: Intl.DateTimeFormatPartTypes) => partes.find((p) => p.type === tipo)?.value ?? "00";
  return {
    anio: valor("year"),
    mes: valor("month"),
    dia: valor("day"),
    hora: valor("hour"),
    minuto: valor("minute"),
    segundo: valor("second"),
  };
}

/** ISO 8601 en hora de Chile con su desfase, p. ej. `2026-12-02T09:00:00-03:00`. */
export function isoChile(fecha: Date): string {
  const p = partesChile(fecha);
  const comoUtc = Date.UTC(+p.anio, +p.mes - 1, +p.dia, +p.hora, +p.minuto, +p.segundo);
  const desfaseMin = Math.round((comoUtc - Math.floor(fecha.getTime() / 1000) * 1000) / MINUTO);
  const signo = desfaseMin < 0 ? "-" : "+";
  const abs = Math.abs(desfaseMin);
  const hh = String(Math.floor(abs / 60)).padStart(2, "0");
  const mm = String(abs % 60).padStart(2, "0");
  return `${p.anio}-${p.mes}-${p.dia}T${p.hora}:${p.minuto}:${p.segundo}${signo}${hh}:${mm}`;
}

/** Día de la cita en hora de Chile, p. ej. «miércoles 2 de diciembre». */
function diaChile(fecha: Date): string {
  return new Intl.DateTimeFormat("es-CL", {
    timeZone: ZONA_CHILE,
    weekday: "long",
    day: "numeric",
    month: "long",
  })
    .format(fecha)
    .replace(",", "");
}

export interface Recordatorio {
  email: string;
  nombre: string;
  tipo: TipoRecordatorio;
  inicio: string;
  enlace: string;
  reprogramar: string;
  asunto: string;
  cuerpo: string;
}

/** Arma el recordatorio con la plantilla de su tipo (Spec §2.4.1). */
export function armarRecordatorio(contacto: PropiedadesContacto, tipo: TipoRecordatorio): Recordatorio {
  const inicio = new Date(aMs(contacto.iapro_cita_inicio));
  const p = partesChile(inicio);
  const datos = {
    nombre: contacto.firstname?.trim() ?? "",
    dia: diaChile(inicio),
    hora: `${p.hora}:${p.minuto}`,
    enlace: contacto.iapro_cita_enlace ?? "",
    reprogramar: contacto.iapro_cita_reprogramar ?? "",
  };
  const correo = tipo === "24h" ? recordatorio24h(datos) : recordatorio1h(datos);
  return {
    email: contacto.email ?? "",
    nombre: datos.nombre,
    tipo,
    inicio: isoChile(inicio),
    enlace: datos.enlace,
    reprogramar: datos.reprogramar,
    asunto: correo.asunto,
    cuerpo: correo.cuerpo,
  };
}

export interface RutaRecordatoriosDeps extends Omit<UpsertOptions, "token"> {
  /** Encabezado `X-Iapro-Firma`. */
  firma: string | null | undefined;
  /** Secreto compartido con n8n (la variable la lee el Route Handler). */
  secreto: string | undefined;
  /** `HUBSPOT_TOKEN`. */
  token: string | undefined;
  ahora?: Date;
  logger?: Pick<Console, "log" | "error">;
}

const fallo = (status: number): RespuestaRuta => ({ status, body: { ok: false } });

type Logger = Pick<Console, "log" | "error">;

/** Revisa configuración y firma. Devuelve la respuesta de error o null si se puede seguir. */
function revisarEntrada(
  ruta: string,
  cuerpo: string,
  deps: RutaRecordatoriosDeps,
  logger: Logger,
  ahora: Date,
): RespuestaRuta | null {
  if (!deps.secreto) {
    logger.error(JSON.stringify({ evento: "recordatorios_sin_config", ruta }));
    return fallo(503);
  }
  if (!verificarFirma({ cuerpo, firma: deps.firma, secreto: deps.secreto, ahora })) return fallo(401);
  return null;
}

/** Registra que HubSpot no respondió, sin datos personales, y responde 502 para que n8n reintente. */
function hubspotNoDisponible(
  ruta: string,
  logger: Logger,
  detalle: { motivo?: string; status?: number; intentos?: number },
): RespuestaRuta {
  logger.error(JSON.stringify({ evento: "recordatorios_hubspot_fallido", ruta, ...detalle }));
  return fallo(502);
}

const opcionesHubSpot = (deps: RutaRecordatoriosDeps, token: string): UpsertOptions => ({
  token,
  fetchImpl: deps.fetchImpl,
  sleep: deps.sleep,
  maxRetries: deps.maxRetries,
  baseDelayMs: deps.baseDelayMs,
});

/** GET /api/recordatorios/pendientes: los recordatorios que tocan ahora, ya armados. */
export async function manejarPendientes(deps: RutaRecordatoriosDeps): Promise<RespuestaRuta> {
  const logger = deps.logger ?? console;
  const ahora = deps.ahora ?? new Date();

  const error = revisarEntrada(RUTA_PENDIENTES, "", deps, logger, ahora);
  if (error) return error;

  if (!deps.token) return hubspotNoDisponible(RUTA_PENDIENTES, logger, { motivo: "Falta HUBSPOT_TOKEN" });

  const desde = ahora.getTime();
  const busqueda = await buscarContactos(
    {
      filtros: [
        { propertyName: "iapro_cita_estado", operator: "EQ", value: "agendada" },
        {
          propertyName: "iapro_cita_inicio",
          operator: "BETWEEN",
          value: String(desde),
          highValue: String(desde + 24 * HORA),
        },
      ],
      propiedades: PROPIEDADES_CITA,
    },
    opcionesHubSpot(deps, deps.token),
  );
  if (!busqueda.ok) {
    return hubspotNoDisponible(RUTA_PENDIENTES, logger, {
      status: busqueda.status,
      intentos: busqueda.attempts,
    });
  }

  const recordatorios = calcularPendientes(
    busqueda.contactos.filter((c) => c.email),
    ahora,
  ).map(({ contacto, tipo }) => armarRecordatorio(contacto, tipo));

  return { status: 200, body: { recordatorios } };
}

const enviadoSchema = z.object({
  email: emailSchema,
  tipo: z.enum(TIPOS_RECORDATORIO),
});

/** POST /api/recordatorios/enviado: marca el envío con la hora de recepción, solo si la marca estaba vacía. */
export async function manejarEnviado(
  deps: RutaRecordatoriosDeps & { cuerpo: string },
): Promise<RespuestaRuta> {
  const logger = deps.logger ?? console;
  const ahora = deps.ahora ?? new Date();

  const error = revisarEntrada(RUTA_ENVIADO, deps.cuerpo, deps, logger, ahora);
  if (error) return error;

  let datos: unknown;
  try {
    datos = JSON.parse(deps.cuerpo);
  } catch {
    return fallo(400);
  }
  const parsed = enviadoSchema.safeParse(datos);
  if (!parsed.success) return fallo(400);
  const { email, tipo } = parsed.data;
  const marca = MARCA[tipo];

  if (!deps.token) return hubspotNoDisponible(RUTA_ENVIADO, logger, { motivo: "Falta HUBSPOT_TOKEN" });
  const opciones = opcionesHubSpot(deps, deps.token);

  const lectura = await leerContactoPorEmail(email, [marca], opciones);
  if (!lectura.ok) {
    return hubspotNoDisponible(RUTA_ENVIADO, logger, { status: lectura.status, intentos: lectura.attempts });
  }
  if (!lectura.encontrado) return fallo(404);

  // Idempotente: si ya estaba marcado, no se pisa la hora del primer envío.
  if (lectura.contacto[marca]) return { status: 200, body: { ok: true } };

  const upsert = await upsertContact({ email, [marca]: ahora.toISOString() }, opciones);
  if (!upsert.ok) {
    return hubspotNoDisponible(RUTA_ENVIADO, logger, { status: upsert.status, intentos: upsert.attempts });
  }
  return { status: 200, body: { ok: true } };
}

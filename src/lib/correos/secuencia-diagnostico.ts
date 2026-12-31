/**
 * Secuencia S1 del Diagnóstico sobre Supabase (Spec RF-61 · §2.7): el mismo motor que SE (RF-53). La app decide
 * leyendo `leads` con sus `citas`, arma el correo con sus textos literales (`src/content/email-s1.ts`, sin cambios) y
 * lo deja en la cola de salida como `correo` de tipo `secuencia` con etiqueta `s1-e<n>`; n8n solo lo transporta con
 * Brevo (RN-15). Conserva las reglas de §2.6: quién entra (RN-09), los mínimos entre correos (RN-10), el horario hábil
 * (RN-11), el interés (RN-12), los tokens con el uuid del lead (RN-13) y la salida al agendar o retirar el
 * consentimiento (RN-14). Y la de §2.7: un correo de marketing cada 2 días por persona (RN-25, `frecuencia.ts`).
 *
 * Antes de que el estado de S1 se copie desde el CRM (salida `importar_estado_s1`, Respuesta RF-61 · P1) no decide
 * nada: quien iba a mitad de S1 en HubSpot recibiría otra vez el correo 1. Quien la llama (`manejarPendientesSalidas`)
 * le dice si esa copia ya está hecha, para que esta pasada no lea la cola (S4).
 *
 * Nadie se queda sin avanzar (RN-16): si Supabase o la red fallan, el lead no avanza de paso y la pasada siguiente
 * reintenta con la misma clave (`secuencia:<lead>:s1-e<n>`), que hace la salida idempotente (RF-44, RO-06).
 *
 * En la misma pasada corre S2 (Spec RN-26 y RF-64 · §2.7), para quien agendó: calla entre la reserva y el fin de la
 * cita más 2 horas (esa ventana es de los recordatorios de §2.4), y después decide por la marca de asistencia: `s2-e1`
 * si asistió; `s2-e2` y, a los 3 días del fin, `s2-e3` si no llegó; nada sin marca, y a los 15 días del fin S2 termina
 * igual. Al terminar queda `correo_estado = terminado` y `segmentos.ts` lleva el lead a `s3`. Lo enviado se lee de
 * `correo_eventos` y la clave lleva la cita (`secuencia:<lead>:s2-e<n>:<cita>`): reagendar empieza S2 desde cero.
 *
 * Después corre S3 (Spec RF-65 · §2.7), para quien está en el segmento `s3`: un correo cada 15 días que rota los casos
 * e ideas de su proceso (o la rotación general sin proceso), la invitación al diagnóstico en el turno 5, 9, 13… y la
 * pausa a los 90 días sin clic válido, de la que se vuelve con un clic o dejando otra vez la casilla de marketing.
 * Lo enviado se lee de `correo_eventos` (`s3-e<n>`, correlativo) y la clave es `secuencia:<lead>:s3-e<n>`.
 *
 * Al final corre S4 (Spec RF-66 · §2.7), para quien está en `s4` («no es para ti» o suscrito desde el pie del sitio):
 * un boletín por mes calendario de Chile, sin botón de agenda, con clave `secuencia:<lead>:boletin-<aaaa-mm>`.
 * Sin dependencias de Next.js: fetch, reloj y logger se inyectan para probarla sin red.
 */
import { z } from "zod";
import {
  armarCorreoBoletin,
  armarCorreoS2,
  armarInvitacionS3,
  armarQuincenalS3,
  codigoBoletin,
  codigoCorreoS2,
  contenidoS3,
} from "@/content/email-campana";
import { armarCorreoS1, primerNombre, TOTAL_CORREOS_S1, type CorreoArmado, type DatosCorreo } from "@/content/email-s1";
import { puedeRecibirMarketing } from "@/lib/correos/frecuencia";
import {
  aMs,
  CALIENTE_DURA_MS,
  CITA_OCUPA,
  codigoCorreoS1,
  enHorarioHabil,
  interesDecaido,
  paso,
  TIBIO_DURA_MS,
  yaAgendo,
} from "@/lib/correos/motor";
import {
  COLUMNA_QUE_NO_EXISTE,
  RUTA_BAJA_API,
  type CorreoSecuencia,
  type PasadaSecuenciaDeps,
} from "@/lib/correos/secuencia-escritura";
import { firmarToken } from "@/lib/email/token";
import { PROCESOS, TAMANOS, type Proceso, type Tamano } from "@/lib/lead";
import { encolarSalida, pedirSupabase, type OpcionesSalidas } from "@/lib/salidas";
import type { SupabaseConfig } from "@/lib/supabase";

type Logger = Pick<Console, "log" | "error">;

const HORA = 3_600_000;
const DIA = 24 * HORA;

/** RN-09: entra quien calificó entre 7 días y 2 horas antes de ahora. */
export const ENTRADA_DESDE_MS = 7 * DIA;
export const ENTRADA_HASTA_MS = 2 * HORA;

/** RN-10: espera mínima, en días corridos, desde el correo anterior enviado. */
export const ESPERA_DIAS_S1: Readonly<Record<number, number>> = { 2: 2, 3: 2, 4: 3, 5: 3, 6: 4, 7: 7 };

/** Correos encolados por pasada (Spec RF-44: el mismo tope de la cola). Las transiciones no se topan. */
export const MAX_LEADS_POR_PASADA = 50;

/**
 * Filas leídas por pasada. El motor de HubSpot leía hasta 50 páginas de 100 contactos y solo topaba los correos: aquí
 * la página es más grande que el tope de correos para que quien va a mitad de S1 no quede fuera (RF-61).
 */
export const MAX_LEADS_LEIDOS = 1000;

// ---------------------------------------------------------------------------------------------
// Lectura de `leads` con sus `citas` (PostgREST, una sola petición)
// ---------------------------------------------------------------------------------------------

const COLUMNAS_LEAD = [
  "id",
  "email",
  "nombre",
  "empresa",
  "oferta",
  "calificacion",
  "consentimiento_marketing",
  "proceso_principal",
  "tamano_empresa",
  "correo_secuencia",
  "correo_paso",
  "correo_estado",
  "correo_ultimo_envio",
  "correo_ultimo_clic",
  "interes",
  "creado_en",
].join(",");

const filaLeadSchema = z.object({
  id: z.string().min(1),
  email: z.string().min(1),
  nombre: z.string().nullable().optional(),
  empresa: z.string().nullable().optional(),
  oferta: z.string().nullable().optional(),
  calificacion: z.string().nullable().optional(),
  consentimiento_marketing: z.boolean().nullable().optional(),
  proceso_principal: z.string().nullable().optional(),
  tamano_empresa: z.string().nullable().optional(),
  correo_secuencia: z.string().nullable().optional(),
  correo_paso: z.number().int().nullable().optional(),
  correo_estado: z.string().nullable().optional(),
  correo_ultimo_envio: z.string().nullable().optional(),
  correo_ultimo_clic: z.string().nullable().optional(),
  interes: z.string().nullable().optional(),
  creado_en: z.string().nullable().optional(),
  citas: z.array(z.object({ estado: z.string().nullable().optional() })).nullable().optional(),
});

/** Una fila de `leads` con lo que la S1 necesita, como la devuelve PostgREST. */
export type FilaLeadS1 = z.infer<typeof filaLeadSchema>;

/**
 * Los leads que podrían recibir un correo, cambiar de estado o enfriarse hoy. Los filtros del servidor solo acotan la
 * página: lo demás se decide en la app (RN-15). La URL no filtra el consentimiento fuera de la rama de entrada, porque
 * a quien está `activo` y lo retiró hay que sacarlo de la secuencia (RN-14). Cada rama del `or=` lleva su tope para
 * que ninguna fila que ya no cambia ocupe un cupo de la página, y el orden por `creado_en.desc` deja entrar siempre a
 * un lead nuevo (`s1-e1`).
 */
function urlLeads(config: SupabaseConfig, ahora: Date): string {
  const ms = ahora.getTime();
  const desde = new Date(ms - ENTRADA_DESDE_MS).toISOString();
  const caliente = new Date(ms - CALIENTE_DURA_MS).toISOString();
  const tibio = new Date(ms - TIBIO_DURA_MS).toISOString();
  const ramas = [
    // Entrada (RN-09): sin estado de correo, sin secuencia o ya en el segmento `s1` (RF-62), dentro de los 7 días.
    `and(correo_estado.is.null,or(correo_secuencia.is.null,correo_secuencia.eq.s1),oferta.eq.diagnostico,calificacion.eq.califica,consentimiento_marketing.is.true,creado_en.gte.${desde})`,
    // En curso: los pasos siguientes y la salida al agendar o retirar el consentimiento (RN-10, RN-14).
    "and(correo_secuencia.eq.s1,correo_estado.eq.activo)",
    // El interés que el tiempo baja aunque la secuencia ya terminó (RN-12).
    `and(correo_secuencia.eq.s1,interes.eq.caliente,or(correo_ultimo_clic.is.null,correo_ultimo_clic.lt.${caliente}))`,
    `and(correo_secuencia.eq.s1,interes.eq.tibio,or(correo_ultimo_clic.is.null,correo_ultimo_clic.lt.${tibio}))`,
  ];
  const filtros = [
    `select=${COLUMNAS_LEAD},citas(estado)`,
    `or=(${ramas.join(",")})`,
    "order=creado_en.desc",
    `limit=${MAX_LEADS_LEIDOS}`,
  ].join("&");
  return `${config.url}/rest/v1/leads?${filtros}`;
}

// ---------------------------------------------------------------------------------------------
// La decisión (pura): qué correo le toca a un lead y qué cambia en su estado
// ---------------------------------------------------------------------------------------------

/**
 * El número del correo de S1 que le toca al lead ahora, o null (RN-09 y RN-10). No mira el horario hábil: eso lo
 * aplica la pasada. Quien ya está `activo` termina sus correos aunque después pida la oferta `escritura` (RN-19 · P1
 * de RF-53); a S1 solo entra un lead de la oferta `diagnostico`.
 */
export function siguienteCorreoS1(lead: FilaLeadS1, ahora: Date): number | null {
  if (!lead.email || lead.calificacion !== "califica" || lead.consentimiento_marketing !== true) return null;
  if (yaAgendo(lead.citas)) return null;
  // RN-25: nunca dos correos de marketing con menos de 2 días, en ninguna rama (también la entrada `s1-e1`). La fecha
  // es de la persona, no de la secuencia: suma lo que recibió de SE. Los mínimos de RN-10 siguen abajo.
  if (!puedeRecibirMarketing([lead.correo_ultimo_envio], ahora)) return null;
  const ahoraMs = ahora.getTime();
  const estado = lead.correo_estado ?? "";

  if (!estado) {
    // RN-19 · RN-24: sin secuencia todavía, o ya en el segmento `s1`; quien anda en otra no entra.
    if (lead.correo_secuencia && lead.correo_secuencia !== "s1") return null;
    if (lead.oferta !== "diagnostico") return null;
    // RN-27: quien sale de la baja con correos ya recibidos retoma donde iba, con la espera de RN-10 (la misma regla
    // de `activo`). Repetir `s1-e1` no mandaría nada: su clave ya existe en la cola (RF-44).
    const recibidos = paso(lead.correo_paso);
    if (recibidos >= 1) {
      if (recibidos >= TOTAL_CORREOS_S1) return null;
      const ultimoEnvio = aMs(lead.correo_ultimo_envio);
      if (Number.isNaN(ultimoEnvio)) return null;
      const retoma = recibidos + 1;
      return ahoraMs - ultimoEnvio >= ESPERA_DIAS_S1[retoma] * DIA ? retoma : null;
    }
    const creado = aMs(lead.creado_en);
    if (Number.isNaN(creado)) return null;
    const edad = ahoraMs - creado;
    return edad >= ENTRADA_HASTA_MS && edad <= ENTRADA_DESDE_MS ? 1 : null;
  }

  if (estado !== "activo" || lead.correo_secuencia !== "s1") return null;
  const enCurso = paso(lead.correo_paso);
  if (enCurso < 1 || enCurso >= TOTAL_CORREOS_S1) return null;
  const ultimo = aMs(lead.correo_ultimo_envio);
  if (Number.isNaN(ultimo)) return null;
  const siguiente = enCurso + 1;
  return ahoraMs - ultimo >= ESPERA_DIAS_S1[siguiente] * DIA ? siguiente : null;
}

/** Lo que queda en `leads` al encolar el correo `numero`: el correo 1 estrena 0 clics e interés `frio` (RF-35). */
export function marcaDelEnvioS1(numero: number, ahora: Date): Record<string, unknown> {
  const cuerpo: Record<string, unknown> = {
    correo_secuencia: "s1",
    correo_paso: numero,
    correo_estado: numero >= TOTAL_CORREOS_S1 ? "terminado" : "activo",
    correo_ultimo_envio: ahora.toISOString(),
  };
  if (numero === 1) {
    cuerpo.correo_clics = 0;
    cuerpo.interes = "frio";
  }
  return cuerpo;
}

/**
 * La salida de S1 de quien está `activo` (RN-14), o null: agendar deja `agendo` con el último correo recibido en
 * `correo_agendo_desde`; retirar el consentimiento deja `baja`.
 */
export function transicionS1(lead: FilaLeadS1): Record<string, unknown> | null {
  if (lead.correo_secuencia !== "s1" || lead.correo_estado !== "activo") return null;
  if (yaAgendo(lead.citas)) {
    const enCurso = paso(lead.correo_paso);
    return { correo_estado: "agendo", ...(enCurso >= 1 ? { correo_agendo_desde: codigoCorreoS1(enCurso) } : {}) };
  }
  if (lead.consentimiento_marketing !== true) return { correo_estado: "baja" };
  return null;
}

// ---------------------------------------------------------------------------------------------
// S2 (Spec RN-26 y RF-64): lectura de `leads` con sus `citas`, la asistencia y lo ya enviado
// ---------------------------------------------------------------------------------------------

/** Diseño §5: la cita dura 30 minutos; termina en su inicio más eso. */
export const DURACION_CITA_MS = 30 * 60_000;
/** RN-26 · RF-64: S2 calla hasta 2 horas después del fin de la cita; ahí sale `s2-e1` o `s2-e2`. */
export const S2_SILENCIO_MS = 2 * HORA;
/** RF-64: `s2-e3` sale desde los 3 días del fin, si `s2-e2` ya salió para esa cita. */
export const S2_TERCERO_MS = 3 * DIA;
/** RF-64: una marca de asistencia que llega después de las 72 horas del fin cuenta como «sin respuesta». */
export const S2_MARCA_HASTA_MS = 72 * HORA;
/** Diseño §3: sin marca, a los 15 días del fin S2 termina igual y el lead pasa a `s3`. */
export const S2_CIERRE_MS = 15 * DIA;

/** Los correos de S2 que cuentan como «ya enviados» (filas `enviado` de `correo_eventos`). */
const CODIGOS_S2 = [1, 2, 3].map(codigoCorreoS2);

/** «S2 en curso»: el estado que deja la entrada a `s2` (#151); con cualquier otro, S2 no hace nada. */
const ESTADOS_S2_EN_CURSO: ReadonlySet<string> = new Set(["", "agendo"]);

const COLUMNAS_LEAD_S2 = [
  "id",
  "email",
  "nombre",
  "empresa",
  "consentimiento_marketing",
  "proceso_principal",
  "tamano_empresa",
  "correo_secuencia",
  "correo_estado",
  "correo_ultimo_envio",
  "asistio",
  "asistio_en",
].join(",");

const filaLeadS2Schema = z.object({
  id: z.string().min(1),
  email: z.string().min(1),
  nombre: z.string().nullable().optional(),
  empresa: z.string().nullable().optional(),
  consentimiento_marketing: z.boolean().nullable().optional(),
  proceso_principal: z.string().nullable().optional(),
  tamano_empresa: z.string().nullable().optional(),
  correo_secuencia: z.string().nullable().optional(),
  correo_estado: z.string().nullable().optional(),
  correo_ultimo_envio: z.string().nullable().optional(),
  asistio: z.boolean().nullable().optional(),
  asistio_en: z.string().nullable().optional(),
  citas: z
    .array(
      z.object({
        id: z.string().nullable().optional(),
        estado: z.string().nullable().optional(),
        inicio: z.string().nullable().optional(),
      }),
    )
    .nullable()
    .optional(),
  correo_eventos: z
    .array(
      z.object({
        codigo: z.string().nullable().optional(),
        tipo: z.string().nullable().optional(),
        en: z.string().nullable().optional(),
      }),
    )
    .nullable()
    .optional(),
});

/** Una fila de `leads` con lo que S2 necesita, como la devuelve PostgREST. */
export type FilaLeadS2 = z.infer<typeof filaLeadS2Schema>;

/**
 * Los leads en S2 con consentimiento y sin estado de salida. Los embebidos traen solo las citas que ocupan y los
 * envíos de S2; la app vuelve a decidir todo igual (RN-15). Es otra petición a `leads`, aparte de la de S1, para no
 * mezclar las ramas del `or=` de S1.
 */
function urlLeadsS2(config: SupabaseConfig): string {
  const filtros = [
    `select=${COLUMNAS_LEAD_S2},citas(id,estado,inicio),correo_eventos(codigo,tipo,en)`,
    "correo_secuencia=eq.s2",
    "consentimiento_marketing=is.true",
    "or=(correo_estado.is.null,correo_estado.eq.agendo)",
    `citas.estado=in.(${[...CITA_OCUPA].join(",")})`,
    "correo_eventos.tipo=eq.enviado",
    `correo_eventos.codigo=in.(${CODIGOS_S2.join(",")})`,
    "order=creado_en.desc",
    `limit=${MAX_LEADS_LEIDOS}`,
  ].join("&");
  return `${config.url}/rest/v1/leads?${filtros}`;
}

/** Lo que S2 hace con un lead en esta pasada: encolar un correo de la cita actual, terminar sin correo o nada. */
export type DecisionS2 =
  | { tipo: "correo"; numero: number; citaId: string; termina: boolean }
  | { tipo: "terminar" }
  | null;

/**
 * La cita actual del lead: entre las `agendada` o `hecha`, la de inicio más tardío. Si alguna de ellas no trae su id o
 * un inicio que se pueda leer, no hay cita actual y S2 calla: no se sabe cuál es la última.
 */
function citaActual(citas: FilaLeadS2["citas"]): { id: string; inicio: number } | null {
  let actual: { id: string; inicio: number } | null = null;
  for (const c of citas ?? []) {
    if (!CITA_OCUPA.has(c.estado ?? "")) continue;
    const inicio = aMs(c.inicio);
    if (!c.id || Number.isNaN(inicio)) return null;
    if (!actual || inicio > actual.inicio) actual = { id: c.id, inicio };
  }
  return actual;
}

/**
 * Qué le toca al lead en S2 ahora (Spec RN-26 y RF-64), o null. Función pura: no mira el horario hábil, que aplica
 * la pasada. Antes del fin de la cita más 2 horas no hace nada, tenga la marca que tenga. Una marca cuenta si es de
 * esta cita (desde su inicio) y llegó dentro de las 72 horas del fin; lo enviado cuenta si salió desde el fin.
 */
export function decisionS2(lead: FilaLeadS2, ahora: Date): DecisionS2 {
  if (!lead.email || lead.correo_secuencia !== "s2" || lead.consentimiento_marketing !== true) return null;
  if (!ESTADOS_S2_EN_CURSO.has(lead.correo_estado ?? "")) return null;
  const cita = citaActual(lead.citas);
  if (!cita) return null;
  const fin = cita.inicio + DURACION_CITA_MS;
  const ahoraMs = ahora.getTime();
  // RN-26: entre la reserva y el fin de la cita (más 2 horas) solo hablan los recordatorios.
  if (ahoraMs < fin + S2_SILENCIO_MS) return null;

  const marcaEn = aMs(lead.asistio_en);
  const marcaValida =
    typeof lead.asistio === "boolean" && !Number.isNaN(marcaEn) && marcaEn >= cita.inicio && marcaEn <= fin + S2_MARCA_HASTA_MS;
  if (!marcaValida) return ahoraMs >= fin + S2_CIERRE_MS ? { tipo: "terminar" } : null;

  const enviados = new Set(
    (lead.correo_eventos ?? [])
      .filter((e) => e.tipo === "enviado" && aMs(e.en) >= fin)
      .map((e) => e.codigo ?? ""),
  );
  let numero: number | null = null;
  if (lead.asistio) {
    if (!enviados.has(codigoCorreoS2(1))) numero = 1;
  } else if (!enviados.has(codigoCorreoS2(2))) {
    numero = 2;
  } else if (!enviados.has(codigoCorreoS2(3)) && ahoraMs >= fin + S2_TERCERO_MS) {
    numero = 3;
  }
  if (numero === null) return null;
  // RN-25: un correo de marketing cada 2 días por persona, también en S2.
  if (!puedeRecibirMarketing([lead.correo_ultimo_envio], ahora)) return null;
  return { tipo: "correo", numero, citaId: cita.id, termina: numero !== 2 };
}

/** Lo que queda en `leads` al encolar un correo de S2: solo el envío y, con el último de la rama, el fin de S2. */
export function marcaDelEnvioS2(termina: boolean, ahora: Date): Record<string, unknown> {
  return { correo_ultimo_envio: ahora.toISOString(), ...(termina ? { correo_estado: "terminado" } : {}) };
}

// ---------------------------------------------------------------------------------------------
// S3 (Spec RF-65): lectura de `leads` con sus `citas` y sus envíos de S3, la cadencia, la invitación y la pausa
// ---------------------------------------------------------------------------------------------

/** RF-65: un correo de S3 cada 15 días corridos o más desde el último de S3 enviado. */
export const S3_CADENCIA_MS = 15 * DIA;
/** RF-65: 90 días corridos sin clic válido (ni casilla dejada otra vez) desde el primer correo de S3 lo pausan. */
export const S3_PAUSA_MS = 90 * DIA;
/**
 * Un `pausado` se lee solo si su último clic o su casilla son de estos días: así los pausados, que se acumulan, no
 * ocupan la página de quien sigue en curso. La pasada corre cada 10 minutos, así que 30 días sobran para verlo.
 */
export const S3_REACTIVA_VENTANA_MS = 30 * DIA;

/** Código del correo `n` de S3: su etiqueta, su `utm_content` y su fila en `correo_eventos` (Spec RF-97). */
export const codigoCorreoS3 = (numero: number) => `s3-e${numero}`;
const CODIGO_S3 = /^s3-e(\d+)$/;

/** RF-65 · S2 de la spec: la invitación ocupa el turno 5, 9, 13… (cada 2 meses con un correo cada 15 días). */
export const esInvitacionS3 = (numero: number) => numero >= 5 && (numero - 1) % 4 === 0;

/** El número del quincenal (desde 1) que es el correo `n`, saltando las invitaciones: q = n − ⌊(n − 1) / 4⌋. */
export const quincenalDeS3 = (numero: number) => numero - Math.floor((numero - 1) / 4);

/** «S3 en curso» (S6 de la spec): los estados con que se llega a `s3`, más `activo` (reactivado). */
const ESTADOS_S3_EN_CURSO: ReadonlySet<string> = new Set(["", "terminado", "agendo", "activo"]);

const COLUMNAS_LEAD_S3 = [
  "id",
  "email",
  "nombre",
  "empresa",
  "consentimiento_marketing",
  "fecha_consentimiento",
  "proceso_principal",
  "tamano_empresa",
  "correo_secuencia",
  "correo_estado",
  "correo_ultimo_envio",
  "correo_ultimo_clic",
  "correo_pausado_en",
].join(",");

const filaLeadS3Schema = z.object({
  id: z.string().min(1),
  email: z.string().min(1),
  nombre: z.string().nullable().optional(),
  empresa: z.string().nullable().optional(),
  consentimiento_marketing: z.boolean().nullable().optional(),
  fecha_consentimiento: z.string().nullable().optional(),
  proceso_principal: z.string().nullable().optional(),
  tamano_empresa: z.string().nullable().optional(),
  correo_secuencia: z.string().nullable().optional(),
  correo_estado: z.string().nullable().optional(),
  correo_ultimo_envio: z.string().nullable().optional(),
  correo_ultimo_clic: z.string().nullable().optional(),
  correo_pausado_en: z.string().nullable().optional(),
  citas: z
    .array(z.object({ estado: z.string().nullable().optional(), inicio: z.string().nullable().optional() }))
    .nullable()
    .optional(),
  correo_eventos: z
    .array(
      z.object({
        codigo: z.string().nullable().optional(),
        tipo: z.string().nullable().optional(),
        en: z.string().nullable().optional(),
      }),
    )
    .nullable()
    .optional(),
});

/** Una fila de `leads` con lo que S3 necesita, como la devuelve PostgREST. */
export type FilaLeadS3 = z.infer<typeof filaLeadS3Schema>;

/**
 * Los leads en `s3` con consentimiento, en curso o pausados con un clic o una casilla recientes. Los embebidos traen
 * las citas agendadas y los envíos de S3; la app vuelve a decidir todo igual (RN-15). Primero quien lleva más tiempo
 * sin correo, para que el tope de la página nunca deje fuera a quien ya le toca.
 */
function urlLeadsS3(config: SupabaseConfig, ahora: Date): string {
  const reciente = new Date(ahora.getTime() - S3_REACTIVA_VENTANA_MS).toISOString();
  const enCurso = [...ESTADOS_S3_EN_CURSO].filter(Boolean).join(",");
  const filtros = [
    `select=${COLUMNAS_LEAD_S3},citas(estado,inicio),correo_eventos(codigo,tipo,en)`,
    "correo_secuencia=eq.s3",
    "consentimiento_marketing=is.true",
    `or=(correo_estado.is.null,correo_estado.in.(${enCurso}),and(correo_estado.eq.pausado,or(correo_ultimo_clic.gte.${reciente},fecha_consentimiento.gte.${reciente})))`,
    "citas.estado=eq.agendada",
    // Los envíos de S3 se separan en la app (`s3-e<n>` no tiene un largo fijo): aquí solo se acota a lo enviado.
    "correo_eventos.tipo=eq.enviado",
    "order=correo_ultimo_envio.asc.nullsfirst",
    `limit=${MAX_LEADS_LEIDOS}`,
  ].join("&");
  return `${config.url}/rest/v1/leads?${filtros}`;
}

/** Lo que S3 hace con un lead en esta pasada: encolar el correo `numero`, pausarlo, reactivarlo o nada. */
export type DecisionS3 = { tipo: "correo"; numero: number } | { tipo: "pausar" } | { tipo: "reactivar" } | null;

/**
 * True si tiene una cita `agendada` que todavía no termina, o sin inicio que se pueda leer: esa ventana es de los
 * recordatorios (RN-26) y S3 calla.
 */
function citaPorDelante(citas: FilaLeadS3["citas"], ahoraMs: number): boolean {
  return (citas ?? []).some((c) => {
    if (c.estado !== "agendada") return false;
    const inicio = aMs(c.inicio);
    return Number.isNaN(inicio) || inicio + DURACION_CITA_MS > ahoraMs;
  });
}

/** La fecha más reciente entre las que se pueden leer; NaN si ninguna. */
const masReciente = (...fechas: Array<string | null | undefined>): number => {
  const validas = fechas.map(aMs).filter((ms) => !Number.isNaN(ms));
  return validas.length ? Math.max(...validas) : Number.NaN;
};

/**
 * Qué le toca al lead en S3 ahora (Spec RF-65), o null. Función pura: no mira el horario hábil, que aplica la pasada.
 * - `pausado`: vuelve a `activo` si su último clic o su casilla son posteriores a la pausa; si no, nada.
 * - En curso: con algún correo de S3 enviado y 90 días o más desde lo más reciente entre el último clic, la casilla y
 *   el primer correo de S3, se pausa. Si no, el correo `n` (el mayor enviado + 1) a los 15 días del último de S3, con
 *   RN-25 para todos los correos de marketing de la persona. El primero sale apenas está en `s3`.
 */
export function decisionS3(lead: FilaLeadS3, ahora: Date): DecisionS3 {
  if (!lead.email || lead.correo_secuencia !== "s3" || lead.consentimiento_marketing !== true) return null;
  const ahoraMs = ahora.getTime();
  const estado = lead.correo_estado ?? "";

  if (estado === "pausado") {
    const pausadoEn = aMs(lead.correo_pausado_en);
    if (Number.isNaN(pausadoEn)) return null;
    return masReciente(lead.correo_ultimo_clic, lead.fecha_consentimiento) > pausadoEn ? { tipo: "reactivar" } : null;
  }
  if (!ESTADOS_S3_EN_CURSO.has(estado)) return null;
  if (citaPorDelante(lead.citas, ahoraMs)) return null;

  const enviados = (lead.correo_eventos ?? []).flatMap((e) => {
    const k = CODIGO_S3.exec(e.codigo ?? "");
    const en = aMs(e.en);
    return e.tipo === "enviado" && k && !Number.isNaN(en) ? [{ numero: Number(k[1]), en }] : [];
  });

  if (enviados.length > 0) {
    const primero = Math.min(...enviados.map((e) => e.en));
    const actividad = masReciente(lead.correo_ultimo_clic, lead.fecha_consentimiento);
    const desde = Number.isNaN(actividad) ? primero : Math.max(primero, actividad);
    if (ahoraMs - desde >= S3_PAUSA_MS) return { tipo: "pausar" };
    const ultimo = Math.max(...enviados.map((e) => e.en));
    if (ahoraMs - ultimo < S3_CADENCIA_MS) return null;
  }
  // RN-25: un correo de marketing cada 2 días por persona, también en S3.
  if (!puedeRecibirMarketing([lead.correo_ultimo_envio], ahora)) return null;
  const numero = enviados.length ? Math.max(...enviados.map((e) => e.numero)) + 1 : 1;
  return { tipo: "correo", numero };
}

// ---------------------------------------------------------------------------------------------
// S4: el boletín mensual (Spec RF-66 · §2.7), el mismo para «no es para ti» y para quien se suscribió en el pie
// ---------------------------------------------------------------------------------------------

/** «S4 sin estado de salida»: sin estado o con uno de los que no sacan a la persona del marketing. */
const ESTADOS_S4_EN_CURSO: ReadonlySet<string> = new Set(["", "activo", "terminado", "agendo"]);

const COLUMNAS_LEAD_S4 = [
  "id",
  "email",
  "nombre",
  "empresa",
  "consentimiento_marketing",
  "correo_secuencia",
  "correo_estado",
  "correo_ultimo_envio",
  "boletin_ultimo_envio",
].join(",");

const filaLeadS4Schema = z.object({
  id: z.string().min(1),
  email: z.string().min(1),
  nombre: z.string().nullable().optional(),
  empresa: z.string().nullable().optional(),
  consentimiento_marketing: z.boolean().nullable().optional(),
  correo_secuencia: z.string().nullable().optional(),
  correo_estado: z.string().nullable().optional(),
  correo_ultimo_envio: z.string().nullable().optional(),
  boletin_ultimo_envio: z.string().nullable().optional(),
});

/** Una fila de `leads` con lo que el boletín necesita, como la devuelve PostgREST. */
export type FilaLeadS4 = z.infer<typeof filaLeadS4Schema>;

/**
 * Los leads en `s4` con consentimiento y sin estado de salida. La app vuelve a decidir todo igual (RN-15). Primero
 * quien lleva más tiempo sin boletín, para que el tope de la página nunca deje fuera a quien ya le toca.
 */
function urlLeadsS4(config: SupabaseConfig): string {
  const enCurso = [...ESTADOS_S4_EN_CURSO].filter(Boolean).join(",");
  const filtros = [
    `select=${COLUMNAS_LEAD_S4}`,
    "correo_secuencia=eq.s4",
    "consentimiento_marketing=is.true",
    `or=(correo_estado.is.null,correo_estado.in.(${enCurso}))`,
    "order=boletin_ultimo_envio.asc.nullsfirst",
    `limit=${MAX_LEADS_LEIDOS}`,
  ].join("&");
  return `${config.url}/rest/v1/leads?${filtros}`;
}

/**
 * El código del boletín que le toca al lead ahora (`boletin-<aaaa-mm>`), o null (Spec RF-66). Función pura: no mira el
 * horario hábil, que aplica la pasada. Uno por mes calendario de Chile; el primero sale apenas está en `s4` (supuesto
 * S7), y con RN-25 para todos los correos de marketing de la persona, el boletín incluido.
 */
export function decisionS4(lead: FilaLeadS4, ahora: Date): string | null {
  if (!lead.email || lead.correo_secuencia !== "s4" || lead.consentimiento_marketing !== true) return null;
  if (!ESTADOS_S4_EN_CURSO.has(lead.correo_estado ?? "")) return null;
  const codigo = codigoBoletin(ahora);
  const anterior = aMs(lead.boletin_ultimo_envio);
  if (!Number.isNaN(anterior) && codigoBoletin(new Date(anterior)) === codigo) return null;
  if (!puedeRecibirMarketing([lead.correo_ultimo_envio, lead.boletin_ultimo_envio], ahora)) return null;
  return codigo;
}

// ---------------------------------------------------------------------------------------------
// El armado: el correo que n8n va a enviar, con sus enlaces firmados (RN-13) y sus UTM
// ---------------------------------------------------------------------------------------------

const procesoDe = (valor: string | null | undefined): Proceso | undefined =>
  (PROCESOS as readonly string[]).includes(valor ?? "") ? (valor as Proceso) : undefined;

const tamanoDe = (valor: string | null | undefined): Tamano | undefined =>
  (TAMANOS as readonly string[]).includes(valor ?? "") ? (valor as Tamano) : undefined;

/** Los UTM de cada correo de S1 (los mismos de §2.6): la métrica se separa por `utm_content`. */
const utmCorreoS1 = (numero: number) =>
  new URLSearchParams({
    utm_source: "email",
    utm_medium: "s1",
    utm_campaign: "secuencia-s1",
    utm_content: codigoCorreoS1(numero),
  }).toString();

/** Los UTM de cada correo de S2 y S3 (Spec §2.7.1): `utm_medium` es el segmento y `utm_content` el código del correo. */
const utmSegmento = (segmento: "s2" | "s3" | "s4", codigo: string) =>
  new URLSearchParams({ utm_source: "email", utm_medium: segmento, utm_content: codigo }).toString();

/** Lo que S1 y S2 necesitan del lead para armar un correo. */
type LeadCorreo = Pick<FilaLeadS1, "id" | "email" | "nombre" | "empresa" | "proceso_principal" | "tamano_empresa">;

/**
 * Arma un correo de la campaña del Diagnóstico para un lead, con su código como etiqueta. Los enlaces llevan token
 * `<id>.<firma>` con el uuid del lead (RN-13, Respuesta RF-61 · P3) y ninguna URL lleva el email ni el nombre.
 */
function armarSalidaCorreo(entrada: {
  lead: LeadCorreo;
  codigo: string;
  utm: string;
  sitio: string;
  secreto: string;
  armar: (datos: DatosCorreo) => CorreoArmado;
}): CorreoSecuencia & { nombre: string } {
  const { lead, codigo, utm, sitio, secreto, armar } = entrada;
  // La página `/email/baja` para la persona y la ruta de API para la baja en un clic del lector (RFC 8058).
  const tokenBaja = firmarToken(lead.id, "baja", secreto);
  const nombre = primerNombre(lead.nombre);
  const correo = armar({
    nombre,
    empresa: lead.empresa?.trim() ?? "",
    proceso: procesoDe(lead.proceso_principal),
    tamano: tamanoDe(lead.tamano_empresa),
    enlaceAgenda: `${sitio}/agendar?t=${firmarToken(lead.id, "agendar", secreto)}&${utm}`,
    enlaceBaja: `${sitio}/email/baja?t=${tokenBaja}`,
    enlacePrivacidad: `${sitio}/legal/privacidad`,
  });
  return {
    destinatario: lead.email,
    nombre,
    asunto: correo.asunto,
    html: correo.html,
    texto: correo.texto,
    cabeceras: {
      "List-Unsubscribe": `<${sitio}${RUTA_BAJA_API}?t=${tokenBaja}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
    etiqueta: codigo,
  };
}

/** Arma el correo `numero` de S1 para un lead (RN-13: ver `armarSalidaCorreo`). */
export function armarSalidaS1(entrada: {
  lead: FilaLeadS1;
  numero: number;
  sitio: string;
  secreto: string;
}): CorreoSecuencia & { nombre: string } {
  const { numero, ...resto } = entrada;
  return armarSalidaCorreo({
    ...resto,
    codigo: codigoCorreoS1(numero),
    utm: utmCorreoS1(numero),
    armar: (datos) => armarCorreoS1(numero, datos),
  });
}

/**
 * Arma el correo `numero` de S2 (Spec RF-64) con los textos de `src/content/email-campana.ts`. `s2-e2` y `s2-e3` llevan
 * el enlace a `/agendar` con su token y los UTM del segmento; el pie y la baja son los de S1.
 */
export function armarSalidaS2(entrada: {
  lead: LeadCorreo;
  numero: number;
  sitio: string;
  secreto: string;
}): CorreoSecuencia & { nombre: string } {
  const { numero, ...resto } = entrada;
  const codigo = codigoCorreoS2(numero);
  return armarSalidaCorreo({
    ...resto,
    codigo,
    utm: utmSegmento("s2", codigo),
    armar: (datos) => armarCorreoS2(numero, datos),
  });
}

/**
 * Arma el correo `numero` de S3 (Spec RF-65) con los textos de `src/content/email-campana.ts`. La invitación lleva el
 * enlace a `/agendar` con su token y los UTM del segmento; el quincenal q usa el contenido q − 1 de su proceso (o de la
 * rotación general sin proceso, Respuesta RF-66 · P4) y no lleva enlace de agenda. El pie y la baja son los de S1.
 */
export function armarSalidaS3(entrada: {
  lead: LeadCorreo;
  numero: number;
  sitio: string;
  secreto: string;
}): CorreoSecuencia & { nombre: string } {
  const { numero, ...resto } = entrada;
  const codigo = codigoCorreoS3(numero);
  return armarSalidaCorreo({
    ...resto,
    codigo,
    utm: utmSegmento("s3", codigo),
    armar: (datos) =>
      esInvitacionS3(numero)
        ? armarInvitacionS3(datos)
        : armarQuincenalS3(contenidoS3(quincenalDeS3(numero) - 1, datos.proceso), datos),
  });
}

/**
 * Arma el boletín del mes (Spec RF-66) con los textos de `src/content/email-campana.ts`: sin botón ni enlace de agenda,
 * con el pie y la baja de S1. El contenido es el de la rotación general, igual para todos.
 */
export function armarSalidaBoletin(entrada: {
  lead: FilaLeadS4;
  ahora: Date;
  sitio: string;
  secreto: string;
}): CorreoSecuencia & { nombre: string } {
  const { ahora, ...resto } = entrada;
  const codigo = codigoBoletin(ahora);
  return armarSalidaCorreo({
    ...resto,
    codigo,
    utm: utmSegmento("s4", codigo),
    armar: (datos) => armarCorreoBoletin(ahora, datos),
  });
}

// ---------------------------------------------------------------------------------------------
// La pasada: corre dentro de POST /api/salidas/pendientes, cada 10 minutos
// ---------------------------------------------------------------------------------------------

export interface PasadaSecuenciaDiagnosticoDeps extends PasadaSecuenciaDeps {
  /** True solo si la salida `crm:importar_estado_s1` ya está `hecha`: sin la copia del estado, S1 no decide nada. */
  importacionS1Hecha: boolean;
}

/** Deja el tropiezo en los logs con la clave, el lead y el código; nunca el email, el nombre ni el cuerpo. */
const aLosLogs = (logger: Logger, evento: string, datos: Record<string, unknown>) =>
  logger.error(JSON.stringify({ evento, ...datos }));

const urlLead = (config: SupabaseConfig, id: string) => `${config.url}/rest/v1/leads?id=eq.${encodeURIComponent(id)}`;

/**
 * Encola el correo y, solo si quedó encolado, marca el lead y registra el evento (RO-06): si el `PATCH` falla, la
 * pasada siguiente vuelve con la misma clave y la salida no se duplica. Dice si el correo quedó en la cola, que es lo
 * que cuenta para el tope de la pasada. Lo usan S1 y S2, cada una con su clave, su armado y su marca.
 */
async function entregarCorreo(
  correo: {
    leadId: string;
    codigo: string;
    clave: string;
    armar: () => CorreoSecuencia & { nombre: string };
    marca: Record<string, unknown>;
  },
  ahora: Date,
  deps: PasadaSecuenciaDiagnosticoDeps,
  op: OpcionesSalidas,
  logger: Logger,
): Promise<boolean> {
  const { leadId, codigo, clave } = correo;
  const comun = { clave, lead_id: leadId, codigo };

  let carga: CorreoSecuencia & { nombre: string };
  try {
    carga = correo.armar();
  } catch {
    aLosLogs(logger, "secuencia_no_armada", comun);
    return false;
  }

  const encolada = await encolarSalida(
    { destino: "correo", tipo: "secuencia", clave, carga: { ...carga }, leadId },
    deps.supabase,
    op,
  );
  if (!encolada.ok) {
    aLosLogs(logger, "secuencia_no_encolada", { ...comun, status: encolada.status ?? null });
    return false;
  }

  const marca = await pedirSupabase(urlLead(deps.supabase, leadId), "PATCH", deps.supabase, op, correo.marca);
  if (!marca.ok) {
    aLosLogs(logger, "secuencia_no_marcada", { ...comun, status: marca.status ?? null });
    return true;
  }

  const evento = await pedirSupabase(
    `${deps.supabase.url}/rest/v1/correo_eventos`,
    "POST",
    deps.supabase,
    op,
    { lead_id: leadId, codigo, tipo: "enviado", en: ahora.toISOString() },
    "return=minimal",
  );
  if (!evento.ok) aLosLogs(logger, "secuencia_sin_evento", { ...comun, status: evento.status ?? null });
  return true;
}

/** El correo `numero` de S1 con su clave `secuencia:<lead>:s1-e<n>`. */
const entregar = (
  lead: FilaLeadS1,
  numero: number,
  ahora: Date,
  deps: PasadaSecuenciaDiagnosticoDeps,
  op: OpcionesSalidas,
  logger: Logger,
): Promise<boolean> => {
  const codigo = codigoCorreoS1(numero);
  return entregarCorreo(
    {
      leadId: lead.id,
      codigo,
      clave: `secuencia:${lead.id}:${codigo}`,
      armar: () => armarSalidaS1({ lead, numero, sitio: deps.sitio, secreto: deps.secreto }),
      marca: marcaDelEnvioS1(numero, ahora),
    },
    ahora,
    deps,
    op,
    logger,
  );
};

/**
 * Una pasada de S2 (Spec RN-26 y RF-64): lee los leads en S2, decide y encola el correo de la cita actual con la
 * clave `secuencia:<lead>:s2-e<n>:<cita>`, o termina S2 sin correo a los 15 días sin marca. El cierre lleva su
 * condición en el filtro, así que no pisa un cambio de segmento que llegó entre la lectura y el `PATCH`. S2 nunca
 * escribe `correo_paso`, `correo_agendo_desde`, `correo_secuencia` ni la asistencia. Su tope de correos es propio: no
 * gasta el de S1.
 */
async function pasadaS2(ahora: Date, deps: PasadaSecuenciaDiagnosticoDeps, op: OpcionesSalidas, logger: Logger) {
  const lectura = await pedirSupabase(urlLeadsS2(deps.supabase), "GET", deps.supabase, op);
  if (!lectura.ok) {
    aLosLogs(logger, "secuencia_supabase_fallido", { secuencia: "s2", status: lectura.status ?? null, intentos: lectura.attempts });
    return;
  }

  let encolados = 0;
  for (const cruda of Array.isArray(lectura.datos) ? lectura.datos : []) {
    const fila = filaLeadS2Schema.safeParse(cruda);
    if (!fila.success) continue;
    const lead = fila.data;
    const decision = decisionS2(lead, ahora);
    if (!decision) continue;

    if (decision.tipo === "terminar") {
      const url = `${urlLead(deps.supabase, lead.id)}&correo_secuencia=eq.s2&or=(correo_estado.is.null,correo_estado.eq.agendo)`;
      const r = await pedirSupabase(url, "PATCH", deps.supabase, op, { correo_estado: "terminado" });
      if (!r.ok) aLosLogs(logger, "secuencia_s2_no_terminada", { lead_id: lead.id, status: r.status ?? null });
      continue;
    }

    if (encolados >= MAX_LEADS_POR_PASADA) continue;
    const { numero, citaId, termina } = decision;
    const codigo = codigoCorreoS2(numero);
    const entregado = await entregarCorreo(
      {
        leadId: lead.id,
        codigo,
        clave: `secuencia:${lead.id}:${codigo}:${citaId}`,
        armar: () => armarSalidaS2({ lead, numero, sitio: deps.sitio, secreto: deps.secreto }),
        marca: marcaDelEnvioS2(termina, ahora),
      },
      ahora,
      deps,
      op,
      logger,
    );
    if (entregado) encolados += 1;
  }
}

/**
 * Una pasada de S3 (Spec RF-65): lee los leads en `s3`, decide y encola el correo `s3-e<n>` con la clave
 * `secuencia:<lead>:s3-e<n>`, o pausa o reactiva sin correo. Cada cambio de estado lleva su condición en el filtro, así
 * que no pisa una baja o un cambio de segmento que llegó entre la lectura y el `PATCH`. Al encolar solo deja
 * `correo_ultimo_envio` (S5 de la spec: el estado no cambia, para que quien está en `s3` pueda entrar a SE). Sin la
 * columna de la migración (42703) deja su línea y no hace nada. Su tope de correos es propio.
 */
async function pasadaS3(ahora: Date, deps: PasadaSecuenciaDiagnosticoDeps, op: OpcionesSalidas, logger: Logger) {
  const lectura = await pedirSupabase(urlLeadsS3(deps.supabase, ahora), "GET", deps.supabase, op);
  if (!lectura.ok) {
    if (lectura.codigo === COLUMNA_QUE_NO_EXISTE) {
      logger.log(JSON.stringify({ evento: "secuencia_sin_migracion", secuencia: "s3" }));
    } else {
      aLosLogs(logger, "secuencia_supabase_fallido", { secuencia: "s3", status: lectura.status ?? null, intentos: lectura.attempts });
    }
    return;
  }

  const enCurso = [...ESTADOS_S3_EN_CURSO].filter(Boolean).join(",");
  let encolados = 0;
  for (const cruda of Array.isArray(lectura.datos) ? lectura.datos : []) {
    const fila = filaLeadS3Schema.safeParse(cruda);
    if (!fila.success) continue;
    const lead = fila.data;
    const decision = decisionS3(lead, ahora);
    if (!decision) continue;

    if (decision.tipo === "pausar" || decision.tipo === "reactivar") {
      const pausa = decision.tipo === "pausar";
      const condicion = pausa
        ? `correo_secuencia=eq.s3&or=(correo_estado.is.null,correo_estado.in.(${enCurso}))`
        : "correo_secuencia=eq.s3&correo_estado=eq.pausado";
      const cuerpo = pausa
        ? { correo_estado: "pausado", correo_pausado_en: ahora.toISOString() }
        : { correo_estado: "activo" };
      const r = await pedirSupabase(`${urlLead(deps.supabase, lead.id)}&${condicion}`, "PATCH", deps.supabase, op, cuerpo);
      if (!r.ok) {
        aLosLogs(logger, pausa ? "secuencia_s3_no_pausada" : "secuencia_s3_no_reactivada", {
          lead_id: lead.id,
          status: r.status ?? null,
        });
      }
      continue;
    }

    if (encolados >= MAX_LEADS_POR_PASADA) continue;
    const { numero } = decision;
    const codigo = codigoCorreoS3(numero);
    const entregado = await entregarCorreo(
      {
        leadId: lead.id,
        codigo,
        clave: `secuencia:${lead.id}:${codigo}`,
        armar: () => armarSalidaS3({ lead, numero, sitio: deps.sitio, secreto: deps.secreto }),
        marca: { correo_ultimo_envio: ahora.toISOString() },
      },
      ahora,
      deps,
      op,
      logger,
    );
    if (entregado) encolados += 1;
  }
}

/**
 * Una pasada de S4 (Spec RF-66): lee los leads en `s4`, decide y encola el boletín del mes con la clave
 * `secuencia:<lead>:boletin-<aaaa-mm>`. Al encolar deja `boletin_ultimo_envio` y `correo_ultimo_envio` (supuesto S5:
 * así S1, S2, S3 y SE lo cuentan para RN-25 y el filtro del clic de robot vale también aquí). Nunca cambia
 * `correo_estado`. Sin la columna de la migración (42703) deja su línea y no hace nada. Su tope de correos es propio.
 */
async function pasadaS4(ahora: Date, deps: PasadaSecuenciaDiagnosticoDeps, op: OpcionesSalidas, logger: Logger) {
  const lectura = await pedirSupabase(urlLeadsS4(deps.supabase), "GET", deps.supabase, op);
  if (!lectura.ok) {
    if (lectura.codigo === COLUMNA_QUE_NO_EXISTE) {
      logger.log(JSON.stringify({ evento: "secuencia_sin_migracion", secuencia: "s4" }));
    } else {
      aLosLogs(logger, "secuencia_supabase_fallido", { secuencia: "s4", status: lectura.status ?? null, intentos: lectura.attempts });
    }
    return;
  }

  let encolados = 0;
  for (const cruda of Array.isArray(lectura.datos) ? lectura.datos : []) {
    if (encolados >= MAX_LEADS_POR_PASADA) break;
    const fila = filaLeadS4Schema.safeParse(cruda);
    if (!fila.success) continue;
    const lead = fila.data;
    const codigo = decisionS4(lead, ahora);
    if (!codigo) continue;

    const entregado = await entregarCorreo(
      {
        leadId: lead.id,
        codigo,
        clave: `secuencia:${lead.id}:${codigo}`,
        armar: () => armarSalidaBoletin({ lead, ahora, sitio: deps.sitio, secreto: deps.secreto }),
        marca: { correo_ultimo_envio: ahora.toISOString(), boletin_ultimo_envio: ahora.toISOString() },
      },
      ahora,
      deps,
      op,
      logger,
    );
    if (entregado) encolados += 1;
  }
}

/**
 * Guarda los cambios de estado que tocan antes de decidir el correo (RN-14 y RN-12) y dice si el lead salió de S1.
 * La salida lleva su condición en el filtro, así que dos pasadas seguidas no se pisan; si el `PATCH` falla, la
 * pasada siguiente lo vuelve a intentar desde el mismo estado.
 */
async function aplicarTransicion(
  lead: FilaLeadS1,
  ahora: Date,
  deps: PasadaSecuenciaDiagnosticoDeps,
  op: OpcionesSalidas,
  logger: Logger,
): Promise<boolean> {
  const salida = transicionS1(lead);
  const decaido = interesDecaido(lead, ahora);
  const interes = decaido && decaido !== lead.interes ? { interes: decaido } : null;
  if (!salida && !interes) return false;

  const url = salida
    ? `${urlLead(deps.supabase, lead.id)}&correo_secuencia=eq.s1&correo_estado=eq.activo`
    : urlLead(deps.supabase, lead.id);
  const r = await pedirSupabase(url, "PATCH", deps.supabase, op, { ...salida, ...interes });
  if (!r.ok) {
    aLosLogs(logger, salida ? "secuencia_salida_no_marcada" : "secuencia_interes_no_marcado", {
      lead_id: lead.id,
      status: r.status ?? null,
    });
  }
  return salida !== null;
}

/**
 * Una pasada del Diagnóstico: S1 lee los leads, guarda las salidas y el interés que bajó, decide qué correo le toca
 * a cada uno y lo encola; después corren S2 (`pasadaS2`), S3 (`pasadaS3`) y el boletín de S4 (`pasadaS4`). Sin la copia del estado desde el CRM, o fuera del horario
 * hábil de Chile (RN-11), no hace nada. Nunca lanza: lo que falle queda en los logs y se reintenta.
 */
export async function pasadaSecuenciaDiagnostico(deps: PasadaSecuenciaDiagnosticoDeps): Promise<void> {
  const logger = deps.logger ?? console;
  if (!deps.importacionS1Hecha) {
    logger.log(JSON.stringify({ evento: "s1_esperando_importacion" }));
    return;
  }
  const ahora = deps.ahora ?? new Date();
  if (!enHorarioHabil(ahora)) return;

  const op: OpcionesSalidas = { fetchImpl: deps.fetchImpl, sleep: deps.sleep };
  await pasadaS1(ahora, deps, op, logger);
  // S2, S3 y S4 corren aunque otra haya tropezado: cada una lee su página y reintenta lo suyo.
  await pasadaS2(ahora, deps, op, logger);
  await pasadaS3(ahora, deps, op, logger);
  await pasadaS4(ahora, deps, op, logger);
}

/** La parte de S1 de la pasada (RF-61). */
async function pasadaS1(ahora: Date, deps: PasadaSecuenciaDiagnosticoDeps, op: OpcionesSalidas, logger: Logger) {
  const lectura = await pedirSupabase(urlLeads(deps.supabase, ahora), "GET", deps.supabase, op);
  if (!lectura.ok) {
    aLosLogs(logger, "secuencia_supabase_fallido", { secuencia: "s1", status: lectura.status ?? null, intentos: lectura.attempts });
    return;
  }

  let encolados = 0;
  for (const cruda of Array.isArray(lectura.datos) ? lectura.datos : []) {
    const fila = filaLeadSchema.safeParse(cruda);
    if (!fila.success) continue;
    // RN-14: la salida se aplica antes de elegir el correo; quien sale hoy no recibe ninguno.
    if (await aplicarTransicion(fila.data, ahora, deps, op, logger)) continue;
    // El tope es de correos (RF-44), no de filas: llegar a él no corta la pasada, las transiciones siguen corriendo.
    if (encolados >= MAX_LEADS_POR_PASADA) continue;
    const numero = siguienteCorreoS1(fila.data, ahora);
    if (numero === null) continue;
    if (await entregar(fila.data, numero, ahora, deps, op, logger)) encolados += 1;
  }
}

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
 * Sin dependencias de Next.js: fetch, reloj y logger se inyectan para probarla sin red.
 */
import { z } from "zod";
import { armarCorreoS1, primerNombre, TOTAL_CORREOS_S1 } from "@/content/email-s1";
import { puedeRecibirMarketing } from "@/lib/correos/frecuencia";
import {
  aMs,
  CALIENTE_DURA_MS,
  codigoCorreoS1,
  enHorarioHabil,
  interesDecaido,
  paso,
  TIBIO_DURA_MS,
  yaAgendo,
} from "@/lib/correos/motor";
import {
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

/**
 * Arma el correo `numero` de S1 para un lead. Los enlaces llevan token `<id>.<firma>` con el uuid del lead (RN-13,
 * Respuesta RF-61 · P3) y ninguna URL lleva el email ni el nombre.
 */
export function armarSalidaS1(entrada: {
  lead: FilaLeadS1;
  numero: number;
  sitio: string;
  secreto: string;
}): CorreoSecuencia & { nombre: string } {
  const { lead, numero, sitio, secreto } = entrada;
  // La página `/email/baja` para la persona y la ruta de API para la baja en un clic del lector (RFC 8058).
  const tokenBaja = firmarToken(lead.id, "baja", secreto);
  const nombre = primerNombre(lead.nombre);
  const correo = armarCorreoS1(numero, {
    nombre,
    empresa: lead.empresa?.trim() ?? "",
    proceso: procesoDe(lead.proceso_principal),
    tamano: tamanoDe(lead.tamano_empresa),
    enlaceAgenda: `${sitio}/agendar?t=${firmarToken(lead.id, "agendar", secreto)}&${utmCorreoS1(numero)}`,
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
    etiqueta: codigoCorreoS1(numero),
  };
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
 * que cuenta para el tope de la pasada.
 */
async function entregar(
  lead: FilaLeadS1,
  numero: number,
  ahora: Date,
  deps: PasadaSecuenciaDiagnosticoDeps,
  op: OpcionesSalidas,
  logger: Logger,
): Promise<boolean> {
  const codigo = codigoCorreoS1(numero);
  const clave = `secuencia:${lead.id}:${codigo}`;
  const comun = { clave, lead_id: lead.id, codigo };

  let carga: ReturnType<typeof armarSalidaS1>;
  try {
    carga = armarSalidaS1({ lead, numero, sitio: deps.sitio, secreto: deps.secreto });
  } catch {
    aLosLogs(logger, "secuencia_no_armada", comun);
    return false;
  }

  const encolada = await encolarSalida(
    { destino: "correo", tipo: "secuencia", clave, carga: { ...carga }, leadId: lead.id },
    deps.supabase,
    op,
  );
  if (!encolada.ok) {
    aLosLogs(logger, "secuencia_no_encolada", { ...comun, status: encolada.status ?? null });
    return false;
  }

  const marca = await pedirSupabase(urlLead(deps.supabase, lead.id), "PATCH", deps.supabase, op, marcaDelEnvioS1(numero, ahora));
  if (!marca.ok) {
    aLosLogs(logger, "secuencia_no_marcada", { ...comun, status: marca.status ?? null });
    return true;
  }

  const evento = await pedirSupabase(
    `${deps.supabase.url}/rest/v1/correo_eventos`,
    "POST",
    deps.supabase,
    op,
    { lead_id: lead.id, codigo, tipo: "enviado", en: ahora.toISOString() },
    "return=minimal",
  );
  if (!evento.ok) aLosLogs(logger, "secuencia_sin_evento", { ...comun, status: evento.status ?? null });
  return true;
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
 * Una pasada de S1: lee los leads, guarda las salidas y el interés que bajó, decide qué correo le toca a cada uno y
 * lo encola. Sin la copia del estado desde el CRM, o fuera del horario hábil de Chile (RN-11), no hace nada. Nunca
 * lanza: lo que falle queda en los logs y se reintenta.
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

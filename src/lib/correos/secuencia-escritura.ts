/**
 * Secuencia de correo SE de la oferta `escritura` (Spec RF-53 · §6.6): la app decide leyendo Supabase, arma el correo
 * con sus textos literales (`src/content/email-escritura.ts`, diseño §12.7) y lo deja en la cola de salida; n8n solo lo
 * transporta con Brevo (RN-15). El estado de la secuencia vive **solo** en Supabase (`leads.correo_*`, `correo_eventos`),
 * igual que el de la S1 del Diagnóstico desde RF-61 (`secuencia-diagnostico.ts`).
 *
 * Aquí vive también la medición por clic (RN-20): cada evento que Brevo avisa de un correo `se-e<n>` (y, desde RF-61,
 * `s1-e<n>`) deja su fila en `correo_eventos` y, si el clic cuenta, mueve los clics y el interés del lead. Las reglas
 * son las de RN-12, comunes a las dos secuencias (`src/lib/correos/motor.ts`).
 *
 * Y la salida de la secuencia (RN-19): un lead está en una sola secuencia a la vez y sale quien agenda, convierte, se
 * da de baja, rebota o marca spam. De esos estados nadie vuelve, y la baja y la queja dejan el consentimiento de
 * marketing en `false` (ley 21.719). El CRM se entera por la cola de salida, no por la app.
 *
 * Nadie se queda sin avanzar (RN-16): si Supabase o la red fallan, el lead no avanza de paso y la pasada siguiente
 * reintenta con la misma clave (`secuencia:<lead>:se-e<n>`), que hace la salida idempotente (RF-44).
 * Sin dependencias de Next.js: fetch, reloj y logger se inyectan para probarla sin red.
 */
import { z } from "zod";
import { preguntas } from "@/content/escritura";
import { armarCorreoSe, codigoCorreoSe, TOTAL_CORREOS_SE } from "@/content/email-escritura";
import { primerNombre } from "@/content/email-s1";
import { enlaceEntradaSaas, SAAS_ESCRITURA_URL } from "@/lib/enlaces-saas";
import { puedeRecibirMarketing } from "@/lib/correos/frecuencia";
import {
  aMs,
  clicNoCuenta,
  codigoCorreoS1,
  enHorarioHabil,
  interesDecaido,
  interesTrasClic,
  paso,
  tipoEventoBrevo,
  yaAgendo,
} from "@/lib/correos/motor";
import { firmarToken } from "@/lib/email/token";
import type { Utm } from "@/lib/lead";
import { encolarSalida, pedirSupabase, type OpcionesSalidas } from "@/lib/salidas";
import type { SupabaseConfig } from "@/lib/supabase";
import { utmToParams } from "@/lib/utm";

type Logger = Pick<Console, "log" | "error">;

const HORA = 3_600_000;
const DIA = 24 * HORA;

/** RF-53: entra quien calificó hace más de 2 horas y menos de 7 días. */
export const ENTRADA_HASTA_MS = 2 * HORA;
export const ENTRADA_DESDE_MS = 7 * DIA;

/** RF-53: días desde el correo anterior para cada correo de la secuencia. */
export const ESPERA_DIAS_SE: Readonly<Record<number, number>> = { 2: 3, 3: 7, 4: 2, 5: 7 };

/** Leads por pasada (Spec RF-44: el mismo tope de la cola). */
export const MAX_LEADS_POR_PASADA = 50;

/**
 * Error de PostgreSQL de columna que no existe: la migración de la campaña todavía no está aplicada. Lo usan esta
 * lectura y la de los segmentos (`segmentos.ts`).
 */
export const COLUMNA_QUE_NO_EXISTE = "42703";

/**
 * De estos estados nadie vuelve (RN-19); quién sale y con qué estado lo deciden `transicionSe` y `salidaSe`. También
 * los usa el segmento de correo del Diagnóstico (`segmentos.ts`, RN-24 · RN-14): una sola lista para las dos reglas.
 */
export const ESTADOS_FUERA: ReadonlySet<string> = new Set(["baja", "rebote", "queja", "convertido"]);

/**
 * Quien llegó a estas etapas ya convirtió: no recibe ningún correo de prospección (RF-53 · RN-19) ni vuelve a un
 * segmento de marketing (`segmentos.ts`, RF-62).
 */
export const ETAPAS_CONVERTIDAS: ReadonlySet<string> = new Set(["prueba", "cliente"]);

/**
 * `correo_secuencia` con el que todavía se entra a SE: SE misma y los segmentos del Diagnóstico que no son una
 * secuencia en curso (Spec RF-62 · Respuesta P2: `s3` y `s4` pasan a SE y vuelven a `s3` al terminarla; `ninguna` no
 * es una secuencia). `s1` y `s2` la siguen cerrando (RN-19).
 */
const SEGMENTOS_ABIERTOS_A_SE: ReadonlySet<string> = new Set(["se", "s3", "s4", "ninguna"]);

/**
 * Ruta de API de la baja en un clic (RFC 8058), repetida a propósito: el valor canónico es `RUTA_BAJA` de
 * `src/lib/email/rutas.ts:40`, pero ese módulo importa `@/lib/hubspot`, así que importarlo metería al CRM en el grafo
 * de la cola de salida (skill `plataforma-automatizacion`: `src/lib/salidas.ts` no importa HubSpot ni un adaptador).
 * Duplicar un literal corto es el costo aceptado; `rutas.ts` además está en «Alcance NO» de la spec. La S1 lo usa
 * desde aquí (`secuencia-diagnostico.ts`, RF-61).
 */
export const RUTA_BAJA_API = "/api/email/baja";

// ---------------------------------------------------------------------------------------------
// Lectura de `leads` con sus `citas` y sus `lead_eventos` (PostgREST, una sola petición)
// ---------------------------------------------------------------------------------------------

const COLUMNAS_LEAD = [
  "id",
  "email",
  "nombre",
  "empresa",
  "operaciones_mes",
  "oferta",
  "calificacion",
  "consentimiento_marketing",
  "etapa_venta",
  "correo_secuencia",
  "correo_paso",
  "correo_estado",
  "correo_ultimo_envio",
  // La medición por clic (RN-20): la pasada aplica el decaimiento del interés con estas dos.
  "correo_ultimo_clic",
  "interes",
  "creado_en",
].join(",");

const citaSchema = z.object({ estado: z.string().nullable().optional() });
const eventoSchema = z.object({
  etapa_venta: z.string().nullable().optional(),
  // Desde RF-62 el trigger copia el segmento en cada fila: una fila `se` dice que el lead ya estuvo en SE.
  correo_secuencia: z.string().nullable().optional(),
  creado_en: z.string().nullable().optional(),
});

const filaLeadSchema = z.object({
  id: z.string().min(1),
  email: z.string().min(1),
  nombre: z.string().nullable().optional(),
  empresa: z.string().nullable().optional(),
  operaciones_mes: z.string().nullable().optional(),
  oferta: z.string().nullable().optional(),
  calificacion: z.string().nullable().optional(),
  consentimiento_marketing: z.boolean().nullable().optional(),
  etapa_venta: z.string().nullable().optional(),
  correo_secuencia: z.string().nullable().optional(),
  correo_paso: z.number().int().nullable().optional(),
  correo_estado: z.string().nullable().optional(),
  correo_ultimo_envio: z.string().nullable().optional(),
  correo_ultimo_clic: z.string().nullable().optional(),
  interes: z.string().nullable().optional(),
  creado_en: z.string().nullable().optional(),
  citas: z.array(citaSchema).nullable().optional(),
  lead_eventos: z.array(eventoSchema).nullable().optional(),
});

/** Una fila de `leads` con lo que la secuencia necesita, como la devuelve PostgREST. */
export type FilaLeadSe = z.infer<typeof filaLeadSchema>;

/**
 * Los leads de la oferta que podrían recibir un correo. Los filtros del servidor son los que nunca cambian de
 * respuesta (oferta, calificación, consentimiento y los tres estados desde los que todavía sale un correo); el resto
 * se decide en la app, que es quien decide (RN-15).
 *
 * El `or=` y el orden importan: la página son 50 leads, así que ninguna fila permanentemente inelegible puede ocupar
 * un cupo. Por eso cada rama del `or=` lleva su propio tope: quien no empezó la secuencia solo cuenta dentro de la
 * ventana de 7 días desde `creado_en` (quien agendó conserva `correo_estado` nulo para siempre), y quien está en
 * `demo_hecha` solo mientras le quede algún correo de SE por recibir (`correo_paso < 5` de SE; desde RF-61 el paso
 * de otra secuencia, como la S1, no cuenta). Desde RF-62, quien terminó SE completa y volvió a `s3` (`s3`,
 * `terminado`, paso 5) tampoco ocupa un cupo; quien terminó la S1 y pasó a `s3` (`s3`, `terminado`, paso 7) sí lo
 * ocupa, porque su paso es de la S1 (RF-61 · C27). La lectura lo reconoce solo por columnas de `leads` (el paso exacto
 * con que SE termina): la señal «ya estuvo en SE» del historial la aplica `siguienteCorreoSe`. El orden es por `creado_en.desc`
 * para que un lead nuevo entre siempre en la página y `se-e1` nunca deje de salir.
 */
function urlLeads(config: SupabaseConfig, ahora: Date, conSegmento: boolean = true): string {
  const desde = new Date(ahora.getTime() - ENTRADA_DESDE_MS).toISOString();
  // Sin la migración de la campaña (`20261230120000`), `lead_eventos.correo_secuencia` no existe: la lectura la omite.
  const eventos = conSegmento ? "etapa_venta,correo_secuencia,creado_en" : "etapa_venta,creado_en";
  // Con paso 5 o más solo queda SE si el paso es de otra secuencia. En `s3` y `terminado`, el paso exacto con que SE
  // termina (5) es el de quien volvió de SE a `s3`; cualquier otro paso es de la S1 (que termina en 7) y sí entra.
  const leQuedaSe = [
    "correo_paso.is.null",
    `correo_paso.lt.${TOTAL_CORREOS_SE}`,
    "correo_secuencia.is.null",
    `and(correo_secuencia.neq.se,or(correo_secuencia.neq.s3,correo_estado.is.null,correo_estado.neq.terminado,correo_paso.gte.${TOTAL_CORREOS_SE + 1}))`,
  ].join(",");
  const filtros = [
    `select=${COLUMNAS_LEAD},citas(estado),lead_eventos(${eventos})`,
    "oferta=eq.escritura",
    "calificacion=eq.califica",
    "consentimiento_marketing=is.true",
    `or=(and(correo_estado.is.null,creado_en.gte.${desde}),correo_estado.eq.activo,and(etapa_venta.eq.demo_hecha,or(${leQuedaSe})))`,
    "order=creado_en.desc",
    `limit=${MAX_LEADS_POR_PASADA}`,
  ].join("&");
  return `${config.url}/rest/v1/leads?${filtros}`;
}

// ---------------------------------------------------------------------------------------------
// La decisión (pura): qué correo le toca a un lead ahora
// ---------------------------------------------------------------------------------------------

/**
 * Momento en que el lead llegó a `demo_hecha` (S5): la fila **más antigua** de `lead_eventos` con esa etapa; NaN si no
 * hay ninguna. Las etapas solo avanzan (RN-18), así que la primera es la de la demo; desde RF-62 cada cambio de
 * segmento deja otra fila que copia la misma etapa, y tomar la más reciente correría el reloj de `se-e4`.
 */
function momentoDemoHecha(eventos: FilaLeadSe["lead_eventos"]): number {
  const momentos = (eventos ?? [])
    .filter((e) => e.etapa_venta === "demo_hecha")
    .map((e) => aMs(e.creado_en))
    .filter((m) => !Number.isNaN(m));
  return momentos.length > 0 ? Math.min(...momentos) : Number.NaN;
}

/** Ya estuvo en SE: una fila de `lead_eventos` con `correo_secuencia = se` (la deja el trigger de RF-62 al entrar). */
const estuvoEnSe = (eventos: FilaLeadSe["lead_eventos"]): boolean =>
  (eventos ?? []).some((e) => e.correo_secuencia === "se");

/**
 * Terminó SE completa y la dejó (RF-62 · C6: al terminarla vuelve a `s3`): `terminado` con el paso del último correo,
 * fuera de SE y con SE en su historial. Sin ese historial el paso es de otra secuencia (la S1, RF-61 · C27), y quien
 * cerró la rama corta (`se-e3`, paso 3) todavía tiene `se-e4` por delante.
 */
const terminoSeCompleta = (lead: FilaLeadSe): boolean =>
  lead.correo_secuencia !== "se" &&
  lead.correo_estado === "terminado" &&
  paso(lead.correo_paso) >= TOTAL_CORREOS_SE &&
  estuvoEnSe(lead.lead_eventos);

/**
 * El número del correo de SE que le toca al lead ahora, o null. No mira el horario hábil: eso lo aplica la pasada.
 * Tres ramas: la entrada (`se-e1`), la de quien no agendó (`se-e2` y `se-e3`, que cierra) y la de quien ya tuvo su
 * demo (`se-e4` y `se-e5`). Quien está en `prueba` o `cliente` no recibe nada más.
 */
export function siguienteCorreoSe(lead: FilaLeadSe, ahora: Date): number | null {
  if (!lead.email || lead.oferta !== "escritura") return null;
  if (lead.calificacion !== "califica" || lead.consentimiento_marketing !== true) return null;
  const estado = lead.correo_estado ?? "";
  if (ESTADOS_FUERA.has(estado)) return null;
  // Antes de cualquier rama: quien está en `prueba` o `cliente` no recibe nada más, tenga el estado de correo que
  // tenga y haya pasado o no por una cita (un correo de prospección a un cliente contradice RF-53 y RN-19).
  if (ETAPAS_CONVERTIDAS.has(lead.etapa_venta ?? "")) return null;
  // RF-53 · RN-25: nunca dos correos de marketing con menos de 2 días, en ninguna rama (también la entrada `se-e1`,
  // venga de donde venga). Una sola regla para todas las secuencias (`frecuencia.ts`).
  if (!puedeRecibirMarketing([lead.correo_ultimo_envio], ahora)) return null;

  const ahoraMs = ahora.getTime();
  // Desde RF-61 `correo_paso` también guarda el paso de S1: solo cuenta si la secuencia es SE (C27: SE no cambia).
  const enCurso = lead.correo_secuencia === "se" ? paso(lead.correo_paso) : 0;
  const ultimo = aMs(lead.correo_ultimo_envio);

  // Rama «demo hecha»: a `demo_hecha` solo se llega habiendo agendado, así que admite también a quien salió de la
  // secuencia por agendar o terminó la rama anterior (S4).
  if (lead.etapa_venta === "demo_hecha") {
    if (enCurso >= TOTAL_CORREOS_SE) return null;
    // RN-19: nadie revive. Quien ya recibió `se-e5` y volvió a `s3` no recibe otra vez `se-e4`.
    if (terminoSeCompleta(lead)) return null;
    if (enCurso >= 4) {
      return !Number.isNaN(ultimo) && ahoraMs - ultimo >= ESPERA_DIAS_SE[5] * DIA ? 5 : null;
    }
    const demo = momentoDemoHecha(lead.lead_eventos);
    if (Number.isNaN(demo) || ahoraMs - demo < ESPERA_DIAS_SE[4] * DIA) return null;
    return 4;
  }

  // Entrada: sin secuencia todavía, sin cita y dentro de la ventana de 2 horas a 7 días desde que calificó.
  if (!estado) {
    // RN-19: un lead está en una sola secuencia a la vez, así que quien ya anda en otra (la S1 del Diagnóstico,
    // con su estado en Supabase desde RF-61) no entra a SE. Quien ya está activo allá termina sus correos (P1).
    // La única excepción (Spec RF-62 · Respuesta P2): quien está en el segmento `s3` o `s4`, o en `ninguna`, sí entra.
    if (lead.correo_secuencia && !SEGMENTOS_ABIERTOS_A_SE.has(lead.correo_secuencia)) return null;
    if (yaAgendo(lead.citas)) return null;
    const creado = aMs(lead.creado_en);
    if (Number.isNaN(creado)) return null;
    const edad = ahoraMs - creado;
    return edad >= ENTRADA_HASTA_MS && edad <= ENTRADA_DESDE_MS ? 1 : null;
  }

  // Rama «no agendó»: solo mientras la secuencia sigue activa y antes de `se-e3`, que la cierra.
  if (estado !== "activo" || lead.correo_secuencia !== "se") return null;
  if (enCurso < 1 || enCurso >= 3) return null;
  if (yaAgendo(lead.citas) || Number.isNaN(ultimo)) return null;
  const siguiente = enCurso + 1;
  return ahoraMs - ultimo >= ESPERA_DIAS_SE[siguiente] * DIA ? siguiente : null;
}

/** Lo que queda en `leads` al encolar el correo `numero` (el estado de SE vive solo en Supabase). */
export function marcaDelEnvio(lead: FilaLeadSe, numero: number, ahora: Date): Record<string, unknown> {
  const cierra = numero === 3 || numero >= TOTAL_CORREOS_SE;
  const cuerpo: Record<string, unknown> = {
    correo_secuencia: "se",
    correo_paso: numero,
    correo_estado: cierra ? "terminado" : "activo",
    correo_ultimo_envio: ahora.toISOString(),
  };
  // El primer correo de SE de este lead estrena su medición (RN-20 la usa; su conteo es del bloque siguiente).
  if (lead.correo_secuencia !== "se") {
    cuerpo.correo_clics = 0;
    cuerpo.interes = "frio";
  }
  return cuerpo;
}

// ---------------------------------------------------------------------------------------------
// RN-19 · la salida de la secuencia: quien agenda, convierte, se da de baja, rebota o marca spam
// ---------------------------------------------------------------------------------------------

/**
 * Lo que se escribe en `leads` cuando el lead sale de la secuencia, o null si sigue dentro (RN-19). Solo sale quien
 * está `activo` en SE: de un estado de salida nadie vuelve, así que un lead que ya salió nunca se vuelve a tocar.
 *
 * Aquí viven las dos causas que la app puede ver en Supabase: agendar (una fila de `citas` que ocupa) y convertir
 * (`etapa_venta` en `prueba` o `cliente`, que dispara `POST /api/conversion` en la Tanda D · RF-55). La baja, el
 * rebote y la queja llegan por el aviso de Brevo y las resuelve `salidaSe`.
 *
 * `ahora` no se usa todavía: la firma lo recibe porque toda regla de la secuencia se evalúa con el reloj inyectado,
 * nunca con `Date.now()`, y así sumar un plazo no cambia a quien la llama.
 */
export function transicionSe(lead: FilaLeadSe, _ahora: Date): Record<string, unknown> | null {
  if (lead.correo_secuencia !== "se" || lead.correo_estado !== "activo") return null;
  // Convertir manda sobre agendar: a `prueba` o `cliente` se llega después de la demo, y quien convirtió no recibe
  // ningún correo de prospección (RF-53).
  if (ETAPAS_CONVERTIDAS.has(lead.etapa_venta ?? "")) return { correo_estado: "convertido" };
  if (!yaAgendo(lead.citas)) return null;
  const enCurso = paso(lead.correo_paso);
  // El último correo que recibió queda en `correo_agendo_desde`: es la métrica de qué correo trajo la demo.
  return { correo_estado: "agendo", correo_agendo_desde: enCurso > 0 ? codigoCorreoSe(enCurso) : "se" };
}

/**
 * Lo que deja en `leads` el aviso de Brevo (o la conversión del SaaS, `convertido` · RF-55) que saca al lead de SE, o
 * null si ese tipo no lo saca (RN-19).
 *
 * El rebote duro solo cuenta mientras la secuencia sigue activa, así que su `PATCH` lleva la condición en el filtro;
 * la baja y la queja retiran el consentimiento de marketing sin condición de estado, porque ahí manda la ley 21.719
 * y no el estado de la secuencia (S2). Ninguno vuelve a poner `activo`: nadie revive.
 */
export function salidaSe(tipo: string): { cuerpo: Record<string, unknown>; soloActivo: boolean } | null {
  if (tipo === "rebote") return { cuerpo: { correo_estado: "rebote" }, soloActivo: true };
  // La conversión del SaaS (Spec RF-55): solo sale quien sigue `activo`; el consentimiento no se toca.
  if (tipo === "convertido") return { cuerpo: { correo_estado: "convertido" }, soloActivo: true };
  if (tipo === "queja" || tipo === "baja") {
    return { cuerpo: { correo_estado: tipo, consentimiento_marketing: false }, soloActivo: false };
  }
  return null;
}

/** Una fila de `correo_eventos`; `enlace` y `en` solo van cuando el aviso los trae (RN-23: nada más se guarda). */
function escribirEventoCorreo(
  supabase: SupabaseConfig,
  op: OpcionesSalidas,
  datos: { leadId: string; codigo: string; tipo: string; enlace?: string; en?: Date },
) {
  return pedirSupabase(
    `${supabase.url}/rest/v1/correo_eventos`,
    "POST",
    supabase,
    op,
    {
      lead_id: datos.leadId,
      codigo: datos.codigo,
      tipo: datos.tipo,
      ...(datos.enlace ? { enlace: datos.enlace } : {}),
      ...(datos.en ? { en: datos.en.toISOString() } : {}),
    },
    "return=minimal",
  );
}

/**
 * El `correo_paso` y la `correo_secuencia` de la fila del `PATCH` (lo devuelve `Prefer: return=representation`). Una
 * fila sin secuencia se trata como SE, como antes de RF-61.
 */
function pasoDeLaFila(datos: unknown): { paso: number | null; secuencia: string | null } {
  const fila = Array.isArray(datos) ? datos[0] : datos;
  const r = z
    .object({
      correo_paso: z.number().int().nullable().optional(),
      correo_secuencia: z.string().nullable().optional(),
    })
    .safeParse(fila);
  if (!r.success) return { paso: null, secuencia: null };
  return {
    paso: typeof r.data.correo_paso === "number" ? r.data.correo_paso : null,
    secuencia: r.data.correo_secuencia ?? null,
  };
}

/**
 * Código de la fila de `correo_eventos` de una baja: el último correo que el lead recibió, de su secuencia. S2, S3 y
 * S4 no llevan `correo_paso` (RF-65): su baja queda con el nombre del segmento (RF-97), como S1 y SE sin paso.
 */
function codigoDeLaBaja(fila: { paso: number | null; secuencia: string | null }): string {
  if (fila.secuencia === "s1") return fila.paso === null ? "s1" : codigoCorreoS1(fila.paso);
  if (fila.secuencia !== null && SEGMENTOS_CAMPANA.has(fila.secuencia)) return fila.secuencia;
  return fila.paso === null ? "se" : codigoCorreoSe(fila.paso);
}

/**
 * Secuencias que miden sus eventos y escriben su salida aquí: SE (RF-53), desde RF-61 la S1 del Diagnóstico y, desde
 * RF-97, los segmentos S2, S3 y S4 de la campaña.
 */
export type SecuenciaMedida = "se" | "s1" | "s2" | "s3" | "s4";

/** Los segmentos de la campaña (RF-97): en ellos el rebote duro saca a quien no tiene un estado de salida. */
const SEGMENTOS_CAMPANA: ReadonlySet<string> = new Set(["s2", "s3", "s4"]);

/**
 * El filtro del `PATCH` que solo cambia a quien sigue dentro. En S1 y SE, y en la conversión, es `activo`; el rebote
 * duro de S2 a S4 saca a quien sigue en ese segmento sin un estado de salida (diseño §3, «cualquiera → fuera»), porque
 * ahí el estado en curso puede ser nulo, `activo`, `terminado`, `agendo` o `pausado`. En PostgREST `not.in` no deja
 * pasar el nulo: por eso el `or` con `is.null`.
 */
function condicionDeSalida(tipo: string, secuencia: SecuenciaMedida): string {
  if (tipo === "rebote" && SEGMENTOS_CAMPANA.has(secuencia)) {
    const fuera = [...ESTADOS_FUERA].join(",");
    return `&correo_secuencia=eq.${secuencia}&or=(correo_estado.is.null,correo_estado.not.in.(${fuera}))`;
  }
  return `&correo_secuencia=eq.${secuencia}&correo_estado=eq.activo`;
}

export interface SalidaSeDeps extends OpcionesSalidas {
  supabase: SupabaseConfig;
  /** Uuid del lead en Supabase. */
  leadId: string;
  /** Tipo del evento que lo saca: `rebote`, `queja`, `baja` o `convertido` (la conversión del SaaS, RF-55). */
  tipo: string;
  /** Secuencia de la que sale quien solo sale estando dentro (rebote, convertido); por defecto, SE. */
  secuencia?: SecuenciaMedida;
}

/** `paso` es el `correo_paso` que el lead tenía: con él se nombra el código de su fila de `correo_eventos`. */
export type ResultadoSalidaSe =
  | { ok: true; paso: number | null; secuencia?: string | null }
  | { ok: false; status?: number; intentos: number };

/**
 * Escribe en `leads` la salida de la secuencia (RN-19). Nada se encola hacia el CRM: la copia la encola el trigger
 * `leads_crm_cambio` de la base cuando cambia el consentimiento (RF-44, skill `plataforma-automatizacion`).
 */
export async function aplicarSalidaSe(deps: SalidaSeDeps): Promise<ResultadoSalidaSe> {
  const salida = salidaSe(deps.tipo);
  if (!salida) return { ok: true, paso: null };
  const op: OpcionesSalidas = { fetchImpl: deps.fetchImpl, sleep: deps.sleep };
  const secuencia = deps.secuencia ?? "se";
  const condicion = salida.soloActivo ? condicionDeSalida(deps.tipo, secuencia) : "";
  const r = await pedirSupabase(
    `${deps.supabase.url}/rest/v1/leads?id=eq.${encodeURIComponent(deps.leadId)}${condicion}`,
    "PATCH",
    deps.supabase,
    op,
    salida.cuerpo,
    "return=representation",
    true,
  );
  if (!r.ok) return { ok: false, status: r.status, intentos: r.attempts };
  const fila = pasoDeLaFila(r.datos);
  return { ok: true, paso: fila.paso, secuencia: fila.secuencia };
}

/**
 * Baja global desde el enlace de un correo de SE o, desde RF-61, de la S1 (RN-19 · RF-37): deja
 * `correo_estado = baja` y `consentimiento_marketing = false` en Supabase y guarda la fila de `correo_eventos` con el
 * código del último correo que el lead recibió, de su secuencia (S3: sin paso, `se` o `s1`). Nunca lanza; si Supabase
 * no responde, quien llama avisa y la persona puede reintentar (RN-16).
 */
export async function bajaSeDelLead(
  deps: OpcionesSalidas & { supabase: SupabaseConfig; leadId: string },
): Promise<{ ok: true } | { ok: false; status?: number; intentos: number }> {
  const marca = await aplicarSalidaSe({ ...deps, tipo: "baja" });
  if (!marca.ok) return marca;
  const op: OpcionesSalidas = { fetchImpl: deps.fetchImpl, sleep: deps.sleep };
  const evento = await escribirEventoCorreo(deps.supabase, op, {
    leadId: deps.leadId,
    codigo: codigoDeLaBaja({ paso: marca.paso, secuencia: marca.secuencia ?? null }),
    tipo: "baja",
  });
  if (!evento.ok) return { ok: false, status: evento.status, intentos: evento.attempts };
  return { ok: true };
}

// ---------------------------------------------------------------------------------------------
// El armado: el correo que n8n va a enviar, con sus enlaces firmados (RN-13) y sus UTM
// ---------------------------------------------------------------------------------------------

/** Lo que el correo usa del lead; lo que falta se omite. */
export interface LeadSecuencia {
  id: string;
  email: string;
  nombre?: string | null;
  empresa?: string | null;
  operaciones_mes?: string | null;
}

/** La carga de la salida `correo` de tipo `secuencia`, tal como la recibe n8n ya armada. */
export interface CorreoSecuencia {
  destinatario: string;
  asunto: string;
  html: string;
  texto: string;
  cabeceras: Record<string, string>;
  etiqueta: string;
}

/** Los UTM de cada correo: la métrica se separa por `utm_content` (skill `plataforma-automatizacion`). */
const utmCorreoSe = (codigo: string): Utm => ({
  source: "email",
  medium: "se",
  campaign: "secuencia-se",
  content: codigo,
});
const utmSe = (codigo: string) => new URLSearchParams(utmToParams(utmCorreoSe(codigo))).toString();

/** Etiqueta de «¿Cuántas escrituras hacen al mes?»; un valor que no está en la tabla no se muestra. */
const etiquetaOperaciones = (valor: string | null | undefined) =>
  preguntas.operaciones.opciones.find((o) => o.value === (valor ?? "").trim())?.label ?? "";

/**
 * Arma el correo `numero` de SE para un lead. Los enlaces llevan token `<id>.<firma>` (RN-13, con el uuid del lead de
 * Supabase, S7) y ninguna URL lleva el email ni el nombre. El botón al SaaS es el enlace de entrada de RF-54, con
 * `l` = el token del lead con el uso «saas», para que la conversión (RF-55) lo encuentre sin recibir su email.
 */
export function armarSalidaSecuencia(entrada: {
  lead: LeadSecuencia;
  numero: number;
  sitio: string;
  secreto: string;
}): CorreoSecuencia {
  const { lead, numero, sitio, secreto } = entrada;
  const codigo = codigoCorreoSe(numero);
  const utm = utmSe(codigo);
  // Dos direcciones con el mismo token, como en la S1: la **página** `/email/baja` para la persona (cuerpo y pie) y
  // la **ruta de API** `/api/email/baja` para el lector de correo, que hace un POST a la cabecera (RFC 8058). La
  // página no atiende POST, así que la baja en un clic solo se registra apuntando la cabecera a la API.
  const tokenBaja = firmarToken(lead.id, "baja", secreto);
  const enlaceBaja = `${sitio}/email/baja?t=${tokenBaja}`;
  const bajaUnClic = `${sitio}${RUTA_BAJA_API}?t=${tokenBaja}`;

  const correo = armarCorreoSe(numero, {
    nombre: primerNombre(lead.nombre),
    operaciones: etiquetaOperaciones(lead.operaciones_mes),
    enlaceAgenda: `${sitio}/agendar?t=${firmarToken(lead.id, "agendar", secreto)}&${utm}`,
    enlaceBaja,
    enlacePrivacidad: `${sitio}/legal/privacidad`,
    enlaceSaas: enlaceEntradaSaas(
      {
        utm: utmCorreoSe(codigo),
        token: firmarToken(lead.id, "saas", secreto),
      },
      SAAS_ESCRITURA_URL,
    ),
  });

  return {
    destinatario: lead.email,
    asunto: correo.asunto,
    html: correo.html,
    texto: correo.texto,
    // Baja en un clic desde el lector de correo (RFC 8058), igual que en la S1: la ruta de API, que sí recibe el POST.
    cabeceras: {
      "List-Unsubscribe": `<${bajaUnClic}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
    etiqueta: codigo,
  };
}

// ---------------------------------------------------------------------------------------------
// La pasada: corre dentro de POST /api/salidas/pendientes, cada 10 minutos (S2)
// ---------------------------------------------------------------------------------------------

export interface PasadaSecuenciaDeps extends OpcionesSalidas {
  supabase: SupabaseConfig;
  /** Dirección pública del sitio (`urlSitio()`), para los enlaces de los correos. */
  sitio: string;
  /** `N8N_HMAC_SECRET`: clave de la que se derivan los tokens de los enlaces. */
  secreto: string;
  ahora?: Date;
  logger?: Logger;
}

/** Deja el tropiezo en los logs con la clave, el lead y el código; nunca el email, el nombre ni el cuerpo. */
const aLosLogs = (logger: Logger, evento: string, datos: Record<string, unknown>) =>
  logger.error(JSON.stringify({ evento, ...datos }));

/**
 * Encola el correo y, solo si quedó encolado, marca el lead y registra el evento (S3): si el `PATCH` falla, la pasada
 * siguiente vuelve con la misma clave y la salida no se duplica.
 */
async function entregar(
  lead: FilaLeadSe,
  numero: number,
  ahora: Date,
  deps: PasadaSecuenciaDeps,
  op: OpcionesSalidas,
  logger: Logger,
): Promise<void> {
  const codigo = codigoCorreoSe(numero);
  const clave = `secuencia:${lead.id}:${codigo}`;
  const comun = { clave, lead_id: lead.id, codigo };

  let carga: CorreoSecuencia;
  try {
    carga = armarSalidaSecuencia({ lead, numero, sitio: deps.sitio, secreto: deps.secreto });
  } catch {
    aLosLogs(logger, "secuencia_no_armada", comun);
    return;
  }

  const encolada = await encolarSalida(
    { destino: "correo", tipo: "secuencia", clave, carga: { ...carga }, leadId: lead.id },
    deps.supabase,
    op,
  );
  if (!encolada.ok) {
    aLosLogs(logger, "secuencia_no_encolada", { ...comun, status: encolada.status ?? null });
    return;
  }

  const marca = await pedirSupabase(
    `${deps.supabase.url}/rest/v1/leads?id=eq.${encodeURIComponent(lead.id)}`,
    "PATCH",
    deps.supabase,
    op,
    marcaDelEnvio(lead, numero, ahora),
  );
  if (!marca.ok) {
    aLosLogs(logger, "secuencia_no_marcada", { ...comun, status: marca.status ?? null });
    return;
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
}

/**
 * Guarda el interés que bajó solo con el tiempo (RN-20 · P2: lo aplica esta misma pasada, como la S1 lo hace en sus
 * transiciones). Si el PATCH falla, la pasada siguiente lo vuelve a intentar: el cálculo sale del mismo estado.
 */
async function guardarInteresDecaido(
  lead: FilaLeadSe,
  ahora: Date,
  deps: PasadaSecuenciaDeps,
  op: OpcionesSalidas,
  logger: Logger,
): Promise<void> {
  const interes = interesDecaidoSe(lead, ahora);
  if (!interes) return;
  const r = await pedirSupabase(
    `${deps.supabase.url}/rest/v1/leads?id=eq.${encodeURIComponent(lead.id)}`,
    "PATCH",
    deps.supabase,
    op,
    { interes },
  );
  if (!r.ok) aLosLogs(logger, "secuencia_interes_no_marcado", { lead_id: lead.id, status: r.status ?? null });
}

/**
 * Saca de la secuencia al lead que ya agendó o convirtió (RN-19) y avisa si lo hizo, para que esta pasada no le mande
 * ningún correo. El filtro de la URL repite la condición, así que dos pasadas seguidas no se pisan y, si el `PATCH`
 * falla, la pasada siguiente lo vuelve a intentar desde el mismo estado.
 */
async function aplicarTransicion(
  lead: FilaLeadSe,
  ahora: Date,
  deps: PasadaSecuenciaDeps,
  op: OpcionesSalidas,
  logger: Logger,
): Promise<boolean> {
  const cambios = transicionSe(lead, ahora);
  if (!cambios) return false;
  const r = await pedirSupabase(
    `${deps.supabase.url}/rest/v1/leads?id=eq.${encodeURIComponent(lead.id)}&correo_secuencia=eq.se&correo_estado=eq.activo`,
    "PATCH",
    deps.supabase,
    op,
    cambios,
  );
  if (!r.ok) aLosLogs(logger, "secuencia_salida_no_marcada", { lead_id: lead.id, status: r.status ?? null });
  return true;
}

/**
 * Una pasada de la secuencia: lee los leads de la oferta, decide qué correo le toca a cada uno y lo encola. Fuera del
 * horario hábil de Chile (RN-11) no hace nada. Nunca lanza: lo que falle queda en los logs y se reintenta.
 */
export async function pasadaSecuenciaEscritura(deps: PasadaSecuenciaDeps): Promise<void> {
  const logger = deps.logger ?? console;
  const ahora = deps.ahora ?? new Date();
  if (!enHorarioHabil(ahora)) return;

  const op: OpcionesSalidas = { fetchImpl: deps.fetchImpl, sleep: deps.sleep };
  let lectura = await pedirSupabase(urlLeads(deps.supabase, ahora), "GET", deps.supabase, op);
  // Spec RF-62 · INT-1 · Respuesta P1: el código puede llegar antes que la migración. Sin la columna
  // `lead_eventos.correo_secuencia` (42703) SE lee como antes de RF-62 y sigue enviando; nadie pudo volver todavía de
  // SE a `s3`, porque sin la migración la pasada de segmentos no escribe nada.
  if (!lectura.ok && lectura.codigo === COLUMNA_QUE_NO_EXISTE) {
    logger.log(JSON.stringify({ evento: "secuencia_sin_migracion" }));
    lectura = await pedirSupabase(urlLeads(deps.supabase, ahora, false), "GET", deps.supabase, op);
  }
  if (!lectura.ok) {
    aLosLogs(logger, "secuencia_supabase_fallido", { status: lectura.status ?? null, intentos: lectura.attempts });
    return;
  }

  for (const cruda of Array.isArray(lectura.datos) ? lectura.datos : []) {
    const fila = filaLeadSchema.safeParse(cruda);
    if (!fila.success) continue;
    // RN-19: la salida de la secuencia se aplica **antes** de elegir el correo; quien sale hoy no recibe ninguno.
    if (await aplicarTransicion(fila.data, ahora, deps, op, logger)) continue;
    // RN-20: el interés también baja solo con el tiempo, así que se revisa aunque hoy no le toque ningún correo.
    await guardarInteresDecaido(fila.data, ahora, deps, op, logger);
    const numero = siguienteCorreoSe(fila.data, ahora);
    if (numero === null) continue;
    await entregar(fila.data, numero, ahora, deps, op, logger);
  }
}

// ---------------------------------------------------------------------------------------------
// RN-20 · la medición por clic: cada evento de Brevo de un correo `se-e<n>` se mide en Supabase
// ---------------------------------------------------------------------------------------------

/** Los códigos de la secuencia SE; los pone `embudo-salidas` desde `salida.etiqueta` (S3). */
const CODIGO_SE = /^se-e[1-5]$/;

/** Los códigos de la S1 del Diagnóstico (RF-39 y, desde RF-61, por la misma cola). */
const CODIGO_S1 = /^s1-e[1-7]$/;

/** Los códigos de S2, los tres correos tras la cita (Spec RF-64 · RF-97). */
const CODIGO_S2 = /^s2-e[1-3]$/;

/**
 * Los códigos de S3 (RF-97): `s3-e<n>`, el de la Spec, el que arma RF-65 y, desde el 31-dic-2026, también el del
 * diseño §6.4 y §6.5. `s3-c<n>` y `s3-invita` eran los del diseño antes de esa fecha y se siguen midiendo: no llegó
 * a salir ninguno (nada de la campaña está en producción), pero quitarlos no gana nada y perdería los de antes.
 */
const CODIGO_S3 = /^s3-(?:e[1-9]\d*|c[1-9]\d*|invita)$/;

/** Los códigos de S4 (RF-97): `s4-e<n>`, el de la Spec, y `boletin-<aaaa-mm>`, el del diseño §6.6 que arma RF-66. */
const CODIGO_S4 = /^(?:s4-e[1-9]\d*|boletin-\d{4}-(?:0[1-9]|1[0-2]))$/;

/** Cada familia de códigos medidos con su secuencia; SE va primero, como antes de RF-97. */
const CODIGOS_MEDIDOS: ReadonlyArray<readonly [RegExp, SecuenciaMedida]> = [
  [CODIGO_SE, "se"],
  [CODIGO_S1, "s1"],
  [CODIGO_S2, "s2"],
  [CODIGO_S3, "s3"],
  [CODIGO_S4, "s4"],
];

/** Un evento de Brevo ya parseado: de todo lo que trae, aquí solo importa su etiqueta. */
export type EventoConEtiqueta = { tags?: unknown; tag?: unknown; [clave: string]: unknown };

/** La primera etiqueta del evento que calza con `patron`, o null. */
function codigoQueCalza(evento: EventoConEtiqueta, patron: RegExp): string | null {
  const candidatos: unknown[] = Array.isArray(evento.tags) ? [...evento.tags] : [];
  if (typeof evento.tag === "string") {
    const texto = evento.tag.trim();
    let lista: unknown = null;
    try {
      lista = JSON.parse(texto);
    } catch {
      lista = null;
    }
    if (Array.isArray(lista)) candidatos.push(...lista);
    else candidatos.push(texto);
  }
  const codigo = candidatos.find((c) => typeof c === "string" && patron.test(c.trim()));
  return typeof codigo === "string" ? codigo.trim() : null;
}

/**
 * El código `se-e<n>` del evento de Brevo, o null si no es de esta secuencia. Brevo manda la etiqueta en `tags` (lista)
 * o en `tag` (texto, a veces una lista en JSON): se miran las dos y se acepta solo un código de SE.
 */
export function codigoSeDelEvento(evento: EventoConEtiqueta): string | null {
  return codigoQueCalza(evento, CODIGO_SE);
}

/**
 * El código del correo de una secuencia medida en Supabase (`se-e<n>`, desde RF-61 `s1-e<n>` y, desde RF-97, los de
 * S2, S3 y S4), o null si el evento no trae ninguno: ese evento se acusa sin escribir (RF-36).
 */
export function codigoCorreoDelEvento(evento: EventoConEtiqueta): string | null {
  for (const [patron] of CODIGOS_MEDIDOS) {
    const codigo = codigoQueCalza(evento, patron);
    if (codigo) return codigo;
  }
  return null;
}

/** La secuencia de un código de correo (`boletin-*` es de `s4`); SE para lo demás, como antes de RF-97. */
const secuenciaDelCodigo = (codigo: string): SecuenciaMedida =>
  CODIGOS_MEDIDOS.find(([patron]) => patron.test(codigo))?.[1] ?? "se";

/** Evento de Brevo → `tipo` de `correo_eventos` (Spec §6.3); lo que no está aquí no se mide. */
function tipoDelEvento(evento: string): string | null {
  const tipo = tipoEventoBrevo(evento);
  if (!tipo) return null;
  // Brevo llama `spam` a la queja; en `correo_eventos` la columna la nombra `queja`.
  return tipo === "spam" ? "queja" : tipo;
}

/**
 * Interés que le queda a un lead de SE por el paso del tiempo (RN-12: `caliente` → `tibio` a los 7 días sin clic y
 * `tibio` → `frio` a los 30), o undefined si no cambia. Es la regla común de `motor.ts`.
 */
export function interesDecaidoSe(
  lead: { interes?: string | null; correo_ultimo_clic?: string | null },
  ahora: Date,
): "tibio" | "frio" | undefined {
  return interesDecaido(lead, ahora);
}

/** Origen del SaaS (S4): se compara el origen, porque la ruta, el token y los UTM son de la Tanda D (RF-54). */
const ORIGEN_SAAS = (() => {
  try {
    return new URL(SAAS_ESCRITURA_URL).origin;
  } catch {
    return "";
  }
})();

/** RN-20: un clic en la agenda o en el enlace del SaaS deja `caliente` de inmediato. */
function clicQueCalienta(enlace: string | undefined): boolean {
  if (!enlace) return false;
  if (enlace.includes("/agendar")) return true;
  try {
    return ORIGEN_SAAS !== "" && new URL(enlace).origin === ORIGEN_SAAS;
  } catch {
    return false;
  }
}

/** Lo que `lead_correo_por_email` devuelve de un lead; `enviado` queda fuera: lo escribe la pasada. */
const filaCorreoSchema = z.object({
  id: z.string().min(1),
  correo_ultimo_envio: z.string().nullable().optional(),
  correo_ultimo_clic: z.string().nullable().optional(),
  correo_clics: z.number().int().nullable().optional(),
  interes: z.string().nullable().optional(),
});

export interface MedirEventoSeDeps extends OpcionesSalidas {
  supabase: SupabaseConfig;
  /** Nombre del evento de Brevo: `click`, `opened`, `unique_opened`, `hard_bounce`, `spam` o `unsubscribed`. */
  evento: string;
  /** Código del correo de la secuencia (`se-e1` a `se-e5`, desde RF-61 `s1-e1` a `s1-e7` y, desde RF-97, S2 a S4). */
  codigo: string;
  email: string;
  fecha: Date;
  enlace?: string;
  logger?: Logger;
}

/** `ok: false` solo si Supabase no respondió: la ruta contesta 502 y Brevo reintenta. */
export type ResultadoMedicion = { ok: true } | { ok: false; status?: number; intentos: number };

/**
 * Mide un evento de un correo de SE (RN-20), desde RF-61 de la S1 (RF-36) y, desde RF-97, de S2, S3 y S4: deja su
 * fila en `correo_eventos` y, si el clic cuenta, actualiza los clics, el último clic y el interés del lead. Los
 * rebotes, las quejas y las bajas sacan de la secuencia (RN-19); la apertura de un correo que no es de SE deja además
 * `correo_ultima_apertura`, que es solo referencia y ninguna decisión lee (RN-12). El email viaja en el cuerpo de la
 * función RPC, nunca en una URL.
 */
export async function medirEventoSe(deps: MedirEventoSeDeps): Promise<ResultadoMedicion> {
  const logger = deps.logger ?? console;
  const op: OpcionesSalidas = { fetchImpl: deps.fetchImpl, sleep: deps.sleep };
  const tipo = tipoDelEvento(deps.evento);
  if (!tipo) return { ok: true };

  const lectura = await pedirSupabase(
    `${deps.supabase.url}/rest/v1/rpc/lead_correo_por_email`,
    "POST",
    deps.supabase,
    op,
    { p_email: deps.email },
    undefined,
    true,
  );
  if (!lectura.ok) return { ok: false, status: lectura.status, intentos: lectura.attempts };

  const filas = Array.isArray(lectura.datos) ? lectura.datos : [];
  const fila = filaCorreoSchema.safeParse(filas[0]);
  if (!fila.success) {
    // Un email que ya no está en `leads` se acusa sin escribir; queda el código, nunca el email ni el enlace.
    logger.log(JSON.stringify({ evento: "medicion_se_sin_lead", codigo: deps.codigo }));
    return { ok: true };
  }
  const lead = fila.data;

  // RN-12 · S2: el clic de un filtro de seguridad y el de la baja o la política no dejan rastro, igual que en la S1.
  const noCuenta = tipo === "clic" && clicNoCuenta(lead, deps.fecha, deps.enlace);
  if (noCuenta) return { ok: true };
  const secuencia = secuenciaDelCodigo(deps.codigo);

  const evento = await escribirEventoCorreo(deps.supabase, op, {
    leadId: lead.id,
    codigo: deps.codigo,
    tipo,
    enlace: deps.enlace,
    en: deps.fecha,
  });
  if (!evento.ok) return { ok: false, status: evento.status, intentos: evento.attempts };

  // RN-19: el rebote duro, la queja y la baja sacan al lead de la secuencia (las dos últimas, además, le retiran el
  // consentimiento de marketing). Va después de la fila del evento: si el `PATCH` falla, la ruta responde 502, Brevo
  // reintenta y a lo más se repite la fila, pero el consentimiento nunca se queda sin escribir.
  if (salidaSe(tipo)) {
    const salida = await aplicarSalidaSe({
      supabase: deps.supabase,
      leadId: lead.id,
      tipo,
      secuencia,
      fetchImpl: deps.fetchImpl,
      sleep: deps.sleep,
    });
    if (!salida.ok) return { ok: false, status: salida.status, intentos: salida.intentos };
    return { ok: true };
  }
  // RF-61 · Respuesta P2: la apertura de un correo de S1 (y, desde RF-97, de S2, S3 y S4) queda como referencia, para
  // la copia al CRM. La de SE, no.
  if (tipo === "apertura" && secuencia !== "se") {
    const apertura = await pedirSupabase(
      `${deps.supabase.url}/rest/v1/leads?id=eq.${encodeURIComponent(lead.id)}`,
      "PATCH",
      deps.supabase,
      op,
      { correo_ultima_apertura: deps.fecha.toISOString() },
    );
    if (!apertura.ok) return { ok: false, status: apertura.status, intentos: apertura.attempts };
    return { ok: true };
  }
  if (tipo !== "clic") return { ok: true };

  const clics = (lead.correo_clics ?? 0) + 1;
  const marca = await pedirSupabase(
    `${deps.supabase.url}/rest/v1/leads?id=eq.${encodeURIComponent(lead.id)}`,
    "PATCH",
    deps.supabase,
    op,
    {
      correo_clics: clics,
      correo_ultimo_clic: deps.fecha.toISOString(),
      interes: interesTrasClic(clics, clicQueCalienta(deps.enlace)),
    },
  );
  if (!marca.ok) return { ok: false, status: marca.status, intentos: marca.attempts };
  return { ok: true };
}

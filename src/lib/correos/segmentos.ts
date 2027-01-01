/**
 * El segmento de correo de cada lead del Diagnóstico (Spec RF-62 y RN-24 · §2.7): `s1`, `s2`, `s3`, `s4` o `ninguna`,
 * uno solo a la vez. La app lo decide con una regla pura (`segmentoDe`), calcula qué cambia en `leads.correo_*` al
 * pasar de uno a otro (`transicionSegmento`) y lo guarda en la misma pasada firmada de la cola de salida
 * (`pasadaSegmentos`, desde `manejarPendientesSalidas`), sin ruta nueva ni decisión en n8n (RN-15).
 *
 * La fila del historial (`lead_eventos`) y la copia al CRM no las escribe la app: las dejan los triggers
 * `leads_evento_cambio` y `leads_crm_cambio` de la migración de la campaña cuando cambia `correo_secuencia`.
 *
 * Nadie pierde su paso de S1: mientras la salida `importar_estado_s1` (RF-61) no esté `hecha`, esta pasada no escribe.
 * Nadie se queda sin avanzar (RN-16): si Supabase falla, la pasada lo deja en los logs (sin email ni nombre) y sigue.
 * Sin dependencias de Next.js: fetch, reloj y logger se inyectan para probarla sin red.
 */
import { z } from "zod";
import { TOTAL_CORREOS_S1 } from "@/content/email-s1";
import { TOTAL_CORREOS_SE } from "@/content/email-escritura";
import { aMs, codigoCorreoS1, paso, yaAgendo } from "@/lib/correos/motor";
import { ENTRADA_DESDE_MS, ENTRADA_HASTA_MS } from "@/lib/correos/secuencia-diagnostico";
import { COLUMNA_QUE_NO_EXISTE, ESTADOS_FUERA, ETAPAS_CONVERTIDAS } from "@/lib/correos/secuencia-escritura";
import { importacionS1Hecha, pedirSupabase, type OpcionesSalidas } from "@/lib/salidas";
import type { SupabaseConfig } from "@/lib/supabase";

type Logger = Pick<Console, "log" | "error">;

/** Los segmentos de correo del Diagnóstico (Spec RN-24). `ninguna` es quien no aceptó marketing. */
export const SEGMENTOS = ["s1", "s2", "s3", "s4", "ninguna"] as const;
export type Segmento = (typeof SEGMENTOS)[number];

// `ESTADOS_FUERA` (de ahí nadie vuelve, salvo la baja del Diagnóstico con la casilla marcada otra vez (RN-27,
// saleDeLaBaja); RN-19 · RN-14) y `ETAPAS_CONVERTIDAS` (ya convirtió: no vuelve a un segmento de marketing, RF-53)
// son las de SE (`secuencia-escritura.ts`): una sola lista para las dos reglas (FA-125).

/** Etapas con la demo por delante o recién hecha: SE todavía tiene correos para ellas (`se-e4`, `se-e5`). */
const ETAPAS_CON_DEMO: ReadonlySet<string> = new Set(["demo_agendada", "demo_hecha"]);

// ---------------------------------------------------------------------------------------------
// La fila que leen las dos reglas (como la devuelve PostgREST, sin email ni nombre)
// ---------------------------------------------------------------------------------------------

const filaSegmentoSchema = z.object({
  id: z.string().min(1),
  oferta: z.string().nullable().optional(),
  calificacion: z.string().nullable().optional(),
  consentimiento_marketing: z.boolean().nullable().optional(),
  /** La marca de asistencia (RF-63): ninguna de las dos reglas la usa. */
  asistio: z.boolean().nullable().optional(),
  etapa_venta: z.string().nullable().optional(),
  correo_secuencia: z.string().nullable().optional(),
  correo_estado: z.string().nullable().optional(),
  correo_paso: z.number().int().nullable().optional(),
  correo_agendo_desde: z.string().nullable().optional(),
  creado_en: z.string().nullable().optional(),
  citas: z
    .array(z.object({ estado: z.string().nullable().optional(), inicio: z.string().nullable().optional() }))
    .nullable()
    .optional(),
  lead_eventos: z.array(z.object({ correo_secuencia: z.string().nullable().optional() })).nullable().optional(),
});

/** Una fila de `leads` con lo que el segmento necesita. */
export type FilaSegmento = z.infer<typeof filaSegmentoSchema>;

/**
 * Lo que `transicionSegmento` puede cambiar en `leads`. `correo_estado: null` es la salida de la baja (Spec RN-27).
 */
export type CambioSegmento = Partial<{
  correo_secuencia: string;
  correo_estado: string | null;
  correo_agendo_desde: string;
}>;

// ---------------------------------------------------------------------------------------------
// La regla (pura)
// ---------------------------------------------------------------------------------------------

/** Cita `agendada` futura: con `inicio` nulo o posterior a `ahora` (Respuesta RN-24 · P2). */
const tieneCitaFutura = (lead: FilaSegmento, ahora: Date): boolean =>
  (lead.citas ?? []).some((c) => {
    if (c.estado !== "agendada") return false;
    if (c.inicio === null || c.inicio === undefined) return true;
    return aMs(c.inicio) > ahora.getTime();
  });

/** Canceló: al menos una cita `cancelada` y ninguna `agendada` ni `hecha`. */
const cancelo = (lead: FilaSegmento): boolean =>
  !yaAgendo(lead.citas) && (lead.citas ?? []).some((c) => c.estado === "cancelada");

/** Creado hace 7 días o menos (el borde de la ventana de RN-09). */
const dentroDeSieteDias = (lead: FilaSegmento, ahora: Date): boolean => {
  const creado = aMs(lead.creado_en);
  return !Number.isNaN(creado) && ahora.getTime() - creado <= ENTRADA_DESDE_MS;
};

/** Le quedan correos de S1: salió al agendar antes del último, o todavía no empezó y está en la ventana. */
function leQuedanCorreosS1(lead: FilaSegmento, ahora: Date): boolean {
  const estado = lead.correo_estado ?? null;
  if (estado === "agendo") {
    const enCurso = paso(lead.correo_paso);
    return enCurso >= 1 && enCurso <= TOTAL_CORREOS_S1 - 1 && lead.correo_agendo_desde === codigoCorreoS1(enCurso);
  }
  return estado === null && dentroDeSieteDias(lead, ahora);
}

/**
 * SE terminó (supuesto S4 de RF-62): `terminado`, sin haber convertido, y o recibió el último correo o no tiene la demo
 * por delante (quien llega a `demo_hecha` todavía recibe `se-e4` y `se-e5`).
 */
function seTermino(lead: FilaSegmento): boolean {
  const etapa = lead.etapa_venta ?? "";
  if (lead.correo_estado !== "terminado" || ETAPAS_CONVERTIDAS.has(etapa)) return false;
  return paso(lead.correo_paso) >= TOTAL_CORREOS_SE || !ETAPAS_CON_DEMO.has(etapa);
}

/** Estuvo en `s3` o `s4` antes de SE: una fila de `lead_eventos` con ese segmento (supuesto S5 de RF-62). */
const estuvoEnS3oS4 = (lead: FilaSegmento): boolean =>
  (lead.lead_eventos ?? []).some((e) => e.correo_secuencia === "s3" || e.correo_secuencia === "s4");

/**
 * Volvió a marcar la casilla tras darse de baja (Spec RN-27): todo camino que escribe `baja` deja también
 * `consentimiento_marketing = false`, así que `baja` con el consentimiento en true solo existe si la marcó otra vez
 * (en `/empezar` o en el alta del pie). Vale solo para la oferta `diagnostico`: SE sigue con sus reglas (RN-19).
 */
const saleDeLaBaja = (lead: FilaSegmento): boolean =>
  lead.oferta === "diagnostico" &&
  (lead.correo_secuencia ?? null) !== "se" &&
  lead.correo_estado === "baja" &&
  lead.consentimiento_marketing === true;

/**
 * El segmento del lead ahora, o null («no se toca»). Devuelve siempre un solo valor.
 *
 * Primero la excepción de SE (Spec RF-62 · Respuesta P2): quien está en SE no se toca mientras dure y, al terminarla,
 * vuelve a `s3` solo si venía de `s3` o `s4`. Después, la lista de precedencia de RN-24: gana la primera que calza.
 */
export function segmentoDe(lead: FilaSegmento, ahora: Date): Segmento | null {
  const secuencia = lead.correo_secuencia ?? null;
  const estado = lead.correo_estado ?? null;

  if (secuencia === "se") {
    if (!seTermino(lead)) return null;
    if (!estuvoEnS3oS4(lead)) return null;
    return lead.consentimiento_marketing === true ? "s3" : "ninguna";
  }

  // 1. Otra oferta: no se toca (también quien ya volvió de SE a `s3`).
  if (lead.oferta !== "diagnostico") return null;
  // 2. Sin consentimiento de marketing.
  if (lead.consentimiento_marketing !== true) return "ninguna";
  // 3. Nadie revive, salvo quien marcó otra vez la casilla tras darse de baja (Spec RN-27): sale de la baja y le toca
  // el segmento de ese mismo lead sin estado. `rebote`, `queja` y `convertido` siguen fuera aunque la marque.
  if (saleDeLaBaja(lead)) return segmentoDe({ ...lead, correo_estado: null }, ahora);
  if (estado !== null && ESTADOS_FUERA.has(estado)) return null;
  const futura = tieneCitaFutura(lead, ahora);
  // 4. Terminó S2: reagendó o pasa a S3.
  if (secuencia === "s2" && estado === "terminado") return futura ? "s2" : "s3";
  // 5. En S3 solo una cita futura lo saca (Respuesta RN-24 · P2).
  if (secuencia === "s3") return futura ? "s2" : "s3";
  // 6. Agendó (o ya tuvo su cita).
  if (yaAgendo(lead.citas)) return "s2";
  // 7 a 9. La calificación.
  if (lead.calificacion === "no_es_para_ti") return "s4";
  if (lead.calificacion === "no_es_momento") return "s3";
  if (lead.calificacion !== "califica") return null;
  // 10. Terminó S1 sin agendar.
  if (secuencia === "s1" && estado === "terminado") return "s3";
  // 11. Canceló y venía de S1 o S2 (Respuesta RN-24 · P3).
  if (cancelo(lead) && (secuencia === "s1" || secuencia === "s2")) return leQuedanCorreosS1(lead, ahora) ? "s1" : "s3";
  // 12. Sigue en S1.
  if (secuencia === "s1" && estado === "activo") return "s1";
  // 13 y 14. La ventana de RN-09.
  if (estado === null) {
    const creado = aMs(lead.creado_en);
    if (Number.isNaN(creado)) return null;
    const edad = ahora.getTime() - creado;
    if (edad < ENTRADA_HASTA_MS) return null;
    if (edad <= ENTRADA_DESDE_MS) return "s1";
  }
  // 15. Califica y no tiene cita ni S1 por delante (Respuesta RN-24 · P1, D9).
  return "s3";
}

/**
 * Solo los campos de `leads` que cambian al llevar al lead a su segmento, o null si no cambia nada (o si
 * `segmentoDe` es null). Nunca toca `correo_paso`: quien vuelve a S1 retoma en el mismo paso. Quien sale de la baja
 * (Spec RN-27) deja `correo_estado = null` y se trata como un lead sin estado; su calificación no se toca.
 */
export function transicionSegmento(lead: FilaSegmento, ahora: Date): CambioSegmento | null {
  const destino = segmentoDe(lead, ahora);
  if (destino === null) return null;
  const secuencia = lead.correo_secuencia ?? null;
  const estadoActual = lead.correo_estado ?? null;
  const sale = destino !== "ninguna" && saleDeLaBaja(lead);
  const estado = sale ? null : estadoActual;

  const propuesto: CambioSegmento = { correo_secuencia: destino };
  if (sale) propuesto.correo_estado = null; // RN-27
  if (destino === "ninguna") {
    if (estado === "activo") propuesto.correo_estado = "baja"; // RN-14
  } else if (destino === "s2") {
    if (estado !== null && estado !== "agendo") propuesto.correo_estado = "agendo";
    const enCurso = paso(lead.correo_paso);
    if (secuencia === "s1" && enCurso >= 1) propuesto.correo_agendo_desde = codigoCorreoS1(enCurso); // RN-14
  } else if (destino === "s1") {
    if (estado === "agendo") propuesto.correo_estado = "activo";
  }

  const actual: Record<keyof CambioSegmento, string | null> = {
    correo_secuencia: secuencia,
    correo_estado: estadoActual,
    correo_agendo_desde: lead.correo_agendo_desde ?? null,
  };
  const cambios: CambioSegmento = Object.fromEntries(
    (Object.keys(propuesto) as Array<keyof CambioSegmento>)
      .filter((clave) => propuesto[clave] !== actual[clave])
      .map((clave) => [clave, propuesto[clave]]),
  );
  return Object.keys(cambios).length > 0 ? cambios : null;
}

// ---------------------------------------------------------------------------------------------
// La pasada: corre dentro de POST /api/salidas/pendientes, después de la pasada `crm`
// ---------------------------------------------------------------------------------------------

/** Filas por lectura. La pasada lee página tras página hasta la última, así ningún lead queda fuera para siempre. */
export const PAGINA_SEGMENTOS = 1000;
/** Tope de páginas por pasada, solo de resguardo (20 000 leads). */
const MAX_PAGINAS = 20;
/**
 * `PATCH` por pasada. Un lead guardado deja de cambiar, así que la pasada siguiente sigue con los que faltan; el orden
 * por `creado_en.desc` atiende primero a los nuevos.
 */
export const MAX_CAMBIOS_POR_PASADA = 200;

const COLUMNAS = [
  "id",
  "oferta",
  "calificacion",
  "consentimiento_marketing",
  "etapa_venta",
  "correo_secuencia",
  "correo_estado",
  "correo_paso",
  "correo_agendo_desde",
  "creado_en",
].join(",");

/** Los leads del Diagnóstico y los que terminaron SE (pueden volver a `s3`), sin email ni nombre. */
function urlLeads(config: SupabaseConfig, pagina: number): string {
  const filtros = [
    `select=${COLUMNAS},citas(estado,inicio),lead_eventos(correo_secuencia)`,
    "or=(oferta.eq.diagnostico,and(correo_secuencia.eq.se,correo_estado.eq.terminado))",
    "order=creado_en.desc,id.asc",
    `limit=${PAGINA_SEGMENTOS}`,
    `offset=${pagina * PAGINA_SEGMENTOS}`,
  ].join("&");
  return `${config.url}/rest/v1/leads?${filtros}`;
}

export interface PasadaSegmentosDeps extends OpcionesSalidas {
  supabase: SupabaseConfig;
  ahora?: Date;
  logger?: Logger;
  /**
   * Si la salida `importar_estado_s1` ya está `hecha` (RF-61). `manejarPendientesSalidas` la mira una vez y la comparte
   * con la S1; sin este dato, la pasada hace la misma comprobación (`importacionS1Hecha`).
   */
  importacionS1Hecha?: boolean;
}

/** Lee todas las páginas; `null` si una lectura falló (ya quedó en los logs). */
async function leerLeads(
  config: SupabaseConfig,
  op: OpcionesSalidas,
  logger: Logger,
): Promise<FilaSegmento[] | null> {
  const filas: FilaSegmento[] = [];
  for (let pagina = 0; pagina < MAX_PAGINAS; pagina++) {
    const lectura = await pedirSupabase(urlLeads(config, pagina), "GET", config, op);
    if (!lectura.ok) {
      if (lectura.codigo === COLUMNA_QUE_NO_EXISTE) {
        logger.log(JSON.stringify({ evento: "segmentos_sin_migracion" }));
      } else {
        logger.error(
          JSON.stringify({ evento: "segmentos_supabase_fallido", status: lectura.status ?? null, intentos: lectura.attempts }),
        );
      }
      return null;
    }
    const datos = Array.isArray(lectura.datos) ? lectura.datos : [];
    for (const cruda of datos) {
      const fila = filaSegmentoSchema.safeParse(cruda);
      if (fila.success) filas.push(fila.data);
    }
    if (datos.length < PAGINA_SEGMENTOS) break;
  }
  return filas;
}

/**
 * Una pasada de segmentos: espera la copia del estado de S1, lee los leads y guarda en un solo `PATCH` por lead lo que
 * devuelve `transicionSegmento`. Nunca lanza; si un `PATCH` falla, sigue con los demás y la pasada siguiente reintenta.
 */
export async function pasadaSegmentos(deps: PasadaSegmentosDeps): Promise<void> {
  const logger = deps.logger ?? console;
  const ahora = deps.ahora ?? new Date();
  const op: OpcionesSalidas = { fetchImpl: deps.fetchImpl, sleep: deps.sleep };
  try {
    const importada = deps.importacionS1Hecha ?? (await importacionS1Hecha(deps.supabase, op, logger));
    if (!importada) {
      logger.log(JSON.stringify({ evento: "segmentos_esperando_importacion" }));
      return;
    }

    const filas = await leerLeads(deps.supabase, op, logger);
    if (filas === null) return;

    let cambios = 0;
    for (const lead of filas) {
      const cambio = transicionSegmento(lead, ahora);
      if (cambio === null) continue;
      if (cambios >= MAX_CAMBIOS_POR_PASADA) {
        logger.log(JSON.stringify({ evento: "segmentos_tope_por_pasada", tope: MAX_CAMBIOS_POR_PASADA }));
        return;
      }
      cambios += 1;
      const r = await pedirSupabase(
        `${deps.supabase.url}/rest/v1/leads?id=eq.${encodeURIComponent(lead.id)}`,
        "PATCH",
        deps.supabase,
        op,
        cambio,
      );
      if (!r.ok) {
        logger.error(JSON.stringify({ evento: "segmento_no_marcado", lead_id: lead.id, status: r.status ?? null }));
      }
    }
  } catch {
    // RN-16: la cola sigue aunque algo inesperado falle aquí; el lead se recalcula en la pasada siguiente.
    logger.error(JSON.stringify({ evento: "segmentos_supabase_fallido", status: null }));
  }
}

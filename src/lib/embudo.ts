/**
 * Recorrido del embudo por pasos (lógica pura, sin React): /empezar y, desde la Spec RF-46, /escritura/empezar.
 *
 * contacto → 4 preguntas → celular (solo quien califica, Spec RF-24) → agenda.
 * Quien es descartado va a su pantalla de descarte sin pasar por el celular.
 * Cada oferta trae su «flujo» (textos, preguntas, calificación y descarte); sin oferta, el del Diagnóstico de siempre.
 */
import { descarte, pasoAgenda, pasoContacto, preguntas, type Pregunta } from "@/content/landing";
import { calificar, pasoTrasPreguntas, type Resultado } from "@/lib/calificacion";
import type { Contacto, LeadInput, Oferta, Respuestas, RespuestasEscritura, Utm } from "@/lib/lead";
import { flujoEscritura } from "@/lib/ofertas/escritura";

export const PREGUNTAS = ["rol", "tamano", "proceso", "plazo"] as const;
export type ClavePregunta = (typeof PREGUNTAS)[number];

/** Pantallas con barra de progreso, en orden ("Paso n de 7"). */
export const SECUENCIA = ["contacto", ...PREGUNTAS, "celular", "agenda"] as const;
export type PasoSecuencia = (typeof SECUENCIA)[number];

export type PasoDescarte = Exclude<Resultado, "califica">;
export type Paso = PasoSecuencia | PasoDescarte;

/** Respuestas de las 4 preguntas de cualquier oferta, por `id` de pregunta. */
export type RespuestasFlujo = Partial<Record<string, string>>;

/** Props de `DiscardScreen`: sin `href`, el botón lleva al Instagram de iapro (Diagnóstico). */
export interface PantallaDescarte {
  readonly titulo: string;
  readonly texto: string;
  readonly boton: string;
  readonly href?: string;
}

/** Lo que cambia entre ofertas en el embudo por pasos (Spec RF-46). */
export interface FlujoOferta {
  /** Oferta que viaja en cada POST /api/lead del flujo (el Diagnóstico declara `diagnostico`, Spec RF-46). */
  readonly oferta?: Oferta;
  /** Sin encabezado propio, `Encabezado` muestra el del Diagnóstico. */
  readonly encabezado?: { readonly titulo: string; readonly texto: string };
  readonly etiquetaEmpresa: string;
  readonly preguntas: readonly Pregunta<string>[];
  calificar(respuestas: RespuestasFlujo): Resultado;
  readonly descarte: { readonly noEsParaTi: PantallaDescarte; readonly noEsMomento: PantallaDescarte };
  readonly agenda: {
    readonly titulo: string;
    readonly texto: string;
    /** Aviso de RF-07 cuando no hay enlace de Calendly; sin textos propios, los del Diagnóstico. */
    readonly sinConfigurarTitulo?: string;
    readonly sinConfigurarTexto?: string;
  };
}

/**
 * El Diagnóstico de /empezar: lo que ve la persona es idéntico a antes de RF-46. Declara `oferta: "diagnostico"` en
 * sus 4 llamadas a POST /api/lead para que la oferta más reciente mande en Supabase (decisión de Sergio, RF-46 · P1).
 */
export const flujoDiagnostico: FlujoOferta = {
  oferta: "diagnostico",
  etiquetaEmpresa: pasoContacto.campos.empresa.label,
  preguntas: PREGUNTAS.map((id) => preguntas[id]),
  calificar,
  descarte,
  agenda: { titulo: pasoAgenda.titulo, texto: pasoAgenda.texto },
};

/** Flujo de una oferta; sin oferta o con `diagnostico`, el del Diagnóstico. */
export function flujoDe(oferta: Oferta | undefined): FlujoOferta {
  return oferta === "escritura" ? flujoEscritura : flujoDiagnostico;
}

/** Pantallas con barra de progreso del flujo: contacto, sus 4 preguntas, celular y agenda. */
export function secuenciaDe(flujo: FlujoOferta): readonly string[] {
  return ["contacto", ...flujo.preguntas.map((p) => p.id), "celular", "agenda"];
}

/** Pantalla que sigue a la pregunta de plazo: el celular si califica; si no, su descarte. */
export function pasoTrasPlazo(resultado: Resultado): "celular" | PasoDescarte {
  return resultado === "califica" ? "celular" : resultado;
}

/**
 * Solo con oferta: sin ella el cuerpo no trae la clave `oferta` (Spec RF-42: se escribe solo si viene). Los flujos de
 * `Funnel` siempre la pasan (también el Diagnóstico); una llamada sin oferta sigue sin la clave.
 */
const conOferta = (oferta: Oferta | undefined) => (oferta === undefined ? {} : { oferta });

/** 1.ª llamada a POST /api/lead (Spec RF-15 y RF-23): el contacto ya validado, con su consentimiento y UTM. */
export function leadDelContacto(
  contacto: Pick<Contacto, "nombre" | "email" | "empresa" | "consentimientoMarketing">,
  fechaConsentimiento: string,
  utm: Utm | null,
  oferta?: Oferta,
): LeadInput {
  return {
    email: contacto.email,
    paso: "contacto",
    nombre: contacto.nombre,
    empresa: contacto.empresa,
    aceptaPrivacidad: true,
    consentimientoMarketing: contacto.consentimientoMarketing,
    fechaConsentimiento,
    calificacion: "pendiente",
    utm: utm ?? undefined,
    ...conOferta(oferta),
  };
}

/**
 * 2.ª llamada: las respuestas y la calificación. Quien califica queda en `agenda`; el descartado, en `preguntas` con
 * su motivo (Spec RN-17). Las respuestas de la oferta `escritura` van en `respuestasEscritura`, nunca en `respuestas`
 * (no llegan a HubSpot, Spec RF-42); el servidor las valida con zod.
 */
export function leadDeLasPreguntas(
  email: string,
  respuestas: RespuestasFlujo,
  calificacion: Resultado,
  oferta?: Oferta,
): LeadInput {
  const paso = pasoTrasPreguntas(calificacion);
  if (oferta === "escritura") {
    return { email, paso, respuestasEscritura: respuestas as RespuestasEscritura, calificacion, oferta };
  }
  return { email, paso, respuestas: respuestas as Respuestas, calificacion, ...conOferta(oferta) };
}

/**
 * 4.ª llamada a POST /api/lead (Spec RF-15 y RF-24): solo el email (llave del upsert),
 * el paso y el celular ya validado. No reenvía respuestas, calificación ni datos de contacto.
 */
export function leadDelCelular(
  email: string,
  telefono: string,
  oferta?: Oferta,
): { email: string; paso: "agenda"; telefono: string } & LeadInput {
  return { email, paso: "agenda", telefono, ...conOferta(oferta) };
}

/** Última llamada: la reserva confirmada en Calendly. */
export function leadDelAgendado(email: string, oferta?: Oferta): LeadInput {
  return { email, paso: "agendado", calificacion: "califica", ...conOferta(oferta) };
}

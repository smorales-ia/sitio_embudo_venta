/**
 * Modelo del lead compartido por el navegador y el servidor.
 * Los valores de los enums son los valores internos de las propiedades de HubSpot
 * (ver docs/decisiones-equipo.md, "Propiedades de HubSpot").
 */
import { z } from "zod";
import { pasoCelular, pasoContacto } from "@/content/landing";

export const ROLES = ["dueno", "gerente", "empleado", "estudiante"] as const;
export const TAMANOS = ["1", "2-10", "11-50", "51-200", "200+"] as const;
export const PROCESOS = ["atencion", "documentos", "datos", "ventas", "contenido", "otro"] as const;
export const PLAZOS = ["este_mes", "1-3_meses", "3-6_meses", "explorando"] as const;
export const CALIFICACIONES = ["pendiente", "califica", "no_es_para_ti", "no_es_momento"] as const;
export const PASOS = ["contacto", "preguntas", "agenda", "agendado"] as const;

export type Rol = (typeof ROLES)[number];
export type Tamano = (typeof TAMANOS)[number];
export type Proceso = (typeof PROCESOS)[number];
export type Plazo = (typeof PLAZOS)[number];
export type Calificacion = (typeof CALIFICACIONES)[number];
export type PasoEmbudo = (typeof PASOS)[number];

/** Oferta del embudo (Spec RF-42): el Diagnóstico de siempre o «Escritura en un clic» (Spec §6). */
export const OFERTAS = ["diagnostico", "escritura"] as const;

/**
 * Valores internos de las 4 preguntas de la oferta escritura
 * (docs/embudo-escritura/01-diseno-construccion.md §12.3). Solo van a Supabase:
 * HubSpot no tiene propiedades ni opciones para ellas (Spec §6.1, D3).
 */
export const ROLES_ESCRITURA = ["titular", "abogado", "procurador", "otro"] as const;
export const OPERACIONES_ESCRITURA = ["1-5", "6-15", "16-40", "41+", "ninguna"] as const;
export const MUTUARIAS_ESCRITURA = ["si", "a_veces", "no"] as const;
export const PLAZOS_ESCRITURA = ["este_mes", "1-3_meses", "explorando"] as const;

export type Oferta = (typeof OFERTAS)[number];
export type RolEscritura = (typeof ROLES_ESCRITURA)[number];
export type OperacionesEscritura = (typeof OPERACIONES_ESCRITURA)[number];
export type MutuariasEscritura = (typeof MUTUARIAS_ESCRITURA)[number];
export type PlazoEscritura = (typeof PLAZOS_ESCRITURA)[number];

/** Nombre del campo trampa (honeypot). */
export const HONEYPOT_FIELD = "website";

const errores = pasoContacto.errores;

/** Deja solo dígitos y un "+" inicial. Si no trae código de país, asume Chile (+56). */
export function normalizarTelefono(valor: string): string {
  const limpio = valor.trim().replace(/[^\d+]/g, "");
  const conMas = limpio.startsWith("+") ? "+" + limpio.slice(1).replace(/\+/g, "") : limpio.replace(/\+/g, "");
  if (conMas === "" || conMas === "+") return "";
  if (conMas.startsWith("+")) return conMas;
  if (conMas.startsWith("56") && conMas.length >= 11) return "+" + conMas;
  return "+56" + conMas;
}

const texto = (max: number, mensaje: string) => z.string().trim().min(1, mensaje).max(max, mensaje);

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email(errores.email).max(254, errores.email));

export const telefonoSchema = z
  .string()
  .transform(normalizarTelefono)
  .pipe(z.string().regex(/^\+\d{8,15}$/, pasoCelular.error));

/** Validación del paso 1 en el navegador (mensajes en español por campo). Sin teléfono (Spec RF-23). */
export const contactoSchema = z.object({
  nombre: texto(100, errores.nombre),
  email: emailSchema,
  empresa: texto(150, errores.empresa),
  aceptaPrivacidad: z.literal(true, errores.privacidad),
  consentimientoMarketing: z.boolean(),
});

export type ContactoInput = z.input<typeof contactoSchema>;
export type Contacto = z.output<typeof contactoSchema>;

const utmValor = z.string().trim().min(1).max(200);

export const utmSchema = z.object({
  source: utmValor.optional(),
  medium: utmValor.optional(),
  campaign: utmValor.optional(),
  content: utmValor.optional(),
});

export type Utm = z.infer<typeof utmSchema>;

export const respuestasSchema = z.object({
  rol: z.enum(ROLES).optional(),
  tamano: z.enum(TAMANOS).optional(),
  proceso: z.enum(PROCESOS).optional(),
  plazo: z.enum(PLAZOS).optional(),
});

export type Respuestas = z.infer<typeof respuestasSchema>;

/** Respuestas de la oferta escritura (Spec RF-42). Viajan aparte de `respuestas` para no llegar nunca a HubSpot. */
export const respuestasEscrituraSchema = z.object({
  rol: z.enum(ROLES_ESCRITURA).optional(),
  operaciones: z.enum(OPERACIONES_ESCRITURA).optional(),
  mutuarias: z.enum(MUTUARIAS_ESCRITURA).optional(),
  plazo: z.enum(PLAZOS_ESCRITURA).optional(),
});

export type RespuestasEscritura = z.infer<typeof respuestasEscrituraSchema>;

/**
 * Segmento con que entra el alta del boletín desde el pie del sitio (Spec RF-66): solo `s4`. Un cuerpo que lo trae es
 * un alta del boletín y no un paso del embudo.
 */
export const SECUENCIA_BOLETIN = "s4";

/** Lo que el alta del boletín no guarda aunque venga (Spec RF-66: sin teléfono ni preguntas). */
const DESCARTES_BOLETIN = ["nombre", "telefono", "empresa", "respuestas", "respuestasEscritura", "oferta"] as const;

/**
 * Cuerpo de POST /api/lead. Se llama hasta 4 veces (contacto, preguntas,
 * agenda con el celular y agendado; Spec RF-15) y siempre trae el email,
 * que es la llave del upsert en HubSpot. El resto de los campos son opcionales
 * y solo se envían a HubSpot los que vienen.
 *
 * Con `correoSecuencia: "s4"` es el alta del boletín del pie (Spec RF-66): exige el paso de contacto, la privacidad
 * (RN-05), la casilla de marketing y `calificacion = no_es_para_ti`, y descarta nombre, empresa, teléfono, respuestas
 * y oferta. Sin `correoSecuencia` el cuerpo se valida y se guarda igual que antes.
 */
export const leadSchema = z
  .object({
    email: emailSchema,
    paso: z.enum(PASOS),
    nombre: texto(100, errores.nombre).optional(),
    telefono: telefonoSchema.optional(),
    empresa: texto(150, errores.empresa).optional(),
    aceptaPrivacidad: z.boolean().optional(),
    consentimientoMarketing: z.boolean().optional(),
    fechaConsentimiento: z.iso.datetime({ offset: true }).optional(),
    respuestas: respuestasSchema.optional(),
    calificacion: z.enum(CALIFICACIONES).optional(),
    utm: utmSchema.optional(),
    // Opcional y sin valor por defecto: sin `oferta` la fila de Supabase queda como hoy (default `diagnostico`).
    oferta: z.enum(OFERTAS).optional(),
    respuestasEscritura: respuestasEscrituraSchema.optional(),
    correoSecuencia: z.literal(SECUENCIA_BOLETIN).optional(),
  })
  .superRefine((lead, ctx) => {
    // Sin aceptar la política de privacidad no guardamos datos de contacto.
    if (lead.paso === "contacto" && lead.aceptaPrivacidad !== true) {
      ctx.addIssue({ code: "custom", path: ["aceptaPrivacidad"], message: errores.privacidad });
    }
    if (lead.correoSecuencia === undefined) return;
    // El alta del boletín (Spec RF-66): sin las dos casillas no se guarda nada (RN-05, RN-27).
    if (lead.paso !== "contacto") {
      ctx.addIssue({ code: "custom", path: ["paso"], message: errores.resumen });
    }
    if (lead.consentimientoMarketing !== true) {
      ctx.addIssue({ code: "custom", path: ["consentimientoMarketing"], message: errores.resumen });
    }
    if (lead.calificacion !== "no_es_para_ti") {
      ctx.addIssue({ code: "custom", path: ["calificacion"], message: errores.resumen });
    }
  })
  .transform((lead): typeof lead => {
    if (lead.correoSecuencia !== undefined) {
      const alta = { ...lead };
      for (const clave of DESCARTES_BOLETIN) delete alta[clave];
      return alta;
    }
    // Las respuestas de la oferta escritura solo cuentan con `oferta: "escritura"`; si no, se ignoran
    // como cualquier campo desconocido y el cuerpo del Diagnóstico se guarda igual que antes.
    if (lead.oferta === "escritura" || lead.respuestasEscritura === undefined) return lead;
    const resto = { ...lead };
    delete resto.respuestasEscritura;
    return resto;
  });

export type LeadInput = z.input<typeof leadSchema>;
export type Lead = z.output<typeof leadSchema>;

/** Convierte los issues de zod en { campo: mensaje } (primer mensaje por campo). */
export function erroresPorCampo(error: z.ZodError): Record<string, string> {
  const resultado: Record<string, string> = {};
  for (const issue of error.issues) {
    const campo = issue.path.join(".") || "_";
    if (!(campo in resultado)) resultado[campo] = issue.message;
  }
  return resultado;
}

/** True si el campo trampa viene con algo escrito. */
export function honeypotLleno(cuerpo: unknown): boolean {
  if (typeof cuerpo !== "object" || cuerpo === null) return false;
  const valor = (cuerpo as Record<string, unknown>)[HONEYPOT_FIELD];
  return typeof valor === "string" ? valor.trim().length > 0 : valor != null && valor !== false;
}

/** Estado del formulario del paso 1 en el navegador (antes de validar). */
export interface ContactoForm {
  nombre: string;
  email: string;
  empresa: string;
  aceptaPrivacidad: boolean;
  consentimientoMarketing: boolean;
}

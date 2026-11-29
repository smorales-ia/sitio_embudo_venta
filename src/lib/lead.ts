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

/**
 * Cuerpo de POST /api/lead. Se llama hasta 4 veces (contacto, preguntas,
 * agenda con el celular y agendado; Spec RF-15) y siempre trae el email,
 * que es la llave del upsert en HubSpot. El resto de los campos son opcionales
 * y solo se envían a HubSpot los que vienen.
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
  })
  .superRefine((lead, ctx) => {
    // Sin aceptar la política de privacidad no guardamos datos de contacto.
    if (lead.paso === "contacto" && lead.aceptaPrivacidad !== true) {
      ctx.addIssue({ code: "custom", path: ["aceptaPrivacidad"], message: errores.privacidad });
    }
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

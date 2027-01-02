/**
 * Alta del boletín mensual desde el pie del sitio (Spec RF-66): el email y las dos casillas, la de privacidad
 * obligatoria (RN-05) y la de marketing, también obligatoria aquí porque es lo único que se pide (RN-27). Guarda por
 * `POST /api/lead` con `calificacion = no_es_para_ti` y `correoSecuencia = s4`, sin preguntas ni teléfono. Corre en el
 * navegador: los mensajes de error son los de `/empezar` (`pasoContacto` de `landing.ts`).
 */
import { z } from "zod";
import { pasoContacto } from "@/content/landing";
import { enviarLead } from "@/lib/enviarLead";
import { emailSchema, erroresPorCampo, SECUENCIA_BOLETIN, type LeadInput } from "@/lib/lead";

const errores = pasoContacto.errores;

/** Validación del formulario del pie. Sin la casilla de marketing se muestra el resumen de `/empezar` (supuesto S6). */
export const boletinSchema = z.object({
  email: emailSchema,
  aceptaPrivacidad: z.literal(true, errores.privacidad),
  consentimientoMarketing: z.literal(true, errores.resumen),
});

/** Lo que la persona marcó y escribió, antes de validar. */
export interface BoletinForm {
  email: string;
  aceptaPrivacidad: boolean;
  consentimientoMarketing: boolean;
}

export type Boletin = z.output<typeof boletinSchema>;

/** El cuerpo de `POST /api/lead` del alta del boletín, con la fecha del consentimiento (Spec RF-22). */
export function leadDelBoletin(boletin: Boletin, fechaConsentimiento: string): LeadInput {
  return {
    email: boletin.email,
    paso: "contacto",
    aceptaPrivacidad: true,
    consentimientoMarketing: true,
    fechaConsentimiento,
    calificacion: "no_es_para_ti",
    correoSecuencia: SECUENCIA_BOLETIN,
  };
}

export type EstadoBoletin = "inicial" | "enviando" | "listo";

export interface ResultadoBoletin {
  estado: "inicial" | "listo";
  errores?: Record<string, string>;
}

/**
 * Valida y envía el alta. Con errores no envía nada y devuelve los mensajes por campo. Si la red falla, la persona ve
 * «Listo…» igual, como en el formulario del embudo (`enviarLead` nunca lanza; supuesto S3).
 */
export async function suscribirBoletin(
  formulario: BoletinForm,
  trampa: string,
  enviar: (lead: LeadInput, trampa?: string) => Promise<void> = enviarLead,
): Promise<ResultadoBoletin> {
  const r = boletinSchema.safeParse(formulario);
  if (!r.success) return { estado: "inicial", errores: erroresPorCampo(r.error) };
  try {
    await enviar(leadDelBoletin(r.data, new Date().toISOString()), trampa);
  } catch {
    // Igual que en el embudo: lo que falle del lado del servidor queda en sus logs y la persona sigue.
  }
  return { estado: "listo" };
}

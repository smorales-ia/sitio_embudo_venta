/**
 * Respuestas automáticas en Instagram y Facebook (Spec RF-59).
 * Fuente literal: docs/embudo-escritura/01-diseno-construccion.md §12.8. Un texto se cambia allá y aquí, nunca solo aquí.
 * `{enlace}` y `{publicación}` quedan sin reemplazar: los completa `src/lib/social.ts` (o la tanda que avise de LinkedIn).
 */
export const social = {
  /** Respuesta pública a un comentario con la palabra clave en una publicación nuestra. */
  comentarioPublico:
    "Te lo mandé por mensaje directo. Ahí está el enlace para ver cómo funciona y agendar la demo.",
  /** Mensaje directo a quien comentó la palabra clave. */
  mensajeTrasComentario:
    "Hola. Este es el enlace para ver Escritura en un clic con tu propia operación: {enlace}. Puedes agendar una demo de 30 minutos o probarlo gratis 14 días sin tarjeta.",
  /** Respuesta a un mensaje directo que llega sin comentario previo. */
  mensajeEspontaneo:
    "Hola. Gracias por escribir. Escritura en un clic lee la ODE, la hoja resumen y la resolución y deja la escritura en Word con tu propia matriz, en menos de 5 minutos. Aquí puedes verlo y agendar una demo: {enlace}. Tres respuestas rápidas: la IA no redacta, solo lee y tú apruebas · tu matriz se sube en Word · la prueba es gratis 14 días, sin tarjeta.",
  /** Asunto del aviso al dueño por un comentario en LinkedIn (TBD-18: sin canal todavía). */
  asuntoAvisoLinkedin: "Comentario en LinkedIn · {publicación}",
} as const;

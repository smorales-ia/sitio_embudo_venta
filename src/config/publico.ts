/**
 * Valores públicos del embudo (no son secretos: terminan en el HTML).
 * Viven en el repo para no tener que configurarlos en Railway.
 * Una variable NEXT_PUBLIC_* con valor tiene prioridad sobre estos.
 */
export const publico = {
  /** Pixel "iapro-embudo" del negocio iapro.cl en Meta. */
  metaPixelId: "1647056123539279",
  /** Enlace del evento "Diagnóstico Gratuito iapro". Vacío = agenda en configuración. */
  calendlyUrl: "https://calendly.com/sergio-morales-iapro/30min",
  /** ID de YouTube (11 caracteres) del video de /gracias. Vacío = sin video. */
  videoGraciasYoutubeId: "",
} as const;

export function valorPublico(env: string | undefined, porDefecto: string): string | undefined {
  return env?.trim() || porDefecto.trim() || undefined;
}

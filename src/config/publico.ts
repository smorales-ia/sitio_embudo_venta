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
  /**
   * Enlace del evento de la demo de la oferta (Spec RF-47). Vacío = agenda de la oferta en configuración.
   * NEXT_PUBLIC_CALENDLY_URL_ESCRITURA tiene prioridad. Nunca cae al enlace del Diagnóstico: lo que apunta hoy al
   * mismo evento es esta decisión de producto, no un respaldo del código.
   *
   * Hoy las dos ofertas comparten el evento "Reunión con iapro - 30 min" (de ahí su nombre y su descripción
   * genéricos, sin nombrar el Diagnóstico): el plan gratuito de Calendly deja un solo tipo de evento encendido.
   * Cuál es la oferta lo sabe la app por el lead en Supabase, no Calendly, así que los avisos y los recordatorios
   * siguen siendo los de cada oferta. Con un plan pago, acá va el enlace del evento propio de la demo.
   */
  calendlyUrlEscritura: "https://calendly.com/sergio-morales-iapro/30min",
  /** ID de YouTube (11 caracteres) del video de /gracias. Vacío = sin video. */
  videoGraciasYoutubeId: "",
  /**
   * ID de YouTube (11 caracteres) del video «Cómo funciona» de /escritura/gracias (Spec RF-49). Vacío = sin la
   * sección del video. NEXT_PUBLIC_VIDEO_COMO_FUNCIONA_YOUTUBE_ID tiene prioridad.
   */
  videoComoFuncionaYoutubeId: "",
  /**
   * ID de YouTube (11 caracteres) del video «Cómo hacer una escritura, de principio a fin» de /escritura/videos
   * (Spec RF-56; allá también va el de «Cómo funciona»). Vacío = sin esa tarjeta.
   * NEXT_PUBLIC_VIDEO_COMO_HACER_ESCRITURA_YOUTUBE_ID tiene prioridad.
   */
  videoComoHacerEscrituraYoutubeId: "",
  /** ID de YouTube (11 caracteres) del video demo de /documentos. Vacío = sin la sección del video. */
  videoDocumentosYoutubeId: "",
  /**
   * Dirección pública del sitio para los enlaces de los correos (sin «/» final).
   * Vacío = el dominio que Railway le da al ambiente (`RAILWAY_PUBLIC_DOMAIN`).
   * Se llena cuando el dominio propio apunte a la app.
   */
  sitioUrl: "",
  /**
   * Dirección del SaaS «Escritura en un clic» (sin «/» final): destino de «Probar gratis 14 días» y de
   * «Ver planes y precios» (Spec RF-45 y RF-54). NEXT_PUBLIC_SAAS_ESCRITURA_URL tiene prioridad.
   */
  saasEscrituraUrl: "https://juridico.iapro.cl",
} as const;

/** Dirección pública del sitio, sin «/» final; undefined si no hay ninguna configurada. */
export function urlSitio(env: Record<string, string | undefined> = process.env): string | undefined {
  const propia = env.SITIO_URL?.trim() || publico.sitioUrl.trim();
  if (propia) return propia.replace(/\/+$/, "");
  const railway = env.RAILWAY_PUBLIC_DOMAIN?.trim();
  return railway ? `https://${railway}` : undefined;
}

export function valorPublico(env: string | undefined, porDefecto: string): string | undefined {
  return env?.trim() || porDefecto.trim() || undefined;
}

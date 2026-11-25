/**
 * Meta Pixel. Se carga solo con consentimiento y si existe NEXT_PUBLIC_META_PIXEL_ID.
 * Sin consentimiento o sin ID, ninguna función envía nada.
 */
import { getConsent } from "@/lib/consent";
import { publico, valorPublico } from "@/config/publico";

export const PIXEL_ID = valorPublico(process.env.NEXT_PUBLIC_META_PIXEL_ID, publico.metaPixelId);

export type PixelEvent = "PageView" | "Lead" | "Schedule";

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: Fbq;
  loaded: boolean;
  version: string;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

let inicializado = false;
let ultimaRutaConPageView: string | null = null;

export function pixelHabilitado(): boolean {
  return Boolean(PIXEL_ID) && getConsent() === "accepted";
}

/** Inserta el script oficial de Meta e inicializa el Pixel (una sola vez). */
export function initPixel(): boolean {
  if (!pixelHabilitado() || typeof window === "undefined") return false;
  if (inicializado) {
    window.fbq?.("consent", "grant");
    return true;
  }

  if (!window.fbq) {
    const fbq = function (...args: unknown[]) {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue.push(args);
    } as Fbq;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.queue = [];
    window.fbq = fbq;
    window._fbq = fbq;

    const script = document.createElement("script");
    script.async = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(script);
  }

  window.fbq("init", PIXEL_ID);
  inicializado = true;
  return true;
}

/** Envía un evento estándar solo si hay consentimiento, ID y el Pixel está cargado. */
export function trackPixel(evento: PixelEvent): void {
  if (!pixelHabilitado() || !inicializado || !window.fbq) return;
  window.fbq("track", evento);
}

/** PageView una vez por ruta (evita duplicados por re-render). */
export function trackPageView(ruta: string): void {
  if (!pixelHabilitado() || !inicializado) return;
  if (ultimaRutaConPageView === ruta) return;
  ultimaRutaConPageView = ruta;
  trackPixel("PageView");
}

/** Si la persona rechaza después de aceptar, el Pixel deja de enviar datos. */
export function revokePixel(): void {
  ultimaRutaConPageView = null;
  if (inicializado && typeof window !== "undefined") window.fbq?.("consent", "revoke");
}

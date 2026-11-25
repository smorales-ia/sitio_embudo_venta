/**
 * Consentimiento de cookies de medición. La elección se guarda en una cookie propia
 * (necesaria) y se expone como un store externo para React (useSyncExternalStore).
 */
export const CONSENT_COOKIE = "iapro_consent";
export const CONSENT_MAX_AGE_S = 180 * 24 * 60 * 60; // 6 meses

export type Consent = "accepted" | "rejected";

/** Lee la elección desde un string de cookies (document.cookie). */
export function parseConsent(cookieHeader: string): Consent | null {
  for (const parte of cookieHeader.split(";")) {
    const [nombre, ...resto] = parte.trim().split("=");
    if (nombre === CONSENT_COOKIE) {
      const valor = resto.join("=");
      return valor === "accepted" || valor === "rejected" ? valor : null;
    }
  }
  return null;
}

export function serializeConsent(valor: Consent, secure: boolean): string {
  return `${CONSENT_COOKIE}=${valor}; Max-Age=${CONSENT_MAX_AGE_S}; Path=/; SameSite=Lax${secure ? "; Secure" : ""}`;
}

// --- Store para el navegador ---------------------------------------------------

const listeners = new Set<() => void>();
let bannerReabierto = false;

function emit() {
  for (const l of listeners) l();
}

export function subscribeConsent(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getConsent(): Consent | null {
  if (typeof document === "undefined") return null;
  return parseConsent(document.cookie);
}

export function setConsent(valor: Consent): void {
  document.cookie = serializeConsent(valor, window.location.protocol === "https:");
  bannerReabierto = false;
  emit();
}

/** El banner se muestra si no hay elección guardada o si la persona lo reabrió. */
export function isBannerOpen(): boolean {
  return bannerReabierto || getConsent() === null;
}

export function reopenBanner(): void {
  bannerReabierto = true;
  emit();
}

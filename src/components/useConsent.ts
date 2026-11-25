"use client";

import { useSyncExternalStore } from "react";
import { getConsent, isBannerOpen, subscribeConsent, type Consent } from "@/lib/consent";

/** Elección de cookies actual (null en el servidor o si no ha elegido). */
export function useConsent(): Consent | null {
  return useSyncExternalStore(subscribeConsent, getConsent, () => null);
}

/** Si el banner debe verse. En el servidor es false para no parpadear al hidratar. */
export function useBannerOpen(): boolean {
  return useSyncExternalStore(subscribeConsent, isBannerOpen, () => false);
}

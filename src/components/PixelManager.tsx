"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { initPixel, revokePixel, trackPageView } from "@/lib/pixel";
import { useConsent } from "@/components/useConsent";

/** Carga el Meta Pixel solo tras aceptar cookies y envía PageView por ruta. */
export function PixelManager() {
  const consent = useConsent();
  const pathname = usePathname();

  useEffect(() => {
    if (consent === "accepted") {
      if (initPixel()) trackPageView(pathname);
    } else if (consent === "rejected") {
      revokePixel();
    }
  }, [consent, pathname]);

  return null;
}

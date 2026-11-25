"use client";

import Link from "next/link";
import { cookies } from "@/content/landing";
import { setConsent } from "@/lib/consent";
import { useBannerOpen } from "@/components/useConsent";

/** Banner de consentimiento: "Aceptar" y "Rechazar" con el mismo peso visual. */
export function CookieBanner() {
  const abierto = useBannerOpen();
  if (!abierto) return null;

  const boton =
    "min-h-11 flex-1 cursor-pointer rounded-brand border-2 border-primary bg-surface px-4 py-2 font-semibold text-primary hover:bg-primary-soft";

  return (
    <section
      aria-label={cookies.regionLabel}
      className="sticky bottom-0 z-40 border-t border-line bg-surface px-4 py-4 shadow-[0_-4px_16px_rgba(28,26,46,0.08)]"
    >
      <div className="mx-auto flex max-w-xl flex-col gap-3 sm:flex-row sm:items-center">
        <p className="text-sm text-ink sm:flex-1">
          {cookies.texto}{" "}
          <Link href="/legal/cookies" className="font-medium text-primary underline underline-offset-2">
            {cookies.link}
          </Link>
        </p>
        <div className="flex gap-3">
          <button type="button" className={boton} onClick={() => setConsent("rejected")}>
            {cookies.rechazar}
          </button>
          <button type="button" className={boton} onClick={() => setConsent("accepted")}>
            {cookies.aceptar}
          </button>
        </div>
      </div>
    </section>
  );
}

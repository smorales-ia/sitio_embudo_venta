"use client";

import { pie } from "@/content/landing";
import { reopenBanner } from "@/lib/consent";

export function CookieSettingsButton({
  className = "cursor-pointer underline-offset-2 hover:text-primary hover:underline",
}: {
  className?: string;
}) {
  return (
    <button type="button" onClick={reopenBanner} className={className}>
      {pie.configurarCookies}
    </button>
  );
}

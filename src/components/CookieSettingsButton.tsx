"use client";

import { pie } from "@/content/landing";
import { reopenBanner } from "@/lib/consent";

export function CookieSettingsButton() {
  return (
    <button
      type="button"
      onClick={reopenBanner}
      className="cursor-pointer underline-offset-2 hover:text-primary hover:underline"
    >
      {pie.configurarCookies}
    </button>
  );
}

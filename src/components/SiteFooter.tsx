import Link from "next/link";
import { pie } from "@/content/landing";
import { CookieSettingsButton } from "@/components/CookieSettingsButton";

const separador = (
  <span aria-hidden="true" className="text-line-strong">
    ·
  </span>
);

export function SiteFooter() {
  return (
    <footer className="px-4 py-8 text-sm text-muted">
      <div className="mx-auto flex max-w-xl flex-wrap items-center justify-center gap-x-2 gap-y-1">
        <span>{pie.copyright}</span>
        {separador}
        <Link href="/legal/privacidad" className="underline-offset-2 hover:text-primary hover:underline">
          {pie.privacidad}
        </Link>
        {separador}
        <Link href="/legal/cookies" className="underline-offset-2 hover:text-primary hover:underline">
          {pie.cookies}
        </Link>
        {separador}
        <CookieSettingsButton />
      </div>
    </footer>
  );
}

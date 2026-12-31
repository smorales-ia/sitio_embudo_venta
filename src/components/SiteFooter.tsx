"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { pie } from "@/content/landing";
import { menuSitio, pieSitio } from "@/content/sitio";
import { BoletinPie } from "@/components/BoletinPie";
import { CookieSettingsButton } from "@/components/CookieSettingsButton";
import { esRutaDelSitio } from "@/lib/sitio";

const separador = (
  <span aria-hidden="true" className="text-line-strong">
    ·
  </span>
);

const enlaceLegal = "underline-offset-2 hover:underline";

/**
 * Footer. En el sitio, el del copy v3 §2.10 con el boletín mensual (Spec RF-66) y sin Términos; en el embudo, solo los
 * legales.
 */
export function SiteFooter() {
  const pathname = usePathname();

  if (esRutaDelSitio(pathname)) {
    return (
      <footer id="contacto" className="fondo-oscuro bg-primary px-4 py-10 text-sm text-white">
        <div className="mx-auto mb-10 max-w-5xl border-b border-white/20 pb-10 text-base">
          <div className="max-w-xl">
            <BoletinPie />
          </div>
        </div>
        <div className="mx-auto grid max-w-5xl gap-8 sm:grid-cols-2">
          <div>
            <p className="text-xl font-extrabold">{pieSitio.marca}</p>
            <p className="mt-1 text-white/90">{pieSitio.lema}</p>
            <ul className="mt-4 flex flex-col gap-2">
              {pieSitio.contacto.map((c) => (
                <li key={c.etiqueta}>
                  <span className="text-white/80">{c.etiqueta}</span>{" "}
                  <a
                    href={c.href}
                    {...(c.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="font-semibold underline-offset-2 hover:underline"
                  >
                    {c.texto}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <nav>
            <ul className="flex flex-col">
              {menuSitio.items.map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="inline-flex min-h-11 items-center hover:underline">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="mx-auto mt-8 max-w-5xl border-t border-white/20 pt-6 text-white/90">
          <p>{pieSitio.copyright}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
            <Link href="/legal/privacidad" className={enlaceLegal}>
            {pieSitio.privacidad}
          </Link>
          {separador}
          <Link href="/legal/cookies" className={enlaceLegal}>
            {pie.cookies}
          </Link>
          {separador}
          <CookieSettingsButton className={`cursor-pointer ${enlaceLegal}`} />
          </div>
        </div>
      </footer>
    );
  }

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

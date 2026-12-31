"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { sitio } from "@/content/landing";
import { menuSitio } from "@/content/sitio";
import { esRutaDelSitio, inicioDeLaOferta } from "@/lib/sitio";

/**
 * Encabezado. En el sitio (Home y /documentos) lleva el logo y el menú; en el embudo, solo el wordmark "iapro"
 * para no sacar a la persona del formulario.
 */
export function SiteHeader() {
  const pathname = usePathname();

  if (esRutaDelSitio(pathname)) {
    return (
      <header className="border-b border-line bg-surface px-4 py-3">
        <div className="mx-auto flex max-w-5xl items-center gap-3 sm:justify-between">
          <Link href="/" className="shrink-0" aria-label="iapro, ir al inicio">
            <Image
              src="/iapro-logo.png"
              alt={sitio.nombre}
              width={498}
              height={501}
              priority
              className="size-16 sm:size-20"
            />
          </Link>
          <nav aria-label={menuSitio.etiqueta}>
            <ul className="flex flex-wrap justify-end gap-x-0.5 whitespace-nowrap sm:gap-x-1">
              {menuSitio.items.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    aria-current={item.href === pathname ? "page" : undefined}
                    className="inline-flex min-h-11 items-center rounded-brand px-2 text-sm font-semibold sm:px-3 text-primary hover:bg-primary-soft aria-[current=page]:text-accent-strong"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
    );
  }

  return (
    <header className="px-4 pt-5 pb-2">
      <div className="mx-auto flex max-w-xl items-center">
        <Link
          href={inicioDeLaOferta(pathname)}
          className="text-2xl font-extrabold tracking-tight text-primary"
          aria-label="iapro, ir al inicio"
        >
          iapro
        </Link>
      </div>
    </header>
  );
}

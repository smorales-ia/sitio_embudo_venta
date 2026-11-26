import Link from "next/link";

/** Encabezado con el wordmark "iapro" en texto (mientras no haya logo en SVG). */
export function SiteHeader() {
  return (
    <header className="px-4 pt-5 pb-2">
      <div className="mx-auto flex max-w-xl items-center">
        <Link
          href="/empezar"
          className="text-2xl font-extrabold tracking-tight text-primary"
          aria-label="iapro, ir al inicio"
        >
          iapro
        </Link>
      </div>
    </header>
  );
}

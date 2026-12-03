import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { CookieBanner } from "@/components/CookieBanner";
import { PixelManager } from "@/components/PixelManager";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { sitio } from "@/content/landing";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: `${sitio.titulo} · ${sitio.nombre}`,
    template: `%s · ${sitio.nombre}`,
  },
  description: sitio.descripcion,
  applicationName: sitio.nombre,
  openGraph: {
    type: "website",
    locale: "es_CL",
    siteName: sitio.nombre,
    title: sitio.titulo,
    description: sitio.descripcion,
  },
  twitter: {
    card: "summary",
    title: sitio.titulo,
    description: sitio.descripcion,
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0b2447",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-CL" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <main id="contenido" className="flex-1">
          {children}
        </main>
        <SiteFooter />
        <CookieBanner />
        <PixelManager />
      </body>
    </html>
  );
}

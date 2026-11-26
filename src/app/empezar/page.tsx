import type { Metadata } from "next";
import { Funnel } from "@/components/funnel/Funnel";
import { encabezado, sitio } from "@/content/landing";

export const metadata: Metadata = {
  title: sitio.titulo,
  description: encabezado.subtitulo,
  openGraph: { title: encabezado.titular, description: encabezado.subtitulo },
};

export default function EmpezarPage() {
  return <Funnel />;
}

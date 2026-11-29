import type { Metadata } from "next";
import { Funnel } from "@/components/funnel/Funnel";
import { encabezado, sitio } from "@/content/landing";

export const metadata: Metadata = {
  title: sitio.titulo,
  description: sitio.descripcion,
  openGraph: { title: encabezado.titular, description: sitio.descripcion },
};

export default function EmpezarPage() {
  return <Funnel />;
}

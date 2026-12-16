import type { Metadata } from "next";
import { Funnel } from "@/components/funnel/Funnel";
import { flujo } from "@/content/escritura";

export const metadata: Metadata = {
  title: flujo.encabezado.titulo,
  description: flujo.encabezado.texto,
  openGraph: { title: flujo.encabezado.titulo, description: flujo.encabezado.texto },
};

/** /escritura/empezar (Spec RF-46): el embudo por pasos de la oferta «Escritura en un clic». */
export default function EscrituraEmpezarPage() {
  return <Funnel oferta="escritura" />;
}

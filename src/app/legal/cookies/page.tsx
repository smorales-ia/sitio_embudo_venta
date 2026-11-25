import type { Metadata } from "next";
import { LegalDocument } from "@/components/LegalDocument";
import { empresa } from "@/config/empresa";
import { cargarDocumentoLegal } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Política de cookies",
};

export default function CookiesPage() {
  return <LegalDocument markdown={cargarDocumentoLegal("cookies", empresa)} />;
}

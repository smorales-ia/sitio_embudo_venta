import type { Metadata } from "next"
import { landing } from "@/content/escritura"
import { LandingEscritura } from "@/components/escritura/landing-escritura"

export const metadata: Metadata = {
  title: landing.metaTitulo,
  description: landing.metaDescripcion,
}

export default function Page() {
  return <LandingEscritura />
}

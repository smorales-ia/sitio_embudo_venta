"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { botonPrimario } from "@/components/funnel/ui";
import { enlaceDiagnostico } from "@/lib/portada";

const sinSuscripcion = () => () => {};
const busquedaActual = () => window.location.search;
const busquedaServidor = () => "";

/** Botón de la portada hacia /empezar con los UTM de la visita (RF-01). */
export function BotonDiagnostico({ children }: { children: string }) {
  const busqueda = useSyncExternalStore(sinSuscripcion, busquedaActual, busquedaServidor);
  return (
    <Link href={enlaceDiagnostico(busqueda)} className={botonPrimario}>
      {children}
    </Link>
  );
}

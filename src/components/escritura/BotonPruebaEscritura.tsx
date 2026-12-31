"use client";

import { useSyncExternalStore } from "react";
import { enlacePruebaEscritura } from "@/lib/enlaces-saas";

const sinSuscripcion = () => () => {};
const busquedaActual = () => window.location.search;
const busquedaServidor = () => "";

/** Botón de la prueba gratis: lleva al alta del SaaS con los UTM de la visita, sin token (Spec RF-45, RF-54). */
export function BotonPruebaEscritura({ className, children }: { className: string; children: string }) {
  const busqueda = useSyncExternalStore(sinSuscripcion, busquedaActual, busquedaServidor);
  return (
    <a href={enlacePruebaEscritura(busqueda)} className={className}>
      {children}
    </a>
  );
}

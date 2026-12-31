"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { enlaceAgendar, type PaginaSitio } from "@/lib/sitio";

const sinSuscripcion = () => () => {};
const busquedaActual = () => window.location.search;
const busquedaServidor = () => "";

/** Botón de agendar del sitio: lleva a /empezar con los UTM de la visita (RF-01, RF-40). */
export function BotonAgendar({
  pagina,
  className,
  children,
}: {
  pagina: PaginaSitio;
  className: string;
  children: string;
}) {
  const busqueda = useSyncExternalStore(sinSuscripcion, busquedaActual, busquedaServidor);
  return (
    <Link href={enlaceAgendar(busqueda, pagina)} className={className}>
      {children}
    </Link>
  );
}

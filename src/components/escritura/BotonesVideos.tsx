"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Botones, botonContorno, botonCta } from "@/components/sitio/ui";
import { landing } from "@/content/escritura";
import { enlacesVideos } from "@/lib/escritura-videos";

const sinSuscripcion = () => () => {};
const busquedaActual = () => window.location.search;
const busquedaServidor = () => "";

/**
 * Los dos botones de decisión de /escritura/videos (Spec RF-56): la demo va a /escritura/empezar y la prueba gratis al
 * alta del SaaS, los dos con los UTM de la visita y `utm_content=videos`.
 */
export function BotonesVideos() {
  const busqueda = useSyncExternalStore(sinSuscripcion, busquedaActual, busquedaServidor);
  const { demo, prueba } = enlacesVideos(busqueda);
  return (
    <Botones centrado>
      <Link href={demo} className={botonCta}>
        {landing.botonDemo}
      </Link>
      <a href={prueba} className={botonContorno}>
        {landing.botonPrueba}
      </a>
    </Botones>
  );
}

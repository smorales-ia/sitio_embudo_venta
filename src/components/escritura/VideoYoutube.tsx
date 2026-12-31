"use client";

import { useEffect, useRef, useState } from "react";
import { urlEmbedYoutube } from "@/lib/escritura-gracias";

/**
 * Fachada de un video de YouTube (Spec RN-22): antes del clic es un bloque 16:9 con el botón y no carga el
 * reproductor; el iframe (sin cookies) aparece solo cuando la persona aprieta. `miniatura` es opcional (Spec RF-56,
 * /escritura/videos): con ella se ve la imagen detrás del botón; sin ella, el bloque de color de siempre
 * (/escritura/gracias, RF-49).
 */
export function VideoYoutube({
  id,
  titulo,
  boton,
  miniatura,
}: {
  id: string;
  titulo: string;
  boton: string;
  miniatura?: string;
}) {
  const [abierto, setAbierto] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // El botón desaparece al apretarlo: el foco pasa al video para no perderse.
  useEffect(() => {
    if (abierto) iframeRef.current?.focus();
  }, [abierto]);

  if (abierto) {
    return (
      <div className="aspect-video overflow-hidden rounded-brand bg-ink">
        <iframe
          ref={iframeRef}
          className="h-full w-full"
          src={urlEmbedYoutube(id)}
          title={titulo}
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <div
      className={`fondo-oscuro ${miniatura ? "relative isolate overflow-hidden " : ""}flex aspect-video items-center justify-center rounded-brand bg-primary p-4`}
    >
      {miniatura && (
        // Miniatura como imagen simple, sin next/image ni dominios remotos en next.config: no es un script ni deja
        // cookies (Spec RN-22); va sin referer y detrás del botón.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={miniatura}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 -z-10 size-full object-cover"
        />
      )}
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="inline-flex min-h-12 cursor-pointer items-center gap-3 rounded-brand bg-accent px-5 py-3 text-base font-semibold text-primary shadow-sm transition-colors hover:bg-accent-hover"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
          <path d="M7 4.5v15a1 1 0 0 0 1.52.85l12-7.5a1 1 0 0 0 0-1.7l-12-7.5A1 1 0 0 0 7 4.5Z" />
        </svg>
        {boton}
      </button>
    </div>
  );
}

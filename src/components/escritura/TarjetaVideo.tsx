import { VideoYoutube } from "@/components/escritura/VideoYoutube";
import type { TarjetaDeVideo } from "@/lib/escritura-videos";

/** Tarjeta de un video de /escritura/videos (Spec RF-56): la fachada con su miniatura y, debajo, qué se ve y cuánto dura. */
export function TarjetaVideo({ tarjeta }: { tarjeta: TarjetaDeVideo }) {
  const idTitulo = `video-${tarjeta.id}`;
  return (
    <article
      aria-labelledby={idTitulo}
      className="flex h-full flex-col gap-4 rounded-brand-lg border border-line bg-surface p-4 sm:p-5"
    >
      <VideoYoutube id={tarjeta.id} titulo={tarjeta.titulo} boton={tarjeta.boton} miniatura={tarjeta.miniatura} />
      <div className="flex flex-col gap-2">
        <h2 id={idTitulo} className="text-lg leading-snug font-bold text-primary">
          {tarjeta.titulo}
        </h2>
        <p className="leading-relaxed text-muted">{tarjeta.queVes}</p>
        <p className="text-sm font-semibold text-ink">{tarjeta.duracion}</p>
      </div>
    </article>
  );
}

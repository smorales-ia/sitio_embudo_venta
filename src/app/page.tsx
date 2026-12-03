import { BotonDiagnostico } from "@/components/BotonDiagnostico";
import { Tarjeta } from "@/components/funnel/ui";
import { portada } from "@/content/landing";

/** Portada de iapro.cl (RF-01): presenta el Diagnóstico y lleva a /empezar. */
export default function PortadaPage() {
  return (
    <div className="mx-auto max-w-xl px-4 pt-4 pb-10">
      <Tarjeta>
        <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-tight text-primary sm:text-4xl">
          {portada.titulo}
        </h1>
        <p className="mt-3 text-lg leading-relaxed text-muted">{portada.texto}</p>
        <div className="mt-6">
          <BotonDiagnostico>{portada.boton}</BotonDiagnostico>
        </div>
        <p className="mt-3 text-center text-sm text-muted">{portada.lineaChica}</p>
      </Tarjeta>
    </div>
  );
}

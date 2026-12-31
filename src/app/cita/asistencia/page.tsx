import type { Metadata } from "next";
import { Suspense } from "react";
import { TituloPaso, Tarjeta, botonPrimario } from "@/components/funnel/ui";
import { botonContorno } from "@/components/sitio/ui";
import { pantallaAsistencia } from "@/content/email-campana";
import { armarPantallaAsistencia } from "@/lib/correos/asistencia";

export const metadata: Metadata = {
  title: pantallaAsistencia.antes.titulo,
  robots: { index: false, follow: false },
};

type Parametros = Promise<Record<string, string | string[] | undefined>>;

const primero = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Contenido({ searchParams }: { searchParams: Parametros }) {
  const p = await searchParams;
  const t = primero(p.t) ?? "";
  const pantalla = armarPantallaAsistencia({
    tokenEnlace: t,
    resultado: primero(p.resultado),
    secreto: process.env.N8N_HMAC_SECRET,
  });
  const [siAsistio, noLlego] = pantalla.botones ?? [];

  return (
    <div className="flex flex-col gap-4">
      <TituloPaso principal>{pantalla.titulo}</TituloPaso>
      <p className="text-lg leading-relaxed text-muted">{pantalla.texto}</p>
      {siAsistio && noLlego && (
        // POST y no un enlace: los filtros de seguridad del correo abren los enlaces solos (diseño §5).
        <form method="post" action="/api/cita/asistencia" className="mt-2 flex flex-col gap-3">
          <input type="hidden" name="t" value={t} />
          <input type="hidden" name="origen" value="pagina" />
          <button type="submit" name="r" value="si" className={botonPrimario}>
            {siAsistio}
          </button>
          <button type="submit" name="r" value="no" className={`${botonContorno} cursor-pointer`}>
            {noLlego}
          </button>
        </form>
      )}
    </div>
  );
}

/** `/cita/asistencia?t=<token>`: el dueño marca si la persona llegó a la reunión (Spec RF-63). Solo muestra: no escribe. */
export default function AsistenciaPage({ searchParams }: { searchParams: Parametros }) {
  return (
    <div className="mx-auto max-w-xl px-4 pt-4 pb-10">
      <Tarjeta>
        <Suspense fallback={null}>
          <Contenido searchParams={searchParams} />
        </Suspense>
      </Tarjeta>
    </div>
  );
}

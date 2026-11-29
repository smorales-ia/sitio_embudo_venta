import type { Metadata } from "next";
import { Suspense } from "react";
import { TituloPaso, Tarjeta, botonPrimario } from "@/components/funnel/ui";
import { bajaCorreo } from "@/content/landing";
import { leerToken } from "@/lib/email/token";

export const metadata: Metadata = {
  title: bajaCorreo.metaTitulo,
  robots: { index: false, follow: false },
};

type Parametros = Promise<Record<string, string | string[] | undefined>>;

const primero = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Contenido({ searchParams }: { searchParams: Parametros }) {
  const p = await searchParams;

  if (primero(p.listo) === "1") {
    return (
      <div className="flex flex-col gap-4">
        <TituloPaso principal>{bajaCorreo.listoTitulo}</TituloPaso>
        <p className="text-lg leading-relaxed text-muted">{bajaCorreo.listoTexto}</p>
      </div>
    );
  }

  const t = primero(p.t) ?? "";
  const secreto = process.env.N8N_HMAC_SECRET;
  const valido = !!secreto && leerToken(t, "baja", secreto) !== null;

  return (
    <div className="flex flex-col gap-4">
      <TituloPaso principal>{bajaCorreo.titulo}</TituloPaso>
      {valido ? (
        <>
          <p className="text-lg leading-relaxed text-muted">{bajaCorreo.texto}</p>
          {primero(p.error) === "1" && (
            <p role="alert" className="rounded-brand border border-line bg-primary-soft p-3 text-ink">
              {bajaCorreo.error}
            </p>
          )}
          {/* POST y no un enlace: los filtros de seguridad del correo abren los enlaces solos. */}
          <form method="post" action="/api/email/baja">
            <input type="hidden" name="t" value={t} />
            <input type="hidden" name="origen" value="pagina" />
            <button type="submit" className={`${botonPrimario} mt-2`}>
              {bajaCorreo.boton}
            </button>
          </form>
        </>
      ) : (
        <p className="text-lg leading-relaxed text-muted">{bajaCorreo.enlaceInvalido}</p>
      )}
    </div>
  );
}

/** `/email/baja?t=<token>`: confirma la baja del email marketing con un botón (Spec RF-33). */
export default function BajaPage({ searchParams }: { searchParams: Parametros }) {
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

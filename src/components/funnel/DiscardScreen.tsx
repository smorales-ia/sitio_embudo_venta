import { INSTAGRAM_URL } from "@/content/landing";
import { TituloPaso, botonPrimario } from "@/components/funnel/ui";

interface Props {
  titulo: string;
  texto: string;
  boton: string;
  /** Destino del botón; por defecto, el Instagram de iapro en otra pestaña. */
  href?: string;
}

/** Pantallas "no es para ti" y "todavía no es el momento" (y el enlace vencido de `/agendar`). */
export function DiscardScreen({ titulo, texto, boton, href = INSTAGRAM_URL }: Props) {
  const externo = /^https?:\/\//.test(href);
  return (
    <div className="flex flex-col gap-4">
      <TituloPaso principal>{titulo}</TituloPaso>
      <p className="text-lg leading-relaxed text-muted">{texto}</p>
      <a
        href={href}
        {...(externo ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className={`${botonPrimario} mt-2`}
      >
        {boton}
      </a>
    </div>
  );
}

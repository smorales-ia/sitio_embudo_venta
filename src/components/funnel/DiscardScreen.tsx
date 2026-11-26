import { INSTAGRAM_URL } from "@/content/landing";
import { TituloPaso, botonPrimario } from "@/components/funnel/ui";

interface Props {
  titulo: string;
  texto: string;
  boton: string;
}

/** Pantallas "no es para ti" y "todavía no es el momento". */
export function DiscardScreen({ titulo, texto, boton }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <TituloPaso principal>{titulo}</TituloPaso>
      <p className="text-lg leading-relaxed text-muted">{texto}</p>
      <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className={`${botonPrimario} mt-2`}>
        {boton}
      </a>
    </div>
  );
}

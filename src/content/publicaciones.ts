/**
 * Aviso de una publicación asistida de LinkedIn (Spec RF-58 · TBD-18): LinkedIn no tiene app aprobada, así que la
 * publicación no sale sola y el dueño recibe por correo el texto y el enlace listos para pegar. Es un correo de servicio
 * que viaja por la cola de salida (`salidas`, destino `correo`) y n8n lo entrega sin cambiarlo.
 * - Los rótulos son los encabezados de la tabla de `docs/embudo-escritura/publicaciones.md` §1, tal cual.
 * - El asunto es el supuesto S1 de la spec de la tarea 142 (lo revisa Sergio en el PR): la Spec no lo fija.
 * La hora llega ya en hora de Chile.
 */
import { escapar } from "@/content/email-s1";

export const avisoPublicacionAsistida = {
  asunto: "Publicación asistida en LinkedIn · {utm_content}",
  /** Lo que se usa del asunto cuando la fila no trae `utm_content`. */
  asuntoSinUtm: "Publicación asistida en LinkedIn",
  rotulos: {
    texto: "Texto de la publicación",
    enlace: "Enlace",
    video: "Video",
    cuando: "Cuándo",
  },
  horaDeChile: "(hora de Chile)",
} as const;

export interface DatosPublicacionAsistida {
  /** `utm_content` de la fila; vacío = el asunto va sin él. */
  utmContent: string;
  texto: string;
  enlace: string;
  video: string;
  /** Día y hora en hora de Chile, p. ej. «martes 5 de enero 08:30». */
  cuando: string;
}

export interface CorreoPublicacionAsistida {
  asunto: string;
  texto: string;
  html: string;
}

type Rotulo = keyof typeof avisoPublicacionAsistida.rotulos;

/** Orden de las líneas del aviso: el de la tabla de `publicaciones.md` §1. */
const ORDEN: readonly Rotulo[] = ["texto", "enlace", "video", "cuando"];

/** Arma el aviso: una línea «Rótulo: valor» por dato con valor, en texto y en HTML (con los valores escapados). */
export function armarAvisoPublicacionAsistida(d: DatosPublicacionAsistida): CorreoPublicacionAsistida {
  const t = avisoPublicacionAsistida;
  const valores: Record<Rotulo, string> = {
    texto: d.texto.trim(),
    enlace: d.enlace.trim(),
    video: d.video.trim(),
    cuando: d.cuando.trim() ? `${d.cuando.trim()} ${t.horaDeChile}` : "",
  };
  const lineas = ORDEN.filter((r) => valores[r]).map((r) => ({ rotulo: t.rotulos[r], valor: valores[r] }));
  const utm = d.utmContent.trim();
  return {
    asunto: utm ? t.asunto.replace("{utm_content}", utm) : t.asuntoSinUtm,
    texto: lineas.map((l) => `${l.rotulo}: ${l.valor}`).join("\n"),
    html: lineas.map((l) => `<p>${escapar(l.rotulo)}: ${escapar(l.valor)}</p>`).join("\n"),
  };
}

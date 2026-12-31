/** Salida `correo` tal como la entrega `POST /api/salidas/pendientes`. */
export interface SalidaCorreoApp {
  id: string;
  destino: string;
  tipo: string;
  destinatario: string;
  nombre: string;
  asunto: string;
  html: string;
  texto: string;
  cabeceras: Record<string, string>;
  etiqueta: string;
}

/** Salida `social` tal como la entrega `POST /api/salidas/pendientes`. */
export interface SalidaSocialApp {
  id: string;
  destino: string;
  tipo: string;
  red: string;
  objetivo: string;
  texto: string;
}

export interface MensajeBrevo {
  sender: { name: string; email: string };
  to: Array<{ email: string; name?: string }>;
  replyTo: { email: string };
  subject: string;
  htmlContent: string;
  textContent: string;
  headers: Record<string, string>;
  tags: string[];
}

export interface PeticionMeta {
  ruta: string;
  cuerpo: Record<string, unknown>;
}

export function firmar(
  crypto: typeof import("node:crypto"),
  cuerpo: string,
  secreto: string,
  ahoraMs: number,
): string;

export function mensajeBrevoSalida(salida: SalidaCorreoApp, remitente: string, responderA?: string): MensajeBrevo;

export function peticionMeta(salida: SalidaSocialApp): PeticionMeta | null;

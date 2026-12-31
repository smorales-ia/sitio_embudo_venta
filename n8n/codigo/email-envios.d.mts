export interface CorreoApp {
  email: string;
  nombre: string;
  correo: string;
  asunto: string;
  html: string;
  texto: string;
  cabeceras: Record<string, string>;
}

export function firmar(
  crypto: typeof import("node:crypto"),
  cuerpo: string,
  secreto: string,
  ahoraMs: number,
): string;

export function mensajeBrevo(
  correo: CorreoApp,
  remitente: string,
  responderA?: string,
): Record<string, unknown>;

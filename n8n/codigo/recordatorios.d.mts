export interface RecordatorioApp {
  email: string;
  nombre: string;
  tipo: string;
  asunto: string;
  cuerpo: string;
}

export function firmar(
  crypto: typeof import("node:crypto"),
  cuerpo: string,
  secreto: string,
  ahoraMs: number,
): string;

export function mensajeRecordatorio(
  recordatorio: RecordatorioApp,
  remitente: string,
  responderA?: string,
): Record<string, unknown>;

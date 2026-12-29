/**
 * Tipos del bloque puro del workflow embudo-publicaciones (Spec RF-58): lo importa `src/lib/publicaciones-n8n.test.ts`
 * desde TypeScript.
 */

/** Publicación tal como la entrega `POST /api/publicaciones/pendientes`. */
export interface PublicacionApp {
  id: string;
  red: string;
  video: string;
  texto: string;
}

/** Ruta de la API Graph (sin host ni versión) y su cuerpo. */
export interface PeticionGraph {
  ruta: string;
  cuerpo: Record<string, unknown>;
}

/** Opciones de la petición que el bloque le pasa a `this.helpers.httpRequest` de n8n. */
export interface PeticionHttp {
  method: "GET" | "POST";
  url: string;
  headers: Record<string, string>;
  body?: unknown;
  json?: boolean;
}

export function firmar(
  crypto: typeof import("node:crypto"),
  cuerpo: string,
  secreto: string,
  ahoraMs: number,
): string;

export function videoFacebook(publicacion: PublicacionApp): PeticionGraph;

export function contenedorInstagram(cuentaIg: string, publicacion: PublicacionApp): PeticionGraph;

export function publicarInstagram(cuentaIg: string, contenedorId: string): PeticionGraph;

/**
 * Pasada de cada hora: pide las publicaciones a la app, sube cada una a Meta y confirma cada una. Rechaza con un `Error`
 * si alguna confirmación no llegó (sin ids ni token en el mensaje); sin publicaciones resuelve a `{ publicaciones: 0 }`.
 */
export function pasadaPublicaciones(opciones: {
  httpRequest: (peticion: PeticionHttp) => Promise<unknown>;
  crypto: typeof import("node:crypto");
  app: string;
  secreto: string;
  /** `META_PAGE_TOKEN`: solo vive en n8n. */
  token: string;
  ahoraMs: number;
  esperar: (ms: number) => Promise<void>;
}): Promise<{
  publicaciones: number;
  resultados?: Array<{ id: string; publicada: boolean; confirmada: boolean }>;
}>;

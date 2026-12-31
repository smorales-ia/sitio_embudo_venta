/**
 * Tipos del bloque puro del workflow embudo-crm-etapas (Spec RF-52): lo importa `src/lib/crm-etapas-n8n.test.ts`
 * desde TypeScript para comprobar que firma igual que `src/lib/firma.ts`.
 */
export function firmar(
  crypto: typeof import("node:crypto"),
  cuerpo: string,
  secreto: string,
  ahoraMs: number,
): string;

/** Opciones de la petición que el bloque le pasa a `this.helpers.httpRequest` de n8n. */
export interface PeticionPasada {
  method: "POST";
  url: string;
  headers: { "Content-Type": "application/json"; "X-Iapro-Firma": string };
  body: string;
}

/**
 * Pasada de cada hora (#117): firma `{}`, llama a `<app>/api/crm/etapas` y resuelve al resumen de la app; si la
 * llamada falla, rechaza con un `Error` que lleva el estado y el mensaje recibidos.
 */
export function pasadaEtapas(opciones: {
  httpRequest: (peticion: PeticionPasada) => Promise<unknown>;
  crypto: typeof import("node:crypto");
  app: string;
  secreto: string;
  ahoraMs: number;
}): Promise<unknown>;

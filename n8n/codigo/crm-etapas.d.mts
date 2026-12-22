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

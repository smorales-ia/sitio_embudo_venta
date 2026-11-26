/** Reemplaza {{clave}} por su valor. Los tokens sin valor se dejan tal cual para detectarlos. */
export function reemplazarTokens(texto: string, valores: Record<string, string>): string {
  return texto.replace(/\{\{\s*(\w+)\s*\}\}/g, (original, clave: string) =>
    Object.hasOwn(valores, clave) ? valores[clave] : original,
  );
}

/** Primer título "# ..." del markdown (para el <title> de la página). */
export function tituloMarkdown(texto: string): string | undefined {
  return texto.match(/^#\s+(.+)$/m)?.[1]?.trim();
}

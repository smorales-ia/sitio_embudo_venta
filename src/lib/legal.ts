import fs from "node:fs";
import path from "node:path";
import type { DatosEmpresa } from "@/config/empresa";
import { reemplazarTokens } from "@/lib/tokens";

export type DocumentoLegal = "privacidad" | "cookies";

/** Lee content/legal/<nombre>.md y reemplaza los tokens con los datos de la empresa. */
export function cargarDocumentoLegal(nombre: DocumentoLegal, datos: DatosEmpresa): string {
  const archivo = path.join(process.cwd(), "content", "legal", `${nombre}.md`);
  return reemplazarTokens(fs.readFileSync(archivo, "utf8"), datos);
}

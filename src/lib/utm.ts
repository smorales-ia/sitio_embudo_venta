/**
 * UTM: se leen de la URL al entrar y se guardan 30 días en localStorage.
 * Si la persona vuelve con UTM nuevos, reemplazan a los guardados (último contacto).
 */
import type { Utm } from "@/lib/lead";

export const UTM_STORAGE_KEY = "iapro_utm";
export const UTM_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const CLAVES = ["source", "medium", "campaign", "content"] as const;

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Lee utm_source/medium/campaign/content de un query string. Devuelve null si no hay ninguno. */
export function parseUtm(search: string): Utm | null {
  const params = new URLSearchParams(search);
  const utm: Utm = {};
  for (const clave of CLAVES) {
    const valor = params.get(`utm_${clave}`)?.trim();
    if (valor) utm[clave] = valor.slice(0, 200);
  }
  return Object.keys(utm).length > 0 ? utm : null;
}

export function saveUtm(utm: Utm, storage: StorageLike, now: number = Date.now()): void {
  try {
    storage.setItem(UTM_STORAGE_KEY, JSON.stringify({ utm, expira: now + UTM_TTL_MS }));
  } catch {
    // Almacenamiento bloqueado (modo privado, navegador interno): seguimos sin UTM.
  }
}

export function loadUtm(storage: StorageLike, now: number = Date.now()): Utm | null {
  try {
    const crudo = storage.getItem(UTM_STORAGE_KEY);
    if (!crudo) return null;
    const dato = JSON.parse(crudo) as { utm?: unknown; expira?: unknown };
    if (typeof dato.expira !== "number" || dato.expira <= now) {
      storage.removeItem(UTM_STORAGE_KEY);
      return null;
    }
    if (typeof dato.utm !== "object" || dato.utm === null) return null;
    const utm: Utm = {};
    for (const clave of CLAVES) {
      const valor = (dato.utm as Record<string, unknown>)[clave];
      if (typeof valor === "string" && valor) utm[clave] = valor;
    }
    return Object.keys(utm).length > 0 ? utm : null;
  } catch {
    return null;
  }
}

/** Guarda los UTM de la URL (si hay) y devuelve los vigentes. */
export function captureUtm(search: string, storage: StorageLike, now: number = Date.now()): Utm | null {
  const deUrl = parseUtm(search);
  if (deUrl) {
    saveUtm(deUrl, storage, now);
    return deUrl;
  }
  return loadUtm(storage, now);
}

/** Convierte los UTM a parámetros de URL (utm_source=...). */
export function utmToParams(utm: Utm | null | undefined): Record<string, string> {
  const params: Record<string, string> = {};
  if (!utm) return params;
  for (const clave of CLAVES) {
    const valor = utm[clave];
    if (valor) params[`utm_${clave}`] = valor;
  }
  return params;
}

/** Acceso seguro a localStorage en el navegador (null en el servidor o si está bloqueado). */
export function browserStorage(): StorageLike | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

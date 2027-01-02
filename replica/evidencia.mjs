// Evidencia de la réplica (Spec RF-68): sube la imagen de un paso al bucket privado `replica` del Supabase de pruebas.
// Por REST con el `fetchImpl` que recibe (nunca el `fetch` global) y la clave solo en el encabezado `apikey`.

const NOMBRE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const vacio = (v) => typeof v !== "string" || v.trim() === "";

/**
 * Guarda `bytes` en `<corrida>/<rotulo>.png` del bucket `replica`. Nunca lanza: devuelve `{ ok: true }` o
 * `{ ok: false, motivo }`, con un motivo que no trae la clave ni el cuerpo de la respuesta. Con `autorizar` (la
 * guardia de RF-74), antes de subir le pide permiso con la URL exacta; si no lo da, no sube y devuelve además
 * `rechazo`, la respuesta de la guardia (issue #162 · INT-1).
 */
export async function guardarFoto({ supabase, corrida, rotulo, bytes, fetchImpl, autorizar } = {}) {
  if (typeof fetchImpl !== "function") return { ok: false, motivo: "no hay con qué subirla" };
  if (vacio(supabase?.url) || vacio(supabase?.clave)) {
    return { ok: false, motivo: "falta la configuración del Supabase de pruebas" };
  }
  if (typeof corrida !== "string" || !NOMBRE.test(corrida)) return { ok: false, motivo: "la corrida no tiene un nombre válido" };
  if (typeof rotulo !== "string" || !NOMBRE.test(rotulo)) return { ok: false, motivo: "el rótulo no es válido" };
  if (!(bytes instanceof Uint8Array) || bytes.length === 0) return { ok: false, motivo: "la imagen vino vacía" };

  const destino = `${supabase.url.replace(/\/+$/, "")}/storage/v1/object/replica/${corrida}/${rotulo}.png`;
  if (typeof autorizar === "function") {
    let permiso;
    try {
      permiso = await autorizar({ metodo: "POST", url: destino, desde: "supabase" });
    } catch {
      permiso = { ok: false, causa: "la guardia no respondió" };
    }
    if (permiso?.ok !== true) {
      return { ok: false, motivo: "la guardia no autorizó la subida", rechazo: permiso ?? { ok: false } };
    }
  }
  try {
    const respuesta = await fetchImpl(destino, {
      method: "POST",
      headers: { apikey: supabase.clave, "Content-Type": "image/png" },
      body: bytes,
    });
    if (!respuesta?.ok) return { ok: false, motivo: `respuesta ${Number(respuesta?.status) || "sin código"}` };
    return { ok: true };
  } catch {
    return { ok: false, motivo: "sin red" };
  }
}

/**
 * Suscribe el webhook de Calendly (invitee.created e invitee.canceled) a POST /api/calendly.
 * Se corre una sola vez, en la consola del servicio de Railway (Spec RF-25 · RNF-02):
 *
 *   node scripts/calendly-suscribir.mjs https://<dominio>/api/calendly
 *
 * Lee CALENDLY_TOKEN y CALENDLY_WEBHOOK_SECRET del entorno; nunca los imprime.
 */
import { pathToFileURL } from "node:url";

const API = "https://api.calendly.com";
const EVENTOS = ["invitee.created", "invitee.canceled"];

/**
 * Quita del texto el token y el secreto, por si un servicio los devolviera.
 * @param {string} texto
 * @param {string[]} ocultos
 */
function ocultar(texto, ocultos) {
  return ocultos.filter(Boolean).reduce((t, o) => t.split(o).join("***"), texto);
}

/**
 * @param {{ token: string, secreto: string, url: string, fetchImpl?: typeof fetch }} opciones
 * @returns {Promise<string>} URI de la suscripción creada
 */
export async function suscribirWebhookCalendly({ token, secreto, url, fetchImpl = fetch }) {
  let destino;
  try {
    destino = new URL(url);
  } catch {
    throw new Error("La URL no es válida: debe ser https://<dominio>/api/calendly");
  }
  if (destino.protocol !== "https:" || destino.pathname !== "/api/calendly") {
    throw new Error("La URL debe ser https://<dominio>/api/calendly");
  }

  const ocultos = [token, secreto];
  const encabezados = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  /**
   * @param {Response} res
   * @param {string} paso
   */
  async function fallar(res, paso) {
    const detalle = await res.text().catch(() => "");
    throw new Error(
      `Calendly respondió ${res.status} al ${paso}: ${ocultar(detalle.slice(0, 300), ocultos)}`,
    );
  }

  const yo = await fetchImpl(`${API}/users/me`, { method: "GET", headers: encabezados });
  if (!yo.ok) await fallar(yo, "leer el usuario");
  const { resource: usuario } = await yo.json();

  const res = await fetchImpl(`${API}/webhook_subscriptions`, {
    method: "POST",
    headers: encabezados,
    body: JSON.stringify({
      url: destino.toString(),
      events: EVENTOS,
      organization: usuario.current_organization,
      user: usuario.uri,
      scope: "user",
      signing_key: secreto,
    }),
  });
  if (!res.ok) await fallar(res, "crear la suscripción");
  const { resource } = await res.json();
  return resource.uri;
}

async function main() {
  const faltan = ["CALENDLY_TOKEN", "CALENDLY_WEBHOOK_SECRET"].filter((n) => !process.env[n]);
  for (const nombre of faltan) console.error(`Falta la variable ${nombre}.`);
  const url = process.argv[2];
  if (!url) console.error("Falta la URL: node scripts/calendly-suscribir.mjs https://<dominio>/api/calendly");
  if (faltan.length > 0 || !url) process.exit(1);

  try {
    const uri = await suscribirWebhookCalendly({
      token: String(process.env.CALENDLY_TOKEN),
      secreto: String(process.env.CALENDLY_WEBHOOK_SECRET),
      url,
    });
    console.log(`Webhook de Calendly suscrito: ${uri}`);
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}

/**
 * Interfaz de las redes sociales (Spec RF-43, diseño docs/embudo-escritura/01-diseno-construccion.md §5).
 * En la app, el adaptador de redes solo arma la salida para la cola (`salidas`, Spec RF-44): la respuesta, el mensaje
 * o la publicación los envía n8n con su credencial, que vive solo en n8n (Spec RNF-07). Ningún archivo de la app llama
 * a la API de la red.
 */

/** Redes de la tabla `publicaciones` (diseño §4.2). */
export type RedSocial = "instagram" | "facebook" | "linkedin";

export interface PublicacionVideo {
  video: string;
  texto: string;
  enlace: string;
}

export interface ProveedorSocial {
  responderComentario(red: RedSocial, idComentario: string, texto: string): Promise<{ idExterno: string }>;
  enviarMensaje(red: RedSocial, idUsuario: string, texto: string): Promise<{ idExterno: string }>;
  publicarVideo(red: RedSocial, publicacion: PublicacionVideo): Promise<{ idExterno: string }>;
}

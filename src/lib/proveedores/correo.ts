/**
 * Interfaz del correo (Spec RF-43, diseño docs/embudo-escritura/01-diseno-construccion.md §5).
 * En la app, el adaptador de correo solo arma la salida para la cola (`salidas`, Spec RF-44): el envío real lo hace
 * n8n con su credencial, que vive solo en n8n (Spec RNF-07). Ningún archivo de la app llama a la herramienta de correo.
 */

/** Correo listo para enviar: lo que la cola entrega a n8n para una salida `correo`. */
export interface CorreoArmado {
  destinatario: string;
  asunto: string;
  html: string;
  texto: string;
  cabeceras: Record<string, string>;
}

export interface ProveedorCorreo {
  enviar(correo: CorreoArmado): Promise<{ idExterno: string }>;
}

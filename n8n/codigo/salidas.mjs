// Bloque puro del nodo Code «Pasada de salidas» del workflow embudo-salidas (Spec RF-44).
// El JSON de n8n/workflows/pruebas/embudo-salidas.json lo copia entre las marcas, y
// src/lib/salidas-n8n.test.ts verifica que ambas copias sean idénticas. Solo transporta: firma,
// arma el mensaje para Brevo o la petición a la API Graph de Meta con lo que la app dejó armado.
// El CRM no pasa por aquí: lo manda la app con su token.

// <bloque-puro salidas>
/** Encabezado X-Iapro-Firma: `t=<unix>,v1=<hex>` sobre `<t>.<cuerpo>`, igual que src/lib/firma.ts. */
function firmar(crypto, cuerpo, secreto, ahoraMs) {
  const t = Math.floor(ahoraMs / 1000);
  const v1 = crypto.createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex");
  return `t=${t},v1=${v1}`;
}

/**
 * Cuerpo para la API transaccional de Brevo (POST /v3/smtp/email) con la salida `correo` ya armada por la app.
 * Sale desde `remitente` y las respuestas llegan a `responderA` (o al remitente si no viene).
 */
function mensajeBrevoSalida(salida, remitente, responderA) {
  return {
    sender: { name: "iapro", email: remitente },
    to: [salida.nombre ? { email: salida.destinatario, name: salida.nombre } : { email: salida.destinatario }],
    replyTo: { email: responderA || remitente },
    subject: salida.asunto,
    htmlContent: salida.html,
    textContent: salida.texto,
    headers: salida.cabeceras,
    tags: [salida.etiqueta],
  };
}

/** Borde de la API Graph donde se responde un comentario, por red. */
const BORDE_RESPUESTA = { instagram: "replies", facebook: "comments" };

/**
 * Ruta (sin host ni versión) y cuerpo de la API Graph de Meta para una salida `social` ya armada por la app:
 * `dm` = mensaje directo al usuario `objetivo`; `respuesta_comentario` = respuesta al comentario `objetivo`.
 * Sin transporte conocido devuelve null y la salida se confirma con error.
 */
function peticionMeta(salida) {
  if (salida.tipo === "dm") {
    return {
      ruta: "/me/messages",
      cuerpo: { recipient: { id: salida.objetivo }, messaging_type: "RESPONSE", message: { text: salida.texto } },
    };
  }
  const borde = salida.tipo === "respuesta_comentario" ? BORDE_RESPUESTA[salida.red] : undefined;
  if (!borde) return null;
  return { ruta: `/${salida.objetivo}/${borde}`, cuerpo: { message: salida.texto } };
}
// </bloque-puro>

export { firmar, mensajeBrevoSalida, peticionMeta };

// Bloque puro del nodo Code «Pasada de email» del workflow embudo-email-envios (Spec RF-39).
// El JSON de n8n/workflows/pruebas/embudo-email-envios.json lo copia entre las marcas, y
// src/lib/email/n8n.test.ts verifica que ambas copias sean idénticas. Solo transporta: firma,
// arma el mensaje para Brevo y nada más; quién recibe qué lo decide la app.

// <bloque-puro email-envios>
/** Encabezado X-Iapro-Firma: `t=<unix>,v1=<hex>` sobre `<t>.<cuerpo>`, igual que src/lib/firma.ts. */
function firmar(crypto, cuerpo, secreto, ahoraMs) {
  const t = Math.floor(ahoraMs / 1000);
  const v1 = crypto.createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex");
  return `t=${t},v1=${v1}`;
}

/**
 * Cuerpo para la API transaccional de Brevo (POST /v3/smtp/email) con el correo ya armado por la app.
 * Sale desde el subdominio de marketing (`remitente`) y las respuestas llegan a `responderA`.
 */
function mensajeBrevo(correo, remitente, responderA) {
  return {
    sender: { name: "iapro", email: remitente },
    to: [correo.nombre ? { email: correo.email, name: correo.nombre } : { email: correo.email }],
    replyTo: { email: responderA || remitente },
    subject: correo.asunto,
    htmlContent: correo.html,
    textContent: correo.texto,
    headers: correo.cabeceras,
    tags: [correo.correo],
  };
}
// </bloque-puro>

export { firmar, mensajeBrevo };

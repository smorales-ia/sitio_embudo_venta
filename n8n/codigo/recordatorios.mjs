// Bloque puro del nodo Code «Pasada de recordatorios» del workflow embudo-recordatorios (Spec RF-28).
// El JSON de n8n/workflows/pruebas/embudo-recordatorios.json lo copia entre las marcas, y
// src/lib/recordatorios-n8n.test.ts verifica que ambas copias sean idénticas. Solo transporta: firma,
// arma el mensaje para Brevo y nada más; qué recordatorio toca y su texto los decide la app.

// <bloque-puro recordatorios>
/** Encabezado X-Iapro-Firma: `t=<unix>,v1=<hex>` sobre `<t>.<cuerpo>`, igual que src/lib/firma.ts. */
function firmar(crypto, cuerpo, secreto, ahoraMs) {
  const t = Math.floor(ahoraMs / 1000);
  const v1 = crypto.createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex");
  return `t=${t},v1=${v1}`;
}

/**
 * Cuerpo para la API transaccional de Brevo (POST /v3/smtp/email) con el recordatorio ya armado por la app.
 * Sale desde el subdominio autenticado (`remitente`) y las respuestas llegan a `responderA`.
 */
function mensajeRecordatorio(recordatorio, remitente, responderA) {
  return {
    sender: { name: "iapro", email: remitente },
    to: [recordatorio.nombre ? { email: recordatorio.email, name: recordatorio.nombre } : { email: recordatorio.email }],
    replyTo: { email: responderA || remitente },
    subject: recordatorio.asunto,
    textContent: recordatorio.cuerpo,
    tags: [`recordatorio-${recordatorio.tipo}`],
  };
}
// </bloque-puro>

export { firmar, mensajeRecordatorio };

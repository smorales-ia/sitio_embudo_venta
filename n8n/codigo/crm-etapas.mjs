// Bloque puro del nodo Code «Pasada de etapas del CRM» del workflow embudo-crm-etapas (Spec RF-52).
// El JSON de n8n/workflows/pruebas/embudo-crm-etapas.json lo copia entre las marcas, y
// src/lib/crm-etapas-n8n.test.ts verifica que ambas copias sean idénticas. Solo transporta: firma el disparo
// de cada hora y llama a la ruta de la app, que es la única que habla con el CRM y la única que decide (RN-15).

// <bloque-puro crm-etapas>
/** Encabezado X-Iapro-Firma: `t=<unix>,v1=<hex>` sobre `<t>.<cuerpo>`, igual que src/lib/firma.ts. */
function firmar(crypto, cuerpo, secreto, ahoraMs) {
  const t = Math.floor(ahoraMs / 1000);
  const v1 = crypto.createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex");
  return `t=${t},v1=${v1}`;
}

/**
 * Pasada de cada hora: firma `{}`, llama a la ruta de la app y devuelve su resumen tal cual. Si la llamada falla, lanza
 * un Error con el estado y el mensaje recibidos, para que la ejecución de n8n termine en error y no en verde (#117);
 * el motivo del lado del CRM ya quedó en el log de la app. No mira el resumen ni decide nada (RN-15).
 */
async function pasadaEtapas({ httpRequest, crypto, app, secreto, ahoraMs }) {
  const cuerpo = "{}";
  let res;
  try {
    res = await httpRequest({
      method: "POST",
      url: app + "/api/crm/etapas",
      headers: {
        "Content-Type": "application/json",
        "X-Iapro-Firma": firmar(crypto, cuerpo, secreto, ahoraMs),
      },
      body: cuerpo,
    });
  } catch (e) {
    const estado = (e && (e.httpCode || (e.response && e.response.status))) || "sin dato";
    const mensaje = e && e.message ? String(e.message) : String(e);
    throw new Error(`La pasada de etapas del CRM falló (estado ${estado}): ${mensaje}`);
  }
  return typeof res === "string" ? JSON.parse(res || "{}") : res;
}
// </bloque-puro>

export { firmar, pasadaEtapas };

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
// </bloque-puro>

export { firmar };

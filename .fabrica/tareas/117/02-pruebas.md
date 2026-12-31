# Pruebas en rojo · tarea 117 · vuelta 0

## Cn → test

| Cn | Archivo de test | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | `src/lib/crm-etapas-ruta.test.ts` | `#117 C1 · HubSpot sin permiso de negocios: 502 con su motivo en el log` | falta `"motivo": "HubSpot respondió 403 al leer los pipelines"` en la línea `crm_etapas_crm_fallido` |
| C2 | `src/lib/crm-etapas-ruta.test.ts` | `#117 C2 · pipeline default sin negocios: 200 y nada que aplicar` | **pasa hoy** (esperado: descarta que la ruta sea la causa) |
| C3 | `src/lib/crm-etapas-ruta.test.ts` | `#117 C3 · pipeline sin la etiqueta: 502 con su motivo en el log` | falta `"motivo": "No existe el pipeline «Escritura en un clic» en HubSpot"` |
| C4 | `src/lib/crm-etapas.test.ts` | `#117 C4 · el CRM caído deja su motivo en el log y no en la respuesta` | el log solo trae `evento` y `ruta`, sin `motivo`. Reemplaza el caso «C13», que ya no existe |
| C5 | `src/lib/crm-etapas.test.ts` | `#117 C5 · el motivo se recorta a 300 caracteres y sin Error dice sin detalle` | `expected undefined to be 'xxx…'` |
| C6 | `src/lib/crm-etapas-n8n.test.ts` | `#117 C6 · la pasada devuelve el resumen de la app` | `TypeError: pasadaEtapas is not a function` (la crea la spec §4) |
| C7 | `src/lib/crm-etapas-n8n.test.ts` | `#117 C7 · la pasada fallida lanza con el estado y el mensaje` | `TypeError: pasadaEtapas is not a function` |
| C8 | `src/lib/crm-etapas-n8n.test.ts` | `#117 C8 · el nodo no se traga el error` | `expected '// <bloque-puro crm-etapas>…' to contain 'pasadaEtapas'` |

C8 además ejecuta el `jsCode` del nodo con `require`, `$env` y `this.helpers.httpRequest` simulados: con la llamada
fallida la ejecución debe rechazar con el mensaje de C7; con la llamada buena devuelve `[{ json: resumen }]`.
«C15» y «C16» siguen en verde.

## Comandos

`pnpm exec vitest run src/lib/crm-etapas-ruta.test.ts src/lib/crm-etapas.test.ts src/lib/crm-etapas-n8n.test.ts`
→ 3 archivos fallidos · 7 casos fallidos, 16 pasados (23).

`pnpm exec vitest run src/lib/n8n-sin-negocio.test.ts` → 11 pasados (C9).

`pnpm typecheck` → 1 error, el esperado: `src/lib/crm-etapas-n8n.test.ts(5,18): error TS2305: Module
'"../../n8n/codigo/crm-etapas.mjs"' has no exported member 'pasadaEtapas'.` Se va cuando el constructor declare
`pasadaEtapas` en `n8n/codigo/crm-etapas.d.mts` (spec §4). El test convierte el simulado al tipo que declare
`httpRequest`, así que no impone esa firma; sí exige que `pasadaEtapas` reciba un objeto
`{ httpRequest, crypto, app, secreto, ahoraMs }`.

## Cn sin test propio

- **C9:** la spec lo verifica con la prueba guardiana que ya existe (`src/lib/n8n-sin-negocio.test.ts`); hoy pasa y
  debe seguir pasando. No se toca.

## Candado (el constructor no los edita)

- `src/lib/crm-etapas-ruta.test.ts` (nuevo)
- `src/lib/crm-etapas.test.ts`
- `src/lib/crm-etapas-n8n.test.ts`

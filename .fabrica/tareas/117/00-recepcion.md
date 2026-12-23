# Recepción · tarea #117

**Interfaz:** `APP` · **Tipo:** `fix` · **Scope:** `embudo-iapro`

## Requisitos
| Requisito | Mapa de la Spec | Nota |
|---|---|---|
| RF-52 · `POST /api/crm/etapas` (firma `X-Iapro-Firma`) | línea 310, §6.5 (sección en línea 305, 11 líneas) | Estado vacío en el mapa; el issue lo da por escrito |
| RN-18 · las etapas solo avanzan en orden (`lead` → `calificado` → …) | línea 314, §6.5 | Hay que respetarla al tocar la pasada |
| RN-15 · toda decisión del embudo se calcula en la app | línea 287, §6.3 (sección en línea 277, 13 líneas) | n8n solo transporta |

Sin ⚠ en el mapa para estos IDs. Las referencias del issue a la Spec son RF-52, RN-15 y RN-18, las tres presentes.

## Archivos probables
| Ruta | Estado | Por qué |
|---|---|---|
| `src/app/api/crm/etapas/route.ts` | existe | Sospechoso principal del 502 (`crearProveedorCrm` y `Response.json(r.body, …)`) |
| `src/app/api/crm/etapas/route.test.ts` | a crear | El issue pide un test de la ruta: hoy no existe ninguno que cubra la ruta |
| `src/lib/crm-etapas.ts` | existe | Librería de la pasada, solo si hace falta para que no se caiga |
| `src/lib/crm-etapas.test.ts` | existe | Prueba de la librería; no se toca salvo que el cambio lo exija |
| `src/lib/proveedores/hubspot-crm.ts` | existe | `negociosModificadosDesde`: llamada real a HubSpot que podría lanzar sin atrapar |
| `n8n/workflows/pruebas/embudo-crm-etapas.json` | existe | `catch` que traga el error y deja la corrida en Success |
| `src/lib/recordatorios-n8n.test.ts` o prueba de copia de workflows | a revisar | Si el JSON de n8n cambia, su prueba de copia idéntica debe seguir verde (no localizada aún; el redactor la confirma) |

Riesgo previsible: `src/app/api/**` es capa de servidor (medio). `n8n/workflows/**` es alto según la skill `plataforma-automatizacion` (el juicio no puede bajarlo). El flujo corregido hay que republicarlo a mano en el n8n de producción: eso es paso de `<responsable>`, no de la fábrica.

## Pedidos hermanos
Ninguno. El issue no deja nada a otro pedido.

## Dudas
- La prueba de copia del workflow `embudo-crm-etapas` no apareció en la búsqueda inicial. Confirmar cuál es antes de tocar el JSON.
- El nodo `embudo-crm-etapas.mjs` de `n8n/codigo/` no existe con ese nombre; el `catch` está inline en el JSON. Confirmar si el bloque puro va en otro archivo.
- Las dos sospechas (serialización de `r.body` y excepción no atrapada en HubSpot) las confirma o descarta el probador con un test, no la recepción.

## Bloqueos
Ninguno. El cambio no toca Spec, migraciones, propiedades de HubSpot ni `embudo-salidas`, todo fuera de alcance según el issue.

# Construcción · tarea 117 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/crm-etapas.ts` | M | El `catch` de `negociosModificadosDesde` captura el error y el log `crm_etapas_crm_fallido` suma `motivo`: el `message` del `Error` recortado a 300 caracteres (`MAX_MOTIVO`), o `"sin detalle"` si lo lanzado no es un `Error` (`motivoDelFallo`). La respuesta sigue siendo `fallo(502)` → `{ ok: false }` (C1, C3, C4, C5) |
| `n8n/codigo/crm-etapas.mjs` | M | El bloque puro suma `pasadaEtapas({ httpRequest, crypto, app, secreto, ahoraMs })`: firma `{}`, hace `POST <app>/api/crm/etapas` y devuelve el resumen (objeto o texto JSON); si `httpRequest` rechaza, lanza `Error("La pasada de etapas del CRM falló (estado <httpCode \| response.status \| sin dato>): <mensaje>")`. Se exporta junto a `firmar` (C6, C7) |
| `n8n/codigo/crm-etapas.d.mts` | M | Tipos de `pasadaEtapas` y de la petición (`PeticionPasada`), para que el test la importe desde TypeScript |
| `n8n/workflows/pruebas/embudo-crm-etapas.json` | M | El `jsCode` del nodo copia el bloque nuevo (idéntico) y fuera del bloque solo arma `app` desde `$env.APP_URL` y llama `await pasadaEtapas({ httpRequest: (peticion) => this.helpers.httpRequest(peticion), crypto, app, secreto: $env.N8N_HMAC_SECRET, ahoraMs: Date.now() })`, sin `catch` propio ni `ok: false`: si falla, la ejecución de n8n termina en error (C8). Mismos nodos, `active: false`, sin credenciales |

`src/app/api/crm/etapas/route.ts`, `src/lib/proveedores/**` y los tres archivos de test no se tocaron (alcance NO y candado).

## Criterios → test que lo cubre
Todo en verde con `pnpm exec vitest run src/lib/crm-etapas-ruta.test.ts src/lib/crm-etapas.test.ts src/lib/crm-etapas-n8n.test.ts src/lib/n8n-sin-negocio.test.ts` → 4 archivos, 34 casos pasados.
- C1 → `src/lib/crm-etapas-ruta.test.ts` › «#117 C1 · HubSpot sin permiso de negocios: 502 con su motivo en el log»
- C2 → `src/lib/crm-etapas-ruta.test.ts` › «#117 C2 · pipeline default sin negocios: 200 y nada que aplicar» (ya pasaba: descarta que la ruta cause el 502)
- C3 → `src/lib/crm-etapas-ruta.test.ts` › «#117 C3 · pipeline sin la etiqueta: 502 con su motivo en el log»
- C4 → `src/lib/crm-etapas.test.ts` › «#117 C4 · el CRM caído deja su motivo en el log y no en la respuesta»
- C5 → `src/lib/crm-etapas.test.ts` › «#117 C5 · el motivo se recorta a 300 caracteres y sin Error dice sin detalle»
- C6 → `src/lib/crm-etapas-n8n.test.ts` › «#117 C6 · la pasada devuelve el resumen de la app»
- C7 → `src/lib/crm-etapas-n8n.test.ts` › «#117 C7 · la pasada fallida lanza con el estado y el mensaje»
- C8 → `src/lib/crm-etapas-n8n.test.ts` › «#117 C8 · el nodo no se traga el error», con «C15» y «C16» en verde
- C9 → `src/lib/n8n-sin-negocio.test.ts` (11 casos en verde; los textos nuevos no usan ninguna palabra de `CAMPOS_NEGOCIO`)

Además: `pnpm typecheck` sin errores (el TS2305 esperado se fue) · `eslint` sobre `src/lib/crm-etapas.ts` y
`n8n/codigo/crm-etapas.mjs` sin avisos · `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/117/01-spec.md` → 0
(«SIN PLANTILLAS») · `node scripts/fabrica/alcance.mjs verificar 117` → CE1, CE2 y CE3 OK, carril `sin-ui`.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: vuelta 1.

## Desvíos
- Ninguno.

## Notas para el PR (fuera del alcance de código, FA-128)
- **Paso de Sergio (n8n iapro · PRODUCCIÓN, flujo `embudo-crm-etapas`):** abrir el nodo «Pasada de etapas del CRM»,
  reemplazar su código entero por el `jsCode` de `n8n/workflows/pruebas/embudo-crm-etapas.json` y guardar. No importar
  el archivo sobre el flujo guardado (n8n agrega nodos en vez de reemplazarlos). Spec de la tarea §6.
- **Paso de Sergio (HubSpot, S1):** sumar los alcances `crm.objects.deals.read` y `crm.objects.deals.write` a la
  aplicación privada «Embudo iapro»; si HubSpot entrega un token nuevo, pegarlo en `HUBSPOT_TOKEN` de Railway production.
- `brain:check` muestra un aviso previo ajeno a esta tarea: `.claude/agents/revisor-ux.md` con 61 líneas (máximo 60).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

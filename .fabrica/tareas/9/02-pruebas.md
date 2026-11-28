# Pruebas · tarea 9 · vuelta 0

## Comando y resumen
`pnpm exec vitest run src/lib/calendly-webhook.test.ts src/lib/recordatorios.test.ts src/lib/calendly-suscribir.test.ts`
→ 3 archivos fallidos, 0 casos corridos. Todos fallan por la razón permitida: importan módulos que la spec crea
(`@/lib/calendly-webhook`, `@/lib/recordatorios`, `scripts/calendly-suscribir.mjs`). Extracto:
`Cannot find package '@/lib/calendly-webhook'`.

`pnpm typecheck`: los únicos errores de mis archivos son TS2307 por esos mismos tres módulos aún inexistentes.

## Contrato que fijan los tests (la spec dice «p. ej.»; el constructor debe respetarlo)
- `manejarWebhookCalendly({ cuerpo, firma, secreto, token, fetchImpl, sleep, ahora, logger })` → `{ status, body }`.
- `manejarPendientes({ firma, secreto, token, fetchImpl, sleep, ahora, logger })` y
  `manejarEnviado({ cuerpo, firma, secreto, token, fetchImpl, sleep, ahora, logger })` en `src/lib/recordatorios.ts`.
- `calcularPendientes(contactos, ahora)`: `contactos` = objetos planos de propiedades de HubSpot (`email`, `iapro_*`);
  devuelve `Array<{ contacto, tipo: "24h" | "1h" }>`.
- `ahora` es un `Date`; `firma` es `string | undefined`; `secreto` o `token` `undefined` = ausente.
- `logger` = `{ log, error }` (el evento puede salir por cualquiera); las líneas son JSON con `evento`, y `ruta` en
  `recordatorios_sin_config` y `recordatorios_hubspot_fallido`. `cita_hubspot_fallida` lleva `status` e `intentos`, y
  las dos `cita_*` llevan en la línea el email y `iapro_cita_inicio` (el cuerpo del upsert).
- Búsqueda: POST a `.../crm/v3/objects/contacts/search` con `filterGroups[].filters` (EQ y BETWEEN con `value` y
  `highValue`) y `properties`; paginación con `after`. Lectura: GET con `idProperty=email` en la URL.
- `scripts/calendly-suscribir.mjs` exporta `suscribirWebhookCalendly({ token, secreto, url, fetchImpl })` → URI de la suscripción.

## Tabla
| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | src/lib/calendly-webhook.test.ts | C1 · reserva | Cannot find package '@/lib/calendly-webhook' |
| C2 | src/lib/calendly-webhook.test.ts | C2 · firma inválida (401) | ídem |
| C3 | src/lib/calendly-webhook.test.ts | C3 · firma ausente, mal formada o vencida | ídem |
| C4 | src/lib/calendly-webhook.test.ts | C4 · reprogramación | ídem |
| C5 | src/lib/calendly-webhook.test.ts | C5 · cancelación | ídem |
| C6 | src/lib/calendly-webhook.test.ts | C6 · evento ajeno o cuerpo inválido | ídem |
| C7 | src/lib/calendly-webhook.test.ts | C7 · sin HubSpot el dato queda en los logs | ídem |
| C8 | src/lib/calendly-webhook.test.ts | C8 · sin secreto responde 503 | ídem |
| C9 | src/lib/recordatorios.test.ts | C9 · sin secretos responde 503 | Cannot find package '@/lib/recordatorios' |
| C10 | src/lib/recordatorios.test.ts | C10 · firma de n8n inválida (401) | ídem |
| C11 | src/lib/recordatorios.test.ts | C11 · búsqueda de citas en HubSpot | ídem |
| C12 | src/lib/recordatorios.test.ts | C12 · ventanas de RN-06 y RN-07 | ídem |
| C13 | src/lib/recordatorios.test.ts | C13 · no repite lo ya enviado | ídem |
| C14 | src/lib/recordatorios.test.ts | C14 · ignora canceladas | ídem |
| C15 | src/lib/recordatorios.test.ts | C15 · no depende del consentimiento de marketing | ídem (el `grep -c` de C15 lo corre el gate) |
| C16 | src/lib/recordatorios.test.ts | C16 · respuesta y plantilla de 24 h | ídem |
| C17 | src/lib/recordatorios.test.ts | C17 · plantilla de 1 h | ídem |
| C18 | src/lib/recordatorios.test.ts | C18 · hora de Chile en invierno (fija `TZ=UTC` en el test) | ídem |
| C19 | src/lib/recordatorios.test.ts | C19 · HubSpot no disponible en pendientes | ídem |
| C20 | src/lib/recordatorios.test.ts | C20 · marca el envío una sola vez | ídem |
| C21 | src/lib/recordatorios.test.ts | C21 · cuerpo inválido o contacto inexistente | ídem |
| C22 | src/lib/recordatorios.test.ts | C22 · HubSpot no disponible en enviado | ídem |
| C27 | src/lib/calendly-suscribir.test.ts | C27 · suscribe el webhook | Cannot find module '../../scripts/calendly-suscribir.mjs' |
| C28 | src/lib/calendly-suscribir.test.ts | C28 · errores del script sin filtrar el token | ídem |

## Cn sin test vitest (con su comando)
- C23, C24, C26, C30: greps y `git diff` de la spec (los corre el gate o el auditor tal como están escritos).
- C25: `pnpm build` (gate).
- C29: `env -u CALENDLY_TOKEN -u CALENDLY_WEBHOOK_SECRET node scripts/calendly-suscribir.mjs https://ejemplo.up.railway.app/api/calendly; echo "salida=$?"` (Node puro: vitest no ejecuta el arranque del archivo).
- La parte de C15 «el archivo no nombra la propiedad»: `grep -c "iapro_consentimiento_marketing" src/lib/recordatorios.ts` debe imprimir `0`.

## Candado (el constructor no puede editarlos)
- src/lib/calendly-webhook.test.ts
- src/lib/recordatorios.test.ts
- src/lib/calendly-suscribir.test.ts

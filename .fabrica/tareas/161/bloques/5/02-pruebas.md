# Pruebas · tarea 161 · bloque 5/5 · INT-1 (integración)

**Estas pruebas nacen en verde, no en rojo.** INT-1 no agrega comportamiento (spec §1 y §3): los bloques 1 a 4 ya
están construidos y el único archivo de §4 es la prueba. No hay nada que el constructor tenga que escribir en `src/`.
No se encontró ningún fallo de integración.

## Criterio → test
Archivo: `src/lib/integracion-replica-a.test.ts`.

| Cn | Caso | Falla con |
|---|---|---|
| C1 | «C1 · salud trae commit y configuracion juntos y conserva su 200 y su 503» | pasa |
| C2 | «C2 · quien llama sin sesión no ve ningún valor de variable, solo el commit» | pasa |
| C3 | «C3 · lo que el arranque suscribe, la salud lo ve suscrito» | pasa |
| C4 | «C4 · el arranque no toca la caché de la salud y se ve a las 24 horas» | pasa |
| C5 | «C5 · una suscripción desactivada no se toca y la salud dice no_suscrito» | pasa |
| C6 | «C6 · con token y sin secreto no se crea y la salud lo muestra» | pasa |
| C7 | «C7 · en dev el lead llega al espejo y nada toca HubSpot ni Calendly» | pasa |
| C8 | «C8 · con el espejo elegido la salud no lee las propiedades del portal» | pasa |

## Comandos corridos
- `pnpm exec vitest run src/lib/integracion-replica-a.test.ts` → 8 pasados · 0 fallidos.
- `pnpm typecheck` → sin errores. `pnpm exec eslint src/lib/integracion-replica-a.test.ts` → sin errores.

## Criterios sin test (comandos de la spec, corridos en esta pasada)
| Cn | Por qué sin vitest | Resultado |
|---|---|---|
| C9 | guardia existente y `grep` sobre el código | `n8n-sin-negocio.test.ts` 11 pasados; el `grep` da `src/lib/hubspot.ts` y `src/lib/proveedores/hubspot-crm.ts` |
| C10 | es el build | `pnpm build` código 0 y 0 líneas con `calendly_webhook_`. No se verificó qué variables tenía el entorno de la sesión |
| C11 | `git diff` | salida vacía |
| C12 | `grep` sobre `README.md` | `1`, `1`, `1`, `2`, `0` (lo esperado) |

## Límite de esta verificación
No se comprobó por mutación que los 8 casos se pongan en rojo al romper un bloque: el candado rechazó la copia de la
carpeta `src` a un directorio desechable y no se insistió. Las aserciones de ausencia llevan su gemelo de presencia.

## Candado (el constructor no puede editarlos)
- src/lib/integracion-replica-a.test.ts

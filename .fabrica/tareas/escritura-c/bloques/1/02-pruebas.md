# Pruebas en rojo · bloque 1/6 · RF-51 (tarea escritura-c)

## Cn → test → falla con

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `src/lib/migracion-crm-negocio.test.ts` | RF-51 · C1 · la migración solo agrega crm_negocio_id y no cambia las anteriores | `la migración existe y no está vacía: expected '' not to be ''` |
| C2 | `src/lib/migracion-crm-negocio.test.ts` | RF-51 · C2 · la migración entra al registro como pendiente | `fila de la migración en el registro: expected undefined to be defined` |
| C3 | `src/lib/salidas.test.ts` | RF-51 · C3 · la salida de negocio crea el negocio y guarda crm_negocio_id | `expected '…salidas?select=…' to contain 'tipo=in.(upsert_contacto,negocio,mover_negocio)'` |
| C4 | `src/lib/salidas.test.ts` | RF-51 · C4 · con el negocio ya creado la salida se cierra sin llamar al CRM | PATCH sin `id_externo: "9001"` (hoy trata la fila como `upsert_contacto` y nace hecha) |
| C5 | `src/lib/salidas.test.ts` | RF-51 · C5 · la salida de mover_negocio mueve el negocio guardado | `expected "vi.fn()" to be called 1 times, but got 0 times` (moverNegocio) |
| C6 | `src/lib/salidas.test.ts` | RF-51 · C6 · mover sin negocio suma un intento y no bloquea la pasada | `expected '…salidas?id=eq…&estado=eq.pendiente' to contain 'intentos=eq.1'` |
| C7 | `src/lib/salidas.test.ts` | RF-51 · C7 · encolarMoverNegocio es idempotente por clave | `TypeError: encolarMoverNegocio is not a function` (la crea la spec) |
| C8 | `src/lib/salidas.test.ts` | RF-51 · C8 · calificado no encola un movimiento | `TypeError: encolarMoverNegocio is not a function` (la crea la spec) |
| C9 | `src/lib/proveedores/hubspot-crm.test.ts` | RF-51 · C9 · asocia el negocio al contacto por email | `Target cannot be null or undefined` (`cuerpo.associations` no existe) |
| C10 | `src/lib/proveedores/hubspot-crm.test.ts` | RF-51 · C10 · sin el pipeline lanza CrmSinPipeline (y su gemelo «sin la etapa pedida…») | `la clase de error existe: expected undefined to be defined` (`CrmSinPipeline` la crea la spec) |
| C10 | `src/lib/salidas.test.ts` | RF-51 · C10 · sin el pipeline la salida espera pendiente sin gastar intentos | gemelo de presencia: el adaptador nunca busca el pipeline (la pasada no lee `negocio`) |
| C11 | `src/lib/integracion-cerebro.test.ts` | C13 · una salida de negocio con el CRM sin pipeline espera pendiente | `expected '…salidas?select=…' to contain 'tipo=in.(upsert_contacto,negocio,mover_negocio)'` |

## Comando y resumen

`pnpm exec vitest run src/lib/migracion-crm-negocio.test.ts src/lib/salidas.test.ts src/lib/proveedores/hubspot-crm.test.ts src/lib/integracion-cerebro.test.ts`

Resultado: 13 fallidos (todos de RF-51) y el resto de los casos de esos archivos, que ya existían, pasan.
Por archivo: migración 2/2 fallan · salidas 7 nuevos fallan (los 13 anteriores pasan) · hubspot-crm 3 nuevos fallan (los demás pasan) · integración 1 falla (C13; los otros 13 pasan).

`pnpm typecheck`: solo dos errores, ambos por símbolos que la spec crea y el constructor debe exportar:
`CrmSinPipeline` (`src/lib/proveedores/crm.ts`) y `encolarMoverNegocio` (`src/lib/salidas.ts`).

## Decisiones de las pruebas que el constructor debe seguir

- **Firma de `encolarMoverNegocio`** (la spec no la fija): `encolarMoverNegocio({ leadId, etapa }, config, opciones?)`, igual de forma que `encolarSalida`; nunca lanza y con `calificado` no llama a Supabase.
- **Log de la falta de pipeline:** `{"evento":"crm_sin_pipeline",…}` por `logger.error` o `logger.log` (las pruebas leen ambos), sin email ni token. En la pasada de C13 de integración debe salir en cada pasada.
- **`CrmSinPipeline`** también cubre la etapa que falta en el pipeline (`moverNegocio` y `crearNegocio`), no solo el pipeline ausente. Una etapa sin etiqueta (`calificado`) sigue siendo un `Error` normal (C13 del adaptador, ya existente).
- **Lectura de la cola `crm`:** en las pruebas se reconoce por `destino=eq.crm`; la URL lleva `tipo=in.(upsert_contacto,negocio,mover_negocio)`, y `lead_id` y `crm_negocio_id` entre las columnas (la de `leads(...)`).
- **`naceHecha` solo para `upsert_contacto`:** el lead de C3 viene sincronizado después de nacer la salida y aun así debe crear el negocio.
- **PATCH de C3:** el primero va a `leads?id=eq.<lead_id de la salida>&crm_negocio_id=is.null`, el segundo cierra la salida.
- El caso «C9 · cada columna que la cola usa existe en las migraciones» de `integracion-cerebro.test.ts` se amplió para aceptar `crm_negocio_id` desde `20261221120000_crm_negocio_id.sql`; sin esa ampliación, la columna nueva en la lectura lo dejaba rojo.
- Se reemplazó el caso «C25 · las salidas de negocio esperan pendientes…» y los dos casos viejos que buscaban `tipo=eq.upsert_contacto` ahora buscan `destino=eq.crm`.

## Cn sin test

Ninguno: los 11 criterios tienen caso vitest.

## Candado (el constructor no puede editarlos)

- `src/lib/migracion-crm-negocio.test.ts` (nuevo)
- `src/lib/salidas.test.ts`
- `src/lib/proveedores/hubspot-crm.test.ts`
- `src/lib/integracion-cerebro.test.ts`

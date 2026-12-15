# Pruebas · tarea 66 · bloque 4/4 · INT-1 (integración de la tanda A)

Archivo de test: `src/lib/integracion-cerebro.test.ts` (nuevo). Supabase y HubSpot son dobles en memoria dentro del
propio archivo; `fetch` global simulado; reloj con `vi.useFakeTimers({ toFake: ["Date"] })`; rutas importadas de nuevo
en cada caso (`vi.resetModules()`). Los casos comparten estado y corren en orden; C8 parte de una copia del estado de C6
y devuelve el actual al terminar; C9 y C14 miran todo el recorrido y van al final del archivo.

| Cn | Archivo de test | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | src/lib/integracion-cerebro.test.ts | C1 · solo n8n con su firma entra a la cola | no falla: los bloques 1 a 3 ya cumplen (verde) |
| C2 | idem | C2 · n8n solo llama a las rutas de la cola que existen | no falla (verde) |
| C3 | idem | C3 · ninguna clave pública entra y service_role puede lo que la cola usa | no falla (verde) |
| C4 | idem | C4 · paso 1 de escritura: queda en Supabase con su oferta y su salida crm pendiente | no falla (verde) |
| C5 | idem | C5 · la salida del paso 1 nace hecha sin llamar al CRM | no falla (verde) |
| C6 | idem | C6 · paso 2 con HubSpot caído: la persona sigue y la salida queda pendiente | no falla (verde) |
| C7 | idem | C7 · la pasada de la app reintenta lo que HubSpot no recibió, con los datos del lead | no falla (verde) |
| C8 | idem | C8 · con el CRM en ninguno la salida espera sin perder intentos | no falla (verde) |
| C9 | idem | C9 · cada columna que la cola usa existe en las migraciones | no falla (verde) |
| C10 | idem | C10 · un correo encolado llega a n8n armado para Brevo, sin el teléfono | no falla (verde) |
| C11 | idem | C11 · n8n confirma el correo una vez y la confirmación repetida no cambia nada | no falla (verde) |
| C12 | idem | C12 · cinco errores de n8n dejan el correo fallida y fuera de la cola | no falla (verde) |
| C13 | idem | C13 · una salida de negocio espera pendiente sin tocar el CRM | no falla (verde) |
| C14 | idem | C14 · la cola no deja datos personales ni claves en los logs ni en las URL de Supabase | no falla (verde) |

Esto no es un rojo: es un bloque de integración y las piezas de los bloques 1 a 3 ya existen, así que la prueba nace
en verde. Eso confirma que se unen sin cambios; por eso las filas condicionales de §4 (`src/lib/salidas.ts` y la
migración) no hacen falta y el constructor no tiene nada que tocar para este bloque. Cada criterio de ausencia lleva su
gemelo de presencia dentro del caso (FA-97).

## Comandos
- `pnpm exec vitest run src/lib/integracion-cerebro.test.ts` → 1 archivo, 14 pasados, 0 fallidos.
- `pnpm typecheck` → sin errores.

## Cn sin test
Ninguno. CE1 a CE4 los mide `alcance.mjs verificar 66`, no este archivo.

## Candado
Archivos de test creados o tocados (el constructor no puede editarlos):
- `src/lib/integracion-cerebro.test.ts`

# Construcción · tarea 66 · bloque 4/4 (INT-1) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno) | — | Bloque de integración: `src/lib/integracion-cerebro.test.ts` (candado, commit `ed0433c`) pasa entero con lo que construyeron los bloques 1 a 3. Las filas condicionales de §4 (`src/lib/salidas.ts` si C7, C9 o C13 fallaban; la migración `20261214120000_embudo_escritura.sql` si C3 fallaba) no se usan porque ninguno de esos criterios falla. Alcance NO respetado: no se tocaron `route.ts`, `registroLead.ts`, `hubspot.ts`, `firma.ts`, `proveedores/**` ni `n8n/**` |

## Criterios → test que lo cubre
Todos en `src/lib/integracion-cerebro.test.ts`, verdes en local con `pnpm exec vitest run src/lib/integracion-cerebro.test.ts` (1 archivo, 14 pasados, 0 fallidos):
- INT-1 · C1 → «C1 · solo n8n con su firma entra a la cola»
- INT-1 · C2 → «C2 · n8n solo llama a las rutas de la cola que existen»
- INT-1 · C3 → «C3 · ninguna clave pública entra y service_role puede lo que la cola usa»
- INT-1 · C4 → «C4 · paso 1 de escritura: queda en Supabase con su oferta y su salida crm pendiente»
- INT-1 · C5 → «C5 · la salida del paso 1 nace hecha sin llamar al CRM»
- INT-1 · C6 → «C6 · paso 2 con HubSpot caído: la persona sigue y la salida queda pendiente»
- INT-1 · C7 → «C7 · la pasada de la app reintenta lo que HubSpot no recibió, con los datos del lead»
- INT-1 · C8 → «C8 · con el CRM en ninguno la salida espera sin perder intentos»
- INT-1 · C9 → «C9 · cada columna que la cola usa existe en las migraciones»
- INT-1 · C10 → «C10 · un correo encolado llega a n8n armado para Brevo, sin el teléfono»
- INT-1 · C11 → «C11 · n8n confirma el correo una vez y la confirmación repetida no cambia nada»
- INT-1 · C12 → «C12 · cinco errores de n8n dejan el correo fallida y fuera de la cola»
- INT-1 · C13 → «C13 · una salida de negocio espera pendiente sin tocar el CRM»
- INT-1 · C14 → «C14 · la cola no deja datos personales ni claves en los logs ni en las URL de Supabase»

Verificación adicional (15-dic-2026, esta vuelta):
- `pnpm typecheck` → sin errores (`next typegen && tsc --noEmit`, salida 0).
- `pnpm exec vitest run` (suite entera, para descartar que el `fetch` global simulado o `vi.stubEnv` del archivo nuevo interfieran con otros) → 30 archivos, 307 pasados.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/66/01-spec.md` → «SIN PLANTILLAS», salida 0.
- Sin `.skip`, `.todo`, `.only` ni `it.fails` en el archivo (Grep).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: vuelta 1.

## Desvíos
- Ninguno. La premisa de 02-pruebas.md («nace en verde: el constructor no tiene nada que tocar») se midió antes de aceptarla (FA-48) y se confirmó.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. Nota menor, no bloquea: el modelo de Supabase en memoria ordena `order=` con `localeCompare` sobre texto (sirve para `creado_en` ISO, que es lo único que la cola ordena hoy); si una tanda siguiente ordena por una columna numérica, ese doble habrá que ajustarlo en su propia prueba.

## Notas fuera de alcance (FA-128)
- Choque heredado de §6 de la spec (Spec RF-44 y skill `plataforma-automatizacion` §Estado de hoy ponen a n8n ejecutando el destino `crm`; la Respuesta INT-1 · P1 lo deja en la app). El código sigue la respuesta; alinear la letra de la Spec y la skill es trabajo de Sergio fuera de esta tarea.

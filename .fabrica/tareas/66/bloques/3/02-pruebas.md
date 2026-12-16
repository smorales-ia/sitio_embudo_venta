# Pruebas en rojo · tarea 66 · bloque 3/4 (RF-44, RN-15, RN-16)

## Comando
`pnpm exec vitest run src/lib/salidas.test.ts src/lib/salidas-rutas.test.ts src/lib/salidas-n8n.test.ts src/lib/n8n-sin-negocio.test.ts src/lib/registroLead.test.ts`
→ Test Files 4 failed | 1 passed · Tests 2 failed | 21 passed (los 3 archivos de RF-44 no corren ningún caso: fallan al importar).
`pnpm typecheck`: solo 3 errores en mis archivos, todos `TS2307` por módulos que la spec crea (`@/lib/salidas` ×2 y `n8n/codigo/salidas.mjs`). Los tipos finos de las llamadas quedan por comprobar cuando existan.

## Contrato que asumen las pruebas (el constructor lo implementa tal cual)
La spec no fija las firmas; las pruebas las fijan así (patrón de `src/lib/email/rutas.ts`):
- `manejarPendientesSalidas({ cuerpo, firma, secreto, supabase, crm, ahora: Date, fetchImpl, sleep, logger })` → `RespuestaRuta`. `crm: ProveedorCrm | null`.
- `manejarHechaSalida({ cuerpo, firma, secreto, supabase, ahora: Date, fetchImpl, sleep, logger })` → `RespuestaRuta`.
- `encolarSalida({ destino, tipo, clave, carga, leadId }, supabaseConfig, { fetchImpl, sleep })` → `Promise<{ ok: boolean, … }>`, nunca lanza.
- `logger` = `{ log, error }` (como `registrarLead`); `ahora` es un `Date`.
- `n8n/codigo/salidas.mjs` exporta `firmar(crypto, cuerpo, secreto, ahoraMs)`, `mensajeBrevoSalida(salida, remitente, responderA?)` y `peticionMeta(salida)`, con su `.d.mts`.
- PATCH a `/rest/v1/salidas?id=eq.<id>&estado=eq.pendiente[&intentos=eq.<n>]` con cuerpos exactos de C7 a C12, C15 y C16.

## Cn → archivo → caso → falla con
| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| RF-44 C1 a C3 | `src/lib/salidas-rutas.test.ts` | C1 · 503 sin secreto · C2 · 401 sin firma o con firma que no calza · C3 · 503 sin Supabase | `Cannot find package '@/lib/salidas'` (módulo que crea la spec) |
| RF-44 C4 a C13, C25 | `src/lib/salidas.test.ts` | C4 · pide hasta 50 pendientes… · C5 · arma cada destino: correo · C6 · … social · C7 · una carga incompleta… · C8 · nace hecha… · C9 · reintenta lo que HubSpot no recibió… · C10 · un fallo del CRM… · C11 · con el CRM en ninguno… · C12 · no entrega más de 5 intentos… · C13 · Supabase caído responde 502… · C25 · las salidas de negocio esperan… | `Cannot find package '@/lib/salidas'` |
| RF-44 C14 a C17 | `src/lib/salidas-rutas.test.ts` | C14 · cuerpo inválido responde 400 · C15 · marca hecha con su id externo · C16 · un error suma un intento · C17 · idempotente… y 404 | `Cannot find package '@/lib/salidas'` |
| RF-44 C18, C19 | `src/lib/salidas.test.ts` | C18 · idempotente por clave · C19 · la tabla salidas guarda el id externo | `Cannot find package '@/lib/salidas'` (C19, una vez exista el módulo, falla por `id_externo` ausente en la migración) |
| RF-44 C20 a C24 | `src/lib/salidas-n8n.test.ts` | C20 a C24 (copia idéntica, firma, sin secretos ni IF, mensaje Brevo, petición Meta) | `Cannot find module '../../n8n/codigo/salidas.mjs'` |
| RN-15 C1 | `src/lib/n8n-sin-negocio.test.ts` | C1 · recorre todos los workflows… | `expected [ 'embudo-email-envios.json', …(2) ] to include 'embudo-salidas.json'` |
| RN-15 C8 | `src/lib/n8n-sin-negocio.test.ts` | C8 · la cola de salida no habla directo… | `"existe": true` esperado, recibido `false` (`src/lib/salidas.ts`) |
| RN-15 C2 a C7, C9 a C11 | `src/lib/n8n-sin-negocio.test.ts` | C2 · … C11 | verdes de entrada, como dice la spec (guardias; el código de hoy ya cumple) |
| RN-16 C1 a C5 | `src/lib/registroLead.test.ts` | C1 · con oferta escritura y HubSpot caído responde 202… · C2 · … no toca salidas… · C3 · … queda en los logs · C4 · … Supabase caído o sin configurar… · C5 · … sin red nunca lanza… | verdes de entrada: `registrarLead` ya cumple (spec RN-16 §6, bloques 1 y 2 construidos) |

## Cn sin test
- RN-16 C6 (los 5 casos de hoy siguen y el diff solo agrega): lo comprueba `pnpm exec vitest run src/lib/registroLead.test.ts` (los 5 nombres pasan, sin tocar ninguna línea existente: solo agregué un bloque al final) y `git diff origin/dev...HEAD -- src/lib/registroLead.test.ts ':(exclude).fabrica'` sin líneas `-`. No es un caso vitest.
- Criterios estándar CE1 a CE4: los mide `node scripts/fabrica/alcance.mjs verificar 66`.

## Candado (archivos de test creados o tocados; el constructor no puede editarlos)
- `src/lib/salidas.test.ts` (nuevo)
- `src/lib/salidas-rutas.test.ts` (nuevo)
- `src/lib/salidas-n8n.test.ts` (nuevo)
- `src/lib/n8n-sin-negocio.test.ts` (nuevo)
- `src/lib/registroLead.test.ts` (solo se agregó un `describe` al final)

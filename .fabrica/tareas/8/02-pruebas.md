# Pruebas en rojo · tarea 8

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | src/lib/lead.test.ts | C1 · contactoSchema acepta un contacto sin teléfono | `expected true to be false` ("telefono" aún está en data) |
| C2 | src/lib/lead.test.ts | C2 · contactoSchema da mensajes por campo sin teléfono | claves esperadas sin `telefono`, llega con 5 claves |
| C3 | src/lib/lead.test.ts | C3 · textos del paso de contacto y de la pantalla del celular | `campos` trae `telefono`; `pasoCelular` no existe aún |
| C4 | src/lib/lead.test.ts | telefonoSchema › C4 · normaliza con +56 por defecto | pasa hoy (comportamiento que se conserva) |
| C5 | src/lib/lead.test.ts | telefonoSchema › C5 · rechaza con el mensaje de hoy | `TypeError: Cannot read properties of undefined (reading 'error')` (falta `pasoCelular`) |
| C6 | src/lib/embudo.test.ts | C6 · el celular va entre el plazo y la agenda | `Cannot find package '@/lib/embudo'` (lo crea la spec) |
| C7 | src/lib/embudo.test.ts | C7 · solo quien califica ve el celular (2 casos) | ídem |
| C8 | src/lib/embudo.test.ts | C8 · la 4.ª llamada lleva solo email, paso agenda y celular | ídem |
| C9 | src/lib/hubspot.test.ts | C9 · envía phone con paso agenda | pasa hoy: hubspot.ts ya mapea phone (spec §2) |
| C10 | src/lib/hubspot.test.ts | C10 · la llamada del celular hace upsert con phone | pasa hoy (ídem) |
| C11 | src/lib/hubspot.test.ts | C11 · sin token, el celular queda en los logs con 202 | pasa hoy (ídem) |
| C12 | src/lib/lead.test.ts | C12 · el paso de contacto no envía phone | pasa hoy (el fixture ya no trae telefono); guarda la regresión |

## Comando
`pnpm exec vitest run src/lib/lead.test.ts src/lib/hubspot.test.ts src/lib/embudo.test.ts`
→ 5 fallidos, 39 pasados (más embudo.test.ts sin cargar por el módulo inexistente).
`pnpm typecheck`: solo 2 errores, ambos en mis archivos y por lo que la spec crea:
`embudo.test.ts` (módulo `@/lib/embudo`) y `lead.test.ts` (export `pasoCelular`).

## Cn sin test vitest
C13 a C16: componentes (ambiente node, sin dependencias de testing). Se verifican con los Grep y comandos de la spec
(`telefono` ausente en ContactStep, `@/lib/embudo` en Funnel, `enviarLead(leadDelCelular`, sin `await`,
`telefonoSchema`/`pasoCelular`/`aria-invalid`/`TituloPaso`/`BotonAtras` en CelularStep, `pnpm typecheck`).

## Candado (el constructor no puede editarlos)
- src/lib/lead.test.ts
- src/lib/hubspot.test.ts
- src/lib/embudo.test.ts

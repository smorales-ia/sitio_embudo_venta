# Pruebas en rojo · tarea 181 · bloque 1 · RF-96

Estado: rojo confirmado (10 casos nuevos fallan, los 845 restantes pasan; `pnpm typecheck` en verde).

## Nombres que el constructor debe exportar (la spec no los fija; los fijan estas pruebas)
| Archivo | Export | Forma |
|---|---|---|
| `src/content/email-campana.ts` | `avisoImportacionS1` | objeto (o listas anidadas) cuyas cadenas son **exactamente** los 10 textos de la tabla, ni una más; los nombres de las llaves son libres |
| `src/content/email-campana.ts` | `armarAvisoImportacionS1(motivo: string)` | `{ asunto, texto, html }`; motivo `""` da «sin detalle» |
| `src/lib/avisos.ts` | `pasadaAvisoImportacionS1(deps: AvisosDeps)` | `Promise<void>`, nunca lanza |

## Cn → prueba
| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C1 | `src/content/email-campana.test.ts` | RF-96 · C1 · los textos del aviso de la importación están tal cual en el diseño §6.9 | `falta avisoImportacionS1 en email-campana.ts` |
| C2 | `src/content/email-campana.test.ts` | RF-96 · C2 · arma el aviso con el motivo escapado y sin baja | `falta armarAvisoImportacionS1 en email-campana.ts` |
| C3 | `src/lib/avisos.test.ts` | RF-96 · C3 · avisa cuando la importación de S1 queda fallida | `falta pasadaAvisoImportacionS1 en avisos.ts` |
| C4 | `src/lib/avisos.test.ts` | RF-96 · C4 · no avisa dos veces por la misma salida | igual que C3 |
| C5 | `src/lib/avisos.test.ts` | RF-96 · C5 · sin EMAIL_AVISOS_DUENO queda solo en los logs | igual que C3 |
| C6 | `src/lib/avisos.test.ts` | RF-96 · C6 · sin salida fallida no avisa nada | igual que C3 |
| C7 | `src/lib/avisos.test.ts` | RF-96 · C7 · si Supabase o la cola fallan queda en los logs y se reintenta | igual que C3 |
| C8 | `src/lib/avisos.test.ts` | RF-96 · C8 · el aviso no lleva secretos y su clave no depende del reloj | igual que C3 |
| C9 | `src/lib/salidas.test.ts` | RF-96 · C9 · la pasada que deja la importación fallida encola el aviso | `expected [] to have a length of 1` (no hay alta del aviso) |
| C10 | `src/lib/salidas.test.ts` | RF-96 · C10 · si el aviso falla la cola responde igual | `expected [] to deep equally contain ... aviso_importacion_s1_supabase_fallido` |

Dentro de C3 va además el motivo `null` o vacío («sin detalle», spec §3); dentro de C7, el fallo de la lectura por
`clave` (spec §3: sin encolar y con el mismo log).

## Sin test
- C11: son los dos comandos de la spec, no una prueba nueva.

## Cambio en una prueba existente
`src/lib/salidas.test.ts` › «C12 · no entrega más de 5 intentos» (RF-44) exige `intentos=lt.5` en toda lectura de
`salidas` que no lleve `clave=`. La lectura de fallidas que pide la spec no lo lleva ni puede llevarlo: se excluye
`estado=eq.fallida` de ese barrido, como ya se excluía la de `clave=`. Se midió en una copia: sin el cambio, C12 se
pone en rojo con la construcción. El resto de C12 queda igual.

## Comandos
- `pnpm exec vitest run src/content/email-campana.test.ts src/lib/avisos.test.ts src/lib/salidas.test.ts` → 10 fallan,
  64 pasan.
- `pnpm exec vitest run` → 10 fallan, 845 pasan (62 archivos en verde, 3 en rojo).
- `pnpm typecheck` → en verde (los exports nuevos se importan de forma dinámica, así que los tipos no revisan sus firmas).
- En una copia desechable fuera del repo, con una implementación mínima: 855 de 855 pasan y `typecheck` en verde.

## Candado
- `src/content/email-campana.test.ts`
- `src/lib/avisos.test.ts`
- `src/lib/salidas.test.ts`

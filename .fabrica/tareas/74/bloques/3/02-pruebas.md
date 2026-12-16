# Pruebas en rojo · tarea 74 · bloque 3/7 · RF-46

## Cn → test
| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| RF-46 · C1 | `src/lib/ofertas/escritura.test.ts` | RF-46 · C1 · cada pregunta usa exactamente los valores de la tabla | TypeError: PREGUNTAS_ESCRITURA is not iterable |
| RF-46 · C2 | `src/lib/ofertas/escritura.test.ts` | RF-46 · C2 · títulos y etiquetas de las 4 preguntas tal cual el diseño §12.3 | TypeError: flujoEscritura undefined (reading 'preguntas') |
| RF-46 · C3 | `src/lib/ofertas/escritura.test.ts` | RF-46 · C3 · encabezado, empresa, agenda y calificación de la oferta | TypeError: flujoEscritura undefined (reading 'oferta') |
| RF-46 · C4 | `src/lib/ofertas/escritura.test.ts` | RF-46 · C4 · el descarte de la oferta no manda a Instagram | TypeError: flujoEscritura undefined (reading 'descarte') |
| RF-46 · C5 | `src/lib/embudo-oferta.test.ts` | RF-46 · C5 · sin oferta el flujo es el del Diagnóstico de hoy | TypeError: flujoDe is not a function |
| RF-46 · C6 | `src/lib/embudo-oferta.test.ts` | RF-46 · C6 · 7 pantallas y solo quien califica ve el celular | TypeError: secuenciaDe is not a function |
| RF-46 · C7 | `src/lib/lead.test.ts` | RF-46 · C7 · el flujo de escritura manda oferta en las 4 llamadas | TypeError: leadDelContacto is not a function |
| RF-46 · C8 | `src/lib/lead.test.ts` | RF-46 · C8 · el descartado de la oferta queda en preguntas con su motivo | TypeError: leadDeLasPreguntas is not a function |
| RF-46 · C9 | `src/lib/lead.test.ts` | RF-46 · C9 · sin oferta los 4 cuerpos son los de hoy | TypeError: leadDelContacto is not a function |
| RF-46 · C10 | `src/lib/embudo-oferta.test.ts` | RF-46 · C10 · el lead de la oferta sale con oferta y nunca bloquea | TypeError: leadDelContacto is not a function |
| RF-46 · C11 | `src/lib/embudo-oferta.test.ts` | RF-46 · C11 · Funnel toma todo del flujo y /empezar sigue igual | ENOENT: src/app/escritura/empezar/page.tsx |

Todos fallan porque falta lo que la spec crea (S1); no por un mock mal armado.

## Comando y resumen
`pnpm exec vitest run src/lib/embudo-oferta.test.ts src/lib/lead.test.ts src/lib/ofertas/escritura.test.ts`
→ 11 fallidos (los RF-46) · 44 pasados (los de otros bloques y RF-42, intactos).

`pnpm typecheck`: los únicos errores de mis archivos son exportaciones que aún no existen (`flujoDe`, `flujoDiagnostico`,
`secuenciaDe`, `leadDelContacto`, `leadDeLasPreguntas`, `leadDelAgendado`, `flujoEscritura`, `PREGUNTAS_ESCRITURA`, el
3.er argumento de `leadDelCelular`) y los `any` implícitos que de ellos derivan; desaparecen al construirlos.

## Cn sin test
- C12: comandos `git diff origin/dev...HEAD -- <archivos del Diagnóstico> ':(exclude).fabrica'` (vacío) y `pnpm vitest run src/lib/embudo.test.ts src/lib/calificacion.test.ts` (código 0); mide que nada del Diagnóstico se tocó.
- C13: `pnpm build`, `PORT=3100 pnpm start`, `curl` de `/escritura/empezar` y `/empezar` con `grep -c`; `Funnel` es de cliente y no hay dependencias para renderizarlo en node.

## Candado
- `src/lib/ofertas/escritura.test.ts`
- `src/lib/lead.test.ts`
- `src/lib/embudo-oferta.test.ts`

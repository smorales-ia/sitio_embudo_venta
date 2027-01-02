# Pruebas en rojo · tarea 162 · bloque 6/6 · INT-1 (vuelta 0)

## Cn → test
Todos los casos están en `replica/integracion.test.mjs` (`node:test`, no vitest: `vitest.config.mts` no incluye `replica/`).
Cada caso se llama como dice la spec («INT-1 · Cn · …»).

| Cn | Caso | Falla con |
|---|---|---|
| C1 | la corrida completa llega hasta la primera etapa que falta | `runner.mjs no exporta correrReplica (INT-1)` |
| C2 | kit y guardia cortan antes del navegador | `runner.mjs no exporta correrReplica (INT-1)` |
| C3 | un email de otro dominio termina en NO CORRIÓ antes de abrir el navegador | `runner.mjs no exporta correrReplica (INT-1)` |
| C4 | con el ambiente production, la corrida termina en NO CORRIÓ sin navegador ni red | `runner.mjs no exporta correrReplica (INT-1)` |
| C5 | después de escribir el lead, DETENIDO y ninguna escritura más | `runner.mjs no exporta correrReplica (INT-1)` |
| C6 | una barrera que falla antes del primer POST deja NO CORRIÓ | `runner.mjs no exporta correrReplica (INT-1)` |
| C7 | una escritura que el filtro deja pasar enciende la marca | `runner.mjs no exporta correrReplica (INT-1)` |
| C8 | la cota de cada etapa sale del registro de etapas | `runner.mjs no exporta correrReplica (INT-1)` |
| C9 | una imagen limpia por paso, en orden y tras la guardia | `runner.mjs no exporta correrReplica (INT-1)` |
| C10 | sin ocultar los secretos no se sube la imagen y la cadena sigue | `runner.mjs no exporta correrReplica (INT-1)` |
| C11 | ningún secreto sale en el resumen, las notas ni las URL | `runner.mjs no exporta correrReplica (INT-1)` |
| C12 | el navegador por omisión une Chromium, CDP y la pestaña filtrada | `runner.mjs no exporta crearAbridor (INT-1)` |
| C13 | ninguna prueba sale a la red real | `ningún caso llegó a usar la red simulada` |
| C16 | la línea de comandos corre la réplica completa | `falta «production» en: RESULTADO: NO CORRIÓ · Causa: no hay cómo abrir el navegador` |

## Comandos corridos
- `node --test replica/integracion.test.mjs` → 14 pruebas, 0 pasan, 14 fallan (todas con `AssertionError`).
- `node --test "replica/**/*.test.mjs"` → 119 pruebas, 105 pasan (bloques 1 a 5), 14 fallan (las de este bloque).
- `pnpm typecheck` → sin errores. `pnpm exec eslint replica/integracion.test.mjs` → sin errores.
- `grep -cE 'railway\.app|supabase\.co|iapro\.cl|node:net|node:http' replica/integracion.test.mjs` → `0` (la parte
  de comando de C13).
- Los `spawn` y `WebSocket` simulados de C12 se probaron aparte contra `lanzarChromium`, `conectarCdp` y
  `crearPestana` reales: abren, navegan y cierran; con `Fetch.enable` en error rechazan.

## Cn sin test (se verifican con comando)
- **C14** (`pnpm replica:check`): una prueba que lo corra se llamaría a sí misma. Verifica: `pnpm replica:check`.
- **C15** (búsquedas y diff sobre la tanda completa): los tres comandos de la spec, tal como están escritos.

## Lo que las pruebas suponen (para el constructor)
- La red simulada responde con un `Response` real de Node 22.
- C2, C5 y C6 piden en el resumen lo que fija §3 de la spec: etapa, paso y, si detuvo una barrera, su id y su nombre
  («origen efectivo», «base correcta»).
- C11 pide además `[oculto]` en el resumen: la causa trae el mensaje de la etapa, ya limpio.
- C8 usa `mock.timers` sobre `setTimeout`: la cota de la etapa tiene que salir de ese temporizador.
- No editar `replica/integracion.test.mjs` con las direcciones de `ambientes.json`: las lee de ahí.

## Sin cobertura propia
- «`correr` usa por omisión el abridor de `crearAbridor()`» (§3): probarlo lanzaría un Chromium real; no tiene Cn.

## Sin verificar
No se probaron los casos contra una implementación terminada. Están comprobados el rojo, el lint, los tipos y los
simulados del navegador.

## Candado
- `replica/integracion.test.mjs` (creado)

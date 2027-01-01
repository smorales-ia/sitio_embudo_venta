# Pruebas en rojo · tarea 161 · bloque 2/5 (RF-92)

## Criterio → test
Todos los casos van en `src/lib/supabase.test.ts`, `describe("estadoSalud · commit (RF-92)")`.

| Cn | Archivo de test | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1 | src/lib/supabase.test.ts | «C1 · salud trae el commit cuando la variable está» | `to strictly equal` · falta `"commit": "0b078a2c…112233"` |
| C2 | src/lib/supabase.test.ts | «C2 · sin la variable dice desconocido y el resto no cambia» | `to strictly equal` · falta `"commit": "desconocido"` |
| C3 | src/lib/supabase.test.ts | «C3 · con el commit, todo lo que no es ok sigue en 503» | `to strictly equal` · falta `"commit": "0b078a2c…112233"` |
| C4 | src/lib/supabase.test.ts | «C4 · una variable vacía dice desconocido» | `to strictly equal` · falta `"commit": "desconocido"` |
| C5 | src/lib/supabase.test.ts | «C5 · el cuerpo solo trae ok, supabase y commit» | `expected [ 'ok', 'supabase' ] to deeply equal [ 'commit', 'ok', 'supabase' ]` |

Además se ajustaron los cuerpos esperados de los tres casos de «estadoSalud (tarea 119)» (`commit: "desconocido"`),
sin cambiar el estado que esperan. Hoy fallan por la misma razón.

## Comando corrido
`pnpm exec vitest run src/lib/supabase.test.ts src/lib/fin-de-linea.test.ts` → 16 pasados · 8 fallidos (los 5 casos
nuevos y los 3 ajustados, todos por la aserción del `commit` que falta; ningún fallo de import ni de mock).

`pnpm typecheck` → sin errores.

## Criterios sin test
- C6 · `pnpm typecheck` (paso del gate) · es una comprobación de tipos y vitest no los revisa. Hoy pasa; tiene que
  seguir pasando con `commit` declarado en `EstadoSalud`.

## Candado (el constructor no puede editarlos)
- src/lib/supabase.test.ts

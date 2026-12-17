# Construcción · tarea 87 · vuelta 1
Estado: BLOQUEADO — la Spec (docs/_md/Embudo_iapro_Especificacion_v0_4_0.md) está bajo el candado del constructor y no se puede editar

BLOQUEADO: el candado (`.claude/hooks/candado.mjs`) niega toda edición de `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` («la Spec y las fuentes canónicas», ruta fija de la tabla `FIJAS`). La spec de la tarea (§4) exige modificarla; no hay llave de tanda (es una tarea suelta) que la abra. No se rodeó el candado (ni `sed -i` ni scripts: FA-135). Sin cambios en la Spec tampoco se puede regenerar el mapa (`pnpm spec:mapa`), que depende de ella.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| docs/_md/Embudo_iapro_Especificacion_v0_4_0.md | sin cambios | 12 intentos de Edit rechazados por el candado |
| docs/brain/spec-mapa.md | sin cambios | depende del cambio anterior |

## Lo medido (para que quien aplique el cambio no repita)
- `git fetch origin dev main` hecho. `git ls-tree -r --name-only origin/main -- src/lib/integracion-cerebro.test.ts` imprime la ruta (tanda A en `main`). El mismo comando con `src/lib/integracion-escritura.test.ts` no imprime nada en `origin/main` (tanda B solo en `origin/dev`, donde sí existe).
- Texto por fila según C1 y C2 de la spec:
  - `construido (17-dic-2026)`: RF-42, RF-43, RF-44, RF-50, RN-15, RN-16.
  - `construido en dev (17-dic-2026)`: RF-45, RF-46, RF-47, RF-48, RF-49, RN-17.
- Cada fila tiene un solo `| pendiente |` en la celda «Estado» (columna 4 de 5), líneas de la Spec: RF-42 281, RF-43 282, RF-44 283, RN-15 287, RN-16 288, RF-45 294, RF-46 295, RF-47 296, RF-48 297, RF-49 298, RF-50 299, RN-17 303.
- Después del cambio: `pnpm spec:mapa` y `pnpm spec:check`.

## Criterios → test que lo cubre
- C1 a C6: no verificables, el cambio no se aplicó.

## Pendientes del aprobador (vuelta 2 o 3)
- ninguno (vuelta 1)

## Desvíos
- No se aplicó el alcance SÍ por el candado. Opciones para el director: (a) que `<responsable>` abra una excepción de candado para esa ruta en esta tarea, o (b) que el director aplique el cambio de las 12 celdas y regenere el mapa fuera del constructor.

## Tests que creo mal (no los toqué: decide el aprobador)
- ninguno

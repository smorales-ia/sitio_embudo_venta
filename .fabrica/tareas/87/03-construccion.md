# Construcción · tarea 87 · vuelta 1
Estado: BLOQUEADO — la Spec (docs/_md/Embudo_iapro_Especificacion_v0_4_0.md) está bajo el candado del constructor y no se puede editar

BLOQUEADO: el candado (`.claude/hooks/candado.mjs`) niega toda edición de `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` («la Spec y las fuentes canónicas», ruta fija de la tabla `FIJAS`). La spec de la tarea (§4) exige modificarla; no hay llave de tanda (es una tarea suelta) que la abra. Reintentado en esta retoma (Edit de la celda de RF-45): rechazado igual. No se rodeó el candado (FA-135).

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| docs/_md/Embudo_iapro_Especificacion_v0_4_0.md | sin cambios | Edit rechazado por el candado |
| docs/brain/spec-mapa.md | sin cambios | solo se regenera tras cambiar la Spec; hoy `pnpm spec:check` sale 0 («al día», 0 errores) |

## Lo medido en esta retoma (FA-48: la premisa cambió)
- `git fetch origin dev main` hecho. `origin/main` ya es el merge del PR #91 (promoción de `dev`): `git ls-tree` imprime la ruta de `src/lib/integracion-cerebro.test.ts` **y** la de `src/lib/integracion-escritura.test.ts` en `origin/main`.
- Un commit ya aplicado a mano (`70ffdd7`, «aplica lo que el candado le niega a la fábrica (#82, #86, #87)») está en `origin/dev` y en `origin/main`: la Spec ya trae las 12 celdas cambiadas y el mapa está al día. Estado actual de las celdas:
  - `construido (17-dic-2026)`: RF-42, RF-43, RF-44, RF-50, RN-15, RN-16 (C1 se cumple).
  - `construido en dev (17-dic-2026)`: RF-45, RF-46, RF-47, RF-48, RF-49, RN-17 (líneas 294 a 298 y 303).
  - RF-51 a RF-59 y RN-18 a RN-23: siguen `pendiente` (C4 se cumple).
- Consecuencia con la spec de la tarea:
  - **C2 no se cumple hoy:** como la tanda B ya está en `origin/main`, las 6 filas deben decir `construido (17-dic-2026)` y dicen `construido en dev (17-dic-2026)`. Falta quitar « en dev» en esas 6 celdas (solo esa palabra) y no hace falta regenerar a mano nada más que `pnpm spec:mapa` después (cambia solo la línea `sha256`).
  - **C3 y C4** se cumplen. **C5** no se puede medir como está escrito: frente a `origin/dev` la Spec ya no tiene diferencia (0 líneas), porque `dev` ya trae el cambio. **C6** se cumple hoy (`pnpm spec:check` sale 0), pero volverá a requerir `pnpm spec:mapa` al corregir C2.

## Criterios → test que lo cubre
- C1, C3, C4, C6 (hoy): cumplidos por el commit `70ffdd7` ya en la rama de integración, sin cambio mío.
- C2: NO cumplido; requiere el cambio que el candado me niega.
- C5: no aplicable tal como está (la base ya trae el cambio).

## Pendientes del aprobador (vuelta 2 o 3)
- ninguno (vuelta 1)

## Desvíos
- No apliqué el alcance SÍ por el candado. Para cerrar C2: quien tenga permiso (responsable o director fuera del constructor) cambia, en las líneas 294, 295, 296, 297, 298 y 303 de la Spec, `| construido en dev (17-dic-2026) |` por `| construido (17-dic-2026) |` y corre `pnpm spec:mapa`. Verifica: `grep -cE '^\| (RF-45|RF-46|RF-47|RF-48|RF-49|RN-17) \|.*\| construido \(17-dic-2026\) \|' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `6`.

## Tests que creo mal (no los toqué: decide el aprobador)
- ninguno

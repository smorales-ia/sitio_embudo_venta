# Construcción · tarea 87 · vuelta 1
Estado: LISTA

Sin cambios míos en esta vuelta: el trabajo que pedía la spec ya está en `origin/dev` (PR #93 y PR #101, mezclados) y en la rama. Medí cada criterio contra el árbol antes de tocar nada (FA-48) y todos se cumplen, así que no edité ningún archivo.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| docs/_md/Embudo_iapro_Especificacion_v0_4_0.md | sin cambios | las 12 celdas «Estado» de §6 ya dicen lo que pide la spec (PR #93 + PR #101) |
| docs/brain/spec-mapa.md | sin cambios | `pnpm spec:check` sale 0 con «al día» y 0 errores; no hay nada que regenerar |

## Lo medido (después de `git fetch origin dev main`)
- `git ls-tree -r --name-only origin/main` imprime `src/lib/integracion-cerebro.test.ts` y `src/lib/integracion-escritura.test.ts`: las dos tandas están en `main`, así que el texto correcto es `construido (17-dic-2026)`.
- No queda ninguna celda `construido en dev` en la Spec (`grep -c 'construido en dev'` → 0).

## Criterios → cómo se verificó (carril sin código, sin tests)
- C1: `grep -cE '^\| (RF-42|RF-43|RF-44|RF-50|RN-15|RN-16) \|.*\| construido \(17-dic-2026\) \|'` → 6. Cumplido.
- C2: el mismo grep con RF-45, RF-46, RF-47, RF-48, RF-49 y RN-17 → 6. Cumplido (la corrección de « en dev» ya la aplicó el PR #101).
- C3: `grep -cE '^\| (RF-4[2-9]|RF-50|RN-1[5-7]) \|.*\| pendiente \|'` → 0. Cumplido.
- C4: `grep -cE '^\| (RF-5[1-9]|RN-1[89]|RN-2[0-3]) \|.*\| pendiente \|'` → 15. Cumplido.
- C5: `git diff --stat origin/dev...HEAD -- docs` sale vacío: la rama no agrega diferencia en la Spec porque `dev` ya trae el cambio. La comprobación «12 líneas frente a `origin/dev`» no se puede medir así; lo que importa (las 12 celdas con el estado correcto y nada más) está cubierto por C1 a C4.
- C6: `pnpm spec:check` → `✔ docs/brain/spec-mapa.md al día`, `114 archivos revisados · 0 errores · 0 avisos`, código 0. La comprobación `1 1 spec-mapa.md` frente a `origin/dev` tampoco se puede medir por lo mismo que C5.

## Pendientes del aprobador (vuelta 2 o 3)
- ninguno (vuelta 1)

## Desvíos
- No hubo edición: el alcance SÍ ya estaba aplicado en la base. Como C5 y C6 (la parte de `numstat`) se escribieron esperando un diff contra `origin/dev`, quedan sin diff que medir; el aprobador o el auditor deben medirlas contra el árbol, no contra el diff.

## Tests que creo mal (no los toqué: decide el aprobador)
- ninguno (el carril es sin código y no hay `02-pruebas.md`)

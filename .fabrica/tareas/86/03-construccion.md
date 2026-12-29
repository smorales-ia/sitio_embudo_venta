# Construcción · tarea 86 · vuelta 1
Estado: LISTA

## Estado de partida
Los tres archivos de §4 ya están en `dev` (PR #93). El único fallo anterior era el literal de C6 (frase partida entre dos líneas en RO-02); el responsable ya reacomodó los saltos de línea en `docs/brain/reglas/migraciones.md` (mismo texto). En esta vuelta no escribí ningún archivo del producto: solo verifiqué.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `docs/brain/migraciones-aplicadas.md` | sin cambio (ya en `dev`) | registro con las 3 migraciones en `aplicada` · 16-dic-2026 |
| `docs/brain/reglas/migraciones.md` | sin cambio (ya reacomodado) | RO-02 con el literal de C6 en una sola línea |
| `docs/brain/INDICE.md` | sin cambio (ya en `dev`) | filas que enlazan el registro y la regla |

## Criterios → verificación (comandos de la spec, corridos en esta vuelta)
- C1 → OK: `1` tres veces; filas `3` = archivos `3`.
- C2 → OK: `3`.
- C3 → OK: `pendiente` 1, `aplicada` 1, `RO-02` 1, enlace a la regla 1, `embudo-iapro` 1.
- C4 → OK: `docs/brain/migraciones-aplicadas.md:0` y `docs/brain/reglas/migraciones.md:0`.
- C5 → OK: `1`, `1`, `Síntoma:` 1, `Causa:` 1, `Regla:` 1, `Desde 2026-12-16, #86` 1.
- C6 → OK: `en el mismo PR` 1, `` `pendiente` `` 2, `` `aplicada` `` 1, `de `dev` a `main`` 1, `](../migraciones-aplicadas.md)` 1.
- C7 → OK: ambos enlaces del INDICE dan 1 y las líneas borradas frente a `origin/dev` son 0.
- C8 → OK: `RO: 2 vigentes … máxima RO-2`, 0 errores, sin `[ro-salto]` ni `[ro-duplicada]`.
- Estándar: `alcance.mjs verificar 86` → CE1, CE2 y CE3 OK.

## Pendientes del aprobador (vuelta 2 o 3)
- No hay (vuelta 1).

## Desvíos
- Ninguno. No hay código ni tests (carril `sin-codigo`).

## Tests que creo mal (no los toqué: decide el aprobador)
- ninguno

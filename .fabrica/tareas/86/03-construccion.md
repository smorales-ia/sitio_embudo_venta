# Construcción · tarea 86 · vuelta 1
Estado: BLOQUEADO — C6 falla en un literal y el arreglo está en `docs/brain/reglas/**`, bajo el candado del constructor

BLOQUEADO: el comando de C6 `grep -cF 'de `dev` a `main`' docs/brain/reglas/migraciones.md` imprime `0`. En `docs/brain/reglas/migraciones.md` (que llegó con el PR #93) la frase está partida entre dos líneas («el PR de `dev` a» / «`main` no se mergea…»), así que la cadena literal no existe en una línea. Intenté corregirlo con Edit y `candado.mjs` lo negó («reglas RO: solo el bibliotecario»); no lo rodeé. Arreglo mínimo (solo reacomodar saltos de línea, mismo texto) para quien tenga permiso (bibliotecario o `<responsable>`): en las líneas 9 a 11 dejar

```
  con estado `pendiente`; quien la aplica en producción cambia esa fila a `aplicada` y anota la fecha; el PR
  de `dev` a `main` no se mergea mientras un archivo de `supabase/migrations/` de `dev` falte en el registro o esté
  `pendiente`: primero se aplica y se anota. Desde 2026-12-16, #86.
```

## Estado de partida
La tarea se retomó tras el PR #93 (ya en `dev`), que trajo los tres archivos de §4. Tras mezclar `dev`, el diff propio de esta rama contra `dev` (fuera de `.fabrica/`) está vacío: no escribí ni cambié ningún archivo del producto en esta vuelta.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `docs/brain/migraciones-aplicadas.md` | sin cambio (ya en `dev`) | registro con las 3 migraciones en `aplicada` · 16-dic-2026 |
| `docs/brain/reglas/migraciones.md` | sin cambio (ya en `dev`; no pude editarlo) | RO-02; ver el literal de C6 |
| `docs/brain/INDICE.md` | sin cambio (ya en `dev`) | filas que enlazan el registro y la regla |

## Criterios → verificación (comandos de la spec, corridos en esta vuelta)
- C1 → OK: tres `1` y el conteo de filas da `3`.
- C2 → OK: `3`.
- C3 → OK: `pendiente` 1, `aplicada` 1, `RO-02` 1, enlace a la regla 1, `embudo-iapro` 1.
- C4 → OK: `docs/brain/migraciones-aplicadas.md:0` y `docs/brain/reglas/migraciones.md:0`.
- C5 → OK: una sola RO (`- **RO-02** · `), `Síntoma:`, `Causa:`, `Regla:` y `Desde 2026-12-16, #86` presentes.
- C6 → FALLA en un literal: `en el mismo PR` 1, `` `pendiente` `` 2, `` `aplicada` `` 1, `](../migraciones-aplicadas.md)` 1, pero `de `dev` a `main`` da 0 (salto de línea en medio). Ver BLOQUEADO arriba.
- C7 → OK: ambos enlaces del INDICE dan 1 y ninguna línea borrada frente a `dev`.
- C8 → OK: `pnpm brain:check` da `RO: 2 vigentes … máxima RO-2`, 0 errores y sin `[ro-salto]` ni `[ro-duplicada]`.

## Pendientes del aprobador (vuelta 2 o 3)
- No hay (vuelta 1).

## Desvíos
- Ninguno en el alcance; lo único abierto es el reacomodo de líneas de RO-02 por el candado.

## Tests que creo mal (no los toqué: decide el aprobador)
- ninguno (carril `sin-codigo`, sin tests).

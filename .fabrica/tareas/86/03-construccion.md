# Construcción · tarea 86 · vuelta 1
Estado: BLOQUEADO — `docs/brain/reglas/migraciones.md` (RO-02) está bajo el candado del constructor (`docs/brain/reglas/**`: «solo el bibliotecario»)

BLOQUEADO: la spec pide crear `docs/brain/reglas/migraciones.md` y el candado (`.claude/hooks/candado.mjs`, tabla `FIJAS`) lo niega al constructor. Sin ese archivo, el registro y el INDICE enlazan a una ruta inexistente y `pnpm brain:check` da 3 ERROR (C8 y C3 no cierran). No lo rodeé (ni con Bash ni con otro nombre de archivo).

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `docs/brain/migraciones-aplicadas.md` | A | registro: tabla `Migración / Estado en producción / Desde` con las 3 migraciones en aplicada · 16-dic-2026; estados `aplicada` y `pendiente`; proyecto `embudo-iapro` con enlace a `infra-y-cuentas.md` §3; enlace a RO-02 |
| `docs/brain/INDICE.md` | M | 2 filas nuevas (registro y regla) tras la fila de `reglas/spec.md`; ninguna fila existente cambió |
| `docs/brain/reglas/migraciones.md` | NO CREADO | RO-02 bloqueada por el candado (ver arriba) |

## Criterios → verificación
- C1 → verificado: los tres `grep -c "^| .$f. |"` imprimen `1` y el conteo de filas da `3`.
- C2 → verificado: imprime `3`.
- C3 → el registro trae `` `pendiente` ``, `` `aplicada` ``, `RO-02`, `](reglas/migraciones.md)` y `embudo-iapro` (el enlace queda roto hasta que exista la regla).
- C4 → verificado en el registro: `0`; el archivo de la regla no existe.
- C5, C6 → NO verificables: dependen de `docs/brain/reglas/migraciones.md`.
- C7 → el INDICE enlaza ambos archivos; solo se agregaron líneas.
- C8 → NO cumple: `pnpm brain:check` da ERROR por `reglas/migraciones.md` inexistente y «cita RO-02, que no existe»; `RO: 1 vigentes`.

## Contenido propuesto para RO-02 (para quien tenga permiso: bibliotecario o `<responsable>`)
Archivo `docs/brain/reglas/migraciones.md`, texto que dejé preparado:

```
# Reglas de las migraciones de Supabase

- **RO-02** · Cada migración nueva se anota en el registro y se revisa antes de promover. Síntoma: la migración
  `20261214120000_embudo_escritura.sql` estuvo dos días en `dev` sin existir en la base de producción; de haber llegado
  así a `main`, la app habría fallado contra tablas y columnas que no estaban. Causa: las migraciones se aplican a mano
  en el Supabase de producción y el gate no tiene credenciales de Supabase (las pruebas nunca llaman servicios reales),
  así que ninguna prueba detecta un archivo sin aplicar y no quedaba nada escrito que lo mostrara. Regla: el PR que
  agrega un archivo a `supabase/migrations/` agrega en el mismo PR su fila al [registro](../migraciones-aplicadas.md)
  con estado `pendiente`; quien la aplica en producción cambia esa fila a `aplicada` y anota la fecha; el PR de `dev` a
  `main` no se mergea mientras un archivo de `supabase/migrations/` de `dev` falte en el registro o esté `pendiente`:
  primero se aplica y se anota. Desde 2026-12-16, #86.
```

## Pendientes del aprobador
- Vuelta 1: no hay.

## Desvíos
- Un solo desvío: `docs/brain/reglas/migraciones.md` no se creó por el candado. Nota: la ruta `20261214120000_embudo_escritura.sql` del Síntoma va entre backticks sin carpeta; `brain:check` no la trata como ruta de archivo (verificar al crear).

## Tests que creo mal (no los toqué: decide el aprobador)
- ninguno (carril `sin-codigo`, sin tests).

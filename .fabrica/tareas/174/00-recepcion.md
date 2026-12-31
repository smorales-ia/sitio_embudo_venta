# Recepción · tarea 174

**Riesgo previsible:** ALTO. La tarea quedará BLOQUEADA más adelante para `<responsable>`: pide tocar rutas que ningún agente puede escribir (candado por agente, referencia §Candado): `.github/workflows/**` (un paso nuevo tras promover a `main` y el chequeo en el gate) y los tests `*.check.mjs` de ese chequeo. Además toca `docs/_md/**` (Spec, riesgo alto) y `scripts/brain/**` (alto). No hay llave de tanda en la cabecera del issue.

**Interfaz:** `APP` (scope `embudo-iapro`). Nota: la referencia §Contrato de riesgo y la skill `reglas-proyecto` dan «APP (todo)» para la recepción; la referencia llama «transversal» a lo de factory, brain y CI, que es lo que pide este issue. Elegí `APP` porque es la única interfaz de `factory.config.json` y la skill lo fija. Ver Dudas.

**Tipo:** `feat` (paso nuevo y chequeo en el gate). **Scope:** `embudo-iapro`.

## Requisitos

El issue no nombra ninguna RF/RN: pide que la columna de estado de **todos** los requisitos de la Spec se mueva sola cuando el contenido de `main` lo confirme (C1 a C4 del issue).

| Requisito | Dónde está (Spec v0.4.0, mapa `docs/brain/spec-mapa.md`) | Nota |
|---|---|---|
| Columna «Estado» de las RF de §1 | `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` §1, línea 25, 54 líneas (fila §1 del mapa) | Valores «construido» / «pendiente» (la tabla de §1 empieza en la línea 49) |
| Estado en la cabecera de la Spec | cabecera, líneas 1–23 (notas de versión y regla de IDs) | El issue dice «la cabecera de la Spec» (PR #171) |
| Mapa de la Spec | `docs/brain/spec-mapa.md` (lo regenera `pnpm spec:mapa`) | Debe ir en el mismo commit (issue, paso 3) |
| Otras zonas con tabla de estado | §2 línea 79 (145 líneas) · §6 línea 282 (122 líneas) | Lo mismo que §1 |

No es un ⚠ del mapa. Hay RF con estado vacío en el mapa (RF-16, RF-26, RF-34, RF-44 y otras sin «Estado» en la columna): el redactor debe decidir qué hace el paso con una fila sin estado.

## Archivos probables

| Ruta | Existe / a crear | Por qué |
|---|---|---|
| `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` | existe | Columna «Estado» de las RF (solo esa celda puede cambiar) |
| `docs/brain/spec-mapa.md` | existe | Se regenera con `pnpm spec:mapa` |
| `scripts/brain/spec-mapa.mjs` | existe | Generador del mapa; sha del contenido en LF (C4) |
| `.github/workflows/` (paso tras promoción a `main`) | a crear | Corre después de cada promoción; **candado: BLOQUEADO para `<responsable>`** |
| `.github/workflows/gate.yml` | existe | Chequeo en el gate (C2); **candado** |
| `scripts/` del chequeo de diff de la Spec (*.check.mjs) | a crear | Tests de la factory: **candado** |
| `docs/brain/reglas/spec.md` | existe | RO-01: si el cambio cambia el estado de una RF hay que revisar las skills. Probablemente no aplica (solo cambia una celda) |

## Pedidos hermanos

Ninguno. El issue dice «Decidido en el issue #51»; no deja nada a otro pedido. Ver Dudas sobre el estado de #51.

## Dudas

1. **Interfaz:** `APP` (skill `reglas-proyecto`) o `transversal` (referencia, para factory y CI). Elegí `APP`. Si el director usa «transversal», cambiar solo la línea de Interfaz.
2. **#51 cerrada o no:** el issue dice «decidido en #51»; `docs/brain/INDICE.md` (fila del estado) dice que lo que está en `dev` sin llegar a `main` «espera la decisión del issue #51». Confirmar antes de construir.
3. **Cómo se mide «criterio cumplido en main» (C1):** la columna «Criterio verificable» es texto libre y hay criterios que no son una prueba (p. ej. RF-07: «Con `calendlyUrl` vacío… no carga el widget»). Hay que decidir si el paso marca solo los que tienen un archivo de prueba que existe en `main` o también los descritos a mano. Es diseño, no producto: el redactor lo deja como supuesto escrito en la spec.
4. **Fila sin estado** (p. ej. RF-16, RF-26, RF-34, RF-44 en el mapa): el paso no la mueve, o pide a `<responsable>` su estado. Supuesto para el redactor.
5. **Alcance de tablas:** el issue no dice si cuentan solo las RF o también RN, RNF y TBD. Supuesto: solo la columna de estado de las RF con ID en la tabla.

Ninguna duda es decisión de producto: no hay `BLOQUEADO: decisión de producto`.

## Adjuntos

No hay `<T>/adjuntos/INDICE.md`. No se leyeron adjuntos.

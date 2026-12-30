# Bibliotecario · tarea #148 (borrador para el barrido, no es una decisión)

La tarea está **bloqueada** en la etapa spec: el guardián de fin de línea todavía no existe.

| ítem | firma | ¿existe? (o alias de) | destino propuesto | evidencia |
|---|---|---|---|---|
| recepcion-01 | `tests/fin-de-linea-crlf` | Nueva. `docs/brain/reglas/comandos.md:7` cubre el CRLF solo para el mapa de la Spec; `CLAUDE.md` §Cómo trabajar 5, solo `test:hooks` | Bitácora (1 entrada de la tarea). El check es el propio #148: sin issue pedido nuevo. Alcance `plataforma:vitest`: buzón de salida cuando haya captura válida con síntoma (recepción no lo trae) | `aprendizajes/00-recepcion.json:30-38` |

## Capturas inválidas (se anotan y se saltan)
`resumen` supera los 200 caracteres de `.fabrica/aprendizajes.schema.json`. Si se acortan antes del barrido, entran así:

- `aprendizajes/01-redactor-spec.json` (`redactor-spec-03`: 209 caracteres; el resto del archivo cumple el largo):
  - `redactor-spec-01` → `tests/fin-de-linea-crlf`, igual que la fila de arriba; trae síntoma, causa y prevención: puede ir al buzón (línea 34).
  - `redactor-spec-02` → `factory/redactor-sin-terminal`, **alias de `factory/redactor-sin-shell`** (en `captura`; #9, #74, #106).
    No viajaba por faltar la causa; esta captura la trae y la de #106 traía el síntoma: revisar si ya se puede enviar (línea 55).
  - `redactor-spec-03` → `factory/verifica-sin-git-archive`, nueva. FA-137 cubre `test -f` y `git diff` con exclusión,
    no `git archive` ni `find -exec`. Buzón de salida (línea 73).
- `aprendizajes/09-director.json` (`director-01`: 416 caracteres):
  - `spec/criterio-comando-vetado-ceguera` → **alias propuesto de `factory/verifica-sin-git-archive`** (mismo rechazo, misma
    tarea: una sola ocurrencia). Trae el costo: dos rechazos de formato y la tarea bloqueada (línea 18).

Nada de esto toca `spec-factory`, `ceguera.mjs` ni otro archivo de la fábrica: este repo lleva una copia
(`es_fabrica: false`), así que lo de alcance `factory` o `plataforma:` va solo al buzón.

## Preguntas que el brain no respondió (candidatas a índice y batería ciega)
- ¿Qué tests de `src/` leen código como texto sin normalizar el fin de línea? (recepción y redactor). Lo hallaron con
  `Grep` en `src/`; el guardián de #148 la respondería.
- ¿Qué comandos de Bash deja pasar la ceguera del auditor en un «Verifica»? (redactor). Lo halló en
  `.claude/hooks/ceguera.mjs:164` y `:203`.

# Bibliotecario · tarea #148 (borrador para el barrido, no es una decisión)

Tarea **bloqueada** en construcción (candado por la carpeta huérfana `.fabrica/tareas/79/`). Copia: `es_fabrica: false`,
así que lo de alcance `factory` o `plataforma:` va solo al buzón de salida, sin propuesta.

| ítem | firma | ¿existe? (o alias de) | destino propuesto | evidencia |
|---|---|---|---|---|
| recepcion-01 | `tests/fin-de-linea-crlf` | Nueva. `docs/brain/reglas/comandos.md:7-8` y `CLAUDE.md:35` hablan de CRLF, pero no de tests que leen archivos | Bitácora (1 entrada). El check es la propia #148 (`src/lib/fin-de-linea.test.ts`): sin issue pedido nuevo. Buzón con los campos de redactor-spec-01 | `00-recepcion.json:30-45` |
| redactor-spec-01 | `tests/fin-de-linea-crlf` | Misma tarea: misma ocurrencia | Igual; trae síntoma, causa y prevención: puede viajar (`plataforma:vitest`) | `01-redactor-spec.json:30-49` |
| probador-rojo-03 | `tests/lectura-sin-normalizar-crlf` | **Alias de `tests/fin-de-linea-crlf`** (mismo síntoma; alcance `proyecto` choca con `plataforma:vitest`: el barrido elige) | Igual | `02-probador-rojo.json:56-75` |
| redactor-spec-02 | `spec/copia-de-prueba-incompleta` | Nueva (nada en `docs/brain/reglas/` ni skills de proyecto) | Bitácora; alcance `factory` → buzón (trae síntoma, causa y prevención) | `01-redactor-spec.json:50-68` |
| probador-rojo-01 | `spec/lista-de-barrido-vieja` | Nueva. Cerca de FA-48 (`.claude/skills/spec-factory/SKILL.md:19`) | Bitácora; buzón no todavía (sin síntoma) | `02-probador-rojo.json:17-35` |
| constructor-03 | `spec/lista-de-barrido-vieja` | Misma tarea; `regla_aplicada` (FA-48) cuenta como cita | Solo cita | `03-constructor-vuelta1.json:59-71` |
| probador-rojo-02 | `factory/candado-bloquea-copia-de-src` | **Alias de `comandos/candado-grep-carpeta`** (`enviada`; ya tiene `factory/candado-cp-carpeta` y la fuga de #125, mismo caso) | Sumar ocurrencia + **fuga** (FA-135: copió `src` igual que en #125) | `02-probador-rojo.json:36-55` |
| constructor-01 | `factory/candado-carpeta-sin-estado` | **Alias propuesto de `factory/candado-sin-lista-de-tests`** (`enviada`, #79: mismo `testsDeEtapa2` con `todos = true`). Causa nueva: una carpeta de *otra* tarea sin `estado.json` cierra los tests de todas | Sumar ocurrencia, costo alto (tarea bloqueada, severidad alta). Si el barrido la ve distinta: firma nueva al buzón (trae los 3 campos) | `03-constructor-vuelta1.json:23-44` |
| constructor-02 | `factory/permiso-negado-no-se-reintenta` | **Alias de `factory/no-se-rodea-el-candado`** (`captura`) | Solo cita (`regla_aplicada`) | `03-constructor-vuelta1.json:45-58` |

## Capturas inválidas (se anotan y se saltan)
- `01-redactor-spec.json` · `redactor-spec-03`: `reglas_relacionadas: ["FA-137"]` no cumple el patrón del esquema
  (`RO-|ADR-|CI-|RN-|RF-|D-`). Si se arregla: firma `factory/verifica-sin-git-archive`, nueva, solo cita de FA-137.
- `09-director.json` · `director-01` (resumen de 245 caracteres; `DF-020` fuera del patrón) y `director-02` (204
  caracteres; `DF-020`, `DF-063`). Si se arreglan: `candado/carpeta-sin-estado-cierra-todo` = misma ocurrencia que
  constructor-01; `espera/spec-vieja-tras-mezcla` = alias propuesto de `spec/lista-de-barrido-vieja` (pide un paso
  para rehacer la spec tras la mezcla: buzón, alcance `factory`). Sus `operacion` (18 min, sin relanzados) sí sirven.

## Preguntas que el brain no respondió (candidatas a índice y batería ciega)
- ¿Qué tests de `src/` leen archivos como texto sin normalizar el fin de línea? (recepción `00-recepcion.json:20-26`,
  redactor `01-redactor-spec.json:20-26`). El guardián de #148 la respondería; candidata para `docs/brain/reglas/tests.md`.
- ¿Qué hace el candado con una carpeta de tarea sin `estado.json`? (constructor `03-constructor-vuelta1.json:14-20`;
  la halló en `.claude/hooks/candado.mjs:177-195`). Es de la fábrica: va con el pedido del buzón, no al índice local.

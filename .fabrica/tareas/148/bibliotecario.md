# Bibliotecario · tarea #148 (borrador para el barrido, no es una decisión)

Tarea **bloqueada** en construcción: el candado lee todo `02-pruebas.md` (antes, la carpeta huérfana 79). Copia
(`es_fabrica: false`): lo de alcance `factory` o `plataforma:` va solo al buzón, sin propuesta. El issue trae la huella
`pedido:tests/literal-con-salto-de-linea-solo-en-lf`, que no está en el libro mayor (ni en `origin/fabrica/aprendizajes`).

| ítem | firma | ¿existe? (o alias de) | destino propuesto | evidencia |
|---|---|---|---|---|
| recepcion-01 | `tests/fin-de-linea-crlf` | Nueva; ligar la huella del issue como alias. `comandos.md:8-12` y `CLAUDE.md:35` hablan de CRLF, no de tests que leen archivos | Bitácora; el check es la propia #148 (`src/lib/fin-de-linea.test.ts`), sin issue pedido nuevo. Buzón (`plataforma:vitest`) con los campos de redactor-spec-02 | `00-recepcion.json:30-45` |
| redactor-spec-02 | `tests/fin-de-linea-crlf` | Misma tarea, misma ocurrencia | Igual; trae síntoma, causa y prevención | `01-redactor-spec.json:52-71` |
| probador-rojo-03 | `tests/lectura-sin-normalizar-crlf` | **Alias de `tests/fin-de-linea-crlf`**; alcance `proyecto` choca con `plataforma:vitest`: el barrido elige | Igual | `02-probador-rojo.json:57-75` |
| redactor-spec-01 | `spec/lista-medida-envejece-con-mezcla` | Nueva; cerca de `metodo/premisa-medida` (FA-48) | Bitácora; buzón (`factory`, trae los 3 campos) | `01-redactor-spec.json:31-50` |
| probador-rojo-01 | `spec/lista-de-barrido-vieja` | **Alias de `spec/lista-medida-envejece-con-mezcla`** | Misma ocurrencia | `02-probador-rojo.json:18-35` |
| director-03 | `espera/spec-vieja-tras-mezcla` | **Alias de `spec/lista-medida-envejece-con-mezcla`** | Misma ocurrencia (pide paso para rehacer la spec) | `09-director.json:68-86` |
| director-05 | `estado/sin-vuelta-a-spec-tras-mezcla` | Nueva (falta en `estado.mjs` una vuelta a spec) | Buzón no todavía: sin síntoma ni prevención | `09-director.json:106-124` |
| constructor-03 | `spec/lista-de-barrido-vieja` | Alias de arriba; `regla_aplicada` FA-48 → cita de `metodo/premisa-medida` | Solo cita | `03-constructor-vuelta1.json:65-78` |
| probador-rojo-02 | `factory/candado-bloquea-copia-de-src` | **Alias de `comandos/candado-grep-carpeta`** (`enviada`; ya tiene `factory/candado-cp-carpeta`) | Sumar ocurrencia + **fuga** (FA-135, como en #125) | `02-probador-rojo.json:37-55` |
| constructor-01 | `factory/candado-carpeta-sin-estado` | **Alias propuesto de `factory/candado-sin-lista-de-tests`** (`enviada`, #79, mismo `todos = true`); causa nueva: carpeta de otra tarea sin `estado.json` | Sumar ocurrencia, costo alto (bloqueo, severidad alta). Si el barrido la ve distinta: firma nueva al buzón | `03-constructor-vuelta1.json:30-50` |
| director-02 | `candado/carpeta-sin-estado-cierra-todo` | Alias de la de constructor-01 | Misma ocurrencia | `09-director.json:50-67` |
| constructor-04 | `factory/candado-lee-todo-el-informe-de-pruebas` | Nueva (causa del bloqueo actual: `rutasDeTests` barre todo el informe) | Buzón (`factory`, trae los 3 campos, `candidata_fabrica`); es lo que destraba #148 | `03-constructor-vuelta1.json:79-101` |
| director-04 | `candado/lee-todo-el-informe-de-pruebas` | Alias de la de constructor-04 | Misma ocurrencia (captura inválida, ver abajo) | `09-director.json:88-105` |
| constructor-02 | `factory/permiso-negado-no-se-reintenta` | **Alias de `factory/no-se-rodea-el-candado`** (`captura`) | Solo cita | `03-constructor-vuelta1.json:51-64` |

## Capturas inválidas (se anotan y se saltan)
- `01-redactor-spec.json` · `redactor-spec-03`: `reglas_relacionadas: ["FA-137"]` fuera del patrón del esquema. Si se
  arregla: firma `factory/verifica-sin-git-archive`, nueva, solo cita de FA-137 (`comandos.md:23-32`).
- `09-director.json` · `director-01`: `FA-137` fuera del patrón (si se arregla: `spec/criterio-comando-vetado-ceguera`,
  nueva, alias posible de `factory/verifica-sin-git-archive`, ligada a los 2 rechazos de `avanzar`). `director-04`:
  resumen de 211 caracteres (máx. 200). Su `operacion` (54 min, 2 relanzados de redactor-spec) sí sirve.

## Preguntas que el brain no respondió (candidatas a índice y batería ciega)
- ¿Qué tests de `src/` leen archivos como texto sin normalizar el fin de línea? (`00-recepcion.json:20-26`,
  `01-redactor-spec.json:22-28`). La responde el guardián de #148; candidata para `docs/brain/reglas/tests.md`.
- ¿Qué hace el candado con una carpeta de tarea sin `estado.json`? y ¿cierra solo la sección «Candado» de
  `02-pruebas.md`? (`03-constructor-vuelta1.json:16-27`, halladas en `.claude/hooks/candado.mjs:170-195`). Son de la
  fábrica: van con los pedidos del buzón, no al índice local.

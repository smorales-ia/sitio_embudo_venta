# Pruebas en rojo · tarea 174 (vuelta 0)

## Cn → test
Todos los casos viven en `src/lib/spec-estado.test.ts`. «Sin módulo» = `Cannot find module '…/scripts/brain/spec-estado.mjs'`
(la spec §4 lo crea); en los casos por línea de comandos, la salida de Node con ese mismo motivo.

| Cn | Nombre del caso | Falla con |
|---|---|---|
| C1 | C1 · mueve a construido la pendiente con su prueba en el árbol | sin módulo |
| C2 | C2 · sin el archivo de prueba la fila sigue pendiente | sin módulo |
| C3 | C3 · un nombre de prueba que falta deja la fila pendiente | sin módulo |
| C4 | C4 · archivo citado sin nombres: mueve solo si el archivo nombra el ID | sin módulo |
| C5 | C5 · un criterio sin prueba citada no se mueve | sin módulo |
| C6 | C6 · no toca construidas, retiradas ni la tabla de TBD | sin módulo |
| C7 | C7 · solo la columna Estado: pasa | sin módulo |
| C8 | C8 · otra columna de la fila: falla y dice cuál | sin módulo |
| C9 | C9 · fuera de la tabla, líneas de más o un estado al revés: falla | sin módulo |
| C10 | C10 · el paso solo puede tocar la Spec y su mapa | sin módulo |
| C10 (§3, `--base`) | C10 · con --base, la Spec de antes y los archivos cambiados salen de git | `expected 'node:internal/modules/cjs/loader…' to be ''` |
| C11 | C11 · verificar por línea de comandos: 1 con el mensaje, 0 si solo cambia Estado | `expected 'node:internal/modules/cjs/loader…' to contain 'RF-90'` |
| C12 | C12 · marcar y regenerar el mapa deja spec:check en verde | `expected 'node:internal/modules/cjs/loader…' to be ''` |
| C13 | C13 · el sha del mapa no depende del fin de línea | el mapa del texto CRLF trae `2a7a908271af005d` y se espera `3b56aede86058f2c` (el del LF) |
| C14 | C14 · la fecha va en hora de Chile y con el formato de la Spec | sin módulo |
| C15 | C15 · sobre la Spec real el resultado pasa verificar | sin módulo |

## Comando y resumen
`pnpm exec vitest run src/lib/spec-estado.test.ts` → 16 fallidos, 0 pasados (16 casos).
`pnpm typecheck` → sin errores. `pnpm exec eslint src/lib/spec-estado.test.ts` → sin avisos.

Comprobación de que los casos se pueden cumplir: en una copia del repo en el scratchpad, con una implementación
desechable (ya borrada), los 16 pasaron. Nada de eso quedó en el repo.

## Contrato que las pruebas fijan además de la spec
- `marcarConstruidos` es síncrona y devuelve `{ texto, movidos: string[], sinMover: [{ id, motivo }] }` (la spec no
  nombraba la propiedad del texto: es `texto`).
- `verificarCambio` devuelve `{ ok, cambios, errores: string[] }`; con un solo cambio válido, `cambios` tiene un
  elemento y nombra el ID; si `ok`, `errores` es `[]`.
- `filasConEstado(texto)` devuelve objetos con `id`.
- `shaSpec(Buffer)` devuelve el sha256 completo en hexadecimal (el mapa recorta a 16).
- La celda se reemplaza conservando el resto de la línea byte a byte: `| pendiente |` → `| construido (31-dic-2026) |`.
- Línea de comandos: en éxito no escribe nada en stderr; rechazos por stderr con salida 1; `marcar` imprime por stdout
  los IDs movidos y los no movidos con su motivo; `--base` funciona con la carpeta actual como raíz.

## Sin test
- **C16** (no es de vitest): `pnpm spec:check` y `git diff origin/dev...HEAD -- docs/brain/spec-mapa.md docs/_md ':(exclude).fabrica'`.
  Motivo: compara la rama con `origin/dev`. Hoy `spec:check` pasa (sha `9bc99f3e3ed1ab55`) y el diff está vacío.
- `--archivos <lista>` por línea de comandos (§3): la spec no dice el formato de la lista; C10 prueba la función.

## Candado
- `src/lib/spec-estado.test.ts` (nuevo)

# Construcción · tarea 174 · vuelta 1
BLOQUEADO: `scripts/brain/**` es carpeta de la fábrica en `.fabrica/manifiesto.json` y este repo es una copia (`proyecto.es_fabrica` = false): el archivo nuevo `scripts/brain/spec-estado.mjs` y el cambio a `scripts/brain/spec-mapa.mjs` dejan rojo `pnpm test:hooks` del gate (40 casos, todos por el manifiesto), y lo que lo arregla (`.fabrica/manifiesto.json` → `deriva`, `.fabrica/desvios.json`, o llevar el cambio a la fábrica) está bajo candado. Decide el responsable (detalle en «Desvíos»).

El código de la tarea está completo: los 16 casos de la etapa 2 en verde, typecheck, lint, `pnpm test` y `spec:check` en verde.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| scripts/brain/spec-estado.mjs | A | `filasConEstado`, `marcarConstruidos`, `verificarCambio`, `fechaChile`, `shaSpec` y `permitidosDe` (puras, exportadas) y la línea de comandos `marcar` / `verificar` (§3 SÍ). La CLI solo corre si el archivo es el programa principal (mismo patrón que `scripts/calendly-suscribir.mjs`), así el import de la prueba no hace nada |
| scripts/brain/spec-mapa.mjs | M | la línea del sha calcula sobre el texto con CRLF llevado a LF (C13). Solo esa línea y su comentario; el import de `createHash` se queda |

## Criterios → test que lo cubre
Todos en `src/lib/spec-estado.test.ts`, verdes con `pnpm exec vitest run src/lib/spec-estado.test.ts` (16 de 16).
- C1 → «C1 · mueve a construido la pendiente con su prueba en el árbol»
- C2 → «C2 · sin el archivo de prueba la fila sigue pendiente»
- C3 → «C3 · un nombre de prueba que falta deja la fila pendiente»
- C4 → «C4 · archivo citado sin nombres: mueve solo si el archivo nombra el ID»
- C5 → «C5 · un criterio sin prueba citada no se mueve»
- C6 → «C6 · no toca construidas, retiradas ni la tabla de TBD»
- C7 → «C7 · solo la columna Estado: pasa»
- C8 → «C8 · otra columna de la fila: falla y dice cuál»
- C9 → «C9 · fuera de la tabla, líneas de más o un estado al revés: falla»
- C10 → «C10 · el paso solo puede tocar la Spec y su mapa» y «C10 · con --base, la Spec de antes y los archivos cambiados salen de git»
- C11 → «C11 · verificar por línea de comandos: 1 con el mensaje, 0 si solo cambia Estado»
- C12 → «C12 · marcar y regenerar el mapa deja spec:check en verde»
- C13 → «C13 · el sha del mapa no depende del fin de línea»
- C14 → «C14 · la fecha va en hora de Chile y con el formato de la Spec»
- C15 → «C15 · sobre la Spec real el resultado pasa verificar» (145 filas, ninguna ilegible, ningún TBD)
- C16 → `pnpm spec:check` sale 0 (sha `9bc99f3e3ed1ab55`, 0 errores) y `git diff origin/dev...HEAD -- docs/brain/spec-mapa.md docs/_md ':(exclude).fabrica'` sale vacío.

Otras verificaciones: `pnpm typecheck` sin errores · `pnpm exec eslint` de los dos scripts sin avisos · `pnpm test` 60 archivos y 721 casos en verde · `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/174/01-spec.md` sale 0 (sin plantillas).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **El gate quedará rojo en `test:hooks` (causa del BLOQUEADO).** `scripts/fabrica/manifiesto.mjs` declara `scripts/brain` como carpeta de la fábrica. `node scripts/fabrica/manifiesto.mjs verificar` dice «scripts/brain/spec-estado.mjs: archivo nuevo de la factory» y «scripts/brain/spec-mapa.mjs: cambió». Por eso fallan `manifiesto.check.mjs` y las pruebas de instalación que usan este repo como origen (`instalar-nuevo`, `proyecto-minimo`, `portabilidad`, `ciclo-instalacion`…): 40 casos en total. Antes del cambio, un worktree limpio de HEAD daba 1027 en verde y 0 rojos. Las dos rutas del archivo las fija la spec §4 y la prueba del candado (`SCRIPT`), y C13 obliga a tocar `spec-mapa.mjs`, así que no hay forma de hacerlo sin tocar el manifiesto. Hay tres salidas y todas quedan fuera de lo que puedo escribir (candado `.fabrica/**`):
  1. (recomendada) llevar los dos archivos a la fábrica (`smorales-ia/fabrica`) con su manifiesto regenerado y traerlos con la actualización. Así los recibe cada proyecto y la próxima actualización no los pisa;
  2. en esta copia, poner `"scripts/brain/spec-estado.mjs"` en `deriva` de `.fabrica/manifiesto.json` y `"scripts/brain/spec-mapa.mjs"` en `.fabrica/desvios.json`. Lo simulé en memoria con `calcular` y `diferencias` de `manifiesto.mjs` y el manifiesto calza (`[]`). Pero `instalar.mjs` (línea 172) exige que cada archivo del origen calce con su huella, así que las pruebas de instalación podrían seguir en rojo. Además, la próxima actualización de la fábrica pisaría `spec-mapa.mjs`;
  3. sacar el script de `scripts/brain/`. Esto exige cambiar la prueba del candado y la spec.
- **`spec-mapa.mjs` no importa `shaSpec`** (la spec §4 decía «usa `shaSpec` de spec-estado.mjs»). Calcula lo mismo en su propia línea, porque `spec-mapa.mjs` viaja solo a cada proyecto que instala la fábrica. Con el import, la instalación en un proyecto nuevo se rompería si `spec-estado.mjs` queda como `deriva` (no viaja). C13 prueba que los dos dan el mismo sha.
- **Nombre cortado con «…».** Si la Spec trae un nombre de prueba que termina en «…» (p. ej. RF-40 «cada texto de src/content/sitio.ts está tal cual…»), se busca el texto que está antes de los puntos suspensivos. Si se buscaran tal cual, nunca calzarían. No lo cubre ninguna prueba de la etapa 2.
- **Qué mueve `marcar` y qué admite `verificar`.** `marcar` solo mueve «pendiente» a secas o «pendiente (nota)». En cambio, `verificar` admite cualquier estado que empiece con «pendiente…» (§3 SÍ). Un estado mixto («construido para… ; pendiente para…», RNF-02) no se mueve.
- **Celdas con `|`.** Una celda con `|` entre comillas invertidas (RF-67) o con `\|` (RNF-07, RN-21) se lee como una sola celda. Si la fila no calza con la cabecera, queda «ilegible»: `marcar` no la toca y `verificar` rechaza cualquier cambio en ella. En la Spec real no hay ninguna.
- **`--archivos <lista>`:** separada por comas o por espacios (la spec no daba el formato).

## Notas para el responsable (fuera de alcance, FA-128)
- **Archivos sin seguimiento.** `--base` toma los archivos de `git diff --name-only <ref>`, así que no ve un archivo nuevo que todavía no esté en git. Si el workflow corre `verificar --base <commit anterior>` después del commit, sí lo ve.
- **Simulacro sobre la Spec real (sin escribirla).** En el árbol de esta rama (que sale de `dev`, no de `main`), `marcar` movería 14 filas: RF-23, RF-24, RN-06, RN-07, RF-36 a RF-39, RN-13, RF-62, RN-25, RF-58, RF-59 y RN-23. Dejaría 64 en pendiente con su motivo, y `verificar` pasa. RF-58 se movería aunque su criterio dice además «copia idéntica del JSON del workflow»: la regla S1 solo mira las pruebas citadas.
- `docs/brain/reglas/comandos.md` (líneas 7–12) queda desactualizado tras C13: es del bibliotecario (spec §3 NO).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

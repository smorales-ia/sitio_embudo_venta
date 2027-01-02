# Spec · tarea 174 · El estado «construido» de la Spec se mueve solo, después de promover a main

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #174

## 1. Objetivo
Dejar listo el **programa** del paso que marca «construido» en la Spec: a partir de la Spec y del árbol de `main`, pasa
a `construido (<fecha>)` solo la celda «Estado» de los requisitos «pendiente» cuya prueba citada ya está en `main`, y
trae un modo `verificar` que rechaza, con un mensaje que nombra la línea, el ID y la columna, cualquier otro cambio a la
Spec. Además, el sha del mapa deja de depender del fin de línea. Lo conecta a GitHub Actions `<responsable>`: la fábrica
no puede escribir `.github/` (§3 NO, §6).

## 2. Contexto (fuentes)
- Spec, nota metodológica «Estado de cada requisito»: «construido» = está en `main` con su prueba o su criterio
  comprobable en el código; «pendiente» = aún no existe. Quién lo mueve (decisión del 30-dic-2026, issue #51): un paso
  propio después de cada promoción a `main`, que toca **solo la columna de estado**, con un chequeo del gate que rechaza
  cualquier otro cambio a la Spec hecho por ese paso y con `pnpm spec:mapa` en el mismo commit. Es la fuente de C1 a C12.
- Spec, nota metodológica «Criterios verificables»: cada requisito dice cómo se comprueba (prueba de vitest co-ubicada,
  comando u observación en la app). Fuente de S1.
- Formato de la celda: las filas ya marcadas llevan `construido (17-dic-2026)` (Spec §6.3, RF-42 a RF-44) y las tablas
  de requisitos tienen la cabecera `| ID | Requisito|Regla | Estado | Criterio verificable |` (35 tablas, de §1.2 a §7);
  la de §5 (TBD) usa «Criterio de cierre» y estados `pendiente`/`cerrado (<fecha>)`.
- Issue #174, criterios C1 a C4 (C4: el sha del mapa sobre el contenido en LF, ver `docs/brain/reglas/comandos.md`
  líneas 7–12, que documenta el síntoma en Windows).
- Código medido (FA-48): `scripts/brain/spec-mapa.mjs` línea 46 calcula `sha256` sobre los bytes crudos (`raw`), no
  sobre el texto en LF; la columna «Estado» del mapa solo distingue `retirada`, `superseded` y `cerrada` (función
  `ESTADO`, línea 105), así que el mapa **no** sabe qué está pendiente o construido: el paso lee las tablas de la Spec.
  La Spec del repo está hoy en LF (0 `\r`), así que el sha actual del mapa (`9bc99f3e3ed1ab55`) no cambia con C13.
- Precedente de prueba de un script: `src/lib/calendly-suscribir.test.ts` importa `../../scripts/calendly-suscribir.mjs`
  (vitest solo incluye `src/**/*.test.ts`; los `scripts/brain/*.test.mjs` no corren en el gate).
- Candado (referencia §Candado por agente, `.claude/hooks/candado.mjs` tabla `FIJAS`): `.github/**`, `docs/_md/**`,
  `docs/brain/reglas/**` y `factory.config.json` son fijas; `scripts/brain/**` no lo es. Riesgo alto de
  `scripts/brain/**` (referencia §Contrato de riesgo).
- No aplica RO-01 (`docs/brain/reglas/spec.md`): esta tarea no cambia el estado de ninguna RF ni el texto de la Spec.
- Sin ⚠ del mapa en juego. Sin adjuntos. Sin pedidos hermanos; ninguna spec deja nada a #174 (Grep `→ #174` vacío).

## 3. Alcance
**SÍ**
- `marcarConstruidos`: recorre las filas con ID de las tablas con columnas «Estado» y «Criterio verificable» y pasa a
  `construido (<fecha>)` la celda «Estado» de cada fila «pendiente» cuyo criterio se cumple en el árbol (regla de S1);
  no toca ninguna otra celda ni línea, y devuelve qué movió y, para cada pendiente que no movió, por qué.
- `verificarCambio`: compara la Spec de antes con la de después (y, si se le da, la lista de archivos cambiados) y
  rechaza todo lo que no sea una celda «Estado» que pasa de «pendiente…» a `construido (<dd-mmm-aaaa>)`, con un mensaje
  por cada cambio rechazado que nombra la línea, el ID (si hay) y la columna o el archivo.
- `fechaChile`: la fecha del día en `America/Santiago` con el formato de la Spec (`31-dic-2026`).
- `shaSpec`: sha256 del contenido de la Spec normalizado a LF; `spec-mapa.mjs` lo usa para la línea **sha256** del mapa.
- Línea de comandos `node scripts/brain/spec-estado.mjs marcar [--root <repo>] [--fecha <dd-mmm-aaaa>]` y
  `node scripts/brain/spec-estado.mjs verificar (--antes <archivo> | --base <ref de git>) [--despues <archivo>]
  [--archivos <lista>]`, con salida 0 = bien y 1 = rechazado o error. La Spec se ubica con `rutas.spec` de
  `factory.config.json` de `--root` (por defecto, la carpeta actual), igual que `spec-mapa.mjs`; `marcar` escribe la Spec
  e imprime los IDs movidos y los pendientes no movidos con su motivo. Con `--base`, la Spec de antes sale de
  `git show <ref>:<ruta>` y los archivos, de `git diff --name-only <ref>`.

**NO**
- El workflow que corre el paso después de cada promoción a `main` (`.github/workflows/<nuevo>.yml`): `.github/**` está
  bajo candado para todo agente (referencia §Candado por agente). Es un paso de `<responsable>` (§6, «Paso del
  responsable»), no de otro pedido.
- Enchufar `verificar` al gate (`.github/workflows/gate.yml`, que además es núcleo de la llave, o un paso nuevo en
  `gate.completo` de `factory.config.json`): ambos bajo candado. Paso de `<responsable>` (§6).
- Correr el paso sobre la Spec real ni cambiar ningún estado de `docs/_md/**` (bajo candado; lo hará el workflow).
- Pasar un «construido» de vuelta a «pendiente» tras un revert (el issue pide solo C1; §7 P2).
- Tocar la tabla de TBD de §5 («Criterio de cierre»): un TBD se cierra con su propio issue (skill `reglas-proyecto` §La
  Spec).
- Actualizar `docs/brain/reglas/comandos.md` (líneas 7–12) tras C13: es del bibliotecario (candado); queda en la captura.
- Un script nuevo en `package.json`, una dependencia nueva o cambios a `spec-mapa.mjs` fuera de la línea del sha.
- Regenerar `docs/brain/spec-mapa.md`: no cambia (la Spec ya está en LF); si cambiara, es señal de que C13 tocó otra cosa.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `scripts/brain/spec-estado.mjs` | crear | `filasConEstado`, `marcarConstruidos`, `verificarCambio`, `fechaChile`, `shaSpec` (exportadas, puras) y la línea de comandos `marcar` / `verificar` |
| `scripts/brain/spec-mapa.mjs` | modificar | la línea 46 usa `shaSpec` de `spec-estado.mjs` (sha sobre el texto en LF); nada más |
| `src/lib/spec-estado.test.ts` | crear | pruebas de C1 a C15, con Specs inventadas en carpetas temporales (`os.tmpdir()`) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 174`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas).

Datos de las pruebas: una Spec inventada con una tabla `| ID | Requisito | Estado | Criterio verificable |` y filas
`RF-90` a `RF-95` y `RN-90` (IDs que la Spec real no usa), y archivos de prueba inventados en una carpeta temporal.

**Del cambio**
- **C1** · Dado la fila `| RF-90 | Algo | pendiente | \`src/lib/a.test.ts\` («caso uno») |` y un `src/lib/a.test.ts` que
  contiene el texto `caso uno` · Cuando se llama `marcarConstruidos(texto, { leer, fecha: '31-dic-2026' })` (con `leer`
  = ruta → contenido o `null`) · Entonces la celda queda `construido (31-dic-2026)`, `movidos` es `['RF-90']` y todas
  las demás líneas del texto son idénticas byte a byte (mismo número de líneas).
  · **Verifica:** `src/lib/spec-estado.test.ts` › «C1 · mueve a construido la pendiente con su prueba en el árbol»
- **C2** · Dado la fila `RF-91` pendiente que cita `src/lib/no-existe.test.ts` y `leer` devuelve `null` para esa ruta ·
  Cuando se llama `marcarConstruidos` · Entonces la fila no cambia y `sinMover` trae `{ id: 'RF-91', motivo }` con
  `motivo` que contiene `src/lib/no-existe.test.ts`.
  · **Verifica:** `src/lib/spec-estado.test.ts` › «C2 · sin el archivo de prueba la fila sigue pendiente»
- **C3** · Dado la fila `RF-92` pendiente que cita `src/lib/a.test.ts` («caso uno», «caso dos») y el archivo solo
  contiene `caso uno` · Cuando se llama `marcarConstruidos` · Entonces la fila no cambia y el `motivo` de `RF-92`
  contiene `caso dos`.
  · **Verifica:** `src/lib/spec-estado.test.ts` › «C3 · un nombre de prueba que falta deja la fila pendiente»
- **C4** · Dado la fila `RN-90` pendiente que cita `src/lib/b.test.ts` sin nombres entre «…» · Cuando se llama
  `marcarConstruidos` con (a) un `b.test.ts` que contiene `RN-90` y (b) uno que solo contiene `RN-901` · Entonces en (a)
  `RN-90` queda `construido (31-dic-2026)` y en (b) sigue `pendiente`.
  · **Verifica:** `src/lib/spec-estado.test.ts` › «C4 · archivo citado sin nombres: mueve solo si el archivo nombra el ID»
- **C5** · Dado la fila `RF-93` pendiente cuyo criterio no cita ningún archivo de prueba (`Con el enlace vacío no carga
  el widget`) · Cuando se llama `marcarConstruidos` · Entonces la fila no cambia y su `motivo` contiene `sin prueba citada`.
  · **Verifica:** `src/lib/spec-estado.test.ts` › «C5 · un criterio sin prueba citada no se mueve»
- **C6** · Dado una fila `RF-94` con `construido`, una `RF-95` con `retirada (26-nov-2026)`, ambas citando un archivo que
  existe y nombra su ID, y una tabla `| ID | Pendiente | Estado | Criterio de cierre |` con `TBD-90` `pendiente` que cita
  ese mismo archivo · Cuando se llama `marcarConstruidos` · Entonces el texto devuelto es idéntico al de entrada y
  `movidos` está vacío.
  · **Verifica:** `src/lib/spec-estado.test.ts` › «C6 · no toca construidas, retiradas ni la tabla de TBD»
- **C7** · Dado una Spec y su versión de después en que solo la celda «Estado» de `RF-90` pasó de `pendiente` a
  `construido (31-dic-2026)` · Cuando se llama `verificarCambio({ antes, despues })` · Entonces devuelve `ok: true` y
  `cambios` nombra `RF-90`.
  · **Verifica:** `src/lib/spec-estado.test.ts` › «C7 · solo la columna Estado: pasa»
- **C8** · Dado una versión de después que además cambia una palabra de la columna «Requisito» de `RF-90` (en la línea
  `n` del texto inventado) · Cuando se llama `verificarCambio` · Entonces devuelve `ok: false` y uno de sus `errores`
  contiene `línea <n>`, `RF-90` y `«Requisito»`.
  · **Verifica:** `src/lib/spec-estado.test.ts` › «C8 · otra columna de la fila: falla y dice cuál»
- **C9** · Dado una versión de después que (a) cambia una línea fuera de las tablas (el título), (b) agrega una línea, o
  (c) cambia la celda «Estado» de `RF-94` de `construido` a `pendiente` · Cuando se llama `verificarCambio` · Entonces en
  los tres devuelve `ok: false`: (a) un error con `línea <n>` y `fuera de la columna «Estado»`, (b) uno que dice el número
  de líneas de antes y de después, (c) uno que contiene `RF-94`, `construido` y `pendiente`.
  · **Verifica:** `src/lib/spec-estado.test.ts` › «C9 · fuera de la tabla, líneas de más o un estado al revés: falla»
- **C10** · Dado `archivos: ['docs/_md/Embudo_iapro_Especificacion_v0_4_0.md', 'docs/brain/spec-mapa.md', 'src/lib/x.ts']`
  y una Spec con solo un cambio de «Estado» válido · Cuando se llama `verificarCambio({ antes, despues, archivos })` ·
  Entonces devuelve `ok: false` con un error que contiene `src/lib/x.ts`; con solo los dos primeros archivos, `ok: true`.
  · **Verifica:** `src/lib/spec-estado.test.ts` › «C10 · el paso solo puede tocar la Spec y su mapa»
- **C11** · Dado dos archivos temporales `antes.md` y `despues.md` (el de C8) · Cuando se corre
  `node scripts/brain/spec-estado.mjs verificar --antes <antes.md> --despues <despues.md>` · Entonces sale con código 1 y
  su salida de error contiene `RF-90` y `«Requisito»`; con el `despues.md` de C7, sale con código 0.
  · **Verifica:** `src/lib/spec-estado.test.ts` › «C11 · verificar por línea de comandos: 1 con el mensaje, 0 si solo cambia Estado»
- **C12** · Dado una carpeta temporal con una copia de `factory.config.json` del repo, una Spec inventada en
  `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` (con `**v0.4.0**` en la cabecera y la fila de C1) y su
  `src/lib/a.test.ts` · Cuando se corre `node scripts/brain/spec-estado.mjs marcar --root <tmp> --fecha 31-dic-2026`,
  después `node scripts/brain/spec-mapa.mjs --root <tmp>` y después `node scripts/brain/spec-mapa.mjs --root <tmp> --check`
  · Entonces la Spec de la carpeta trae `construido (31-dic-2026)` en `RF-90`, la salida de `marcar` nombra `RF-90` y el
  `--check` sale con código 0 (issue C3).
  · **Verifica:** `src/lib/spec-estado.test.ts` › «C12 · marcar y regenerar el mapa deja spec:check en verde»
- **C13** · Dado la misma Spec inventada guardada una vez con fin de línea LF y otra con CRLF, en dos carpetas temporales
  como las de C12 · Cuando se corre `node scripts/brain/spec-mapa.mjs --root <tmp>` en cada una · Entonces la línea
  `- **sha256:**` de los dos mapas es la misma, y `shaSpec(Buffer con CRLF) === shaSpec(Buffer con LF)` (issue C4).
  · **Verifica:** `src/lib/spec-estado.test.ts` › «C13 · el sha del mapa no depende del fin de línea»
- **C14** · Dado `new Date('2027-01-01T02:30:00Z')` (23:30 del 31-dic-2026 en Chile) y `new Date('2026-07-15T12:00:00Z')` ·
  Cuando se llama `fechaChile` · Entonces devuelve `31-dic-2026` y `15-jul-2026`; y `marcar` sin `--fecha` escribe la
  celda con `fechaChile` del momento en que corre.
  · **Verifica:** `src/lib/spec-estado.test.ts` › «C14 · la fecha va en hora de Chile y con el formato de la Spec»
- **C15** · Dado la Spec real del repo (`docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`) y el árbol del repo · Cuando se
  llama `marcarConstruidos` con `leer` sobre el árbol y luego `verificarCambio` con el texto original y el devuelto ·
  Entonces `filasConEstado` devuelve más de 100 filas, entre ellas `RF-01` y `RN-01`, y ninguna con ID `TBD-`, y
  `verificarCambio` da `ok: true` (lo que el paso produzca sobre la Spec real pasa su propio chequeo). La prueba no
  escribe la Spec ni afirma el estado de una fila (cambia con cada promoción).
  · **Verifica:** `src/lib/spec-estado.test.ts` › «C15 · sobre la Spec real el resultado pasa verificar»
- **C16** · Dado la rama de la tarea · Cuando se corre `pnpm spec:check` y después
  `git diff origin/dev...HEAD -- docs/brain/spec-mapa.md docs/_md ':(exclude).fabrica'` · Entonces el primero sale con
  código 0 y el segundo no muestra nada.
  · **Verifica:** los dos comandos, en la raíz del repo.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura a la base, al CRM ni al orquestador. Las pruebas escriben solo en carpetas de
  `os.tmpdir()` y nunca en `docs/_md/`. El paso real, cuando `<responsable>` lo conecte, escribirá la Spec en un commit
  (reversible con git, pero afirma un estado en el documento normativo: por eso C2 a C6 son conservadores).
- **Riesgo de seguridad:** el modo `--base` llama a `git show <ref>:<ruta>` y `git diff --name-only <ref>`: la ref y la
  ruta van como argumentos de `execFileSync` (sin shell). Sin red ni secretos.
- **`spec:check --refs`** revisa `scripts/`: `spec-estado.mjs` no puede citar un «Spec §x» inexistente.
- **Nivel esperado: alto** — `scripts/brain/**` es alto en el contrato de riesgo (`scripts/fabrica/riesgo.mjs`); nunca
  auto-merge, lo mergea `<responsable>`. Nada lo baja.
- **Paso del responsable (fuera del alcance, para el PR):** (1) un workflow en `.github/workflows/` con disparo `push` a
  `main` que, con historia completa, corre `node scripts/brain/spec-estado.mjs marcar`, `pnpm spec:mapa`, `pnpm spec:check`
  y `node scripts/brain/spec-estado.mjs verificar --base HEAD`, y deja el commit en una rama propia con su PR (P1);
  (2) en el gate, para los PR de esa rama, `verificar --base origin/<base del PR>` con `fetch-depth: 0` (hoy el checkout
  del gate es de profundidad 1 y no ve la base). Hasta entonces, los C1 y C2 del issue no se cumplen de punta a punta.
- **S1 · Cuándo un criterio «está cumplido en `main`»:** la fila cita al menos un archivo de prueba entre backticks
  (`*.test.ts`, `*.test.tsx`, `*.test.mjs`), cada uno existe en el árbol y, por archivo, cada nombre «…» de su paréntesis
  aparece literal en él o, si no trae nombres, el archivo nombra el ID (con borde: `RN-90` no calza con `RN-901`). Lo
  demás (observación en la app, revisión del diff, prueba en producción) no lo mueve el paso. Fuente: Spec nota
  metodológica «Estado de cada requisito» y «Criterios verificables»; recepción, dudas 3 y 4. Es diseño, no producto.
- **S2 · Solo pendiente → construido.** Fuente: issue C1 («queda construido»). El revert queda en §7 P2.
- **S3 · La celda nueva es `construido (<dd-mmm-aaaa>)`** en hora de Chile. Fuente: Spec §6.3 (RF-42 a RF-44) y
  `CLAUDE.md` «Horas».
- **S4 · Tablas que cuentan:** las de cabecera con «Estado» y «Criterio verificable» (RF, RN y RNF con ID); no la de TBD.
  Fuente: Spec §5 («Criterio de cierre») y skill `reglas-proyecto` §La Spec.
- **S5 · El paso lee las tablas de la Spec, no el mapa:** el mapa no guarda pendiente/construido (`spec-mapa.mjs`,
  función `ESTADO`). El issue dice «compare el mapa»; el resultado es el mismo y el mapa se regenera después.
- **S6 · Interfaz `APP`:** la única de `factory.config.json` (recepción, duda 1).

## 7. Preguntas abiertas
- P1 · ¿El commit del paso entra por un PR a `dev` (y llega a `main` en la promoción siguiente) o por uno a `main`? ·
  **Bloquea:** no (es del workflow, que arma `<responsable>`) · **Se resuelve con:** `CLAUDE.md` «Cómo trabajar» 4 (nunca
  un push directo a `dev` o `main`).
- P2 · ¿Un «construido» vuelve a «pendiente» si un revert en `main` borra su prueba? · **Bloquea:** no · **Se resuelve
  con:** Spec nota metodológica «Estado de cada requisito» (lo menciona como razón, no como regla del paso).

## 8. Fuera de la Spec
- Que el paso marque «construido» los requisitos cuyo criterio es una observación en la app o en producción (RF-07,
  RF-09, RF-18…): la Spec no dice cómo los comprobaría un programa; quedan a mano.
- Volver a «pendiente» tras un revert (P2).
- El workflow y la conexión al gate (§6, paso del responsable).

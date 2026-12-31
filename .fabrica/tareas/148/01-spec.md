# Spec · tarea 148 · pnpm test da un falso rojo en Windows: un test compara literales con salto de línea contra un archivo

Estado: LISTA

- **Interfaz:** APP · **Tipo:** test · **Scope:** embudo-iapro · **Issue:** #148

## 1. Objetivo
En el PC de Windows (`core.autocrlf` en `true`, archivos en CRLF en el disco) `pnpm test` marca en rojo
`src/lib/escritura.test.ts` › «RF-56 · C8 · …», que en el gate de la nube (LF) pasa. Para quien prueba un PR
(Sergio o una sesión en su PC), cada test de `src/` que lee un archivo como texto lo recibe con `\r\n` cambiado
por `\n`, y una prueba guardiana impide que vuelva a entrar una lectura sin normalizar.

## 2. Contexto (fuentes)
- Pedido: `issue.md` §«La causa» (líneas 28-40: `leer` de `src/lib/escritura.test.ts:16` sin normalizar y el
  `indexOf("\n  }\n", rama)` de la línea 416), §«Propuesta» (líneas 51-53: normalizar al leer en el helper) y
  líneas 58-59 («revisar si hay otros tests… arreglarlos todos de una»). Sin adjuntos.
- Spec RF-56 y RN-22 (§6.8, leídas por el mapa; sin ⚠): el caso C8 que falla vigila la fachada de YouTube de
  RF-56 / RN-22. El requisito **no cambia**: solo cambia cómo el test lee el archivo.
- `CLAUDE.md` «Cómo trabajar» 5 (línea 35: `test:hooks` falla por CRLF) y `docs/brain/reglas/comandos.md`
  (líneas 7-13: el mapa de la Spec en LF): las dos trampas CRLF ya anotadas. Esta tarea cubre la de `pnpm test`.
- `docs/brain/reglas/comandos.md` líneas 23-32 (FA-137, PR #168): cómo se escribe el comando de un criterio para que
  el auditor ciego lo pueda correr; C3 y C4 siguen esas tres reglas.
- RO-03 (`docs/brain/reglas/tests.md`): las pruebas «tal cual» comparan con su documento; normalizar el fin de línea
  no cambia qué se compara.
- Patrón que ya existe y se reutiliza (FA-125): `readFileSync(…, "utf8").replace(/\r\n/g, "\n")` en
  `src/lib/conversion.test.ts:13`, `src/lib/social.test.ts:16`, `src/lib/n8n-sin-negocio.test.ts:9` y en 22 lecturas
  más de los tests de `src/`.
- **Medición de la premisa (FA-48), rehecha el 31-dic-2026 tras la mezcla de `dev`** (aviso del probador en el
  informe de pruebas de esta tarea: la versión anterior de esta spec contaba 12). Grep `readFileSync(` en
  `src/**/*.test.ts` del árbol de la rama: 41 llamadas, 40 de texto (con `"utf8"`) y 1 binaria
  (`src/lib/n8n-sin-negocio.test.ts:12`); de las 40, **15 no normalizan** y 25 sí. Las 3 nuevas respecto de la
  medición anterior llegaron con la mezcla: `src/lib/correos/segmentos.test.ts:422`,
  `src/lib/migracion-campana-segmentos.test.ts:10` y `src/lib/sitio.test.ts:78`; además, las dos de
  `src/lib/email/rutas.test.ts` pasaron de las líneas 704 y 708 a 655 y 659, y las dos de `src/lib/sitio.test.ts` que
  ya normalizan, de 102 y 106 a 139 y 143. Solo una falla hoy en CRLF (la de C8, que busca `"\n  }\n"`); las otras
  14 pasan por suerte (comparan trozos de una línea, normalizan después con `normalizar()` o cortan por `"\n"` sin
  anclar el final) y quedarían expuestas al próximo literal multilínea. No hay tests `*.test.tsx` en `src/`.
- `src/lib/escritura.test.ts` lee archivos de `src/` y de `docs/embudo-escritura/` (líneas 16-18, 28-29, 106, 274-287,
  307, 403, 409), importa `../../next.config` (línea 13) y mira `public/iapro-logo.png` (línea 470); los `.tsx` se
  compilan con `"jsx": "react-jsx"` de `tsconfig.json`. La copia en CRLF de C3 lleva todo eso.

## 3. Alcance
**SÍ**
- Las 15 lecturas de texto sin normalizar de los tests de `src/` encadenan `.replace(/\r\n/g, "\n")` (lista en C1),
  empezando por el helper `leer` de `src/lib/escritura.test.ts:16`.
- Una prueba guardiana nueva, `src/lib/fin-de-linea.test.ts`, que barre todos los `src/**/*.test.ts` y falla
  nombrando `archivo:línea` de cada `readFileSync(…"utf8")` que no encadena esa normalización.
- `src/lib/escritura.test.ts` › «RF-56 · C8 · …» pasa con los archivos en CRLF, sin cambiar su aserción.

**NO**
- Cambiar una aserción, un literal buscado o el nombre de un caso de los tests existentes (en especial la línea 416
  de `src/lib/escritura.test.ts`): solo cambia la expresión de lectura.
- Tocar `src/components/escritura/VideoYoutube.tsx` ni otro archivo de la app.
- Agregar `.gitattributes`, tocar `core.autocrlf` o cualquier configuración de git (el pedido dice «sin tocar la
  configuración de git de nadie», issue.md:51).
- Escribir la «regla práctica» en el brain (`docs/brain/reglas/**`, `CLAUDE.md`): es riesgo alto y es trabajo del
  bibliotecario con la captura de aprendizajes, no de este PR (duda 1 de la recepción).
- Los tests de la fábrica (`*.check.mjs`, `pnpm test:hooks`): su trampa CRLF ya está anotada en `CLAUDE.md`.
- Un módulo compartido nuevo para leer archivos en los tests (`src/lib/*.ts` que no sea test): se repite el patrón
  de una línea que ya usan 25 lecturas.
- `src/lib/legal.ts` (código de la app, no un test).
- Las lecturas que ya normalizan (por ejemplo `src/lib/correos/segmentos.test.ts:437`,
  `src/lib/sitio.test.ts:139` y `:143`): no se reescriben ni se reformatean.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/fin-de-linea.test.ts` | crear | prueba guardiana de C1 y C2 (ya escrita por el probador; bajo candado) |
| `src/lib/escritura.test.ts` | modificar | helper `leer` (línea 16) normaliza `\r\n` |
| `src/lib/avisos.test.ts` | modificar | lectura de la línea 89 normaliza |
| `src/lib/correos/segmentos.test.ts` | modificar | lectura de la línea 422 normaliza |
| `src/lib/email/rutas.test.ts` | modificar | lecturas de las líneas 655 y 659 normalizan |
| `src/lib/embudo-oferta.test.ts` | modificar | lecturas de las líneas 71, 81 y 121 normalizan |
| `src/lib/migracion-campana-segmentos.test.ts` | modificar | lectura de la línea 10 normaliza |
| `src/lib/migracion-crm-negocio.test.ts` | modificar | lectura de la línea 13 normaliza |
| `src/lib/migracion-escritura.test.ts` | modificar | lectura de la línea 10 normaliza |
| `src/lib/migracion-lead-correo.test.ts` | modificar | lectura de la línea 10 normaliza |
| `src/lib/migracion-lead-por-email.test.ts` | modificar | lectura de la línea 9 normaliza |
| `src/lib/ofertas/escritura.test.ts` | modificar | lectura de la línea 120 normaliza |
| `src/lib/sitio.test.ts` | modificar | lectura de la línea 78 normaliza |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 148`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio** (solo lo propio de esta tarea):
- **C1** · Dados todos los archivos `src/**/*.test.ts` de la rama (incluido el propio guardián) · Cuando corre el
  guardián · Entonces la lista de incumplimientos es `[]`, donde un incumplimiento es `"<ruta>:<línea>"` (ruta
  relativa a la raíz, con `/`, y la línea donde empieza `readFileSync(`) de cada llamada `readFileSync(` cuyos
  argumentos incluyen `"utf8"` y que, tras su paréntesis de cierre, no sigue con `.replace(/\r\n/g, "\n")` (se
  aceptan los espacios, saltos de línea —también `\r\n`— y la coma final que deja el formateador dentro y antes del
  `.replace(`, como en `src/lib/sitio.test.ts:139-142`, `src/lib/sitio.test.ts:143-146` y
  `src/lib/correos/segmentos.test.ts:437-441`). Hoy en la rama, antes de construir, la lista trae 15:
  `src/lib/avisos.test.ts:89`, `src/lib/correos/segmentos.test.ts:422`, `src/lib/email/rutas.test.ts:655`,
  `src/lib/email/rutas.test.ts:659`, `src/lib/embudo-oferta.test.ts:71`, `src/lib/embudo-oferta.test.ts:81`,
  `src/lib/embudo-oferta.test.ts:121`, `src/lib/escritura.test.ts:16`,
  `src/lib/migracion-campana-segmentos.test.ts:10`, `src/lib/migracion-crm-negocio.test.ts:13`,
  `src/lib/migracion-escritura.test.ts:10`, `src/lib/migracion-lead-correo.test.ts:10`,
  `src/lib/migracion-lead-por-email.test.ts:9`, `src/lib/ofertas/escritura.test.ts:120` y
  `src/lib/sitio.test.ts:78`. Un `readFileSync(` sin `"utf8"` (lectura binaria, como
  `src/lib/n8n-sin-negocio.test.ts:12`) no cuenta.
  · **Verifica:** `src/lib/fin-de-linea.test.ts` › «C1 · toda lectura de texto de un test normaliza el fin de línea»
- **C2** · Dado el mismo barrido · Cuando se cuentan las lecturas de texto encontradas · Entonces son al menos 30 y
  entre las que cumplen están `src/lib/conversion.test.ts:13` (en una línea) y las dos de `src/lib/sitio.test.ts`
  que declaran `const doc` y `const diseno` (hoy líneas 139 y 143, con `.replace(` o sus argumentos en otra línea; el
  test las ubica por su declaración, no por un número fijo); y, con textos inventados en el propio test, el detector
  da 1 incumplimiento para `const a = readFileSync(x, "utf8");`, 0 para
  `const a = readFileSync(x, "utf8").replace(/\r\n/g, "\n");` y 0 para esa misma lectura partida en dos líneas con
  `\r\n` antes de `.replace(` (gemelo de presencia del barrido de C1).
  · **Verifica:** `src/lib/fin-de-linea.test.ts` › «C2 · el barrido encuentra las lecturas y el detector distingue»
- **C3** · Dada una copia, en `/tmp/fabrica-148-crlf`, de `src/`, `public/`, `docs/embudo-escritura/`,
  `next.config.ts`, `tsconfig.json`, `vitest.config.mts` y `package.json` del árbol de trabajo de la rama, con todos
  sus `.ts` y `.tsx` de `src/` y sus `.md` de `docs/` pasados a CRLF (como los deja `core.autocrlf=true` en Windows)
  · Cuando se corren ahí `src/lib/escritura.test.ts` y `src/lib/fin-de-linea.test.ts` · Entonces vitest informa
  `Test Files  2 passed (2)` y ningún `failed`. Contraste: en una segunda copia, `/tmp/fabrica-148-crlf-dev`, igual
  pero con `src/lib/escritura.test.ts` tomado de `origin/dev` (antes de pasar a CRLF), ese archivo falla en
  «RF-56 · C8 · el iframe es de youtube-nocookie y solo tras el clic» con `to be less than -1` (el rojo del pedido,
  issue.md:21-23). No es un test de vitest porque necesita los archivos en CRLF en el disco, y el repo y el gate están
  en LF. La copia se hace con cp -r de rutas exactas y la conversión con un glob de bash y sed, sin empaquetar el
  repo ni buscar con find.
  · **Verifica:** dos comandos (bash, cada uno en una sola línea, desde la raíz del repo; las carpetas son
  temporales y fuera del repo):
  1. `mkdir -p /tmp/fabrica-148-crlf/docs && cp -r src public next.config.ts tsconfig.json vitest.config.mts package.json /tmp/fabrica-148-crlf/ && cp -r docs/embudo-escritura /tmp/fabrica-148-crlf/docs/ && ln -sfn "$PWD/node_modules" /tmp/fabrica-148-crlf/node_modules && shopt -s globstar && sed -i 's/\r*$/\r/' /tmp/fabrica-148-crlf/src/**/*.ts /tmp/fabrica-148-crlf/src/**/*.tsx /tmp/fabrica-148-crlf/docs/**/*.md && cd /tmp/fabrica-148-crlf && ./node_modules/.bin/vitest run src/lib/escritura.test.ts src/lib/fin-de-linea.test.ts`
     → salida con `Test Files  2 passed (2)` y sin `failed`.
  2. `mkdir -p /tmp/fabrica-148-crlf-dev/docs && cp -r src public next.config.ts tsconfig.json vitest.config.mts package.json /tmp/fabrica-148-crlf-dev/ && cp -r docs/embudo-escritura /tmp/fabrica-148-crlf-dev/docs/ && git show origin/dev:src/lib/escritura.test.ts | tee /tmp/fabrica-148-crlf-dev/src/lib/escritura.test.ts > /dev/null && ln -sfn "$PWD/node_modules" /tmp/fabrica-148-crlf-dev/node_modules && shopt -s globstar && sed -i 's/\r*$/\r/' /tmp/fabrica-148-crlf-dev/src/**/*.ts /tmp/fabrica-148-crlf-dev/src/**/*.tsx /tmp/fabrica-148-crlf-dev/docs/**/*.md && cd /tmp/fabrica-148-crlf-dev && ./node_modules/.bin/vitest run src/lib/escritura.test.ts`
     → salida con `Test Files  1 failed (1)` y el caso «RF-56 · C8 · …» con `to be less than -1`.
- **C4** · Dado el diff de la rama contra `dev` en `src/` · Cuando se miran las líneas quitadas de los tests
  existentes · Entonces son exactamente 15, una por cada `archivo:línea` de C1 (la cabecera `@@ -<línea>` de cada
  una da ese número), y cada una contiene `readFileSync(`; la única de ellas con `expect(` es la de
  `src/lib/embudo-oferta.test.ts:81`, y su línea agregada conserva `.toContain("<Funnel />")`; la línea 416 de
  `src/lib/escritura.test.ts` no aparece entre las quitadas.
  · **Verifica:** comando `git diff -U0 origin/dev...HEAD -- src ':(exclude).fabrica'` (se leen las líneas que
  empiezan con un solo `-` y las cabeceras `@@ -<línea>`).

## 6. Riesgos y supuestos
- **Riesgo:** sin escrituras a la base, a HubSpot ni a n8n; no cambia código de la app. Nivel esperado **bajo**: todos
  los archivos son `*.test.ts` de `src/lib/` (no `src/app/api/**`, no `supabase/migrations/**`; los
  `migracion-*.test.ts` y `src/lib/correos/segmentos.test.ts` solo leen el SQL o la fuente como texto), y los tests no
  cuentan para el límite de líneas. Lo subiría tocar `.gitattributes` (afecta a todo el repo), `docs/brain/reglas/**`
  o un `CLAUDE.md` (alto), o un archivo de la app.
- **Riesgo de falso verde:** un guardián que no encuentra nada pasa siempre; por eso C2 exige el mínimo de 30
  lecturas y los casos inventados del detector, y C3 trae el contraste en rojo con el test de `origin/dev`.
- **Riesgo de quedar vieja otra vez:** si otra mezcla de `dev` trae una lectura nueva sin normalizar antes del gate,
  C1 la nombra con su `archivo:línea` y CE1 la deja fuera de §4: hay que volver a esta etapa, no ampliarla en la
  construcción (FA-128).
- **S1** · El constructor puede editar los 12 tests existentes de §4: el candado del constructor bloquea solo los
  tests de la lista «Candado» del informe de pruebas (`.claude/hooks/candado.mjs`), que trae solo
  `src/lib/fin-de-linea.test.ts`. El bloqueo de la vuelta anterior (todos los tests bajo candado por la carpeta 79 sin
  `estado.json`) quedó resuelto según el historial de `estado.json` (desbloqueo del 31-dic-2026, PR #184).
- **S2** · Normalizar antes de `normalizar()` (los `migracion-*.test.ts`) o antes de `split("\n")` no cambia el
  resultado en LF: `.replace(/\r\n/g, "\n")` sobre un texto sin `\r` lo deja igual, así que esos tests siguen verdes
  en el gate.
- **S3** · Los 34 tests de `src/lib/escritura.test.ts` pasan en CRLF con solo `VideoYoutube.tsx` en LF
  (issue.md:39-40, comprobado por quien abrió el pedido el 29-dic-2026).
- **S4** · Los comandos de C3 no los corrió el redactor (sin terminal) ni el probador (su candado le negó la copia a
  `/tmp`, según su informe): los corre el auditor ciego o quien pueda escribir fuera del repo. Siguen las tres reglas
  de `docs/brain/reglas/comandos.md:23-32`: lo vetado va en prosa y sin comillas invertidas, el único git show es
  `rev:ruta` y escribe con `| tee … > /dev/null` (nunca con `>` tras la ruta), y el git diff de C4 lleva la exclusión
  al final. Usan bash (`shopt -s globstar`) y GNU `sed` (Linux), los de la nube. Si se repiten, `cp -r` sobrescribe la
  copia anterior; el `sed` deja una sola `\r` por línea aunque el archivo ya esté en CRLF (`\r*$`).
- **S5** · Los textos inventados de C2 viven dentro del propio guardián, que también entra al barrido de C1: el
  guardián arma el nombre de la función por partes (`src/lib/fin-de-linea.test.ts:14`), así que el barrido no los
  cuenta como llamadas reales.

## 7. Preguntas abiertas
- Ninguna. Las dudas 1 y 2 de la recepción se resuelven así: la regla del brain queda fuera (§3 NO, la lleva el
  bibliotecario con la captura); el barrido arregla las 15 lecturas, no solo la que falla hoy (issue.md:58-59).

## 8. Fuera de la Spec
- Esta tarea es de infraestructura de pruebas: la Spec no tiene un requisito sobre el fin de línea de los tests.
  Sale del pedido (lección a código) y no agrega ni cambia ninguna RF.
- La regla práctica para el brain («un test que compara literales con salto de línea contra un archivo del repo
  solo es fiable con LF», issue.md:55-56): queda en la captura de aprendizajes de esta tarea para el bibliotecario.
- Normalizar los tests de la fábrica (`*.check.mjs`) o fijar `eol=lf` en el repo con `.gitattributes`.

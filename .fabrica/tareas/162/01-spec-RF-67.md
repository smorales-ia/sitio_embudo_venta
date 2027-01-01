# Spec · tarea 162 · bloque 1 · RF-67 · servicio `replica`, línea de comandos, tres resultados y topes

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #162 (tanda B, bloque 1 de 6, base, junto con RF-68)

## 1. Objetivo
Nace la carpeta `replica/`, fuera de `src/`, con lo que sostiene a todo el runner: su `package.json` sin
dependencias, su `Dockerfile` (Node 22 y Chromium) y la línea de comandos `node replica/runner.mjs --caso --etapa
--ambiente [--email]`. La corrida termina siempre en `ETAPA LISTA` (0), `DETENIDO` (3) o `NO CORRIÓ` (1) y tiene
topes: así quien la lance (una persona en la consola o, más adelante, el cron) sabe si el ambiente quedó tocado.

## 2. Contexto (fuentes)
- Spec RF-67 (§7.2): comando, tres resultados con su código, primera línea del resumen con `RESULTADO: ` y ninguna
  otra, topes (12 min de cota para la corrida completa, 20 de tope del servicio). Su criterio nombra tres casos de
  `replica/runner.test.mjs`: «sin caso termina en NO CORRIÓ sin abrir el navegador», «un ambiente que no es dev ni
  production termina en NO CORRIÓ nombrándolo» y «el tope del servicio cubre la cota de las etapas».
- Spec RNF-10 (§4): el runner no agrega dependencias, solo Node 22 y un Chromium por CDP; `replica/package.json` sin
  dependencias de producción; duración acotada (12 y 20 minutos).
- Spec RNF-09 (§4): falla cerrada; ante cualquier duda sobre el ambiente el runner no escribe.
- Spec §7.1, fila «Corre en el hosting»: servicio `replica` del ambiente `dev`, desplegado desde la rama `dev`.
- Diseño (no normativo, manda la Spec): `docs/replica-autonoma/01-diseno-construccion.md` §2 (`replica/Dockerfile`:
  «Node 22 + Chromium, con la misma estrategia liviana de `infra/n8n`»: versión fija, nunca `latest`, como
  `infra/n8n/pruebas/Dockerfile`), §5.3 (tabla de resultados; «una barrera que falla antes del primer
  `POST /api/lead` da `NO CORRIÓ`; la misma barrera después da `DETENIDO`»), §6 (cotas por etapa: entrada 1, contacto
  2, preguntas 2, cita 2, recordatorios 2, correos 3; «Cota total 12 minutos; tope del servicio, 20»), §12.1 (cómo se
  lanza), §13 (fila «La cota de duración frente al tope del servicio», unitaria, en el gate), §16.1 (ejemplo de
  primera línea `RESULTADO: ETAPA LISTA — todo — …`).
- Issue #162, notas: todo vive en `replica/`; el runner no importa nada de la app salvo `src/lib/firma.ts`,
  `src/lib/lead.ts` y `src/lib/ofertas/`; sin dependencias de producción; ninguna prueba abre el `dev` real.
- Skill `stack-app` §Dónde vive cada cosa (fila «Réplica autónoma del embudo»: `replica/`, fuera de `src/`) y
  §Railway (la configuración del despliegue es riesgo alto). `scripts/fabrica/riesgo.mjs` línea 121:
  `['alto', '**/Dockerfile', 'despliegue (extra)']`.
- Código medido (FA-48): `replica/` no existe (Glob `replica/**` sin resultados). `vitest.config.mts` solo incluye
  `src/**/*.test.ts`, así que `replica/*.test.mjs` no corre en `pnpm test`; `eslint.config.mjs` no ignora `replica/`,
  así que `pnpm lint` sí revisa los `.mjs` nuevos; `tsconfig.json` no incluye `.mjs`. No hay `pnpm-workspace.yaml`.
- Mapa: sin ⚠ para RF-67, RNF-09 ni RNF-10.
- Bloque vecino: RF-68 (mismo bloque 1) es el registro de etapas, su encadenamiento con `--etapa todo` y las imágenes
  por paso. Su spec (`01-spec-RF-68.md`) se escribe en esta misma fase y aún no está en disco.

## 3. Alcance
**SÍ**
- `replica/package.json`: `"private": true`, `"type": "module"`, `engines.node` `>=22`, sin `dependencies`,
  `devDependencies`, `optionalDependencies` ni `peerDependencies`, y sin lockfile en `replica/`.
- Los módulos de `replica/` solo importan módulos `node:*`, rutas relativas dentro de `replica/` y, como únicas
  excepciones de la app, `src/lib/firma.ts`, `src/lib/lead.ts` y `src/lib/ofertas/`.
- `replica/Dockerfile`: un solo `FROM` con Node 22 de versión fija (no `latest`), Chromium instalado con
  `apt-get … --no-install-recommends`, sin `npm`/`pnpm`/`yarn install`, sin copiar el repositorio entero, sin secretos,
  con `USER node` y `CMD ["node", "replica/runner.mjs"]`.
- Lectura de argumentos: `--caso <caso>`, `--etapa <etapa|todo>`, `--ambiente <dev|production>` y `--email <lead>`
  (opcional). Termina en `NO CORRIÓ`, nombrando la opción o el valor, y **sin abrir el navegador ni llamar a la red**,
  cuando falta `--caso`, `--etapa` o `--ambiente`; cuando `--ambiente` no es exactamente `dev` ni `production`; cuando
  `--etapa` no es `todo` ni el nombre de una etapa registrada (registro de RF-68); cuando `--caso` no es un nombre en
  minúsculas con guiones (`^[a-z0-9]+(-[a-z0-9]+)*$`); cuando una opción no es de las cuatro, se repite o viene sin valor.
- Tres resultados y su código de salida: `ETAPA LISTA` → 0, `DETENIDO` → 3, `NO CORRIÓ` → 1. La corrida lleva una
  marca «ya escribió» que enciende quien escribe (la etapa, a través del contexto que recibe); si la corrida no termina,
  el resultado es `DETENIDO` con la marca encendida y `NO CORRIÓ` sin ella. Un error lanzado por una etapa no rompe el
  runner: termina en uno de los tres resultados.
- El resumen que el runner escribe en la consola: su primera línea empieza con `RESULTADO: ` seguido del resultado
  (`ETAPA LISTA`, `DETENIDO` o `NO CORRIÓ`) y ninguna otra línea empieza con `RESULTADO: `, aunque un valor recibido
  traiga un salto de línea. Con `NO CORRIÓ` el resumen nombra la causa.
- Topes: constantes `COTA_CORRIDA_MIN = 12` y `TOPE_SERVICIO_MIN = 20`; cada etapa se corta al pasar su cota; antes de
  abrir el navegador, si la suma de las cotas de las etapas a correr pasa de 12 minutos, `NO CORRIÓ`; un ayudante
  `conTope` que corta cualquier espera al pasar su tope, nombrándola; y un tope del servicio de 20 minutos en la entrada
  de la línea de comandos que termina la corrida aunque todo lo demás quede colgado.
- Importar `replica/runner.mjs` desde una prueba no corre la línea de comandos (solo corre al ejecutarlo con `node`).

**NO**
- El registro de etapas, el encadenamiento con `--etapa todo`, la parada en la primera que no termine y la imagen por
  paso en el bucket `replica` (→ #162 · RF-68 · Spec §7.2, mismo bloque 1).
- Las diez barreras, la marca del lead (`--email` con el dominio de réplica), `production = solo_lectura` y «cualquier
  POST en production termina en NO CORRIÓ» (→ #162 · RF-74 · Spec §7.2 y RN-28 §7.9). Aquí `--email` solo se lee como
  argumento; `--ambiente production` pasa la lectura de argumentos y nada más.
- El navegador a 375 px, su filtro de red y quién enciende la marca «ya escribió» al ver el primer `POST /api/lead`
  (→ #162 · RF-69 · Spec §7.2).
- El limpiador de secretos sobre el resumen y la consola (→ #162 · RF-73 · Spec §7.2).
- Leer y validar el kit, `replica/casos/vigente.json`, `replica/ambientes.json`, el script `pnpm replica:check` y su
  paso en `gate.completo`; tocar `factory.config.json` o el `package.json` de la raíz (→ #162 · RF-82 · Spec §7.4).
- Las secciones del resumen («Qué pasó», «Cómo seguir»…) y la fila de `replica_corridas` (→ #163 · RF-72 · Spec
  §7.2), la reanudación por `--email` y «las etapas después del contacto exigen `--email`» (→ #163 · RF-71 · Spec §7.2),
  y el decisor y el cron horario (→ #165 · RF-84 · Spec §7.5). Plan `docs/replica-autonoma/02-plan-construccion-tandas.md`
  §4 (tandas C y E); ver P1.
- Las etapas reales (`entrada`…`correos`, RF-75 a RF-80) y cualquier escritura en el Supabase de pruebas o en `dev`.
- Crear el servicio `replica` en el hosting, su cron o sus variables: es un paso de `<responsable>` fuera del repo.
- Un `README.md` o `CLAUDE.md` en `replica/`, tocar `docs/brain/INDICE.md`, la Spec o el diseño.
- Cualquier dependencia nueva, en `replica/` o en la raíz.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `replica/package.json` | crear | `private`, `type: module`, `engines.node >=22`, sin dependencias de ningún tipo |
| `replica/Dockerfile` | crear | Node 22 de versión fija (`bookworm-slim`) + Chromium por `apt-get`, `COPY replica/`, `USER node`, `CMD ["node", "replica/runner.mjs"]` |
| `replica/runner.mjs` | crear | `correr({ argv, … })` con dependencias inyectadas (abrir navegador, red, reloj, etapas del registro de RF-68) que devuelve `{ resultado, codigo, resumen }`; `principal(…)`, la entrada de la línea de comandos con el tope de 20 min, que escribe el resumen y fija `process.exitCode`; solo corre como programa, no al importarlo |
| `replica/resultado.mjs` | crear | los tres resultados, `codigoDe(resultado)` y la primera línea `RESULTADO: …` sin otra línea igual |
| `replica/topes.mjs` | crear | `COTA_CORRIDA_MIN`, `TOPE_SERVICIO_MIN`, `cubreCota(cotasMin)` y `conTope(promesa, ms, nombre)` |
| `replica/runner.test.mjs` | crear | casos C1..C15 con `node:test` y `node:assert/strict`, navegador, red y reloj simulados |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 162`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

Todas las pruebas corren con `node --test replica/runner.test.mjs` (Node 22, sin instalar nada). Las simulaciones:
«navegador espía» = una función de apertura que cuenta sus llamadas; «red espía» = un `fetch` que cuenta sus llamadas y
rechaza; «reloj simulado» = `mock.timers` de `node:test`; «etapa simulada» = una etapa de prueba con nombre, cota en
minutos y una función que la corre (el registro real es de RF-68).

**Del cambio:**
- **C1** · Dado `argv = ["--etapa", "todo", "--ambiente", "dev"]` (sin `--caso`), el navegador espía y la red espía ·
  Cuando se llama `correr` · Entonces devuelve `resultado: "NO CORRIÓ"` y `codigo: 1`, la primera línea del resumen
  empieza con `RESULTADO: NO CORRIÓ`, el resumen contiene `--caso`, y el navegador y la red tienen 0 llamadas.
  · **Verifica:** `replica/runner.test.mjs` › «C1 · sin caso termina en NO CORRIÓ sin abrir el navegador»
- **C2** · Dado `--caso diagnostico-califica-agenda --etapa todo` con `--ambiente staging` y, en otra llamada, con
  `--ambiente Production`, y el navegador y la red espía · Cuando se llama `correr` · Entonces cada una devuelve
  `NO CORRIÓ` con `codigo: 1`, el resumen contiene el valor recibido (`staging`, `Production`) y el navegador y la
  red tienen 0 llamadas.
  · **Verifica:** `replica/runner.test.mjs` › «C2 · un ambiente que no es dev ni production termina en NO CORRIÓ nombrándolo»
- **C3** · Dado, partiendo de `--caso diagnostico-califica-agenda --etapa todo --ambiente dev`, cada una de estas
  variantes: (a) sin `--etapa` → nombra `--etapa`; (b) sin `--ambiente` → nombra `--ambiente`; (c) `--etapa pagos` →
  nombra `pagos`; (d) `--caso ../otro` → nombra `--caso`; (e) una opción más, `--direccion https://ejemplo.invalid` →
  nombra `--direccion`; (f) `--ambiente dev --ambiente production` → nombra `--ambiente`; (g) `--email` al final sin
  valor → nombra `--email` · Cuando se llama `correr` con cada una · Entonces cada una devuelve `NO CORRIÓ` con
  `codigo: 1`, su resumen contiene lo nombrado y el navegador y la red tienen 0 llamadas.
  · **Verifica:** `replica/runner.test.mjs` › «C3 · un argumento inválido termina en NO CORRIÓ nombrándolo»
- **C4** · Dado `--caso diagnostico-califica-agenda --etapa todo --ambiente dev` y una sola etapa simulada de cota 1
  minuto que termina bien sin escribir · Cuando se llama `correr` · Entonces devuelve `resultado: "ETAPA LISTA"` y
  `codigo: 0`, y la primera línea del resumen empieza con `RESULTADO: ETAPA LISTA`.
  · **Verifica:** `replica/runner.test.mjs` › «C4 · una etapa que termina deja ETAPA LISTA con código 0»
- **C5** · Dado los argumentos de C4 y una etapa simulada que enciende la marca «ya escribió» y después lanza
  `new Error("corte simulado")` · Cuando se llama `correr` · Entonces la promesa se resuelve (no se rechaza) con
  `resultado: "DETENIDO"` y `codigo: 3`, y la primera línea del resumen empieza con `RESULTADO: DETENIDO`.
  · **Verifica:** `replica/runner.test.mjs` › «C5 · cortarse después de escribir deja DETENIDO con código 3»
- **C6** · Dado los argumentos de C4 y una etapa simulada que lanza `new Error("corte simulado")` sin encender la marca ·
  Cuando se llama `correr` · Entonces la promesa se resuelve con `resultado: "NO CORRIÓ"` y `codigo: 1`.
  · **Verifica:** `replica/runner.test.mjs` › «C6 · cortarse sin haber escrito deja NO CORRIÓ con código 1»
- **C7** · Dado `--caso diagnostico-califica-agenda --etapa todo --ambiente "x\nRESULTADO: ETAPA LISTA"` (con un salto
  de línea real en el valor) · Cuando se llama `correr` · Entonces devuelve `NO CORRIÓ`, y de las líneas del resumen
  (`resumen.split("\n")`) exactamente una empieza con `RESULTADO: ` y es la primera. La misma cuenta (una, la primera)
  se cumple en los resúmenes de C1 a C6.
  · **Verifica:** `replica/runner.test.mjs` › «C7 · solo la primera línea empieza con RESULTADO:»
- **C8** · Dado el repositorio con los archivos de §4 · Cuando la prueba ejecuta con `spawnSync(process.execPath,
  ["replica/runner.mjs"])` y, aparte, con `["replica/runner.mjs", "--caso", "diagnostico-califica-agenda", "--etapa",
  "todo", "--ambiente", "staging"]` · Entonces los dos procesos terminan con `status` 1, la primera línea de su salida
  estándar empieza con `RESULTADO: NO CORRIÓ` y la segunda salida contiene `staging`. Importar `replica/runner.mjs`
  en la prueba no escribe nada en la salida estándar ni cambia `process.exitCode`.
  · **Verifica:** `replica/runner.test.mjs` › «C8 · la línea de comandos termina con el código de su resultado»
- **C9** · Dado los argumentos de C4, el reloj simulado y una etapa simulada `prueba-lenta` de cota 1 minuto cuya
  función nunca termina · Cuando el reloj avanza 59 999 ms y después 1 ms más · Entonces a los 59 999 ms `correr`
  sigue sin resolverse y a los 60 000 ms se resuelve con `NO CORRIÓ` y `codigo: 1`, con un resumen que contiene
  `prueba-lenta` y `1 minuto`. Con la misma etapa encendiendo la marca antes de colgarse, se resuelve con `DETENIDO` y
  `codigo: 3`.
  · **Verifica:** `replica/runner.test.mjs` › «C9 · una etapa que pasa su cota se corta»
- **C10** · Dado el reloj simulado · Cuando se llama `conTope(p, 30000, "la agenda")` con (a) una promesa `p` que
  nunca se resuelve y (b) una promesa que se resuelve con `"hecho"` a los 10 000 ms · Entonces (a) se rechaza justo
  al avanzar 30 000 ms, no antes, con un error cuyo mensaje contiene `la agenda`; (b) se resuelve con `"hecho"` y,
  avanzando el reloj 30 000 ms más, no se rechaza.
  · **Verifica:** `replica/runner.test.mjs` › «C10 · cada espera tiene tope»
- **C11** · Dado `replica/topes.mjs` · Cuando la prueba lo importa · Entonces `COTA_CORRIDA_MIN === 12`,
  `TOPE_SERVICIO_MIN === 20`, `TOPE_SERVICIO_MIN > COTA_CORRIDA_MIN`; `cubreCota([1, 2, 2, 2, 2, 3])` (las cotas del
  diseño §6, suman 12) es verdadero y `cubreCota([1, 2, 2, 2, 2, 4])` (suman 13) es falso; y la suma de las cotas de
  las etapas del registro real (RF-68) no pasa de `COTA_CORRIDA_MIN`.
  · **Verifica:** `replica/runner.test.mjs` › «C11 · el tope del servicio cubre la cota de las etapas»
- **C12** · Dado `--caso diagnostico-califica-agenda --etapa todo --ambiente dev`, dos etapas simuladas de cota 7
  minutos cada una (suman 14) y el navegador y la red espía · Cuando se llama `correr` · Entonces devuelve
  `NO CORRIÓ` con `codigo: 1`, el resumen contiene `12 minutos`, ninguna de las dos etapas se ejecutó y el navegador y
  la red tienen 0 llamadas.
  · **Verifica:** `replica/runner.test.mjs` › «C12 · etapas que no caben en la cota no empiezan»
- **C13** · Dado el reloj simulado y `principal` con una corrida simulada que nunca se resuelve · Cuando el reloj
  avanza 1 199 999 ms y después 1 ms más · Entonces a los 1 199 999 ms no escribió nada en la salida y a los
  1 200 000 ms (20 minutos) escribe un resumen cuya primera línea empieza con `RESULTADO: NO CORRIÓ`, que contiene
  `20 minutos`, y deja el código 1. Si la corrida encendió la marca «ya escribió» antes de colgarse, la primera
  línea empieza con `RESULTADO: DETENIDO` y el código es 3.
  · **Verifica:** `replica/runner.test.mjs` › «C13 · el tope del servicio termina una corrida colgada»
- **C14** · Dado `replica/package.json` y los archivos `replica/**/*.mjs` · Cuando la prueba los lee · Entonces el
  `package.json` tiene `private: true`, `type: "module"` y `engines.node` igual a `">=22"`, no tiene ninguna de las
  claves `dependencies`, `devDependencies`, `optionalDependencies` ni `peerDependencies`, y en `replica/` no existe
  `pnpm-lock.yaml`, `package-lock.json` ni `yarn.lock`; y cada especificador de `import … from "<x>"` y de
  `import("<x>")` de esos archivos empieza con `node:` o con `./` o `../` y resuelve dentro de `replica/`, o resuelve a
  `src/lib/firma.ts`, `src/lib/lead.ts` o un archivo de `src/lib/ofertas/`.
  · **Verifica:** `replica/runner.test.mjs` › «C14 · replica no trae dependencias ni importa la app»
- **C15** · Dado `replica/Dockerfile` · Cuando la prueba lo lee como texto · Entonces tiene exactamente una línea que
  empieza con `FROM ` y cumple `^FROM node:22\.(1[89]|[2-9][0-9])\.[0-9]+-bookworm-slim$`; contiene la palabra
  `chromium` y `--no-install-recommends`; no contiene `npm install`, `npm ci`, `pnpm install`, `pnpm add` ni
  `yarn`; ninguna línea cumple `^COPY \.\s` (no copia el repositorio entero) y una empieza con `COPY replica/`; no
  contiene (sin distinguir mayúsculas) `secret`, `token`, `password` ni `_key`; tiene una línea `USER node` y una
  línea que cumple `^CMD \["node", ?"replica/runner\.mjs"\]$`.
  · **Verifica:** `replica/runner.test.mjs` › «C15 · el Dockerfile es Node 22 fijo con Chromium y sin dependencias»
- **C16** · Dado el cambio aplicado · Cuando se corre `pnpm lint` · Entonces termina con código 0 (el lint de la raíz
  revisa los `.mjs` de `replica/`).
  · **Verifica:** `pnpm lint` (paso del gate), sin errores.
- **C17** · Dado `replica/runner.test.mjs` · Cuando se corre `grep -cE 'railway\.app|supabase\.co|iapro\.cl' replica/runner.test.mjs`
  · Entonces imprime `0`: ninguna prueba nombra el `dev` real, un Supabase ni `production` (RN-32; el issue: «ninguna
  prueba del runner abre el dev real»).
  · **Verifica:** el comando, salida `0`.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura en la base ni en el orquestador. En este bloque no existe ninguna etapa que
  escriba (las etapas reales son de las tandas C y D) y el runner no tiene dirección de ningún ambiente todavía
  (`ambientes.json` es de RF-82). Lo grave sería un runner que, con argumentos dudosos, siguiera de largo: C1, C2, C3 y
  C12 fijan que se detiene antes de abrir el navegador y de llamar a la red.
- **Riesgo de seguridad:** `--caso` se usará como nombre de carpeta en `replica/casos/<caso>/kit/` (RF-82): C3 (d)
  cierra la salida de la carpeta con `../`. El `Dockerfile` no lleva secretos (C15); los secretos de la réplica llegan
  como variables del servicio `replica` de `dev` (diseño §4.3), nunca al repo.
- **Nivel esperado: alto.** Lo sube `replica/Dockerfile` (`**/Dockerfile`, alto, `scripts/fabrica/riesgo.mjs` línea
  121). El resto es código nuevo fuera de las reglas de hoy (bajo); más de 400 líneas de código lo dejarían en medio por
  tamaño. La tanda entera ya sale alta por el bloque 5 (`factory.config.json` y `package.json` de la raíz). Lo aprueba
  `<responsable>`.
- **Riesgo de choque entre bloques:** `replica/runner.mjs` lo tocan RF-67 y RF-68 en el mismo bloque 1, y después
  RF-69, RF-73, RF-74 y RF-82 para conectar lo suyo; cada uno agrega, ninguno debe cambiar C1..C15. Si el `Dockerfile`
  necesita copiar un archivo de `src/` (p. ej. `src/lib/firma.ts`), lo agrega el bloque que lo importa y lo revisa INT-1.
- **Aviso:** el `Dockerfile` no se construye en el gate (el gate no tiene Docker); C15 revisa su texto. Que la imagen
  arranque en el hosting se comprueba cuando `<responsable>` cree el servicio `replica`.
- **S1** · Las pruebas de `replica/` usan `node:test` y `node:assert/strict` y corren con `node --test`, no con vitest ·
  fuente: RNF-10 (sin dependencias) y `vitest.config.mts` (`include: ["src/**/*.test.ts"]`). Hasta que RF-82 agregue
  `pnpm replica:check` al gate, el auditor las corre a mano con `node --test replica/runner.test.mjs`.
- **S2** · `DETENIDO` y `NO CORRIÓ` se deciden por lo escrito **en esta corrida** (la marca «ya escribió») · fuente:
  RF-67 («DETENIDO (3, ya escribió un lead y se cortó) y NO CORRIÓ (1, no escribió nada)») y diseño §5.3. Quién
  enciende la marca al salir el primer `POST /api/lead` es de RF-69 y RF-74; qué pasa al retomar con `--email`, de RF-71.
- **S3** · El tope del servicio (20 min) lo aplica el propio runner en su entrada, como último recurso, porque ninguna
  fuente dice que el hosting corte el proceso · fuente: RF-67 y RNF-10 («su duración está acotada»). La cota de 12
  minutos se cumple con dos reglas: la suma de cotas de las etapas a correr no pasa de 12 (C12) y cada etapa se corta en
  su cota (C9).
- **S4** · Lo mínimo que RF-67 necesita de una etapa es su nombre, su cota en minutos, la función que la corre y un
  contexto donde encender la marca; la forma completa del módulo y del registro la fija RF-68 · fuente: Spec RF-68
  («Una etapa nueva se agrega con su módulo sin modificar las existentes») y diseño §6 (contrato común de la etapa).
- **S5** · Node 22 de versión 22.18 o posterior en el `Dockerfile`: desde esa versión Node ejecuta un `.ts` sin
  compilar, y el issue pide que el runner importe `src/lib/firma.ts` solo con Node 22 · fuente: issue #162, notas.
- **S6** · `bookworm-slim`, Chromium por `apt-get` y `USER node`: la estrategia liviana de versión fija de
  `infra/n8n/pruebas/Dockerfile` (diseño §2), con el usuario sin privilegios que trae la imagen oficial de Node.
- **S7** · El valor de `--ambiente` se compara exacto (`Production` no es `production`) · fuente: RNF-09 (ante la duda,
  no escribe) y RF-67 (`<dev|production>`).

## 7. Preguntas abiertas
- P1 · Las tandas C (#163: RF-71, RF-72) y E (#165: RF-84) aún no tienen spec; el NO de §3 les deja las secciones del
  resumen, la reanudación y el decisor según el plan `02-plan-construccion-tandas.md` §4. Sus specs tienen que tenerlas
  en su SÍ · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-71.md` y `01-spec-RF-72.md` de #163, `01-spec-RF-84.md` de #165.
- P2 · Recepción, duda 1: no está confirmado que la tanda A (#161) esté en `dev`. RF-67 no depende de ella (no lee
  `replica_corridas` ni el espejo) · **Bloquea:** no · **Se resuelve con:** el director, con `git log origin/dev`.

## 8. Fuera de la Spec
- Crear el servicio `replica` en el hosting (ambiente `dev`, `replica/Dockerfile`, cron, variables): paso de
  `<responsable>` cuando toque activarlo; la Spec §7.1 lo nombra, pero no es código del repo.

# Spec · bloque 1/6 · esqueleto, comandos y registro de etapas (tarea 162)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-67 · C1». -->

- **Bloque:** 1/6 · **RF:** RF-67, RF-68 · **Base:** sí

---

<!-- 01-spec-RF-67.md -->
# Spec · tarea 162 · bloque 1 · RF-67 · servicio `replica`, línea de comandos, tres resultados y topes

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #162 (tanda B, bloque 1 de 6, base, junto con RF-68)
- **Respuestas:** reescrita con la sección «## Respuestas» de `issue.md` (RF-67 · P1 y P2; RF-68 · P1; RF-69 · P2;
  RF-73 · nota; INT-1 · P1). Cada criterio que sale de una lleva `**Respuesta:**`.

## 1. Objetivo
Nace la carpeta `replica/`, fuera de `src/`, con lo que sostiene al runner: su `package.json` sin dependencias, su
`Dockerfile` (Node 22 y Chromium) y la línea de comandos `node replica/runner.mjs --caso --etapa --ambiente [--email]`,
que abre el navegador por un abridor inyectado y llama a la cadena de etapas de RF-68. La corrida termina siempre en
`ETAPA LISTA` (0), `DETENIDO` (3) o `NO CORRIÓ` (1), con topes, para que quien la lance (una persona o, más adelante, el
cron) sepa si el ambiente quedó tocado.

## 2. Contexto (fuentes)
- Spec RF-67 (§7.2): comando, tres resultados con su código, primera línea del resumen con `RESULTADO: ` y ninguna
  otra, topes (12 min de cota para la corrida completa, 20 de tope del servicio). Su criterio nombra tres casos de
  `replica/runner.test.mjs`: «sin caso termina en NO CORRIÓ sin abrir el navegador», «un ambiente que no es dev ni
  production termina en NO CORRIÓ nombrándolo» y «el tope del servicio cubre la cota de las etapas».
- Spec RNF-10 (§4): sin dependencias, solo Node 22 y un Chromium por CDP; `replica/package.json` sin dependencias de
  producción; duración acotada (12 y 20 minutos). Spec RNF-09 (§4): falla cerrada.
- Spec §7.1, fila «Corre en el hosting»: servicio `replica` del ambiente `dev`. Spec RF-68 (§7.2): la cadena de etapas
  (su spec hermana `01-spec-RF-68.md`, mismo bloque 1).
- **Respuestas del issue** (`issue.md` §Respuestas):
  - RF-67 · P1: RF-71 y RF-72 van en #163 y RF-84 en #165 (plan §4); el NO de esta spec queda así.
  - RF-67 · P2: la tanda A está en `dev` (PR #211, commit `fbab216`); el SQL del bucket está en `supabase/replica/`
    (medido: existe `supabase/replica/20270101120000_replica.sql`). RF-67 no lo lee.
  - RF-68 · P1: RF-67 fija `correrCadena({ etapa, etapas, pestana, email, corrida, supabase, cargarEtapa, fetchImpl,
    marca })` y aplica `ETAPAS[].cota` con `conTope` al cargar cada etapa; nombre único en ASCII: `pestana`.
  - RF-69 · P2: RF-67 deja `correr({ argv, abrirNavegador, fetchImpl, reloj, cargarEtapa })` con
    `abrirNavegador({ origen, alEscribir })`; INT-1 pone el valor por omisión con `crearAbridor`.
  - RF-73 · nota: la protección de consola y de `globalThis.fetch` va dentro de `principal()`, nunca al importar
    `runner.mjs` (calza con el criterio de importación de esta spec, aquí C11).
  - INT-1 · P1: con `--ambiente production` el runner termina en `NO CORRIÓ` sin abrir el navegador ni usar la red; lo
    cambia INT-1 C4 (a), no este bloque.
- Diseño (no normativo, manda la Spec): `docs/replica-autonoma/01-diseno-construccion.md` §2 (`replica/Dockerfile`:
  Node 22 + Chromium, versión fija como `infra/n8n/pruebas/Dockerfile`), §5.3 (tabla de resultados), §6 (cotas por
  etapa 1, 2, 2, 2, 2 y 3; «Cota total 12 minutos; tope del servicio, 20»), §13 (cota frente al tope, unitaria).
- Issue #162, notas: todo vive en `replica/`; el runner no importa nada de la app salvo `src/lib/firma.ts`,
  `src/lib/lead.ts` y `src/lib/ofertas/`; sin dependencias de producción; ninguna prueba abre el `dev` real.
- Skill `stack-app` (fila «Réplica autónoma del embudo»: `replica/`, fuera de `src/`; §Railway: la configuración del
  despliegue es riesgo alto). `scripts/fabrica/riesgo.mjs` línea 121: `['alto', '**/Dockerfile', 'despliegue (extra)']`.
- Código medido (FA-48, 1-ene-2027): `replica/` no existe (Glob `replica/**` vacío). `vitest.config.mts` solo incluye
  `src/**/*.test.ts` (las `replica/*.test.mjs` no corren en `pnpm test`); `eslint.config.mjs` no ignora `replica/`
  (`pnpm lint` revisa los `.mjs` nuevos).
- Specs hermanas que esperan algo de este bloque (Grep `RF-67` en las specs de la tanda): RF-82 · C3 (entrada
  programática con navegador y `fetch` simulados), RF-73 · C15 (el runner nombra el valor recibido y sale con 1), RF-74
  §3 NO (imprimir el resultado y salir con su código). Todo está en el SÍ.
- Mapa: sin ⚠ para RF-67, RF-68, RNF-09 ni RNF-10.

## 3. Alcance
**SÍ**
- `replica/package.json`: `"private": true`, `"type": "module"`, `engines.node` `>=22`, sin `dependencies`,
  `devDependencies`, `optionalDependencies` ni `peerDependencies`, y sin lockfile en `replica/`.
- Los módulos de `replica/` solo importan `node:*`, rutas relativas dentro de `replica/` y, como únicas excepciones de
  la app, `src/lib/firma.ts`, `src/lib/lead.ts` y `src/lib/ofertas/`.
- `replica/Dockerfile`: un solo `FROM` con Node 22 de versión fija (no `latest`), Chromium por `apt-get …
  --no-install-recommends`, sin `npm`/`pnpm`/`yarn install`, sin copiar el repositorio entero, sin secretos, con
  `USER node` y `CMD ["node", "replica/runner.mjs"]`.
- `correr({ argv, abrirNavegador, fetchImpl, reloj, cargarEtapa, etapas, marca })` devuelve
  `{ resultado, codigo, resumen }`. Los cinco primeros son los de la Respuesta RF-69 · P2; `etapas` (por omisión
  `ETAPAS` de RF-68) y `marca` (por omisión, una nueva) son opcionales y sirven a las pruebas y a `principal`;
  `reloj` por omisión es `{ ahora: () => Date.now() }`.
- Lectura de argumentos: `--caso <caso>`, `--etapa <etapa|todo>`, `--ambiente <dev|production>` y `--email <lead>`
  (opcional). Termina en `NO CORRIÓ`, nombrando la opción o el valor, **sin abrir el navegador, sin cargar una etapa y
  sin llamar a la red**, cuando falta `--caso`, `--etapa` o `--ambiente`; cuando `--ambiente` no es exactamente `dev`
  ni `production`; cuando `--etapa` no es `todo` ni el nombre de una de `etapas`; cuando `--caso` no cumple
  `^[a-z0-9]+(-[a-z0-9]+)*$`; cuando una opción no es de las cuatro, se repite o viene sin valor.
- Antes de abrir el navegador, si la suma de las cotas de las etapas a correr pasa de 12 minutos, `NO CORRIÓ`.
- El navegador se abre una sola vez, con `abrirNavegador({ origen, alEscribir })`: `origen` es `null` en este bloque
  (la dirección de cada ambiente es de RF-82 y la une INT-1) y `alEscribir()` enciende la marca «ya escribió». Si
  `abrirNavegador` rechaza, `NO CORRIÓ` nombrando el navegador, sin cargar etapas ni llamar a la red. En este bloque
  `correr` no trae abridor por omisión (sin él, el mismo `NO CORRIÓ`): lo pone INT-1 con `crearAbridor`.
- `armarCadena(…)` arma el objeto que recibe `correrCadena` (RF-68) con exactamente las nueve claves de la Respuesta
  RF-68 · P1: `etapa` (el valor de `--etapa`), `etapas`, `pestana` (lo que entregó `abrirNavegador`), `email` (el de
  `--email`, o `undefined` sin él), `corrida` (`<caso>-<reloj.ahora()>`), `supabase` (`null` en este bloque: la
  configuración sale de `env`, que une INT-1), `cargarEtapa` (envuelto), `fetchImpl` y `marca`. `correr` llama a
  `correrCadena` con ese objeto.
- El `cargarEtapa` envuelto devuelve el módulo de la etapa con su `correr` pasado por `conTope` con la cota de esa
  etapa en `etapas` (minutos × 60 000 ms); al pasarla, la etapa se corta y el resumen nombra la etapa y su cota
  («1 minuto», «N minutos»). Un módulo `null` pasa tal cual.
- La marca «ya escribió» (`{ encendida, encender() }`) la enciende quien escribe: `alEscribir` del navegador o, a
  través de la cadena, la etapa (RF-68). Resultado: si la cadena devolvió `ETAPA LISTA`, `ETAPA LISTA` (0); si no y la
  marca está encendida, `DETENIDO` (3); si no, el resultado de la cadena (`NO CORRIÓ` o el `DETENIDO` de retomar, RF-68).
  Un error lanzado dentro de la corrida no rompe el runner: `DETENIDO` con la marca encendida, `NO CORRIÓ` sin ella.
- Resumen: su primera línea empieza con `RESULTADO: ` seguido del resultado, y ninguna otra línea empieza con
  `RESULTADO: `, aunque un valor recibido traiga un salto de línea. Con `NO CORRIÓ` nombra la causa; si la cadena no
  terminó, nombra la `etapa` que devolvió.
- Topes: `COTA_CORRIDA_MIN = 12`, `TOPE_SERVICIO_MIN = 20`, `cubreCota(cotasMin)` y `conTope(promesa, ms, nombre)`, que
  rechaza al pasar su tope nombrando la espera. `principal(…)` (la entrada de la línea de comandos) crea la marca, la
  pasa a `correr`, escribe el resumen, fija `process.exitCode` y, a los 20 minutos, escribe el resumen del tope y llama
  a `salir(codigo)` (por omisión `process.exit`) aunque la corrida siga colgada.
- Importar `replica/runner.mjs` desde una prueba no corre la línea de comandos, no escribe en la salida y no cambia
  `process.exitCode`, `globalThis.fetch`, `console.log` ni `console.error` (Respuesta RF-73 · nota).

**NO**
- El registro `ETAPAS`, `resolverEtapas`, el cargador por omisión, `correrCadena`, el contexto de la etapa
  (`contexto.pestana`, `antesDeEscribir`, `paso`, `saltar`) y la imagen por paso (→ #162 · RF-68 · Spec §7.2, mismo
  bloque 1).
- Las diez barreras, la marca del lead (`--email` con el dominio de réplica) y `production = solo_lectura`
  (→ #162 · RF-74 · Spec §7.2 y RN-28 §7.9). Aquí `--email` solo se lee como argumento.
- Terminar en `NO CORRIÓ` con `--ambiente production` sin abrir el navegador ni la red (→ #162 · INT-1 C4 (a) ·
  Respuesta INT-1 · P1): aquí `production` pasa la lectura de argumentos y nada más.
- El abridor por omisión con `crearAbridor` (Chromium, CDP y pestaña filtrada), el `origen` leído de `ambientes.json`,
  el `lead` con su email generado, `env` y la configuración `supabase`, el cierre de la pestaña al terminar
  (→ #162 · INT-1 §3 SÍ · Respuesta RF-69 · P2 e INT-1 · P2), y el navegador a 375 px con su filtro (→ #162 · RF-69 ·
  Spec §7.2).
- El limpiador y la protección de consola y de `globalThis.fetch` dentro de `principal()` (→ #162 · RF-73 · Spec §7.2).
- Leer y validar el kit, `replica/ambientes.json`, `pnpm replica:check` y su paso en `gate.completo`; tocar
  `factory.config.json` o el `package.json` de la raíz (→ #162 · RF-82 · Spec §7.4).
- Las secciones del resumen («Qué pasó», «Cómo seguir»…) y la fila de `replica_corridas` (→ #163 · RF-72 · Spec §7.2),
  la reanudación por `--email` (→ #163 · RF-71 · Spec §7.2) y el decisor y el cron (→ #165 · RF-84 · Spec §7.5). Lo
  confirma la Respuesta RF-67 · P1 (plan `docs/replica-autonoma/02-plan-construccion-tandas.md` §4).
- Las etapas reales (RF-75 a RF-80) y cualquier escritura en el Supabase de pruebas o en `dev`.
- Crear el servicio `replica` en el hosting, su cron o sus variables (paso de `<responsable>` fuera del repo).
- Un `README.md` o `CLAUDE.md` en `replica/`, tocar `docs/brain/`, la Spec o el diseño; cualquier dependencia nueva.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `replica/package.json` | crear | `private`, `type: module`, `engines.node >=22`, sin dependencias de ningún tipo |
| `replica/Dockerfile` | crear | Node 22 de versión fija (`bookworm-slim`) + Chromium por `apt-get`, `COPY replica/`, `USER node`, `CMD ["node", "replica/runner.mjs"]` |
| `replica/runner.mjs` | crear | `correr`, `armarCadena`, la marca «ya escribió» y `principal` (tope de 20 min); `principal` solo corre como programa |
| `replica/resultado.mjs` | crear | los tres resultados, `codigoDe(resultado)` y el resumen con una sola línea `RESULTADO: …` |
| `replica/topes.mjs` | crear | `COTA_CORRIDA_MIN`, `TOPE_SERVICIO_MIN`, `cubreCota(cotasMin)` y `conTope(promesa, ms, nombre)` |
| `replica/runner.test.mjs` | crear | casos C1..C18 con `node:test` y `node:assert/strict`, con navegador, red, reloj y etapas simulados |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 162`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

Todas las pruebas corren con `node --test replica/runner.test.mjs` (Node 22, sin instalar nada). Simulaciones:
«abridor espía» = un `abrirNavegador` que guarda cada objeto recibido y resuelve con una pestaña simulada `P0` (un
objeto congelado `{ foto }`); «red espía» = un `fetchImpl` que cuenta sus llamadas y rechaza; «reloj simulado» =
`mock.timers` de `node:test` más `reloj = { ahora: () => 1767312000000 }`; «etapa simulada» = una entrada
`{ nombre, cota }` de `etapas` y su módulo `{ pasos: ["uno"], correr(contexto) }` que entrega un `cargarEtapa` espía
(`null` para las que el caso no nombra); sus `correr` no llaman a `contexto.paso`. `BASE` = `["--caso",
"diagnostico-califica-agenda", "--etapa", "todo", "--ambiente", "dev"]`.

**Del cambio:**
- **C1** · Dado `argv = ["--etapa", "todo", "--ambiente", "dev"]` (sin `--caso`), el abridor, la red y el
  `cargarEtapa` espía · Cuando se llama `correr` · Entonces devuelve `resultado: "NO CORRIÓ"` y `codigo: 1`, la primera
  línea del resumen empieza con `RESULTADO: NO CORRIÓ`, el resumen contiene `--caso`, y el abridor, la red y
  `cargarEtapa` tienen 0 llamadas.
  · **Verifica:** `replica/runner.test.mjs` › «C1 · sin caso termina en NO CORRIÓ sin abrir el navegador»
- **C2** · Dado `BASE` con `--ambiente staging` y, en otra llamada, con `--ambiente Production`, y los mismos espías ·
  Cuando se llama `correr` · Entonces cada una devuelve `NO CORRIÓ` con `codigo: 1`, el resumen contiene el valor
  recibido (`staging`, `Production`) y el abridor, la red y `cargarEtapa` tienen 0 llamadas.
  · **Verifica:** `replica/runner.test.mjs` › «C2 · un ambiente que no es dev ni production termina en NO CORRIÓ nombrándolo»
- **C3** · Dado, partiendo de `BASE`, cada variante: (a) sin `--etapa` → nombra `--etapa`; (b) sin `--ambiente` →
  nombra `--ambiente`; (c) `--etapa pagos` → nombra `pagos`; (d) `--caso ../otro` → nombra `--caso`; (e) una opción
  más, `--direccion https://ejemplo.invalid` → nombra `--direccion`; (f) `--ambiente dev --ambiente production` →
  nombra `--ambiente`; (g) `--email` al final sin valor → nombra `--email` · Cuando se llama `correr` con cada una ·
  Entonces cada una devuelve `NO CORRIÓ` con `codigo: 1`, su resumen contiene lo nombrado y el abridor, la red y
  `cargarEtapa` tienen 0 llamadas.
  · **Verifica:** `replica/runner.test.mjs` › «C3 · un argumento inválido termina en NO CORRIÓ nombrándolo»
- **C4** · Dado `BASE`, el abridor espía y `etapas = [{ nombre: "prueba-lista", cota: 1 }]`, cuyo módulo devuelve
  `{ resultado: "ETAPA LISTA" }` · Cuando se llama `correr` · Entonces devuelve `resultado: "ETAPA LISTA"` y
  `codigo: 0`, la primera línea del resumen empieza con `RESULTADO: ETAPA LISTA` y `cargarEtapa` se llamó una vez, con
  `"prueba-lista"`.
  · **Verifica:** `replica/runner.test.mjs` › «C4 · una etapa que termina deja ETAPA LISTA con código 0»
- **C5** · Dado `BASE`, el abridor espía y `etapas = [{ nombre: "prueba-escribe", cota: 1 }]`, cuyo módulo llama
  `await contexto.antesDeEscribir()` y después lanza `new Error("corte simulado")` · Cuando se llama `correr` ·
  Entonces la promesa se resuelve (no se rechaza) con `resultado: "DETENIDO"` y `codigo: 3`, la primera línea del
  resumen empieza con `RESULTADO: DETENIDO` y el resumen contiene `prueba-escribe`.
  · **Verifica:** `replica/runner.test.mjs` › «C5 · cortarse después de escribir deja DETENIDO con código 3»
- **C6** · Dado `BASE`, el abridor espía y una etapa simulada `prueba-corte` cuyo módulo lanza
  `new Error("corte simulado")` sin avisar ninguna escritura · Cuando se llama `correr` · Entonces la promesa se
  resuelve con `resultado: "NO CORRIÓ"` y `codigo: 1`, y el resumen contiene `prueba-corte`.
  · **Verifica:** `replica/runner.test.mjs` › «C6 · cortarse sin haber escrito deja NO CORRIÓ con código 1»
- **C7** · Dado `BASE`, el abridor espía y una etapa simulada `prueba-pagina` cuyo módulo guarda `contexto.pestana`,
  llama al `alEscribir` que recibió el abridor y después lanza `new Error("corte simulado")` · Cuando se llama
  `correr` · Entonces el abridor se llamó una sola vez, con un objeto cuyas claves son exactamente `origen` y
  `alEscribir`, `origen === null` y `typeof alEscribir === "function"`; la etapa vio `contexto.pestana === P0`; y el
  resultado es `DETENIDO` con `codigo: 3`.
  · **Respuesta:** issue.md §Respuestas RF-69 · P2 y RF-68 · P1
  · **Verifica:** `replica/runner.test.mjs` › «C7 · el navegador se abre una vez y lo que escribe la página enciende la marca»
- **C8** · Dado `BASE`, una etapa simulada, la red y el `cargarEtapa` espía y un `abrirNavegador` que rechaza con
  `new Error("sin chromium")` · Cuando se llama `correr` · Entonces devuelve `NO CORRIÓ` con `codigo: 1`, el resumen
  contiene `navegador`, y la red y `cargarEtapa` tienen 0 llamadas. (Sin abridor, el mismo resultado solo vale en este
  bloque: INT-1 pone el abridor por omisión, así que la prueba no lo fija.)
  · **Respuesta:** issue.md §Respuestas RF-69 · P2
  · **Verifica:** `replica/runner.test.mjs` › «C8 · si el navegador no abre termina en NO CORRIÓ sin cargar etapas»
- **C9** · Dado `etapas` simuladas `E`, la pestaña `P0`, la red espía `F`, una marca `M`, un `cargarEtapa` espía `K` y
  `reloj = { ahora: () => 1767312000000 }` · Cuando se llama `armarCadena` con los argumentos de `BASE` y, aparte, con
  `BASE` + `["--email", "replica-67@replica.invalid"]` · Entonces cada objeto devuelto tiene exactamente las claves
  `etapa`, `etapas`, `pestana`, `email`, `corrida`, `supabase`, `cargarEtapa`, `fetchImpl` y `marca`, con
  `etapa === "todo"`, `etapas === E`, `pestana === P0`, `corrida === "diagnostico-califica-agenda-1767312000000"`,
  `supabase === null`, `fetchImpl === F`, `marca === M`, `typeof cargarEtapa === "function"`; `email` es `undefined`
  en el primero y `"replica-67@replica.invalid"` en el segundo.
  · **Respuesta:** issue.md §Respuestas RF-68 · P1
  · **Verifica:** `replica/runner.test.mjs` › «C9 · la cadena recibe las nueve claves fijadas»
- **C10** · Dado `BASE` con `--ambiente "x\nRESULTADO: ETAPA LISTA"` (con un salto de línea real en el valor) · Cuando
  se llama `correr` · Entonces devuelve `NO CORRIÓ`, y de las líneas del resumen (`resumen.split("\n")`) exactamente
  una empieza con `RESULTADO: ` y es la primera. La misma cuenta (una, la primera) se cumple en los resúmenes de C1 a C8.
  · **Verifica:** `replica/runner.test.mjs` › «C10 · solo la primera línea empieza con RESULTADO:»
- **C11** · Dado el repositorio con los archivos de §4 y de RF-68 · Cuando la prueba ejecuta
  `spawnSync(process.execPath, ["replica/runner.mjs"])` y, aparte, con `["replica/runner.mjs", "--caso",
  "diagnostico-califica-agenda", "--etapa", "todo", "--ambiente", "staging"]` · Entonces los dos procesos terminan con
  `status` 1, la primera línea de su salida estándar empieza con `RESULTADO: NO CORRIÓ` y la segunda salida contiene
  `staging`. Y, en el proceso de la prueba, importar `replica/runner.mjs` no escribe en la salida estándar y deja
  `process.exitCode`, `globalThis.fetch`, `console.log` y `console.error` iguales (`===`) a los de antes de importarlo.
  · **Respuesta:** issue.md §Respuestas RF-73 · nota
  · **Verifica:** `replica/runner.test.mjs` › «C11 · la línea de comandos termina con el código de su resultado»
- **C12** · Dado `BASE`, el abridor espía, el reloj simulado y `etapas = [{ nombre: "prueba-lenta", cota: 1 }]`, cuyo
  módulo nunca termina · Cuando el reloj avanza 59 999 ms y después 1 ms más · Entonces a los 59 999 ms `correr` sigue
  sin resolverse y a los 60 000 ms se resuelve con `NO CORRIÓ` y `codigo: 1`, con un resumen que contiene
  `prueba-lenta` y `1 minuto`. Con el mismo módulo llamando `await contexto.antesDeEscribir()` antes de colgarse, se
  resuelve con `DETENIDO` y `codigo: 3`.
  · **Respuesta:** issue.md §Respuestas RF-68 · P1 (la cota sale de `etapas[].cota`, con `conTope` al cargar)
  · **Verifica:** `replica/runner.test.mjs` › «C12 · una etapa que pasa su cota se corta»
- **C13** · Dado el reloj simulado · Cuando se llama `conTope(p, 30000, "la agenda")` con (a) una promesa `p` que
  nunca se resuelve y (b) una que se resuelve con `"hecho"` a los 10 000 ms · Entonces (a) se rechaza justo al avanzar
  30 000 ms, no antes, con un error cuyo mensaje contiene `la agenda`; (b) se resuelve con `"hecho"` y, avanzando el
  reloj 30 000 ms más, no se rechaza.
  · **Verifica:** `replica/runner.test.mjs` › «C13 · cada espera tiene tope»
- **C14** · Dado `replica/topes.mjs` y `ETAPAS` de `replica/etapas.mjs` (RF-68) · Cuando la prueba los importa ·
  Entonces `COTA_CORRIDA_MIN === 12`, `TOPE_SERVICIO_MIN === 20`, `TOPE_SERVICIO_MIN > COTA_CORRIDA_MIN`;
  `cubreCota([1, 2, 2, 2, 2, 3])` (suman 12) es verdadero y `cubreCota([1, 2, 2, 2, 2, 4])` (suman 13) es falso; y
  `cubreCota(ETAPAS.map((e) => e.cota))` es verdadero.
  · **Verifica:** `replica/runner.test.mjs` › «C14 · el tope del servicio cubre la cota de las etapas»
- **C15** · Dado `BASE`, dos etapas simuladas de cota 7 minutos cada una (suman 14) y los espías · Cuando se llama
  `correr` · Entonces devuelve `NO CORRIÓ` con `codigo: 1`, el resumen contiene `12 minutos`, y el abridor, la red y
  `cargarEtapa` tienen 0 llamadas.
  · **Verifica:** `replica/runner.test.mjs` › «C15 · etapas que no caben en la cota no empiezan»
- **C16** · Dado el reloj simulado y `principal` con `escribir` y `salir` espías y un `correrImpl` que recibe la marca
  y nunca se resuelve · Cuando el reloj avanza 1 199 999 ms y después 1 ms más · Entonces a los 1 199 999 ms `escribir`
  y `salir` tienen 0 llamadas, y a los 1 200 000 ms `escribir` recibió un resumen cuya primera línea empieza con
  `RESULTADO: NO CORRIÓ` y que contiene `20 minutos`, y `salir` se llamó con `1`. Si el `correrImpl` llamó
  `marca.encender()` antes de colgarse, la primera línea empieza con `RESULTADO: DETENIDO` y `salir` recibe `3`.
  · **Verifica:** `replica/runner.test.mjs` › «C16 · el tope del servicio termina una corrida colgada»
- **C17** · Dado `replica/package.json` y los archivos `replica/**/*.mjs` · Cuando la prueba los lee · Entonces el
  `package.json` tiene `private: true`, `type: "module"` y `engines.node` igual a `">=22"`, no tiene ninguna de las
  claves `dependencies`, `devDependencies`, `optionalDependencies` ni `peerDependencies`, y en `replica/` no existe
  `pnpm-lock.yaml`, `package-lock.json` ni `yarn.lock`; y cada especificador de `import … from "<x>"` y de
  `import("<x>")` de esos archivos empieza con `node:` o es relativo y resuelve dentro de `replica/`, o resuelve a
  `src/lib/firma.ts`, `src/lib/lead.ts` o un archivo de `src/lib/ofertas/`.
  · **Verifica:** `replica/runner.test.mjs` › «C17 · replica no trae dependencias ni importa la app»
- **C18** · Dado `replica/Dockerfile` · Cuando la prueba lo lee como texto · Entonces tiene exactamente una línea que
  empieza con `FROM ` y cumple `^FROM node:22\.(1[89]|[2-9][0-9])\.[0-9]+-bookworm-slim$`; contiene `chromium` y
  `--no-install-recommends`; no contiene `npm install`, `npm ci`, `pnpm install`, `pnpm add` ni `yarn`; ninguna línea
  cumple `^COPY \.\s` y una empieza con `COPY replica/`; no contiene (sin distinguir mayúsculas) `secret`, `token`,
  `password` ni `_key`; tiene una línea `USER node` y una que cumple `^CMD \["node", ?"replica/runner\.mjs"\]$`.
  · **Verifica:** `replica/runner.test.mjs` › «C18 · el Dockerfile es Node 22 fijo con Chromium y sin dependencias»
- **C19** · Dado el cambio aplicado · Cuando se corre `pnpm lint` · Entonces termina con código 0 (el lint de la raíz
  revisa los `.mjs` de `replica/`).
  · **Verifica:** `pnpm lint` (paso del gate), sin errores.
- **C20** · Dado `replica/runner.test.mjs` · Cuando se corre
  `grep -cE 'railway\.app|supabase\.co|iapro\.cl' replica/runner.test.mjs` · Entonces imprime `0`: ninguna prueba
  nombra el `dev` real, un Supabase real ni `production` (RN-32; issue: «ninguna prueba del runner abre el dev real»).
  · **Verifica:** el comando, salida `0`.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura en la base ni en el orquestador. En este bloque no existe ninguna etapa que
  escriba (las reales son de #163 y #164), `origen` y `supabase` van `null` y no hay abridor por omisión: la línea de
  comandos real termina en `NO CORRIÓ` hasta que INT-1 una el navegador. Lo grave sería un runner que con argumentos
  dudosos siguiera de largo: C1, C2, C3, C8 y C15 fijan que se detiene antes de abrir el navegador, cargar una etapa o
  llamar a la red.
- **Riesgo de seguridad:** `--caso` será nombre de carpeta en `replica/casos/<caso>/kit/` (RF-82): C3 (d) cierra la
  salida con `../`. El `Dockerfile` no lleva secretos (C18); los de la réplica llegan como variables del servicio
  `replica` de `dev` (diseño §4.3), nunca al repo.
- **Nivel esperado: alto.** Lo sube `replica/Dockerfile` (`**/Dockerfile`, `scripts/fabrica/riesgo.mjs` línea 121). El
  resto es código nuevo (bajo hoy; medio cuando el bloque 5 sume la regla `replica/**`, `excepto_tests: true`); más de
  400 líneas de código lo dejarían en medio por tamaño. La tanda entera ya sale alta por el bloque 5
  (`factory.config.json` y `package.json` de la raíz). Lo aprueba `<responsable>`.
- **Riesgo de choque entre bloques:** `replica/runner.mjs` lo tocan después RF-73 (protección en `principal`), RF-82
  (`cargarKit` antes del navegador) e INT-1 (guardia, abridor, `env`, `lead`, cierre); cada uno agrega, ninguno debe
  romper C1..C18. Si el `Dockerfile` necesitara un archivo de `src/`, lo agrega el bloque que lo importa y lo revisa INT-1.
- **Aviso:** el `Dockerfile` no se construye en el gate (no hay Docker); C18 revisa su texto. Que la imagen arranque se
  ve cuando `<responsable>` cree el servicio `replica`.
- **S1** · Las pruebas de `replica/` usan `node:test` y corren con `node --test`, no con vitest · fuente: RNF-10 y
  `vitest.config.mts` (`include: ["src/**/*.test.ts"]`). Hasta que RF-82 agregue `pnpm replica:check` al gate, el
  auditor las corre con `node --test replica/runner.test.mjs`.
- **S2** · `DETENIDO` frente a `NO CORRIÓ` se decide por la marca «ya escribió» de esta corrida y, al retomar con
  `--email`, por la regla de la cadena · fuente: Spec RF-67 («`DETENIDO` (3, ya escribió un lead y se cortó) y
  `NO CORRIÓ` (1, no escribió nada)»), diseño §5.3 y `01-spec-RF-68.md` C7. El `antesDeEscribir` de la cadena cuenta
  como escritura solo sin `desde` o con `desde` distinto de `supabase` (Respuesta RF-74 · nota): C5 y C12 lo llaman sin
  `desde`.
- **S3** · El tope del servicio (20 min) lo aplica el propio runner en `principal`, como último recurso: ninguna
  fuente dice que el hosting corte el proceso · fuente: RF-67 y RNF-10 («su duración está acotada»). La cota de 12 min
  se cumple con dos reglas: la suma de cotas no pasa de 12 (C15) y cada etapa se corta en su cota (C12).
- **S4** · La forma de la marca (`{ encendida, encender() }`) y que `correrCadena` la encienda al avisar una escritura
  los fija esta spec para el bloque 1; la Respuesta RF-68 · P1 solo nombra la clave `marca` · fuente: Spec RF-67
  («ya escribió un lead») e INT-1 §3 SÍ («Marca "ya escribió" (RF-67)»). C5 y C12 no dependen de que la cadena la
  encienda: la cadena ya devuelve `DETENIDO` tras `antesDeEscribir` (`01-spec-RF-68.md` C6).
- **S5** · Node 22.18 o posterior en el `Dockerfile`: desde esa versión Node ejecuta un `.ts` sin compilar, y el issue
  pide que el runner pueda importar `src/lib/firma.ts` solo con Node 22 · fuente: issue #162, notas.
- **S6** · `bookworm-slim`, Chromium por `apt-get` y `USER node`: la estrategia liviana de versión fija de
  `infra/n8n/pruebas/Dockerfile` (diseño §2), con el usuario sin privilegios de la imagen oficial de Node.
- **S7** · `--ambiente` se compara exacto (`Production` no es `production`) · fuente: RNF-09 y RF-67 (`<dev|production>`).
- **S8** · `supabase: null` no llega a usarse en este bloque: sin módulos en `replica/etapas/` la cadena se detiene al
  cargar la primera etapa, antes de cualquier imagen (`01-spec-RF-68.md` S2), y las etapas simuladas de las pruebas no
  llaman a `contexto.paso` · fuente: Respuesta RF-68 · P2 (`replica/etapas/` no se crea en esta tanda) e INT-1 §3 SÍ
  (la configuración sale de `env`).

## 7. Preguntas abiertas
- Ninguna: las dos de la versión anterior (P1 y P2) las contestó `<responsable>` (issue.md §Respuestas RF-67 · P1 y P2)
  y quedaron aplicadas en §2 y §3 NO.

## 8. Fuera de la Spec
- Crear el servicio `replica` en el hosting (ambiente `dev`, `replica/Dockerfile`, cron, variables): paso de
  `<responsable>` cuando toque activarlo; la Spec §7.1 lo nombra, pero no es código del repo.

---

<!-- 01-spec-RF-68.md -->
# Spec · tarea 162 · RF-68 · etapas nombradas, encadenadas y extensibles, con una imagen por paso

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #162 · **Tanda:** bloque 1 de 6
  («esqueleto, comandos y registro de etapas», base, junto con RF-67)
- **Respuestas:** rehecha con la sección «## Respuestas» del issue (líneas 22 a 29 de `issue.md`): RF-68 · P1, RF-68 ·
  P2, RF-73 · P1, la nota de RF-74 sobre `desde` y RF-69 · P1 y P2. Las dos preguntas de la versión anterior salen de §7.

## 1. Objetivo
El runner de la réplica autónoma necesita un registro de etapas: las seis etapas del recorrido con nombre fijo, orden y
cota; una cadena que las corre seguidas con la misma pestaña del navegador y se detiene en la primera que no termina,
nombrando etapa y paso; y una imagen numerada y rotulada por cada paso ejecutado, guardada en el bucket `replica` del
Supabase de pruebas. Es para quien lee el resultado de una corrida (la sesión asistida y Sergio) y para las tandas C y D,
que agregan cada etapa como un módulo nuevo sin tocar las demás.

## 2. Contexto (fuentes)
- Spec §7.2 RF-68 (requisito y criterio: `replica/etapas.test.mjs`, «agregar una etapa no cambia las anteriores», «si
  preguntas se detiene, cita no se ejecuta»; una imagen por paso ejecutado, en orden, y ninguna de los pasos saltados).
- Spec §7.2 RF-67: los tres resultados `ETAPA LISTA` (0), `DETENIDO` (3, «ya escribió un lead y se cortó») y
  `NO CORRIÓ` (1, «no escribió nada»); la cota de 12 min y el tope de 20 min son de RF-67. Spec §7.2 RF-74: «Una
  barrera que falla antes del primer `POST /api/lead` deja `NO CORRIÓ`; después, `DETENIDO`».
- Spec §7.1 («Todo pasa por la pantalla», «Un caso nuevo es un dato») · RN-32 (las pruebas del runner usan navegador y
  Supabase simulados) · RN-28 (nada de prueba toca `production`) · RNF-10 (sin dependencias, solo Node 22).
- Diseño `docs/replica-autonoma/01-diseno-construccion.md` (no normativo; manda la Spec): §6 (las seis etapas y su
  cota: 1, 2, 2, 2, 2 y 3 min; el contrato común de lo que devuelve cada etapa: `resultado`, `etapa`, `paso`, `causa`,
  … `fotos` y `notas`), §6.1 (contrato de la pestaña, con `foto(nombre)`), §5.3 (la diferencia entre `DETENIDO` y
  `NO CORRIÓ`), §11.3 (el Supabase de pruebas admite escritura solo en `replica_*` y el bucket).
- Plan `docs/replica-autonoma/02-plan-construccion-tandas.md` §4: cuerpo del issue de la tanda C (línea 230: RF-70,
  RF-71, RF-72, RF-75, RF-76, RF-77, RF-81), de la D (línea 245: RF-78, RF-79, RF-80, RF-83) y de la E (línea 260:
  RF-84, RF-85, RF-86, RF-87).
- **Respuestas** (`issue.md` §Respuestas):
  - RF-68 · P1: RF-67 fija la firma `correrCadena({ etapa, etapas, pestana, email, corrida, supabase, cargarEtapa,
    fetchImpl, marca })` y aplica `ETAPAS[].cota` con `conTope` al cargar cada etapa; el nombre en código es `pestana`
    (ASCII), también en el contexto de la etapa.
  - RF-68 · P2: RF-75 a RF-77 y RF-81 van en #163, RF-78 a RF-80 en #164; `replica/etapas/` no se crea en esta tanda.
  - RF-73 · P1: la foto se toma en `replica/etapas.mjs` y se sube en `replica/evidencia.mjs`; INT-1 envuelve
    `foto(rotulo)` con `capturaLimpia`, que devuelve los bytes o lanza. RF-68 suma: si `foto` lanza, no sube, lo anota y
    sigue.
  - RF-74 · nota: cuenta como escritura del lead solo un `antesDeEscribir` con `desde` distinto de `supabase` o sin
    `desde` (falla cerrada); el supuesto de esta spec se ajusta a `01-spec-RF-74.md` S4.
  - RF-69 · P1: las tandas C y D agregan `clic`, `escribir`, `marcar`, `textoDe`, `focoEn`, `iframe`, `bloquear` y
    `pedir` a la pestaña. RF-69 · P2: la `foto` base de la pestaña no lleva argumento; la que recibe la cadena en una
    corrida real es la envoltura de INT-1, que sí recibe el rótulo.
- Specs hermanas leídas: `01-spec-RF-67.md` (topes, `conTope`, marca «ya escribió», C14 que revisa los `import` de todo
  `replica/**/*.mjs`), `01-spec-RF-74.md` (§3 forma de `escritura`, S4), `01-spec-RF-73.md` (`capturaLimpia`),
  `01-spec-RF-69.md` (C13, `foto()`), `01-spec-INT-1.md` (los enganches `autorizar` y `contexto.lead`). No hay
  `→ #162` en specs de otras tareas (Grep en `.fabrica/tareas/`: solo aparece dentro de la carpeta 162).
- Premisa medida (FA-48, 1-ene-2027): `replica/` no existe (Glob `replica/**` vacío). El bucket privado `replica` lo
  declara la tanda A en `supabase/replica/20270101120000_replica.sql:49`. `factory.config.json` aún no nombra
  `replica` (Grep vacío): la regla de riesgo la agrega el bloque 5 (RF-82).
- Skill `plataforma-datos`: acceso a Supabase por REST con `fetch`, sin SDK; la clave `sb_secret_…` solo en el
  encabezado `apikey`, nunca en la URL. Skill `stack-app`, fila «Réplica autónoma»: `replica/` fuera de `src/`, sin
  importar la app salvo `src/lib/firma.ts` y los catálogos.
- Sin ⚠ en la fila RF-68 del mapa (`docs/brain/spec-mapa.md:148`). Sin adjuntos.

## 3. Alcance
**SÍ**
- `replica/etapas.mjs` exporta `ETAPAS`, congelada (la lista y cada elemento), con las seis etapas en este orden y su
  cota en minutos: `entrada` 1 · `contacto` 2 · `preguntas` 2 · `cita` 2 · `recordatorios` 2 · `correos` 3.
- `resolverEtapas(valor, etapas = ETAPAS)`: `todo` da la lista entera en su orden; un nombre de la lista da solo esa;
  cualquier otro valor da `null`.
- `cargarEtapa(nombre)`, el cargador por omisión: importa `replica/etapas/<nombre>.mjs`; da `null` si el nombre no
  cumple `^[a-z0-9]+(-[a-z0-9]+)*$` o si el archivo no existe. En las pruebas se inyecta otro cargador.
- Contrato del módulo de una etapa: exporta `pasos` (lista no vacía de nombres que cumplen
  `^[a-z0-9]+(-[a-z0-9]+)*$`) y `correr(contexto)`, que devuelve al menos `resultado` y, si no terminó, `paso` y
  `causa` (diseño §6). Un módulo que no cumple cuenta como «sin módulo».
- `correrCadena({ etapa, etapas = ETAPAS, pestana, email, corrida, supabase, cargarEtapa, fetchImpl, marca })`, con la
  firma que fija RF-67 (Respuesta RF-68 · P1): corre las etapas que da `resolverEtapas(etapa, etapas)` en su orden, con
  **la misma** `pestana` para todas, y una lista más larga que `ETAPAS` (una etapa nueva al final) se corre igual.
- El contexto que recibe `correr`: `etapa` (su nombre), `pestana`, `email`, `corrida`, `paso(nombre, fn)`,
  `saltar(nombre, motivo)` y `antesDeEscribir(escritura?)`.
- `contexto.paso(nombre, fn)` ejecuta `fn` solo si `nombre` está en `pasos`; `contexto.saltar(nombre, motivo)` anota un
  paso saltado en `notas` sin ejecutarlo. Un paso no declarado detiene la etapa aunque la etapa atrape el error.
- `contexto.antesDeEscribir(escritura?)` se resuelve con `{ ok: true }`. Cuenta como escritura del lead si no trae
  `escritura`, si no trae `desde` o si `desde` no es `"supabase"`; entonces llama `marca.encender()` (si hay `marca`)
  y la cadena queda «ya escribió». Con `desde: "supabase"` no cuenta (Respuesta RF-74 · nota).
- La cadena se detiene en la primera etapa que no termina (devuelve un resultado que no es `ETAPA LISTA`, lanza, no tiene
  módulo válido o usa un paso no declarado), nombrando etapa y paso en `etapa`, `paso` y `causa`; las siguientes no se
  ejecutan. Su resultado: `ETAPA LISTA` si todas terminaron; si no, `DETENIDO` cuando ya escribió, cuando se le pasó
  `email` (lead que se retoma) o cuando la etapa devolvió `DETENIDO`; en los demás casos, `NO CORRIÓ`.
- Lo que devuelve la cadena: `resultado`, `etapa`, `paso` y `causa` (si no terminó), `porEtapa` (lo que devolvió cada
  etapa que corrió, en orden, con su nombre), `fotos` (los rótulos de las imágenes guardadas, en orden) y `notas`.
- Una imagen por paso ejecutado (terminado o con error), tomada con `pestana.foto(rotulo)` al terminar el paso, con
  rótulo `<NN>-<etapa>-<paso>` (NN de dos cifras, correlativo en toda la cadena desde `01`, en orden de ejecución); un
  paso ejecutado gasta su número aunque su imagen falle. Ninguna imagen de un paso saltado ni de una etapa que no corrió.
- Si `pestana.foto` lanza, ese paso no sube imagen, `notas` trae el rótulo y el mensaje del error, y la cadena sigue
  (Respuesta RF-73 · P1).
- `replica/evidencia.mjs` exporta `guardarFoto({ supabase, corrida, rotulo, bytes, fetchImpl })`: sube la imagen al
  bucket `replica` en `<corrida>/<rotulo>.png` con `fetch` (sin SDK), clave solo en `apikey`. Si no se puede guardar
  (respuesta no 2xx, red caída, `fetchImpl` ausente, `supabase.url` o `supabase.clave` vacíos, o `corrida` fuera de
  `^[a-z0-9]+(-[a-z0-9]+)*$`), la cadena sigue y lo anota en `notas` sin la clave ni la respuesta. Nunca usa
  `globalThis.fetch`.
- Las pruebas de todo lo anterior en `replica/etapas.test.mjs` (`node:test`, `node:assert/strict`), con pestaña,
  cargador, `marca` y `fetch` simulados.

**NO**
- La línea de comandos, la impresión con `RESULTADO: `, los códigos de salida, el corte de cada etapa por su cota con
  `conTope` y el tope de 20 min: RF-67 (→ #162 · bloque 1 · `01-spec-RF-67.md` §3 SÍ «Topes» · Spec §7.2). Aquí
  `ETAPAS` solo entrega la cota; quién la aplica lo fija RF-67 (Respuesta RF-68 · P1). Esta spec no toca
  `replica/runner.mjs`.
- Crear los módulos de las seis etapas y sus pruebas (→ #163 · Spec §7.3 RF-75, RF-76, RF-77; plan §4 línea 230 · →
  #164 · Spec §7.3 RF-78, RF-79, RF-80; plan §4 línea 245). En esta tanda `replica/etapas/` no se crea (Respuesta RF-68
  · P2).
- Decidir qué paso saltar al retomar un lead por su estado (→ #163 · Spec §7.2 RF-71; plan §4 línea 230); aquí solo
  existe `saltar`.
- El resumen con sus siete secciones y la fila de `replica_corridas` (→ #163 · Spec §7.2 RF-72; plan §4 línea 230).
- Esperar la autorización de la guardia en `antesDeEscribir` y antes de cada subida (`autorizar`), dar `contexto.lead`,
  envolver `foto(rotulo)` con `capturaLimpia` y limpiar el resultado de la cadena (→ #162 · bloque 6 ·
  `01-spec-INT-1.md` §3 SÍ · Spec §7.2 RF-73 y RF-74). Las barreras (RF-74), el filtro y los 375 px (RF-69), el
  limpiador (RF-73) y el kit (RF-82) son de sus bloques de esta tanda.
- Agregar a la pestaña `clic`, `escribir`, `marcar`, `textoDe`, `focoEn`, `iframe`, `bloquear` o `pedir` (→ #163 y
  #164 · Spec §7.3; Respuesta RF-69 · P1). La cadena no llama a la pestaña salvo `foto`.
- Borrar imágenes viejas del bucket (→ #165 · Spec §7.5 RF-85; plan §4 línea 260) o cualquier `DELETE`.
- Tocar `src/`, `supabase/`, `factory.config.json`, un `package.json` o el SQL de la tanda A; agregar dependencias.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `replica/etapas.mjs` | crear | `ETAPAS` (nombres, orden y cota), `resolverEtapas`, `cargarEtapa` y `correrCadena` con su contexto de etapa |
| `replica/evidencia.mjs` | crear | `guardarFoto`: sube una imagen al bucket `replica` con el `fetchImpl` que recibe |
| `replica/etapas.test.mjs` | crear | pruebas C1..C18 con `node --test` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 162`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio.** Valores de prueba inventados: corrida `corrida-prueba-68`, `supabase` =
`{ url: "https://pruebas.supabase.invalid", clave: "clave-ficticia-68" }`, email `replica-68@replica.invalid`.
- «Pestaña espía» = un objeto cuyo `foto(rotulo)` guarda el rótulo y resuelve `Buffer.from("png-68")`, y que registra
  el acceso a cualquier otra propiedad.
- «Marca espía» = `{ encender() }` que cuenta sus llamadas.
- «Fetch espía» = registra método, URL, encabezados y cuerpo de cada pedido y responde 200 `{ "Key": "x" }`.
- «Cargador de prueba» = da, para cada etapa, un módulo simulado congelado `{ pasos: ["revisar"], correr(contexto) }`
  cuyo `correr` corre todos sus `pasos` con `contexto.paso` y devuelve `{ resultado: "ETAPA LISTA" }`; el caso cambia
  el módulo de las etapas que nombra, o lo pone en `null`.
- Salvo que el caso diga otra cosa, la cadena recibe el cargador de prueba, la pestaña, la marca y el fetch espía,
  `supabase`, `corrida` y ningún `email`. Se corren con `node --test replica/etapas.test.mjs` y cada caso lleva el
  nombre citado.

- **C1** · Dado el módulo `replica/etapas.mjs` · Cuando se lee `ETAPAS` · Entonces trae exactamente, en este orden,
  `{ nombre, cota }` = `entrada` 1, `contacto` 2, `preguntas` 2, `cita` 2, `recordatorios` 2, `correos` 3 (suma 12), y
  `Object.isFrozen` es `true` para la lista y para cada elemento
  · **Verifica:** `replica/etapas.test.mjs` › «C1 · las seis etapas con nombre, orden y cota»
- **C2** · Dado `ETAPAS` · Cuando se llama `resolverEtapas("todo")`, `resolverEtapas("contacto")`,
  `resolverEtapas("pagos")` y `resolverEtapas("extra", [...ETAPAS, { nombre: "extra", cota: 1 }])` · Entonces la
  primera da los seis nombres en orden, la segunda solo `contacto`, la tercera `null` y la cuarta solo `extra`
  · **Verifica:** `replica/etapas.test.mjs` › «C2 · todo da las seis y un nombre da solo esa»
- **C3** · Dado un cargador espía que cuenta sus llamadas · Cuando se llama `correrCadena` con `etapa: "pagos"` ·
  Entonces devuelve `resultado: "NO CORRIÓ"` con una `causa` que contiene `pagos`, y el cargador, la pestaña, la marca y
  el fetch tienen 0 llamadas
  · **Verifica:** `replica/etapas.test.mjs` › «C3 · una etapa que no existe termina en NO CORRIÓ nombrándola»
- **C4** · Dado el cargador de prueba · Cuando se llama `correrCadena` con `etapa: "todo"` · Entonces cada `correr` se
  llamó una vez, en el orden de `ETAPAS`; cada uno recibió `contexto.pestana` `===` la pestaña que recibió la cadena,
  `contexto.etapa` con su nombre y `contexto.corrida === "corrida-prueba-68"`; la pestaña solo recibió llamadas a
  `foto` (6); y el resultado es `ETAPA LISTA` con `porEtapa` de seis entradas en ese orden
  · **Respuesta:** issue.md §Respuestas RF-68 · P1 (nombre `pestana`)
  · **Verifica:** `replica/etapas.test.mjs` › «C4 · todo corre las seis seguidas con la misma pestaña»
- **C5** · Dado que `contacto` llama `await contexto.antesDeEscribir({ metodo: "POST", url:
  "https://app.ejemplo.test/api/lead", desde: "pantalla" })` y termina, y que `preguntas` devuelve
  `{ resultado: "DETENIDO", paso: "responder-3", causa: "falta el botón" }` · Cuando se corre con `etapa: "todo"` ·
  Entonces `correr` de `cita`, `recordatorios` y `correos` no se llamó, y la cadena devuelve `resultado: "DETENIDO"`,
  `etapa: "preguntas"`, `paso: "responder-3"` y una `causa` que contiene `preguntas` y `responder-3`
  · **Verifica:** `replica/etapas.test.mjs` › «C5 · si preguntas se detiene, cita no se ejecuta»
- **C6** · Dado que `contacto` (pasos `["llenar", "enviar"]`) corre `llenar`, llama
  `contexto.antesDeEscribir({ metodo: "POST", url: "https://app.ejemplo.test/api/lead", desde: "pantalla" })` y su paso
  `enviar` lanza `new Error("sin red")` · Cuando se corre con `etapa: "todo"` · Entonces `antesDeEscribir` se resolvió
  con `{ ok: true }`; la marca tiene 1 llamada; la cadena devuelve `DETENIDO` con `etapa: "contacto"`,
  `paso: "enviar"` y una `causa` que contiene `contacto`, `enviar` y `sin red`; `preguntas` no se ejecutó; y
  `pestana.foto` recibió `03-contacto-enviar` (el paso se ejecutó; `01-entrada-revisar` y `02-contacto-llenar` van antes)
  · **Verifica:** `replica/etapas.test.mjs` › «C6 · un error después de avisar la escritura deja DETENIDO»
- **C7** · Dado que `entrada` devuelve `{ resultado: "NO CORRIÓ", paso: "abrir" }` sin llamar `antesDeEscribir` ·
  Cuando se corre con `etapa: "todo"` (a) sin `email` y (b) con `email: "replica-68@replica.invalid"` (lead que se
  retoma) · Entonces (a) la cadena devuelve `NO CORRIÓ` con `etapa: "entrada"` y `paso: "abrir"`, ninguna otra etapa
  se ejecutó y la marca tiene 0 llamadas; (b) el resultado es `DETENIDO` con la misma `etapa` y `paso`, y
  `contexto.email` de `entrada` fue `replica-68@replica.invalid`
  · **Verifica:** `replica/etapas.test.mjs` › «C7 · sin escritura avisada es NO CORRIÓ y al retomar es DETENIDO»
- **C8** · Dado que `contacto` (pasos `["enviar"]`) corre su paso, que llama `await contexto.antesDeEscribir(x)` y
  después lanza `new Error("sin red")` · Cuando se corre con `etapa: "contacto"` y (a) `x = { metodo: "POST", url:
  "https://pruebas.supabase.invalid/storage/v1/object/replica/corrida-prueba-68/01-contacto-enviar.png", desde:
  "supabase" }`; (b) sin argumento; (c) `x = { metodo: "POST", url: "https://app.ejemplo.test/api/lead" }` (sin
  `desde`); (d) `x = { metodo: "POST", url: "https://app.ejemplo.test/api/calendly", desde: "fuera_de_pantalla" }` ·
  Entonces (a) da `NO CORRIÓ` y la marca tiene 0 llamadas; (b), (c) y (d) dan `DETENIDO` y la marca tiene 1 llamada
  · **Respuesta:** issue.md §Respuestas RF-74 · nota (choque con RF-68 S1)
  · **Verifica:** `replica/etapas.test.mjs` › «C8 · solo una escritura que no es del Supabase de pruebas cuenta como escrita»
- **C9** · Dado el cargador de prueba con `null` para `cita` y `contacto` llamando `antesDeEscribir()` · Cuando se
  corre con `etapa: "todo"` · Entonces la cadena devuelve `DETENIDO`, `etapa: "cita"`, `paso: "cargar"` y una `causa`
  que contiene `cita`. Con el cargador dando `null` para `entrada`, devuelve `NO CORRIÓ`, `etapa: "entrada"`,
  `paso: "cargar"`, y la pestaña y el fetch tienen 0 llamadas. Un módulo para `entrada` sin función `correr`, otro con
  `pasos: []` y otro con `pasos: ["Paso 1"]` dan cada uno ese mismo resultado
  · **Verifica:** `replica/etapas.test.mjs` › «C9 · una etapa sin módulo detiene la cadena nombrándola»
- **C10** · Dado un módulo de `entrada` con `pasos: ["abrir"]` cuyo `correr` llama `contexto.paso("otro", fn)` dentro
  de un `try/catch` que ignora el error y después devuelve `{ resultado: "ETAPA LISTA" }` · Cuando se corre con
  `etapa: "todo"` · Entonces `fn` no se ejecutó, `pestana.foto` no recibió ningún rótulo con `otro`, y la cadena
  devuelve `NO CORRIÓ` con `etapa: "entrada"`, `paso: "otro"` y una `causa` que contiene `entrada` y `otro`; `contacto`
  no se ejecutó
  · **Verifica:** `replica/etapas.test.mjs` › «C10 · un paso no declarado detiene la etapa»
- **C11** · Dada una lista con las seis etapas de `ETAPAS` más `{ nombre: "extra", cota: 1 }` al final, y el cargador
  de prueba dando también un módulo para `extra` · Cuando se llama `correrCadena` con `etapa: "todo"` y esa lista, y
  después con `ETAPAS` (sin `etapas`), cada vez con una pestaña espía nueva · Entonces las seis primeras entradas de
  `porEtapa` y los seis primeros rótulos de `fotos` son iguales (`deepStrictEqual`) en las dos corridas; `extra` corre
  después de `correos` solo en la primera (rótulo `07-extra-revisar`); y ninguna de las dos lanza
  · **Verifica:** `replica/etapas.test.mjs` › «C11 · agregar una etapa no cambia las anteriores»
- **C12** · Dada una lista de prueba con `entrada` de pasos `["abrir", "cookies"]` y `contacto` de pasos
  `["llenar", "enviar"]` · Cuando se corre la cadena con `etapa: "todo"` y esa lista · Entonces `pestana.foto` recibió
  `01-entrada-abrir`, `02-entrada-cookies`, `03-contacto-llenar` y `04-contacto-enviar` en ese orden, el fetch recibió
  cuatro `POST` en el mismo orden, y el resultado trae `fotos` con esos cuatro rótulos
  · **Verifica:** `replica/etapas.test.mjs` › «C12 · una imagen por paso ejecutado, numerada y en orden»
- **C13** · Dada una `entrada` de pasos `["abrir", "cookies", "titulo"]` que corre `abrir`, llama
  `contexto.saltar("cookies", "ya decididas")` y corre `titulo` · Cuando se corre con `etapa: "entrada"` · Entonces
  `pestana.foto` recibió solo `01-entrada-abrir` y `02-entrada-titulo`, y `notas` trae una línea que contiene `cookies`
  y `ya decididas`
  · **Verifica:** `replica/etapas.test.mjs` › «C13 · un paso saltado no deja imagen y la numeración sigue»
- **C14** · Dada `contacto` de pasos `["llenar", "enviar"]` · Cuando se corre con `etapa: "contacto"` · Entonces el
  primer pedido del fetch es `POST
  https://pruebas.supabase.invalid/storage/v1/object/replica/corrida-prueba-68/01-contacto-llenar.png` con
  `apikey: clave-ficticia-68` y `Content-Type: image/png`, su cuerpo es igual byte a byte a `Buffer.from("png-68")`, y ni
  la URL ni otro encabezado contienen `clave-ficticia-68`
  · **Verifica:** `replica/etapas.test.mjs` › «C14 · la imagen va al bucket replica con la clave solo en apikey»
- **C15** · Dada una `entrada` de pasos `["abrir", "cookies"]` y un fetch que responde 500 con el cuerpo
  `detalle-interno-68` a la primera subida y rechaza la segunda con `new TypeError("fetch failed")` · Cuando se corre
  con `etapa: "entrada"` · Entonces el resultado es `ETAPA LISTA`, `fotos` es `[]`, `notas` trae «no se pudo guardar la
  imagen 01-entrada-abrir» y «no se pudo guardar la imagen 02-entrada-cookies», y `JSON.stringify` del resultado no
  contiene `clave-ficticia-68` ni `detalle-interno-68`
  · **Verifica:** `replica/etapas.test.mjs` › «C15 · si la imagen no se guarda, la cadena sigue y lo anota»
- **C16** · Dada una `entrada` de pasos `["abrir", "cookies"]` y una pestaña cuyo `foto` lanza
  `new Error("no se pudo ocultar")` solo con el rótulo `01-entrada-abrir` · Cuando se corre con `etapa: "entrada"` ·
  Entonces el resultado es `ETAPA LISTA`; el fetch recibió un solo `POST`, a `…/corrida-prueba-68/02-entrada-cookies.png`;
  `fotos` es `["02-entrada-cookies"]`; y `notas` trae una línea que contiene `01-entrada-abrir` y `no se pudo ocultar`
  · **Respuesta:** issue.md §Respuestas RF-73 · P1
  · **Verifica:** `replica/etapas.test.mjs` › «C16 · si la foto falla, ese paso no sube imagen y la cadena sigue»
- **C17** · Dada una `entrada` de pasos `["abrir"]` y `globalThis.fetch` cambiado por una función que cuenta sus
  llamadas y lanza · Cuando se corre con `etapa: "entrada"` en cada variante: (a) sin `fetchImpl`; (b) `supabase` con
  `clave: ""`; (c) `corrida: "../otra"` · Entonces cada una da `ETAPA LISTA`, `fotos` `[]` y `notas` con «no se pudo
  guardar la imagen 01-entrada-abrir»; el fetch espía de (b) y (c) tiene 0 llamadas y `globalThis.fetch` tiene 0
  llamadas
  · **Verifica:** `replica/etapas.test.mjs` › «C17 · sin configuración completa no sube nada ni usa el fetch global»
- **C18** · Dado el cargador por omisión (sin inyectar) · Cuando se llama `cargarEtapa("sin-modulo-68")` y
  `cargarEtapa("../runner")` · Entonces las dos promesas se resuelven con `null` sin rechazarse (la primera busca
  `replica/etapas/sin-modulo-68.mjs`, que no existe; la segunda no cumple el patrón de nombre)
  · **Verifica:** `replica/etapas.test.mjs` › «C18 · el cargador por omisión da null si el módulo no existe»

## 6. Riesgos y supuestos
- **Riesgo de datos:** en una corrida real, `guardarFoto` escribe en el bucket `replica` del Supabase de pruebas
  (permitido por el diseño §11.3; no borra nada). Nunca en el proyecto `embudo-iapro` ni en `production` (RN-28): en una
  corrida real la subida pasa antes por la guardia, que en `production` la rechaza (INT-1). En las pruebas todo es
  simulado (RN-32; C17 vigila que no se use el `fetch` global). Sin escrituras al orquestador (n8n) ni al CRM.
- **Riesgo de seguridad:** la clave del Supabase de pruebas viaja solo en `apikey` (C14) y no aparece en notas ni
  causas de una subida fallida (C15). El mensaje de un error de una etapa o de `foto` sí va a `causa` o a `notas` (C6,
  C16): el limpiador de RF-73 lo limpia al unir en INT-1 (`01-spec-INT-1.md`, «pasado por `limpiarValor`»).
  `cargarEtapa` no importa nada fuera de `replica/etapas/` (C18) y `corrida` no sale de la carpeta del bucket (C17 (c)).
- **Nivel esperado:** los tres archivos son nuevos en `replica/`. Hoy `factory.config.json` no nombra `replica/**`
  (bajo); con la regla `replica/**` medio (`excepto_tests: true`) que agrega el bloque 5 (RF-82), `etapas.mjs` y
  `evidencia.mjs` quedan **medio** y el test no cuenta. La tanda entera sale **alto** por `factory.config.json`, el
  `package.json` de la raíz (bloque 5) y `replica/Dockerfile` (bloque 1, RF-67): lo aprueba Sergio. Subiría si este
  bloque tocara `src/` o `supabase/`.
- **Carril previsible:** `sin-ui` (código sin pantalla, skill `stack-app`); lo calcula `alcance.mjs`.
- **S1** · La cadena distingue `DETENIDO` de `NO CORRIÓ` por el aviso `antesDeEscribir`: cuenta como escritura del
  lead una llamada sin descripción, sin `desde` o con `desde` distinto de `supabase`; la memoria de la réplica
  (`desde: "supabase"`) no cuenta. Avisar antes de escribir deja la duda del lado de `DETENIDO` (falla cerrada) ·
  fuente: Respuesta RF-74 · nota, `01-spec-RF-74.md` S4, diseño §5.3.
- **S2** · `marca` es la marca «ya escribió» de RF-67 y la cadena solo le llama `encender()`; su forma exacta la fija
  `01-spec-RF-67.md` (Respuesta RF-68 · P1). Si RF-67 le da otra forma, la une INT-1 sin cambiar C6 ni C8.
- **S3** · Una etapa sin módulo «no termina» y detiene la cadena con `paso: "cargar"`: mientras las tandas C y D no
  agreguen los módulos, `--etapa todo` termina en `entrada` · fuente: Spec RF-68 («se detiene en la primera que no
  termine, nombrando etapa y paso») y Respuesta RF-68 · P2 (`replica/etapas/` no se crea en esta tanda).
- **S4** · Al retomar (`email` dado), una etapa que se detiene sola da `DETENIDO` (C7 (b)): el lead ya existía en el
  ambiente. Si la guardia rechaza antes de toda escritura, INT-1 da `NO CORRIÓ` (`01-spec-INT-1.md` S3, Spec RF-74):
  esa regla va por encima de esta y no es de este bloque.
- **S5** · Si una imagen no se toma o no se guarda, la cadena sigue y lo anota (C15, C16): una imagen perdida es falta
  de evidencia, no algo que impida avanzar · fuente: Respuesta RF-73 · P1 y Spec RF-70 («solo detiene la corrida lo que
  impide avanzar»).
- **S6** · El nombre del objeto en el bucket (`<corrida>/<NN>-<etapa>-<paso>.png`) y la forma de `guardarFoto` son
  técnicos; el identificador de la corrida lo pasa el runner y su fila es de RF-72 (#163).
- **S7** · Las pruebas de `replica/` corren con `node --test` (sin dependencias, RNF-10); el paso `replica:check` que
  las lleva al gate lo agrega el bloque 5 (RF-82). Que `etapas.mjs` y `evidencia.mjs` no importen `src/` ni paquetes de
  npm lo vigila `01-spec-RF-67.md` C14 sobre todo `replica/**/*.mjs`, y el lint de la raíz, su C16.

## 7. Preguntas abiertas
- Ninguna. Las dos de la versión anterior las contestaron las Respuestas RF-68 · P1 y P2 del issue.

## 8. Fuera de la Spec
- Nada: el issue no pide para RF-68 algo que la Spec no cubra.

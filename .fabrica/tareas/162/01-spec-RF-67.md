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

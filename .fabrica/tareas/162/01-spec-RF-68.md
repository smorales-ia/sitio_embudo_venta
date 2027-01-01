# Spec · tarea 162 · RF-68 · etapas nombradas, encadenadas y extensibles, con una imagen por paso

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #162 · **Tanda:** bloque 1 de 6
  («esqueleto, comandos y registro de etapas», junto con RF-67)

## 1. Objetivo
El runner de la réplica autónoma necesita un registro de etapas: las seis etapas del recorrido con nombre fijo y en
orden, una cadena que las corre seguidas con la misma pestaña del navegador y se detiene en la primera que no termina
(nombrando etapa y paso), y una imagen numerada y rotulada por cada paso ejecutado, guardada en el bucket `replica`
del Supabase de pruebas. Es para quien lee el resultado de una corrida (la sesión asistida y Sergio) y para las tandas
C y D, que agregan cada etapa como un módulo nuevo sin tocar las demás.

## 2. Contexto (fuentes)
- Spec §7.2 RF-68 (requisito y criterio: `replica/etapas.test.mjs`, «agregar una etapa no cambia las anteriores», «si
  preguntas se detiene, cita no se ejecuta»; una imagen por paso ejecutado, en orden, y ninguna de los pasos saltados).
- Spec §7.2 RF-67: los tres resultados `ETAPA LISTA` (0), `DETENIDO` (3, ya escribió un lead) y `NO CORRIÓ` (1, no
  escribió nada); las cotas de 12 min y el tope de 20 min son de RF-67.
- Spec §7.1 («Todo pasa por la pantalla», «Un caso nuevo es un dato») · RN-31 (acciones fuera de pantalla) · RN-32
  (las pruebas del runner usan navegador y Supabase simulados) · RN-28 (nada de prueba toca `production`).
- Diseño `docs/replica-autonoma/01-diseno-construccion.md`: §6 (las seis etapas, su cota: 1, 2, 2, 2, 2 y 3 min, y el
  contrato común de lo que devuelve cada etapa), §6.1 (contrato de la pestaña, incluido `foto(nombre)`), §5.3 (la
  diferencia entre `DETENIDO` y `NO CORRIÓ`), §2.1 P2 (falla cerrada), P8 (hallazgo no es falla) y P10 (cada paso deja
  su imagen), §11.3 (el Supabase de pruebas admite escritura solo en `replica_*` y el bucket), §12.2 (imágenes por
  corrida en el bucket).
- Plan `docs/replica-autonoma/02-plan-construccion-tandas.md` §4 Tanda B («el registro de etapas con sus pasos nombrados
  y la evidencia por paso») y Tandas C y D (construyen las seis etapas).
- Premisa medida (FA-48): `replica/` no existe en el checkout (Glob `replica/**` sin resultados). El bucket privado
  `replica` ya lo declara la tanda A en `supabase/replica/20270101120000_replica.sql:49` (#161, RF-93 · C19).
- Skill `plataforma-datos`: acceso a Supabase por REST con `fetch`, sin SDK; la clave `sb_secret_…` va solo en el
  encabezado `apikey`, nunca en la URL (misma regla que `src/lib/supabase.ts:73-78`, que el runner no importa). Skill
  `stack-app`: `replica/` no importa nada de la app salvo `src/lib/firma.ts` y los catálogos.
- Sin ⚠ en la fila RF-68 del mapa (`docs/brain/spec-mapa.md:148`). Sin adjuntos. Sin «Respuestas» en el issue.

## 3. Alcance
**SÍ**
- `replica/etapas.mjs` declara la lista `ETAPAS`, congelada, con las seis etapas en este orden y su cota en minutos:
  `entrada` 1 · `contacto` 2 · `preguntas` 2 · `cita` 2 · `recordatorios` 2 · `correos` 3.
- Resolver el valor de `--etapa`: `todo` da las seis en orden; un nombre de la lista da solo esa; cualquier otro valor
  termina en `NO CORRIÓ` nombrándolo, sin cargar ninguna etapa ni tocar la pestaña.
- Cargar cada etapa desde su módulo `replica/etapas/<nombre>.mjs` (un módulo por etapa), con un cargador que se puede
  inyectar en las pruebas. Contrato del módulo: exporta `pasos` (lista no vacía de nombres en minúsculas con guiones) y
  `correr(contexto)`, que devuelve el objeto de §6 del diseño (al menos `resultado`, y `paso` y `causa` si no terminó).
- Correr la cadena (`correrCadena`) con **una** pestaña: la misma referencia para todas las etapas, en el orden de la
  lista, sin abrir ni crear otra. Una lista más larga que `ETAPAS` (una etapa nueva al final) se corre igual.
- Detener la cadena en la primera etapa que no termina (devuelve un resultado que no es `ETAPA LISTA`, lanza un error,
  no tiene módulo válido o usa un paso que no declaró), nombrando etapa y paso; las siguientes no se ejecutan.
- Decidir el resultado de la cadena en falla cerrada (diseño §5.3): `DETENIDO` si antes de parar la etapa avisó una
  escritura con `contexto.antesDeEscribir()`, si la corrida retoma un lead existente (se le pasó `email`) o si la etapa
  devolvió `DETENIDO`; si no, `NO CORRIÓ`. Todas terminadas: `ETAPA LISTA`.
- Los pasos dentro de una etapa se corren con `contexto.paso(nombre, fn)`; `contexto.saltar(nombre, motivo)` anota un
  paso saltado en `notas` sin ejecutarlo.
- Una imagen por paso ejecutado (terminado o con error), tomada con `pestaña.foto(rotulo)` al terminar el paso, con
  rótulo `<NN>-<etapa>-<paso>` (NN de dos cifras, correlativo en toda la cadena desde `01`, en orden de ejecución), y
  ninguna imagen de un paso saltado ni de un paso o etapa que no se ejecutó.
- `replica/evidencia.mjs` guarda cada imagen en el bucket `replica` del Supabase de pruebas con `fetch` (sin SDK), en
  `<corrida>/<rotulo>.png`; si no se puede guardar, la cadena sigue y lo anota en `notas` sin la clave ni la respuesta.
- Las pruebas de todo lo anterior en `replica/etapas.test.mjs`, con pestaña, cargador y `fetch` simulados.

**NO**
- La línea de comandos (`--caso`, `--etapa`, `--ambiente`, `--email`), la impresión del resultado con `RESULTADO: `,
  los códigos de salida y el tope de tiempo de cada etapa y del servicio: RF-67, mismo bloque 1 de esta tanda
  (Spec §7.2). Esta spec solo entrega `ETAPAS` (con las cotas) y `correrCadena`, que el runner llama.
- Crear los módulos de las seis etapas (`replica/etapas/entrada.mjs` … `correos.mjs`) y sus pruebas
  (→ #163 · Spec §7.3 RF-75, RF-76, RF-77 · → #164 · Spec §7.3 RF-78, RF-79, RF-80). En esta tanda la carpeta
  `replica/etapas/` no se crea.
- Decidir qué paso saltar al retomar un lead por su estado (→ #163 · Spec §7.2 RF-71); aquí solo existe `saltar`.
- El resumen con sus siete secciones y la fila de `replica_corridas` (→ #163 · Spec §7.2 RF-72).
- Las barreras antes de cada escritura (RF-74, bloque 2), el filtro de red y el ancho de 375 px (RF-69, bloque 3), el
  limpiador de secretos sobre imágenes, notas y causas (RF-73, bloque 4) y el lector del kit (RF-82, bloque 5): se unen
  con esta cadena en INT-1.
- Borrar imágenes viejas del bucket (→ #165 · Spec §7.5 RF-85) o cualquier `DELETE`.
- Tocar `src/`, `supabase/` o el SQL de la tanda A; agregar dependencias a un `package.json`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `replica/etapas.mjs` | crear | `ETAPAS` (nombres, orden y cota), `resolverEtapas`, `cargarEtapa` y `correrCadena` |
| `replica/evidencia.mjs` | crear | `guardarFoto`: sube una imagen al bucket `replica` con `fetch` inyectable |
| `replica/etapas.test.mjs` | crear | pruebas de C1..C15 con `node --test` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 162`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio.** Valores de prueba inventados: corrida `corrida-prueba-68`, Supabase `https://pruebas.supabase.invalid`,
clave `clave-ficticia-68`, email `replica-68@replica.invalid`. Las pruebas se corren con
`node --test replica/etapas.test.mjs` y cada caso lleva el nombre citado.

- **C1** · Dado el módulo `replica/etapas.mjs` · Cuando se lee `ETAPAS` · Entonces trae exactamente los nombres
  `entrada`, `contacto`, `preguntas`, `cita`, `recordatorios`, `correos` en ese orden, con cotas 1, 2, 2, 2, 2 y 3
  minutos (suma 12), y `Object.isFrozen(ETAPAS)` es `true`
  · **Verifica:** `replica/etapas.test.mjs` › «C1 · las seis etapas con nombre, orden y cota»
- **C2** · Dado `ETAPAS` · Cuando se llama `resolverEtapas("todo")` y `resolverEtapas("contacto")` · Entonces la
  primera da las seis en orden y la segunda solo `contacto`
  · **Verifica:** `replica/etapas.test.mjs` › «C2 · todo da las seis y un nombre da solo esa»
- **C3** · Dado un cargador simulado y una pestaña simulada que registran cada llamada · Cuando se corre la cadena con
  `etapa = "pagos"` · Entonces el resultado es `NO CORRIÓ`, su `causa` contiene `pagos`, el cargador no se llamó, la
  pestaña no recibió ninguna llamada y `fetch` no se llamó
  · **Verifica:** `replica/etapas.test.mjs` › «C3 · una etapa que no existe termina en NO CORRIÓ nombrándola»
- **C4** · Dado un cargador que da para las seis etapas un módulo simulado que termina en `ETAPA LISTA` · Cuando se
  corre la cadena con `etapa = "todo"` · Entonces las seis `correr` se llamaron una vez cada una, en el orden de
  `ETAPAS`, cada una recibió en `contexto.pestaña` la misma referencia (`===`) que se le pasó a la cadena, y el
  resultado es `ETAPA LISTA`
  · **Verifica:** `replica/etapas.test.mjs` › «C4 · todo corre las seis seguidas con la misma pestaña»
- **C5** · Dado que `contacto` llama `contexto.antesDeEscribir()` y termina, y que `preguntas` devuelve
  `{ resultado: "DETENIDO", paso: "responder-3", causa: "falta el botón" }` · Cuando se corre con `etapa = "todo"` ·
  Entonces `correr` de `cita`, `recordatorios` y `correos` no se llamó, y la cadena devuelve `resultado = "DETENIDO"`,
  `etapa = "preguntas"`, `paso = "responder-3"` y una `causa` que contiene `preguntas` y `responder-3`
  · **Verifica:** `replica/etapas.test.mjs` › «C5 · si preguntas se detiene, cita no se ejecuta»
- **C6** · Dado que `contacto` llama `contexto.antesDeEscribir()` y después su paso `enviar` lanza `Error("sin red")`
  · Cuando se corre con `etapa = "todo"` · Entonces la cadena devuelve `DETENIDO` con `etapa = "contacto"` y
  `paso = "enviar"`, `preguntas` no se ejecutó, y se guardó la imagen del paso `enviar` (el paso se ejecutó)
  · **Verifica:** `replica/etapas.test.mjs` › «C6 · un error después de avisar la escritura deja DETENIDO»
- **C7** · Dado que `entrada` devuelve `{ resultado: "NO CORRIÓ", paso: "abrir" }` sin llamar `antesDeEscribir` y la
  cadena no recibe `email` · Cuando se corre con `etapa = "todo"` · Entonces la cadena devuelve `NO CORRIÓ` con
  `etapa = "entrada"` y `paso = "abrir"`, y ninguna otra etapa se ejecutó; con la misma etapa y la cadena recibiendo
  `email = "replica-68@replica.invalid"` (lead que se retoma), el resultado es `DETENIDO`
  · **Verifica:** `replica/etapas.test.mjs` › «C7 · sin escritura avisada es NO CORRIÓ y al retomar es DETENIDO»
- **C8** · Dado un cargador que da `null` para `cita` (sin módulo) y módulos que terminan para las tres anteriores,
  con `contacto` llamando `antesDeEscribir()` · Cuando se corre con `etapa = "todo"` · Entonces la cadena devuelve
  `DETENIDO`, `etapa = "cita"`, `paso = "cargar"` y una `causa` que contiene `cita`; con el cargador dando `null` para
  `entrada`, devuelve `NO CORRIÓ`, `etapa = "entrada"`, la pestaña no recibió llamadas y `fetch` no se llamó. Un
  módulo sin función `correr` o con `pasos` vacío da el mismo resultado que uno que no existe
  · **Verifica:** `replica/etapas.test.mjs` › «C8 · una etapa sin módulo detiene la cadena nombrándola»
- **C9** · Dado un módulo con `pasos = ["abrir"]` · Cuando su `correr` llama `contexto.paso("otro", fn)` · Entonces
  `fn` no se ejecuta, no se toma imagen de `otro` y la cadena se detiene con la etapa y `paso = "otro"`, ambos
  nombrados en `causa`; un módulo que declara un paso con un nombre fuera de `^[a-z0-9]+(-[a-z0-9]+)*$` (p. ej.
  `"Paso 1"`) da el mismo resultado que uno sin módulo (C8)
  · **Verifica:** `replica/etapas.test.mjs` › «C9 · un paso no declarado detiene la etapa»
- **C10** · Dada una lista con las seis etapas de `ETAPAS` más una séptima `extra` al final (módulo simulado), con
  todos los módulos congelados (`Object.freeze`) · Cuando se corre la cadena con esa lista y después con `ETAPAS` sola
  · Entonces lo que devolvió cada una de las seis y los rótulos de sus imágenes son iguales (`deepStrictEqual`) en las
  dos corridas, `extra` corre después de `correos` solo en la primera, y la corrida no lanza
  · **Verifica:** `replica/etapas.test.mjs` › «C10 · agregar una etapa no cambia las anteriores»
- **C11** · Dada una lista de prueba con dos etapas: `entrada` con pasos `abrir` y `cookies`, y `contacto` con
  `llenar` y `enviar`, que ejecutan sus cuatro pasos y terminan · Cuando se corre la cadena con esa lista · Entonces
  `pestaña.foto` se llamó con `01-entrada-abrir`, `02-entrada-cookies`, `03-contacto-llenar` y `04-contacto-enviar`
  en ese orden, `fetch` recibió cuatro subidas en el mismo orden, y el resultado trae `fotos` con esos cuatro rótulos
  · **Verifica:** `replica/etapas.test.mjs` › «C11 · una imagen por paso ejecutado, numerada y en orden»
- **C12** · Dada una `entrada` con pasos `abrir`, `cookies` y `titulo` que corre `abrir`, llama
  `contexto.saltar("cookies", "ya decididas")` y corre `titulo` · Cuando se corre la cadena · Entonces las imágenes
  son `01-entrada-abrir` y `02-entrada-titulo` (ninguna de `cookies`), y `notas` trae una línea que contiene
  `cookies` y `ya decididas`
  · **Verifica:** `replica/etapas.test.mjs` › «C12 · un paso saltado no deja imagen y la numeración sigue»
- **C13** · Dada la configuración `{ url: "https://pruebas.supabase.invalid", clave: "clave-ficticia-68" }` y
  `corrida = "corrida-prueba-68"`, con `contacto` de pasos `llenar` y `enviar` · Cuando se corre la cadena con
  `etapa = "contacto"` · Entonces la primera subida es
  `POST https://pruebas.supabase.invalid/storage/v1/object/replica/corrida-prueba-68/01-contacto-llenar.png`, con
  `apikey: clave-ficticia-68` y `Content-Type: image/png`, su cuerpo es el que devolvió `pestaña.foto`, y ni la URL ni
  otro encabezado contienen `clave-ficticia-68`
  · **Verifica:** `replica/etapas.test.mjs` › «C13 · la imagen va al bucket replica con la clave solo en apikey»
- **C14** · Dada una `entrada` con pasos `abrir` y `cookies` que terminan, y un `fetch` que responde 500 con el cuerpo
  `detalle-interno-68` a la primera subida y rechaza la segunda con `TypeError("fetch failed")` · Cuando se corre la
  cadena · Entonces el resultado es `ETAPA LISTA`, `notas` trae «no se pudo guardar la imagen 01-entrada-abrir» y «no
  se pudo guardar la imagen 02-entrada-cookies», y `JSON.stringify` del resultado no contiene `clave-ficticia-68` ni
  `detalle-interno-68`
  · **Verifica:** `replica/etapas.test.mjs` › «C14 · si la imagen no se guarda, la cadena sigue y lo anota»
- **C15** · Dado el cargador por omisión (sin inyectar) · Cuando se llama `cargarEtapa("sin-modulo-68")` · Entonces
  devuelve `null` sin lanzar (busca `replica/etapas/sin-modulo-68.mjs`, que no existe)
  · **Verifica:** `replica/etapas.test.mjs` › «C15 · el cargador por omisión da null si el módulo no existe»
- **C16** · Dados los dos módulos nuevos · Cuando se busca qué importan · Entonces no importan nada de `src/` ni un
  paquete de npm (solo `node:…` y rutas relativas dentro de `replica/`)
  · **Verifica:** `grep -nE "from ['\"](\.\./src|@/|[a-z@][^:'\"]*['\"])" replica/etapas.mjs replica/evidencia.mjs`
  no imprime nada (código 1). No es vitest: es una propiedad del texto de los módulos.

## 6. Riesgos y supuestos
- **Riesgo de datos:** en una corrida real, `guardarFoto` escribe en el bucket `replica` del Supabase de pruebas
  (escritura permitida por el diseño §11.3; no se borra nada). Nunca en el proyecto `embudo-iapro` ni en
  `production` (RN-28). En las pruebas todo es simulado: ninguna llamada real (RN-32, innegociable 3 de `CLAUDE.md`).
  No hay escrituras al orquestador (n8n) ni al CRM.
- **Riesgo de seguridad:** la clave del Supabase de pruebas viaja solo en `apikey` (C13) y no aparece en notas ni
  causas (C14). El limpiador general de toda salida es RF-73 (bloque 4); INT-1 lo aplica sobre el resultado de la
  cadena.
- **Nivel esperado:** los tres archivos son nuevos en `replica/`. Hoy el contrato no nombra `replica/**` (bajo); con
  la regla `replica/**` medio (`excepto_tests: true`) que agrega el bloque 5 (RF-82), `etapas.mjs` y `evidencia.mjs`
  quedan **medio** y el test no cuenta. La tanda entera sale **alto** por `factory.config.json` y `package.json`
  (bloque 5 y RF-67): lo aprueba Sergio. Subiría más si el bloque tocara `src/` o `supabase/`.
- **S1** · La cadena distingue `DETENIDO` de `NO CORRIÓ` por el aviso `antesDeEscribir()`, que cada etapa llama antes
  de su primera escritura, y por el `email` de partida (lead que se retoma). Avisar *antes* deja la duda del lado de
  `DETENIDO` (falla cerrada). Fuente: diseño §5.3 («una barrera que falla antes del primer `POST /api/lead` da `NO
  CORRIÓ`; la misma barrera después da `DETENIDO`») y §2.1 P2. En INT-1 las barreras de RF-74 se enganchan a ese aviso.
- **S2** · Una etapa sin módulo «no termina» y detiene la cadena con `paso = "cargar"`: mientras las tandas C y D no
  agreguen los módulos, `--etapa todo` en `dev` termina en la primera etapa que falte. Fuente: Spec RF-68 («la cadena
  se detiene en la primera que no termine, nombrando etapa y paso») y diseño §2.1 P2.
- **S3** · Si una imagen no se guarda, la cadena sigue y lo anota (C14): una imagen perdida es falta de evidencia, no
  algo que impida avanzar. Fuente: Spec RF-70 («solo detiene la corrida lo que impide avanzar») y diseño §2.1 P8.
- **S4** · El nombre del objeto en el bucket (`<corrida>/<NN>-<etapa>-<paso>.png`) lo decide esta spec (técnico); el
  identificador de la corrida lo pasa el runner (RF-67) y su fila es de RF-72 (#163).
- **S5** · Las pruebas de `replica/` corren con `node --test` (sin dependencias, RNF-10 · P6 del diseño); el paso
  `replica:check` que las lleva al gate lo agrega el bloque 5.
- **S6** · La duda 1 de la recepción (si la tanda A está en el checkout) queda medida: el SQL del bucket está en
  `supabase/replica/20270101120000_replica.sql`, no en `supabase/migrations/`.

## 7. Preguntas abiertas
- P1 · ¿La spec de RF-67 (mismo bloque 1) llama a `correrCadena` con la pestaña abierta, el `email`, la `corrida` y
  la configuración del Supabase de pruebas, y usa `ETAPAS[].cota` para sus topes? · **Bloquea:** no · **Se resuelve
  con:** `01-spec-RF-67.md` de esta tanda; si no lo dice, lo une `01-spec-INT-1.md` (skill `spec-factory` §Tanda).
- P2 · #163 y #164 aún no tienen spec ni carpeta en este checkout: las líneas del NO que les dejan las etapas se
  apoyan en el plan §4 (Tandas C y D) y en la recepción («Pedidos hermanos»), no en su SÍ · **Bloquea:** no · **Se
  resuelve con:** la spec de #163 y la de #164 cuando existan (son RF propias de la Spec §7.3, no alcance de esta).

## 8. Fuera de la Spec
- Nada: el issue no pide para RF-68 algo que la Spec no cubra.

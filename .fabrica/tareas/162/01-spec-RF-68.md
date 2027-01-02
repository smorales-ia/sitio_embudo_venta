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

# Spec · bloque 4/6 · limpiador de secretos (tarea 162)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-73 · C1». -->

- **Bloque:** 4/6 · **RF:** RF-73 · **Base:** no

---

<!-- 01-spec-RF-73.md -->
# Spec · tarea 162 · tanda B · bloque 4 · RF-73 · limpiador de secretos de la réplica

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #162 · **Bloque:** 4/6 (RF-73)
- **Respuestas:** reescrita con la sección «## Respuestas» del issue: `issue.md` línea 24 (RF-73 · P1) y línea 25
  (RF-73 · nota, choque con RF-67 · C8). Para el límite entre bloques también se leyeron la línea 29 (RF-69 · P2) y la 22
  (RF-68 · P1).

## 1. Objetivo
La réplica autónoma maneja secretos de `dev`: el HMAC de n8n, el secreto del webhook de Calendly, la clave del Supabase
de pruebas y las firmas que calcula con ellos. Este bloque crea el limpiador `replica/limpiador.mjs`, que cambia cada
aparición de esos valores por `[oculto]` en la consola, el resumen, las filas, las imágenes y los mensajes de error, y lo
conecta a la entrada de la línea de comandos del runner (`principal()`). Así ningún valor llega a los logs del hosting,
a `replica_corridas` ni al bucket, tampoco uno que aparece a mitad de la corrida.

## 2. Contexto (fuentes)
- **Spec RF-73** (§7.2): ningún secreto ni firma calculada aparece en la consola, el resumen, la fila de datos, las
  imágenes ni un mensaje de error; cada aparición queda como `[oculto]`, también dentro de `replica_corridas`. La
  prueba que nombra es `replica/limpiador.test.mjs`: por cada secreto conocido (`N8N_HMAC_SECRET`,
  `CALENDLY_WEBHOOK_SECRET`, la clave del Supabase de pruebas) y por una firma calculada, un valor ficticio no aparece
  en ninguna salida, incluido uno que se define después del arranque.
- **Spec RN-32** (§7.9): ningún secreto aparece en ninguna salida de la réplica; las pruebas del runner no llaman al
  `dev` real. **RNF-11** (§4): ningún valor aparece en la consola, las filas, las imágenes ni los errores. **RNF-09**
  (§4): falla cerrada. **RNF-10** (§4): sin dependencias, solo Node 22 y Chromium por CDP.
- **Spec RNF-02 y RNF-07** (§4): la lista de secretos del proyecto (los de §2 y los de §6).
- **Respuestas del responsable** (`issue.md` §Respuestas):
  - RF-73 · P1 (línea 24): la foto se toma en `replica/etapas.mjs` y se sube en `replica/evidencia.mjs`; INT-1 envuelve
    `foto(rotulo)` con `capturaLimpia`, que **devuelve los bytes o lanza**; si `foto` lanza, RF-68 no sube, lo anota y
    sigue.
  - RF-73 · nota (línea 25): la protección de la consola y de `globalThis.fetch` va **dentro de `principal()`**, nunca
    al importar `runner.mjs`, para calzar con RF-67 · C8 («Importar `replica/runner.mjs` en la prueba no escribe nada en
    la salida estándar ni cambia `process.exitCode`») y con la prueba de INT-1.
  - RF-69 · P2 (línea 29): `correr({ argv, abrirNavegador, fetchImpl, reloj, cargarEtapa })`; la `foto` base de la
    pestaña no lleva argumento (RF-69: `foto()` devuelve la imagen PNG).
- **Bloques vecinos** (specs de esta tanda, misma carpeta): `01-spec-RF-67.md` (`principal(…)`, entrada de la línea de
  comandos con el tope de 20 min, que escribe el resumen y fija el código; solo corre como programa) y su C2 (un
  ambiente inválido se nombra en el resumen); `01-spec-RF-69.md` C13 (`foto()` resuelve un `Buffer`);
  `01-spec-INT-1.md` §3 (el runner pasa `fetchImpl` envuelto con `protegerFetch`, limpia `cadena` con `limpiarValor` y
  expone `pestana.enviar(metodo, params)`).
- **Firma** `t=<unix>,v1=<hex>`, HMAC-SHA256 de `<t>.<cuerpo crudo>` (`src/lib/firma.ts`, líneas 1 a 4; skill
  `plataforma-automatizacion` §Firmas).
- Diseño (no normativo; manda la Spec): `docs/replica-autonoma/01-diseno-construccion.md` §2.1 P2 (falla cerrada) y P7
  («el limpiador se aplica a toda salida»), §4.3 (secretos de `dev`), §11.2 y §13 («el limpiador, incluido un secreto
  que aparece después del arranque»). La clave del Supabase de pruebas en el servicio `replica` se llama
  `SUPABASE_SECRET_KEY` (`docs/replica-autonoma/04-sesiones-y-ultima-tanda.md`, línea 51).
- Issue #162 §Notas: «El limpiador cubre consola, resumen, filas, imágenes y errores, incluido un secreto que se define
  después del arranque»; «Ninguna prueba del runner abre el dev real»; sin dependencias de producción.
- Premisa medida (FA-48, 1-ene-2027): `replica/` no existe todavía (Glob `replica/**` sin resultados); `runner.mjs` lo
  crea el bloque 1. Sin ⚠ en el mapa para RF-73, RN-32, RNF-09, RNF-10 ni RNF-11. Sin adjuntos.

## 3. Alcance
**SÍ**
- **Módulo `replica/limpiador.mjs`**, ESM, solo con módulos `node:` (RNF-10) y sin importar nada de `src/`.
- **Secretos conocidos:** `SECRETOS_CONOCIDOS`, exportada y congelada, con estos nombres en este orden:
  `N8N_HMAC_SECRET`, `CALENDLY_WEBHOOK_SECRET`, `SUPABASE_SECRET_KEY`, `CALENDLY_TOKEN`, `HUBSPOT_TOKEN`,
  `BREVO_WEBHOOK_TOKEN`, `BREVO_API_KEY`, `CONVERSION_HMAC_SECRET`, `META_APP_SECRET`, `META_VERIFY_TOKEN`,
  `META_PAGE_TOKEN` (los tres de RF-73 primero y después el resto de RNF-02 y RNF-07). El limpiador lee el valor de cada
  una **en el momento de limpiar** desde el objeto `env` que recibió, así que una variable que se define después de
  crearlo también se oculta. Un valor vacío o de solo espacios no se busca.
- **Valores registrados:** `registrar(valor)` suma un valor a ocultar en cualquier momento y devuelve el mismo valor;
  `registrarFirma(encabezado)` registra el encabezado `t=<unix>,v1=<hex>` completo y cada valor `v1` suelto, y devuelve
  el encabezado.
- **Cómo se oculta:** `limpiar(texto)` cambia cada aparición de cada valor (conocido o registrado), en crudo y en su
  forma `encodeURIComponent`, por `[oculto]` (constante `OCULTO`, exportada). Se buscan primero los valores más largos,
  para que uno que contiene a otro quede entero como `[oculto]`. El nombre de una variable (p. ej. `N8N_HMAC_SECRET`)
  no es un secreto y queda tal cual.
- **Filas y resumen:** `limpiarValor(valor)` devuelve una copia con cada texto limpio, recorriendo objetos y arreglos
  (también las claves); `null`, números y booleanos quedan iguales, la cadena vacía sigue vacía y el original no cambia.
  Un `Error` dentro se limpia como en el punto siguiente.
- **Errores:** `limpiarError(error)` devuelve un `Error` nuevo con el mismo `name` y con `message`, `stack` y `cause`
  (recursivo) limpios.
- **Consola:** `protegerConsola(limpiador, { consola, proceso } = {})` (por omisión `console` y `process`) hace pasar por
  `limpiar` todo lo que sale por `log`, `info`, `warn`, `error` y `debug` (formateado con `util.format`) y por
  `stdout.write` y `stderr.write` (texto o `Buffer`), y registra en `proceso` un manejador de `uncaughtException` y uno
  de `unhandledRejection` que escriben el error limpio por `stderr` y terminan con un código distinto de 0. Devuelve
  `restaurar()`, que deja los siete métodos como estaban y quita los dos manejadores.
- **Salidas por red (filas e imágenes al Supabase de pruebas):** `protegerFetch(limpiador, fetchImpl)` devuelve un
  `fetch` que limpia la URL y el cuerpo de texto de cada pedido antes de llamar a `fetchImpl`; un cuerpo binario
  (`Uint8Array`, `Buffer`) y los encabezados pasan sin cambios (la clave tiene que llegar al Supabase de pruebas en su
  encabezado `apikey`), y la respuesta es la de `fetchImpl`.
- **Imágenes** (Respuesta RF-73 · P1): `capturaLimpia({ limpiador, ocultar, capturar })` llama primero
  `ocultar(limpiador.valores(), OCULTO)` y, solo si resolvió, `capturar()` (sin argumento, como la `foto()` de RF-69), y
  **resuelve con los bytes** que devolvió `capturar`. Si `ocultar` falla, no llama a `capturar` y **rechaza** con un
  `Error` cuyo `message` es exactamente «No se pudieron ocultar los secretos en la pantalla: la imagen de este paso no se
  guardó.», sin `cause` (falla cerrada, RNF-09). Si `capturar` falla, rechaza con ese error pasado por `limpiarError`.
- **Ocultar en la pantalla por CDP:** `ocultarPorCdp(enviar)` devuelve la función `ocultar` para `capturaLimpia`: manda
  un solo `enviar("Runtime.evaluate", { expression })` por llamada, cuya `expression` cambia cada valor por el
  reemplazo en los nodos de texto de la página y en el `value` de cada `input` y `textarea`, usando solo
  `document.createTreeWalker` (con `NodeFilter.SHOW_TEXT`) y `document.querySelectorAll("input, textarea")`, con los
  valores escritos como literales JSON. Rechaza si `enviar` rechaza o si su respuesta trae `exceptionDetails`.
- **Conexión al runner** (Respuesta RF-73 · nota): dentro de `principal()` de `replica/runner.mjs`, antes de leer los
  argumentos: crea un limpiador con `env` (por omisión `process.env`), llama `protegerConsola(limpiador, { consola,
  proceso })` con la `consola` y el `proceso` por los que `principal` escribe el resumen y fija el código de salida (por
  omisión `console` y `process`), y cambia `globalThis.fetch` por `protegerFetch(limpiador, <el fetch que había>)`.
  Importar `replica/runner.mjs` no instala nada de esto.
- **Interfaz para las pruebas** (la fija esta spec para que el probador escriba antes que el constructor):
  `crearLimpiador({ env })` → `{ limpiar, limpiarValor, limpiarError, registrar, registrarFirma, valores }`, donde
  `valores()` devuelve la lista vigente (solo para `capturaLimpia` y `ocultar`, nunca para imprimir); exportados aparte:
  `OCULTO`, `SECRETOS_CONOCIDOS`, `protegerConsola`, `protegerFetch`, `capturaLimpia` y `ocultarPorCdp`.
  `principal` acepta en su objeto de opciones `env`, `consola` y `proceso`, además de lo que fija RF-67.

**NO**
- Envolver la `foto(rotulo)` de la pestaña con `capturaLimpia` y `ocultarPorCdp(pestana.enviar)`, y agregar `enviar` a
  la pestaña (→ #162 · bloque 6 · INT-1 · Spec §7.2 RF-68 y RF-73; `01-spec-INT-1.md` §3 SÍ lo trae y la Respuesta
  RF-73 · P1 se lo asigna). Tampoco «si `foto` lanza, no sube, lo anota y sigue» (→ #162 · bloque 1 · RF-68 · Spec §7.2;
  Respuesta RF-73 · P1).
- Envolver el `fetchImpl` que `correr` entrega a la cadena y limpiar `cadena` con `limpiarValor` (→ #162 · bloque 6 ·
  INT-1 · Spec §7.2; `01-spec-INT-1.md` §3 SÍ). Aquí solo `principal` protege la consola y `globalThis.fetch`.
- Armar el resumen con sus siete secciones y escribir la fila de `replica_corridas` (→ #163 · Spec §7.2 RF-72; su
  issue lo pide con palabras: `docs/replica-autonoma/02-plan-construccion-tandas.md`, líneas 230 y 231). El resumen y la
  fila quedan cubiertos al salir por `protegerConsola` y `protegerFetch`, y `limpiarValor` queda listo.
- Que las causas de las barreras no traigan secretos (→ #162 · bloque 2 · RF-74 · Spec §7.2).
- Calcular o verificar firmas (la de la reserva y la de las rutas de n8n son de #164, RF-78 a RF-80): aquí solo se
  registran para ocultarlas; la prueba calcula la suya con `node:crypto`.
- Ocultar `SUPABASE_URL` u otra variable que no está en `SECRETOS_CONOCIDOS` (ver §8).
- Leer o imprimir un valor real de variable; tocar `src/`, `factory.config.json` o el `package.json` de la raíz (el
  paso `replica:check` es del bloque 5, RF-82).
- Cambiar en `replica/runner.mjs` los textos, los códigos de salida, el orden de validación o la firma de `correr` que
  fija RF-67, o instalar algo al importarlo.
- Dependencias nuevas (RNF-10), OCR o edición de píxeles de una imagen.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `replica/limpiador.mjs` | crear | `crearLimpiador`, `OCULTO`, `SECRETOS_CONOCIDOS`, `protegerConsola`, `protegerFetch`, `capturaLimpia`, `ocultarPorCdp` |
| `replica/limpiador.test.mjs` | crear | pruebas de C1 a C18 con `node:test` y `node:assert/strict`, sin red |
| `replica/runner.mjs` | modificar | lo crea el bloque 1 (RF-67); aquí, dentro de `principal()`: `crearLimpiador`, `protegerConsola` y `globalThis.fetch` protegido, con `env`, `consola` y `proceso` inyectables (C15 a C18) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 162`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Valores ficticios de las pruebas** (los mismos de la tanda A, #161): de baja entropía, solo minúsculas y guiones, sin
dígitos ni prefijos de tokens reales, para que el job `secretos` (gitleaks, `generic-api-key`) no los tome por claves:
`N8N_HMAC_SECRET` = `hmac-del-transporte`, `CALENDLY_WEBHOOK_SECRET` = `webhook-agenda-falso`, `SUPABASE_SECRET_KEY` =
`base-secreta-ejemplo`, `BREVO_WEBHOOK_TOKEN` = `brevo-simulado` (el que se define después) y el valor registrado
`valor-registrado-tarde`. La firma se calcula en la prueba con `node:crypto` y nunca se escribe en el archivo. Todas las
pruebas corren con `node --test replica/limpiador.test.mjs`.

**Del cambio:**
- **C1** · Dado `crearLimpiador({ env })` con `N8N_HMAC_SECRET`, `CALENDLY_WEBHOOK_SECRET` y `SUPABASE_SECRET_KEY`
  ficticios · Cuando se llama `limpiar("a hmac-del-transporte b webhook-agenda-falso c base-secreta-ejemplo d hmac-del-transporte")`
  · Entonces devuelve exactamente `"a [oculto] b [oculto] c [oculto] d [oculto]"`
  · **Verifica:** `replica/limpiador.test.mjs` › «C1 · cada secreto conocido queda como [oculto]»
- **C2** · Dado el limpiador de C1 ya creado y `env` sin `BREVO_WEBHOOK_TOKEN` · Cuando después se asigna
  `env.BREVO_WEBHOOK_TOKEN = "brevo-simulado"` y se llama `registrar("valor-registrado-tarde")`, y luego
  `limpiar("x brevo-simulado y valor-registrado-tarde")` · Entonces devuelve `"x [oculto] y [oculto]"`, y
  `registrar` devolvió `"valor-registrado-tarde"`
  · **Verifica:** `replica/limpiador.test.mjs` › «C2 · un secreto que se define después del arranque también se oculta»
- **C3** · Dado `t = 1798800000`, el cuerpo `{"id":"x"}` y `encabezado = "t=" + t + ",v1=" + createHmac("sha256", "hmac-del-transporte").update(t + "." + cuerpo).digest("hex")`
  con un limpiador creado con `env: {}` · Cuando se llama `registrarFirma(encabezado)` y después
  `limpiar("firma " + encabezado)` y `limpiar("hex " + <el v1 solo>)` · Entonces devuelven `"firma [oculto]"` y
  `"hex [oculto]"`, y `registrarFirma` devolvió `encabezado`
  · **Verifica:** `replica/limpiador.test.mjs` › «C3 · una firma calculada no aparece ni entera ni su v1»
- **C4** · Dado el limpiador de C1 más `registrar("valor con espacios/y barra")` y `registrar("hmac-del-transporte-largo")`
  · Cuando se limpia `"url " + encodeURIComponent("valor con espacios/y barra")` y `"hmac-del-transporte-largo"` ·
  Entonces el primero devuelve `"url [oculto]"` y el segundo `"[oculto]"`, sin `-largo`
  · **Verifica:** `replica/limpiador.test.mjs` › «C4 · oculta la forma codificada y el valor más largo primero»
- **C5** · Dado `env` con `CALENDLY_WEBHOOK_SECRET = ""` y `SUPABASE_SECRET_KEY = "   "` · Cuando se llama
  `limpiar("falta N8N_HMAC_SECRET en el ambiente dev")` · Entonces devuelve el mismo texto, sin ningún `[oculto]`
  · **Verifica:** `replica/limpiador.test.mjs` › «C5 · los vacíos no se buscan y el nombre de la variable queda»
- **C6** · Dado el módulo · Cuando se lee `SECRETOS_CONOCIDOS` · Entonces es igual (`deepStrictEqual`), en este orden, a
  `N8N_HMAC_SECRET`, `CALENDLY_WEBHOOK_SECRET`, `SUPABASE_SECRET_KEY`, `CALENDLY_TOKEN`, `HUBSPOT_TOKEN`,
  `BREVO_WEBHOOK_TOKEN`, `BREVO_API_KEY`, `CONVERSION_HMAC_SECRET`, `META_APP_SECRET`, `META_VERIFY_TOKEN`,
  `META_PAGE_TOKEN`; `Object.isFrozen(SECRETOS_CONOCIDOS)` es `true`; y `OCULTO` es `"[oculto]"`
  · **Verifica:** `replica/limpiador.test.mjs` › «C6 · la lista de secretos conocidos es la de RNF-02 y RNF-07»
- **C7** · Dado el limpiador de C1 y una fila de ejemplo `{ resultado: "DETENIDO", causa: "falló con hmac-del-transporte",
  hallazgos: [{ detalle: "webhook-agenda-falso" }], datos: { "base-secreta-ejemplo": 1, nulo: null, vacio: "", numero: 3, bandera: true } }`
  · Cuando se llama `limpiarValor(fila)` · Entonces `JSON.stringify` del resultado no contiene ninguno de los tres
  valores; `causa` es `"falló con [oculto]"`, `hallazgos[0].detalle` es `"[oculto]"`, `datos` tiene la clave
  `[oculto]` con `1`, `nulo` es `null` (no `""`), `vacio` es `""`, `numero` es `3` y `bandera` es `true`; y `fila` es
  igual (`deepStrictEqual`) a una copia tomada antes de la llamada
  · **Verifica:** `replica/limpiador.test.mjs` › «C7 · la fila de datos sale limpia, con null distinto de vacío y sin tocar el original»
- **C8** · Dado el limpiador de C1 y `error = new Error("sin acceso con base-secreta-ejemplo", { cause: new TypeError("firma hmac-del-transporte") })`
  · Cuando se llama `limpiarError(error)` · Entonces devuelve un `Error` con `name` `"Error"`, `message`
  `"sin acceso con [oculto]"`, un `stack` que no contiene `base-secreta-ejemplo`, y `cause` con `name` `"TypeError"`
  y `message` `"firma [oculto]"`; `String(resultado)` y `resultado.cause.stack` no contienen ningún valor ficticio
  · **Verifica:** `replica/limpiador.test.mjs` › «C8 · un mensaje de error y su causa salen limpios»
- **C9** · Dado el limpiador de C1 y `protegerConsola(limpiador, { consola, proceso })` con una consola y un proceso
  simulados que guardan todo lo escrito · Cuando se llama `consola.log("token", { clave: "hmac-del-transporte" })`,
  `consola.error(new Error("webhook-agenda-falso"))`, `consola.warn`, `consola.info` y `consola.debug` con
  `"base-secreta-ejemplo"`, `proceso.stdout.write("hmac-del-transporte\n")` y
  `proceso.stderr.write(Buffer.from("base-secreta-ejemplo"))` · Entonces nada de lo guardado contiene ninguno de los
  tres valores y cada una de las siete salidas trae `[oculto]`; tras `restaurar()`, los siete métodos son otra vez los
  originales (`===`) y el proceso simulado no tiene manejadores de `uncaughtException` ni de `unhandledRejection`
  · **Verifica:** `replica/limpiador.test.mjs` › «C9 · la consola y los flujos de salida pasan por el limpiador»
- **C10** · Dado un proceso hijo (`spawnSync(process.execPath, ["--input-type=module", "-e", <código>])`, con `env`
  = `{ PATH, N8N_HMAC_SECRET: "hmac-del-transporte" }`) cuyo código importa `replica/limpiador.mjs` por su URL `file:`
  absoluta (`pathToFileURL`), crea el limpiador con `process.env`, llama `protegerConsola` y después (a) lanza
  `new Error(process.env.N8N_HMAC_SECRET)` sin capturar, (b) deja rechazar una promesa con ese error · Cuando termina
  cada uno · Entonces en los dos casos `stdout` + `stderr` no contienen `hmac-del-transporte`, `stderr` trae `[oculto]`
  y el código de salida es distinto de 0
  · **Verifica:** `replica/limpiador.test.mjs` › «C10 · un error sin capturar sale limpio»
- **C11** · Dado el limpiador de C1 y un `fetchImpl` simulado que guarda cada llamada y responde `new Response("{}")`
  · Cuando se llama el `fetch` de `protegerFetch(limpiador, fetchImpl)` con (a) la URL
  `https://pruebas.ejemplo.test/storage/v1/object/replica/` + `encodeURIComponent("paso webhook-agenda-falso")`, el
  encabezado `apikey: base-secreta-ejemplo` y un cuerpo `Uint8Array` de 4 bytes; y (b) la URL
  `https://pruebas.ejemplo.test/rest/v1/replica_corridas` con el cuerpo `JSON.stringify({ causa: "hmac-del-transporte" })`
  · Entonces en (a) la URL guardada no contiene `webhook-agenda-falso`, el `apikey` llega igual y el cuerpo llega byte a
  byte igual; en (b) el cuerpo guardado es `{"causa":"[oculto]"}`; y cada llamada devuelve la respuesta de `fetchImpl`
  · **Verifica:** `replica/limpiador.test.mjs` › «C11 · lo que sale por la red hacia el Supabase de pruebas va limpio y con su clave»
- **C12** · Dado el limpiador de C1 más `registrar("valor-registrado-tarde")`, una página simulada cuyo texto es
  `"hola hmac-del-transporte y valor-registrado-tarde"`, `ocultar(valores, reemplazo)` que cambia cada valor por el
  reemplazo en ese texto y `capturar()` que devuelve `Buffer.from(<texto actual>)` · Cuando se llama
  `capturaLimpia({ limpiador, ocultar, capturar })` · Entonces `ocultar` se llamó una vez, antes que `capturar`, con
  `"[oculto]"` y con una lista que incluye `hmac-del-transporte` y `valor-registrado-tarde`; `capturar` se llamó una vez
  y sin argumentos; y la promesa resuelve con un `Buffer` igual a `Buffer.from("hola [oculto] y [oculto]")`
  · **Respuesta:** issue.md §Respuestas RF-73 · P1 («devuelve los bytes»)
  · **Verifica:** `replica/limpiador.test.mjs` › «C12 · la imagen del paso se toma con los secretos ya ocultos en la pantalla»
- **C13** · Dado lo de C12 pero con (a) `ocultar` que rechaza con `new Error("hmac-del-transporte")` y (b) `ocultar` que
  resuelve y `capturar` que rechaza con `new Error("captura con base-secreta-ejemplo")` · Cuando se llama
  `capturaLimpia` en cada uno · Entonces (a) la promesa rechaza con un `Error` cuyo `message` es exactamente «No se
  pudieron ocultar los secretos en la pantalla: la imagen de este paso no se guardó.», sin `cause`, y `capturar` no se
  llamó; (b) rechaza con un `Error` cuyo `message` es `"captura con [oculto]"`; en los dos, `String(error)` y
  `error.stack` no contienen ningún valor ficticio
  · **Respuesta:** issue.md §Respuestas RF-73 · P1 («o lanza»)
  · **Verifica:** `replica/limpiador.test.mjs` › «C13 · si no se puede ocultar, la imagen no se toma y capturaLimpia lanza»
- **C14** · Dado `enviar` simulado que guarda cada `(metodo, parametros)` y resuelve `{ result: {} }` · Cuando se llama
  `ocultarPorCdp(enviar)(["hmac-del-transporte", "comilla\"y\\barra"], "[oculto]")` · Entonces hubo una sola llamada,
  con método `Runtime.evaluate` y `parametros.expression` de tipo texto; y al evaluar esa `expression` con
  `vm.runInNewContext(expression, { document, NodeFilter: { SHOW_TEXT: 4 } })`, con un `document` simulado donde
  `createTreeWalker(document.body, 4)` entrega con `nextNode()` tres nodos `{ nodeValue }` (`"clave hmac-del-transporte"`,
  `"sin secretos"` y `"otra comilla\"y\\barra"`) y después `null`, y `querySelectorAll("input, textarea")` devuelve
  `[{ value: "hmac-del-transporte" }]`, quedan `"clave [oculto]"`, `"sin secretos"`, `"otra [oculto]"` y
  `value` = `"[oculto]"`
  · **Verifica:** `replica/limpiador.test.mjs` › «C14 · por CDP la pantalla cambia cada valor por [oculto] antes de la imagen»
- **C15** · Dado `ocultarPorCdp(enviar)` con (a) `enviar` que rechaza con `new Error("sin sesión")` y (b) `enviar` que
  resuelve `{ result: {}, exceptionDetails: { text: "Uncaught" } }` · Cuando se llama su `ocultar(["x-y"], "[oculto]")`
  y, aparte, `capturaLimpia({ limpiador, ocultar, capturar })` con ese `ocultar` · Entonces en (a) y en (b) `ocultar`
  rechaza, y `capturaLimpia` rechaza con el mensaje de C13 (a) sin haber llamado a `capturar`
  · **Verifica:** `replica/limpiador.test.mjs` › «C15 · si el navegador no confirma que ocultó, no hay imagen»
- **C16** · Dado el proceso de la prueba, con `console.log`, `process.stdout.write`, `process.stderr.write`,
  `globalThis.fetch` y `process.listenerCount("uncaughtException")` y `process.listenerCount("unhandledRejection")`
  guardados · Cuando la prueba hace `await import("./runner.mjs")` · Entonces los cuatro métodos son los mismos (`===`)
  y las dos cuentas de manejadores no cambiaron
  · **Respuesta:** issue.md §Respuestas RF-73 · nota («nunca al importar `runner.mjs`», RF-67 · C8)
  · **Verifica:** `replica/limpiador.test.mjs` › «C16 · importar el runner no instala el limpiador»
- **C17** · Dado `globalThis.fetch` cambiado por un espía que guarda `(url, opciones)` y responde `new Response("{}")`,
  una consola y un proceso simulados que guardan todo lo escrito, `env = { N8N_HMAC_SECRET: "hmac-del-transporte" }` y
  la corrida simulada que `principal` admite por RF-67 · C13, que llama
  `globalThis.fetch("https://pruebas.ejemplo.test/rest/v1/replica_corridas", { method: "POST", body: JSON.stringify({ causa: "hmac-del-transporte" }) })`
  y resuelve `ETAPA LISTA` con un resumen `"RESULTADO: ETAPA LISTA — hmac-del-transporte"` · Cuando se llama
  `principal({ argv: ["--caso", "diagnostico-califica-agenda", "--etapa", "todo", "--ambiente", "dev"], env, consola, proceso, … })`
  · Entonces el espía recibió una llamada con el cuerpo `{"causa":"[oculto]"}`; lo escrito por la consola y el proceso
  simulados contiene `RESULTADO: ETAPA LISTA — [oculto]` y no contiene `hmac-del-transporte`; y el proceso simulado
  tiene un manejador de `uncaughtException` y uno de `unhandledRejection`. Al terminar, la prueba devuelve
  `globalThis.fetch` al original
  · **Respuesta:** issue.md §Respuestas RF-73 · nota («dentro de `principal()`»)
  · **Verifica:** `replica/limpiador.test.mjs` › «C17 · principal protege la consola y la red de la corrida»
- **C18** · Dado `replica/runner.mjs` de los bloques 1 y 4 · Cuando se corre `spawnSync(process.execPath, ["replica/runner.mjs",
  "--caso", "hmac-del-transporte", "--etapa", "todo", "--ambiente", "hmac-del-transporte"])` desde la raíz del repo, con
  `env` = `{ PATH, N8N_HMAC_SECRET: "hmac-del-transporte" }` y `timeout` de 30 s · Entonces el código de salida es 1
  (`NO CORRIÓ`, RF-67 · C2), la primera línea de `stdout` empieza con `RESULTADO: NO CORRIÓ`, y `stdout` + `stderr` no
  contienen `hmac-del-transporte` y traen `[oculto]` al menos una vez (la protección se instaló antes de leer los
  argumentos)
  · **Verifica:** `replica/limpiador.test.mjs` › «C18 · el runner nombra lo que recibió sin mostrar un secreto»
- **C19** · Dado el cambio aplicado · Cuando se busca en `replica/runner.mjs` y en `replica/limpiador.mjs` · Entonces
  `replica/runner.mjs` tiene al menos una línea con `crearLimpiador(`, una con `protegerConsola(`, una con
  `protegerFetch(` y una que asigna `globalThis.fetch`; y cada `import` de `replica/limpiador.mjs` trae un
  especificador que empieza con `node:` (ninguno de `src/` ni de un paquete, RNF-10). Se verifica con Grep porque es
  una propiedad del texto de los módulos
  · **Verifica:** Grep `crearLimpiador\(|protegerConsola\(|protegerFetch\(|globalThis\.fetch\s*=` en
  `replica/runner.mjs` (cuatro patrones, al menos una línea cada uno) y Grep `^\s*import\b` en `replica/limpiador.mjs`
  (cada línea contiene `"node:` o `'node:`)

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura en la base, en el orquestador ni en el portal. `protegerFetch` puede cambiar
  un cuerpo que sale hacia el Supabase de pruebas o hacia `dev` si trae un secreto: es a propósito (falla cerrada); si
  ese cuerpo iba firmado, la firma deja de calzar, la app responde 401 y la etapa se detiene sin escribir. Las pruebas
  usan `fetch`, consola, proceso y CDP simulados, y no abren el `dev` real (RN-32).
- **Riesgo de seguridad:** es un bloque de seguridad; lo que lo rompería es un camino de salida que no pasa por el
  limpiador. Límites conocidos, a mirar por el revisor: un valor partido entre dos `write` seguidos no se reconoce; un
  secreto en otra codificación (base64, JSON con escapes) no se busca; la imagen se protege ocultando los valores en la
  pantalla antes de tomarla, no editando los píxeles, y la `expression` de C14 solo se prueba con un DOM simulado: que
  funcione en Chromium se ve en la primera corrida real en `dev`. `principal` no restaura la protección al terminar (el
  proceso va a salir): una corrida colgada que escribe después del tope de 20 min sigue pasando por el limpiador.
- **Nivel esperado del bloque:** `medio` por la regla `replica/**` (medio, `excepto_tests: true`) que suma el bloque 5;
  sin esa regla, `bajo` (lógica pura y tests). La tanda entera sale `alto` por `factory.config.json`, el `package.json`
  raíz y `replica/Dockerfile` (recepción §Riesgo; `01-spec-RF-67.md` §6): lo aprueba Sergio. Lo subiría: cualquier
  archivo fuera de `replica/` o un cambio en `src/lib/firma.ts`.
- **S1** · La prueba de `replica/` corre con el runner de Node (`node --test`), porque `vitest.config.mts` solo incluye
  `src/**/*.test.ts` y el runner no trae dependencias (RNF-10). El paso del gate que la corre es `replica:check`
  (bloque 5, RF-82). Fuente: `vitest.config.mts` línea 10; diseño §13.
- **S2** · «Un secreto que se define después del arranque» se cubre de dos formas: una variable conocida que aparece en
  `env` después de crear el limpiador (se lee al limpiar) y un valor que se registra a mitad de la corrida
  (`registrar`, `registrarFirma`). Fuente: RF-73; diseño §13.
- **S3** · Se ocultan todos los secretos de RNF-02 y RNF-07 si están definidos, no solo los tres que nombra RF-73: RF-73
  dice «ningún secreto» y la barrera B-09 (RF-74) se ocupa aparte de que no haya secretos de `production` cargados.
  Fuente: RF-73, RNF-02, RNF-07, diseño §11.1 B-09.
- **S4** · La clave del Supabase de pruebas se llama `SUPABASE_SECRET_KEY` también en el servicio `replica`. Fuente:
  `docs/replica-autonoma/04-sesiones-y-ultima-tanda.md` línea 51 y `01-spec-INT-1.md` §3 (`env.SUPABASE_SECRET_KEY`).
- **S5** · RF-67 nombra en el resumen el ambiente que recibió cuando no es válido (`01-spec-RF-67.md` C2), así que C18
  ve `[oculto]` en la salida; si el runner no lo nombrara, C18 falla por «sin `[oculto]`» y se revisa contra RF-67 · C2.
- **S6** · `principal` recibe `env`, `consola` y `proceso` en su objeto de opciones (por omisión `process.env`, `console`
  y `process`) y escribe el resumen y fija el código por esa `consola` y ese `proceso`: es lo que permite probar C17 sin
  tocar la consola real de la prueba ni registrar manejadores en su proceso. Se suma a las opciones que RF-67 ya le da
  (argumentos, reloj y corrida simulada de RF-67 · C13) sin cambiar su comportamiento. Fuente: Respuesta RF-73 · nota
  (`issue.md` línea 25) y `01-spec-RF-67.md` §4 (`principal(…)` con dependencias inyectadas).
- **S7** · `capturaLimpia` no recibe ni limpia el rótulo de la imagen: el rótulo `<NN>-<etapa>-<paso>` lo arma RF-68
  con nombres declarados (`^[a-z0-9]+(-[a-z0-9]+)*$`), y la URL de la subida igual pasa por `protegerFetch`. Fuente:
  Respuesta RF-73 · P1 («devuelve los bytes o lanza») y `01-spec-RF-68.md` §3 SÍ.
- **S8** · La firma no se verifica contra `src/lib/firma.ts` en este bloque: para ocultarla basta con su forma
  (`t=…,v1=<hex>`). Fuente: `src/lib/firma.ts` líneas 1 a 4; el issue pide probar las firmas contra ese archivo, lo que
  toca a quien las calcula (#164).

## 7. Preguntas abiertas
- Ninguna. La P1 de la versión anterior (dónde se sube la imagen) la contestó el responsable (`issue.md` línea 24) y
  está aplicada en §3, C12 y C13.

## 8. Fuera de la Spec
- Ocultar `SUPABASE_URL`: el diseño §4.3 pone «URL y clave» del Supabase de pruebas juntas, pero RF-73 solo nombra «la
  clave», y la URL se usa para leer y escribir (y aparece en las pruebas). No entra.
- Un control en el gate que busque secretos en las imágenes ya subidas al bucket: la Spec no lo pide y el job
  `secretos` solo mira el repo (RN-32).

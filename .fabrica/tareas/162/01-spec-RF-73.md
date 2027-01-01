# Spec · tarea 162 · tanda B · bloque 4 · RF-73 · limpiador de secretos de la réplica

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #162 · **Bloque:** 4/6 (RF-73)

## 1. Objetivo
La réplica autónoma va a manejar secretos de `dev`: el HMAC de n8n, el secreto del webhook de Calendly, la clave del
Supabase de pruebas y las firmas que calcula con ellos. Este bloque crea el limpiador `replica/limpiador.mjs`, que
cambia cada aparición de esos valores por `[oculto]` en la consola, el resumen, las filas, las imágenes y los mensajes
de error, y lo conecta al arranque del runner. Así ningún valor se filtra a los logs del hosting, a `replica_corridas`
ni al bucket, tampoco uno que se conoce a mitad de la corrida.

## 2. Contexto (fuentes)
- **Spec RF-73** (§7.2): ningún secreto ni firma calculada aparece en la consola, el resumen, la fila de datos, las
  imágenes ni un mensaje de error; cada aparición queda como `[oculto]`, también dentro de `replica_corridas`. La
  prueba que nombra es `replica/limpiador.test.mjs`: por cada secreto conocido (`N8N_HMAC_SECRET`,
  `CALENDLY_WEBHOOK_SECRET`, la clave del Supabase de pruebas) y por una firma calculada, un valor ficticio no aparece
  en ninguna salida, incluido uno que se define después del arranque.
- **Spec RN-32** (§7.9): ningún secreto aparece en ninguna salida de la réplica; las pruebas del runner no llaman al
  `dev` real. **RNF-11** (§4): ningún valor aparece en la consola, las filas, las imágenes ni los errores.
- **Spec RNF-10** (§4): el runner no agrega dependencias, solo Node 22 y Chromium por CDP.
- **Spec RNF-02 y RNF-07** (§4): la lista de secretos del proyecto (los de §2 y los de §6).
- **Spec RF-67** (§7.2, bloque 1 de esta tanda): `node replica/runner.mjs --caso --etapa --ambiente`; un ambiente que
  no es `dev` ni `production` termina en `NO CORRIÓ` (código 1) nombrándolo. **RF-68** (bloque 1): una imagen por paso
  en el bucket `replica`. **RF-72** (§7.2, #163): el resumen y la fila de `replica_corridas`.
- **Firma** `t=<unix>,v1=<hex>`, HMAC-SHA256 de `<t>.<cuerpo crudo>` (`src/lib/firma.ts`, líneas 1 a 4; skill
  `plataforma-automatizacion` §Firmas).
- Diseño (no normativo; manda la Spec): `docs/replica-autonoma/01-diseno-construccion.md` §2.1 P7 («el limpiador se
  aplica a toda salida»), §4.3 (secretos de `dev`: URL y clave del Supabase de pruebas, `N8N_HMAC_SECRET`,
  `CALENDLY_WEBHOOK_SECRET`), §11.2 y §13 («el limpiador, incluido un secreto que aparece después del arranque»). El
  nombre de la clave en el servicio `replica` es `SUPABASE_SECRET_KEY` (`docs/replica-autonoma/04-sesiones-y-ultima-tanda.md`, línea 51).
- Issue #162 §Notas: «El limpiador cubre consola, resumen, filas, imágenes y errores, incluido un secreto que se define
  después del arranque»; «Ninguna prueba del runner abre el dev real»; sin dependencias de producción.
- Sin ⚠ en el mapa para RF-73, RN-32, RNF-10 ni RNF-11.

## 3. Alcance
**SÍ**
- **Módulo `replica/limpiador.mjs`**, ESM, solo con módulos `node:` (RNF-10) y sin importar nada de `src/`.
- **Secretos conocidos:** `SECRETOS_CONOCIDOS`, exportada, con estos nombres de variable en este orden:
  `N8N_HMAC_SECRET`, `CALENDLY_WEBHOOK_SECRET`, `SUPABASE_SECRET_KEY`, `CALENDLY_TOKEN`, `HUBSPOT_TOKEN`,
  `BREVO_WEBHOOK_TOKEN`, `BREVO_API_KEY`, `CONVERSION_HMAC_SECRET`, `META_APP_SECRET`, `META_VERIFY_TOKEN`,
  `META_PAGE_TOKEN` (los tres de RF-73 primero y después el resto de RNF-02 y RNF-07). El limpiador lee el valor de cada
  una **en el momento de limpiar** desde el objeto `env` que recibió, así que una variable que se define después de
  crearlo también se oculta. Un valor vacío o de solo espacios no se busca.
- **Valores registrados:** `registrar(valor)` suma un valor a ocultar en cualquier momento de la corrida y devuelve el
  mismo valor; `registrarFirma(encabezado)` registra el encabezado `t=<unix>,v1=<hex>` completo y cada valor `v1`
  suelto, y devuelve el encabezado.
- **Cómo se oculta:** `limpiar(texto)` cambia cada aparición de cada valor (conocido o registrado), en crudo y en su
  forma `encodeURIComponent`, por `[oculto]` (constante `OCULTO`, exportada). Se buscan primero los valores más largos,
  para que uno que contiene a otro quede entero como `[oculto]`. El nombre de una variable (p. ej. `N8N_HMAC_SECRET`)
  no es un secreto y queda tal cual.
- **Filas y resumen:** `limpiarValor(valor)` devuelve una copia con cada texto limpio, recorriendo objetos y arreglos
  (también las claves); `null`, números y booleanos quedan iguales, la cadena vacía sigue vacía y el original no cambia.
  Un `Error` dentro se limpia como en el punto siguiente.
- **Errores:** `limpiarError(error)` devuelve un `Error` nuevo con el mismo `name` y con `message`, `stack` y `cause`
  (recursivo) limpios.
- **Consola:** `protegerConsola(limpiador, { consola, proceso } = {})` (por defecto `console` y `process`) hace pasar por
  `limpiar` todo lo que sale por `log`, `info`, `warn`, `error` y `debug` (formateado con `util.format`) y por
  `stdout.write` y `stderr.write` (texto o `Buffer`), y registra en `proceso` un manejador de `uncaughtException` y de
  `unhandledRejection` que escribe el error limpio por `stderr` y termina con un código distinto de 0. Devuelve
  `restaurar()`, que deja los métodos como estaban.
- **Salidas por red (filas e imágenes al Supabase de pruebas):** `protegerFetch(limpiador, fetchImpl)` devuelve un
  `fetch` que limpia la URL y el cuerpo de texto de cada pedido antes de llamar a `fetchImpl`; un cuerpo binario
  (`Uint8Array`, `Buffer`) y los encabezados pasan sin cambios (la clave tiene que llegar al Supabase de pruebas en su
  encabezado), y la respuesta es la de `fetchImpl`.
- **Imágenes:** `capturaLimpia({ limpiador, ocultar, capturar, nombre, rotulo })` llama primero
  `ocultar(valores, "[oculto]")` con la lista vigente de valores y después `capturar()`, y devuelve
  `{ nombre, rotulo, bytes }` con `nombre` y `rotulo` limpios. Si `ocultar` falla, no captura y devuelve `bytes: null`
  con `causa` = «No se pudieron ocultar los secretos en la pantalla: la imagen de este paso no se guardó.»
  (falla cerrada, P2 del diseño).
- **Ocultar en la pantalla por CDP:** `ocultarPorCdp(enviar)` devuelve la función `ocultar` para `capturaLimpia`: manda
  un solo `Runtime.evaluate` por llamada, cuya `expression` cambia cada valor por `[oculto]` en los nodos de texto de la
  página y en el `value` de cada `input` y `textarea`, usando solo `document.createTreeWalker` (con
  `NodeFilter.SHOW_TEXT`) y `document.querySelectorAll("input, textarea")`.
- **Conexión al runner:** `replica/runner.mjs`, al arrancar y antes de leer sus argumentos, crea un limpiador con
  `process.env`, llama `protegerConsola` y cambia `globalThis.fetch` por `protegerFetch(limpiador, <el fetch original>)`;
  el limpiador de la corrida queda disponible para los módulos del runner (exportado o pasado en su contexto, como
  quede en el bloque 1).
- **Interfaz para las pruebas** (la fija esta spec para que el probador escriba antes que el constructor):
  `crearLimpiador({ env })` → `{ limpiar, limpiarValor, limpiarError, registrar, registrarFirma, valores }`, donde
  `valores()` devuelve la lista vigente (solo para `capturaLimpia` y `ocultar`, nunca para imprimir); exportados aparte:
  `OCULTO`, `SECRETOS_CONOCIDOS`, `protegerConsola`, `protegerFetch`, `capturaLimpia` y `ocultarPorCdp`.

**NO**
- Usar `capturaLimpia` en la escritura de la imagen de cada paso al bucket `replica` (RF-68, bloque 1): lo une el bloque
  de integración de esta tanda (→ #162 · bloque 6 · INT-1 · Spec §7.2 RF-68 y RF-73), que junta lo que los bloques
  construyen por separado (skill `spec-factory` §Tanda; P1). Este bloque deja la función probada y la red ya protegida
  por `protegerFetch`.
- Armar el resumen con sus siete secciones y escribir la fila de `replica_corridas` (→ #163 · Spec §7.2 RF-72; su
  issue lo pide con palabras: `docs/replica-autonoma/02-plan-construccion-tandas.md`, líneas 230 y 231). Aquí el
  resumen y la fila quedan cubiertos al salir, por `protegerConsola` y `protegerFetch`, y `limpiarValor` queda listo.
- Que las causas de las barreras no traigan secretos (Spec RF-74, bloque 2 de esta tanda): es un criterio de esa RF.
- Calcular o verificar firmas (la firma de la reserva y de las rutas de n8n es de las etapas de #164, RF-78 a RF-80):
  aquí solo se registran para ocultarlas; la prueba calcula la suya con `node:crypto`.
- Ocultar `SUPABASE_URL` u otra variable que no está en `SECRETOS_CONOCIDOS` (ver §8).
- Leer o imprimir un valor real de variable; tocar `src/lib/firma.ts`, `src/` en general, `factory.config.json` o el
  `package.json` de la raíz (el paso `replica:check` es del bloque 5, RF-82).
- Cambiar los textos, los códigos de salida o el orden de validación de `replica/runner.mjs` que fija RF-67.
- Dependencias nuevas (RNF-10), OCR o edición de píxeles de una imagen.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `replica/limpiador.mjs` | crear | `crearLimpiador`, `OCULTO`, `SECRETOS_CONOCIDOS`, `protegerConsola`, `protegerFetch`, `capturaLimpia`, `ocultarPorCdp` |
| `replica/limpiador.test.mjs` | crear | pruebas de C1 a C16 con `node:test` y `node:assert`, sin red |
| `replica/runner.mjs` | modificar | lo crea el bloque 1 (RF-67); aquí, al arrancar: `crearLimpiador({ env: process.env })`, `protegerConsola` y `globalThis.fetch` protegido (C15, C16) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 162`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Valores ficticios de las pruebas** (los mismos de la tanda A, #161): de baja entropía, solo minúsculas y guiones, sin
dígitos ni prefijos de tokens reales, para que el job `secretos` (gitleaks, `generic-api-key`) no los tome por claves:
`N8N_HMAC_SECRET` = `hmac-del-transporte`, `CALENDLY_WEBHOOK_SECRET` = `webhook-agenda-falso`, `SUPABASE_SECRET_KEY` =
`base-secreta-ejemplo`, `BREVO_WEBHOOK_TOKEN` = `brevo-simulado` (el que se define después) y el valor registrado
`valor-registrado-tarde`. La firma se calcula en la prueba con `node:crypto` y nunca se escribe en el archivo.

**Del cambio:**
- **C1** · Dado `crearLimpiador({ env })` con `N8N_HMAC_SECRET`, `CALENDLY_WEBHOOK_SECRET` y `SUPABASE_SECRET_KEY`
  ficticios · Cuando se llama `limpiar("a hmac-del-transporte b webhook-agenda-falso c base-secreta-ejemplo d hmac-del-transporte")`
  · Entonces devuelve exactamente `"a [oculto] b [oculto] c [oculto] d [oculto]"`
  · **Verifica:** `node --test replica/limpiador.test.mjs` › «C1 · cada secreto conocido queda como [oculto]»
- **C2** · Dado el limpiador de C1 ya creado y `env` sin `BREVO_WEBHOOK_TOKEN` · Cuando después se asigna
  `env.BREVO_WEBHOOK_TOKEN = "brevo-simulado"` y se llama `registrar("valor-registrado-tarde")`, y luego
  `limpiar("x brevo-simulado y valor-registrado-tarde")` · Entonces devuelve `"x [oculto] y [oculto]"`, y
  `registrar` devolvió `"valor-registrado-tarde"`
  · **Verifica:** `node --test replica/limpiador.test.mjs` › «C2 · un secreto que se define después del arranque también se oculta»
- **C3** · Dado `t = 1798800000`, el cuerpo `{"id":"x"}` y `encabezado = "t=" + t + ",v1=" + createHmac("sha256", "hmac-del-transporte").update(t + "." + cuerpo).digest("hex")`
  · Cuando se llama `registrarFirma(encabezado)` y después `limpiar("firma " + encabezado)` y
  `limpiar("hex " + <el v1 solo>)` · Entonces devuelven `"firma [oculto]"` y `"hex [oculto]"`, y `registrarFirma`
  devolvió `encabezado`
  · **Verifica:** `node --test replica/limpiador.test.mjs` › «C3 · una firma calculada no aparece ni entera ni su v1»
- **C4** · Dado el limpiador de C1 más `registrar("valor con espacios/y barra")` y `registrar("hmac-del-transporte-largo")`
  · Cuando se limpia un texto con `encodeURIComponent("valor con espacios/y barra")` y otro con `hmac-del-transporte-largo`
  · Entonces el primero trae `[oculto]` en lugar del valor codificado y el segundo es `[oculto]` entero, sin `-largo`
  · **Verifica:** `node --test replica/limpiador.test.mjs` › «C4 · oculta la forma codificada y el valor más largo primero»
- **C5** · Dado `env` con `CALENDLY_WEBHOOK_SECRET = ""` y `SUPABASE_SECRET_KEY = "   "` · Cuando se llama
  `limpiar("falta N8N_HMAC_SECRET en el ambiente dev")` · Entonces devuelve el mismo texto, sin ningún `[oculto]`
  · **Verifica:** `node --test replica/limpiador.test.mjs` › «C5 · los vacíos no se buscan y el nombre de la variable queda»
- **C6** · Dado el módulo · Cuando se lee `SECRETOS_CONOCIDOS` · Entonces es igual, en este orden, a `N8N_HMAC_SECRET`,
  `CALENDLY_WEBHOOK_SECRET`, `SUPABASE_SECRET_KEY`, `CALENDLY_TOKEN`, `HUBSPOT_TOKEN`, `BREVO_WEBHOOK_TOKEN`,
  `BREVO_API_KEY`, `CONVERSION_HMAC_SECRET`, `META_APP_SECRET`, `META_VERIFY_TOKEN`, `META_PAGE_TOKEN`, y `OCULTO` es `"[oculto]"`
  · **Verifica:** `node --test replica/limpiador.test.mjs` › «C6 · la lista de secretos conocidos es la de RNF-02 y RNF-07»
- **C7** · Dado el limpiador de C1 y una fila de ejemplo `{ resultado: "DETENIDO", causa: "falló con hmac-del-transporte",
  hallazgos: [{ detalle: "webhook-agenda-falso" }], datos: { "base-secreta-ejemplo": 1, nulo: null, vacio: "", numero: 3, bandera: true } }`
  · Cuando se llama `limpiarValor(fila)` · Entonces `JSON.stringify` del resultado no contiene ninguno de los tres
  valores; `causa` es `"falló con [oculto]"`, `hallazgos[0].detalle` es `"[oculto]"`, `datos` tiene la clave
  `[oculto]` con `1`, `nulo` es `null` (no `""`), `vacio` es `""`, `numero` es `3` y `bandera` es `true`; y `fila` es
  igual (`deepStrictEqual`) a una copia tomada antes de la llamada
  · **Verifica:** `node --test replica/limpiador.test.mjs` › «C7 · la fila de datos sale limpia, con null distinto de vacío y sin tocar el original»
- **C8** · Dado `error = new Error("sin acceso con base-secreta-ejemplo", { cause: new TypeError("firma hmac-del-transporte") })`
  · Cuando se llama `limpiarError(error)` · Entonces devuelve un `Error` con `name` `"Error"`, `message`
  `"sin acceso con [oculto]"`, un `stack` que no contiene `base-secreta-ejemplo`, y `cause` con `name` `"TypeError"`
  y `message` `"firma [oculto]"`; `String(resultado)` y `resultado.cause.stack` no contienen ningún valor ficticio
  · **Verifica:** `node --test replica/limpiador.test.mjs` › «C8 · un mensaje de error y su causa salen limpios»
- **C9** · Dado el limpiador de C1 y `protegerConsola(limpiador, { consola, proceso })` con una consola y un proceso
  simulados que guardan todo lo escrito · Cuando se llama `consola.log("token", { clave: "hmac-del-transporte" })`,
  `consola.error(new Error("webhook-agenda-falso"))`, `consola.warn`, `consola.info` y `consola.debug` con
  `"base-secreta-ejemplo"`, `proceso.stdout.write("hmac-del-transporte\n")` y
  `proceso.stderr.write(Buffer.from("base-secreta-ejemplo"))` · Entonces nada de lo guardado contiene ninguno de los
  tres valores y cada una de las siete salidas trae `[oculto]`; tras `restaurar()`, los siete métodos son otra vez los originales
  · **Verifica:** `node --test replica/limpiador.test.mjs` › «C9 · la consola y los flujos de salida pasan por el limpiador»
- **C10** · Dado un proceso hijo (`spawnSync(process.execPath, ["--input-type=module", "-e", <código>])`, con `env`
  = `{ PATH, N8N_HMAC_SECRET: "hmac-del-transporte" }`) cuyo código importa `replica/limpiador.mjs`, crea el limpiador
  con `process.env`, llama `protegerConsola` y después (a) lanza `new Error(process.env.N8N_HMAC_SECRET)` sin capturar,
  (b) deja rechazar una promesa con ese error · Cuando termina cada uno · Entonces en los dos casos `stdout` + `stderr`
  no contienen `hmac-del-transporte`, `stderr` trae `[oculto]` y el código de salida es distinto de 0
  · **Verifica:** `node --test replica/limpiador.test.mjs` › «C10 · un error sin capturar sale limpio»
- **C11** · Dado el limpiador de C1 y un `fetchImpl` simulado que guarda cada llamada y responde `new Response("{}")`
  · Cuando se llama `protegerFetch(limpiador, fetchImpl)` con (a) la URL
  `https://abcdefghijklmnopqrst.supabase.co/storage/v1/object/replica/` + `encodeURIComponent("paso webhook-agenda-falso")`,
  el encabezado `apikey: base-secreta-ejemplo` y un cuerpo `Uint8Array` de 4 bytes; y (b) la URL
  `https://abcdefghijklmnopqrst.supabase.co/rest/v1/replica_corridas` con el cuerpo
  `JSON.stringify({ causa: "hmac-del-transporte" })` · Entonces en (a) la URL guardada no contiene `webhook-agenda-falso`,
  el `apikey` llega igual y el cuerpo llega byte a byte igual; en (b) el cuerpo guardado es
  `{"causa":"[oculto]"}`; y cada llamada devuelve la respuesta de `fetchImpl`
  · **Verifica:** `node --test replica/limpiador.test.mjs` › «C11 · lo que sale por la red hacia el Supabase de pruebas va limpio y con su clave»
- **C12** · Dado el limpiador de C1 más `registrar("valor-registrado-tarde")`, una página simulada cuyo texto es
  `"hola hmac-del-transporte y valor-registrado-tarde"`, `ocultar(valores, reemplazo)` que cambia cada valor por el
  reemplazo en ese texto y `capturar()` que devuelve `Buffer.from(<texto actual>)` · Cuando se llama
  `capturaLimpia({ limpiador, ocultar, capturar, nombre: "03-hmac-del-transporte.png", rotulo: "Paso 3 · base-secreta-ejemplo" })`
  · Entonces `ocultar` se llamó una vez, antes que `capturar`, con `"[oculto]"` y con una lista que incluye
  `hmac-del-transporte` y `valor-registrado-tarde`; `bytes` no contiene ninguno de los dos y sí `[oculto]`; `nombre`
  es `"03-[oculto].png"` y `rotulo` es `"Paso 3 · [oculto]"`
  · **Verifica:** `node --test replica/limpiador.test.mjs` › «C12 · la imagen del paso se toma con los secretos ya ocultos en la pantalla»
- **C13** · Dado lo de C12 pero con `ocultar` que rechaza con `new Error("hmac-del-transporte")` · Cuando se llama
  `capturaLimpia` · Entonces `capturar` no se llamó, `bytes` es `null` y `causa` es exactamente «No se pudieron ocultar
  los secretos en la pantalla: la imagen de este paso no se guardó.», sin ningún valor ficticio
  · **Verifica:** `node --test replica/limpiador.test.mjs` › «C13 · si no se puede ocultar, la imagen no se guarda»
- **C14** · Dado `enviar` simulado que guarda cada `(metodo, parametros)` · Cuando se llama
  `ocultarPorCdp(enviar)(["hmac-del-transporte"], "[oculto]")` · Entonces hubo una sola llamada, con método
  `Runtime.evaluate` y `parametros.expression` de tipo texto; y al evaluar esa `expression` con
  `vm.runInNewContext(expression, { document, NodeFilter: { SHOW_TEXT: 4 } })`, con un `document` simulado donde
  `createTreeWalker(document.body, 4)` entrega con `nextNode()` dos nodos `{ nodeValue }` (`"clave hmac-del-transporte"`
  y `"sin secretos"`) y después `null`, y `querySelectorAll("input, textarea")` devuelve `[{ value: "hmac-del-transporte" }]`,
  quedan `"clave [oculto]"`, `"sin secretos"` y `value` = `"[oculto]"`
  · **Verifica:** `node --test replica/limpiador.test.mjs` › «C14 · por CDP la pantalla cambia cada valor por [oculto] antes de la imagen»
- **C15** · Dado `replica/runner.mjs` del bloque 1 · Cuando se corre `spawnSync(process.execPath, ["replica/runner.mjs",
  "--caso", "hmac-del-transporte", "--etapa", "todo", "--ambiente", "hmac-del-transporte"])` desde la raíz del repo,
  con `env` = `{ PATH, N8N_HMAC_SECRET: "hmac-del-transporte" }` y `timeout` de 30 s · Entonces el código de salida es
  1 (`NO CORRIÓ`, RF-67), `stdout` + `stderr` no contienen `hmac-del-transporte` ni su forma `encodeURIComponent`, y
  traen `[oculto]` al menos una vez
  · **Verifica:** `node --test replica/limpiador.test.mjs` › «C15 · el runner nombra lo que recibió sin mostrar un secreto»
- **C16** · Dado el cambio aplicado · Cuando se busca en `replica/runner.mjs` y en `replica/limpiador.mjs` · Entonces
  `replica/runner.mjs` tiene al menos una línea con `crearLimpiador(`, una con `protegerConsola(`, una con
  `protegerFetch(` y una que asigna `globalThis.fetch`; y cada `import` de `replica/limpiador.mjs` trae un
  especificador que empieza con `node:` (ninguno de `src/` ni de un paquete, RNF-10). Se verifica con Grep porque la
  conexión al arranque no se puede observar sin correr una etapa real
  · **Verifica:** Grep `crearLimpiador\(|protegerConsola\(|protegerFetch\(|globalThis\.fetch\s*=` en
  `replica/runner.mjs` (cuatro patrones, al menos una línea cada uno) y Grep `^\s*import\b` en `replica/limpiador.mjs`
  (cada línea contiene `"node:` o `'node:`)

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura en la base, en el orquestador ni en el portal. `protegerFetch` puede cambiar
  un cuerpo que sale hacia el Supabase de pruebas o hacia `dev` si trae un secreto: es a propósito (falla cerrada); si
  ese cuerpo iba firmado, la firma deja de calzar, la app responde 401 y la etapa se detiene sin escribir. Las pruebas
  usan `fetch`, consola, proceso y CDP simulados, y no abren el `dev` real (RN-32, RNF-04).
- **Riesgo de seguridad:** es un bloque de seguridad; lo que lo rompería es un camino de salida que no pasa por el
  limpiador. Límites conocidos, a mirar por el revisor: un valor partido entre dos `write` seguidos no se reconoce; un
  secreto en otra codificación (base64, JSON con escapes) no se busca; la imagen se protege ocultando los valores en la
  pantalla antes de tomarla, no editando los píxeles, y la `expression` de C14 solo se prueba con un DOM simulado: que
  funcione en Chromium se ve en la primera corrida real en `dev`.
- **Nivel esperado del bloque:** `medio` por la regla `replica/**` (medio, `excepto_tests: true`) que suma el bloque 5;
  sin esa regla, `bajo` (lógica pura y tests). La tanda entera sale `alta` por `factory.config.json` y el `package.json`
  raíz (recepción, §Riesgo). Lo subiría: cualquier archivo fuera de `replica/` o un cambio en `src/lib/firma.ts`.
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
  `docs/replica-autonoma/04-sesiones-y-ultima-tanda.md` línea 51. Si el bloque 1 o el 5 le dan otro nombre, se agrega
  a `SECRETOS_CONOCIDOS` en el bloque de integración.
- **S5** · RF-67 nombra el ambiente (o el caso) que recibió cuando no es válido, así que C15 ve `[oculto]` en la
  salida; si el runner no nombra ninguno de los dos, C15 falla por «sin `[oculto]`» y se revisa contra la prueba de
  RF-67 («un ambiente que no es dev ni production termina en NO CORRIÓ nombrándolo»). Fuente: Spec RF-67.
- **S6** · La firma no se verifica contra `src/lib/firma.ts` en este bloque: para ocultarla basta con su forma
  (`t=…,v1=<hex>`). Fuente: `src/lib/firma.ts` líneas 1 a 4; el issue pide probar las firmas contra ese archivo, lo que
  toca a quien las calcula (#164).

## 7. Preguntas abiertas
- P1 · ¿En qué archivo del bloque 1 se sube la imagen de cada paso (RF-68), para que el bloque de integración la haga
  pasar por `capturaLimpia` con `ocultarPorCdp`? · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-68.md` de esta
  tanda y el código del bloque 1; lo une el bloque 6 (INT-1), sin comportamiento nuevo.

## 8. Fuera de la Spec
- Ocultar `SUPABASE_URL`: el diseño §4.3 pone «URL y clave» del Supabase de pruebas juntas, pero RF-73 solo nombra «la
  clave», y la URL se usa para leer y escribir (y aparece en las pruebas). No entra.
- Un control en el gate que busque secretos en las imágenes ya subidas al bucket: la Spec no lo pide y el job
  `secretos` solo mira el repo (RN-32).

# Spec · bloque 3/6 · navegador a 375 px y filtro de red (tarea 162)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-69 · C1». -->

- **Bloque:** 3/6 · **RF:** RF-69 · **Base:** no

---

<!-- 01-spec-RF-69.md -->
# Spec · tarea 162 · RF-69 · navegador a 375 px con filtro de red

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #162 (tanda B, bloque 3 de 6, no base)
- **Respuestas aplicadas** (issue.md §Respuestas): RF-69 · P1 (el resto del contrato de la pestaña lo agregan las
  tandas C y D), RF-69 · P2 (firma `abrirNavegador({ origen, alEscribir })`, abridor por omisión en INT-1, `foto` sin
  argumento), RF-74 · P1 (la lectura diaria de `production` es de RF-90, #166: se corrige la línea del NO que se la
  daba a RF-74), RF-73 · P1 (la imagen se toma en `replica/etapas.mjs` y se sube en `replica/evidencia.mjs`) y RF-82 ·
  P1 (dominio de réplica `replica.invalid`, usado en los datos de prueba).

## 1. Objetivo
El runner de la réplica necesita un navegador propio: Chromium manejado por CDP, sin dependencias, que mire la landing
con el ancho de un teléfono (375 px) y que por construcción no pueda escribir fuera del ambiente, mandarle nada a Meta ni
reservar en Calendly. Este bloque entrega ese adaptador (`replica/navegador.mjs`) y su prueba con un CDP simulado, y
avisa al runner de cada escritura que deja pasar, para que sepa si ya escribió. Lo usan el runner (bloque 1, por
INT-1) y las etapas de las tandas siguientes. Ninguna persona ni lead real lo ve.

## 2. Contexto (fuentes)
- **Spec RF-69** (§7.2): el ancho del documento nunca supera los 375 px y, si lo supera, queda como hallazgo con la
  pantalla y el ancho. Se bloquea toda escritura hacia un origen que no sea el del ambiente, siempre las llamadas a
  `connect.facebook.net` y `facebook.com` (anotadas como «evento del Pixel intentado») y siempre cualquier `POST` hacia
  `calendly.com`. Sus tres casos de prueba con nombre van en C6, C7 y C8.
- **Spec RF-67** (§7.2): `DETENIDO` = «ya escribió un lead y se cortó», `NO CORRIÓ` = «no escribió nada»; cada espera
  tiene tope. De aquí sale el aviso `alEscribir` (C16).
- **Spec RNF-06** (§4): pensada primero para el teléfono, 375 px. **RNF-10** (§4): el runner no agrega dependencias,
  solo Node 22 y un Chromium controlado por CDP. **RNF-09** (§4): ante cualquier duda, el runner no escribe (falla cerrada).
- **Spec RN-29** (§7.9): el runner nunca reserva una hora en Calendly y nunca llama a Meta; se verifica con
  `replica/navegador.test.mjs` y con la superficie de red del diseño §11.3. **RN-32** (§7.9): las pruebas del runner nunca
  llaman al `dev` real, usan un navegador simulado. **RN-28** (§7.9): en `production` no se escribe.
- **Spec §7.1** («El runner no manda correos ni reserva horas»; «production es de solo lectura»).
- **CLAUDE.md**, innegociables 3 (las pruebas nunca llaman servicios reales) y 1 (ningún dato personal en la URL ni a
  Meta): las anotaciones del filtro y el aviso `alEscribir` no llevan la query ni el cuerpo (la dirección del `iframe`
  de Calendly lleva nombre y email, RF-78).
- **Respuestas del issue** (issue.md §Respuestas): RF-69 · P1, RF-69 · P2, RF-73 · P1, RF-74 · P1, RF-82 · P1 e
  INT-1 · P1 (con `--ambiente production` el runner termina en `NO CORRIÓ` sin abrir el navegador).
- **Diseño (no normativo):** `docs/replica-autonoma/01-diseno-construccion.md` §2 («adaptador de navegador»), §2.1 P2 y
  P6, §6.1 (contrato de la pestaña: `navegar`, `emular(ancho)`, `anchoDocumento`, `foto`; el diseño dice `foto(nombre)`,
  pero la respuesta RF-69 · P2 fija la `foto` base **sin argumento**), §11.1 B-02 y B-06, §11.3 (superficie de red), §13
  (pruebas contra un navegador simulado, en el gate) y §14 L-16 (el `iframe` de Calendly en un navegador sin cabeza).
  Plan: `docs/replica-autonoma/02-plan-construccion-tandas.md` §4, tanda B (línea 113) y tanda F (línea 158: RF-90).
- **Issue #162** (notas): sin dependencias de producción, solo Node 22 y un Chromium por CDP; ninguna prueba del runner
  abre el `dev` real: navegador simulado; el runner no importa nada de la app salvo `src/lib/firma.ts` y los catálogos.
- El mapa no marca ⚠ en RF-69, RF-90, RNF-06, RNF-09, RNF-10, RN-28, RN-29 ni RN-32. **Premisa medida** (FA-48,
  1-ene-2027): la carpeta `replica/` no existe (Glob `replica/**`: sin resultados); `src/lib/pixel.ts:56` carga el Pixel
  desde `https://connect.facebook.net/en_US/fbevents.js`; `esOrigenCalendly` (`src/lib/calendly.ts:24`) acepta
  `calendly.com` y sus subdominios. No hay `CLAUDE.md` de carpeta ni RO que cubran `replica/` (contexto).
- **Lo que otras specs dejan a esta** (Grep `→ #162` en `.fabrica/tareas`, 1-ene-2027), en el SÍ de abajo:
  `01-spec-RF-67.md` línea 74 («quién enciende la marca "ya escribió" al ver el primer `POST /api/lead` → #162 ·
  RF-69»: el aviso `alEscribir`) y `01-spec-RF-74.md` líneas 118-119 («interceptar las peticiones que hace la propia
  página … el Pixel "intentado" → #162 bloque 3 · RF-69»). Las carpetas de #163, #164 y #166 no existen en este checkout
  (Glob sin resultados): sus líneas del NO se apoyan en las respuestas del responsable y en el plan §4.

## 3. Alcance
**SÍ**
- Función pura `decidirPeticion({ metodo, url }, origen)` que dice si una petición del navegador pasa o se bloquea y por
  qué (`pixel`, `calendly_post`, `fuera_del_origen` o `no_reconocida`), sin red ni estado.
- Lectura = `GET`, `HEAD` u `OPTIONS` (sin distinguir mayúsculas); todo otro método es escritura. Una escritura pasa solo
  si su origen (`URL.origin`) es exactamente el del ambiente.
- Meta siempre bloqueado, con cualquier método: el host `connect.facebook.net`, el host `facebook.com` y todo subdominio
  de `facebook.com`.
- `POST` a `calendly.com` o a un subdominio suyo siempre bloqueado; la lectura del `iframe` pasa.
- Falla cerrada: una URL que no se puede leer, una escritura sin `http:`/`https:`, una petición sin método o sin URL, o un
  error al decidir, se bloquea.
- `crearPestana({ cdp, origen, topeMs, alEscribir })`: abre una pestaña en el Chromium que ya conecta el `cdp` dado,
  activa el filtro (dominio `Fetch` de CDP, etapa de la petición) y fija 375 px de ancho en modo móvil **antes** de la
  primera navegación; si alguno de esos pasos falla, no navega. La firma calza con `abrirNavegador({ origen, alEscribir })`
  de RF-67 (respuesta RF-69 · P2).
- El filtro cubre también los `iframe` de otro origen y los workers: cada destino adjunto (auto-adjuntar de CDP, modo
  plano) recibe el mismo filtro antes de seguir corriendo; el que no se puede filtrar queda detenido y se suelta.
- Cada petición bloqueada se corta (`Fetch.failRequest`) y queda anotada con motivo, método, origen y ruta, sin query y
  sin cuerpo. Las de Meta quedan además en la lista del Pixel con estado `intentado` y el evento de su parámetro `ev`, si
  lo trae.
- Aviso de escritura (lo que RF-67 deja a RF-69): por cada **escritura** que el filtro deja pasar (en el origen del
  ambiente), la pestaña llama a `alEscribir({ metodo, origen, ruta })` (sin query ni cuerpo) y espera su promesa antes de
  `Fetch.continueRequest`. Si `alEscribir` lanza o rechaza, esa petición se corta y se anota con `no_reconocida` (falla
  cerrada, RNF-09). Las lecturas no avisan. Sin `alEscribir`, la escritura en el origen pasa sin aviso.
- `revisarAncho(pantalla)`: mide el ancho del documento; si pasa de 375 px deja un hallazgo con la pantalla y el ancho.
- `navegar(url)` con tope de espera; `foto()` **sin argumento** devuelve la imagen de la pantalla (PNG); `cerrar()`
  cierra la pestaña (respuesta RF-69 · P2).
- La pestaña es un objeto al que las tandas C y D suman métodos en este mismo archivo sin cambiar los de este bloque
  (respuesta RF-69 · P1).
- `conectarCdp({ url, WebSocketImpl })`: el transporte CDP sobre el `WebSocket` de Node 22 (sin paquete), con ids,
  sesiones y eventos.
- `lanzarChromium({ ruta, topeMs, spawnImpl })`: arranca Chromium sin cabeza con su puerto de depuración y una carpeta de
  perfil temporal, lee la dirección `ws://` de su salida y la entrega; `cerrar()` lo termina.
- `replica/navegador.test.mjs` con el runner de pruebas de Node, un CDP, un `WebSocket` y un `spawn` simulados.

**NO**
- La línea de comandos, los tres resultados, `replica/package.json`, el `Dockerfile` con Chromium y el punto inyectable
  `correr({ argv, abrirNavegador, fetchImpl, reloj, cargarEtapa })`: RF-67, bloque 1 de esta tanda (→ #162 · RF-67 ·
  Spec §7.2; respuesta RF-69 · P2).
- El abridor por omisión `crearAbridor` (unir `lanzarChromium` + `conectarCdp` + `crearPestana` con el origen del
  perfil y pasar la marca del runner como `alEscribir`), la orden `enviar(metodo, params)` de la pestaña y envolver
  `foto()` con `capturaLimpia` y su rótulo: bloque de integración (→ #162 · INT-1 · Spec §7.2; respuestas RF-69 · P2 y
  RF-73 · P1).
- Numerar, rotular y subir cada imagen al bucket `replica` (`replica/etapas.mjs` la toma y `replica/evidencia.mjs` la
  sube): RF-68, bloque 1 (→ #162 · RF-68 · Spec §7.2; respuesta RF-73 · P1). Aquí solo se captura.
- Las diez barreras (B-01 a B-10), incluida B-06 sobre la escritura que la etapa describe y B-04, que rechaza toda
  escritura en `production`: RF-74, bloque 2 (→ #162 · RF-74 · Spec §7.2, RN-28; respuesta RF-74 · P1).
- La lectura diaria de `production` (`GET /` y `GET /api/salud`, RN-28): es de RF-90 (→ #166 · Spec §7.7 RF-90;
  respuesta RF-74 · P1; plan §4 tanda F, línea 158). Con `--ambiente production` el runner termina en `NO CORRIÓ` sin
  abrir este navegador (→ #162 · INT-1 · Spec §7.9 RN-28; respuesta INT-1 · P1).
- Pasar las anotaciones, errores e imágenes por el limpiador de secretos: RF-73, bloque 4 (→ #162 · RF-73 · Spec §7.2).
- Leer el origen del ambiente desde `replica/ambientes.json`: RF-82, bloque 5 (→ #162 · RF-82 · Spec §7.4). Aquí el
  origen llega por parámetro.
- El resto del contrato de la pestaña del diseño §6.1 (`clic`, `escribir`, `marcar`, `textoDe`, `focoEn`, `iframe`,
  `bloquear` y `pedir`, este último pasando por `antesDeEscribir` con `desde: "fuera_de_pantalla"`): lo agregan a
  `crearPestana` en `replica/navegador.mjs` las tandas C (→ #163 · Spec §7.3 RF-75 a RF-77) y D (→ #164 · Spec §7.3
  RF-78 a RF-80) (respuesta RF-69 · P1).
- Decidir qué evento del Pixel tocaba según las cookies y compararlo con la ficha (K7), y comparar el ancho y el foco
  (K9): RF-75 (→ #163 · Spec §7.3) y RF-86 (→ #165 · Spec §7.6).
- Que el filtro consulte a la guardia de las barreras antes de dejar pasar una escritura de la propia página: aquí solo
  avisa con `alEscribir` (Fuera de la Spec).
- Importar `src/lib/calendly.ts` u otro archivo de la app: el runner solo importa `src/lib/firma.ts` y los catálogos
  (issue #162); la regla de subdominios de Calendly se escribe dentro de `replica/navegador.mjs`.
- Cortar WebSocket, EventSource o WebRTC de la página (no pasan por el dominio `Fetch`): Fuera de la Spec.
- Tocar `src/` (incluido `src/lib/pixel.ts`), `package.json`, `factory.config.json`, `replica/runner.mjs` o cualquier
  archivo fuera de §4.
- Dependencias nuevas (ni `puppeteer`, ni `playwright`, ni `ws`, ni `chrome-remote-interface`: RNF-10).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `replica/navegador.mjs` | crear | `ANCHO_MOVIL`, `decidirPeticion`, `crearPestana` (con `alEscribir`), `conectarCdp`, `lanzarChromium`; solo módulos `node:` |
| `replica/navegador.test.mjs` | crear | pruebas C1 a C16 con `node:test`, CDP, `WebSocket` y `spawn` simulados |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 162`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

Datos inventados de todos los casos: origen del ambiente `https://dev.ejemplo.test`; lead `Réplica Prueba`,
`replica-prueba@replica.invalid` (dominio de réplica de la respuesta RF-82 · P1). Ninguna prueba lanza un Chromium, abre
un socket ni llama a la red (RN-32). Cada prueba se corre con
`node --test --test-name-pattern="<Cn> ·" replica/navegador.test.mjs` y el nombre de la prueba empieza con su `Cn ·`.

**Decisión pura** (`decidirPeticion(peticion, "https://dev.ejemplo.test")`, que devuelve `{ permitir, motivo }`):
- **C1** · Dado el origen `https://dev.ejemplo.test` · Cuando se decide cada petición · Entonces
  `GET https://dev.ejemplo.test/empezar`, `POST https://dev.ejemplo.test/api/lead`,
  `GET https://calendly.com/iapro/diagnostico?name=Réplica` y `GET https://www.youtube.com/embed/x` dan
  `{ permitir: true, motivo: null }`; `POST https://otro.ejemplo.test/api/lead`, `post https://otro.ejemplo.test/x`,
  `PUT https://sub.dev.ejemplo.test/x`, `PATCH http://dev.ejemplo.test/api/lead` (otro esquema),
  `POST https://dev.ejemplo.test:8443/api/lead` (otro puerto) y `DELETE https://dev.ejemplo.test.otro.test/x` dan
  `{ permitir: false, motivo: "fuera_del_origen" }`.
  · **Verifica:** `replica/navegador.test.mjs` › «C1 · solo escribe en el origen exacto del ambiente»
- **C2** · Dado el mismo origen · Cuando se decide cada petición · Entonces
  `GET https://connect.facebook.net/en_US/fbevents.js`, `GET https://www.facebook.com/tr/?id=1&ev=PageView`,
  `GET https://facebook.com/` y `POST https://www.facebook.com/tr/` dan `{ permitir: false, motivo: "pixel" }`, y
  `GET https://notfacebook.com/` y `GET https://facebook.com.ejemplo.test/` dan `{ permitir: true, motivo: null }`.
  · **Verifica:** `replica/navegador.test.mjs` › «C2 · Meta se bloquea siempre y solo Meta»
- **C3** · Dado el mismo origen · Cuando se decide cada petición · Entonces `POST https://calendly.com/api/booking/invitees`
  y `POST https://api.calendly.com/scheduled_events` dan `{ permitir: false, motivo: "calendly_post" }`, y
  `GET https://assets.calendly.com/assets/external/widget.js` da `{ permitir: true, motivo: null }`.
  · **Verifica:** `replica/navegador.test.mjs` › «C3 · todo POST a calendly.com se bloquea»
- **C4** · Dado el mismo origen · Cuando se decide `{ metodo: "POST", url: "no-es-una-url" }`,
  `{ metodo: "POST", url: "data:text/plain,hola" }`, `{ url: "https://dev.ejemplo.test/api/lead" }` (sin método) y
  `{ metodo: "GET" }` (sin URL) · Entonces las cuatro dan `{ permitir: false, motivo: "no_reconocida" }` y ninguna lanza.
  · **Verifica:** `replica/navegador.test.mjs` › «C4 · lo que no se puede leer se bloquea»

**La pestaña** (`crearPestana({ cdp, origen: "https://dev.ejemplo.test", topeMs: 50 })`, sin `alEscribir` salvo en C16,
con un CDP simulado `{ send(metodo, params, sessionId), on(evento, fn) }` que guarda cada orden en orden, responde
`Target.createTarget` con `{ targetId: "T-1" }` y `Target.attachToTarget` con `{ sessionId: "S-pagina" }`, y deja emitir
eventos con su `sessionId`):
- **C5** · Dado el CDP simulado respondiendo bien · Cuando se crea la pestaña y se llama `navegar("https://dev.ejemplo.test/empezar")`
  (con `Page.loadEventFired` emitido después) · Entonces, con `sessionId: "S-pagina"`, antes del primer `Page.navigate`
  ya se enviaron y respondieron `Fetch.enable` con `patterns: [{ urlPattern: "*", requestStage: "Request" }]`,
  `Emulation.setDeviceMetricsOverride` con `width: 375` y `mobile: true`, y `Target.setAutoAttach` con
  `autoAttach: true`, `waitForDebuggerOnStart: true` y `flatten: true`; `ANCHO_MOVIL` vale `375`; y `navegar` resuelve.
  · **Verifica:** `replica/navegador.test.mjs` › «C5 · el filtro y los 375 px están puestos antes de navegar»
- **C6** · Dada la pestaña creada · Cuando el CDP emite `Fetch.requestPaused` (sesión `S-pagina`, `requestId: "R-1"`) con
  `POST https://otro.ejemplo.test/api/lead?utm_source=ig_bio` y `postData` `{"email":"replica-prueba@replica.invalid"}`,
  y después `R-2` con `POST https://dev.ejemplo.test/api/lead` · Entonces para `R-1` se envía
  `Fetch.failRequest` con `{ requestId: "R-1", errorReason: "BlockedByClient" }` y nunca `Fetch.continueRequest`; para
  `R-2` se envía `Fetch.continueRequest` con `{ requestId: "R-2" }`; `anotaciones()` es exactamente
  `[{ motivo: "fuera_del_origen", metodo: "POST", origen: "https://otro.ejemplo.test", ruta: "/api/lead" }]`; y
  `JSON.stringify(anotaciones())` no contiene `utm_source` ni `replica-prueba`.
  · **Verifica:** `replica/navegador.test.mjs` › «C6 · bloquea y anota la escritura fuera del origen»
- **C7** · Dada la pestaña creada · Cuando el CDP emite `Fetch.requestPaused` con
  `GET https://connect.facebook.net/en_US/fbevents.js` (`R-3`) y con `GET https://www.facebook.com/tr/?id=1&ev=PageView` (`R-4`)
  · Entonces `R-3` y `R-4` reciben `Fetch.failRequest` y ninguna orden `Fetch.continueRequest` lleva esos ids; `pixel()` es
  exactamente `[{ evento: null, estado: "intentado", origen: "https://connect.facebook.net", ruta: "/en_US/fbevents.js" },
  { evento: "PageView", estado: "intentado", origen: "https://www.facebook.com", ruta: "/tr/" }]`; las dos quedan
  también en `anotaciones()` con `motivo: "pixel"`; y `JSON.stringify(pixel())` no contiene `enviado`.
  · **Verifica:** `replica/navegador.test.mjs` › «C7 · el Pixel queda intentado, nunca enviado»
- **C8** · Dada la pestaña creada · Cuando el CDP emite `Target.attachedToTarget` (sesión `S-pagina`) con
  `sessionId: "S-iframe"`, `targetInfo: { type: "iframe", url: "https://calendly.com/iapro/diagnostico" }` y
  `waitingForDebugger: true`, y después `Fetch.requestPaused` en la sesión `S-iframe` con
  `POST https://calendly.com/api/booking/invitees` (`R-5`) y con `GET https://calendly.com/iapro/diagnostico` (`R-6`) ·
  Entonces, con `sessionId: "S-iframe"`, se envían `Fetch.enable` (los mismos `patterns` de C5) y `Target.setAutoAttach`
  antes de `Runtime.runIfWaitingForDebugger`; `R-5` recibe `Fetch.failRequest` con `sessionId: "S-iframe"` y queda en
  `anotaciones()` con `motivo: "calendly_post"`, `origen: "https://calendly.com"` y `ruta: "/api/booking/invitees"`;
  `R-6` recibe `Fetch.continueRequest`. Con `targetInfo.type: "worker"` en vez de `"iframe"` el resultado es el mismo.
  · **Verifica:** `replica/navegador.test.mjs` › «C8 · ningún POST llega a calendly.com»
- **C9** · Dado, uno por caso, el CDP simulado respondiendo con error a `Fetch.enable`, a
  `Emulation.setDeviceMetricsOverride` o a `Target.setAutoAttach`, y un `origen` `"no-es-un-origen"` · Cuando se llama
  `crearPestana` y después `navegar("https://dev.ejemplo.test/empezar")` · Entonces `crearPestana` rechaza con un
  `Error` y ninguna orden `Page.navigate` se envía; con el origen inválido tampoco se envía `Target.createTarget`.
  · **Verifica:** `replica/navegador.test.mjs` › «C9 · sin filtro o sin 375 px no navega»
- **C10** · Dada la pestaña creada · Cuando el CDP emite `Fetch.requestPaused` (`R-7`) sin `request.url`, y después un
  destino adjunto cuyo `Fetch.enable` responde con error · Entonces `R-7` recibe `Fetch.failRequest` y queda anotada con
  `motivo: "no_reconocida"`; al destino adjunto no se le envía `Runtime.runIfWaitingForDebugger` (queda detenido) y se
  envía `Target.detachFromTarget` con su `sessionId`.
  · **Verifica:** `replica/navegador.test.mjs` › «C10 · una petición o un destino que no se puede filtrar no corre»
- **C11** · Dada la pestaña creada y el CDP simulado respondiendo `Runtime.evaluate` con `{ result: { value: 412 } }` ·
  Cuando se llama `revisarAncho("/empezar · contacto")` · Entonces devuelve
  `{ pantalla: "/empezar · contacto", ancho: 412, maximo: 375 }` y `hallazgos()` trae ese mismo objeto una vez; con
  `value: 375`, y con `value: 360`, devuelve `null` y `hallazgos()` no suma nada.
  · **Verifica:** `replica/navegador.test.mjs` › «C11 · más de 375 px queda como hallazgo con la pantalla y el ancho»
- **C12** · Dada la pestaña creada con `topeMs: 50` y un CDP simulado que nunca emite `Page.loadEventFired` · Cuando se
  llama `navegar("https://dev.ejemplo.test/empezar?utm_source=ig_bio")` · Entonces rechaza, a más tardar en 1 segundo,
  con un `Error` cuyo mensaje contiene `/empezar` y no contiene `utm_source`.
  · **Verifica:** `replica/navegador.test.mjs` › «C12 · una página que no carga corta en su tope»
- **C13** · Dada la pestaña creada y el CDP simulado respondiendo `Page.captureScreenshot` con
  `{ data: Buffer.from("png-ficticio").toString("base64") }` · Cuando se llama `foto()` **sin argumento** y después
  `cerrar()` · Entonces `Page.captureScreenshot` se envió con `format: "png"` en la sesión `S-pagina`, `foto()` resuelve
  un `Buffer` igual a `Buffer.from("png-ficticio")`, `foto.length` es `0`, y `cerrar()` envía `Target.closeTarget` con
  `{ targetId: "T-1" }`.
  · **Respuesta:** issue.md §Respuestas RF-69 · P2 («La `foto` base no lleva argumento»)
  · **Verifica:** `replica/navegador.test.mjs` › «C13 · la foto es la imagen de la pantalla y cerrar cierra la pestaña»

**Transporte y arranque:**
- **C14** · Dada una clase `WebSocket` simulada (se abre sola, guarda lo enviado y deja emitir mensajes) · Cuando se llama
  `conectarCdp({ url: "ws://127.0.0.1:9222/devtools/browser/x", WebSocketImpl })` y después
  `send("Page.navigate", { url: "https://dev.ejemplo.test/" }, "S-pagina")` dos veces · Entonces se envían los JSON
  `{ id: 1, method: "Page.navigate", params: {…}, sessionId: "S-pagina" }` y `{ id: 2, … }`; el mensaje
  `{ id: 1, result: { frameId: "F" } }` resuelve el primero con `{ frameId: "F" }`; `{ id: 2, error: { message: "x" } }`
  rechaza el segundo; un mensaje `{ method: "Fetch.requestPaused", params: { requestId: "R-1" }, sessionId: "S-pagina" }`
  llega a cada función registrada con `on("Fetch.requestPaused", fn)` como `fn({ requestId: "R-1" }, "S-pagina")`; y un
  `send` pendiente cuando el socket se cierra rechaza.
  · **Verifica:** `replica/navegador.test.mjs` › «C14 · el transporte CDP empareja respuestas, errores y eventos»
- **C15** · Dado un `spawnImpl` simulado que devuelve un proceso con `stderr` emisor y `kill` espía · Cuando se llama
  `lanzarChromium({ ruta: "/ruta/ficticia/chromium", topeMs: 50, spawnImpl })` y el `stderr` emite
  `DevTools listening on ws://127.0.0.1:9222/devtools/browser/abc\n` · Entonces `spawnImpl` recibió
  `"/ruta/ficticia/chromium"` y una lista de argumentos que trae `--headless=new`, `--remote-debugging-port=0` y uno que
  empieza con `--user-data-dir=`; resuelve `wsUrl` igual a `ws://127.0.0.1:9222/devtools/browser/abc`; y su `cerrar()`
  llama a `kill`. Con un proceso que termina antes de esa línea, y con uno que no la escribe en 50 ms, rechaza con un
  `Error`, y en el segundo caso llama a `kill`.
  · **Verifica:** `replica/navegador.test.mjs` › «C15 · lanzar Chromium entrega su dirección o corta en el tope»

**El aviso de escritura** (lo que RF-67 deja a RF-69):
- **C16** · Dada la pestaña creada con `alEscribir` = una función espía que guarda lo recibido y devuelve una promesa que
  la prueba resuelve a mano · Cuando el CDP emite `Fetch.requestPaused` con (a) `R-8` `POST https://dev.ejemplo.test/api/lead?utm_source=ig_bio`
  y `postData` `{"email":"replica-prueba@replica.invalid"}`; (b) `R-9` `GET https://dev.ejemplo.test/empezar`; (c) `R-10`
  `POST https://otro.ejemplo.test/api/lead`; y, en otra pestaña cuyo `alEscribir` rechaza con `new Error("x")`, (d) `R-11`
  `POST https://dev.ejemplo.test/api/lead` · Entonces (a) `alEscribir` se llamó exactamente una vez, con
  `{ metodo: "POST", origen: "https://dev.ejemplo.test", ruta: "/api/lead" }`, y mientras su promesa no se resuelve no hay
  ninguna orden para `R-8`; al resolverla, `R-8` recibe `Fetch.continueRequest` con `{ requestId: "R-8" }`, y
  `JSON.stringify` de lo recibido por `alEscribir` no contiene `utm_source` ni `replica-prueba`; (b) `R-9` recibe
  `Fetch.continueRequest` y `alEscribir` no suma llamadas; (c) `R-10` recibe `Fetch.failRequest` y `alEscribir` no suma
  llamadas; (d) `R-11` recibe `Fetch.failRequest`, ninguna `Fetch.continueRequest` lleva ese id y `anotaciones()` trae
  `{ motivo: "no_reconocida", metodo: "POST", origen: "https://dev.ejemplo.test", ruta: "/api/lead" }`.
  · **Respuesta:** issue.md §Respuestas RF-69 · P2 (`abrirNavegador({ origen, alEscribir })`)
  · **Verifica:** `replica/navegador.test.mjs` › «C16 · cada escritura que pasa avisa antes de seguir»
- **C17** · Dado el cambio aplicado · Cuando se corren, desde la raíz,
  `grep -oE "from ['\"][^'\"]+['\"]" replica/navegador.mjs | grep -v "['\"]node:"`,
  `grep -cE "require\(|import\(" replica/navegador.mjs`,
  `grep -cE "node:child_process|node:net|node:http|fetch\(|new WebSocket\(" replica/navegador.test.mjs` y
  `node --test replica/navegador.test.mjs` · Entonces el primero no imprime nada (solo módulos `node:`, RNF-10), el
  segundo y el tercero imprimen `0` (el módulo no carga nada a mano y la prueba no lanza procesos ni abre red, RN-32) y el
  cuarto termina con código 0.
  · **Verifica:** los cuatro comandos y su salida

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno en este bloque: no escribe en ninguna base, CRM, agenda ni orquestador, y sus pruebas no
  abren red. Su papel es justo el contrario: impedir escrituras (RN-28, RN-29). Un filtro con un hueco dejaría al runner
  escribir fuera de `dev` o mandar algo a Meta; por eso C4, C9, C10 y C16 (d) fijan la falla cerrada. Un `alEscribir`
  que no se llamara dejaría al runner decir `NO CORRIÓ` con `dev` ya tocado: C16 (a) lo fija.
- **Riesgo de seguridad:** lo que el gate no puede probar es la conducta de un Chromium real (que el dominio `Fetch`
  intercepte en los `iframe` de otro proceso y en los workers, y que la foto salga completa, diseño §14 L-16). Se mide en
  la primera corrida real sobre `dev`, en la última tanda. Las anotaciones y el aviso no guardan la query ni el cuerpo:
  la dirección del `iframe` de Calendly lleva nombre y email (RF-78).
- **Nivel esperado:** los dos archivos son **bajo** por el contrato de hoy; `replica/navegador.mjs` puede pasar las 400
  líneas (`frenos.limite_lineas_riesgo`) y subir a **medio**, y el bloque 5 de esta tanda suma la regla `replica/**`
  (medio, `excepto_tests: true`), así que en el PR de la tanda sale **medio**. El revisor-riesgo puede sostenerlo en
  medio por juicio: el gate no verifica el filtro contra un Chromium real. **La tanda sale alta** por
  `factory.config.json` y `package.json` (bloque 5) y `replica/Dockerfile` (bloque 1).
- **S1** · «Escritura» = todo método que no sea `GET`, `HEAD` ni `OPTIONS` (Spec RF-69 «toda escritura»; diseño §11.3 separa
  lectura de escritura; `01-spec-RF-74.md` B-06 usa la misma definición). Una lectura hacia otro origen pasa (diseño §11.3:
  el `iframe` de Calendly se lee).
- **S2** · «Origen del ambiente» = `URL.origin` exacto (esquema, host y puerto): un subdominio o un puerto distinto es otro
  origen (diseño §11.1 B-02: «exactamente el del perfil»).
- **S3** · `facebook.com` incluye sus subdominios (el Pixel envía a `www.facebook.com/tr/`); `connect.facebook.net` es ese
  host exacto; `calendly.com` incluye sus subdominios, la misma regla de `esOrigenCalendly` (`src/lib/calendly.ts:24`),
  reescrita en `replica/` porque el runner no importa ese archivo (issue #162).
- **S4** · Con el script del Pixel bloqueado, los eventos de la app quedan en la cola de `fbq` y no salen a la red: la
  pestaña anota el intento de carga (`evento: null`) y, si alguna vez sale una llamada a `/tr/`, el evento de su `ev`.
  Saber qué evento tocaba según las cookies es de la etapa `entrada` (RF-75, #163).
- **S5** · Los topes (`topeMs`) llegan por parámetro: los números de la cota (12 min) y del tope del servicio (20 min) los
  fija el runner (RF-67, bloque 1). Este bloque solo garantiza que cada espera corta.
- **S6** · Node 22 trae `WebSocket` global (`.nvmrc`); `conectarCdp` lo usa por omisión y lo recibe inyectado en la prueba.
- **S7** · La pestaña recibe un `cdp` ya conectado al navegador (no a una pestaña), crea su destino con
  `Target.createTarget` y trabaja en modo plano (`flatten`) con el `sessionId` de `Target.attachToTarget`: así un solo
  transporte sirve a la pestaña, a sus `iframe` y a sus workers (C5, C8).
- **S8** · La dirección de `production` no aparece en este archivo: el origen llega por parámetro (RN-28, grep de la Spec
  §7.9). Con `--ambiente production` el runner no abre este navegador (respuesta INT-1 · P1).
- **S9** · `alEscribir` se llama solo con escrituras que el filtro deja pasar y no decide nada: encender la marca «ya
  escribió» (RF-67) es de quien lo pasa, el runner por INT-1 · fuente: `01-spec-RF-67.md` línea 74 y respuesta RF-69 · P2.
  Si `alEscribir` falla, la petición se corta porque una escritura sin aviso haría que el runner informe «no escribió
  nada» con el ambiente tocado (RNF-09, RF-67).
- **S10** · Los comandos de C17 no se corrieron al escribir esta spec: los archivos no existen y esta sesión no tiene
  terminal. Los corre el auditor sobre el cambio.

## 7. Preguntas abiertas
- P1 · `01-spec-INT-1.md` (versión anterior a las respuestas) agrega `alEscribir` a `crearPestana` en su propio SÍ;
  esta spec lo trae ahora en el bloque 3 porque `01-spec-RF-67.md` línea 74 se lo deja a RF-69. Al rehacer INT-1, esa
  spec solo lo pasa desde `crearAbridor` y no lo vuelve a crear · **Bloquea:** no · **Se resuelve con:** la spec de
  INT-1 rehecha (se escribe después de esta, skill `spec-factory` §Tanda).

## 8. Fuera de la Spec
- Cortar WebSocket, EventSource y WebRTC que abra la página: no pasan por el dominio `Fetch` de CDP y RF-69 no los nombra.
  La landing de hoy no los usa.
- Que el filtro consulte a la guardia de las barreras antes de dejar pasar una escritura de la propia página: la Spec
  no lo pide (RF-69 bloquea lo de fuera del origen; RF-74 juzga la escritura que la etapa describe).
- El alto de la ventana emulada (la Spec fija solo el ancho): lo elige el constructor.

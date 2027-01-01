# Spec · tarea 162 · bloque 6 · INT-1 · integración de la tanda B (runner, barreras, navegador, limpiador y kit)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #162 (tanda B, bloque 6 de 6, integración)
- **Respuestas:** la sección «## Respuestas» del issue está vacía: no hay respuestas que aplicar.

## 1. Objetivo
Los bloques 1 a 5 dejan por separado la línea de comandos y la cadena de etapas (RF-67, RF-68), la guardia de las diez
barreras (RF-74), el navegador a 375 px con su filtro (RF-69), el limpiador (RF-73) y el kit con `ambientes.json`
(RF-82). Este bloque los une dentro de `replica/runner.mjs` y lo prueba con una corrida simulada de punta a punta, para
que quien lea el resultado (la sesión asistida y Sergio) pueda confiar en que `DETENIDO` y `NO CORRIÓ` dicen de verdad
si `dev` quedó tocado. No agrega comportamiento: conecta lo que las specs hermanas dejaron a INT-1.

## 2. Contexto (fuentes)
- **Specs de la tanda** (cada criterio cita los que une), en esta misma carpeta: `01-spec-RF-67.md` y `01-spec-RF-68.md`
  (bloque 1, base), `01-spec-RF-74.md` (bloque 2), `01-spec-RF-69.md` (bloque 3), `01-spec-RF-73.md` (bloque 4) y
  `01-spec-RF-82.md` (bloque 5).
- **Lo que las hermanas dejan a INT-1** (Grep `→ #162` y «INT-1» en esas specs, medido el 1-ene-2027):
  - RF-74 §3 NO: llamar a la guardia desde el runner y desde las etapas (`arrancar` antes de abrir el navegador y
    `antesDeEscribir` en cada etapa). RF-74 §6: si el bloque 5 da otra forma a `perfiles`, INT-1 la une sin reescribir
    las barreras. RF-74 P1: qué se hace con las lecturas de `production` (RN-28).
  - RF-73 §3 NO y P1: usar `capturaLimpia` con `ocultarPorCdp` en la imagen de cada paso de la cadena.
  - RF-68 §3 NO: barreras, filtro y 375 px, limpiador sobre imágenes, notas y causas, y lector del kit «se unen con
    esta cadena en INT-1»; RF-68 §6: «INT-1 lo aplica sobre el resultado de la cadena»; RF-68 P1: que el runner llame a
    `correrCadena` con la pestaña, el `email`, la `corrida` y la configuración del Supabase de pruebas.
  - RF-69 §3 NO y P2: unir `lanzarChromium` + `conectarCdp` + `crearPestana` en el runner (el bloque 1 solo deja la
    apertura inyectable, RF-67 §4), con el origen leído de `ambientes.json`.
  - RF-67 §3 NO: «quién enciende la marca "ya escribió" al ver el primer `POST /api/lead`» se mandó a RF-69, y el SÍ de
    RF-69 no lo trae: sin dueño en la tanda, lo toma INT-1 (DF-063). RF-67 §6: si el `Dockerfile` necesita un archivo
    de `src/`, lo revisa INT-1.
- **Spec §7.2:** RF-67 (tres resultados: `DETENIDO` «ya escribió un lead y se cortó», `NO CORRIÓ` «no escribió
  nada»), RF-68 (la cadena se detiene «nombrando etapa y paso»), RF-69, RF-73 y RF-74 («Una barrera que falla antes del
  primer `POST /api/lead` deja `NO CORRIÓ` y nada escrito; después, `DETENIDO` y ninguna escritura más»; barreras «antes
  de cada escritura»). **§7.4:** RF-82 («el kit se valida antes de abrir el navegador»).
- **Spec §7.9:** RN-28 (`production` solo lectura; su criterio: «`grep` de la dirección de `production` en `replica/`
  solo aparece en lecturas»), RN-29 (nunca reserva en Calendly, nunca entrega un correo, nunca llama a Meta), RN-30
  (marca del lead; «sin esa marca no se crea ni se retoma un lead»), RN-32 (ningún secreto en ninguna salida; navegador
  y Supabase simulados). **§7.1**, filas «`production` es de solo lectura» y «El runner no manda correos ni reserva
  horas». **§4:** RNF-09 (falla cerrada) y RNF-10 (sin dependencias).
- Diseño (no normativo; manda la Spec): `docs/replica-autonoma/01-diseno-construccion.md` §5.3 (`DETENIDO` = el
  ambiente quedó tocado), §7.2 (el email del recorrido «se genera: `<caso>-<fecha>@` del dominio de réplica»), §11.3,
  §16.1 (ejemplo `RESULTADO: ETAPA LISTA — todo — diagnostico-califica-agenda-20261230@<dominio de réplica>`) y D12.
- `CLAUDE.md`, innegociables 2 y 3. Skill `spec-factory` §Tanda (cuatro clases). Skill `stack-app` §Pantalla y
  servidor (la app no tiene sesión ni roles) y fila «Réplica autónoma» (`replica/` fuera de `src/`).
- Mapa sin ⚠ para RF-67, RF-68, RF-69, RF-73, RF-74, RF-82, RN-28, RN-29, RN-30 ni RN-32. **Premisa medida** (FA-48,
  1-ene-2027): `replica/` no existe todavía (Glob `replica/**` vacío): los cinco bloques se construyen antes que este.
  No hay `CLAUDE.md` de carpeta ni RO para `replica/`.

## 3. Alcance
**SÍ** (todo en `replica/runner.mjs` salvo donde se dice otro archivo)
- `correr` recibe, además de lo que fija RF-67, `env`, `cargarEtapa` (RF-68), `ambientes` (por omisión, el contenido
  de `replica/ambientes.json`), `corrida` (por omisión `<caso>-<milisegundos del reloj>`) y `ahora`, y devuelve
  `{ resultado, codigo, resumen, cadena }`, donde `cadena` es lo que devolvió `correrCadena`, pasado por
  `limpiarValor` de un limpiador creado con ese `env` (RF-73). El resumen también sale limpio.
- Orden antes de abrir el navegador: argumentos (RF-67) → `cargarKit` (RF-82) → `crearGuardia({ ambiente, perfiles:
  Object.values(ambientes), env, fetchImpl })` y `arrancar(lead)` (RF-74). Si `arrancar` falla: `NO CORRIÓ` (1), sin
  abrir el navegador.
- El resumen nombra siempre la etapa y el paso donde la corrida se detuvo y, si la detuvo una barrera, su id, su nombre y
  su causa.
- El `lead` de `arrancar` y de la cadena: `{ email, nombre }`, con `nombre` = `kit.recorrido.contacto.nombre` y `email` =
  el de `--email` o, sin él, `<caso>-<AAAAMMDD>@<marca del perfil>` con la fecha de `ahora` en hora de Chile
  (`America/Santiago`). La cadena lo recibe en `contexto.lead`; `email` (retomar) solo le llega con `--email` (RF-68).
- `crearAbridor({ spawnImpl, WebSocketImpl, ruta = "/usr/bin/chromium", topeMs })` devuelve el `abrirNavegador` por
  omisión: `lanzarChromium` → `conectarCdp` con su `wsUrl` → `crearPestana({ cdp, origen, topeMs, alEscribir })`, con
  `origen` = `direccion` del perfil del ambiente. La pestaña que entrega cierra también Chromium; si `crearPestana`
  falla, termina Chromium y rechaza.
- `replica/navegador.mjs`: `crearPestana` acepta `alEscribir(peticion)`, que se llama por cada escritura que el filtro
  deja pasar (antes de `Fetch.continueRequest`), y la pestaña expone `enviar(metodo, params)`, que manda una orden CDP
  en su sesión.
- La pestaña que recibe la cadena toma la imagen de cada paso con `capturaLimpia({ limpiador, ocultar:
  ocultarPorCdp(pestana.enviar), capturar: () => pestana.foto(), nombre, rotulo })` (RF-73). Sin `bytes`, ese paso no
  sube imagen y su causa queda en `notas` junto con el rótulo; la cadena sigue.
- `replica/etapas.mjs`: `correrCadena` acepta `autorizar(escritura)` opcional. Con él, `contexto.antesDeEscribir(escritura)`
  espera `autorizar` y, si da `ok: false`, rechaza y la cadena se detiene en esa etapa y paso, aunque la etapa atrape el
  rechazo. Cada subida de imagen pide antes `autorizar({ metodo: "POST", url: <url exacta de la subida>, desde:
  "supabase" })` (`replica/evidencia.mjs`, `guardarFoto`); si falla, no sube y la cadena se detiene. El runner pasa
  `guardia.antesDeEscribir` como `autorizar`, `fetchImpl` envuelto con `protegerFetch` y la configuración
  `{ url: env.SUPABASE_URL, clave: env.SUPABASE_SECRET_KEY }`.
- Cada etapa corre con el tope de su cota de `ETAPAS` (RF-67 · C9 sobre el registro de RF-68).
- Marca «ya escribió» (RF-67): la encienden una escritura hacia la app que la guardia autorizó (`desde` `pantalla` o
  `fuera_de_pantalla`) y cualquier escritura que el filtro del navegador dejó pasar (`alEscribir`).
- Resultado, en este orden: (1) si la cadena no terminó o la guardia quedó con una falla, y la marca está encendida,
  `DETENIDO` (3); (2) si no, y la guardia quedó con una falla, `NO CORRIÓ` (1), aunque la cadena haya terminado; (3) si
  no, y la cadena no terminó, el resultado de la cadena (RF-68, que incluye «retomar da `DETENIDO`»); (4) si no,
  `ETAPA LISTA` (0).
- Al terminar, con cualquier resultado, la pestaña y Chromium se cierran.
- La prueba `replica/integracion.test.mjs` (`node:test`, `node:assert/strict`), con red, CDP, `WebSocket` y `spawn`
  simulados, que entra en `pnpm replica:check` por su patrón (RF-82).

**NO**
- Rehacer o cambiar un bloque más allá de los cuatro enganches de arriba (`alEscribir` y `enviar` en el navegador,
  `autorizar` y `contexto.lead` en la cadena, `autorizar` en la subida). Si un criterio falla por un bloque, se
  arregla en ese bloque y con su spec.
- Los módulos de las seis etapas y sus pruebas (→ #163 · Spec §7.3 RF-75, RF-76, RF-77; el cuerpo de su issue lo pide:
  `docs/replica-autonoma/02-plan-construccion-tandas.md:230` · → #164 · Spec §7.3 RF-78, RF-79, RF-80; mismo plan,
  línea 245). Aquí solo hay etapas simuladas en la prueba, y `replica/etapas/` no se crea.
- Llenar el formulario con `contexto.lead` (→ #163 · Spec §7.3 RF-76, plan línea 230) y decidir por qué etapa seguir al
  retomar con `--email` (→ #163 · Spec §7.2 RF-71, plan línea 230).
- El resumen con sus siete secciones y la fila de `replica_corridas` (→ #163 · Spec §7.2 RF-72, plan línea 230).
  `corrida` aquí solo nombra la carpeta de las imágenes.
- El decisor, el cron y el uso de `vigente.json` (→ #165 · Spec §7.5 RF-84, plan línea 260).
- El recorrido de lectura diaria de `production` (`GET /` y `GET /api/salud`, RN-28, diseño D12): ninguna RF de los
  requisitos de esta tanda lo pide y ninguna RF de §7.2 a §7.5 lo construye (ver P1). Aquí, en `production`, toda
  escritura termina en `NO CORRIÓ` (C4).
- Que el filtro del navegador consulte a la guardia antes de dejar pasar una escritura de la propia página: el filtro
  solo enciende la marca (Fuera de la Spec).
- Tocar `src/`, `supabase/`, la Spec, `factory.config.json`, el `package.json` de la raíz, `replica/package.json`,
  `replica/Dockerfile`, `replica/ambientes.json`, los kits, `replica/barreras.mjs`, `replica/limpiador.mjs` o
  `replica/kit.mjs`. Ninguna dependencia nueva.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `replica/integracion.test.mjs` | crear | INT-1 · C1 a C13, con red, CDP, `WebSocket` y `spawn` simulados |
| `replica/runner.mjs` | modificar | lo crean y tocan los bloques 1, 4 y 5: orden de arranque, `lead`, guardia, `crearAbridor`, pestaña con imagen limpia, `correrCadena` con `autorizar`, marca, resultado, resumen, cierre y `cadena` limpia |
| `replica/etapas.mjs` | modificar | del bloque 1: `autorizar` opcional en `correrCadena` y `contexto.lead` |
| `replica/evidencia.mjs` | modificar | del bloque 1: `guardarFoto` pide `autorizar` con la URL exacta antes de subir |
| `replica/navegador.mjs` | modificar | del bloque 3: opción `alEscribir` de `crearPestana` y `enviar` de la pestaña |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 162`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 (de los seis bloques) y de la carpeta de la tarea · CE2 ninguna línea agregada con
un secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**No aplica: navegación** — la tanda no crea ni cambia ninguna pantalla ni enlace de la app: todo vive en `replica/`,
fuera de `src/` (skill `stack-app`, fila «Réplica autónoma»), y las etapas que recorren la landing son de #163 y #164
(RF-68 §3 NO; Spec §7.3).

**Datos de todos los casos** (inventados; los secretos, los de `01-spec-RF-73.md`):
- `ENV_DEV` = `{ SUPABASE_URL: "https://pruebas.ejemplo.test", SUPABASE_SECRET_KEY: "base-secreta-ejemplo",
  N8N_HMAC_SECRET: "hmac-del-transporte", CALENDLY_WEBHOOK_SECRET: "webhook-agenda-falso" }`.
- `DEV` y `PRD` = las entradas `dev` y `production` de `replica/ambientes.json`, leídas por la prueba (la prueba nunca
  escribe sus direcciones); `D` = `DEV.direccion`, `P` = `PRD.direccion`, `M` = `DEV.marca`.
- `BASE` = `["--caso", "diagnostico-califica-agenda", "--etapa", "todo", "--ambiente", "dev"]`, con
  `corrida: "corrida-int-1"` y `ahora` = `2027-01-02T15:00:00Z`. «`BASE` con `entrada`» = el mismo arreglo con
  `entrada` en lugar de `todo` (no una opción repetida).
- **Red simulada** (registra método, URL, encabezados y cuerpo de cada pedido, en orden): `GET D/api/salud` → 200
  `{ ok: true, supabase: "ok", commit: "0b078a2" }` (503 `{ ok: false, supabase: "error" }` cuando el caso pone
  `red.saludCae = true`); `GET https://pruebas.ejemplo.test/rest/v1/leads?…` → 200
  `[{ "id": "00000000-0000-0000-0000-000000000001" }]`; `POST https://pruebas.ejemplo.test/storage/v1/object/replica/…`
  → 200 `{ "Key": "x" }`; cualquier otro pedido se rechaza con `TypeError("red no simulada")`.
- **CDP simulado** (el de `01-spec-RF-69.md` C5): responde `Target.createTarget` con `{ targetId: "T-1" }`,
  `Target.attachToTarget` con `{ sessionId: "S-pagina" }`, `Page.captureScreenshot` con
  `{ data: Buffer.from("png-ficticio").toString("base64") }` y `Runtime.evaluate` con `{ result: {} }`; emite
  `Page.loadEventFired` tras cada `Page.navigate`; deja emitir eventos con `cdp.emitir(evento, params, sessionId)` y
  registra cada orden. «Abridor simulado» = `({ origen, alEscribir }) => crearPestana({ cdp, origen, topeMs: 50,
  alEscribir })`, que cuenta sus llamadas y guarda el `origen`.
- «Etapa simulada» = un módulo congelado `{ pasos, correr(contexto) }` que entrega un `cargarEtapa` de prueba (`null`
  para las etapas que el caso no nombra). «Escribe el lead» = `await contexto.antesDeEscribir({ metodo: "POST", url:
  D + "/api/lead", desde: "pantalla", urlPagina: D + "/empezar", etapa: { nombre: "contacto", primera: true, acepta:
  [null] }, estadoLead: null })`, seguido de una llamada a la función espía `escribio()`.
- Durante todo el archivo, `globalThis.fetch` se cambia por una función que cuenta sus llamadas y lanza.

**Del cambio:**
- **C1** · Dado `BASE`, `ENV_DEV`, la red simulada, el abridor simulado, el kit y `ambientes.json` del repo y el
  `cargarEtapa` por omisión (`replica/etapas/` no existe en esta tanda) · Cuando se llama `correr` · Entonces devuelve
  `NO CORRIÓ` con `codigo: 1`; la primera línea del resumen empieza con `RESULTADO: NO CORRIÓ` y el resumen contiene
  `entrada` y `cargar`; la red recibió exactamente 2 pedidos, los dos `GET`: el 1.º a `D + "/api/salud"` y el 2.º a una
  URL que empieza con `https://pruebas.ejemplo.test/rest/v1/leads?`, contiene
  `"email=eq." + encodeURIComponent(DEV.centinela.email)` y lleva `apikey: base-secreta-ejemplo`; los dos ocurrieron
  antes de la primera llamada al abridor; el abridor se llamó a lo más una vez, con `origen === D`, y, si se llamó, el
  CDP recibió `Target.closeTarget` con `{ targetId: "T-1" }`
  · **Integración:** estados — del arranque a la primera etapa que falta (une RF-67 · C1 y C4, RF-82 · C3 y C13,
  RF-74 · C5, RF-68 · C8 y S2, RF-69 · C5 y C13)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C1 · la corrida completa llega hasta la primera etapa que falta»
- **C2** · Dado `BASE` con el abridor simulado y la red simulada, y por separado (a) `caso-que-no-existe` como valor de
  `--caso`; (b) `ENV_DEV` sin `N8N_HMAC_SECRET`; (c) `red.saludCae = true` desde el inicio · Cuando se llama `correr`
  en cada uno · Entonces los tres devuelven `NO CORRIÓ` con `codigo: 1` y el abridor tiene 0 llamadas; (a) el resumen
  contiene `caso-que-no-existe/kit/ficha.json` y la red tiene 0 pedidos; (b) el resumen contiene `B-09` y
  `N8N_HMAC_SECRET` y la red tiene 0 pedidos; (c) el resumen contiene `B-03` y la red tiene exactamente 1 pedido,
  `GET D/api/salud`
  · **Integración:** estados — el kit se valida antes que la guardia y los dos antes del navegador (une RF-82 · C3,
  RF-74 · C6 (a) y C13, RF-67 · C1)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C2 · kit y guardia cortan antes del navegador»
- **C3** · Dado `BASE`, `ENV_DEV`, la red y el abridor simulados y una `entrada` simulada de un paso que guarda
  `contexto.lead` · Cuando se llama `correr` con (a) `BASE` + `--email persona@otro.ejemplo.test`; (b) `BASE` +
  `--email` `"replica-int@" + M`; (c) `BASE` sin `--email` · Entonces (a) da `NO CORRIÓ`, `codigo: 1`, el resumen
  contiene `B-05`, y la red y el abridor tienen 0 llamadas; (b) el abridor se llamó una vez y la `entrada` vio
  `contexto.lead` igual a `{ email: "replica-int@" + M, nombre: "Réplica califica-agenda" }`; (c) la `entrada` vio
  `contexto.lead.email === "diagnostico-califica-agenda-20270102@" + M` y el mismo `nombre`
  · **Integración:** permisos — solo un lead con la marca del runner puede correr en `dev` (RN-30; une RF-74 · C9,
  RF-82 · C1 y C13, RF-67 · C3 (g))
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C3 · un email de otro dominio termina en NO CORRIÓ antes de abrir el navegador»
- **C4** · Dado `--caso diagnostico-califica-agenda --etapa entrada --ambiente production`, `env: {}`, la red y el
  abridor simulados y una `entrada` simulada de pasos `["enviar"]` cuyo paso llama
  `await contexto.antesDeEscribir({ metodo: "POST", url: P + "/api/lead", desde: "pantalla", urlPagina: P + "/", etapa:
  { nombre: "entrada", primera: true, acepta: [null] }, estadoLead: null })` y después `escribio()` · Cuando se llama
  `correr` con (a) `ambientes.json` del repo y (b) una copia con `production.perfil = "escribe"` · Entonces (a) da
  `NO CORRIÓ`, `codigo: 1`, el resumen contiene `B-04`, `escribio` tiene 0 llamadas, la red tiene 0 pedidos y el
  abridor se llamó una vez con `origen === P`; (b) da `NO CORRIÓ`, `codigo: 1`, el resumen contiene `B-04` y el
  abridor y la red tienen 0 llamadas
  · **Integración:** permisos — `dev` escribe y `production` es solo lectura, codificado y sin configuración que lo
  cambie (RN-28; une RF-74 · C8, RF-82 · C13, RF-68 · C6)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C4 · con el ambiente production, cualquier POST termina en NO CORRIÓ»
- **C5** · Dado `BASE`, `ENV_DEV`, la red y el abridor simulados, una `entrada` simulada de pasos `["abrir"]` que
  termina, una `contacto` de pasos `["llenar", "enviar"]` y una `preguntas` simulada · Cuando se llama `correr` con
  (a) el paso `enviar` que escribe el lead y después lanza `new Error("sin red")`; (b) el paso `enviar` que escribe
  el lead, pone `red.saludCae = true` y vuelve a escribir el lead · Entonces (a) da `DETENIDO`, `codigo: 3`, el resumen
  contiene `contacto` y `enviar`, `escribio` tiene 1 llamada y `correr` de `preguntas` no se llamó; (b) da `DETENIDO`,
  `codigo: 3`, el resumen contiene `B-03`, `escribio` tiene 1 llamada y ningún pedido posterior al `GET D/api/salud`
  que respondió 503 es un `POST`; en los dos, el CDP recibió `Target.closeTarget`
  · **Integración:** estados — después de la primera escritura autorizada, toda parada es `DETENIDO` y no hay
  escritura más (une RF-74 · C16 y C17, RF-68 · C5 y C6, RF-67 · C5)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C5 · después de escribir el lead, DETENIDO y ninguna escritura más»
- **C6** · Dado lo de C5 con el paso `enviar` que (a) escribe el lead con `urlPagina: "https://otro.ejemplo.test/empezar"`;
  (b) hace lo mismo, atrapa el rechazo y la etapa devuelve `{ resultado: "ETAPA LISTA" }`; (c) hace lo de (a) en una
  corrida con `--email` `"replica-int@" + M` (retoma); (d) llama `contexto.antesDeEscribir()` sin descripción ·
  Cuando se llama `correr` en cada uno · Entonces los cuatro dan `NO CORRIÓ` con `codigo: 1` y un resumen que contiene
  `B-02`; `escribio` tiene 0 llamadas; `correr` de `preguntas` no se llamó; ningún pedido de la red es un `POST` a
  `D`, y ninguno posterior a la llamada rechazada es un `POST`
  · **Integración:** estados — una barrera que falla antes del primer `POST /api/lead` deja `NO CORRIÓ`, también al
  retomar (Spec RF-74; une RF-74 · C4 y C15, RF-68 · C7, RF-67 · C6; §6 S3)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C6 · una barrera que falla antes del primer POST deja NO CORRIÓ»
- **C7** · Dado «`BASE` con `entrada`», `ENV_DEV`, la red y el abridor simulados y una `entrada` simulada de pasos
  `["abrir"]` cuyo paso emite `cdp.emitir("Fetch.requestPaused", { requestId: "R-1", request: { method: "POST", url:
  <destino> } }, "S-pagina")` y después la etapa devuelve `{ resultado: "NO CORRIÓ", paso: "abrir" }` · Cuando se llama
  `correr` con (a) `destino = D + "/api/lead"` y (b) `destino = "https://otro.ejemplo.test/api/lead"` · Entonces
  (a) el CDP recibió `Fetch.continueRequest` con `{ requestId: "R-1" }` y la corrida da `DETENIDO` con `codigo: 3`;
  (b) recibió `Fetch.failRequest` para `R-1` y ninguna `Fetch.continueRequest` con ese id, y la corrida da `NO CORRIÓ`
  con `codigo: 1`
  · **Integración:** estados — lo que la página escribe en el ambiente también cuenta como «ya escribió» (une RF-69 ·
  C1 y C6, RF-67 · C5 y C6, RF-68 · C7)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C7 · una escritura que el filtro deja pasar enciende la marca»
- **C8** · Dado el reloj simulado (`mock.timers`), `BASE`, `ENV_DEV`, la red y el abridor simulados, una `entrada`
  simulada cuyo `correr` avisa que empezó y nunca termina, y una `contacto` simulada · Cuando, después del aviso, el
  reloj avanza 59 999 ms y después 1 ms más · Entonces a los 59 999 ms `correr` no se resolvió; a los 60 000 ms se
  resuelve con `NO CORRIÓ`, `codigo: 1` y un resumen que contiene `entrada` y `1 minuto`; `correr` de `contacto` no se
  llamó; y el CDP recibió `Target.closeTarget`
  · **Integración:** estados (une RF-67 · C9 con RF-68 · C1, la cota de `entrada` en `ETAPAS`)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C8 · la cota de cada etapa sale del registro de etapas»
- **C9** · Dado `BASE`, `ENV_DEV`, la red y el abridor simulados y, en el cargador, `entrada` de pasos
  `["abrir", "cookies"]` y las otras cinco etapas de `ETAPAS` de pasos `["revisar"]`, todas terminando sin escribir ·
  Cuando se llama `correr` · Entonces da `ETAPA LISTA` con `codigo: 0`; el CDP recibió 7 `Page.captureScreenshot` en
  la sesión `S-pagina` y, antes de cada uno y después del anterior, exactamente un `Runtime.evaluate` en esa sesión; la
  red recibió 7 `POST`, en este orden, a `https://pruebas.ejemplo.test/storage/v1/object/replica/corrida-int-1/` +
  `01-entrada-abrir.png`, `02-entrada-cookies.png`, `03-contacto-revisar.png`, `04-preguntas-revisar.png`,
  `05-cita-revisar.png`, `06-recordatorios-revisar.png` y `07-correos-revisar.png`, cada uno con
  `apikey: base-secreta-ejemplo`, `Content-Type: image/png` y un cuerpo igual byte a byte a `Buffer.from("png-ficticio")`;
  los dos pedidos justo antes de cada `POST` son `GET D/api/salud` y el `GET` de `leads` (la guardia antes de cada
  escritura); y `cadena.fotos` trae esos 7 rótulos en ese orden
  · **Integración:** documentos — la única salida escrita de la tanda es la imagen de cada paso, tomada con los
  secretos ocultos y subida al bucket `replica` tras la guardia (une RF-68 · C11 y C13, RF-69 · C13, RF-73 · C12 y C14,
  RF-74 · C10 y C17)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C9 · una imagen limpia por paso, en orden y tras la guardia»
- **C10** · Dado lo de C9 con «`BASE` con `entrada`» y un CDP que responde con error solo al primer `Runtime.evaluate` ·
  Cuando se llama `correr` · Entonces da `ETAPA LISTA` con `codigo: 0`; entre el primer y el segundo `Runtime.evaluate`
  no hubo `Page.captureScreenshot`; la red recibió un solo `POST`, a `…/corrida-int-1/02-entrada-cookies.png`; y
  `JSON.stringify(cadena.notas)` contiene «No se pudieron ocultar los secretos en la pantalla: la imagen de este paso no
  se guardó.» y `01-entrada-abrir`
  · **Integración:** documentos (une RF-73 · C13 con RF-68 · C14)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C10 · sin ocultar los secretos no se sube la imagen y la cadena sigue»
- **C11** · Dado lo de C5 (a) con el error `new Error("falló con hmac-del-transporte y base-secreta-ejemplo")` y la
  `entrada` simulada que llama `contexto.saltar("cookies", "ya decididas con webhook-agenda-falso")` · Cuando se llama
  `correr` · Entonces da `DETENIDO`; `JSON.stringify({ resumen, cadena })` no contiene `hmac-del-transporte`,
  `webhook-agenda-falso` ni `base-secreta-ejemplo`; `JSON.stringify(cadena.notas)` contiene `[oculto]`; ninguna URL
  registrada por la red contiene esos tres valores; y cada `POST` de imagen lleva `apikey: base-secreta-ejemplo` (la
  clave viaja solo en el encabezado `apikey`, RF-68 · C13)
  · **Integración:** documentos (une RF-73 · C1, C7 y C11 con RF-68 · C12 y C13 y RF-74 · C18)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C11 · ningún secreto sale en el resumen, las notas ni las URL»
- **C12** · Dado un `spawnImpl` simulado cuyo `stderr` emite `DevTools listening on ws://127.0.0.1:9222/devtools/browser/abc\n`
  y que guarda `kill`, y una clase `WebSocket` simulada que responde cada orden por su `id` como el CDP simulado ·
  Cuando se llama `crearAbridor({ spawnImpl, WebSocketImpl, ruta: "/ruta/ficticia/chromium", topeMs: 50 })` y su
  `abrirNavegador({ origen: "https://dev.ejemplo.test", alEscribir })`, y después `cerrar()` de la pestaña ·
  Entonces `spawnImpl` recibió `"/ruta/ficticia/chromium"` con `--headless=new`; el `WebSocket` se creó con
  `ws://127.0.0.1:9222/devtools/browser/abc`; antes de cualquier `Page.navigate` se enviaron, con
  `sessionId: "S-pagina"`, `Fetch.enable`, `Emulation.setDeviceMetricsOverride` con `width: 375` y `mobile: true` y
  `Target.setAutoAttach`; `cerrar()` envió `Target.closeTarget` y llamó a `kill`. Con el `WebSocket` respondiendo error
  a `Fetch.enable`, `abrirNavegador` rechaza, `kill` se llamó, y `correr` con ese abridor da `NO CORRIÓ` con `codigo: 1`
  y ningún `POST` en la red. Sin `ruta`, `spawnImpl` recibe `"/usr/bin/chromium"`
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C12 · el navegador por omisión une Chromium, CDP y la
  pestaña filtrada» (une RF-69 · C5, C9, C14 y C15 con RF-67 · C1)
- **C13** · Dado todos los casos de `replica/integracion.test.mjs` · Cuando terminan · Entonces el `globalThis.fetch`
  cambiado tiene 0 llamadas, y cada pedido registrado por la red simulada va al host de `D` o a `pruebas.ejemplo.test`
  (ninguno a `calendly.com`, `facebook.com`, `connect.facebook.net`, `brevo.com`, `api.hubapi.com` ni al host de `P`);
  y `grep -cE 'railway\.app|supabase\.co|iapro\.cl|node:child_process|node:net|node:http' replica/integracion.test.mjs`
  imprime `0`
  · **Integración:** documentos — la tanda no entrega ningún correo ni llama a Meta, Calendly ni al CRM (RN-29, RN-32)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C13 · ninguna prueba sale a la red real» y el `grep`, salida `0`
- **C14** · Dado los seis bloques aplicados · Cuando se corre `pnpm replica:check` en la raíz · Entonces termina con
  código 0; su salida contiene «INT-1 · C1 · la corrida completa llega hasta la primera etapa que falta», «C1 · sin caso
  termina en NO CORRIÓ sin abrir el navegador», «C10 · agregar una etapa no cambia las anteriores», «C1 · las diez
  barreras con su nombre», «C6 · bloquea y anota la escritura fuera del origen», «C2 · un secreto que se define después
  del arranque también se oculta» y «C1 · el primer kit se carga completo» (una prueba de cada uno de los siete archivos
  de la tanda); y su línea de fallos dice 0 (`# fail 0` o `ℹ fail 0`)
  · **Verifica:** `pnpm replica:check` y su salida
- **C15** · Dado los seis bloques aplicados · Cuando se corren, desde la raíz, (a)
  `grep -rlE --exclude-dir=.fabrica --include='*.mjs' "from ['\"][^'\"]*src/|import\(['\"][^'\"]*src/" replica/ | grep -v '\.test\.mjs$'`;
  (b) `grep -rlF --exclude-dir=.fabrica "https://iapro.cl" replica/ | grep -v '\.test\.mjs$'`; (c)
  `git diff origin/dev...HEAD --name-only -- src supabase docs/_md vitest.config.mts tsconfig.json eslint.config.mjs next.config.ts ':(exclude).fabrica'`
  · Entonces (a) no imprime nada: ningún módulo de la tanda importa la app, así que `COPY replica/` del `Dockerfile`
  basta (RF-67 · C15 y §6); (b) imprime solo `replica/ambientes.json`: la dirección de `production` vive solo en el
  perfil que se lee (RN-28, su `grep`); (c) no imprime nada: la tanda no tocó la app, la base ni la Spec
  · **Verifica:** los tres comandos, tal como están escritos, y su salida (las búsquedas (a) y (b) recorren solo la
  carpeta `replica/`)

## 6. Riesgos y supuestos
- **Riesgo de datos:** este bloque no escribe en ninguna base, en el orquestador ni en el CRM: la prueba usa red, CDP,
  `WebSocket` y `spawn` simulados (RN-32, `CLAUDE.md` innegociable 3). Lo que la unión habilita para cuando el servicio
  `replica` corra en `dev` (paso de Sergio, fuera del repo): subir imágenes al bucket `replica` del Supabase de pruebas
  y, cuando #163 y #164 agreguen las etapas, el `POST /api/lead` de `dev`. Lo que se escriba ahí solo lo borra la
  limpieza de RF-85 (#165). En `production` no se escribe nada, ni siquiera una imagen: la subida pasa por la guardia y
  B-04 la rechaza (C4).
- **Riesgo de seguridad:** la clave del Supabase de pruebas viaja solo en `apikey` (C9, C11). La imagen se protege
  ocultando los valores en la pantalla antes de tomarla (RF-73); que la `expression` funcione en un Chromium real, y que
  el filtro cubra los `iframe` de otro proceso, se ve en la primera corrida real en `dev` (RF-69 §6, RF-73 §6).
- **Nivel esperado de este bloque: medio**, por la regla `replica/**` (medio, `excepto_tests: true`) que suma el bloque
  5; la prueba no cuenta. El revisor-riesgo puede sostenerlo en medio por juicio: el gate no prueba el filtro contra
  un Chromium real. **La tanda entera sale alta** por `factory.config.json` y el `package.json` de la raíz (bloque 5) y
  por `replica/Dockerfile` (`**/Dockerfile`, `scripts/fabrica/riesgo.mjs` línea 121, bloque 1): la aprueba Sergio. Lo
  subiría por regla tocar `src/`, `supabase/` o la configuración del framework (C15 (c) lo vigila).
- **Carril:** `sin-ui` previsible (código sin pantalla, skill `stack-app`); lo calcula `alcance.mjs`.
- **S1** · Sin `--email`, el email del lead es `<caso>-<AAAAMMDD>@<marca>` con la fecha en hora de Chile · fuente:
  diseño §7.2 («se genera: `<caso>-<fecha>@` del dominio de réplica») y §16.1 (ejemplo
  `diagnostico-califica-agenda-20261230@…`). Sin un lead, `arrancar` en `dev` falla siempre en B-05 (RF-74 · C9, «un
  contexto sin `lead`»): sin esta regla las dos specs no calzan. Ver P2.
- **S2** · `perfiles` = `Object.values(ambientes.json)`: RF-82 · C13 fija un objeto por ambiente y cada entrada trae su
  `nombre`; RF-74 · S1 espera una lista con `nombre` · fuente: RF-74 §6 («INT-1 la tiene que unir sin reescribir las
  barreras»).
- **S3** · Cuando la guardia rechaza antes de toda escritura en una corrida que retoma (`--email`), el resultado es
  `NO CORRIÓ` y no el `DETENIDO` de la regla de retomar de RF-68 · fuente: Spec RF-74 («Una barrera que falla antes del
  primer `POST /api/lead` deja `NO CORRIÓ`») y RF-67 («`NO CORRIÓ` … no escribió nada»), que mandan sobre la regla de
  RF-68; `01-spec-RF-74.md` S4 dice lo mismo. La regla de RF-68 sigue para una etapa que se detiene sola, sin barrera
  (RF-68 · C7).
- **S4** · Subir una imagen es una escritura y pasa por la guardia con `desde: "supabase"` · fuente: Spec RF-74 («antes
  de cada escritura») y `01-spec-RF-74.md` C10 y S8 (la ruta `/storage/v1/object/replica/…` está permitida).
- **S5** · `/usr/bin/chromium` es la ruta del paquete `chromium` de Debian que instala `replica/Dockerfile`
  (`bookworm-slim`, `01-spec-RF-67.md` C15 y S6); en el hosting se puede pasar otra por parámetro, no por variable.
- **S6** · La configuración de las imágenes sale de `SUPABASE_URL` y `SUPABASE_SECRET_KEY` · fuente: `01-spec-RF-74.md`
  S2 y `01-spec-RF-73.md` S4 (los mismos nombres de la app).
- **S7** · Los comandos de C13 a C15 no se corrieron al escribir esta spec: `replica/` no existe todavía y esta sesión
  no tiene terminal. Los corre el auditor sobre la tanda completa. C15 (b) supone que el README del primer kit no
  escribe la dirección de `production` (`01-spec-RF-82.md` C12 no la pide).

## 7. Preguntas abiertas
- P1 · RN-28 y el diseño D12 piden que el runner mire `production` una vez al día con `GET /` y `GET /api/salud`,
  pero ninguna RF de §7.2 a §7.5 construye ese recorrido (lo preguntó `01-spec-RF-74.md` P1). Esta spec deja
  `production` con toda escritura en `NO CORRIÓ` (C4) y la dirección solo en el perfil (C15 (b)), y no construye la
  lectura. ¿Va como RF nueva en una tanda siguiente? · **Bloquea:** no (la parte verificable de RN-28 queda cubierta) ·
  **Se resuelve con:** Spec RN-28 y §7.1; decisión de Sergio sobre en qué tanda entra.
- P2 · Con el email `<caso>-<AAAAMMDD>@<marca>` (S1), dos corridas del mismo caso el mismo día usan el mismo lead (la
  app hace upsert por email). ¿Basta así, o el email lleva también la hora? · **Bloquea:** no · **Se resuelve con:**
  diseño §7.2 y §16.1 (solo la fecha) y la spec de RF-71 de #163 (reanudación).

## 8. Fuera de la Spec
- Que el filtro del navegador consulte a la guardia antes de dejar pasar una escritura de la propia página: la Spec no
  lo pide (RF-69 bloquea lo de fuera del origen; RF-74 juzga la escritura que la etapa describe). Aquí esa escritura
  solo enciende la marca.
- El formato del identificador `corrida` (`<caso>-<milisegundos>`): técnico; la fila de `replica_corridas` de RF-72
  (#163) puede usar otro.

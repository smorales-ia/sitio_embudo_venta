# Spec · bloque 6/6 · integración (tarea 162)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «INT-1 · C1». -->

- **Bloque:** 6/6 · **RF:** INT-1 · **Base:** no

---

<!-- 01-spec-INT-1.md -->
# Spec · tarea 162 · bloque 6 · INT-1 · integración de la tanda B (runner, barreras, navegador, limpiador y kit)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #162 (tanda B, bloque 6 de 6, integración)
- **Respuestas:** reescrita entera con la sección «## Respuestas» del issue. Mandan aquí: INT-1 · P1 (con `--ambiente
  production` el runner termina en `NO CORRIÓ` sin abrir el navegador ni usar la red: cambia C4), INT-1 · P2 (email
  `<caso>-<AAAAMMDD>-<HHMM>@<marca>` con fecha y hora de Chile: cambia C3), RF-68 · P1 (las nueve claves de
  `correrCadena`), RF-69 · P1 y P2 (`alEscribir` ya es de RF-69; INT-1 pone el abridor por omisión con `crearAbridor`),
  RF-73 · P1 (INT-1 envuelve la foto con `capturaLimpia`, que devuelve los bytes o lanza), RF-73 · nota (protección
  solo dentro de `principal()`), RF-74 · P1 (la lectura diaria de `production` es de RF-90, #166) y RF-74 · nota (qué
  cuenta como escritura del lead). Las dos preguntas de la versión anterior salen de §7.

## 1. Objetivo
Los bloques 1 a 5 dejan por separado la línea de comandos y la cadena de etapas (RF-67, RF-68), la guardia de las diez
barreras (RF-74), el navegador a 375 px con su filtro (RF-69), el limpiador (RF-73) y el kit con `ambientes.json`
(RF-82). Este bloque los une en una corrida completa, `correrReplica`, que es la que usa la línea de comandos, y la
prueba de punta a punta con red, navegador y Supabase simulados. Así quien lee el resultado (la sesión asistida y
Sergio) puede confiar en que `DETENIDO` y `NO CORRIÓ` dicen de verdad si `dev` quedó tocado, y en que `production` no se
toca. No agrega comportamiento: conecta lo que las specs hermanas dejaron a INT-1.

## 2. Contexto (fuentes)
- **Specs de la tanda**, en esta misma carpeta, ya rehechas con las respuestas: `01-spec-RF-67.md` y `01-spec-RF-68.md`
  (bloque 1, base), `01-spec-RF-74.md` (bloque 2), `01-spec-RF-69.md` (bloque 3), `01-spec-RF-73.md` (bloque 4) y
  `01-spec-RF-82.md` (bloque 5). Cada criterio de abajo cita los que une.
- **Lo que las hermanas dejan a INT-1** (Grep `→ #162` e «INT-1» en esas specs, 2-ene-2027), todo en el SÍ:
  - RF-67 §3 NO: el abridor por omisión con `crearAbridor`, el `origen` de `ambientes.json`, el `lead` con su email,
    `env` y la configuración `supabase`, el cierre de la pestaña; y `production` en `NO CORRIÓ` sin navegador ni red.
    RF-67 §6: «cada uno agrega, ninguno debe romper C1..C18».
  - RF-68 §3 NO: esperar la autorización de la guardia en `antesDeEscribir` y antes de cada subida, dar `contexto.lead`,
    envolver la foto con `capturaLimpia` y limpiar el resultado de la cadena.
  - RF-74 §3 NO: llamar a la guardia desde el runner y las etapas, y que la marca «ya escribió» use
    `esEscrituraDelLead`; RF-74 §6: la forma de `perfiles` se une sin reescribir las barreras.
  - RF-69 §3 NO: `crearAbridor`, la orden `enviar(metodo, params)` de la pestaña y envolver `foto()` con `capturaLimpia`.
    RF-69 P1: aquí `alEscribir` solo se pasa desde `crearAbridor` (ya lo trae RF-69).
  - RF-73 §3 NO: envolver la foto con `capturaLimpia` y `ocultarPorCdp(pestana.enviar)`, `enviar` en la pestaña,
    envolver el `fetchImpl` de la cadena con `protegerFetch` y limpiar `cadena` con `limpiarValor`.
  - RF-82 §3 NO: armar el email de la corrida (`issue.md` línea 33).
- **Spec §7.2:** RF-67 (`DETENIDO` «ya escribió un lead y se cortó», `NO CORRIÓ` «no escribió nada»), RF-68 (la cadena
  se detiene «nombrando etapa y paso»; «cada paso deja una imagen numerada y rotulada en el bucket `replica`»), RF-69,
  RF-73 y RF-74 («Una barrera que falla antes del primer `POST /api/lead` deja `NO CORRIÓ` y nada escrito; después,
  `DETENIDO` y ninguna escritura más»; barreras «antes de cada escritura»). **§7.4:** RF-82 («el kit se valida antes de
  abrir el navegador»).
- **Spec §7.9:** RN-28 (`production` solo lectura; «`grep` de la dirección de `production` en `replica/` solo aparece
  en lecturas»), RN-29 (nunca reserva en Calendly, nunca entrega un correo, nunca llama a Meta ni al CRM real), RN-30
  («sin esa marca no se crea ni se retoma un lead»), RN-32 (ningún secreto en ninguna salida; navegador y Supabase
  simulados). **§7.7:** RF-90 (la verificación diaria lee `GET /api/salud` de los dos ambientes y «nunca escribe en
  `production`»). **§4:** RNF-09 (falla cerrada) y RNF-10 (sin dependencias).
- **Respuestas** (`issue.md` §Respuestas): INT-1 · P1 (línea 32), INT-1 · P2 (línea 33), RF-68 · P1 (línea 22),
  RF-69 · P1 y P2 (líneas 28 y 29), RF-73 · P1 y nota (líneas 24 y 25), RF-74 · P1 y nota (líneas 26 y 27), RF-82 · P1
  (línea 30: dominio `replica.invalid`).
- Plan `docs/replica-autonoma/02-plan-construccion-tandas.md`: cuerpos de los issues de las tandas C (línea 230), D
  (245), E (260) y F (275, con RF-90). Diseño `docs/replica-autonoma/01-diseno-construccion.md` §5.3 (`DETENIDO` = el
  ambiente quedó tocado) y §11.3 (en el Supabase de pruebas solo `replica_*` y el bucket). Manda la Spec.
- `CLAUDE.md`, innegociables 2 y 3. Skill `spec-factory` §Tanda (cuatro clases). Skill `stack-app` (fila «Réplica
  autónoma»: `replica/` fuera de `src/`; la app no tiene sesión ni roles). Skill `plataforma-datos` (la clave de
  Supabase solo en `apikey`).
- Mapa sin ⚠ para RF-67, RF-68, RF-69, RF-73, RF-74, RF-82, RF-90, RN-28, RN-29, RN-30 ni RN-32. **Premisa medida**
  (FA-48, 2-ene-2027): `replica/` no existe todavía (Glob `replica/**` vacío): los cinco bloques se construyen antes que
  este. No hay `CLAUDE.md` de carpeta ni RO para `replica/`. Las carpetas de #163 a #166 no existen en este checkout.

## 3. Alcance
**SÍ**
- `replica/runner.mjs` exporta `correrReplica({ argv, env, fetchImpl, reloj, cargarEtapa, etapas, ambientes,
  abrirNavegador, marca })`, la corrida completa, que devuelve `{ resultado, codigo, resumen, cadena }`. `env` por
  omisión `process.env`; `ambientes` por omisión el contenido de `replica/ambientes.json`; `abrirNavegador` por omisión
  el de `crearAbridor()`; `reloj`, `cargarEtapa`, `etapas` y `marca`, como en `correr` (RF-67). `cadena` es lo que
  devolvió `correrCadena` pasado por `limpiarValor` de un limpiador creado con ese `env` (RF-73), o `null` si la cadena
  no corrió. El resumen también sale limpio.
- `principal` (RF-67) usa `correrReplica` por omisión y le pasa el `env` que recibió (RF-73). `correr` queda como lo
  fijan RF-67 y RF-82, con sus pruebas sin cambios; su abridor por omisión pasa a ser el de `crearAbridor()`
  (Respuesta RF-69 · P2).
- Orden antes de abrir el navegador: argumentos y cotas (RF-67) → `cargarKit` (RF-82) → `crearGuardia({ ambiente,
  perfiles: Object.values(ambientes), env, fetchImpl })` y `arrancar(lead)` (RF-74) → si el ambiente es `production`,
  `NO CORRIÓ` (Respuesta INT-1 · P1). Cualquier corte aquí es `NO CORRIÓ` (1), sin abrir el navegador ni cargar una etapa.
- El `lead` de `arrancar` y de la cadena: `{ email, nombre }`, con `nombre` = `kit.recorrido.contacto.nombre` y `email`
  = el de `--email` o, sin él, `<caso>-<AAAAMMDD>-<HHMM>@<marca del perfil del ambiente>`, con la fecha y la hora de
  `reloj.ahora()` en hora de Chile (`America/Santiago`) (Respuesta INT-1 · P2).
- La cadena recibe el objeto de `armarCadena` (sus nueve claves, RF-67 · C9) con `origen` = `direccion` del perfil para
  el navegador, `supabase` = `{ url: env.SUPABASE_URL, clave: env.SUPABASE_SECRET_KEY }`, `fetchImpl` envuelto con
  `protegerFetch`, y tres claves más: `autorizar` (= `guardia.antesDeEscribir`), `lead` y `tomarFoto`.
- `replica/etapas.mjs`, enganches en `correrCadena`: `contexto.lead` (el `lead` recibido); con `autorizar`,
  `contexto.antesDeEscribir(escritura)` lo espera y, si da `ok: false`, rechaza y la cadena se detiene en esa etapa y
  paso aunque la etapa atrape el rechazo; la marca se enciende solo tras `ok: true` y si `esEscrituraDelLead(escritura)`
  (RF-74); con `tomarFoto(pestana, rotulo)`, la imagen de cada paso sale de ahí y no de `pestana.foto(rotulo)`. Sin
  esas claves, `correrCadena` queda como lo fija RF-68.
- `replica/evidencia.mjs`: con `autorizar`, `guardarFoto` pide antes `autorizar({ metodo: "POST", url: <url exacta de
  la subida>, desde: "supabase" })`; si da `ok: false`, no sube y la cadena se detiene.
- `tomarFoto(pestana, rotulo)` = `capturaLimpia({ limpiador, ocultar: ocultarPorCdp(pestana.enviar), capturar: () =>
  pestana.foto() })` (RF-73). Si lanza, ese paso no sube imagen, el mensaje queda en `notas` con el rótulo y la cadena
  sigue (RF-68 · C16).
- `replica/navegador.mjs`: la pestaña de `crearPestana` expone `enviar(metodo, params)`, que manda una orden CDP en su
  sesión.
- `crearAbridor({ spawnImpl, WebSocketImpl, ruta = "/usr/bin/chromium", topeMs })`, en `replica/runner.mjs`, devuelve un
  `abrirNavegador({ origen, alEscribir })`: `lanzarChromium` → `conectarCdp` con su `wsUrl` → `crearPestana({ cdp,
  origen, topeMs, alEscribir })`. La pestaña que entrega cierra también Chromium; si `crearPestana` falla, termina
  Chromium y rechaza.
- Marca «ya escribió» (RF-67): la encienden una escritura que la guardia autorizó y que cumple `esEscrituraDelLead`, y
  cada escritura que el filtro del navegador dejó pasar (`alEscribir`, RF-69). Una subida de imagen (`desde:
  "supabase"`) no la enciende (Respuesta RF-74 · nota).
- Resultado, en este orden: (1) si la cadena no terminó o la guardia quedó con una falla, y la marca está encendida,
  `DETENIDO` (3); (2) si no, y la guardia quedó con una falla, `NO CORRIÓ` (1), aunque la cadena haya terminado; (3) si
  no, y la cadena no terminó, el resultado de la cadena (RF-68, que incluye «retomar da `DETENIDO`»); (4) si no,
  `ETAPA LISTA` (0).
- El resumen nombra siempre la etapa y el paso donde la corrida se detuvo y, si la detuvo una barrera, su id, su nombre
  y su causa. Al terminar, con cualquier resultado, la pestaña y Chromium se cierran.
- La prueba `replica/integracion.test.mjs` (`node:test`, `node:assert/strict`), con red, CDP, `WebSocket` y `spawn`
  simulados, que entra en `pnpm replica:check` por su patrón (RF-82).

**NO**
- Rehacer un bloque o cambiar sus pruebas más allá de los enganches de arriba (`enviar` en la pestaña; `lead`,
  `autorizar` y `tomarFoto` en la cadena; `autorizar` en la subida; `crearAbridor` como abridor por omisión de
  `correr`). Si un criterio falla por un bloque, se arregla en ese bloque y con su spec.
- La lectura diaria de `production` (`GET /` y `GET /api/salud`, RN-28) y su verificación (→ #166 · Spec §7.7 RF-90;
  Respuesta INT-1 · P1 y RF-74 · P1; el cuerpo del issue de la tanda F la pide: `02-plan-construccion-tandas.md:275`).
  Aquí `production` termina en `NO CORRIÓ` antes del navegador (C4).
- Los módulos de las seis etapas y sus pruebas (→ #163 · Spec §7.3 RF-75, RF-76, RF-77; `02-plan-construccion-tandas.md:230`
  · → #164 · Spec §7.3 RF-78, RF-79, RF-80; línea 245). Aquí solo hay etapas simuladas en la prueba, y `replica/etapas/`
  no se crea (Respuesta RF-68 · P2).
- Llenar el formulario con `contexto.lead` (→ #163 · Spec §7.3 RF-76, línea 230) y decidir por qué etapa seguir al
  retomar con `--email` (→ #163 · Spec §7.2 RF-71, línea 230; Respuesta INT-1 · P2).
- Sumar a la pestaña `clic`, `escribir`, `marcar`, `textoDe`, `focoEn`, `iframe`, `bloquear` o `pedir` (→ #163 y #164 ·
  Spec §7.3; Respuesta RF-69 · P1).
- El resumen con sus siete secciones y la fila de `replica_corridas` (→ #163 · Spec §7.2 RF-72, línea 230).
- El decisor, el cron y el uso de `vigente.json` (→ #165 · Spec §7.5 RF-84, línea 260).
- Que el filtro del navegador consulte a la guardia antes de dejar pasar una escritura de la propia página: el filtro
  solo enciende la marca (Fuera de la Spec).
- Tocar `src/`, `supabase/`, la Spec, `factory.config.json`, el `package.json` de la raíz, `replica/package.json`,
  `replica/Dockerfile`, `replica/ambientes.json`, los kits, `replica/barreras.mjs`, `replica/limpiador.mjs`,
  `replica/kit.mjs`, `replica/resultado.mjs`, `replica/topes.mjs` o las pruebas de los bloques 1 a 5. Ninguna
  dependencia nueva.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `replica/integracion.test.mjs` | crear | INT-1 · C1 a C16, con red, CDP, `WebSocket` y `spawn` simulados |
| `replica/runner.mjs` | modificar | lo crean y tocan los bloques 1, 4 y 5: `correrReplica`, `crearAbridor`, orden de arranque, `lead`, guardia, `production`, marca, resultado, resumen, cierre, `cadena` limpia y `principal` con `correrReplica` por omisión |
| `replica/etapas.mjs` | modificar | del bloque 1: `lead`, `autorizar` y `tomarFoto` opcionales en `correrCadena` |
| `replica/evidencia.mjs` | modificar | del bloque 1: `guardarFoto` pide `autorizar` con la URL exacta antes de subir |
| `replica/navegador.mjs` | modificar | del bloque 3: `enviar(metodo, params)` en la pestaña |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 162`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 (de los seis bloques) y de la carpeta de la tarea · CE2 ninguna línea agregada con
un secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**No aplica: navegación** — la tanda no crea ni cambia ninguna pantalla ni enlace de la app: todo vive en `replica/`,
fuera de `src/` (skill `stack-app`, fila «Réplica autónoma»), y las etapas que recorren la landing son de #163 y #164
(`01-spec-RF-68.md` §3 NO; Spec §7.3).

**Datos de todos los casos** (inventados; los secretos, los de `01-spec-RF-73.md`). Salvo que el caso diga otra cosa,
`correrReplica` recibe `ENV_DEV`, `reloj`, la red simulada como `fetchImpl`, el abridor simulado y el `ambientes.json`
del repo.
- `ENV_DEV` = `{ SUPABASE_URL: "https://pruebas.ejemplo.test", SUPABASE_SECRET_KEY: "base-secreta-ejemplo",
  N8N_HMAC_SECRET: "hmac-del-transporte", CALENDLY_WEBHOOK_SECRET: "webhook-agenda-falso" }`.
- `DEV` y `PRD` = las entradas `dev` y `production` de `replica/ambientes.json`, leídas por la prueba (la prueba nunca
  escribe sus direcciones); `D` = `DEV.direccion`, `P` = `PRD.direccion`, `M` = `DEV.marca`.
- `T0` = `Date.parse("2027-01-02T15:00:00Z")` (`1798902000000`; en Chile, 2-ene-2027 12:00), `reloj` =
  `{ ahora: () => T0 }`, `CORRIDA` = `"diagnostico-califica-agenda-" + T0` (RF-67 · C9) y `FOTOS` =
  `"https://pruebas.ejemplo.test/storage/v1/object/replica/" + CORRIDA + "/"`.
- `BASE` = `["--caso", "diagnostico-califica-agenda", "--etapa", "todo", "--ambiente", "dev"]`. «`BASE` con `entrada`» =
  el mismo arreglo con `entrada` en lugar de `todo` (no una opción repetida).
- **Red simulada** (registra método, URL, encabezados y cuerpo de cada pedido, en orden): `GET D/api/salud` → 200
  `{ ok: true, supabase: "ok", commit: "0b078a2" }` (503 `{ ok: false, supabase: "error" }` desde que el caso pone
  `red.saludCae = true`); `GET https://pruebas.ejemplo.test/rest/v1/leads?…` → 200
  `[{ "id": "00000000-0000-0000-0000-000000000001" }]`; `POST` a una URL que empieza con `FOTOS` → 200 `{ "Key": "x" }`;
  cualquier otro pedido se rechaza con `TypeError("red no simulada")`.
- **CDP simulado** (el de `01-spec-RF-69.md` C5): responde `Target.createTarget` con `{ targetId: "T-1" }`,
  `Target.attachToTarget` con `{ sessionId: "S-pagina" }`, `Page.captureScreenshot` con
  `{ data: Buffer.from("png-ficticio").toString("base64") }` y `Runtime.evaluate` con `{ result: {} }`; emite
  `Page.loadEventFired` tras cada `Page.navigate`; deja emitir eventos con `cdp.emitir(evento, params, sessionId)` y
  registra cada orden. «Abridor simulado» = `({ origen, alEscribir }) => crearPestana({ cdp, origen, topeMs: 50,
  alEscribir })`, que cuenta sus llamadas y guarda el `origen`.
- «Etapa simulada» = un módulo congelado `{ pasos, correr(contexto) }` que entrega un `cargarEtapa` de prueba (`null`
  para las etapas que el caso no nombra); su `correr` ejecuta cada paso con `contexto.paso(nombre, fn)`, con el `fn` que
  el caso describe (vacío si no dice nada), y devuelve `{ resultado: "ETAPA LISTA" }` salvo que el caso diga otra cosa.
  «Escribe el lead» = `await contexto.antesDeEscribir({ metodo: "POST", url: D + "/api/lead", desde: "pantalla",
  urlPagina: D + "/empezar", etapa: { nombre: "contacto", primera: true, acepta: [null] }, estadoLead: null })`, seguido
  de una llamada a la función espía `escribio()`.
- Durante todo el archivo, `globalThis.fetch` se cambia por una función que cuenta sus llamadas y lanza.

**Del cambio:**
- **C1** · Dado `BASE` y el `cargarEtapa` por omisión (`replica/etapas/` no existe en esta tanda) · Cuando se llama
  `correrReplica` · Entonces devuelve `NO CORRIÓ` con `codigo: 1`; la primera línea del resumen empieza con
  `RESULTADO: NO CORRIÓ` y el resumen contiene `entrada` y `cargar`; la red recibió exactamente 2 pedidos, los dos `GET`:
  el 1.º a `D + "/api/salud"` y el 2.º a una URL que empieza con `https://pruebas.ejemplo.test/rest/v1/leads?`,
  contiene `"email=eq." + encodeURIComponent(DEV.centinela.email)` y lleva `apikey: base-secreta-ejemplo`; los dos
  ocurrieron antes de la primera llamada al abridor; el abridor se llamó exactamente una vez, con `origen === D`; y el
  CDP recibió `Target.closeTarget` con `{ targetId: "T-1" }`
  · **Integración:** estados — del arranque a la primera etapa que falta (une RF-67 · C7, RF-82 · C3 y C13,
  RF-74 · C5, RF-68 · C9 y S3, RF-69 · C5 y C13)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C1 · la corrida completa llega hasta la primera etapa que falta»
- **C2** · Dado `BASE` y, por separado, (a) `caso-que-no-existe` como valor de `--caso`; (b) `ENV_DEV` sin
  `N8N_HMAC_SECRET`; (c) `red.saludCae = true` desde el inicio · Cuando se llama `correrReplica` en cada uno ·
  Entonces los tres devuelven `NO CORRIÓ` con `codigo: 1`, `cadena: null` y el abridor tiene 0 llamadas; (a) el resumen
  contiene `caso-que-no-existe/kit/ficha.json` y la red tiene 0 pedidos; (b) el resumen contiene `B-09` y
  `N8N_HMAC_SECRET` y la red tiene 0 pedidos; (c) el resumen contiene `B-03` y la red tiene exactamente 1 pedido,
  `GET D/api/salud`
  · **Integración:** estados — el kit se valida antes que la guardia y los dos antes del navegador (une RF-82 · C3,
  RF-74 · C6 (a) y C13, RF-67 · C1)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C2 · kit y guardia cortan antes del navegador»
- **C3** · Dado `BASE` y una `entrada` simulada de pasos `["abrir"]` que guarda `contexto.lead` y `contexto.email` ·
  Cuando se llama `correrReplica` con (a) `BASE` + `--email persona@otro.ejemplo.test`; (b) `BASE` + `--email`
  `"replica-int@" + M`; (c) `BASE` sin `--email`; (d) `BASE` sin `--email` y `reloj = { ahora: () =>
  Date.parse("2027-01-02T02:30:00Z") }` (en Chile, 1-ene-2027 23:30) · Entonces (a) da `NO CORRIÓ`, `codigo: 1`, el
  resumen contiene `B-05`, y la red y el abridor tienen 0 llamadas; (b) el abridor se llamó una vez, la `entrada` vio
  `contexto.lead` igual a `{ email: "replica-int@" + M, nombre: "Réplica califica-agenda" }` y `contexto.email` igual a
  ese email; (c) la `entrada` vio `contexto.lead.email === "diagnostico-califica-agenda-20270102-1200@" + M`, el mismo
  `nombre` y `contexto.email === undefined`; (d) vio `contexto.lead.email ===
  "diagnostico-califica-agenda-20270101-2330@" + M`
  · **Respuesta:** issue.md §Respuestas INT-1 · P2
  · **Integración:** permisos — solo un lead con la marca del runner puede correr en `dev`, y cada corrida nueva tiene
  su propio lead (RN-30; une RF-74 · C9, RF-82 · C1 y C13, RF-67 · C9, RF-68 · C7)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C3 · un email de otro dominio termina en NO CORRIÓ antes de abrir el navegador»
- **C4** · Dado `--caso diagnostico-califica-agenda --etapa entrada --ambiente production`, la red simulada, el abridor
  simulado y un `cargarEtapa` espía que cuenta sus llamadas · Cuando se llama `correrReplica` con (a) `env: {}` y el
  `ambientes.json` del repo; (b) `env: {}` y una copia con `production.perfil = "escribe"`; (c) `env: { HUBSPOT_TOKEN:
  "valor-ficticio-hubspot" }` y el `ambientes.json` del repo · Entonces los tres dan `NO CORRIÓ` con `codigo: 1` y
  `cadena: null`, y en los tres el abridor, la red, `cargarEtapa` y `globalThis.fetch` tienen 0 llamadas; (a) el resumen
  contiene `production`; (b) contiene `B-04`; (c) contiene `B-09` y no contiene `valor-ficticio-hubspot`
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 y RF-74 · P1
  · **Integración:** permisos — `dev` escribe y `production` es solo lectura, codificado y sin configuración que lo
  cambie; el runner de esta tanda no abre `production` (RN-28; une RF-74 · C8 y C13, RF-82 · C13)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C4 · con el ambiente production, la corrida termina en NO CORRIÓ sin navegador ni red»
- **C5** · Dado `BASE`, una `entrada` simulada de pasos `["abrir"]`, una `contacto` de pasos `["llenar", "enviar"]` y
  una `preguntas` simulada · Cuando se llama `correrReplica` con (a) el paso `enviar` que escribe el lead y después
  lanza `new Error("sin red")`; (b) el paso `enviar` que escribe el lead, pone `red.saludCae = true` y vuelve a
  escribir el lead · Entonces (a) da `DETENIDO`, `codigo: 3`, el resumen contiene `contacto` y `enviar`, `escribio`
  tiene 1 llamada y `correr` de `preguntas` no se llamó; (b) da `DETENIDO`, `codigo: 3`, el resumen contiene `B-03`,
  `escribio` tiene 1 llamada y ningún pedido posterior al `GET D/api/salud` que respondió 503 es un `POST`; en los dos,
  el CDP recibió `Target.closeTarget`
  · **Integración:** estados — después de la primera escritura autorizada, toda parada es `DETENIDO` y no hay
  escritura más (une RF-74 · C16 y C17, RF-68 · C5 y C6, RF-67 · C5)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C5 · después de escribir el lead, DETENIDO y ninguna escritura más»
- **C6** · Dado lo de C5 con el paso `enviar` que (a) escribe el lead con `urlPagina: "https://otro.ejemplo.test/empezar"`;
  (b) hace lo mismo, atrapa el rechazo y la etapa devuelve `{ resultado: "ETAPA LISTA" }`; (c) hace lo de (a) en una
  corrida con `--email` `"replica-int@" + M` (retoma); (d) llama `contexto.antesDeEscribir()` sin descripción ·
  Cuando se llama `correrReplica` en cada uno · Entonces los cuatro dan `NO CORRIÓ` con `codigo: 1` y un resumen que
  contiene `B-02`; `escribio` tiene 0 llamadas; `correr` de `preguntas` no se llamó; antes de la llamada rechazada la
  red recibió exactamente 2 `POST`, a `FOTOS + "01-entrada-abrir.png"` y `FOTOS + "02-contacto-llenar.png"` (las
  imágenes no cuentan como escritura del lead); ningún pedido es un `POST` a `D`, y ninguno posterior a la llamada
  rechazada es un `POST`
  · **Respuesta:** issue.md §Respuestas RF-74 · nota
  · **Integración:** estados — una barrera que falla antes del primer `POST /api/lead` deja `NO CORRIÓ`, también al
  retomar (Spec RF-74; une RF-74 · C4, C15 y C20, RF-68 · C7 y C8, RF-67 · C6; §6 S3)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C6 · una barrera que falla antes del primer POST deja NO CORRIÓ»
- **C7** · Dado «`BASE` con `entrada`» y una `entrada` simulada de pasos `["abrir"]` cuyo paso emite
  `cdp.emitir("Fetch.requestPaused", { requestId: "R-1", request: { method: "POST", url: <destino> } }, "S-pagina")`,
  espera a que el CDP reciba una orden para `R-1`, y después la etapa devuelve `{ resultado: "NO CORRIÓ", paso: "abrir" }`
  · Cuando se llama `correrReplica` con (a) `destino = D + "/api/lead"` y (b) `destino =
  "https://otro.ejemplo.test/api/lead"` · Entonces (a) el CDP recibió `Fetch.continueRequest` con `{ requestId: "R-1" }`
  y la corrida da `DETENIDO` con `codigo: 3`; (b) recibió `Fetch.failRequest` para `R-1` y ninguna
  `Fetch.continueRequest` con ese id, y la corrida da `NO CORRIÓ` con `codigo: 1`
  · **Integración:** estados — lo que la página escribe en el ambiente también cuenta como «ya escribió» (une RF-69 ·
  C6 y C16, RF-67 · C7, RF-68 · C7)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C7 · una escritura que el filtro deja pasar enciende la marca»
- **C8** · Dado el reloj de temporizadores simulado (`mock.timers` de `node:test`), `BASE`, una `entrada` simulada cuyo
  `correr` avisa que empezó y nunca termina, y una `contacto` simulada · Cuando, después del aviso, el reloj avanza
  59 999 ms y después 1 ms más · Entonces a los 59 999 ms `correrReplica` no se resolvió; a los 60 000 ms se resuelve
  con `NO CORRIÓ`, `codigo: 1` y un resumen que contiene `entrada` y `1 minuto`; `correr` de `contacto` no se llamó; y
  el CDP recibió `Target.closeTarget`
  · **Integración:** estados — la cota de cada etapa sale del registro de etapas también en la corrida completa (une
  RF-67 · C12 con RF-68 · C1)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C8 · la cota de cada etapa sale del registro de etapas»
- **C9** · Dado `BASE` y, en el cargador, `entrada` de pasos `["abrir", "cookies"]` y las otras cinco etapas de
  `ETAPAS` de pasos `["revisar"]`, todas terminando sin escribir · Cuando se llama `correrReplica` · Entonces da
  `ETAPA LISTA` con `codigo: 0`; el CDP recibió 7 `Page.captureScreenshot` en la sesión `S-pagina` y, antes de cada uno y
  después del anterior, exactamente un `Runtime.evaluate` en esa sesión; la red recibió 23 pedidos, 7 de ellos `POST`,
  en este orden, a `FOTOS` + `01-entrada-abrir.png`, `02-entrada-cookies.png`, `03-contacto-revisar.png`,
  `04-preguntas-revisar.png`, `05-cita-revisar.png`, `06-recordatorios-revisar.png` y `07-correos-revisar.png`, cada
  uno con `apikey: base-secreta-ejemplo`, `Content-Type: image/png` y un cuerpo igual byte a byte a
  `Buffer.from("png-ficticio")`; los dos pedidos justo antes de cada `POST` son `GET D/api/salud` y el `GET` de `leads`
  (la guardia antes de cada escritura); y `cadena.fotos` trae esos 7 rótulos en ese orden
  · **Integración:** documentos — la única salida escrita de la tanda es la imagen de cada paso, tomada con los
  secretos ocultos y subida al bucket `replica` tras la guardia (une RF-68 · C12 y C14, RF-69 · C13, RF-73 · C12 y C14,
  RF-74 · C10 y C17)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C9 · una imagen limpia por paso, en orden y tras la guardia»
- **C10** · Dado lo de C9 con «`BASE` con `entrada`» y un CDP que responde con error solo al primer `Runtime.evaluate` ·
  Cuando se llama `correrReplica` · Entonces da `ETAPA LISTA` con `codigo: 0`; entre el primer y el segundo
  `Runtime.evaluate` no hubo `Page.captureScreenshot`; la red recibió un solo `POST`, a `FOTOS + "02-entrada-cookies.png"`;
  y `JSON.stringify(cadena.notas)` contiene «No se pudieron ocultar los secretos en la pantalla: la imagen de este paso
  no se guardó.» y `01-entrada-abrir`
  · **Respuesta:** issue.md §Respuestas RF-73 · P1
  · **Integración:** documentos (une RF-73 · C13 y C15 con RF-68 · C16)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C10 · sin ocultar los secretos no se sube la imagen y la cadena sigue»
- **C11** · Dado lo de C5 (a) con el error `new Error("falló con hmac-del-transporte y base-secreta-ejemplo")` y la
  `entrada` simulada de pasos `["abrir", "cookies"]` que ejecuta `abrir` y llama `contexto.saltar("cookies", "ya
  decididas con webhook-agenda-falso")` · Cuando se llama `correrReplica` · Entonces da `DETENIDO`;
  `JSON.stringify({ resumen, cadena })` no contiene `hmac-del-transporte`, `webhook-agenda-falso` ni
  `base-secreta-ejemplo`; `JSON.stringify(cadena.notas)` contiene `[oculto]`; ninguna URL registrada por la red contiene
  esos tres valores; y cada `POST` de imagen lleva `apikey: base-secreta-ejemplo` (la clave viaja solo en el encabezado
  `apikey`, RF-68 · C14)
  · **Integración:** documentos (une RF-73 · C1, C7 y C11 con RF-68 · C6, C13 y C14 y RF-74 · C18)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C11 · ningún secreto sale en el resumen, las notas ni las URL»
- **C12** · Dado un `spawnImpl` simulado cuyo `stderr` emite `DevTools listening on ws://127.0.0.1:9222/devtools/browser/abc\n`
  y que guarda `kill`, y una clase `WebSocket` simulada que responde cada orden por su `id` como el CDP simulado ·
  Cuando se llama `crearAbridor({ spawnImpl, WebSocketImpl, ruta: "/ruta/ficticia/chromium", topeMs: 50 })` y su
  `abrirNavegador({ origen: "https://dev.ejemplo.test", alEscribir })`, y después `cerrar()` de la pestaña ·
  Entonces `spawnImpl` recibió `"/ruta/ficticia/chromium"` con `--headless=new`; el `WebSocket` se creó con
  `ws://127.0.0.1:9222/devtools/browser/abc`; antes de cualquier `Page.navigate` se enviaron, con
  `sessionId: "S-pagina"`, `Fetch.enable`, `Emulation.setDeviceMetricsOverride` con `width: 375` y `mobile: true` y
  `Target.setAutoAttach`; la pestaña tiene `enviar` y `enviar("Runtime.evaluate", { expression: "1" })` manda esa orden
  con `sessionId: "S-pagina"`; `cerrar()` envió `Target.closeTarget` y llamó a `kill`. Con el `WebSocket` respondiendo
  error a `Fetch.enable`, `abrirNavegador` rechaza, `kill` se llamó, y `correrReplica` con ese abridor da `NO CORRIÓ`
  con `codigo: 1` y ningún `POST` en la red. Sin `ruta`, `spawnImpl` recibe `"/usr/bin/chromium"`
  · **Respuesta:** issue.md §Respuestas RF-69 · P2
  · **Integración:** estados — el navegador por omisión une Chromium, CDP y la pestaña filtrada (une RF-69 · C5, C9,
  C14 y C15 con RF-67 · C8)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C12 · el navegador por omisión une Chromium, CDP y la pestaña filtrada»
- **C13** · Dado todos los casos de `replica/integracion.test.mjs` · Cuando terminan · Entonces el `globalThis.fetch`
  cambiado tiene 0 llamadas, y cada pedido registrado por la red simulada va al host de `D` o a `pruebas.ejemplo.test`
  (ninguno a `calendly.com`, `facebook.com`, `connect.facebook.net`, `brevo.com`, `api.hubapi.com` ni al host de `P`);
  y `grep -cE 'railway\.app|supabase\.co|iapro\.cl|node:net|node:http' replica/integracion.test.mjs` imprime `0`
  · **Integración:** documentos — la tanda no entrega ningún correo ni llama a Meta, Calendly ni al CRM (RN-29, RN-32)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C13 · ninguna prueba sale a la red real» y el `grep`, salida `0`
- **C14** · Dado los seis bloques aplicados · Cuando se corre `pnpm replica:check` en la raíz · Entonces termina con
  código 0; su salida contiene «INT-1 · C1 · la corrida completa llega hasta la primera etapa que falta», «C1 · sin caso
  termina en NO CORRIÓ sin abrir el navegador», «C11 · agregar una etapa no cambia las anteriores», «C1 · las diez
  barreras con su nombre», «C6 · bloquea y anota la escritura fuera del origen», «C2 · un secreto que se define después
  del arranque también se oculta» y «C1 · el primer kit se carga completo» (una prueba de cada uno de los siete archivos
  de prueba de la tanda, que siguen todas en verde con los enganches); y su línea de fallos dice 0 (`# fail 0` o
  `ℹ fail 0`)
  · **Verifica:** `pnpm replica:check` y su salida
- **C15** · Dado los seis bloques aplicados · Cuando se corren, desde la raíz, (a)
  `grep -rlE --exclude-dir=.fabrica --include='*.mjs' "from ['\"][^'\"]*src/|import\(['\"][^'\"]*src/" replica/ | grep -v '\.test\.mjs$'`;
  (b) `grep -rlF --exclude-dir=.fabrica "https://iapro.cl" replica/ | grep -v '\.test\.mjs$'`; (c)
  `git diff origin/dev...HEAD --name-only -- src supabase docs/_md vitest.config.mts tsconfig.json eslint.config.mjs next.config.ts ':(exclude).fabrica'`
  · Entonces (a) no imprime nada: ningún módulo de la tanda importa la app, así que `COPY replica/` del `Dockerfile`
  basta (RF-67 · C18); (b) imprime solo `replica/ambientes.json`: la dirección de `production` vive solo en el perfil,
  que el runner de esta tanda no usa para abrir nada (RN-28, su `grep`); (c) no imprime nada: la tanda no tocó la app,
  la base ni la Spec
  · **Verifica:** los tres comandos, tal como están escritos, y su salida (las búsquedas (a) y (b) recorren solo la
  carpeta `replica/`)
- **C16** · Dado `replica/runner.mjs` de los seis bloques · Cuando la prueba ejecuta, desde la raíz y con `env` =
  `{ PATH }` y `timeout` de 30 s, (a) `spawnSync(process.execPath, ["replica/runner.mjs", "--caso",
  "diagnostico-califica-agenda", "--etapa", "todo", "--ambiente", "production"])` y (b) lo mismo con `--ambiente dev`
  y `--email persona@otro.ejemplo.test` · Entonces los dos terminan con `status` 1 y la primera línea de su salida
  estándar empieza con `RESULTADO: NO CORRIÓ`; la salida de (a) contiene `production` y la de (b) contiene `B-05` (la
  línea de comandos usa `correrReplica`, y los dos cortes ocurren antes de cualquier pedido de red: C3 (a) y C4 (a))
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Integración:** permisos — la línea de comandos real aplica la marca y el solo lectura de `production` (une
  RF-67 · C11 y C16, RF-73 · C18, RF-74 · C8 y C9)
  · **Verifica:** `replica/integracion.test.mjs` › «INT-1 · C16 · la línea de comandos corre la réplica completa»

## 6. Riesgos y supuestos
- **Riesgo de datos:** este bloque no escribe en ninguna base, en el orquestador ni en el CRM: la prueba usa red, CDP,
  `WebSocket` y `spawn` simulados (RN-32, `CLAUDE.md` innegociable 3), y los dos procesos de C16 cortan antes de la
  red. Lo que la unión habilita para cuando el servicio `replica` corra en `dev` (paso de Sergio, fuera del repo):
  subir imágenes al bucket `replica` del Supabase de pruebas y, cuando #163 y #164 agreguen las etapas, el
  `POST /api/lead` de `dev`. Lo que se escriba ahí solo lo borra la limpieza de RF-85 (#165). En `production` no se
  escribe nada ni se abre el navegador: la corrida termina en `NO CORRIÓ` antes (C4, C16).
- **Riesgo de seguridad:** la clave del Supabase de pruebas viaja solo en `apikey` (C9, C11). La imagen se protege
  ocultando los valores en la pantalla antes de tomarla (RF-73); que la `expression` funcione en un Chromium real, y que
  el filtro cubra los `iframe` de otro proceso, se ve en la primera corrida real en `dev` (`01-spec-RF-69.md` §6,
  `01-spec-RF-73.md` §6).
- **Nivel esperado de este bloque: medio**, por la regla `replica/**` (medio, `excepto_tests: true`) que suma el bloque
  5; la prueba no cuenta. El revisor-riesgo puede sostenerlo en medio por juicio: el gate no prueba el filtro contra
  un Chromium real. **La tanda entera sale alta** por `factory.config.json` y el `package.json` de la raíz (bloque 5) y
  por `replica/Dockerfile` (`**/Dockerfile`, `scripts/fabrica/riesgo.mjs` línea 121, bloque 1): la aprueba Sergio. Lo
  subiría por regla tocar `src/`, `supabase/` o la configuración del framework (C15 (c) lo vigila).
- **Carril:** `sin-ui` previsible (código sin pantalla, skill `stack-app`); lo calcula `alcance.mjs`.
- **S1** · `perfiles` = `Object.values(ambientes.json)`: `01-spec-RF-82.md` C13 fija un objeto por ambiente con su
  `nombre`; `01-spec-RF-74.md` S1 espera una lista con `nombre` · fuente: `01-spec-RF-74.md` §6 («INT-1 la tiene que
  unir sin reescribir las barreras»).
- **S2** · La corrida completa es una función nueva, `correrReplica`, y no un cambio de `correr`: las pruebas de los
  bloques 1 y 5 llaman a `correr` sin `env` ni red y esperan `ETAPA LISTA` (`01-spec-RF-67.md` C4) o un corte sin
  llamadas; con la guardia dentro de `correr`, B-09 y B-03 las cortarían · fuente: `01-spec-RF-67.md` §6 («ninguno debe
  romper C1..C18») y `referencia.md` §Tanda (las pruebas de los bloques anteriores no se tocan). Cómo `correrReplica`
  reusa `correr` (un enganche opcional, sin cambiar lo que fijan sus criterios) lo decide el constructor.
- **S3** · Cuando la guardia rechaza antes de toda escritura en una corrida que retoma (`--email`), el resultado es
  `NO CORRIÓ` y no el `DETENIDO` de la regla de retomar de RF-68 · fuente: Spec RF-74 («Una barrera que falla antes del
  primer `POST /api/lead` deja `NO CORRIÓ`») y RF-67 («`NO CORRIÓ` … no escribió nada»), que mandan sobre la regla de
  RF-68; `01-spec-RF-74.md` S4 y `01-spec-RF-68.md` S4 dicen lo mismo. La regla de RF-68 sigue para una etapa que se
  detiene sola, sin barrera (`01-spec-RF-68.md` C7).
- **S4** · Subir una imagen es una escritura y pasa por la guardia con `desde: "supabase"`, sin encender la marca ·
  fuente: Spec RF-74 («antes de cada escritura»), `01-spec-RF-74.md` C10 y S8 (la ruta `/storage/v1/object/replica/…`
  está permitida) y Respuesta RF-74 · nota.
- **S5** · `armarCadena` conserva exactamente sus nueve claves (`01-spec-RF-67.md` C9, Respuesta RF-68 · P1): los
  valores de `supabase` y `fetchImpl` y las claves `lead`, `autorizar` y `tomarFoto` se ponen al llamar a
  `correrCadena`. Sin ellas, la cadena es la de RF-68.
- **S6** · La imagen limpia sale de `tomarFoto(pestana, rotulo)` y no de una pestaña envuelta: `01-spec-RF-67.md` C7 y
  `01-spec-RF-68.md` C4 exigen que la etapa reciba la misma pestaña que abrió el navegador, y las tandas C y D le suman
  métodos (Respuesta RF-69 · P1). Es la envoltura de `foto(rotulo)` con `capturaLimpia` que pide la Respuesta RF-73 · P1.
  Una pestaña sin `enviar` hace que `ocultarPorCdp` rechace y no haya imagen (falla cerrada, `01-spec-RF-73.md` C15).
- **S7** · `/usr/bin/chromium` es la ruta del paquete `chromium` de Debian que instala `replica/Dockerfile`
  (`bookworm-slim`, `01-spec-RF-67.md` C18 y S6); en el hosting se puede pasar otra por parámetro, no por variable.
- **S8** · La configuración de las imágenes sale de `SUPABASE_URL` y `SUPABASE_SECRET_KEY` · fuente: `01-spec-RF-74.md`
  S2 y `01-spec-RF-73.md` S4 (los mismos nombres de la app).
- **S9** · El email lleva la hora en formato de 24 horas (`HHMM`, `1200`, `2330`) y la zona `America/Santiago`, con su
  horario de verano · fuente: Respuesta INT-1 · P2 («fecha y hora de Chile, `<caso>-<AAAAMMDD>-<HHMM>@<marca>`»). Node
  22 trae los datos de zonas horarias (ICU completo).
- **S10** · Los comandos de C13 a C16 no se corrieron al escribir esta spec: `replica/` no existe todavía y esta sesión
  no tiene terminal. Los corre el auditor sobre la tanda completa. C15 (b) supone que el README del primer kit no
  escribe la dirección de `production` (`01-spec-RF-82.md` C12 no la pide).

## 7. Preguntas abiertas
Ninguna. Las dos de la versión anterior las contestó el responsable: INT-1 · P1 (la lectura diaria es de RF-90, #166;
`production` termina en `NO CORRIÓ` sin navegador ni red: C4, C16) e INT-1 · P2 (email con fecha y hora de Chile: C3).

## 8. Fuera de la Spec
- Que el filtro del navegador consulte a la guardia antes de dejar pasar una escritura de la propia página: la Spec no
  lo pide (RF-69 bloquea lo de fuera del origen; RF-74 juzga la escritura que la etapa describe). Aquí esa escritura
  solo enciende la marca.
- El nombre `correrReplica` y la forma de los enganches (`tomarFoto`, `autorizar`): técnicos, fijados aquí para que el
  probador escriba antes que el constructor.

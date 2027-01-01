# Spec · bloque 5/5 · integración (tarea 161)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «INT-1 · C1». -->

- **Bloque:** 5/5 · **RF:** INT-1 · **Base:** no

---

<!-- 01-spec-INT-1.md -->
# Spec · tarea 161 · bloque 5 · INT-1 · integración de la tanda A (réplica A)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #161 (tanda A, bloque 5 de 5, integración)
- **Versión:** reescrita con las Respuestas del issue (issue.md §Respuestas: INT-1 · P1, y las de RF-93, RF-94 y RF-95
  que cambian cómo calzan los bloques: RF-93 · P1, P2 y P3, RF-94 · P1, RF-95 · P1, P2 y P3). Los números de criterio
  de las specs hermanas que se citan abajo son los de sus versiones rehechas.

## 1. Objetivo
Probar juntas las cuatro piezas que los bloques 1 a 4 construyeron por separado: `GET /api/salud` con `commit` (RF-92)
y `configuracion` (RF-94) en la misma respuesta, el adaptador `espejo` (RF-93) visto desde la salud, y la suscripción de
Calendly al arrancar (RF-95) vista desde `calendly_webhook`. Sirve al decisor y al verificador de la réplica, que leen
esa ruta, y a Sergio, que deja de hacer a mano el paso H-05. No agrega comportamiento: solo comprueba que los bloques
calzan.

## 2. Contexto (fuentes)
- **Specs de la tanda** (cada criterio de abajo cita los que une): `01-spec-RF-93.md` (bloque 1, base),
  `01-spec-RF-92.md` (bloque 2), `01-spec-RF-94.md` (bloque 3) y `01-spec-RF-95.md` (bloque 4), en esta misma carpeta.
- **Spec §7.8** (RF-92 a RF-95) y **RF-33** (§2.5): la ruta de salud conserva su 503 en todo lo que no es `ok` y solo
  suma campos (issue #161, notas). **RNF-08** (§4): el CRM solo por su adaptador; `api.hubapi.com` solo en
  `src/lib/hubspot.ts` y `src/lib/proveedores/`. **RN-28** (§7.9): nada de prueba llega a `production` ni al portal.
- **Respuestas** (issue.md §Respuestas):
  - INT-1 · P1: basta el verificador diario; el arranque no toca la caché de la salud; la ventana dura segundos y se
    corrige a las 24 h (C4, §3 NO, §6).
  - RF-95 · P2: `calendly_webhook` da `suscrito` solo con `state: active`; una `disabled` da `no_suscrito` y RF-95 no
    la toca (C1, C3, C5).
  - RF-94 · P1: sin `HUBSPOT_TOKEN`, `crm_propiedades` dice `sin_token` y no llama al CRM (C7).
  - RF-93 · P1: el SQL de la réplica va en `supabase/replica/`, fuera de `supabase/migrations/` (C11). RF-93 · P2:
    `hubspot.ts` no se toca y el espejo se alimenta por la cola `crm` (C7, C11). RF-93 · P3 y RF-95 · P1 y P3: los dos
    bloques editan `README.md` (C12).
- Skill `stack-app` §Pantalla y servidor («Sin sesión de usuario: la landing es pública y no hay sesión») y §Tests y gate
  («El build no necesita ninguna variable»). Skill `plataforma-automatizacion` §Nunca en tests: `fetch` simulado
  siempre. Skill `plataforma-datos` §Ambiente `dev` (el espejo con `CRM_PROVEEDOR=espejo`, RN-28).
- **RO-02** (`docs/brain/reglas/migraciones.md`): sin archivo en `supabase/migrations/`, sin fila `pendiente`.
- Patrón de las pruebas de integración ya existentes: `src/lib/integracion-*.test.ts` (`vi.stubGlobal("fetch", …)` y
  `vi.stubEnv`, p. ej. `src/lib/integracion-asistencia.test.ts`).
- Sin ⚠ en el mapa para RF-92 a RF-95, RF-33, RNF-08 ni RN-28. Premisa medida (FA-48, 1-ene-2027): ninguna de las cuatro
  piezas está construida (no existen `src/lib/salud.ts`, `src/lib/calendly-suscripcion.ts`, `src/instrumentation.ts`
  ni `src/lib/proveedores/espejo.ts`; `src/app/api/salud/route.ts` llama hoy a `estadoSalud`; la fila de
  `CALENDLY_TOKEN` del README, línea 64, dice «no la app»).

## 3. Alcance
**SÍ**
- Una prueba de integración, `src/lib/integracion-replica-a.test.ts`, con `fetch` simulado (Supabase de producción,
  Supabase de pruebas, Calendly, HubSpot y la función `hubspot-espejo`), que recorre:
  - la respuesta de `GET()` de `src/app/api/salud/route.ts` con `commit` y `configuracion` juntos, en 200 y en 503 (C1);
  - lo que ve quien llama a esa ruta pública: ningún valor de variable, salvo el hash de `commit` (C2);
  - la suscripción de Calendly vista desde la salud: `no_suscrito` → `register()` de `src/instrumentation.ts` →
    `suscrito` con una lectura nueva (C3);
  - la caché de la salud frente al arranque: lo que el arranque crea se ve recién a las 24 h de la lectura guardada
    (C4, Respuesta INT-1 · P1);
  - una suscripción `disabled` hacia el propio dominio: el arranque no la toca y la salud dice `no_suscrito` (C5);
  - el token de Calendly sin su secreto: el arranque no crea y la salud lo muestra (C6);
  - el ambiente `dev` completo: la copia del lead llega a `hubspot_espejo` y la salud y el arranque no llaman al CRM
    real ni a Calendly (C7);
  - el espejo con `HUBSPOT_TOKEN` puesto: `crm_propiedades` no consulta `api.hubapi.com` (C8).
- Los chequeos de la tanda entera: la guardia `n8n-sin-negocio.test.ts` y el host de HubSpot en dos archivos (C9), el
  build sin variables y sin llamar a Calendly (C10), el diff sin migración en `supabase/migrations/` ni cambios en los
  archivos que las specs hermanas dejan fuera (C11), y el `README.md` con las filas de los dos bloques que lo editan (C12).

**NO**
- Rehacer o cambiar un bloque (`elegir.ts`, `espejo.ts`, la función de borde, el SQL, `supabase.ts`, `salud.ts`, la ruta,
  `calendly-suscripcion.ts`, `instrumentation.ts`, `README.md`, `docs/guias/tus-pasos.md`, el diseño): si un criterio
  de abajo falla por un bloque, se arregla en ese bloque y con su spec, no aquí.
- Que la suscripción creada al arrancar limpie, refresque o lea la caché de `calendly_webhook` de la salud: el arranque
  no toca la caché y basta el verificador diario (Respuesta INT-1 · P1).
- Que el arranque reactive, edite o duplique una suscripción `disabled`, o que la salud la cuente como `suscrito`
  (Respuesta RF-95 · P2). El hallazgo que eso abre es del verificador (RF-90, otra tanda).
- Llevar al espejo las escrituras directas a HubSpot (`processLead` de RF-15, el webhook de Calendly, los recordatorios):
  Respuesta RF-93 · P2.
- La entrega de la cola de salida (`POST /api/salidas/pendientes`) hacia el espejo: es RF-44, ya construida, no un
  bloque de esta tanda.
- Correr el SQL, desplegar la función, definir `CRM_PROVEEDOR`/`CRM_ESPEJO_URL` en un ambiente, sumar alcances a la
  clave de HubSpot o borrar una suscripción vieja en Calendly: pasos de la última tanda y de Sergio (RF-93 §8, RF-94 §6,
  Respuesta RF-95 · P1).
- Editar la Spec (`docs/_md/`), el mapa, `docs/brain/INDICE.md` o una skill de `.claude/`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/integracion-replica-a.test.ts` | crear | C1 a C8, con `fetch` global simulado, `vi.stubEnv`, `vi.mock("next/server")` para `connection` y `vi.resetModules()` entre casos |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 161`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 (de los cinco bloques) y de la carpeta de la tarea · CE2 ninguna línea agregada con
un secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**No aplica: navegación** — la tanda no tiene pantallas: todo es servidor (`src/app/api/salud/route.ts`, `src/lib/`,
`src/instrumentation.ts`, `supabase/`), skill `stack-app` §Pantalla y servidor; Spec §7.8 no nombra ninguna pantalla.
**No aplica: documentos** — ninguna RF de la tanda dispara un PDF ni un correo (Spec §7.8, RF-92 a RF-95); la única
escritura externa es la suscripción de Calendly, que va en C3 a C6 (clase estados).

**Datos inventados de todos los casos** (ningún valor real; los secretos, como en `01-spec-RF-94.md`, solo con letras
minúsculas y guiones): `COMMIT = "0b078a2c4d5e6f708192a3b4c5d6e7f809112233"` · `SITIO_URL = "https://sitio-prueba.cl"` y
`DESTINO = "https://sitio-prueba.cl/api/calendly"` · `SUPABASE_URL = "https://abcdefghijklmnopqrst.supabase.co"` ·
`CRM_ESPEJO_URL = "https://espejo.ejemplo.test/functions/v1/hubspot-espejo"` · Supabase de pruebas de la función
`https://pruebas.ejemplo.test` con clave `clave-ficticia` · secretos: `HUBSPOT_TOKEN = "hubspot-inventado"`,
`CALENDLY_TOKEN = "calendly-de-prueba"`, `CALENDLY_WEBHOOK_SECRET = "webhook-agenda-falso"`,
`N8N_HMAC_SECRET = "hmac-del-transporte"`, `BREVO_WEBHOOK_TOKEN = "brevo-simulado"`,
`SUPABASE_SECRET_KEY = "base-secreta-ejemplo"` · lead `{ email: "persona.prueba@estudio-prueba.cl", nombre: "Persona
Prueba", empresa: "Estudio Prueba", paso_embudo: "contacto", utm_source: "instagram" }` (la fila de RF-93).
**Red simulada** (una sola función que reparte por host): `abcdefghijklmnopqrst.supabase.co` → 200 `[]` (o 503 donde el
caso lo diga); `api.calendly.com` → Calendly con estado compartido como en RF-95 · C4 (`GET /users/me` con `USR1` y
`ORG1`; el listado devuelve lo guardado, cada elemento con `uri`, `callback_url`, `state`, `events` y `scope`; el `POST`
guarda la suscripción nueva **con `state: "active"`** y responde 201, o 409 si ya hay una hacia el mismo
`callback_url`); `api.hubapi.com/crm/v3/properties/contacts` → 200 con las 28 de `PROPIEDADES_CRM`;
`espejo.ejemplo.test` → `manejarEspejo` de `supabase/functions/hubspot-espejo/index.ts` con `supabaseUrl:
"https://pruebas.ejemplo.test"`, `clave: "clave-ficticia"` y su propio `fetch` simulado que responde 201. Cada caso
registra cada pedido (método, URL, cabeceras y cuerpo) para sus «ningún pedido va a…». «Env completo» = las seis
variables secretas de arriba más `SUPABASE_URL`, `SITIO_URL` y `RAILWAY_GIT_COMMIT_SHA = COMMIT`. «Env de agenda» =
el objeto `{ CALENDLY_TOKEN, CALENDLY_WEBHOOK_SECRET, SUPABASE_URL, SUPABASE_SECRET_KEY, SITIO_URL }` con los valores de
arriba, pasado como `env` (sin `vi.stubEnv`). «Suscripción activa» = `{ uri:
"https://api.calendly.com/webhook_subscriptions/WH1", callback_url: DESTINO, state: "active", events:
["invitee.created", "invitee.canceled"], scope: "user" }`.

**Del cambio:**
- **C1** · Dado el env completo puesto con `vi.stubEnv`, la red simulada con Calendly que ya guarda la suscripción
  activa y, por separado, (a) Supabase respondiendo 200, (b) Supabase respondiendo 503 y (c) el env completo sin
  `SUPABASE_URL` ni `RAILWAY_GIT_COMMIT_SHA` · Cuando se hace `await GET()` de `src/app/api/salud/route.ts` (importada
  de nuevo tras `vi.resetModules()`, para empezar con la caché del proceso vacía) · Entonces la respuesta trae
  `Cache-Control: no-store`; `Object.keys(cuerpo).sort()` es `["commit", "configuracion", "ok", "supabase"]` en los
  tres; (a) `status` 200, `ok: true`, `supabase: "ok"`, `commit: COMMIT`; (b) `status` 503, `ok: false`,
  `supabase: "error"`, `commit: COMMIT`; (c) `status` 503, `ok: true`, `supabase: "sin_configurar"`,
  `commit: "desconocido"` y `configuracion.supabase: false`; en (a) y (b) `configuracion` es exactamente (`toEqual`)
  `{ hubspot_token: true, calendly_token: true, calendly_webhook_secret: true, n8n_hmac_secret: true,
  brevo_webhook_token: true, supabase: true, calendly_webhook: "suscrito", crm_propiedades: "completas" }`
  · **Integración:** estados (une RF-92 · C1, C2 y C3 con RF-94 · C1, C4, C8 y C15)
  · **Verifica:** `src/lib/integracion-replica-a.test.ts` › «C1 · salud trae commit y configuracion juntos y conserva su 200 y su 503»
- **C2** · Dado el env completo más `CRM_ESPEJO_URL` (sin `CRM_PROVEEDOR`), Supabase respondiendo 200, y Calendly y
  HubSpot respondiendo 500 con un cuerpo que repite cada valor de la lista de datos inventados · Cuando quien no tiene
  sesión pide la ruta: `await GET()` de `src/app/api/salud/route.ts` · Entonces `JSON.stringify(cuerpo)` no contiene
  ninguno de los seis secretos, ni `SUPABASE_URL`, ni `abcdefghijklmnopqrst`, ni `CRM_ESPEJO_URL`, ni
  `espejo.ejemplo.test`, ni `sitio-prueba.cl` (la prueba recorre la lista y falla nombrando la variable cuyo valor
  aparece); `COMMIT` aparece solo como valor de `cuerpo.commit` y `JSON.stringify(cuerpo.configuracion)` no lo contiene;
  `calendly_webhook` y `crm_propiedades` son `"no_verificable"` y `status` es 200
  · **Integración:** permisos — la ruta es pública y la app no tiene sesión ni roles (skill `stack-app` §Pantalla y
  servidor); el único rol es quien llama sin credenciales y solo ve booleanos, estados cerrados y el hash público de
  RF-92 (une RF-92 · C5 con RF-94 · C3, C6 y C11)
  · **Verifica:** `src/lib/integracion-replica-a.test.ts` › «C2 · quien llama sin sesión no ve ningún valor de variable, solo el commit»
- **C3** · Dado `vi.stubEnv` con `CALENDLY_TOKEN`, `CALENDLY_WEBHOOK_SECRET`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`,
  `SITIO_URL = "https://sitio-prueba.cl/"` (con la `/` final), `NEXT_RUNTIME = "nodejs"` y sin `NEXT_PHASE`; la red
  simulada puesta con `vi.stubGlobal("fetch", …)`, Calendly **sin** suscripciones y Supabase respondiendo 200; y una
  primera lectura `respuestaSalud(process.env, { cache: crearCacheSalud() })` que da `calendly_webhook: "no_suscrito"` ·
  Cuando se hace `await register()` de `src/instrumentation.ts` y se espera con `vi.waitFor` a que el Calendly simulado
  guarde una suscripción · Entonces esa suscripción tiene `url` = `DESTINO`, `events` = `["invitee.created",
  "invitee.canceled"]`, `scope: "user"`, `signing_key` = `CALENDLY_WEBHOOK_SECRET` y `state: "active"`; una lectura
  nueva `respuestaSalud(process.env, { cache: crearCacheSalud() })` da `calendly_webhook: "suscrito"`; una llamada
  posterior a `asegurarSuscripcionCalendly({ logger })` resuelve `"ok"`; en todo el caso hubo exactamente 1 `POST` a
  `https://api.calendly.com/webhook_subscriptions`, ningún `DELETE` ni `PATCH`, y ningún argumento de `logger` ni de
  `console.log`/`console.error` (espiados con `vi.spyOn`) contiene `CALENDLY_TOKEN` ni `CALENDLY_WEBHOOK_SECRET`
  · **Integración:** estados — la suscripción recorre `no_suscrito` → creada al arrancar → `suscrito`; la línea
  `calendly_webhook_creado` es su rastro (une RF-94 · C8 y C9 (a) con RF-95 · C2, C4 y C11)
  · **Verifica:** `src/lib/integracion-replica-a.test.ts` › «C3 · lo que el arranque suscribe, la salud lo ve suscrito»
- **C4** · Dado el env de agenda, Calendly **sin** suscripciones, Supabase respondiendo 200, una sola
  `cache = crearCacheSalud()` y una primera lectura `respuestaSalud(env, { fetchImpl, cache, ahora })` con `ahora` =
  `2027-01-02T12:00:00Z` que da `calendly_webhook: "no_suscrito"` · Cuando corre el arranque,
  `await asegurarSuscripcionCalendly({ env, fetchImpl, logger })`, y después se lee la salud con la misma `cache` a
  `2027-01-02T12:05:00Z` y a `2027-01-03T12:00:00Z` · Entonces el arranque resuelve `"creado"` y el Calendly simulado
  guarda 1 suscripción activa hacia `DESTINO`; la lectura de las 12:05 sigue dando `calendly_webhook: "no_suscrito"` y
  no hace ningún pedido a `api.calendly.com` (el arranque no tocó la caché); la de 24 h después vuelve a leer Calendly
  (el recuento de sus `GET` sube) y da `calendly_webhook: "suscrito"`; `status` es 200 en las tres lecturas
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Integración:** estados — la ventana entre el arranque y la caché de la salud dura hasta la lectura siguiente, como
  mucho 24 h (une RF-95 · C2 y C15 con RF-94 · C13)
  · **Verifica:** `src/lib/integracion-replica-a.test.ts` › «C4 · el arranque no toca la caché de la salud y se ve a las 24 horas»
- **C5** · Dado el env de agenda, Supabase respondiendo 200 y Calendly que guarda solo `{ uri:
  "https://api.calendly.com/webhook_subscriptions/WH1", callback_url: DESTINO, state: "disabled", events:
  ["invitee.created", "invitee.canceled"], scope: "user" }` · Cuando corre `await asegurarSuscripcionCalendly({ env,
  fetchImpl, logger })` y después `respuestaSalud(env, { fetchImpl, cache: crearCacheSalud() })` · Entonces el arranque
  resuelve `"ok"` y registra `calendly_webhook_ok` con `estado: "disabled"`; la salud da `calendly_webhook:
  "no_suscrito"` y `status` 200; en todo el caso no hubo ningún `POST`, `DELETE` ni `PATCH` a `api.calendly.com` y el
  Calendly simulado termina con esa única suscripción, todavía `disabled`
  · **Respuesta:** issue.md §Respuestas RF-95 · P2
  · **Integración:** estados — una suscripción desactivada no cambia de estado y la salud la delata (une RF-95 · C5 con
  RF-94 · C9 (c))
  · **Verifica:** `src/lib/integracion-replica-a.test.ts` › «C5 · una suscripción desactivada no se toca y la salud dice no_suscrito»
- **C6** · Dado `env = { CALENDLY_TOKEN, SITIO_URL, SUPABASE_URL, SUPABASE_SECRET_KEY }` (sin
  `CALENDLY_WEBHOOK_SECRET`), Calendly sin suscripciones y Supabase respondiendo 200 · Cuando corre el arranque,
  `asegurarSuscripcionCalendly({ env, fetchImpl, logger })`, y después `respuestaSalud(env, { fetchImpl, cache:
  crearCacheSalud() })` · Entonces el arranque resuelve `"sin_token"`, registra `calendly_webhook_sin_token` con
  `falta: ["CALENDLY_WEBHOOK_SECRET"]` y no hace ningún pedido; la salud da `calendly_token: true`,
  `calendly_webhook_secret: false` y `calendly_webhook: "no_suscrito"`, y solo hace pedidos `GET` a Calendly; el
  Calendly simulado termina con 0 suscripciones
  · **Integración:** estados — sin el secreto la suscripción se queda en `no_suscrito` y la salud muestra la causa
  (une RF-95 · C6 (b) con RF-94 · C1 y C9 (a))
  · **Verifica:** `src/lib/integracion-replica-a.test.ts` › «C6 · con token y sin secreto no se crea y la salud lo muestra»
- **C7** · Dado el env del ambiente `dev`: `CRM_PROVEEDOR = "espejo"`, `CRM_ESPEJO_URL`, `SUPABASE_URL`,
  `SUPABASE_SECRET_KEY`, `SITIO_URL` y `RAILWAY_GIT_COMMIT_SHA = COMMIT`, **sin** `HUBSPOT_TOKEN`, `CALENDLY_TOKEN` ni
  `CALENDLY_WEBHOOK_SECRET`; la red simulada con `sleep` simulado · Cuando se hace
  `crearProveedorCrm(env, { fetchImpl, sleep })` y su `upsertContacto(lead)`, y después `respuestaSalud(env, {
  fetchImpl, cache: crearCacheSalud() })` y `asegurarSuscripcionCalendly({ env, fetchImpl, logger })` · Entonces el
  upsert resuelve con un `idExterno` no vacío y el Supabase de pruebas recibió exactamente 1 `POST` a
  `https://pruebas.ejemplo.test/rest/v1/hubspot_espejo` con `ruta: "/crm/v3/objects/contacts/batch/upsert"` y
  `cuerpo.inputs[0].id = "persona.prueba@estudio-prueba.cl"` (la fila que la réplica relee); la salud da `status` 200,
  `commit: COMMIT`, `hubspot_token: false`, `calendly_token: false`, `calendly_webhook: "sin_token"`,
  `crm_propiedades: "sin_token"` y `supabase: true`; el arranque resuelve `"sin_token"`; ningún pedido de todo el caso
  va a `api.hubapi.com` ni a `api.calendly.com`
  · **Respuesta:** issue.md §Respuestas RF-94 · P1 (`sin_token` sin llamar al CRM) y RF-93 · P2 (el espejo recibe por
  el adaptador, no por `hubspot.ts`)
  · **Integración:** estados — el lead de prueba queda en `hubspot_espejo` y nada sale hacia el portal ni hacia
  Calendly (RN-28; une RF-93 · C1 y C15 con RF-92 · C1, RF-94 · C2 y RF-95 · C6 (a))
  · **Verifica:** `src/lib/integracion-replica-a.test.ts` › «C7 · en dev el lead llega al espejo y nada toca HubSpot ni Calendly»
- **C8** · Dado `HUBSPOT_TOKEN`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `CRM_PROVEEDOR = "espejo"`, Supabase
  respondiendo 200 y, por separado, (a) `CRM_ESPEJO_URL` válida y (b) `CRM_ESPEJO_URL =
  "http://espejo.ejemplo.test/functions/v1/hubspot-espejo"` · Cuando se llama `respuestaSalud(env, { fetchImpl, cache:
  crearCacheSalud() })` · Entonces en los dos `configuracion.hubspot_token` es `true`, `crm_propiedades` es
  `"no_verificable"`, `status` es 200, ningún pedido va a `api.hubapi.com` y `JSON.stringify(cuerpo)` no contiene
  `espejo.ejemplo.test`; en (b) ningún pedido va a `espejo.ejemplo.test`
  · **Integración:** estados (une RF-93 · C6 y C8 con RF-94 · C7 y su línea NO sobre el espejo)
  · **Verifica:** `src/lib/integracion-replica-a.test.ts` › «C8 · con el espejo elegido la salud no lee las propiedades del portal»
- **C9** · Dado los cinco bloques aplicados · Cuando se corren `pnpm vitest run src/lib/n8n-sin-negocio.test.ts` y
  `grep -rl "api.hubapi.com" src --include=*.ts --exclude=*.test.ts` · Entonces la guardia pasa sin editarla y el `grep`
  imprime exactamente dos líneas, `src/lib/hubspot.ts` y `src/lib/proveedores/hubspot-crm.ts`, en cualquier orden (la
  lectura de propiedades de RF-94 queda dentro del adaptador y el espejo no escribe el host)
  · **Verifica:** los dos comandos y su salida (une RF-93 · C9 con RF-94 · C16 y C18)
- **C10** · Dado los cinco bloques aplicados y ninguna variable de entorno del proyecto definida · Cuando se corre
  `pnpm build` · Entonces termina con código 0 y su salida no contiene `calendly_webhook_`
  · **Verifica:** `pnpm build 2>&1 | grep -c "calendly_webhook_"` da `0` tras un build con código 0 (une RF-95 · C12 y
  S5 con RF-92 · S4 y RF-94 · C15; skill `stack-app` §Tests y gate: el build no necesita ninguna variable)
- **C11** · Dado el diff de la tanda · Cuando se corre
  `git diff origin/dev...HEAD --name-only -- supabase/migrations docs/brain/migraciones-aplicadas.md src/lib/hubspot.ts src/lib/registroLead.ts src/lib/salidas.ts src/lib/calendly-suscribir.test.ts src/lib/calendly-webhook.ts src/app/api/calendly/route.ts src/config/publico.ts next.config.ts package.json pnpm-lock.yaml ':(exclude).fabrica'`
  · Entonces no imprime nada: el SQL de la réplica quedó fuera de `supabase/migrations/` y sin fila `pendiente` (RO-02),
  `hubspot.ts`, `registroLead.ts` y `salidas.ts` no se tocaron, la prueba del script de Calendly sigue igual, el webhook
  de Calendly y `urlSitio` no cambiaron, y no entró ninguna dependencia ni cambio de configuración del framework
  · **Respuesta:** issue.md §Respuestas RF-93 · P1 y P2
  · **Verifica:** el comando, con salida vacía (une RF-93 · C9, C19 y su NO con RF-95 · C14 y su NO)
- **C12** · Dado los cinco bloques aplicados (los bloques 1 y 4 editan `README.md` en líneas distintas) · Cuando se
  corren `grep -c '^| .CRM_PROVEEDOR. |' README.md`, `grep -c '^| .CRM_ESPEJO_URL. |' README.md`,
  `grep -c '^| .CALENDLY_TOKEN. |' README.md`, `grep -c "calendly_webhook_sin_token" README.md` y
  `grep -c "no la app" README.md` · Entonces dan `1`, `1`, `1`, un número mayor o igual a `1` y `0`, en ese orden:
  ninguno de los dos bloques pisó las filas del otro
  · **Respuesta:** issue.md §Respuestas RF-93 · P3 y RF-95 · P1 y P3
  · **Verifica:** los cinco `grep -c` y su salida (une RF-93 · C20 con RF-95 · C13)

## 6. Riesgos y supuestos
- **Riesgo de datos:** este bloque no escribe en ninguna base, ni en el CRM, ni en Calendly: solo agrega una prueba con
  red simulada. Lo irreversible de la tanda es de los bloques: la suscripción que la app de `main` crea en la cuenta real
  de Calendly al arrancar (RF-95, nunca borra ni reactiva) y las lecturas diarias al portal `52065410` y a Calendly
  (RF-94). El SQL y la función no los corre ni despliega la fábrica (Respuesta RF-93 · P1).
- **Riesgo de seguridad:** la ruta de salud es pública; C2 prueba con la tanda completa que ningún valor sale en la
  respuesta (L-13). Un valor o un tramo de uno en la respuesta es bloqueante.
- **Aviso al verificador (Respuesta INT-1 · P1):** si la salud se lee justo después de un despliegue y antes de que el
  arranque cree la suscripción, `calendly_webhook` dice `no_suscrito` hasta la lectura siguiente, como mucho 24 h o
  hasta que el proceso se reinicie (C4). Es lo aceptado: el verificador diario lo corrige.
- **Nivel esperado de la tanda: alto, por juicio**, no por archivo: RF-95 escribe en Calendly de `production` y el gate
  no ve la cuenta real (skill `plataforma-automatizacion`, revisor-riesgo); el SQL de `supabase/replica/` y la función
  de borde no los prueba el gate contra Supabase (RF-93 §6). Por regla sube a **medio** por `src/app/api/**`,
  `src/lib/**/*hubspot*` y `src/lib/supabase.ts`. Este bloque solo (un `*.test.ts`) es **bajo**. Con la Respuesta
  RF-93 · P1 no hay archivo en `supabase/migrations/` (C11), así que nada sube por esa regla; las specs hermanas rehechas
  ya lo dicen así (`01-spec-RF-94.md` §6, `01-spec-RF-95.md` §6). Lo subiría por regla tocar `supabase/migrations/**`,
  `package.json`, `next.config.ts` o la configuración del despliegue (C11 vigila los tres primeros).
- **S1** · La prueba importa `manejarEspejo` desde `supabase/functions/hubspot-espejo/index.ts` por ruta relativa y la
  ruta de salud con `vi.mock("next/server")` para `connection` · fuente: RF-93 C10 a C16 y RF-94 C15.
- **S2** · La caché de la salud vive en el proceso (RF-94 §3): cada caso que usa `GET()` la reinicia con
  `vi.resetModules()`; los que usan `respuestaSalud` le pasan `crearCacheSalud()`, y C4 comparte una sola con `ahora`
  inyectado · fuente: `01-spec-RF-94.md` §3 («se puede inyectar para las pruebas») y su C13.
- **S3** · `urlSitio()` quita la `/` final, así que la salud y el arranque comparan contra el mismo `DESTINO` · fuente:
  `src/config/publico.ts` líneas 51 a 56; RF-94 S4 y RF-95 S2.
- **S4** · La Spec §7.8 dice que cada uno de los cuatro cambios «entra con su propio issue»; aquí entran juntos porque
  el issue #161 pide la tanda y la skill `reglas-proyecto` lo permite («Una RF por tarea, salvo que el issue pida una
  tanda») · fuente: issue #161, `docs/replica-autonoma/02-plan-construccion-tandas.md` §4 (tanda A).
- **S5** · El Calendly simulado guarda la suscripción creada con `state: "active"` (así responde Calendly a una
  suscripción nueva): sin eso, C3 y C4 darían `no_suscrito` por la regla de la Respuesta RF-95 · P2 · fuente:
  `01-spec-RF-94.md` C8 y S10; `01-spec-RF-95.md` S4 (comportamiento de la API no medido desde la fábrica).
- **S6** · Los comandos de C9 a C12 no los corrió este redactor (sin consola); el `grep` de C9 se midió con Grep sobre
  el código de hoy y ya da esos dos archivos, y las filas del README de C12 se midieron hoy (una sola fila de
  `CALENDLY_TOKEN`, línea 64, con «no la app»; ninguna de `CRM_`).

## 7. Preguntas abiertas
- Ninguna. La de la versión anterior (INT-1 · P1, la caché de la salud frente al arranque) la respondió Sergio
  (issue.md §Respuestas INT-1 · P1) y quedó aplicada en §3 NO, C4 y §6.

## 8. Fuera de la Spec
- Nada: la integración no agrega comportamiento. Que el arranque refresque la caché de la salud quedó descartado por la
  Respuesta INT-1 · P1.

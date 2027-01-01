# Spec · bloque 4/5 · suscripción de Calendly al arrancar (tarea 161)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-95 · C1». -->

- **Bloque:** 4/5 · **RF:** RF-95 · **Base:** no

---

<!-- 01-spec-RF-95.md -->
# Spec · tarea 161 · bloque 4 · RF-95 · suscripción del webhook de Calendly al arrancar

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #161 (tanda A, bloque 4 de 5)
- **Rehecha con las Respuestas del issue** (`issue.md` §Respuestas: RF-95 · P1, P2, P3 e INT-1 · P1). Ninguna choca
  con la Spec ni con las skills de proyecto.

## 1. Objetivo
Al arrancar, el servidor de la app comprueba en Calendly si ya existe la suscripción del webhook hacia su propio
`POST /api/calendly` y, si no está, la crea con la misma lógica del script `scripts/calendly-suscribir.mjs`. Así
Sergio ya no tiene que correr el script a mano en la consola del hosting (paso humano H-05), y una falla nunca impide
que la app arranque. La app nunca borra, edita ni reactiva una suscripción.

## 2. Contexto (fuentes)
- Spec RF-95 (§7.8): con `CALENDLY_TOKEN` y `CALENDLY_WEBHOOK_SECRET`, y sin una suscripción hacia `POST /api/calendly`
  del propio dominio, la app la crea con la lógica de `scripts/calendly-suscribir.mjs` (`invitee.created` e
  `invitee.canceled`); si ya existe, no hace nada; comprueba de nuevo antes de crear para que dos instancias no creen
  dos; sin token no llama a Calendly y registra `calendly_webhook_sin_token`; un error de Calendly se registra sin el
  token y no se reintenta hasta el siguiente arranque. Su criterio nombra `src/lib/calendly-suscripcion.test.ts` con
  cuatro casos: «con la suscripción puesta no crea otra y registra calendly_webhook_ok», «sin ella y con token la crea
  una sola vez aunque arranquen dos», «sin token no llama a Calendly», «un error queda registrado sin el token».
- Spec §7.8 (encabezado): los cambios de la app convierten un paso humano en un paso de la app, que es la reparación
  definitiva de un hallazgo de configuración (RN-36). RF-91: de `production` solo se repara por programa lo que la app
  hace al arrancar (RF-95).
- Spec RF-25 (§2.4): el webhook `POST /api/calendly` verifica `Calendly-Webhook-Signature` con `CALENDLY_WEBHOOK_SECRET`;
  el script de hoy lo suscribe (`src/lib/calendly-suscribir.test.ts`, C27 y C28).
- Spec RF-94 (§7.8, bloque 3 de esta tanda): `calendly_webhook` de `GET /api/salud` dice si la suscripción está.
- Spec RNF-02 y `CLAUDE.md` innegociables 2 y 3: los secretos nunca en un log ni en un test; las pruebas nunca llaman a
  Calendly real (`fetch` simulado).
- Skill `stack-app` §Hosting: Railway, un ambiente por rama; dominio provisorio `*.up.railway.app`. `urlSitio()` de
  `src/config/publico.ts` (líneas 50 a 56) da la dirección pública del ambiente sin `/` final: `SITIO_URL`, luego
  `publico.sitioUrl` (hoy vacío) y luego `https://<RAILWAY_PUBLIC_DOMAIN>`. `RUTA_CALENDLY = "/api/calendly"` ya existe
  en `src/lib/calendly-webhook.ts` (línea 36).
- Next.js 16, `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/instrumentation.md`: `register`
  de `src/instrumentation.ts` se llama **una vez** por instancia del servidor y «must complete before the server is
  ready to handle requests»; la guía `01-app/02-guides/instrumentation.md` pide importar el código de Node dentro de
  `register` con `if (process.env.NEXT_RUNTIME === 'nodejs')`. `route-module.js` (línea 449) espera
  `ensureInstrumentationRegistered` y el build fija `process.env.NEXT_PHASE = PHASE_PRODUCTION_BUILD`
  (`next/dist/build/index.js`, línea 1232).
- Diseño (no normativo, manda la Spec): `docs/replica-autonoma/01-diseno-construccion.md` §10.1 filas H-05 («la app lo
  hace sola al arrancar (RF-95)») y H-14 (dominio, paso de Sergio), §4.3 («en `dev` no hay suscripción real a
  Calendly») y §14 L-14 («idempotente, comprueba antes de crear, nunca borra»).
- **Respuestas** (`issue.md` §Respuestas):
  - RF-95 · P1: la suscripción vieja la borra Sergio a mano en Calendly el día que cambie el dominio (H-14); la app
    nunca borra.
  - RF-95 · P2: RF-94 da `suscrito` solo con `state: active`; una `disabled` da `no_suscrito` y abre el hallazgo.
    RF-95 no la toca.
  - RF-95 · P3: `CALENDLY_TOKEN` es solo de `production`; RF-95 no agrega guardia por ambiente. Si aparece en `dev`, la
    salud lo delata y Sergio lo saca.
  - INT-1 · P1: el arranque no toca la caché de la salud; basta el verificador diario.
  - RF-93 · P1 (afecta el nivel de riesgo de §6): el SQL de la réplica va en `supabase/replica/`, fuera de
    `supabase/migrations/`.
- En el mapa no hay ⚠ para RF-95. Premisa medida (FA-48): no existen `src/lib/calendly-suscripcion.ts`,
  `src/lib/calendly-suscripcion.test.ts` ni `src/instrumentation.ts`; el script solo crea (no lista) y `README.md`
  línea 64 dice que el token «solo lo usa el script … no la app».

## 3. Alcance
**SÍ**
- Módulo nuevo `src/lib/calendly-suscripcion.ts` con `asegurarSuscripcionCalendly(opciones)`; `opciones` =
  `{ env?, fetchImpl?, logger? }` (por defecto `process.env`, el `fetch` global leído en el momento de la llamada y
  `console`; `logger` es `Pick<Console, "log" | "error">`). Devuelve una promesa que **nunca rechaza** y resuelve uno de
  `"ok" | "creado" | "sin_token" | "sin_dominio" | "error"`.
- La dirección destino es `urlSitio(env) + "/api/calendly"`. Sin dirección, o si no empieza por `https://`, no llama a
  Calendly y registra `calendly_webhook_sin_dominio` (S2).
- Sin `CALENDLY_TOKEN` o sin `CALENDLY_WEBHOOK_SECRET` (ausente, vacío o solo espacios) no llama a Calendly y registra
  `calendly_webhook_sin_token` con `falta`: la lista de los **nombres** de las variables que faltan (S3).
- Lee la cuenta con `GET https://api.calendly.com/users/me` y lista las suscripciones con
  `GET https://api.calendly.com/webhook_subscriptions` (parámetros `organization`, `user` y `scope=user`), ambas con
  `Authorization: Bearer <CALENDLY_TOKEN>`. Una suscripción cuyo `callback_url` es exactamente la dirección destino
  cuenta como existente, con cualquier `state`; una hacia otro dominio no.
- Si existe: no crea nada y registra `calendly_webhook_ok` con `estado` (el `state` que da Calendly). Si ese `state` es
  `disabled`, tampoco la reactiva, edita ni crea otra (Respuesta RF-95 · P2).
- Si no existe: vuelve a listar; si sigue sin existir, la crea con un solo `POST` cuyo cuerpo es el mismo del script
  (`url`, `events: ["invitee.created", "invitee.canceled"]`, `organization`, `user`, `scope: "user"`,
  `signing_key`) y registra `calendly_webhook_creado` con el `uri` de la suscripción.
- Dos llamadas a la vez contra la misma cuenta terminan con una sola suscripción y sin error registrado; un `409` de
  Calendly al crear («ya existe», S4) no es error.
- Un error de Calendly (respuesta no `2xx` distinta del `409` al crear, o un fallo de red) registra
  `calendly_webhook_error` con `paso` y `status` (si lo hay), sin el token ni el secreto aunque Calendly los devuelva en
  el cuerpo, y no repite el pedido que falló.
- El comportamiento no depende del ambiente: con token, secreto y dirección, hace lo mismo en `dev` que en
  `production` (Respuesta RF-95 · P3).
- `src/instrumentation.ts` exporta `register()`: solo con `NEXT_RUNTIME === "nodejs"` y fuera del build
  (`NEXT_PHASE !== "phase-production-build"`) importa el módulo dentro de la función y lanza
  `asegurarSuscripcionCalendly()` **sin esperar** su respuesta (S5).
- `README.md`: la fila de `CALENDLY_TOKEN` dice que la app lo usa al arrancar para suscribir el webhook y que va solo en
  `production`; el paso 5 del despliegue dice que la app suscribe el webhook al arrancar, qué registra sin token, que el
  script queda como camino manual y que, si cambia el dominio, la suscripción vieja se borra a mano en Calendly
  (Respuestas RF-95 · P1 y P3).

**NO**
- Borrar, desactivar, reactivar o editar una suscripción de Calendly (ningún `DELETE` ni `PATCH`), aunque apunte a
  otro dominio o esté `disabled`: la vieja la borra Sergio a mano el día que cambie el dominio (Respuesta RF-95 · P1,
  H-14; diseño §14 L-14).
- Decidir si una suscripción `disabled` está «suscrita»: lo decide `calendly_webhook` de RF-94 (→ bloque 3 de esta
  misma tanda #161 · RF-94 · Spec §7.8; Respuesta RF-95 · P2).
- Una guardia por ambiente: no leer `RAILWAY_ENVIRONMENT`, `RAILWAY_ENVIRONMENT_NAME`, `NODE_ENV` ni otra variable para
  decidir si suscribe (Respuesta RF-95 · P3).
- Leer, escribir o refrescar la caché de `GET /api/salud`, ni llamar a `crearCacheSalud`, `estadoConfiguracion` o
  `respuestaSalud` de `src/lib/salud.ts` (Respuesta INT-1 · P1). Este bloque no toca `src/app/api/salud/route.ts`,
  `src/lib/salud.ts` ni `src/lib/supabase.ts`; el campo `calendly_webhook` es de RF-94 (→ bloque 3 de esta misma tanda
  #161 · RF-94 · Spec §7.8, `01-spec-RF-94.md`).
- Borrar el script `scripts/calendly-suscribir.mjs` o cambiar su uso por consola; modificar
  `src/lib/calendly-suscribir.test.ts`.
- Reintentar dentro del mismo arranque, con espera o sin ella (RF-95: «no reintenta hasta el siguiente arranque»).
- Tocar `src/app/api/calendly/route.ts`, `src/lib/calendly-webhook.ts` o `src/config/publico.ts` (ni llenar
  `publico.sitioUrl`).
- Un adaptador de agenda en `src/lib/proveedores/` o leer `AGENDA_PROVEEDOR` (la Spec RF-95 fija el módulo y su prueba
  en `src/lib/`, S6).
- Cambiar `next.config.ts`, `package.json` o la configuración del despliegue; dependencias nuevas.
- Actualizar la skill `plataforma-automatizacion` («`CALENDLY_TOKEN` se usa una sola vez»): vive en `.claude/` (candado);
  queda para `<responsable>`. Marcar RF-95 como construido en la Spec (`docs/_md/`) o tocar `docs/brain/INDICE.md`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/calendly-suscripcion.ts` | crear | `asegurarSuscripcionCalendly`: dirección destino, variables, listar, volver a listar, crear con la lógica del script, registros |
| `src/lib/calendly-suscripcion.test.ts` | crear | C1 a C10, con `fetch` y `logger` simulados |
| `src/instrumentation.ts` | crear | `register()` que lanza la suscripción sin esperarla, solo en Node y fuera del build |
| `src/instrumentation.test.ts` | crear | C11 y C12, con `fetch` global simulado y `vi.stubEnv` |
| `scripts/calendly-suscribir.mjs` | modificar | solo si hace falta para reusar su lógica desde la app (p. ej. exportar una pieza); su uso por consola y su prueba no cambian |
| `README.md` | modificar | fila de `CALENDLY_TOKEN` (línea 64) y paso 5 del despliegue (línea 78): C13 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 161`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Datos comunes de C1 a C10** (inventados): `TOKEN = "tok-prueba-calendly"`, `SECRETO = "sec-prueba-calendly"`,
`env` base `{ CALENDLY_TOKEN: TOKEN, CALENDLY_WEBHOOK_SECRET: SECRETO, SITIO_URL: "https://sitio-prueba.cl" }`,
`DESTINO = "https://sitio-prueba.cl/api/calendly"`, `USR = "https://api.calendly.com/users/USR1"`,
`ORG = "https://api.calendly.com/organizations/ORG1"`, `WH1 = "https://api.calendly.com/webhook_subscriptions/WH1"`.
Calendly simulado (`fetchImpl = vi.fn`): `GET /users/me` → 200 `{ resource: { uri: USR, current_organization: ORG } }`;
`GET /webhook_subscriptions` → 200 `{ collection: [...], pagination: { next_page: null } }`, donde cada elemento trae
`uri`, `callback_url`, `state`, `events` y `scope`; `POST /webhook_subscriptions` → 201 `{ resource: { uri: WH1 } }`.
«Línea registrada» = el primer argumento de una llamada a `logger.log` o `logger.error`, leído con `JSON.parse`.

**Del cambio:**
- **C1** · Dado el `env` base y un listado con un elemento `{ uri: WH1, callback_url: DESTINO, state: "active",
  events: ["invitee.created", "invitee.canceled"], scope: "user" }` · Cuando se llama
  `await asegurarSuscripcionCalendly({ env, fetchImpl, logger })` · Entonces resuelve `"ok"`; ningún pedido usa el método
  `POST`, `DELETE` ni `PATCH`; cada pedido lleva `Authorization: Bearer tok-prueba-calendly`; el pedido a
  `/webhook_subscriptions` lleva en su consulta `organization=<ORG>`, `user=<USR>` y `scope=user`; y `logger.log`
  registró una línea con `evento: "calendly_webhook_ok"` y `estado: "active"`.
  · **Verifica:** `src/lib/calendly-suscripcion.test.ts` › «C1 · con la suscripción puesta no crea otra y registra calendly_webhook_ok»
- **C2** · Dado el `env` base y un listado que, en cada consulta, trae solo `{ uri: "https://api.calendly.com/webhook_subscriptions/WH9",
  callback_url: "https://otro-sitio.cl/api/calendly", state: "active", events: [...], scope: "user" }` · Cuando se llama
  `asegurarSuscripcionCalendly({ env, fetchImpl, logger })` · Entonces resuelve `"creado"`; hubo exactamente 1 `POST`, a
  `https://api.calendly.com/webhook_subscriptions`, con cuerpo `toEqual({ url: DESTINO, events: ["invitee.created",
  "invitee.canceled"], organization: ORG, user: USR, scope: "user", signing_key: "sec-prueba-calendly" })`; antes de ese
  `POST` hubo al menos 2 `GET` a `/webhook_subscriptions`; ningún pedido usa `DELETE` ni `PATCH` (la de `otro-sitio.cl`
  sigue sin tocar); y `logger.log` registró una línea con `evento: "calendly_webhook_creado"` y `uri: WH1`
  · **Respuesta:** issue.md §Respuestas RF-95 · P1
  · **Verifica:** `src/lib/calendly-suscripcion.test.ts` › «C2 · sin ella y con token la crea una sola vez con el cuerpo del script»
- **C3** · Dado el `env` base y un listado que la primera vez viene vacío y desde la segunda trae el elemento de C1
  (otra instancia la creó entre medio) · Cuando se llama `asegurarSuscripcionCalendly({ env, fetchImpl, logger })` ·
  Entonces resuelve `"ok"`, no hubo ningún `POST` y `logger.log` registró `evento: "calendly_webhook_ok"`.
  · **Verifica:** `src/lib/calendly-suscripcion.test.ts` › «C3 · comprueba de nuevo antes de crear»
- **C4** · Dado el `env` base y un Calendly simulado con estado compartido: el listado devuelve las suscripciones
  guardadas; el `POST` guarda una nueva y responde 201 si no hay otra con el mismo `callback_url`, y si la hay responde
  409 `{ "title": "Already Exists", "message": "Hook with this url already exists" }` · Cuando se llaman dos
  `asegurarSuscripcionCalendly({ env, fetchImpl, logger })` a la vez (`Promise.all`) y, después, una tercera ·
  Entonces las tres resuelven en `"ok"` o `"creado"` (ninguna en `"error"`), la tercera en `"ok"`; el Calendly simulado
  termina con exactamente 1 suscripción hacia `DESTINO`; la tercera no hizo ningún `POST`; y ninguna línea registrada
  tiene `evento: "calendly_webhook_error"`.
  · **Verifica:** `src/lib/calendly-suscripcion.test.ts` › «C4 · sin ella y con token la crea una sola vez aunque arranquen dos»
- **C5** · Dado el `env` base y un listado con un elemento `{ uri: WH1, callback_url: DESTINO, state: "disabled",
  events: ["invitee.created", "invitee.canceled"], scope: "user" }` en cada consulta · Cuando se llama
  `asegurarSuscripcionCalendly({ env, fetchImpl, logger })` · Entonces resuelve `"ok"`; ningún pedido usa el método
  `POST`, `DELETE` ni `PATCH`; y `logger.log` registró una línea con `evento: "calendly_webhook_ok"` y
  `estado: "disabled"` · **Respuesta:** issue.md §Respuestas RF-95 · P2
  · **Verifica:** `src/lib/calendly-suscripcion.test.ts` › «C5 · una suscripción desactivada no se toca ni se duplica»
- **C6** · Dado, por separado, (a) `env = { SITIO_URL: "https://sitio-prueba.cl" }`; (b) el `env` base sin
  `CALENDLY_WEBHOOK_SECRET`; (c) el `env` base con `CALENDLY_TOKEN: "   "` · Cuando se llama
  `asegurarSuscripcionCalendly({ env, fetchImpl, logger })` en cada uno · Entonces resuelve `"sin_token"`, `fetchImpl`
  no se llamó y `logger.error` registró una línea con `evento: "calendly_webhook_sin_token"` y `falta` igual a
  (a) `["CALENDLY_TOKEN", "CALENDLY_WEBHOOK_SECRET"]`, (b) `["CALENDLY_WEBHOOK_SECRET"]`, (c) `["CALENDLY_TOKEN"]`; y
  ninguna línea registrada contiene `sec-prueba-calendly`.
  · **Verifica:** `src/lib/calendly-suscripcion.test.ts` › «C6 · sin token no llama a Calendly»
- **C7** · Dado el token y el secreto del `env` base con, por separado, (a) sin `SITIO_URL` ni `RAILWAY_PUBLIC_DOMAIN`;
  (b) `SITIO_URL: "http://sitio-prueba.cl"`; (c) sin `SITIO_URL` y con `RAILWAY_PUBLIC_DOMAIN:
  "sitio-prueba.up.railway.app"`, y un listado con un elemento cuyo `callback_url` es
  `"https://sitio-prueba.up.railway.app/api/calendly"` · Cuando se llama `asegurarSuscripcionCalendly({ env, fetchImpl,
  logger })` · Entonces en (a) y (b) resuelve `"sin_dominio"`, `fetchImpl` no se llamó y `logger.error` registró
  `evento: "calendly_webhook_sin_dominio"`; en (c) resuelve `"ok"` sin ningún `POST`.
  · **Verifica:** `src/lib/calendly-suscripcion.test.ts` › «C7 · la dirección es la del propio dominio y con https»
- **C8** · Dado el `env` base y, por separado, (a) el listado responde 401 con cuerpo
  `{"message":"token tok-prueba-calendly invalido"}`; (b) el listado viene vacío y el `POST` responde 500 con cuerpo
  `{"message":"fallo con sec-prueba-calendly"}`; (c) `GET /users/me` rechaza con `new Error("sin red")` · Cuando se
  llama `asegurarSuscripcionCalendly({ env, fetchImpl, logger })` · Entonces la promesa resuelve (no rechaza) en
  `"error"`; `logger.error` registró una línea con `evento: "calendly_webhook_error"`, con `status: 401` en (a) y
  `status: 500` en (b); ningún argumento de ninguna llamada a `logger.log` o `logger.error` contiene
  `tok-prueba-calendly` ni `sec-prueba-calendly`; y no repite el pedido que falló: en (a) 1 solo `GET` a
  `/webhook_subscriptions` y ningún `POST`; en (b) exactamente 1 `POST`; en (c) `fetchImpl` se llamó 1 sola vez.
  · **Verifica:** `src/lib/calendly-suscripcion.test.ts` › «C8 · un error queda registrado sin el token y no se reintenta»
- **C9** · Dado el `env` base más `RAILWAY_ENVIRONMENT_NAME: "dev"`, `RAILWAY_ENVIRONMENT: "dev"` y
  `NODE_ENV: "development"`, y un listado vacío en cada consulta · Cuando se llama
  `asegurarSuscripcionCalendly({ env, fetchImpl, logger })` · Entonces resuelve `"creado"` con exactamente 1 `POST` a
  `https://api.calendly.com/webhook_subscriptions` cuyo cuerpo tiene `url: DESTINO`: el nombre del ambiente no cambia
  lo que hace · **Respuesta:** issue.md §Respuestas RF-95 · P3
  · **Verifica:** `src/lib/calendly-suscripcion.test.ts` › «C9 · no hay guardia por ambiente»
- **C10** · Dado el `env` base y un Calendly simulado que registra cada pedido · Cuando se corren los casos C1 a C9 ·
  Entonces ningún pedido sale a un host distinto de `api.calendly.com` y ninguno usa el método `DELETE` ni `PATCH`
  · **Respuesta:** issue.md §Respuestas RF-95 · P1
  · **Verifica:** `src/lib/calendly-suscripcion.test.ts` › «C10 · solo habla con la API de Calendly y nunca borra»
- **C11** · Dado `vi.stubEnv("NEXT_RUNTIME", "nodejs")`, `NEXT_PHASE` sin definir, `CALENDLY_TOKEN`,
  `CALENDLY_WEBHOOK_SECRET` y `SITIO_URL` con los valores de los datos comunes, y un `fetch` global simulado
  (`vi.stubGlobal`) que devuelve una promesa que nunca se resuelve · Cuando se hace `await register()` de
  `src/instrumentation.ts` · Entonces `register()` resuelve dentro del tiempo por defecto de vitest (no espera a
  Calendly) y, con `vi.waitFor`, el `fetch` simulado recibe un pedido a `https://api.calendly.com/users/me`; ningún
  pedido del caso va a otro host que `api.calendly.com` (el arranque no llama a la salud ni a Supabase)
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `src/instrumentation.test.ts` › «C11 · al arrancar lanza la suscripción sin frenar el arranque»
- **C12** · Dado el `env` y el `fetch` simulado de C11 con, por separado, (a) `NEXT_PHASE: "phase-production-build"` y
  (b) `NEXT_RUNTIME: "edge"` · Cuando se hace `await register()` y después se espera 50 ms · Entonces el `fetch`
  simulado no se llamó.
  · **Verifica:** `src/instrumentation.test.ts` › «C12 · ni en el build ni en edge llama a Calendly»
- **C13** · Dado el cambio aplicado · Cuando se corren `grep -c "no la app" README.md`,
  `grep -c "calendly_webhook_sin_token" README.md`, `grep -n "^| .CALENDLY_TOKEN. |" README.md` y
  `grep -n "calendly-suscribir" README.md` · Entonces el primero da `0`; el segundo, al menos `1`; la fila de
  `CALENDLY_TOKEN` que imprime el tercero contiene `production` y dice que la app lo usa al arrancar; y la línea del
  paso 5 que nombra `node scripts/calendly-suscribir.mjs` dice que la app suscribe el webhook al arrancar, que el
  script es el camino manual y contiene `a mano en Calendly` (la suscripción vieja se borra a mano cuando cambia el
  dominio) · **Respuesta:** issue.md §Respuestas RF-95 · P1 y P3
  · **Verifica:** los cuatro `grep` de arriba y la lectura de las dos líneas que imprimen.
- **C14** · Dado el cambio aplicado · Cuando se corre
  `git diff origin/dev...HEAD --stat -- src/lib/calendly-suscribir.test.ts ':(exclude).fabrica'` y después
  `pnpm vitest run src/lib/calendly-suscribir.test.ts` · Entonces el primero no imprime nada y el segundo pasa con sus 2
  casos (C27 y C28) en verde: el script sigue funcionando por consola.
  · **Verifica:** los dos comandos de arriba.
- **C15** · Dado el cambio aplicado · Cuando se corre
  `grep -nE "crearCacheSalud|estadoConfiguracion|respuestaSalud|RAILWAY_ENVIRONMENT|NODE_ENV|DELETE|PATCH" src/lib/calendly-suscripcion.ts src/instrumentation.ts`
  · Entonces no imprime nada (código de salida 1): el arranque no toca la caché de la salud, no mira el ambiente y no
  nombra un método de borrar ni de editar · **Respuesta:** issue.md §Respuestas INT-1 · P1, RF-95 · P1 y P3
  · **Verifica:** el comando de arriba, con salida vacía.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura en Supabase ni en el CRM. Sí hay una **escritura externa en `production`**: al
  arrancar, la app de `main` puede crear una suscripción en la cuenta real de Calendly (no una reserva). Es
  irreversible desde la app, porque nunca borra (NO; Respuesta RF-95 · P1). La cubren C1 a C5 (idempotencia), C10 y
  C15 (nunca borra). Lo que el gate no puede ver es la cuenta real: lo comprueba la sesión de la última tanda
  (`docs/replica-autonoma/04-sesiones-y-ultima-tanda.md`, paso 13; Sergio solo mira en Calendly).
- **Riesgo de dos suscripciones:** si la que hoy existe la creó Sergio a mano hacia una dirección distinta de la que da
  `urlSitio()` en `production` (otro dominio, una `/` final), la app crea una segunda y cada aviso de Calendly llega dos
  veces hasta que Sergio borre la vieja. Pasa lo mismo el día que `SITIO_URL` cambie a `iapro.cl`: ese día la borra él
  a mano (Respuesta RF-95 · P1, H-14; el README lo dice, C13).
- **Riesgo de una desactivada:** si Calendly desactiva la suscripción (`state: disabled`), la app no la reactiva ni
  crea otra (C5) y los avisos no llegan; lo delata `calendly_webhook = no_suscrito` en la salud (RF-94, Respuesta
  RF-95 · P2) y lo repara Sergio.
- **Riesgo de ambiente:** sin guardia (Respuesta RF-95 · P3), si `dev` recibiera `CALENDLY_TOKEN` se suscribiría su
  propio dominio a la cuenta real. Lo cubre la regla de Sergio (el token es solo de `production`) y lo delata la salud
  de `dev` (`calendly_token: true`, RF-94).
- **Riesgo de seguridad:** el token y el secreto viajan solo en el encabezado `Authorization` y en `signing_key` hacia
  `api.calendly.com`; ningún registro los lleva (C6, C8). El módulo no se importa desde un componente `"use client"`.
- **Riesgo de arranque:** `register()` se espera antes de que el servidor atienda; si esperara a Calendly, un Calendly
  lento atrasaría `GET /api/salud` y el chequeo del hosting. C11 fija que no espera; C12, que el build no llama a Calendly.
- **Nivel esperado: alto** por juicio: la skill `plataforma-automatizacion` («un cambio que el gate no puede verificar
  en … Calendly → `alto`») y la recepción (L-14). Por archivo, el script da `bajo` (`src/lib/`, `src/instrumentation.ts`,
  `scripts/calendly-suscribir.mjs` y `README.md` no están en su tabla ni en `riesgo.reglas_proyecto`). Con la Respuesta
  RF-93 · P1 el SQL de la réplica va en `supabase/replica/`, así que la tanda **no** sube por `supabase/migrations/**`:
  el alto viene del juicio del revisor-riesgo (y, por regla, la tanda llega a medio por `src/app/api/**` y
  `src/lib/supabase.ts` de otros bloques). Lo subiría además tocar `next.config.ts`, `package.json` o la configuración
  del despliegue.
- **S1** · El punto de arranque es `register()` de `src/instrumentation.ts` · fuente: la referencia de Next.js citada en
  §2 (se llama una vez por instancia del servidor; va en `src/` cuando el proyecto usa esa carpeta) y la recepción, Duda 3.
- **S2** · «Del propio dominio» = `urlSitio(env)` + `/api/calendly`, y sin esa dirección o sin `https://` no se llama a
  Calendly · fuente: RF-95; `urlSitio()` ya es la dirección pública de los correos (`src/config/publico.ts`) y el script
  exige `https://<dominio>/api/calendly` (`scripts/calendly-suscribir.mjs`, línea 34). El nombre del registro
  `calendly_webhook_sin_dominio` es técnico, no de producto.
- **S3** · Sin el secreto también se registra `calendly_webhook_sin_token` (con `falta` por nombre) · fuente: RF-95
  exige las dos variables para crear y nombra un solo registro para la falta; el secreto es la `signing_key` del `POST`.
- **S4** · Calendly responde `409` al crear una suscripción con una URL que ya tiene · fuente: comportamiento conocido de
  la API v2 de Calendly, no medido desde la fábrica (no se llama a Calendly real). Si no fuera así, C3 (comprobar de
  nuevo) sigue protegiendo el caso de dos instancias casi a la vez; el de dos instancias exactamente a la vez queda como
  el script de hoy.
- **S5** · `register()` no espera a Calendly y no corre en el build (`NEXT_PHASE`) ni en `edge` · fuente: la referencia
  y la guía de Next.js citadas en §2; `next/dist/build/index.js` (línea 1232) y `route-module.js` (línea 449). Que el
  build llame a `register` se infiere del código de Next, no se midió con un build (lo cubre INT-1 · C8).
- **S6** · El módulo va en `src/lib/` y no en `src/lib/proveedores/` · fuente: el criterio de RF-95 nombra
  `src/lib/calendly-suscripcion.test.ts` y la lógica del script; RNF-08 pide adaptador para «usar» la agenda, y esta
  pieza es configuración de la cuenta, igual que el script de hoy.
- **S7** · En `dev` no hay `CALENDLY_TOKEN`, así que ahí la función registra `calendly_webhook_sin_token` y no hace
  nada · fuente: Respuesta RF-95 · P3 («`CALENDLY_TOKEN` es solo de `production`») y diseño §4.3.
- **S8** · El listado se lee con los parámetros `organization`, `user` y `scope=user`, los mismos con que el script crea;
  si Calendly pagina (`pagination.next_page`), el constructor puede seguir las páginas o pedir un `count` mayor · fuente:
  `scripts/calendly-suscribir.mjs` (líneas 59 a 69). Ningún criterio fija la paginación. El constructor puede reusar la
  lectura de Calendly de RF-94 (`01-spec-RF-94.md` §6) siempre que no pase por la caché de la salud (C15).

## 7. Preguntas abiertas
Ninguna. Las tres de la vuelta anterior (RF-95 · P1, P2 y P3) y la de integración (INT-1 · P1) quedaron respondidas en
`issue.md` §Respuestas y aplicadas en C2, C5, C9, C10, C11, C13 y C15.

## 8. Fuera de la Spec
- «Nunca borra» viene del issue, del diseño (§14 L-14) y de la Respuesta RF-95 · P1, no del texto de RF-95: entra solo
  como NO y como C10 y C15 (ningún `DELETE` ni `PATCH`), sin comportamiento nuevo.
- Borrar la suscripción vieja al cambiar el dominio es un paso de Sergio en Calendly (H-14), no de la app: el README lo
  nombra (C13) y no entra código para eso.

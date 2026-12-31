# Spec · tarea 119 · el chequeo de salud de Supabase pasa al n8n de iapro · PRODUCCIÓN, con aviso por correo

Estado: LISTA

- **Interfaz:** APP · **Tipo:** chore · **Scope:** embudo-iapro · **Issue:** #119 · **Respuestas:** issue.md §Respuestas (aplicadas)

## 1. Objetivo
Que Sergio se entere el mismo día cuando `GET /api/salud` de producción no responde `ok` (proyecto de Supabase pausado,
variable faltante o lo que sea), con un correo que dice qué pasó, a qué hora de Chile y qué hacer. El ping diario deja
de depender del servicio cron del hosting y pasa a un flujo del n8n **iapro** · **PRODUCCIÓN** que solo mira el embudo,
sin ningún nodo que decida: el aviso sale por la salida de error del nodo HTTP, y para eso la app responde 503 en todo
caso que no sea `ok`.

## 2. Contexto (fuentes)
- **Spec RF-33** (§2.5): `GET /api/salud` hace una consulta mínima a `leads` y responde `ok`/`error`/`sin_configurar`
  sin datos. La Spec no fija el código HTTP de cada estado; hoy (`src/app/api/salud/route.ts:14-19`) `ok` → 200,
  `error` → 503 y `sin_configurar` → 200.
- **Spec TBD-15** (§5): la llamada diaria vive hoy en un servicio cron del hosting; la propia fila dice que «se puede
  mover» a n8n «cuando exista». El n8n de iapro ya existe (`docs/brain/infra-y-cuentas.md` §4).
- **RN-15** (§6.3) e innegociable 5 de `CLAUDE.md`: n8n nunca decide; la guardia `src/lib/n8n-sin-negocio.test.ts`
  (C2: sin IF, Switch ni Filter salvo «hay filas o no»; C5: sin campos de negocio; C10: sin HubSpot).
- **Respuestas de Sergio** (issue.md §Respuestas): opción B, **sin IF**, el aviso sale por `onError:
  continueErrorOutput` · `sin_configurar` también responde **503**, con su prueba · el chequeo queda a las **8:00 de
  Chile** · no se tocan la Spec, `src/lib/n8n-sin-negocio.test.ts` ni la skill `plataforma-automatizacion`.
- Skill `plataforma-automatizacion` (§Reglas y §Secretos: un flujo nuevo lo publica el responsable; `BREVO_API_KEY` solo
  en n8n; JSON sin credenciales, lee `$env`) · skill `plataforma-datos` (§Supabase: el ping evita la pausa del plan gratis).
- Brain: `docs/brain/infra-y-cuentas.md` §3 (pausas del 15, 21 y 22-dic-2026, «Resume project» con la cuenta
  @iapro.cl) y §4.1 (flujos del n8n de iapro y la trampa de importar sobre un flujo abierto) · `infra/n8n/README.md`
  §«Workflow `supabase-despierto`» (pasos del responsable).
- Sin adjuntos. Sin pedidos hermanos (recepción §Pedidos hermanos; Grep `→ #119` en `.fabrica/tareas/`: sin resultados).

## 3. Alcance
**SÍ**
- `src/lib/supabase.ts` exporta una función pura nueva con esta firma (la usan la ruta y las pruebas):
  `estadoSalud(env: Record<string, string | undefined>, fetchImpl?: typeof fetch): Promise<{ status: 200 | 503; cuerpo: { ok: boolean; supabase: "ok" | "error" | "sin_configurar" } }>`.
  Reutiliza `leerConfigSupabase` y `supabaseResponde`. Sin configuración → `503` con `{ ok: true, supabase: "sin_configurar" }`
  (cuerpo igual al de hoy, solo cambia el código) · Supabase responde → `200` con `{ ok: true, supabase: "ok" }` · no
  responde o falla la red → `503` con `{ ok: false, supabase: "error" }`.
- `src/app/api/salud/route.ts` llama a `estadoSalud(process.env)` y responde con un solo `Response.json(cuerpo, { status,
  headers: { "Cache-Control": "no-store" } })`, manteniendo `await connection()`. Su comentario de cabecera deja de decir
  que lo llama el cron del hosting.
- `n8n/workflows/pruebas/supabase-despierto.json` queda con **tres nodos**: el disparo «Cada día a las 8:00»
  (`America/Santiago`), el ping «embudo-iapro (app)» a `{{ $env.APP_URL }}/api/salud` y «Avisar por correo» (Brevo),
  conectado solo a la salida de error del ping. Salen los nodos `iapro-dev` e `iapro-qa` y sus `connections`. Sigue
  `"active": false` (lo publica Sergio).
- El texto del correo dice qué pasó (estado HTTP), a qué hora de Chile y qué hacer: entrar al panel de Supabase con la
  cuenta **@iapro.cl** y usar «Resume project». Deja de decir «Restore project» y de pedir revisar «la variable del
  servicio n8n para ese proyecto» (era de los nodos que salen). Remitente y destinatario siguen siendo `EMAIL_REMITENTE` (S1).
- `src/lib/supabase-despierto.test.ts` se reescribe para el flujo de tres nodos (copia exacta del JSON que se importa).
- `infra/n8n/README.md` §«Workflow `supabase-despierto`»: sin los nodos, variables ni pasos de `iapro-dev`/`iapro-qa`,
  con los pasos de Sergio en orden: importar sobre un flujo **nuevo y vacío** del n8n **iapro** · **PRODUCCIÓN**
  (`n8n-production-8d8d4569…`), probar, publicarlo y **recién después** apagar el servicio cron `supabase-despierto` del
  hosting; si el proyecto está pausado, «Resume project» con la cuenta @iapro.cl.
- `docs/brain/infra-y-cuentas.md` §3 (fila `dev` con el 503, fila «Que no se pause» con el flujo de n8n a las 8:00 de
  Chile, sin horas en UTC, el pendiente del 15-dic-2026 cerrado) y §4.1 (fila `supabase-despierto` sin publicar).

**NO**
- La Spec (`docs/_md/**`): RF-33 y TBD-15 quedan desactualizadas en cuanto Sergio apague el cron; lo excluye el issue y
  Sergio lo confirmó en §Respuestas (va en un pedido suyo aparte, ver P1).
- `src/lib/n8n-sin-negocio.test.ts`, el innegociable 5 de `CLAUDE.md` y cualquier skill de `.claude/` (issue.md
  §Respuestas; además ningún agente toca `.claude/`). Ningún nodo IF, Switch, Filter ni Code en el flujo.
- `docs/decisiones-equipo.md` (fila «Pausa del plan gratis», línea 67): no lo pide el alcance (skill `reglas-proyecto`
  §Qué mira cada agente, auditor). Queda como dato viejo en la captura.
- Agregar al flujo nodos para otros proyectos de Supabase (asistente_trading u otros): el repo vigila solo el embudo
  (issue §Qué construir 2).
- Un secreto o variable nueva de n8n o del hosting, y `EMAIL_AVISOS_DUENO` en el flujo (es del servidor de la app).
- Importar, publicar o ejecutar el flujo en n8n, o tocar el servicio cron del hosting: son pasos de Sergio.
- Cambiar el asunto del correo, el remitente, los reintentos (3 intentos, 5 s) o el `timeout` del ping.
- Cambiar `supabaseResponde`, `leerConfigSupabase` o cualquier otra función existente de `src/lib/supabase.ts`.
- `docs/guias/tus-pasos.md`, `README.md` de la raíz y la pantalla: nada de eso cambia.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/supabase.ts` | modificar | agrega `estadoSalud` (C1–C3) |
| `src/lib/supabase.test.ts` | modificar | pruebas C1–C3 |
| `src/app/api/salud/route.ts` | modificar | usa `estadoSalud`; 503 también sin configuración (C4) |
| `n8n/workflows/pruebas/supabase-despierto.json` | modificar | tres nodos, sin `iapro-dev`/`iapro-qa`; texto del correo (C5–C8) |
| `src/lib/supabase-despierto.test.ts` | modificar | pruebas C5–C8 del flujo |
| `infra/n8n/README.md` | modificar | sección `supabase-despierto` y pasos de Sergio (C10) |
| `docs/brain/infra-y-cuentas.md` | modificar | §3 y §4.1 al día (C11) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 119`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no hay plantillas copia de producción).

**Del cambio** (solo lo propio de esta tarea):
- **C1** · Dado `env = {}` (sin `SUPABASE_URL` ni `SUPABASE_SECRET_KEY`) y un `fetchImpl` simulado · Cuando se llama
  `estadoSalud(env, fetchImpl)` · Entonces devuelve `{ status: 503, cuerpo: { ok: true, supabase: "sin_configurar" } }`
  y el `fetchImpl` no se llamó · **Respuesta:** issue.md §Respuestas («Corrección al alcance»)
  · **Verifica:** `src/lib/supabase.test.ts` › «C1 · sin configuración responde 503 sin llamar a Supabase»
- **C2** · Dado `env = { SUPABASE_URL: "https://abcdefghijklmnopqrst.supabase.co", SUPABASE_SECRET_KEY: "sb_secret_x" }`
  y un `fetchImpl` que responde 200 con `[]` · Cuando se llama `estadoSalud(env, fetchImpl)` · Entonces devuelve
  `{ status: 200, cuerpo: { ok: true, supabase: "ok" } }` y el `fetchImpl` se llamó una vez con
  `https://abcdefghijklmnopqrst.supabase.co/rest/v1/leads?select=id&limit=1` y método `GET`
  · **Verifica:** `src/lib/supabase.test.ts` › «C2 · Supabase responde: 200 ok»
- **C3** · Dado el mismo `env` de C2 · Cuando se llama `estadoSalud` con un `fetchImpl` que responde 503, y otra vez
  con uno que lanza `Error("sin red")` · Entonces las dos veces devuelve `{ status: 503, cuerpo: { ok: false, supabase:
  "error" } }`, sin otra clave en `cuerpo`
  · **Verifica:** `src/lib/supabase.test.ts` › «C3 · Supabase no responde o sin red: 503 error»
- **C4** · Dado `src/app/api/salud/route.ts` tras el cambio · Cuando se corren `grep -c "estadoSalud(process.env)"`,
  `grep -c "Response.json("`, `grep -c "no-store"`, `grep -c "await connection()"` y `grep -c "Railway"` sobre ese
  archivo · Entonces imprimen `1`, `1`, `1`, `1` y `0`, en ese orden (una sola respuesta, la de `estadoSalud`; la ruta
  no se puede probar con vitest porque `connection()` exige el contexto de una petición de Next.js)
  · **Verifica:** los cinco `grep -c … src/app/api/salud/route.ts` de arriba
- **C5** · Dado `n8n/workflows/pruebas/supabase-despierto.json` · Cuando la prueba lo lee · Entonces `name` es
  `supabase-despierto`, `active` es `false`, `settings.timezone` es `America/Santiago`, hay exactamente tres nodos
  (`Cada día a las 8:00` de tipo `n8n-nodes-base.scheduleTrigger`, `embudo-iapro (app)` y `Avisar por correo` de tipo
  `n8n-nodes-base.httpRequest`), la regla del disparo es `[{ field: "days", daysInterval: 1, triggerAtHour: 8,
  triggerAtMinute: 0 }]`, las claves de `connections` son exactamente `Cada día a las 8:00` y `embudo-iapro (app)`, y
  el disparo conecta solo a `embudo-iapro (app)` · **Respuesta:** issue.md §Respuestas («La hora del chequeo»)
  · **Verifica:** `src/lib/supabase-despierto.test.ts` › «C5 · tres nodos, cada día a las 8:00 de Chile, inactivo»
- **C6** · Dado el nodo `embudo-iapro (app)` del mismo JSON · Cuando la prueba lo lee · Entonces su `url` contiene
  `$env.APP_URL` y `/api/salud`, no trae `method` distinto de `GET`, `parameters.options` es exactamente `{ timeout:
  20000 }` (sin `response`, así un 503 cuenta como falla), tiene `onError: "continueErrorOutput"`, `retryOnFail: true`,
  `maxTries: 3` y `waitBetweenTries: 5000`, y en `connections` su salida 0 es `[]` y su salida 1 lleva solo a `Avisar
  por correo` · **Respuesta:** issue.md §Respuestas («opción B, sin IF»)
  · **Verifica:** `src/lib/supabase-despierto.test.ts` › «C6 · el ping a /api/salud avisa solo por su salida de error»
- **C7** · Dado el texto completo del mismo JSON · Cuando la prueba lo busca · Entonces no contiene ninguno de
  `n8n-nodes-base.if`, `n8n-nodes-base.switch`, `n8n-nodes-base.filter`, `n8n-nodes-base.code`, `iapro-dev`,
  `iapro-qa`, `SUPABASE_IAPRO`, `supabase.co`, `"credentials"`, `up.railway.app`, `iapro.cl/`, `ymoppdobhtffxoojkskt`,
  `sb_secret_`, `sb_publishable_`, `eyJ` ni `xkeysib-` · **Respuesta:** issue.md §Respuestas («opción B, sin IF»)
  · **Verifica:** `src/lib/supabase-despierto.test.ts` › «C7 · solo el embudo, sin decisiones ni secretos»
- **C8** · Dado el nodo `Avisar por correo` del mismo JSON · Cuando la prueba lo lee · Entonces su `method` es `POST`,
  su `url` es `https://api.brevo.com/v3/smtp/email`, su cabecera `api-key` vale `={{ $env.BREVO_API_KEY }}`, y su
  `jsonBody` contiene `$env.EMAIL_REMITENTE`, `$prevNode.name`, `httpCode`, `setZone("America/Santiago")`, `@iapro.cl`
  y `Resume project`, y no contiene `Restore project`, `para ese proyecto tenga su clave`, `!`, `description`,
  `$json.body` ni `$json.data`
  · **Verifica:** `src/lib/supabase-despierto.test.ts` › «C8 · el correo dice qué pasó, la hora de Chile y qué hacer»
- **C9** · Dado el cambio completo · Cuando se corren `git diff origin/dev...HEAD --stat -- src/lib/n8n-sin-negocio.test.ts ':(exclude).fabrica'`
  y `pnpm vitest run src/lib/n8n-sin-negocio.test.ts` · Entonces el primero no imprime nada y el segundo termina con
  todas sus pruebas en verde (C1, C2, C5 y C10 de la guardia recorren el JSON nuevo)
  · **Respuesta:** issue.md §Respuestas («RN-15 y el innegociable 5 quedan como están»)
  · **Verifica:** los dos comandos de arriba
- **C10** · Dado `infra/n8n/README.md` tras el cambio · Cuando se corren
  `grep -c -E "SUPABASE_IAPRO|iapro-dev|iapro-qa|Restore project|segunda línea" infra/n8n/README.md`,
  `grep -c "Resume project" infra/n8n/README.md`, `grep -c "nuevo y vacío" infra/n8n/README.md` y
  `grep -c "8d8d4569" infra/n8n/README.md` · Entonces imprimen `0` el primero y `1` o más cada uno de los otros tres; y
  el número de línea de la primera coincidencia de `grep -n "Import from File.*supabase-despierto.json" infra/n8n/README.md`
  es menor que el de la primera coincidencia de `grep -n -i "apaga.*cron" infra/n8n/README.md` (que existe): publicar
  el flujo va antes que apagar el cron del hosting
  · **Verifica:** los seis `grep` de arriba
- **C11** · Dado `docs/brain/infra-y-cuentas.md` tras el cambio · Cuando se corren
  `grep -c -E "00:00 UTC|no es un flujo: vive como servicio cron|Pendiente que Sergio dejó para después|el que falla es el cron" docs/brain/infra-y-cuentas.md`,
  `grep -E '^\| `supabase-despierto` \|' docs/brain/infra-y-cuentas.md`, `grep -E '^\| Que no se pause \|' docs/brain/infra-y-cuentas.md`
  y `grep -E '^\| `dev` \|' docs/brain/infra-y-cuentas.md` · Entonces el primero imprime `0`; el segundo imprime una
  sola línea, que contiene `8:00` y no contiene `Publicado`; el tercero, una línea que contiene `n8n` y `8:00`; y el
  cuarto, una línea que contiene `503`
  · **Verifica:** los cuatro `grep` de arriba

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado `alto`:** `n8n/workflows/pruebas/supabase-despierto.json` es alto por
  `riesgo.reglas_proyecto` (`n8n/workflows/**`): el gate no corre el flujo y se importa a mano en el n8n que mueve
  datos de producción. `src/app/api/salud/route.ts` (capa de servidor) y `src/lib/supabase.ts` son medio. Sin
  auto-merge; la etiqueta de revisión la pone el director.
- **Escrituras irreversibles:** ninguna. `estadoSalud` solo lee (`select=id&limit=1`); la fábrica no importa, publica
  ni ejecuta el flujo, no manda correos y no toca el cron del hosting. Ninguna migración.
- **Efecto en `dev`:** `dev` no tiene las variables de Supabase (brain §3, 16-dic-2026): su `/api/salud` pasa de 200 a
  503 con el mismo cuerpo. El flujo llama solo a `APP_URL` (`https://iapro.cl`, brain §4.1), así que no genera avisos.
- **Orden de los pasos de Sergio:** si apagara el cron antes de publicar el flujo, el proyecto quedaría sin ping; por eso
  C10 fija el orden. Mientras convivan, el proyecto recibe dos llamadas al día (inofensivo).
- **Seguridad:** el JSON no lleva secretos ni ids de credencial (C7); el correo nunca copia el cuerpo de la respuesta
  (C8). La guardia RN-15 sigue en verde sin excepciones (C9).
- **S1 · destinatario del correo:** se mantiene `EMAIL_REMITENTE` como remitente y destinatario. Fuente: issue §Notas
  («`BREVO_API_KEY` y `EMAIL_REMITENTE` ya existen en el n8n de iapro y el modelo los usa: ningún secreto nuevo») e
  `infra/n8n/README.md:54` (`EMAIL_REMITENTE` «recibe … los avisos de `supabase-despierto`»). `EMAIL_AVISOS_DUENO` es
  variable del servidor de la app, no de n8n (skill `plataforma-automatizacion` §Secretos; `src/lib/avisos.ts:6`).
- **S2 · botón «Resume project»:** el issue (§El problema 1) y el brain (§3, medido el 15-dic-2026) dicen «Resume
  project»; el modelo decía «Restore project». Manda lo medido.
- **S3 · cuerpo de `sin_configurar`:** sigue `{ ok: true, supabase: "sin_configurar" }`; la respuesta de Sergio cambia
  solo el código («que también responda 503»). RF-33 nombra los estados, no los códigos.
- **S4 · ningún chequeo de salud del hosting apunta a `/api/salud`:** el repo no tiene `railway.json`, `railway.toml` ni
  `nixpacks.toml` (Glob) y ningún documento de `docs/` nombra un healthcheck (Grep). Si el servicio `dev` tuviera
  configurado en el panel un healthcheck a `/api/salud`, sus despliegues fallarían con el 503: lo revisa Sergio al
  aprobar el PR.
- **S5 · la prueba del flujo se reescribe en el archivo que ya existe** (`src/lib/supabase-despierto.test.ts`) en vez de
  crear `supabase-despierto-n8n.test.ts` (propuesta de la recepción): el flujo no tiene nodo Code ni bloque puro en
  `n8n/codigo/`, y renombrar sería borrar un archivo (sube a medio por sí solo).
- **S6 · prueba de la ruta en `src/lib/`:** `vitest.config.mts` incluye `src/**/*.test.ts`, pero `connection()` de
  Next.js no corre fuera de una petición; por eso la lógica va a `estadoSalud` (C1–C3) y la ruta se mide con `grep` (C4).
- **Choque de fuentes (gana la skill, se reporta):** la skill `stack-app` §Tests dice que solo `src/lib/*.test.ts` entra
  en `vitest.config.mts`; el archivo real incluye `src/**/*.test.ts` (línea 10). No cambia esta spec.

## 7. Preguntas abiertas
- P1 · ¿Se actualizan RF-33 (columna de verificación: «Cron Runs» del hosting) y TBD-15 (cron del hosting a las 00:00
  UTC) de la Spec para decir que el ping es el flujo `supabase-despierto` del n8n de iapro a las 8:00 de Chile, con
  aviso por correo y 503 en `sin_configurar`? · **Bloquea:** no · **Se resuelve con:** un pedido de Sergio para la
  Spec (riesgo alto, `docs/_md/**`); issue.md §Respuestas excluye la Spec de esta tarea.
- P2 · Las skills `plataforma-datos` (§Supabase, «el servicio cron `supabase-despierto` de Railway») y
  `docs/decisiones-equipo.md:67` quedan desactualizadas cuando Sergio apague el cron · **Bloquea:** no · **Se resuelve
  con:** el bibliotecario o una sesión de Sergio (`.claude/**` no lo toca ningún agente; `decisiones-equipo.md` fuera
  del alcance).

## 8. Fuera de la Spec
- El correo de aviso cuando `/api/salud` no responde `ok`: RF-33 no lo pide; viene del issue (§Qué construir 1) como
  infraestructura y no cambia ningún comportamiento del embudo para la persona.
- El código 503 para `sin_configurar`: RF-33 nombra el estado pero no el código; lo fija issue.md §Respuestas.
- Mover el ping del hosting a n8n: TBD-15 lo deja abierto («se puede mover ahí cuando exista»); la Spec se pone al día
  aparte (P1).

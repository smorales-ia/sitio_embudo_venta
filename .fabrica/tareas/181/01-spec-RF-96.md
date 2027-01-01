# Spec · tarea 181 · RF-96 · aviso al dueño cuando la copia del estado de S1 se rinde (bloque 1 de la tanda)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #181 · **Bloque:** 1/2 (no base)

## 1. Objetivo
Si la salida `crm` de tipo `importar_estado_s1` (RF-61) se queda en `fallida` después de sus 5 intentos, la S1 deja de
mandar correos a todos y hoy solo queda una línea en los logs. Con este cambio, Sergio recibe **un** correo de servicio
en `EMAIL_AVISOS_DUENO` con el motivo del último intento y los pasos para reintentarla, así se entera ese mismo día y no
semanas después.

## 2. Contexto (fuentes)
- Spec §2.7 · **RF-96**: si `importar_estado_s1` queda `fallida` tras sus 5 intentos, la cola manda **una sola vez** un
  correo a `EMAIL_AVISOS_DUENO` con el motivo del último intento y qué hacer para reintentarla, por la cañería de avisos
  de servicio (`src/lib/avisos.ts`, salida `correo`, no mira el consentimiento de marketing). Pruebas que nombra:
  `src/lib/avisos.test.ts` «avisa cuando la importación de S1 queda fallida», «no avisa dos veces por la misma salida»,
  «sin `EMAIL_AVISOS_DUENO` queda solo en los logs», con `fetch` y reloj simulados.
- Spec §2.7 · **RF-61** (contexto): la salida única `crm:importar_estado_s1` la crea la migración
  `supabase/migrations/20261230120000_campana_segmentos.sql:120-122` (`lead_id` nulo); mientras no esté `hecha`, S1 y el
  segmento esperan (`importacionS1Hecha`, `src/lib/salidas.ts:441-454`).
- Spec §2.7 · **RF-63** (contexto): el otro aviso de servicio al dueño, sin baja (`src/lib/correos/asistencia.ts`,
  llamado desde `manejarPendientesSalidas`, `src/lib/salidas.ts:678-679`).
- Spec §6.3 · **RF-44**: la cola `salidas` con `MAX_INTENTOS = 5` (`src/lib/salidas.ts:34`), el paso a `fallida` en
  `cuerpoIntentoFallido` (`src/lib/salidas.ts:163-170`) y la entrega de `importar_estado_s1` en `pasadaCrm`
  (`src/lib/salidas.ts:504-512`); el alta idempotente por `clave` es `encolarSalida` (`src/lib/salidas.ts:778-804`).
- **RN-16** (skill `plataforma-automatizacion`): si Supabase o la cola fallan, nada se detiene y el dato queda en los logs.
- Spec §2.7.1 y diseño `docs/campana-marketing/01-diseno-construccion.md` §6: los textos de §2.7 viven en
  `src/content/email-campana.ts` con su prueba «tal cual» contra el diseño §6. **El diseño no trae el texto de este
  aviso** (Grep de `RF-96`, `import` y `aviso` en ese archivo: solo §6.7, el de asistencia): ver S1 y P1.
- Plan `docs/campana-marketing/02-plan-construccion-tandas.md` §4 «Tanda D» (líneas 115–126): «un correo a
  `EMAIL_AVISOS_DUENO`, una sola vez por salida, con el motivo y cómo reintentar»; `EMAIL_AVISOS_DUENO` ya está en Railway.
- Issue #181, Notas: decisión de Sergio del 30-dic-2026; sin enlace de baja; una sola vez por salida, no en cada pasada,
  guardando que ya se avisó; nunca el token ni ningún secreto; todo con `fetch` y reloj simulados.
- Reglas: **RO-03** (`docs/brain/reglas/tests.md`: un texto nuevo se prueba «tal cual» contra el documento del que sale);
  **RO-06** y **RO-08** (`docs/brain/reglas/salidas.md`: encolar antes de marcar y con una `clave` que absorba la
  repetición; la clave lleva el id del evento). Skills `plataforma-automatizacion` (cola, n8n no decide) y
  `plataforma-datos` (PostgREST con `fetch`).
- Secuencia de tandas: la tanda B (#152) figura cerrada en la fábrica y su código ya está en la rama
  (`pasadaAvisoAsistencia`, `src/lib/salidas.ts:13`). El mapa no marca ⚠ en RF-96. Sin adjuntos. Sin «Respuestas».

## 3. Alcance
**SÍ**
- Una función nueva en `src/lib/avisos.ts` (la cañería que nombra RF-96) que corre en cada `POST /api/salidas/pendientes`
  y nunca lanza:
  1. lee de `salidas` las filas con `tipo = importar_estado_s1` y `estado = fallida` (columnas `id` y `error`), con
     filtros solo `eq.` (más `select`, `order` y `limit`);
  2. por cada una, mira si ya existe la salida del aviso con clave `aviso_importacion_s1:<id de la salida fallida>`
     (`select=id&clave=eq.…&limit=1`); si existe, no hace nada más con esa fila (**«ya se avisó»**: la propia fila del
     aviso en `salidas` es la marca, como `asistio_aviso_en` en RF-63);
  3. si no existe, encola con `encolarSalida` una salida `destino = correo`, `tipo = aviso_importacion_s1`,
     `clave = aviso_importacion_s1:<id>`, sin `lead_id`, con `carga` = `{ destinatario, asunto, html, texto }` (sin
     `cabeceras` de baja y sin `etiqueta`); la `clave` única absorbe dos pasadas simultáneas (RO-06).
- El correo: los textos literales de la tabla «Textos del aviso» (§5), con el motivo = la columna `error` de la salida
  fallida (vacía o nula → «sin detalle», el mismo valor que ya usa `cuerpoIntentoFallido`), escapado en el HTML con
  `escapar`.
- Los textos van en `src/content/email-campana.ts` (constante y función que arma `{ asunto, texto, html }`, con el mismo
  marco HTML del aviso de asistencia) y, literales, en una sección nueva **§6.9** del diseño
  `docs/campana-marketing/01-diseno-construccion.md`, después de §6.8 y antes de `## 7.`, con su prueba «tal cual» (RO-03).
- Sin `EMAIL_AVISOS_DUENO` (ausente o solo espacios): no encola; deja **una línea** `logger.log` en JSON con
  `evento: "aviso_importacion_s1_sin_destinatario"`, `salida: <id>`, `asunto` y `texto`.
- Si la lectura de Supabase falla: log `logger.error` JSON `evento: "aviso_importacion_s1_supabase_fallido"` con `status`
  e `intentos`, sin encolar; si el alta falla: log `evento: "aviso_no_encolado"` con la `clave` (el formato de
  `aLosLogs`); la pasada siguiente lo reintenta con la misma clave. Sin configuración de Supabase (`null`): log
  `aviso_no_encolado` con su `motivo`, sin llamar a `fetch`.
- `manejarPendientesSalidas` (`src/lib/salidas.ts`) la llama después de `pasadaCrm` (así la misma pasada que deja la
  salida en `fallida` encola el aviso; n8n lo entrega en la pasada siguiente), fuera del bloque que exige `sitio`
  (el aviso no lleva enlaces), con `deps.supabase`, `deps.emailDueno`, `fetchImpl`, `sleep` y el `logger`. La respuesta
  de la ruta no cambia: `200 { salidas }`, falle o no el aviso.
- El encabezado de `src/lib/avisos.ts` dice que también arma el aviso de RF-96.

**NO**
- Ninguna migración ni columna nueva (`supabase/migrations/**`): la marca «ya se avisó» es la fila del aviso en
  `salidas` (S2).
- Ningún workflow ni cambio en `n8n/` (Spec §2.7: ningún workflow nuevo); el correo sale por `embudo-salidas` como
  cualquier salida `correo`.
- Reintentar sola la importación, reabrir la salida `fallida` desde la app o una ruta o botón para hacerlo (§8).
- Avisar de otras salidas `fallida` (`upsert_contacto`, `negocio`, `mover_negocio`, `correo`, `social`): RF-96 es solo
  `importar_estado_s1`.
- Un segundo aviso si, tras reintentarla a mano, la misma salida vuelve a quedar `fallida` (S2, P2).
- Tocar `src/app/api/salidas/pendientes/route.ts`: ya pasa `emailDueno` (líneas 23-24).
- Tocar `importacionS1Hecha`, `pasadaCrm`, `cuerpoIntentoFallido`, `encolarSalida`, `MAX_INTENTOS` o los límites de la cola.
- Cambiar los avisos de la demo (RF-48) o el de asistencia (RF-63), ni sus textos ni sus pruebas.
- Cambiar cualquier línea de `src/lib/integracion-*.test.ts` o de `src/lib/n8n-sin-negocio.test.ts`: si una falla por
  este bloque, es hallazgo para el aprobador (la prueba de integración de la tanda es INT-1).
- Cambiar la columna «Estado» de RF-96 en `docs/_md/` o correr `pnpm spec:mapa` (candado de `docs/_md/**`; lo hace la
  sesión que cierra la tanda, como en #152).
- Dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/avisos.ts` | modificar | función nueva de la pasada del aviso de RF-96; encabezado |
| `src/lib/avisos.test.ts` | modificar | C3 a C8 (`fetch`, reloj y logger simulados) |
| `src/content/email-campana.ts` | modificar | textos literales del aviso y su armado `{ asunto, texto, html }` |
| `src/content/email-campana.test.ts` | modificar | C1 y C2 |
| `docs/campana-marketing/01-diseno-construccion.md` | modificar | §6.9 nueva con los textos literales de la tabla «Textos del aviso» (entre §6.8 y `## 7.`) |
| `src/lib/salidas.ts` | modificar | llamada a la pasada del aviso dentro de `manejarPendientesSalidas`, después de `pasadaCrm` |
| `src/lib/salidas.test.ts` | modificar | C9 y C10 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 181`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/181/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio** (solo lo propio de esta tarea). En los ejemplos: salida fallida `id = 00000000-0000-4000-8000-000000000008`,
`error = "HubSpot respondió 503"`, destinatario inventado `dueno@ejemplo.cl`, Supabase `https://proyecto-prueba.supabase.co`.

- **C1** · Dado `src/content/email-campana.ts` con los textos del aviso de RF-96 y el diseño con su §6.9 · Cuando corre
  la prueba · Entonces cada uno de los 10 textos de la tabla «Textos del aviso» (asunto, introducción, rótulo, «sin
  detalle», título, pasos 1, 2 y 3, línea SQL y cierre) es exactamente el de la tabla, aparece en el diseño entre
  «### 6.9» y «## 7.» (normalizado como `disenoNormalizado`) y ninguno está vacío
  · **Verifica:** `src/content/email-campana.test.ts` › «RF-96 · C1 · los textos del aviso de la importación están tal cual en el diseño §6.9»
- **C2** · Dado el motivo `<b>HubSpot respondió 503</b>` · Cuando se arma el aviso · Entonces el `asunto` es
  «Los correos de seguimiento del Diagnóstico están detenidos»; el `texto` contiene, en este orden, la introducción,
  «Motivo del último intento: <b>HubSpot respondió 503</b>», «Para reintentarla:», el paso 1, el paso 2, la línea SQL,
  el paso 3 y el cierre; el `html` contiene `&lt;b&gt;HubSpot respondió 503&lt;/b&gt;` y no contiene `<b>HubSpot`; ni el
  `texto` ni el `html` contienen «baja» ni «unsubscribe»; con motivo `""` el texto dice
  «Motivo del último intento: sin detalle»
  · **Verifica:** `src/content/email-campana.test.ts` › «RF-96 · C2 · arma el aviso con el motivo escapado y sin baja»
- **C3** · Dado Supabase simulado que devuelve la salida fallida (`id` …008, `error` «HubSpot respondió 503») y ninguna
  salida con clave `aviso_importacion_s1:…008`, y `emailDueno = "dueno@ejemplo.cl"` · Cuando corre la pasada del aviso ·
  Entonces la primera llamada es un `GET` a `/rest/v1/salidas` con `tipo=eq.importar_estado_s1` y `estado=eq.fallida`,
  y hay exactamente un `POST` a `https://proyecto-prueba.supabase.co/rest/v1/salidas?on_conflict=clave` con
  `Prefer: resolution=ignore-duplicates,return=minimal` y cuerpo `{ destino: "correo", tipo: "aviso_importacion_s1",
  clave: "aviso_importacion_s1:00000000-0000-4000-8000-000000000008", carga }`, sin `lead_id`; `carga` tiene solo las
  claves `destinatario` (= `dueno@ejemplo.cl`), `asunto`, `html` y `texto`, y `carga.texto` contiene
  «Motivo del último intento: HubSpot respondió 503»; ninguna llamada va a `/rest/v1/leads`
  · **Verifica:** `src/lib/avisos.test.ts` › «RF-96 · C3 · avisa cuando la importación de S1 queda fallida»
- **C4** · Dado la misma salida fallida y un modelo de `salidas` en memoria que respeta la `clave` única · Cuando la
  pasada corre dos veces seguidas · Entonces la primera hace un `POST` y la segunda ninguno (su lectura por
  `clave=eq.aviso_importacion_s1:…008` encuentra la fila), y el modelo queda con una sola salida `aviso_importacion_s1`;
  gemelo: con otra salida fallida (`id` …009) en la segunda pasada, esa sí hace su `POST` con su propia clave
  · **Verifica:** `src/lib/avisos.test.ts` › «RF-96 · C4 · no avisa dos veces por la misma salida»
- **C5** · Dado la salida fallida y `emailDueno` `undefined` (y, en un segundo caso, `"  "`) · Cuando corre la pasada ·
  Entonces no hay ningún `POST` a `/rest/v1/salidas`; hay una línea de `logger.log` cuyo JSON tiene
  `evento: "aviso_importacion_s1_sin_destinatario"`, `salida: "00000000-0000-4000-8000-000000000008"`, el `asunto`
  y un `texto` que contiene «HubSpot respondió 503»; la promesa se resuelve sin lanzar
  · **Verifica:** `src/lib/avisos.test.ts` › «RF-96 · C5 · sin EMAIL_AVISOS_DUENO queda solo en los logs»
- **C6** · Dado Supabase simulado que responde `[]` a la lectura de fallidas (la importación está `pendiente` o `hecha`)
  · Cuando corre la pasada · Entonces hay un solo `GET`, ningún `POST` y ninguna línea de log con «aviso_importacion_s1»
  · **Verifica:** `src/lib/avisos.test.ts` › «RF-96 · C6 · sin salida fallida no avisa nada»
- **C7** · Dado (a) la lectura de fallidas respondiendo 503 en sus 2 intentos; (b) la lectura bien y el `POST` respondiendo
  503 en sus 2 intentos; (c) `supabase: null` · Cuando corre la pasada en cada caso · Entonces la promesa se resuelve
  sin lanzar; en (a) no hay `POST` y hay un `logger.error` con `evento: "aviso_importacion_s1_supabase_fallido"` y
  `status: 503`; en (b) hay un `logger.error` con `evento: "aviso_no_encolado"` y
  `clave: "aviso_importacion_s1:00000000-0000-4000-8000-000000000008"`, y una pasada siguiente con Supabase bien hace el
  `POST` con esa misma clave; en (c) `fetch` no se llama y hay un log `aviso_no_encolado`
  · **Verifica:** `src/lib/avisos.test.ts` › «RF-96 · C7 · si Supabase o la cola fallan queda en los logs y se reintenta»
- **C8** · Dado la clave de Supabase de prueba `sb_secret_prueba181` y un `error` «HubSpot respondió 401» · Cuando la
  pasada encola el aviso y, en otra corrida sin destinatario, lo deja en los logs · Entonces ni el cuerpo del `POST` ni
  ninguna línea de log contienen `sb_secret_prueba181`, «Bearer» ni «apikey», y `dueno@ejemplo.cl` aparece solo en
  `carga.destinatario` (ninguna línea de log lo trae); con dos relojes `ahora` distintos la clave es la misma
  · **Verifica:** `src/lib/avisos.test.ts` › «RF-96 · C8 · el aviso no lleva secretos y su clave no depende del reloj»
- **C9** · Dado `manejarPendientesSalidas` con firma válida, `emailDueno = "dueno@ejemplo.cl"`, **sin** `sitio`, la fila
  `importar_estado_s1` con `intentos: 4`, un CRM simulado cuyo `estadoCorreoS1` lanza «HubSpot respondió 503» y un
  Supabase simulado que, después del `PATCH` a `fallida`, devuelve esa fila en la lectura `estado=eq.fallida` · Cuando
  se llama la ruta · Entonces hay un `PATCH` con `{ intentos: 5, error: "HubSpot respondió 503", estado: "fallida" }`,
  después (en orden) un `POST` a `salidas?on_conflict=clave` con `clave: "aviso_importacion_s1:<id de esa fila>"` y
  `carga.texto` que contiene «HubSpot respondió 503», y la respuesta es `{ status: 200, body: { salidas: [] } }`
  · **Verifica:** `src/lib/salidas.test.ts` › «RF-96 · C9 · la pasada que deja la importación fallida encola el aviso»
- **C10** · Dado la misma ruta con la lectura de fallidas respondiendo 503 (las demás lecturas bien y una salida `correo`
  pendiente armable) · Cuando se llama la ruta · Entonces responde `200` con esa salida en `body.salidas` (la misma
  respuesta que sin el aviso) y hay un log `aviso_importacion_s1_supabase_fallido`
  · **Verifica:** `src/lib/salidas.test.ts` › «RF-96 · C10 · si el aviso falla la cola responde igual»
- **C11** · Dado el bloque construido · Cuando corre
  `pnpm vitest run src/lib/n8n-sin-negocio.test.ts src/lib/integracion-campana.test.ts src/lib/integracion-campana-c.test.ts src/lib/integracion-asistencia.test.ts`
  · Entonces sale en verde, y `git diff origin/dev...HEAD -- 'src/lib/integracion-*.test.ts' 'src/lib/n8n-sin-negocio.test.ts' ':(exclude).fabrica'`
  sale vacío (esos archivos no cambiaron)
  · **Verifica:** los dos comandos de este criterio, cada uno en su llamada

**Textos del aviso** (los fija esta spec; ver S1 y P1). Van literales en `src/content/email-campana.ts` y en el diseño §6.9:

| # | Texto |
|---|---|
| 1 · asunto | Los correos de seguimiento del Diagnóstico están detenidos |
| 2 · introducción | La copia del estado de la S1 desde el CRM falló 5 veces seguidas y la cola dejó de intentarla. Mientras no se haga, no sale ningún correo de seguimiento del Diagnóstico, ni el boletín. |
| 3 · rótulo | Motivo del último intento |
| 4 · sin motivo | sin detalle |
| 5 · título | Para reintentarla: |
| 6 · paso 1 | 1. Corrige primero el motivo de arriba. |
| 7 · paso 2 | 2. En Supabase, abre SQL Editor y New query, pega esta línea y aprieta Run: |
| 8 · SQL | update public.salidas set estado = 'pendiente', intentos = 0 where clave = 'crm:importar_estado_s1'; |
| 9 · paso 3 | 3. La cola vuelve a intentarla en su próxima pasada, dentro de 10 minutos. |
| 10 · cierre | Este aviso llega una sola vez. Si después de reintentarla vuelve a fallar, no llega otro: el motivo queda en los logs de Railway. |

El rótulo va como «Motivo del último intento: {motivo}». La línea 8 reabre la salida con los dos campos que mira la
pasada `crm` (`estado=eq.pendiente&intentos=lt.5`, `src/lib/salidas.ts:479`).

## 6. Riesgos y supuestos
- **Riesgo de datos:** una sola escritura nueva, un `INSERT` en `salidas` (destino `correo`) por salida fallida; el
  correo que n8n entrega no se puede deshacer, por eso la clave fija por salida y la lectura previa. No escribe en
  `leads`, no toca HubSpot ni n8n. Mientras la importación siga `fallida` y falte `EMAIL_AVISOS_DUENO`, la línea de log
  se repite en cada pasada (cada 10 min); con destinatario, el aviso suma hasta dos `GET` livianos por pasada.
- **Riesgo de seguridad:** el correo lleva el texto de la columna `error`, que hoy solo escriben mensajes de la app
  (`throw new Error` de `src/lib/proveedores/hubspot-crm.ts` y `pedirSupabase`) y ninguno lleva el token; la carga no
  lleva otra clave (C3, C8). La línea SQL del correo no es un secreto.
- **Nivel esperado: medio** — `src/lib/salidas.ts` está en `riesgo.reglas_proyecto` (medio) y el juicio de
  `plataforma-automatizacion` («cambiar lo que se encola en `salidas`» → al menos medio). Lo subiría a **alto** tocar
  `supabase/migrations/**`, `n8n/**`, `docs/_md/**`, `docs/brain/INDICE.md` o un `CLAUDE.md`. Carril `completo`
  (`src/content/**` es pantalla según `stack-app`).
- **S1 · textos:** el diseño §6 y la Spec no traen el texto literal del aviso; el contenido sí lo fija RF-96 (motivo y
  cómo reintentar) y el issue (sin baja, sin secretos). Esta spec propone el texto de la tabla «Textos del aviso», que el
  constructor copia al diseño §6.9 y a `email-campana.ts`; Sergio lo corrige en la revisión (`CLAUDE.md` «Cómo
  trabajar» 7). La línea SQL sigue la forma en que Sergio ya corre SQL en Supabase (`docs/guias/tus-pasos.md:82`).
- **S2 · «una sola vez por salida»:** la marca es la fila `aviso_importacion_s1:<id>` en `salidas`, sin columna nueva
  (la clave única ya la hace idempotente, `src/lib/salidas.ts:778-804`). Como la clave lleva el id de la salida y no el
  de cada caída, si Sergio la reabre con la línea SQL y vuelve a quedar `fallida`, **no llega un segundo aviso**: así lo
  pide RF-96 («una sola vez»), lo dice el cierre del correo, y se aparta de RO-08 (clave por evento); queda en P2.
- **S3 · dónde va:** en `src/lib/avisos.ts`, que es el archivo que nombra RF-96, aunque hoy ese archivo sea de RF-48 y
  el aviso de RF-63 viva en `src/lib/correos/asistencia.ts` (la recepción lo anotó). `avisos.ts` importa de
  `salidas.ts` y `salidas.ts` importará de `avisos.ts`: es la misma dependencia circular que ya tiene
  `correos/asistencia.ts` y funciona porque solo se usa al llamar.
- **S4 · modelos de integración:** las pruebas de integración modelan PostgREST con `eq.`, `in.(…)`, `lt.`… y lanzan
  «filtro no modelado» con otro operador (p. ej. `src/lib/integracion-cerebro.test.ts:88-95`); por eso la pasada usa solo
  `eq.` y las reservadas `select`, `order`, `limit`. Si alguna igual se rompe, no se ajusta aquí (§3 NO).
- **S5 · cuándo llega:** el aviso se encola en la pasada que deja la salida `fallida` y n8n lo entrega en la siguiente
  (hasta 10 min después), igual que el aviso de asistencia.

## 7. Preguntas abiertas
- P1 · ¿Te sirve el texto del aviso de la tabla «Textos del aviso» (asunto «Los correos de seguimiento del Diagnóstico están detenidos», el
  motivo y los 3 pasos con la línea para pegar en Supabase), o prefieres otras palabras? · **Bloquea:** no ·
  **Se resuelve con:** Spec RF-96 fija el contenido; el diseño §6 no trae el texto (S1).
- P2 · Si reintentas la importación y vuelve a fallar, ¿quieres un segundo aviso? Hoy la spec dice que no (RF-96: «una
  sola vez»). · **Bloquea:** no · **Se resuelve con:** Spec RF-96; otro aviso por cada caída pide cambiar la clave
  (RO-08) en un pedido aparte.

## 8. Fuera de la Spec
- Un botón o una ruta para reintentar la importación desde el correo, sin entrar a Supabase: la Spec no lo pide.
- Avisar al dueño de cualquier otra salida que quede `fallida` (contactos, negocios, correos, redes).
- Marcar RF-96 como construido en la Spec y regenerar el mapa (sesión de cierre de la tanda).

# Spec · tarea 181 · INT-1 · integración de la tanda D (aviso al dueño cuando la copia del estado de S1 se rinde)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #181 (tanda, bloque 2 de 2: integración)

## 1. Objetivo
Probar por las rutas reales, juntas, las piezas que el bloque 1 (RF-96) construye por separado. El recorrido completo:
- la copia del estado de S1 (`importar_estado_s1`, RF-61) falla 5 pasadas seguidas y queda `fallida`, y mientras tanto S1
  no manda nada;
- esa misma pasada encola **un** aviso a `EMAIL_AVISOS_DUENO`, y la siguiente se lo entrega a n8n armado para Brevo, sin baja;
- si Sergio sigue los pasos del correo, la copia se hace y S1 vuelve a mandar; si vuelve a fallar, no llega otro aviso;
- sin destinatario, con Supabase caído o sin firma, nadie queda bloqueado y nada sale dos veces.

## 2. Contexto (fuentes)
- **Spec de la tanda** (esta spec la cita por `RF-96 · Cn` y no la redefine): `.fabrica/tareas/181/01-spec-RF-96.md`
  (bloque 1). Trae:
  - la pasada del aviso en `src/lib/avisos.ts`, con su lectura `tipo=eq.importar_estado_s1&estado=eq.fallida`, la marca
    «ya se avisó» (la propia fila `aviso_importacion_s1:<id>`) y el alta por `encolarSalida` (§3 SÍ, C3, C4);
  - la carga `{ destinatario, asunto, html, texto }`, sin `cabeceras` ni `etiqueta` (C3);
  - los logs `aviso_importacion_s1_sin_destinatario` (C5), `aviso_importacion_s1_supabase_fallido` y `aviso_no_encolado` (C7);
  - la llamada desde `manejarPendientesSalidas`, después de `pasadaCrm` y fuera del bloque que exige `sitio` (C9, C10);
  - la tabla «Textos del aviso» (asunto, rótulo «Motivo del último intento», título «Para reintentarla:», línea SQL y
    cierre) y su armado (C1, C2).
- **Spec §2.7 · RF-96** (el aviso, una sola vez, por la cañería de avisos de servicio, sin mirar el consentimiento) y
  **RF-61** (mientras la copia no esté `hecha`, S1 no manda nada). **Spec §6.3 · RF-44** (cola `salidas`, `MAX_INTENTOS`,
  `armarSalida`, `POST /api/salidas/hecha`) y **RN-16** (nadie se queda sin avanzar). **Spec §2.6 · RF-36**: `POST
  /api/email/brevo` «solo cambia a contactos de la secuencia; lo demás se acusa con 200 sin escribir». El mapa no marca ⚠
  en RF-96, RF-61 ni RF-44.
- **Código medido (FA-48):**
  - `manejarPendientesSalidas` (`src/lib/salidas.ts:597-685`): primero lee y arma `correo` y `social`, después
    `pasadaCrm`, después `importacionS1Hecha` y la pasada de segmentos, y al final, con `sitio`, S1, SE y el aviso de
    asistencia. La primera lectura fallida responde 502 antes de todo lo demás (`:617-620`). Por eso lo que encola una
    pasada sale armado en la siguiente.
  - `pasadaCrm` lee solo `estado=eq.pendiente&intentos=lt.5` (`:479`) y, con `importar_estado_s1`, suma el intento con
    `cuerpoIntentoFallido`, que al quinto pone `estado: "fallida"` (`:163-170`, `:504-512`). Sin CRM (`null`) la salida
    espera sin gastar intentos (`:506`).
  - `estadoCorreoS1` de `src/lib/proveedores/hubspot-crm.ts:394-405` lanza «HubSpot no devolvió el estado de S1 (estado
    <n>, <k> intentos)»; un 401 no se reintenta (`src/lib/hubspot.ts:66-67`, `:121`), así que da «estado 401, 1 intentos».
  - `pedirSupabase` (`src/lib/salidas.ts:110-149`) hace 1 reintento en 5xx, con 300 ms de espera.
  - `armarSalida` (`src/lib/salidas.ts:257-276`): sin `etiqueta` usa el `tipo`, y sin `cabeceras`, `{}`.
    `mensajeBrevoSalida` (`n8n/codigo/salidas.mjs:19-30`) pone `headers: salida.cabeceras` y `tags: [salida.etiqueta]`.
  - `manejarEventoBrevo` (`src/lib/email/rutas.ts:138-161`): un evento cuya etiqueta no es de una secuencia medida se
    acusa sin escribir (`codigoCorreoDelEvento`, `src/lib/correos/secuencia-escritura.ts:779-785`).
  - El modelo de Supabase en memoria, el doble de HubSpot y las rutas reales con `vi.stubEnv` son el patrón de
    `src/lib/integracion-campana.test.ts` (líneas 80-312, 363-402 y 488-591). Ese archivo sirve de ejemplo y no se
    importa, porque es un archivo de pruebas.
- Plan `docs/campana-marketing/02-plan-construccion-tandas.md` §4 «Tanda D» (líneas 115-126) y §1 (líneas 37-40: «Riesgo
  alto siempre»). Cuerpo del issue #181 («Notas»): «Sale UNA SOLA VEZ por salida, no en cada pasada», «nunca el token ni
  ningún secreto», «Todo con fetch y reloj simulados».
- Reglas: **RO-06** y **RO-08** (`docs/brain/reglas/salidas.md`). Skills `plataforma-automatizacion` (cola, n8n no
  decide) y `plataforma-datos` (fetch simulado, sin el proyecto de producción).
- Sin adjuntos, sin ADR del tema y sin «Respuestas» en el issue. Ninguna otra spec deja nada a esta (Grep `→ #181` en
  `.fabrica/tareas/*/01-spec*.md`: sin resultados).

## 3. Alcance
**SÍ**
- Un test de integración nuevo, `src/lib/integracion-aviso-importacion.test.ts`, con estas piezas:
  - un Supabase en memoria con `leads`, `citas`, `salidas`, `correo_eventos` y `lead_eventos`, la RPC
    `importar_estado_s1`, los filtros de PostgREST que usan las rutas, `on_conflict` con `ignore-duplicates` y los dos
    triggers de `leads` simulados con las columnas leídas de `supabase/migrations/20261230120000_campana_segmentos.sql`,
    como en `integracion-campana.test.ts`;
  - un doble de HubSpot (`https://api.hubapi.com`) cuya búsqueda de contactos responde 401 o bien, según el caso;
  - `fetch` global, reloj (`vi.setSystemTime`) y logger (`console.log` y `console.error` espiados) simulados;
  - las rutas reales `src/app/api/salidas/pendientes/route.ts`, `src/app/api/salidas/hecha/route.ts` y
    `src/app/api/email/brevo/route.ts`, más `mensajeBrevoSalida` y `firmar` de `n8n/codigo/salidas.mjs`.
- Las clases de la skill `spec-factory` §Tanda que la tanda toca: `estados` (C1, C4, C5, C6, C7 y C9), `documentos` (C2
  y C3) y `permisos` (C8). `navegación` no aplica (§6).
- Que lo que la tanda no debía cambiar siga igual y en verde (C10).

**NO**
- Rehacer el bloque 1. Si falla un criterio de RF-96 que esta spec solo recorre, se arregla en su bloque, no aquí.
- Cualquier comportamiento nuevo: otro correo, otro texto, otra columna, una migración, otra ruta, un workflow de n8n
  (Spec §2.7: «ni ningún workflow nuevo de n8n») o un segundo aviso por caída (`01-spec-RF-96.md` §3 NO y S2).
- Cambiar cualquier línea de las integraciones que ya existen (`src/lib/integracion-campana.test.ts`,
  `-campana-c`, `-asistencia`, `-cerebro`, `-escritura`, `-seguimiento`, `-conversion`, `-redes`) o de
  `src/lib/n8n-sin-negocio.test.ts`. Si una falla por la tanda, es hallazgo para el aprobador.
- Cambiar la columna «Estado» de RF-96 en `docs/_md/` o correr `pnpm spec:mapa` (candado de `docs/_md/**`; lo hace la
  sesión que cierra la tanda, §6).
- Encender o configurar nada fuera del repo (Railway, n8n, Brevo, HubSpot).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/integracion-aviso-importacion.test.ts` | crear | tests de C1 a C9: recorrido de la tanda con Supabase y HubSpot en memoria, reloj, logger y las rutas reales |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 181`; no se repiten abajo):
CE1 el diff solo trae archivos de §4, de la §4 del bloque 1 y de `.fabrica/tareas/181/` · CE2 ninguna línea agregada
con un secreto · CE3 `brain:check` sin errores · CE4 no aplica (no hay plantillas copia de producción).

**Datos de las pruebas** (inventados):

*Configuración*
- Supabase `https://abcdefghijklmnopqrst.supabase.co`; HubSpot `https://api.hubapi.com`.
- Con `vi.stubEnv`: `SITIO_URL = https://sitio-prueba.cl`, `CRM_PROVEEDOR = hubspot`, `EMAIL_AVISOS_DUENO =
  dueno@ejemplo.cl`, y `SUPABASE_URL` con la dirección de arriba.
- `HUBSPOT_TOKEN`, `N8N_HMAC_SECRET`, `BREVO_WEBHOOK_TOKEN` y `SUPABASE_SECRET_KEY` (esta con prefijo `sb_secret_`) se
  generan en el test con `randomBytes`, nunca escritos en el archivo.

*Semilla*
- Un lead, «Ana»: id `00000000-0000-4000-8000-000000000001`, «Ana Prueba», `ana@ejemplo.cl`, `telefono =
  +56900000000`, `oferta = diagnostico`, `calificacion = califica`, `consentimiento_marketing = true`, creado 3 horas
  antes de P(1), `hubspot_sincronizado = true` y las columnas de correo nulas.
- La salida que crea la migración: `destino = crm`, `tipo = importar_estado_s1`, `clave = crm:importar_estado_s1`,
  `estado = pendiente`, `intentos = 0`.
- HubSpot: `POST /crm/v3/objects/contacts/search` responde 401 mientras «HubSpot caído» esté activo y, si no, `{ results:
  [] }`; `POST /crm/v3/objects/contacts/batch/upsert` responde `{ status: "COMPLETE" }`.

*Acciones y atajos*
- **P(n)** = `POST /api/salidas/pendientes` firmado con `N8N_HMAC_SECRET`, con el reloj en `2027-01-05T13:00:00Z` (martes,
  10:00 en Chile) más `(n - 1) × 10` minutos. Después, cada salida `correo` que devolvió se confirma en
  `POST /api/salidas/hecha` firmado, con `idExterno` `brevo-<k>`.
- **MOTIVO** = «HubSpot no devolvió el estado de S1 (estado 401, 1 intentos)».
- **«Avisos»** = las filas de `salidas` con `tipo = aviso_importacion_s1`. **«Altas del aviso»** = las llamadas `POST` a
  `/rest/v1/salidas?on_conflict=clave` cuyo cuerpo trae `tipo = "aviso_importacion_s1"`.
  **«Búsquedas»** = las llamadas a `/crm/v3/objects/contacts/search`.
- **«La línea de Sergio»** = la línea de `carga.texto` del aviso que empieza con `update public.salidas`. Para
  aplicarla al modelo, se leen de ella con una expresión regular los valores de `estado`, `intentos` y la `clave` del
  `where`, y se escriben en la fila de esa clave.

**Regla común de C1 a C9** (cada caso la afirma como su último `expect`, sobre los dos espías): ninguna línea que
recibieron `console.log` o `console.error` durante el caso contiene `@ejemplo.cl`, «Ana Prueba», `+56900000000` ni el
valor de ninguno de los cuatro secretos. Fuente: RF-96 · C8 e issue #181 («nunca el token ni ningún secreto»).

**Del cambio:**
- **C1** · Dado la semilla con HubSpot caído · Cuando corren P(1) a P(8) · Entonces:
  - tras P(1) a P(4), la salida `crm:importar_estado_s1` queda `pendiente` con `intentos` 1, 2, 3 y 4, y no hay ningún
    aviso;
  - tras P(5), queda `{ estado: "fallida", intentos: 5, error: MOTIVO }` y hay exactamente un aviso:
    - `clave = aviso_importacion_s1:<id de la salida crm:importar_estado_s1>`;
    - `destino = correo`, `estado = pendiente` y `lead_id` nulo;
  - la respuesta de P(5) no trae ningún aviso; la de P(6) trae exactamente una salida con `tipo = aviso_importacion_s1`
    y `destinatario = dueno@ejemplo.cl`, y tras confirmarla el aviso queda `estado = hecha` con `id_externo` `brevo-<k>`;
  - al final de P(8): 5 búsquedas, 1 alta del aviso y 1 aviso;
  - en ninguna de las ocho pasadas aparece una salida con clave que empiece con `secuencia:`, y Ana sigue con
    `correo_secuencia` nulo;
  - los logs contienen `s1_esperando_importacion`.

  · **Integración:** estados (une RF-96 · C3, C4 y C9 con RF-61 `importacionS1Hecha` y RF-44 `cuerpoIntentoFallido` y
  `POST /api/salidas/hecha`)
  · **Verifica:** `src/lib/integracion-aviso-importacion.test.ts` › «INT-1 · C1 · la copia se rinde, S1 calla y sale un solo aviso»
- **C2** · Dado el aviso que devolvió P(6) en C1 · Cuando se pasa por `mensajeBrevoSalida(salida, "marketing@ejemplo.cl",
  "respuestas@ejemplo.cl")` · Entonces:
  - `to` es exactamente `[{ email: "dueno@ejemplo.cl" }]`, `subject` es «Los correos de seguimiento del Diagnóstico están detenidos»,
    `headers` es `{}` y `tags` es `["aviso_importacion_s1"]`;
  - `textContent` contiene «Motivo del último intento: » seguido de MOTIVO, «Para reintentarla:», la línea `update
    public.salidas set estado = 'pendiente', intentos = 0 where clave = 'crm:importar_estado_s1';` y el cierre de la tabla
    «Textos del aviso» de `01-spec-RF-96.md`;
  - `textContent` no contiene `http`; ni `textContent` ni `htmlContent` contienen «baja», «unsubscribe», `/email/baja`
    ni `?t=`;
  - el `JSON.stringify` del mensaje y el de la carga de la fila del aviso no contienen `ana@ejemplo.cl`, «Ana Prueba»,
    `+56900000000`, «Bearer», «apikey» ni el valor de ninguno de los cuatro secretos.

  · **Integración:** documentos (une RF-96 · C2, C3 y C8 con RF-44 `armarSalida` y `mensajeBrevoSalida` de
  `n8n/codigo/salidas.mjs`)
  · **Verifica:** `src/lib/integracion-aviso-importacion.test.ts` › «INT-1 · C2 · el aviso sale armado para Brevo, al dueño, sin baja ni secretos»
- **C3** · Dado el estado tras C1 · Cuando llegan a `POST /api/email/brevo`, con `Authorization: Bearer
  <BREVO_WEBHOOK_TOKEN>`, tres eventos de `dueno@ejemplo.cl` con `tags: ["aviso_importacion_s1"]` (`opened`, `spam` y
  `unsubscribed`), uno por llamada · Entonces:
  - cada llamada responde 200;
  - durante las tres llamadas, `correo_eventos` no suma ninguna fila y no hay ninguna llamada `PATCH` ni `POST` a
    `/rest/v1/leads` ni ninguna a `https://api.hubapi.com`;
  - la fila de Ana queda igual que antes de las tres llamadas (`consentimiento_marketing = true`).

  · **Integración:** documentos (une RF-96, «no mira el consentimiento de marketing», con RF-36, «lo demás se acusa con 200
  sin escribir»)
  · **Verifica:** `src/lib/integracion-aviso-importacion.test.ts` › «INT-1 · C3 · lo que Brevo avisa del aviso no toca a ningún lead»
- **C4** · Dado el estado tras C1 · Cuando HubSpot vuelve, se aplica la línea de Sergio al modelo y corren P(9) a P(11)
  · Entonces:
  - la línea de Sergio da `estado = pendiente`, `intentos = 0` y `clave = crm:importar_estado_s1`, y tras aplicarla esa
    salida queda `pendiente` con 0 intentos;
  - tras P(9), la salida queda `hecha` y van 6 búsquedas;
  - al final, Ana tiene `correo_secuencia = s1` y existe la salida `secuencia:<id de Ana>:s1-e1`;
  - siguen siendo 1 alta del aviso y 1 aviso, y en P(9) a P(11) no hay ninguna línea de log con «aviso_importacion_s1».

  · **Integración:** estados (une RF-96 · C2, la línea SQL, con el filtro de `pasadaCrm` `src/lib/salidas.ts:479` y con
  RF-61)
  · **Verifica:** `src/lib/integracion-aviso-importacion.test.ts` › «INT-1 · C4 · los pasos del correo reabren la copia y S1 vuelve a mandar»
- **C5** · Dado el estado tras C1 · Cuando se aplica la línea de Sergio con HubSpot **todavía** caído y corren P(9) a P(14)
  · Entonces:
  - tras P(13), la salida `crm:importar_estado_s1` vuelve a quedar `{ estado: "fallida", intentos: 5 }`;
  - al final van 10 búsquedas, pero sigue habiendo 1 alta del aviso y 1 aviso, en estado `hecha`;
  - ninguna respuesta de P(9) a P(14) trae una salida con `tipo = aviso_importacion_s1`.

  Así se cumple el cierre del correo: «Este aviso llega una sola vez». En cada pasada siguiente, mientras la salida
  siga `fallida`, el código deja la línea `aviso_importacion_s1_ya_avisado` con el motivo: es la que hace verdadera
  la segunda mitad del cierre («el motivo queda en los logs»). No contradice C4 ni C5.

  · **Integración:** estados (une RF-96 · C4 y S2 con el reintento a mano de C4)
  · **Verifica:** `src/lib/integracion-aviso-importacion.test.ts` › «INT-1 · C5 · si vuelve a fallar no llega un segundo aviso»
- **C6** · Dado la semilla con HubSpot caído y `EMAIL_AVISOS_DUENO = ""` · Cuando corren P(1) a P(6), se pone
  `EMAIL_AVISOS_DUENO = dueno@ejemplo.cl` y corren P(7) a P(9) · Entonces:
  - tras P(6), la salida `crm:importar_estado_s1` está `fallida`, no hay ningún aviso ni ninguna alta del aviso, y hay
    exactamente 2 líneas de log con `"evento":"aviso_importacion_s1_sin_destinatario"` (una de P(5) y otra de P(6)),
    cada una con `salida` igual al id de esa salida;
  - cada respuesta de P(1) a P(6) es 200;
  - tras P(7) hay exactamente un aviso; la respuesta de P(8) lo trae con `destinatario = dueno@ejemplo.cl`;
  - al final de P(9) siguen siendo 1 aviso y 1 alta del aviso.

  · **Integración:** estados (une RF-96 · C5 con C3 y C4; plan §4 «Tanda D», `EMAIL_AVISOS_DUENO` en Railway)
  · **Verifica:** `src/lib/integracion-aviso-importacion.test.ts` › «INT-1 · C6 · sin destinatario queda en los logs y avisa cuando llega»
- **C7** · Dado la semilla con HubSpot caído, y en P(5) el modelo respondiendo 503 solo a las altas del aviso ·
  Cuando corren P(1) a P(5), en P(6) Supabase responde 500 a todo, y después corren P(7) y P(8) con Supabase bien ·
  Entonces:
  - P(5) responde 200, la salida `crm:importar_estado_s1` queda `fallida`, hay 2 altas del aviso (la primera y su
    reintento), ningún aviso y un log `logger.error` con `"evento":"aviso_no_encolado"` y la `clave`
    `aviso_importacion_s1:<id de la salida>`;
  - P(6) responde 502 y no crea ningún aviso;
  - tras P(7) hay exactamente un aviso con esa misma clave; P(8) lo devuelve armado;
  - al final hay exactamente un aviso.

  · **Integración:** estados (camino de error: RN-16 y RO-06; une RF-96 · C7 y C10 con la respuesta 502 de
  `manejarPendientesSalidas`)
  · **Verifica:** `src/lib/integracion-aviso-importacion.test.ts` › «INT-1 · C7 · con Supabase caído nada se pierde ni sale dos veces»
- **C8** · Dado el estado tras P(5) de C1 (salida `fallida` y un aviso `pendiente`) · Cuando:
  - (a) se llama `POST /api/salidas/pendientes` con `X-Iapro-Firma` calculada con otra clave;
  - (b) se llama `POST /api/salidas/hecha` con `{ id: <id del aviso>, idExterno: "brevo-x" }` y la firma calculada con
    otra clave;
  - (c) se llama `POST /api/salidas/pendientes` sin el encabezado `X-Iapro-Firma`.

  · Entonces:
  - (a), (b) y (c) responden 401;
  - ninguna de las tres hace una llamada de `fetch` a la dirección de Supabase ni a `https://api.hubapi.com`;
  - el aviso sigue `pendiente`, sigue habiendo 1 aviso y la salida `crm:importar_estado_s1` sigue igual;
  - una P(6) firmada bien después de las tres devuelve el aviso.

  Además, en C1 a C7, todo aviso tiene `carga.destinatario = dueno@ejemplo.cl`, y ninguna salida con `destinatario =
  ana@ejemplo.cl` tiene `tipo = aviso_importacion_s1` (cada caso lo afirma al final).

  · **Integración:** permisos (la interfaz no tiene sesión ni roles; une la firma HMAC de RF-44 con RF-96 · C3. Ver §6 S1)
  · **Verifica:** `src/lib/integracion-aviso-importacion.test.ts` › «INT-1 · C8 · sin la firma de n8n nada se lee, se avisa ni se marca»
- **C9** · Dado la semilla con `HUBSPOT_TOKEN = ""` (el CRM queda sin token) · Cuando corren P(1) a P(6) · Entonces:
  - la salida `crm:importar_estado_s1` sigue `pendiente` con 0 intentos;
  - no hay ningún aviso, ninguna alta del aviso, ninguna búsqueda, ni ninguna línea de log con «aviso_importacion_s1»;
  - los logs contienen `s1_esperando_importacion`.

  Una copia que **espera** no es una que se rindió: el aviso es solo para la `fallida`.

  · **Integración:** estados (une RF-96 · C6 con RF-61 y `pasadaCrm`, `src/lib/salidas.ts:506`)
  · **Verifica:** `src/lib/integracion-aviso-importacion.test.ts` › «INT-1 · C9 · una copia que espera no genera aviso»
- **C10** · Dado la rama con los dos bloques · Cuando corren, después de `test -d node_modules || pnpm install
  --frozen-lockfile`, estos dos comandos, cada uno en su llamada:
  - `pnpm vitest run src/lib/integracion-aviso-importacion.test.ts src/lib/avisos.test.ts src/lib/salidas.test.ts src/lib/salidas-rutas.test.ts src/lib/salidas-n8n.test.ts src/lib/n8n-sin-negocio.test.ts src/content/email-campana.test.ts src/lib/email/rutas.test.ts src/lib/correos src/lib/integracion-campana.test.ts src/lib/integracion-campana-c.test.ts src/lib/integracion-asistencia.test.ts src/lib/integracion-cerebro.test.ts src/lib/integracion-escritura.test.ts src/lib/integracion-seguimiento.test.ts src/lib/integracion-conversion.test.ts src/lib/integracion-redes.test.ts`
  - `git diff --name-only origin/dev...HEAD -- 'n8n' 'supabase/migrations' 'content/legal' 'docs/_md' 'src/app/api' 'src/lib/correos' 'src/lib/proveedores' 'src/lib/email' 'src/lib/integracion-campana.test.ts' 'src/lib/integracion-campana-c.test.ts' 'src/lib/integracion-asistencia.test.ts' 'src/lib/integracion-cerebro.test.ts' 'src/lib/integracion-escritura.test.ts' 'src/lib/integracion-seguimiento.test.ts' 'src/lib/integracion-conversion.test.ts' 'src/lib/integracion-redes.test.ts' 'src/lib/n8n-sin-negocio.test.ts' ':(exclude).fabrica'`

  · Entonces:
  - el primero termina sin ningún `failed`;
  - el segundo no imprime nada: no cambian n8n, las migraciones, los legales, la Spec, las rutas, S1, S2, S3 y S4, el
    aviso de asistencia, los adaptadores, el webhook de Brevo ni las integraciones de las tandas anteriores.

  · **Verifica:** los dos comandos exactos de arriba. Son comandos y no tests porque miden la suite y el diff de la rama.

## 6. Riesgos y supuestos
- **No aplica: navegación** — la tanda no crea ni cambia pantallas ni enlaces: el aviso no lleva enlaces
  (`01-spec-RF-96.md` §3 SÍ, «el aviso no lleva enlaces»; C2 de esta spec lo mide) y los pasos para reintentar son una
  línea para pegar en Supabase (`01-spec-RF-96.md` §5, tabla «Textos del aviso», línea 8).
- **Riesgo de datos (irreversible):** esta spec solo agrega un test en memoria. Nunca habla con el proyecto
  `embudo-iapro` (`ymoppdobhtffxoojkskt`), con el portal `52065410`, con el n8n **iapro** · **PRODUCCIÓN** ni con Brevo.
  Lo irreversible lo trae el bloque 1:
  - en producción, cada aviso es un correo real a Sergio (uno por salida fallida, por la clave fija);
  - el único `INSERT` nuevo es esa fila de `salidas`.
- **Nivel esperado:** **medio** por el script, que lo sube por `src/lib/salidas.ts` (`riesgo.reglas_proyecto`). Este
  bloque solo agrega un test, que es bajo.
  - El juicio del revisor-riesgo lo puede subir a **alto**: la tanda cambia lo que la cola manda (skill
    `plataforma-automatizacion`, «revisor-riesgo») y el plan §1 (líneas 37-40) pide «Riesgo alto siempre» para las
    tandas de la campaña, porque el gate no verifica el correo que sale.
  - Lo subirían también tocar `supabase/migrations/**`, `n8n/**`, `docs/_md/**`, `docs/brain/INDICE.md` o un `CLAUDE.md`.
  - Carril: el del bloque 1 (`completo`, por `src/content/**`).
- **Pasos fuera del PR:**
  1. Nada que encender: `EMAIL_AVISOS_DUENO` ya está en Railway (plan §4 «Tanda D»). Si faltara, el aviso queda en
     los logs (C6).
  2. Al cerrar la tanda, una sesión local cambia en la Spec la columna «Estado» de RF-96 (§2.7) y corre `pnpm spec:mapa`.
- **S1 · `permisos` sin roles:** la interfaz no tiene sesión ni roles (skill `stack-app` §Pantalla y servidor). La única
  puerta de la tanda es la cola, firmada por n8n (RF-44), y el único destinatario posible es `EMAIL_AVISOS_DUENO`. La
  clase se verifica con esas dos cosas (C8), con el mismo criterio que `.fabrica/tareas/151/01-spec-INT-1.md` S2 y
  `.fabrica/tareas/152/01-spec-INT-1.md` S1.
- **S2 · El 401 de HubSpot:** se usa un 401 para la caída porque no se reintenta (`src/lib/hubspot.ts:66-67`, `:121`):
  cada pasada hace una sola búsqueda y MOTIVO es fijo. Con un 503 el recorrido sería el mismo, pero con 3 búsquedas por
  pasada y esperas reales de reintento.
- **S3 · El modelo en memoria no es la base:** filtros, triggers y `on_conflict` se simulan como en
  `integracion-campana.test.ts`. Si el modelo y la migración se separan, manda la migración: por eso las columnas de los
  triggers se leen del archivo. La línea de Sergio se aplica al modelo leyendo sus valores del correo, no copiándolos:
  así C4 falla si el texto del correo y la clave real se separan.
- **S4 · Fechas:** P(1) es el martes 5 de enero de 2027 a las 10:00 de Chile, y P(14) cae a las 12:10 del mismo día:
  todas en horario hábil (RN-11) y en día no feriado. Si el calendario de feriados marcara ese día, C4 mide «al final» y
  no la pasada exacta del `s1-e1`.
- **S5 · Bloque parcial:** si el bloque 1 quedó PARCIAL, el criterio que lo une falla y lo dice; no se arregla aquí (§3 NO).

## 7. Preguntas abiertas
Ninguna. Las dos del bloque 1 (`01-spec-RF-96.md` §7 P1 sobre el texto del aviso y P2 sobre el segundo aviso) siguen
abiertas para Sergio y no bloquean. Si él cambia el texto, C2 sigue la tabla nueva. Si pide un segundo aviso por caída,
C5 cambia en ese pedido aparte.

## 8. Fuera de la Spec
- Un botón o una ruta para reintentar la importación desde el correo, sin entrar a Supabase (`01-spec-RF-96.md` §8).
- Medir en `correo_eventos` las aperturas del aviso: el aviso no es marketing y RF-36 lo acusa sin escribir (C3).
- Poner al día la skill `plataforma-automatizacion` (su tabla de la cola no nombra el tipo `aviso_importacion_s1`).
  `.claude/` está fuera del alcance de la fábrica: lo recoge el bibliotecario o Sergio.

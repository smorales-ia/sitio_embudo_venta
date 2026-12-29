# Spec · bloque 6/6 · integración (tarea 142)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «INT-1 · C1». -->

- **Bloque:** 6/6 · **RF:** INT-1 · **Base:** no

---

<!-- 01-spec-INT-1.md -->
# Spec · tarea 142 · INT-1 · integración de la tanda E (publicar, responder en redes, purgar y política)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #142 (tanda E, bloque 6 de 6: integración)

## 1. Objetivo
Probar juntas las piezas que los bloques 1 a 5 construyeron por separado: las publicaciones que carga la migración
(RF-57) salen por `embudo-publicaciones` y las rutas de RF-58; un comentario con ESCRITURA en esa publicación llega por el
webhook de RF-59, se guarda solo con lo que permite RN-23, y la respuesta sale armada por la cola hacia Meta con el mismo
enlace que la tabla; LinkedIn llega a Sergio como correo listo para pegar; la purga y la política (RF-60) dicen lo mismo.
No agrega comportamiento: une y verifica. Es para Sergio, que activa todo en la última tanda.

## 2. Contexto (fuentes)
- **Specs de la tanda** (esta spec las cita por `<RF> · Cn` y no las redefine):
  - `.fabrica/tareas/142/01-spec-RF-60.md` (bloque 1): fila «Meta (Instagram y Facebook)» de §4 y viñeta de 90 días de
    §5 de `content/legal/privacidad.md` (C1, C3).
  - `.fabrica/tareas/142/01-spec-RF-57.md` (bloque 2): migración
    `supabase/migrations/20261229120000_publicaciones_carga_y_purga.sql` con 10 tuplas `('<red>', '<video>', '<texto>',
    '<utm_content>', '<enlace>')`, una por línea, como `borrador` (C6), y `public.interacciones_purgar()` con
    `interval '90 days'` (C7); enlaces `https://iapro.cl/escritura?…` con sus cuatro UTM (C1, C2); §2 de
    `publicaciones.md` según R7 (C4).
  - `.fabrica/tareas/142/01-spec-RF-58.md` (bloque 3): `POST /api/publicaciones/pendientes` (solo `programada` vencidas,
    C3; video sin `https://` no se entrega, C4), LinkedIn → salida `correo` `aviso_publicacion` y `asistida` (C5),
    `POST /api/publicaciones/hecha` → `publicada` con `id_externo` (C9), y `pasadaPublicaciones` de
    `n8n/codigo/publicaciones.mjs` (C15 a C20).
  - `.fabrica/tareas/142/01-spec-RF-59.md` (bloque 4): `GET|POST /api/social/meta` (C1 a C7), comentario con ESCRITURA →
    `respuesta_comentario` y `dm` (C8, C9), `contienePalabraClave` (C10), sin ESCRITURA solo `interacciones` (C11),
    repetido o ajeno → nada (C13), `enlaceDm` (§4), `og:image` de `/escritura` (C22).
  - `.fabrica/tareas/142/01-spec-RN-23.md` (bloque 5): `filaInteraccion` y `CAMPOS_INTERACCION` (C1, C2),
    `POST /api/interacciones/purgar` → `rpc/interacciones_purgar` (C6 a C10), nodo «Purga de interacciones» de
    `embudo-salidas` (C11, C12), fila de Meta for Developers de `06-videos-y-sesiones.md` (C15).
- **Spec §6.9** · RF-57, RF-58, RF-59, RN-23 y **Spec §3** · RF-60 (leídas por el mapa, sin ⚠; las cinco en «pendiente»).
  **Spec §6.3** · RF-44 (la cola `salidas` y su armado `correo` y `social`, construida), RN-15 (n8n no decide) y RN-16
  (nadie queda bloqueado). **Spec §5** · TBD-18 (LinkedIn sin API).
- **Respuestas** (`issue.md` §Respuestas): R1 (dominio `https://iapro.cl`), R2 (la purga la llama `embudo-salidas`), R3
  (`cargaSocialSchema` solo `instagram` y `facebook`; LinkedIn por correo), R4 (`og:image` en `/escritura`), R7 (solo el
  comentario con ESCRITURA; los DM sin palabra clave).
- **Lo que las demás specs dejan a esta** (Grep `INT-1` en `.fabrica/tareas/142/01-spec-*.md`): marcar las cinco filas
  en la Spec y regenerar el mapa (las cinco specs, §3 NO); cruzar el `id_externo` que guarda RF-58 con el que busca RF-59
  (`01-spec-RF-59.md` §6); comprobar que el aviso de LinkedIn tiene dueño (`01-spec-RN-23.md` P1, `01-spec-RF-59.md`
  P4); el adaptador `meta-social.ts` (`01-spec-RF-58.md` P1); la actualización de RF-59 por R7 (`01-spec-RF-57.md` P1,
  `01-spec-RF-59.md` P5). Cada uno está resuelto en §3, §6 o §7.
- **Código medido (FA-48, 29-dic-2026):** `armarSalida` de `src/lib/salidas.ts` (líneas 176-191 y 229-258) exige en
  `correo` `destinatario`, `asunto`, `html` y `texto` no vacíos, y en `social` `red` ∈ instagram · facebook e `id`
  `/^[0-9_]+$/`; una carga que no calza suma un intento y no se entrega (líneas 516-527). `mensajeBrevoSalida` y
  `peticionMeta` de `n8n/codigo/salidas.mjs` (líneas 19-50) son el transporte. `POST /api/salidas/pendientes`
  (`src/app/api/salidas/pendientes/route.ts`) loguea en `console`. El modelo de Supabase en memoria con rutas reales ya
  existe en `src/lib/integracion-conversion.test.ts` y `src/lib/integracion-seguimiento.test.ts` (patrón, no se
  importa). `src/app/escritura/page.tsx` y `public/iapro-logo.png` existen. Ningún archivo de `src/` nombra hoy
  `META_PAGE_TOKEN`, `META_APP_SECRET` ni `META_VERIFY_TOKEN` salvo `src/lib/salidas-n8n.test.ts:81`.
- **Spec y candado:** `docs/_md/**` está en `FIJAS` de `.claude/hooks/candado.mjs:107`; ningún agente lo escribe. Mismo
  caso y misma salida que la tanda D (`.fabrica/tareas/125/01-spec-INT-1.md` §3 NO y §6, Respuesta INT-1 · P1 de #125).
- Sin adjuntos. Pedidos hermanos: ninguno (recepción).

## 3. Alcance
**SÍ**
- Un test de integración nuevo con un Supabase en memoria (tablas `publicaciones`, `interacciones` y `salidas` con los
  filtros de PostgREST que usan las rutas, `on_conflict` y `rpc/interacciones_purgar`; `leads` vacía), `fetch`, reloj y
  logger simulados, una API Graph simulada y las rutas reales: `src/app/api/publicaciones/pendientes/route.ts`,
  `src/app/api/publicaciones/hecha/route.ts`, `src/app/api/social/meta/route.ts`,
  `src/app/api/interacciones/purgar/route.ts`, `src/app/api/salidas/pendientes/route.ts` y
  `src/app/api/salidas/hecha/route.ts`.
- La tabla `publicaciones` del modelo nace con las 10 tuplas que el test lee de la migración de RF-57 (no copiadas a
  mano), para que cualquier diferencia entre bloques falle aquí.
- Las cuatro clases (skill `spec-factory` §Tanda): `estados` (C1, C2), `navegación` (C3), `permisos` (C4) y
  `documentos` (C5).
- Coherencia entre documentos y código que dos bloques escriben por separado: purga, 90 días y política (C6); palabra
  clave de R7 (C7).
- Con Supabase caído nada se pierde en silencio ni se filtra un dato de la persona o un secreto (C8).
- Lo que la tanda no debía cambiar sigue igual y en verde; la Spec y su mapa no cambian en la rama (C9).

**NO**
- Rehacer o corregir un bloque: si un criterio de RF-57, RF-58, RF-59, RN-23 o RF-60 falla, se arregla en su bloque.
- Cualquier comportamiento nuevo, en particular hacer que un comentario de Facebook encuentre su publicación por otro id
  que el que ya define cada bloque (ver §6 y P2).
- Cambiar la columna «Estado» de RF-57, RF-58, RF-59, RF-60 y RN-23 en `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`
  o correr `pnpm spec:mapa`: `docs/_md/**` está bajo candado (`.claude/hooks/candado.mjs:107`); lo hace una sesión de
  Sergio al publicar la tanda, como en la tanda D (§6, P3).
- Tocar `src/lib/salidas.ts`, `n8n/codigo/salidas.mjs`, `src/lib/proveedores/**`, `supabase/migrations/**`,
  `n8n/workflows/**`, `content/legal/**`, `src/content/**` ni los archivos de los bloques 1 a 5.
- Modificar `src/lib/integracion-cerebro.test.ts`, `integracion-escritura.test.ts`, `integracion-seguimiento.test.ts` ni
  `integracion-conversion.test.ts`: se corren tal cual (C9). El test nuevo copia el modelo que necesita.
- El adaptador `src/lib/proveedores/meta-social.ts` (ver §8).
- El aviso por un **comentario** de LinkedIn (Spec RF-59, última oración): ningún bloque lo construye y no hay canal que
  lo traiga a la app (TBD-18). No es de esta spec: es la P1, para Sergio.
- Importar o activar workflows en el n8n iapro · PRODUCCIÓN, suscribir el webhook de Meta, publicar algo de prueba o
  hablar con el Supabase de producción: pasos de Sergio (§6).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/integracion-redes.test.ts` | crear | tests de C1 a C8: recorrido de la tanda con Supabase en memoria sembrado desde la migración de RF-57, API Graph, `fetch`, reloj y logger simulados, y las rutas reales |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 142`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/142/` · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (esta spec no toca plantillas copia de producción).

**Datos de las pruebas** (inventados):
- Supabase `https://abcdefghijklmnopqrst.supabase.co`; app de n8n `https://app-prueba.cl`; `EMAIL_AVISOS_DUENO` =
  `dueno@ejemplo.cl`; remitente de Brevo `avisos@ejemplo.cl`. `N8N_HMAC_SECRET`, `META_APP_SECRET`, `META_VERIFY_TOKEN` y
  el token de página de la pasada se generan en el test con `randomBytes` (cuatro valores distintos, nunca escritos en
  el archivo). Sin `HUBSPOT_TOKEN`.
- **Siembra:** la tabla `publicaciones` del modelo parte con una fila por cada línea de la migración de RF-57 que empieza
  (tras espacios) con `('instagram'`, `('facebook'` o `('linkedin'`, leída como 5 literales SQL (`''` = `'`) →
  `red`, `video`, `texto`, `utm_content`, `enlace`, con `id` = `00000000-0000-4000-8000-0000000000NN` (NN = 01 a 10 en el
  orden de la migración), `estado = "borrador"`, `programada_para`, `id_externo` y `publicada_en` en `null`. «La fila
  (red, utm)» nombra a la sembrada con esa red y ese `utm_content`.
- **«Sergio programa»** una fila = el test le cambia en el modelo `estado` a `programada` y `programada_para` a la fecha
  dada y, si se indica, `video` a una URL `https://videos.ejemplo.cl/<archivo>` (lo hará la última tanda,
  `01-spec-RF-57.md` §3 NO).
- Cuenta de Instagram `17841400000000000`, página de Facebook `100000000000000`, persona `17841400000000001`
  («persona.prueba»), en Facebook `200000000000001` («Persona Prueba»). La API Graph simulada responde
  `GET /v21.0/me?fields=instagram_business_account` con `{ instagram_business_account: { id: "17841400000000000" } }`,
  el contenedor con `{ id: "17950000000000001" }`, su estado con `FINISHED`, `media_publish` con
  `{ id: "18000000000000100" }` y `/me/videos` con `{ id: "100000000000300" }`.
- La pasada de n8n es `pasadaPublicaciones` de `n8n/codigo/publicaciones.mjs`, llamada como en
  `src/lib/publicaciones-n8n.test.ts`, con un `esperar` que no espera y un `httpRequest` que lleva lo de
  `https://app-prueba.cl/api/...` al `POST` real de la ruta y lo de `graph.facebook.com` a la API simulada, y que, como
  el `this.helpers.httpRequest` de n8n, lanza ante una respuesta que no es 2xx.
- El test manda menos de 60 eventos de Meta por minuto de reloj (límite de `01-spec-RF-59.md` C17).

**Del cambio:**
- **C1** · Dado el modelo recién sembrado y el reloj en `2027-01-06T22:30:00.000Z` · Cuando (1) corre la pasada; (2)
  Sergio programa la fila (linkedin, e01) para `2027-01-05T11:30:00.000Z` sin cambiar su video, y la fila
  (instagram, e01) para `2027-01-06T22:00:00.000Z` sin cambiar su video, y corre la pasada; (3) Sergio cambia el video de
  (instagram, e01) a `https://videos.ejemplo.cl/v1-publicidad-e01.mp4` y corre la pasada; (4) corre la pasada otra vez
  · Entonces tras (1) la ruta devuelve `{ publicaciones: [] }`, la API simulada no recibió ninguna llamada y no hubo
  `PATCH` a `…/rest/v1/publicaciones` ni `POST` a `…/rest/v1/salidas`; tras (2) (linkedin, e01) queda `asistida` y la
  cola tiene exactamente una salida nueva, `destino = "correo"`, `tipo = "aviso_publicacion"`,
  `clave = "aviso_publicacion:<id de (linkedin, e01)>"`, mientras (instagram, e01) sigue `programada` con
  `id_externo = null` y quedó un log `evento: "publicacion_incompleta"` con su `id` y `campos: ["video"]`; tras (3)
  la API simulada recibió `POST /v21.0/17841400000000000/media` con `caption` igual al `texto` sembrado de
  (instagram, e01) y `video_url` igual a la URL nueva, y después `media_publish`, y (instagram, e01) queda
  `publicada` con `id_externo = "18000000000000100"` y `publicada_en = "2027-01-06T22:30:00.000Z"`; tras (4) la ruta
  devuelve `{ publicaciones: [] }`, la API simulada no recibió ninguna llamada nueva y la cola sigue con una sola salida
  `aviso_publicacion`; las otras 8 filas siguen `borrador` con `id_externo = null`; y ninguna de las cuatro pasadas
  lanza
  · **Integración:** estados (une RF-57 · C6 con RF-58 · C3, C4, C5, C9, C17 y C18)
  · **Verifica:** `src/lib/integracion-redes.test.ts` › «INT-1 · C1 · la publicación cargada por la migración sale una sola vez y LinkedIn queda asistida»
- **C2** · Dado el estado final de C1 y, además, la fila (facebook, e02) con `estado = "publicada"` e
  `id_externo = "100000000000000_100000000000200"` puesta por el test (ver §6 S3) · Cuando, con el reloj en
  `2027-01-06T23:00:00.000Z`, llegan a `POST /api/social/meta`, cada uno con `X-Hub-Signature-256` válida: (a) el
  comentario de Instagram de `01-spec-RF-59.md` C8 con `value.id = "18000000000000001"`, `value.text = "Quiero la
  ESCRITURA"`, `value.media.id = "18000000000000100"`; (b) el mismo cuerpo otra vez; (c) un comentario `"qué caro"` con
  `value.id = "18000000000000002"` en el mismo `media.id`; (d) el comentario de Facebook de `01-spec-RF-59.md` C9 con
  `comment_id = "100000000000200_100000000000300"` y `message = "escritura"`; y después corre
  `POST /api/salidas/pendientes` firmado y se confirma cada salida `social` devuelta en `POST /api/salidas/hecha` con
  `idExterno` `"meta-1"`, `"meta-2"`… · Entonces (a) a (d) responden 200; la cola tiene exactamente cuatro salidas
  `social` nuevas, con claves `social:18000000000000001:respuesta_comentario`, `social:18000000000000001:dm`,
  `social:100000000000200_100000000000300:respuesta_comentario` y `social:100000000000200_100000000000300:dm` (ninguna
  de (b) ni de (c)); `interacciones` tiene exactamente tres filas: la de (a) con `publicacion_id` = id de
  (instagram, e01) y `respuesta` no nula, la de (c) con ese mismo `publicacion_id`, `respuesta = null` y
  `respondida_en = null`, y la de (d) con `publicacion_id` = id de (facebook, e02); cada fila tiene solo claves de
  `CAMPOS_INTERACCION`; `/api/salidas/pendientes` devuelve esas cuatro como `{ destino: "social", red, objetivo, texto }`
  y `peticionMeta` da, para la salida de clave `social:18000000000000001:respuesta_comentario`, la ruta
  `/18000000000000001/replies`; para `social:18000000000000001:dm`, `/me/messages` con
  `recipient.id = "17841400000000001"`; para `social:100000000000200_100000000000300:respuesta_comentario`,
  `/100000000000200_100000000000300/comments`; y para `social:100000000000200_100000000000300:dm`, `/me/messages` con
  `recipient.id = "200000000000001"`; tras las confirmaciones las cuatro quedan `hecha` y una segunda pasada de
  `/api/salidas/pendientes` no devuelve ninguna `social`
  · **Respuesta:** issue.md §Respuestas R7 (en (c)) y R3 (solo `instagram` y `facebook` en `red`)
  · **Integración:** estados (une RF-58 · C9 con RF-59 · C8, C9, C11 y C13 (d), RN-23 · C1 y C2 y RF-44)
  · **Verifica:** `src/lib/integracion-redes.test.ts` › «INT-1 · C2 · un comentario con ESCRITURA en la publicación recién publicada sale por la cola hasta Meta una sola vez»
- **C3** · Dado el estado de C2 · Cuando se toma la única URL `https://` del `texto` de cada salida `dm` que devolvió
  `/api/salidas/pendientes` en C2, y además `enlaceDm(red, utm_content)` de `src/lib/social.ts` para cada una de las 6
  filas sembradas de `instagram` y `facebook` · Entonces cada URL tiene origen `https://iapro.cl`, ruta `/escritura` y
  exactamente los parámetros `utm_source`, `utm_medium`, `utm_campaign` y `utm_content` con los mismos valores que el
  `enlace` sembrado de su fila (la del DM de (a) = el de (instagram, e01), con `utm_source=ig_dm`; la de (d) = el de
  (facebook, e02), con `utm_source=fb_dm`); y la página a la que llevan, `src/app/escritura/page.tsx`, contiene
  `openGraph` e `iapro-logo.png`, y `public/iapro-logo.png` existe
  · **Respuesta:** issue.md §Respuestas R1 y R4
  · **Integración:** navegación (une RF-57 · C1 y C6 con RF-59 · C8, C9 y C22: el salto es del mensaje directo a
  `/escritura`, ver §6 S1)
  · **Verifica:** `src/lib/integracion-redes.test.ts` › «INT-1 · C3 · el enlace del mensaje directo es el de la tabla y lleva a /escritura con su imagen»
- **C4** · Dado el modelo sembrado, la fila (instagram, e01) `programada` y vencida, y el cuerpo de C2 (a) · Cuando se
  llaman (a) `POST /api/social/meta` con el cuerpo de C2 (a) y solo `X-Iapro-Firma` calculada con `N8N_HMAC_SECRET`, y
  otra vez con `X-Hub-Signature-256: sha256=<HMAC del cuerpo con N8N_HMAC_SECRET>`; (b)
  `POST /api/publicaciones/pendientes`, `POST /api/publicaciones/hecha` (cuerpo
  `{"id":"<id de (instagram, e01)>","idExterno":"1"}`) y `POST /api/interacciones/purgar`, cada una con solo
  `X-Hub-Signature-256: sha256=<HMAC del cuerpo con META_APP_SECRET>`, y otra vez con `X-Iapro-Firma` calculada con
  `META_APP_SECRET`; (c) `GET /api/social/meta?hub.mode=subscribe&hub.verify_token=<N8N_HMAC_SECRET>&hub.challenge=4242`
  y la misma con `hub.verify_token=<META_VERIFY_TOKEN>` · Entonces cada llamada de (a) y (b) responde 401 sin ninguna
  llamada a `https://abcdefghijklmnopqrst.supabase.co` y con las tres tablas del modelo iguales a antes; en (c) la
  primera responde 403 y su cuerpo no contiene `4242`, la segunda 200 con el cuerpo exacto `4242`; los módulos de
  `src/app/api/publicaciones/pendientes/route.ts`, `src/app/api/publicaciones/hecha/route.ts` y
  `src/app/api/interacciones/purgar/route.ts` no exportan `GET` y el de `src/app/api/social/meta/route.ts` exporta `GET`
  y `POST`; y ningún archivo `.ts` o `.tsx` de `src/` que no termine en `.test.ts` contiene `META_PAGE_TOKEN`
  · **Integración:** permisos (une RF-58 · C2, RF-59 · C2 y C5 y RN-23 · C7; la interfaz no tiene roles ni sesión, ver
  §6 S2)
  · **Verifica:** `src/lib/integracion-redes.test.ts` › «INT-1 · C4 · cada puerta acepta solo su firma y el token de página no entra a la app»
- **C5** · Dado el estado tras el paso (2) de C1 · Cuando corre `POST /api/salidas/pendientes` firmado, la salida
  `correo` devuelta pasa por `mensajeBrevoSalida(salida, "avisos@ejemplo.cl")` de `n8n/codigo/salidas.mjs` y se
  confirma en `POST /api/salidas/hecha` con `idExterno: "brevo-1"` · Entonces la ruta devuelve exactamente esa salida
  `aviso_publicacion` con `destinatario = "dueno@ejemplo.cl"`, sin `PATCH` que le sume un intento; el mensaje para Brevo
  tiene `to[0].email = "dueno@ejemplo.cl"`, `subject = "Publicación asistida en LinkedIn · e01"`, `htmlContent` no vacío
  que contiene el `enlace` sembrado de (linkedin, e01) (con `&` o con `&amp;`), y `textContent` que contiene, en este
  orden, `Texto de la publicación: <texto sembrado de (linkedin, e01)>`, `Enlace: <enlace sembrado de (linkedin, e01)>`,
  `Video: <video sembrado de (linkedin, e01)>` y `Cuándo: martes 5 de enero 08:30 (hora de Chile)`, sin `!` ni `¡`;
  tras la confirmación la salida queda `hecha` y otra pasada no la devuelve
  · **Integración:** documentos (une RF-57 · C6 con RF-58 · C5 y C13 y con `armarSalida` de RF-44)
  · **Verifica:** `src/lib/integracion-redes.test.ts` › «INT-1 · C5 · el correo de LinkedIn sale armado para Brevo con el texto y el enlace de la tabla»
- **C6** · Dado el modelo con tres filas en `interacciones` · Cuando llega `POST /api/interacciones/purgar` firmado con
  `N8N_HMAC_SECRET` y el modelo responde `2` a la llamada RPC, y el test lee la migración de RF-57,
  `supabase/migrations/20261214120000_embudo_escritura.sql`, `content/legal/privacidad.md`,
  `docs/embudo-escritura/06-videos-y-sesiones.md` y el nodo «Purga de interacciones» de
  `n8n/workflows/pruebas/embudo-salidas.json` · Entonces la ruta responde `{ ok: true, borradas: 2 }`; el último tramo de
  la URL de su única llamada a Supabase (`…/rest/v1/rpc/<nombre>`) es el `<nombre>` de la
  `create or replace function public.<nombre>()` de la migración de RF-57, y esa migración contiene
  `interval '90 days'`; cada valor de `CAMPOS_INTERACCION` es una columna de `create table public.interacciones` de la
  migración del 14-dic; la línea de `privacidad.md` que empieza con `| Meta (Instagram y Facebook) |` y la que empieza
  con `- Comentarios y mensajes que nos dejas en Instagram y Facebook:` contienen `90 días`; la línea de
  `06-videos-y-sesiones.md` que empieza con `| **Meta for Developers**` contiene `Meta (Instagram y Facebook)`; y el
  `jsCode` del nodo contiene el valor de `RUTA_PURGA_INTERACCIONES`
  · **Respuesta:** issue.md §Respuestas R2
  · **Verifica:** `src/lib/integracion-redes.test.ts` › «INT-1 · C6 · la purga, la migración y la política dicen lo mismo: 90 días»
- **C7** · Dado las 10 filas sembradas, `docs/embudo-escritura/publicaciones.md` y `src/lib/social.ts` · Cuando el test
  las compara · Entonces el tramo de `publicaciones.md` desde `## 2. Palabra clave y respuesta` hasta `## 3.` contiene
  `**ESCRITURA**`; cada `texto` sembrado de `instagram` y `facebook` contiene `Comenta ESCRITURA` y
  `contienePalabraClave` devuelve `true` para ese texto y para `ESCRITURA`; y ningún `texto` sembrado de `linkedin`
  contiene `Comenta ESCRITURA`
  · **Respuesta:** issue.md §Respuestas R7
  · **Verifica:** `src/lib/integracion-redes.test.ts` › «INT-1 · C7 · la palabra que piden las publicaciones es la que la app reconoce»
- **C8** · Dado el modelo sembrado con (instagram, e01) `publicada` como al final de C1 y el `fetch` hacia Supabase
  respondiendo 500 a todo · Cuando se llaman `POST /api/publicaciones/pendientes`, `POST /api/social/meta` con el cuerpo
  de C2 (a), `POST /api/interacciones/purgar` y `POST /api/salidas/pendientes`, todas con su firma válida, y corre la
  pasada · Entonces las cuatro rutas responden 502 y ninguna lanza; la pasada termina con un `Error` y la API simulada
  no recibió ninguna llamada; y ninguna línea que recibieron `console.log` ni `console.error` en el caso contiene
  `persona.prueba`, `17841400000000001`, `Quiero la ESCRITURA`, `dueno@ejemplo.cl` ni el valor de ninguno de los cuatro
  secretos, y el mensaje del `Error` de la pasada tampoco
  · **Verifica:** `src/lib/integracion-redes.test.ts` › «INT-1 · C8 · con Supabase caído todo responde 502 sin datos de la persona ni secretos»
- **C9** · Dado la rama con los seis bloques · Cuando corren
  `pnpm vitest run src/lib/integracion-redes.test.ts src/lib/publicaciones-tabla.test.ts src/lib/publicaciones.test.ts src/lib/publicaciones-n8n.test.ts src/lib/social.test.ts src/lib/interacciones.test.ts src/lib/n8n-sin-negocio.test.ts src/lib/salidas.test.ts src/lib/salidas-rutas.test.ts src/lib/salidas-n8n.test.ts src/lib/migracion-escritura.test.ts src/lib/tokens.test.ts src/lib/firma.test.ts src/lib/integracion-cerebro.test.ts src/lib/integracion-escritura.test.ts src/lib/integracion-seguimiento.test.ts src/lib/integracion-conversion.test.ts`,
  `git diff --name-only origin/dev...HEAD -- 'src/lib/salidas.ts' 'n8n/codigo/salidas.mjs' 'src/lib/proveedores' 'supabase/migrations/20261214120000_embudo_escritura.sql' 'src/lib/integracion-cerebro.test.ts' 'src/lib/integracion-escritura.test.ts' 'src/lib/integracion-seguimiento.test.ts' 'src/lib/integracion-conversion.test.ts' ':(exclude).fabrica'`
  y `git diff --name-only origin/dev...HEAD -- 'docs/_md' 'docs/brain/spec-mapa.md' ':(exclude).fabrica'` (antes, si
  falta: `test -d node_modules || pnpm install --frozen-lockfile`) · Entonces el primero termina sin ningún `failed`; el
  segundo no imprime nada (la cola, su transporte, los adaptadores, la migración aplicada y las integraciones de las
  tandas A a D no cambian); y el tercero no imprime nada (la Spec y su mapa los cambia Sergio al publicar, P3)
  · **Verifica:** los tres comandos exactos de arriba; son comandos y no tests porque miden la suite y el diff de la rama

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** esta spec no escribe en ninguna parte: un test con `fetch`, reloj, logger y API
  Graph simulados y un Supabase en memoria; nunca toca el proyecto `embudo-iapro` de producción, el n8n iapro ·
  PRODUCCIÓN ni Meta. Lo irreversible lo traen los bloques: la migración de RF-57 inserta 10 filas en `publicaciones` y da
  `delete` sobre `interacciones`; RN-23 borra filas de `interacciones` cada día; RF-58 publica videos y RF-59 responde en
  público y por mensaje directo, que no se borran. Esta spec existe para medir que nada sale dos veces (C1 paso 4, C2 (b))
  y que lo que no debe salir no sale (C1 pasos 1 y 2, C2 (c), C8).
- **Riesgo que el gate no ve:** (1) que el `id` que devuelve `/me/videos` de Facebook (lo guarda RF-58 en
  `id_externo`) no sea el `post_id` que trae el aviso de un comentario (lo busca RF-59): si no calzan, ningún comentario
  de Facebook recibe respuesta y queda como «publicación ajena», sin error (P2); (2) que Meta no acepte el DM a
  `recipient.id` de quien solo comentó (`01-spec-RF-59.md` §6). Los dos se confirman con la primera publicación real.
- **Nivel esperado: alto** para la tanda, por `content/legal/**` (RF-60), `supabase/migrations/**` (RF-57) y
  `n8n/workflows/**` y `n8n/codigo/**` (RF-58, RN-23), todos en `riesgo.reglas_proyecto` de `factory.config.json`; además
  `src/app/api/**` (medio). Este bloque solo (un test co-ubicado) sería `bajo` y no baja el de la tanda. Nunca
  auto-merge: el PR lo mezcla Sergio.
- **Pasos del responsable (Sergio), fuera del PR, en este orden:**
  1. Aplicar en el Supabase de producción la migración `20261229120000_publicaciones_carga_y_purga.sql` y pasar su fila
     de `docs/brain/migraciones-aplicadas.md` a `aplicada` (RO-02). Sin ella la purga responde 502 cada día sin dañar nada.
  2. Mezclar el PR a `main` para que `/legal/privacidad` publique la fila de Meta (RF-60, RN-23).
  3. Una sesión suya cambia en `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` la columna «Estado» a «construido» (con
     la fecha) de **RF-57**, **RF-58**, **RN-23** (§6.9) y **RF-60** (§3); en **RF-59** reescribe la regla de los
     comentarios según R7 (solo el que contiene ESCRITURA; los demás se registran sin respuesta) y decide qué pasa con su
     última oración sobre LinkedIn (P1) antes de marcarla; después `pnpm spec:mapa` y commit del mapa en el mismo commit.
  4. En el n8n iapro · PRODUCCIÓN: importar `embudo-salidas` sobre un flujo nuevo y vacío y reemplazar el publicado
     (`01-spec-RN-23.md` §6), e importar `embudo-publicaciones` sin activarlo, con `META_PAGE_TOKEN` en sus variables.
  5. Railway → proyecto `embudo-iapro` → ambiente `production` → servicio de la app → «Variables»: `META_APP_SECRET`,
     `META_VERIFY_TOKEN` y `EMAIL_AVISOS_DUENO` si falta. Hasta entonces `/api/social/meta` responde 503.
  6. Recién después del paso 2: en Meta for Developers suscribir el webhook (`comments`, `messages`, `feed`) a
     `https://iapro.cl/api/social/meta`, y pasar `https://iapro.cl/escritura` por el Sharing Debugger (R4).
  7. En la última tanda, con los videos: programar las filas (`programada_para`, `estado = programada` y `video` con URL
     pública) y activar `embudo-publicaciones`; tras la primera publicación de Facebook, comentar ESCRITURA y comprobar
     que llega la respuesta (P2).
- **S1 · `navegación` sin pantallas nuevas:** la tanda no crea pantallas; el único salto que agrega es el enlace del
  mensaje directo hacia `/escritura`, con su `og:image` (R4). C3 lo verifica de punta a punta con el enlace que de verdad
  sale por la cola.
- **S2 · `permisos` sin roles:** la interfaz no tiene sesión ni roles (skill `stack-app` §Pantalla y servidor); la clase
  se verifica con lo que protege cada puerta: la firma de Meta con `META_APP_SECRET` y la de n8n con `N8N_HMAC_SECRET`, que
  no se cruzan, y el token de verificación (C4), como en la integración de la tanda D (`.fabrica/tareas/125/01-spec-INT-1.md` S2).
- **S3 · El Facebook de C2 se siembra a mano:** la fila (facebook, e02) nace `publicada` con el `id_externo` en la forma
  del `post_id` de `01-spec-RF-59.md` C9, porque el cruce entre `/me/videos` y `post_id` no se puede probar sin Meta
  (P2). El cruce de Instagram (contenedor → `media_publish` → `media.id` del comentario) sí se prueba entero (C1 y C2 (a)).
- **S4 · El modelo en memoria no es la base:** filtros de PostgREST, `on_conflict` y la RPC se simulan como en
  `src/lib/integracion-conversion.test.ts`; si el modelo y una migración se separan, manda la migración. La siembra sale
  de la migración de RF-57 justo para no copiar sus datos a mano.
- **S5 · El orden de los bloques es 1 → 5:** si un bloque quedó PARCIAL, el criterio que lo une falla y lo dice; no se
  arregla aquí (§3 NO).
- **S6 · La pasada falla ante una ruta caída** porque el `httpRequest` de n8n lanza ante una respuesta que no es 2xx
  (C8); así la ejecución fallida se ve en el historial de n8n, como ya pide `01-spec-RF-58.md` C20 para las
  confirmaciones y `01-spec-RN-23.md` C12 para la purga.

## 7. Preguntas abiertas
- P1 · La Spec RF-59 dice «Un comentario en LinkedIn no se responde: se avisa a `EMAIL_AVISOS_DUENO` con la respuesta
  sugerida», pero LinkedIn no tiene API ni app aprobada (TBD-18) y nada trae ese comentario a la app; RF-58, RF-59 y RN-23
  lo dejan fuera y solo queda el asunto «Comentario en LinkedIn · {publicación}» en `src/content/social.ts`. ¿Se saca esa
  oración de RF-59 (Sergio responde en LinkedIn a mano con la respuesta pública de §12.8) o se define un canal (por
  ejemplo, que Sergio reenvíe el comentario)? · **Bloquea:** no (para INT-1, que no agrega comportamiento; sí para marcar
  RF-59 completo en el paso 3) · **Se resuelve con:** decisión de Sergio; Spec §6.9 RF-59 y §5 TBD-18; diseño §11
  línea 267 y §12.8 línea 359.
- P2 · ¿El `id` que devuelve `POST /me/videos` de Facebook (RF-58 lo guarda en `publicaciones.id_externo`) coincide con
  el `post_id` del aviso de un comentario (RF-59 busca por él)? Si no, los comentarios de Facebook no se responden.
  · **Bloquea:** no · **Se resuelve con:** la primera publicación real de Facebook (paso 7); si no calza, una tarea suelta
  que ajuste RF-58 o RF-59 (riesgo alto si toca `n8n/**`).
- P3 · El issue pide que la integración marque las cinco filas en la Spec y regenere el mapa, pero `docs/_md/**` está bajo
  candado para todo agente. Se deja como paso 3 de Sergio, igual que en la tanda D. ¿Basta así? · **Bloquea:** no · **Se
  resuelve con:** `.claude/hooks/candado.mjs:107`; precedente de #125, Respuesta INT-1 · P1.

## 8. Fuera de la Spec
- **El adaptador `src/lib/proveedores/meta-social.ts`** que pide el issue (`issue.md:24`): ni RF-58 ni RF-59 lo nombran,
  la guardia `src/lib/n8n-sin-negocio.test.ts` prohíbe `graph.facebook.com` en todo `src/` y la skill
  `plataforma-automatizacion` dice que la app no llama a la API de Meta. Lo deja fuera `01-spec-RF-58.md` §8; queda para
  RNF-08 (Spec §4, pendiente), fuera de esta tanda.
- Actualizar la skill `plataforma-automatizacion` («Los workflows de hoy»: `embudo-publicaciones` construido y la purga
  diaria de `embudo-salidas`) y la skill `reglas-proyecto` y TBD-03 (`iapro.cl` ya responde, R1): `.claude/` y
  `docs/_md/` están fuera del alcance de la fábrica; lo recoge el bibliotecario o Sergio.
- Una prueba con Meta, n8n o el Supabase reales: la fábrica nunca habla con producción.

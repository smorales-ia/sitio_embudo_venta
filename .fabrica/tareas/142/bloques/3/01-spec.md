# Spec · bloque 3/6 · publicar: rutas y workflow (tarea 142)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-58 · C1». -->

- **Bloque:** 3/6 · **RF:** RF-58 · **Base:** no

---

<!-- 01-spec-RF-58.md -->
# Spec · tarea 142 · RF-58 · publicar: `POST /api/publicaciones/{pendientes,hecha}` y workflow `embudo-publicaciones`

Estado: LISTA

- **Interfaz:** `APP` · **Tipo:** feat · **Scope:** `embudo-iapro` · **Issue:** #142 (tanda, bloque 3/6)

## 1. Objetivo

Las publicaciones del primer mes (tabla `publicaciones` de Supabase) salen solas a la hora fijada: cada hora el
workflow `embudo-publicaciones` de n8n le pide a la app las publicaciones vencidas, sube el video como Reel de
Instagram o como video de la página de Facebook con la API Graph y confirma con el id que da Meta. La app decide qué
toca y qué estado queda. LinkedIn no tiene API aprobada, así que su publicación queda «asistida» y Sergio recibe por
correo el texto y el enlace listos para pegar.

## 2. Contexto (fuentes)

- **Spec §6.9 · RF-58** (el requisito): `publicaciones` con su enlace y su `utm_content`; `POST /api/publicaciones/pendientes`
  y `POST /api/publicaciones/hecha` firmadas con `X-Iapro-Firma`; workflow `embudo-publicaciones` cada hora que sube el
  Reel de Instagram y el video de la página de Facebook (contenedor → publicar) con `META_PAGE_TOKEN` solo en n8n y
  confirma con `id_externo`; `linkedin` sin app aprobada (TBD-18) → fila `asistida` y correo a `EMAIL_AVISOS_DUENO` con
  el texto y el enlace listos para pegar. Criterio de la Spec: «entrega solo las programadas vencidas», «linkedin sin
  app queda asistida y avisa», «hecha guarda id_externo» y copia idéntica del JSON del workflow.
- **Spec §5 · TBD-18** (LinkedIn asistido mientras no haya app aprobada; sigue pendiente).
- **Spec §6.2** (rutas: `src/app/api/publicaciones/`) · **Spec §6.3 · RF-44** (firma `X-Iapro-Firma` HMAC-SHA256 con
  `N8N_HMAC_SECRET`, 401 si no calza, 503 sin secreto; la cola `salidas` entrega el correo con `embudo-salidas`) ·
  **RN-15** (ningún workflow decide) · **RN-16** (una herramienta caída no detiene nada).
- **Spec §4 · RNF-07** (`META_PAGE_TOKEN` solo en n8n; `EMAIL_AVISOS_DUENO` es del servidor y no es secreta).
- **Spec §6.4 · RF-48** (precedente: sin `EMAIL_AVISOS_DUENO` el aviso al dueño no se encola y queda en los logs).
- **Respuestas del issue:** `issue.md` §Respuestas **R3** (línea 48: LinkedIn solo por correo; `cargaSocialSchema` sigue
  aceptando solo `instagram` y `facebook`; la publicación `asistida` se resuelve con un aviso a `EMAIL_AVISOS_DUENO`).
  R1, R2, R4, R5 y R7 no tocan este bloque (son de RF-57, RN-23 y RF-59).
- **Diseño:** `docs/embudo-escritura/01-diseno-construccion.md` §4.2 (línea 119: columnas y estados de `publicaciones`),
  §6 (líneas 168–171: `embudo-publicaciones`), §11 (líneas 257–259), §13 (línea 383) y §14 (línea 394).
  `docs/embudo-escritura/publicaciones.md` §1 (encabezados de la tabla: «Video», «Texto de la publicación», «Enlace»,
  «Cuándo»). `docs/embudo-escritura/06-videos-y-sesiones.md` línea 41 (LinkedIn asistido, texto listo para pegar).
- **Reglas del proyecto:** RO-04 y RO-06 (`docs/brain/reglas/salidas.md`): lo que no se deshace se cierra y deja rastro
  con ids; lo que no se recalcula va antes del dato que lo condiciona, con `clave`. RO-03 (`docs/brain/reglas/tests.md`):
  cada texto se prueba contra el documento del que sale.
- **Skills de proyecto:** `plataforma-automatizacion` (§La regla de oro y la guardia `src/lib/n8n-sin-negocio.test.ts`
  C1–C11; §Firmas; los JSON de workflow sin credenciales y con `$env`; la fábrica no activa workflows) ·
  `plataforma-datos` (PostgREST con `fetch`, 1 reintento en 429/5xx/red) · `stack-app` (Route Handler sin
  `export const runtime`; lógica en `src/lib/` con su prueba al lado) · `reglas-proyecto` (textos en `src/content/`).
- **Código medido hoy** (FA-48): `src/app/api/publicaciones/` **no existe**; `src/lib/publicaciones.ts`,
  `n8n/workflows/pruebas/embudo-publicaciones.json` y `n8n/codigo/publicaciones.mjs` **no existen**. La tabla
  `publicaciones` sí existe (`supabase/migrations/20261214120000_embudo_escritura.sql:65-77`: `red` ∈ instagram ·
  facebook · linkedin, `video`, `texto`, `utm_content`, `enlace`, `programada_para`, `estado` ∈ borrador · programada ·
  publicada · fallida · asistida, `id_externo`, `publicada_en`; **sin** columna de intentos ni de error) con `grant
  select, insert, update` a `service_role` (línea 115). Ya existen y se reutilizan: `verificarFirma` y `RespuestaRuta`
  (`src/lib/firma.ts`), `pedirSupabase`, `encolarSalida` y `MAX_SALIDAS_POR_PASADA` (`src/lib/salidas.ts`), `diaChile`
  y `horaChile` (`src/lib/recordatorios.ts`), `escapar` (`src/content/email-s1.ts`), `leerConfigSupabase`
  (`src/lib/supabase.ts`), y el modelo de workflow de una sola pasada con bloque puro (`n8n/codigo/crm-etapas.mjs`,
  `src/lib/crm-etapas-n8n.test.ts`) y el de la petición a la API Graph (`n8n/codigo/salidas.mjs`, `GRAPH =
  "https://graph.facebook.com/v21.0"` en `embudo-salidas.json`).

## 3. Alcance

**SÍ**

- Ruta firmada `POST /api/publicaciones/pendientes` (cuerpo vacío firmado, como `/api/salidas/pendientes`): 503 sin
  `N8N_HMAC_SECRET` o sin Supabase, 401 sin firma válida sobre el cuerpo crudo, 502 si Supabase no responde la lectura.
- Lee de `publicaciones` solo las filas `programada` con `programada_para` ≤ ahora (hasta `MAX_SALIDAS_POR_PASADA`,
  la más antigua primero) y vuelve a descartar en la app cualquier fila que no cumpla eso.
- Para `instagram` y `facebook` devuelve cada publicación armada `{ id, red, video, texto }`; una con `video` que no es
  una URL `https://` o con `texto` vacío no se entrega y deja un log con los nombres de los campos que faltan.
- Para `linkedin` (TBD-18, sin app aprobada): encola **primero** un correo de servicio a `EMAIL_AVISOS_DUENO` en
  `salidas` (destino `correo`, tipo `aviso_publicacion`, clave `aviso_publicacion:<id>`) con el texto, el enlace, el
  video y la hora en hora de Chile, y **después** deja la fila `asistida`; sin `EMAIL_AVISOS_DUENO` queda `asistida` y
  el aviso en los logs (como RF-48); si encolar falla, la fila sigue `programada` para la pasada siguiente.
- Textos del aviso asistido en un archivo de `src/content/` (rótulos de `publicaciones.md` §1 y el asunto de S1).
- Ruta firmada `POST /api/publicaciones/hecha` `{ id, idExterno }` → `publicada` con `id_externo` y `publicada_en`;
  `{ id, error }` → `fallida` con log; idempotente por estado (una fila que ya no está `programada` no cambia), 404 si
  el id no existe, 400 con un cuerpo que no sirve, 502 (con rastro de ids) si Supabase no guarda.
- Workflow `embudo-publicaciones` (cada hora, un nodo de código, sin credenciales, `active: false`) con su bloque puro
  en `n8n/codigo/publicaciones.mjs`: firma, pide las pendientes, publica en Facebook (`/me/videos`) y en Instagram
  (contenedor `REELS` → espera a que Meta lo procese → `media_publish`) con `META_PAGE_TOKEN`, confirma cada una y
  termina en error si alguna confirmación no llegó.
- El workflow nuevo sumado a la lista de la guardia RN-15 (`n8n-sin-negocio.test.ts` › «C1»).

**NO**

- Cargar las 8 filas de `publicaciones.md` en la tabla `publicaciones` y corregir su dominio (Respuesta R1) (→ #142
  bloque 2 · Spec §6.9 RF-57 · `issue.md:16`, «carga de la tabla `publicaciones` desde `docs/embudo-escritura/publicaciones.md` (RF-57)»).
- `GET|POST /api/social/meta`, `src/content/social.ts`, la respuesta a comentarios y DM, el `og:image` de `/escritura`
  (Respuesta R4) y la corrección de `publicaciones.md` §2 (Respuesta R7) (→ #142 bloque 4 · Spec §6.9 RF-59 ·
  `issue.md:16`).
- La purga a 90 días y el aviso por un **comentario** de LinkedIn (→ #142 bloque 5 · Spec §6.9 RN-23 · `issue.md:16`).
  Este bloque solo avisa la **publicación** asistida (Spec RF-58).
- Marcar RF-58 como construido en `docs/_md/` y regenerar el mapa (→ #142 bloque 6, INT-1 · `issue.md:16`).
- Tocar `src/lib/salidas.ts`, `cargaSocialSchema` (no se le agrega `linkedin`: Respuesta R3), `n8n/codigo/salidas.mjs`
  o `embudo-salidas.json`: el correo asistido viaja por la cola de siempre, sin cambios.
- El adaptador `src/lib/proveedores/meta-social.ts` y una batería social en `contrato.test-kit.ts`: ver §8 y P1. Ningún
  archivo de `src/` nombra `graph.facebook.com` (guardia C9).
- Una migración, una columna de intentos o de error en `publicaciones`, o un estado nuevo: la tabla ya está aplicada
  en producción y no se edita.
- Publicar en LinkedIn por API (TBD-18 sigue pendiente).
- Importar, activar o probar el workflow en el n8n **iapro · PRODUCCIÓN**, o publicar algo de prueba en Meta: es paso
  de Sergio en la última tanda (`06-videos-y-sesiones.md`).
- Leer `SOCIAL_PROVEEDOR` para apagar las publicaciones (S5).

## 4. Archivos a tocar

| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/publicaciones.ts` | crear | lógica de las dos rutas: entrada (secreto, firma, Supabase), lectura de vencidas, armado de IG/FB, aviso y estado `asistida` de LinkedIn, confirmación `publicada` / `fallida` |
| `src/lib/publicaciones.test.ts` | crear | tests de C1 a C13 (con `fetch`, reloj y logger simulados) |
| `src/content/publicaciones.ts` | crear | asunto y rótulos del aviso de publicación asistida y su armado en texto y HTML |
| `src/app/api/publicaciones/pendientes/route.ts` | crear | Route Handler delgado (C14) |
| `src/app/api/publicaciones/hecha/route.ts` | crear | Route Handler delgado (C14) |
| `n8n/workflows/pruebas/embudo-publicaciones.json` | crear | disparo cada hora + un nodo de código con el bloque puro copiado |
| `n8n/codigo/publicaciones.mjs` | crear | bloque puro `// <bloque-puro publicaciones>` con `firmar`, `videoFacebook`, `contenedorInstagram`, `publicarInstagram` y `pasadaPublicaciones` |
| `n8n/codigo/publicaciones.d.mts` | crear | tipos del bloque puro (el test lo importa desde TypeScript) |
| `src/lib/publicaciones-n8n.test.ts` | crear | tests de C15 a C20 |
| `src/lib/n8n-sin-negocio.test.ts` | modificar | suma `embudo-publicaciones.json` a la lista de workflows esperados de «C1» (C21) |

## 5. Criterios de aceptación

**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 142`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/142/` · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no se toca ninguna plantilla copia de producción).

**Del cambio** (valores inventados: `ahora` = `2027-01-05T12:00:00.000Z`; filas `…0001` instagram, `…0002` facebook,
`…0003` linkedin, con ids `00000000-0000-4000-8000-00000000000N`; video `https://videos.ejemplo.cl/v1-e01.mp4`; texto
«Texto de prueba»; enlace `https://iapro.cl/escritura?utm_source=linkedin&utm_medium=social&utm_campaign=escritura&utm_content=e01`;
`programada_para` `2027-01-05T11:30:00.000Z`; dueño `dueno@ejemplo.cl`; secreto `prueba-prueba-prueba`):

- **C1** · Dado `secreto: undefined` (y, en el segundo caso, el secreto presente y `supabase: null`) · Cuando se atiende
  `pendientes` y, aparte, `hecha`, con su firma válida · Entonces cada una responde `{ status: 503, body: { ok: false } }`,
  `fetch` no se llama y queda un log JSON con `evento: "publicaciones_sin_config"`, la `ruta`
  (`"/api/publicaciones/pendientes"` o `"/api/publicaciones/hecha"`) y `falta: "N8N_HMAC_SECRET"` o `falta: "supabase"`
  · **Verifica:** `src/lib/publicaciones.test.ts` › «C1 · 503 sin configuración»
- **C2** · Dado el secreto definido · Cuando `X-Iapro-Firma` falta, trae otra firma o trae `t` de hace 600 segundos ·
  Entonces las dos rutas responden `{ status: 401, body: { ok: false } }` sin ninguna llamada a `fetch`
  · **Verifica:** `src/lib/publicaciones.test.ts` › «C2 · 401 sin firma válida»
- **C3** · Dado que Supabase devuelve las filas `…0001` (instagram) y `…0002` (facebook) en `programada` y vencidas, más
  una `…0004` en `programada` con `programada_para` `2027-01-05T13:00:00.000Z` y una `…0005` en `publicada` · Cuando se
  atiende `pendientes` · Entonces la lectura es un `GET` a `…/rest/v1/publicaciones?` con `estado=eq.programada`,
  `programada_para=lte.` seguido de `ahora` en ISO (con `encodeURIComponent`), `order=programada_para.asc` y
  `limit=50`, y la respuesta es `{ status: 200, body: { publicaciones: [ { id: "…0001", red: "instagram", video, texto },
  { id: "…0002", red: "facebook", video, texto } ] } }`: cada elemento trae solo esas cuatro claves (ni `enlace`, ni
  `utm_content`, ni `estado`) y `…0004` y `…0005` no aparecen
  · **Verifica:** `src/lib/publicaciones.test.ts` › «C3 · entrega solo las programadas vencidas»
- **C4** · Dado una fila instagram vencida con `video: "v1-publicidad-e01.mp4"` y otra facebook con `texto: "  "` ·
  Cuando se atiende `pendientes` · Entonces ninguna está en `publicaciones` de la respuesta, no hay ningún `PATCH` a
  `…/rest/v1/publicaciones` y queda un log `evento: "publicacion_incompleta"` por fila con su `id` y `campos: ["video"]`
  o `campos: ["texto"]`, sin el valor de esos campos
  · **Verifica:** `src/lib/publicaciones.test.ts` › «C4 · una publicación sin video ni texto no se entrega»
- **C5** · Dado la fila `…0003` (linkedin, vencida, `utm_content: "e01"`, video `https://videos.ejemplo.cl/v1-e01.mp4`) y
  `emailDueno: "dueno@ejemplo.cl"` · Cuando se atiende `pendientes` · Entonces primero sale un `POST` a
  `…/rest/v1/salidas?on_conflict=clave` con `Prefer: resolution=ignore-duplicates,return=minimal` y cuerpo
  `destino: "correo"`, `tipo: "aviso_publicacion"`, `clave: "aviso_publicacion:00000000-0000-4000-8000-000000000003"`, sin
  `lead_id`, y `carga` con `destinatario: "dueno@ejemplo.cl"`, `asunto: "Publicación asistida en LinkedIn · e01"` y un
  `texto` que trae, en este orden, las líneas «Texto de la publicación: Texto de prueba», «Enlace: <el enlace tal
  cual>», «Video: https://videos.ejemplo.cl/v1-e01.mp4» y «Cuándo: martes 5 de enero 08:30 (hora de Chile)»; después
  sale un `PATCH` a `…/rest/v1/publicaciones?id=eq.00000000-0000-4000-8000-000000000003&estado=eq.programada` con cuerpo
  `{"estado":"asistida"}`; y `…0003` no está en `publicaciones` de la respuesta
  · **Respuesta:** issue.md §Respuestas R3
  · **Verifica:** `src/lib/publicaciones.test.ts` › «C5 · linkedin sin app queda asistida y avisa»
- **C6** · Dado la fila `…0003` y `emailDueno: undefined` (o `"  "`) · Cuando se atiende `pendientes` · Entonces no hay
  ningún `POST` a `…/rest/v1/salidas`, sí el `PATCH` a `asistida` de C5, y queda un log
  `evento: "publicacion_aviso_sin_destinatario"` con `id`, `asunto` y `texto` del aviso (para copiarlo desde los logs)
  · **Verifica:** `src/lib/publicaciones.test.ts` › «C6 · sin EMAIL_AVISOS_DUENO queda asistida y el aviso en los logs»
- **C7** · Dado la fila `…0003` más la `…0001`, y que el `POST` a `…/rest/v1/salidas` responde 500 en sus dos intentos ·
  Cuando se atiende `pendientes` · Entonces no hay `PATCH` a `…0003` (sigue `programada`), queda el log
  `evento: "publicacion_aviso_no_encolado"` con `id`, `status: 500` e `intentos: 2`, y la respuesta igual es 200 con
  `…0001` en `publicaciones`; en una segunda llamada con el `POST` respondiendo 201, la `clave` es la misma de la
  primera y el `PATCH` a `asistida` sale (RO-06)
  · **Verifica:** `src/lib/publicaciones.test.ts` › «C7 · si la cola falla la fila espera y el reintento la cierra»
- **C8** · Dado que el `GET` a `…/rest/v1/publicaciones` responde 500 en sus dos intentos · Cuando se atiende
  `pendientes` · Entonces responde `{ status: 502, body: { ok: false } }` y queda el log
  `evento: "publicaciones_supabase_fallido"` con `ruta`, `status` e `intentos`
  · **Verifica:** `src/lib/publicaciones.test.ts` › «C8 · Supabase caído responde 502»
- **C9** · Dado la fila `…0001` en `programada` · Cuando llega a `hecha` el cuerpo firmado
  `{"id":"00000000-0000-4000-8000-000000000001","idExterno":"17900000000000001"}` · Entonces sale un `GET` a
  `…/rest/v1/publicaciones?select=id,estado&id=eq.00000000-0000-4000-8000-000000000001&limit=1`, después un `PATCH` a
  `…/rest/v1/publicaciones?id=eq.00000000-0000-4000-8000-000000000001&estado=eq.programada` con cuerpo
  `{"estado":"publicada","id_externo":"17900000000000001","publicada_en":"2027-01-05T12:00:00.000Z"}`, y la respuesta es
  `{ status: 200, body: { ok: true } }`
  · **Verifica:** `src/lib/publicaciones.test.ts` › «C9 · hecha guarda id_externo»
- **C10** · Dado la fila `…0002` en `programada` · Cuando llega a `hecha`
  `{"id":"00000000-0000-4000-8000-000000000002","error":"Meta respondió 400"}` · Entonces el `PATCH` con filtro
  `estado=eq.programada` lleva `{"estado":"fallida"}`, queda el log `evento: "publicacion_fallida"` con `id` y
  `error: "Meta respondió 400"`, y la respuesta es `{ status: 200, body: { ok: true } }`; un `error` de 1 500 caracteres
  llega al log recortado a 1 000
  · **Verifica:** `src/lib/publicaciones.test.ts` › «C10 · un error de Meta deja la publicación fallida»
- **C11** · Dado la fila `…0001` ya `publicada` · Cuando llega a `hecha` `{ id: "…0001", idExterno: "otro" }` · Entonces
  responde `{ status: 200, body: { ok: true } }` sin ningún `PATCH`; con un id que Supabase no devuelve (`[]`) responde
  `{ status: 404, body: { ok: false } }`; y con los cuerpos `"hola"`, `{"id":"no-es-uuid","idExterno":"1"}`,
  `{"id":"<uuid>"}` (sin `idExterno` ni `error`) y `{"id":"<uuid>","idExterno":"1","error":"x"}` responde
  `{ status: 400, body: { ok: false } }` sin llamar a Supabase
  · **Verifica:** `src/lib/publicaciones.test.ts` › «C11 · hecha es idempotente y valida el cuerpo»
- **C12** · Dado la fila `…0001` en `programada` y que el `PATCH` de C9 responde 500 en sus dos intentos · Cuando llega
  a `hecha` con `idExterno: "17900000000000001"` · Entonces responde `{ status: 502, body: { ok: false } }` y queda el
  log `evento: "publicacion_sin_guardar"` con `id` e `id_externo: "17900000000000001"` (rastro para conciliar a mano,
  RO-04)
  · **Verifica:** `src/lib/publicaciones.test.ts` › «C12 · publicada sin guardar deja rastro con los ids»
- **C13** · Dado `src/content/publicaciones.ts` · Cuando se compara con `docs/embudo-escritura/publicaciones.md` ·
  Entonces los rótulos «Texto de la publicación», «Enlace», «Video» y «Cuándo» están tal cual en la línea de
  encabezados de la tabla de §1, el asunto es `"Publicación asistida en LinkedIn · {utm_content}"` (S1) y el aviso
  armado de C5 no contiene `!`, `¡` ni un marcador `{…}` sin reemplazar; en el HTML un `texto` con `<b>` aparece como
  `&lt;b&gt;`
  · **Verifica:** `src/lib/publicaciones.test.ts` › «C13 · los rótulos del aviso salen de publicaciones.md»
- **C14** · Dado los dos Route Handlers creados · Cuando corre
  `grep -n "request.text()\|x-iapro-firma\|N8N_HMAC_SECRET\|leerConfigSupabase" src/app/api/publicaciones/pendientes/route.ts src/app/api/publicaciones/hecha/route.ts`
  · Entonces cada patrón aparece en los dos archivos, `grep -c "EMAIL_AVISOS_DUENO" src/app/api/publicaciones/pendientes/route.ts`
  devuelve `1`, y `grep -c "export const runtime" src/app/api/publicaciones/pendientes/route.ts src/app/api/publicaciones/hecha/route.ts`
  devuelve `0` para cada uno
  · **Verifica:** los comandos exactos de arriba (la lógica vive en `src/lib/publicaciones.ts`, igual que
  `src/app/api/salidas/pendientes/route.ts`)
- **C15** · Dado `n8n/workflows/pruebas/embudo-publicaciones.json` · Cuando se lee el JSON · Entonces su `name` es
  `embudo-publicaciones`, su `scheduleTrigger` tiene `rule.interval` igual a `[{ "field": "hours", "hoursInterval": 1 }]`,
  trae un solo nodo `n8n-nodes-base.code` y ningún `n8n-nodes-base.if`, `switch` ni `filter`, `active` es `false`,
  `settings.timezone` es `America/Santiago`, el texto no contiene `credentials`, y el bloque entre
  `// <bloque-puro publicaciones>` y `// </bloque-puro>` es idéntico al de `n8n/codigo/publicaciones.mjs`
  · **Verifica:** `src/lib/publicaciones-n8n.test.ts` › «C15 · copia idéntica del JSON, cada hora»
- **C16** · Dado el bloque puro · Cuando se firma `""` con `firmar(crypto, "", "prueba-prueba-prueba", 1799150400000)` ·
  Entonces `verificarFirma` de `src/lib/firma.ts` la acepta con ese cuerpo y ese reloj, y el código del nodo contiene
  `"/api/publicaciones/pendientes"`, `"/api/publicaciones/hecha"`, `"X-Iapro-Firma"`, `$env.APP_URL`,
  `$env.N8N_HMAC_SECRET` y `$env.META_PAGE_TOKEN`, y no contiene `HUBSPOT_TOKEN`, `BREVO_API_KEY` ni `api.hubapi.com`
  · **Verifica:** `src/lib/publicaciones-n8n.test.ts` › «C16 · firma igual que la app y usa solo el token de Meta»
- **C17** · Dado `pasadaPublicaciones` con `httpRequest` simulado, token `token-prueba` y la app respondiendo
  `{ publicaciones: [{ id: "…0002", red: "facebook", video, texto }] }` · Cuando corre la pasada · Entonces pide
  `POST <app>/api/publicaciones/pendientes` con cuerpo `""` y `X-Iapro-Firma`; llama `POST
  https://graph.facebook.com/v21.0/me/videos` con `Authorization: Bearer token-prueba` y cuerpo
  `{ file_url: <video>, description: <texto> }`; y, con Meta devolviendo `{ id: "F1" }`, confirma con `POST
  <app>/api/publicaciones/hecha` firmado y cuerpo `{"id":"…0002","idExterno":"F1"}`
  · **Verifica:** `src/lib/publicaciones-n8n.test.ts` › «C17 · publica el video de Facebook y confirma su id»
- **C18** · Dado la app devolviendo una publicación `instagram` · Cuando corre la pasada · Entonces, en este orden:
  `GET …/v21.0/me?fields=instagram_business_account` (Meta da `{ instagram_business_account: { id: "IG1" } }`);
  `POST …/v21.0/IG1/media` con `{ media_type: "REELS", video_url: <video>, caption: <texto> }` (da `{ id: "K1" }`);
  `GET …/v21.0/K1?fields=status_code` que responde `IN_PROGRESS` y luego `FINISHED`, con `esperar(10000)` entre las dos;
  `POST …/v21.0/IG1/media_publish` con `{ creation_id: "K1" }` (da `{ id: "M1" }`); y la confirmación
  `{"id":"…0001","idExterno":"M1"}`. `contenedorInstagram` y `publicarInstagram` del bloque puro devuelven esas rutas
  (sin host ni versión) y esos cuerpos
  · **Verifica:** `src/lib/publicaciones-n8n.test.ts` › «C18 · el Reel pasa por contenedor, espera y publicar»
- **C19** · Dado dos publicaciones, la primera con Meta respondiendo 400 y la segunda con un contenedor que sigue
  `IN_PROGRESS` en las 30 consultas · Cuando corre la pasada · Entonces la primera se confirma con
  `{"id":"…","error":"Meta respondió 400"}` (sin el cuerpo de la respuesta de Meta ni el token), la segunda con
  `{"id":"…","error":"Meta no terminó de procesar el video"}` y sin llamar a `media_publish`, y las dos confirmaciones
  salen
  · **Verifica:** `src/lib/publicaciones-n8n.test.ts` › «C19 · un fallo de Meta se confirma con error y sigue con la otra»
- **C20** · Dado dos publicaciones de Facebook publicadas y que la confirmación de la primera a `/api/publicaciones/hecha`
  lanza · Cuando corre la pasada · Entonces la segunda igual se publica y se confirma, y al final la pasada lanza un
  `Error` cuyo mensaje dice «1 publicación sin confirmar» (sin ids, sin token); sin publicaciones devuelve
  `{ publicaciones: 0 }` sin llamar a Meta
  · **Verifica:** `src/lib/publicaciones-n8n.test.ts` › «C20 · una confirmación perdida termina la pasada en error»
- **C21** · Dado el workflow y el bloque puro nuevos · Cuando corre `pnpm vitest run src/lib/n8n-sin-negocio.test.ts` ·
  Entonces pasa, con `embudo-publicaciones.json` dentro de la lista de workflows esperados de «C1», sin `IF`, `Switch`
  ni `Filter` (C2), sin ningún campo con que la app decide (C5), con `graph.facebook.com` en ningún archivo de `src/`
  que no sea prueba (C9) y sin `api.hubapi.com` ni `HUBSPOT_TOKEN` en n8n (C10)
  · **Verifica:** el comando exacto de arriba, en verde

## 6. Riesgos y supuestos

- **Riesgo de datos (irreversible):** la app **escribe** en producción `publicaciones.estado` (`asistida`, `publicada`,
  `fallida`, siempre con el filtro `estado=eq.programada`) e **inserta** en `salidas` el aviso asistido (idempotente por
  `clave`). Lo que no se deshace es la publicación en Instagram y Facebook, que hace n8n: si la confirmación a
  `/api/publicaciones/hecha` se pierde, la fila sigue `programada` y la pasada de la hora siguiente la vuelve a publicar.
  Se mitiga con el rastro de C12 (`publicacion_sin_guardar` con los ids) y con C20 (la ejecución de n8n termina en error
  y se ve en su historial); evitarlo del todo exigiría un estado «en curso» y una migración (§3 NO). El mismo riesgo ya
  lo acepta `embudo-salidas` con los DM.
- **Riesgo de seguridad:** dos rutas públicas sin sesión: firma HMAC sobre el cuerpo crudo antes de parsear, en tiempo
  constante (`src/lib/firma.ts`), 503 sin secreto. `META_PAGE_TOKEN` vive solo en el workflow (`$env`) y nunca en
  `src/`; ningún log trae el token, la respuesta de Meta ni el correo del dueño (C4, C6, C19, C20). `fetch` y
  `httpRequest` simulados en todos los tests.
- **Nivel de riesgo esperado: alto.** Lo suben `n8n/workflows/**` y `n8n/codigo/**` (alto por `riesgo.reglas_proyecto`
  de `factory.config.json`: el gate no corre el workflow ni habla con Meta); `src/app/api/**` ya es medio. La tanda
  entera es alta además por `content/legal/**` (RF-60). Nada de este bloque lo baja.
- **S1 · Asunto del aviso asistido (supuesto, lo revisa Sergio en el PR):** la Spec RF-58, TBD-18 y el diseño §6 piden
  «un correo con el texto y el enlace listos para pegar», pero ningún documento fija su asunto. Se usa
  «Publicación asistida en LinkedIn · {utm_content}», con la forma del aviso de comentario de §12.8
  («Comentario en LinkedIn · {publicación}») y la palabra de TBD-18 y `06-videos-y-sesiones.md` línea 41
  («asistida»). Los rótulos del cuerpo sí son literales (encabezados de `publicaciones.md` §1). CLAUDE.md «Cómo
  trabajar» 7: un requisito ambiguo se construye con el supuesto escrito y Sergio corrige en la revisión. Ver P2.
- **S2 · Un error de Meta deja la fila `fallida` sin reintento:** la tabla no tiene columna de intentos y volver a
  publicar un video que quizás sí salió es lo que RO-04 evita. Sergio la vuelve a `programada` a mano si quiere
  reintentar.
- **S3 · Solo se entrega un video con URL `https://`:** la API Graph sube el video desde una URL pública (`file_url`,
  `video_url`); `publicaciones.video` admite «nombre del archivo o URL» (diseño §4.2) y los archivos los entrega Sergio
  en la última tanda. Mientras la fila tenga solo el nombre, cada pasada la salta con el log de C4.
- **S4 · Transporte de Meta en n8n:** Facebook `POST /me/videos` (`file_url`, `description`) con el token de página;
  Instagram contenedor `POST /<ig>/media` con `media_type: "REELS"`, sondeo `GET /<contenedor>?fields=status_code` cada
  10 s hasta 30 veces, y `POST /<ig>/media_publish`; el id de Instagram sale de `GET /me?fields=instagram_business_account`,
  sin variable nueva. Versión `v21.0`, la de `embudo-salidas`. Es transporte, no negocio: qué y cuándo publicar lo
  decide la app (RN-15). El texto va como `caption`/`description` sin el enlace: en Instagram y Facebook el enlace lo
  manda el DM de RF-59 (`publicaciones.md` filas 2 y 3).
- **S5 · `SOCIAL_PROVEEDOR=ninguno` no apaga las publicaciones en este bloque:** sin adaptador de redes (§8) no hay qué
  elegir; el interruptor real es que Sergio active o no el workflow en n8n. Si se quiere el apagado por variable, va con
  el adaptador (P1).
- **S6 · Tope por pasada = `MAX_SALIDAS_POR_PASADA` (50)** de la cola: la Spec RF-58 no fija uno y son 8 filas al mes.
- **S7 · Activación:** importar y activar `embudo-publicaciones` en el n8n **iapro · PRODUCCIÓN**, darle
  `META_PAGE_TOKEN` y cargar los videos con URL pública son pasos de Sergio en la última tanda
  (`docs/embudo-escritura/06-videos-y-sesiones.md`). Hasta entonces las rutas existen y responden.

## 7. Preguntas abiertas

- P1 · ¿Quién construye `src/lib/proveedores/meta-social.ts` y qué devuelve al «armar»? El issue lo pone en este
  bloque, pero la Spec RF-58 no lo nombra, la Respuesta RF-43 · P3 dice que el adaptador de redes solo arma y no envía
  (skill `plataforma-automatizacion`), y `ProveedorSocial.publicarVideo` devuelve un `idExterno` que en este flujo
  recién llega después, por `/api/publicaciones/hecha`. · **Bloquea:** no · **Se resuelve con:** Spec RNF-08
  (pendiente, fuera de esta tanda) y `.fabrica/tareas/66/01-spec-RF-43.md` S9 («qué `idExterno` devuelven al armar lo
  fija la tanda que los construya»); queda para RF-59 (bloque 4), que usa `responderComentario` y `enviarMensaje`, o
  para INT-1.
- P2 · ¿El asunto del aviso de publicación asistida es «Publicación asistida en LinkedIn · {utm_content}» (S1)? ·
  **Bloquea:** no · **Se resuelve con:** Sergio en la revisión del PR (riesgo alto, lo mezcla él); si cambia, se cambia
  solo `src/content/publicaciones.ts`.

## 8. Fuera de la Spec

- **El adaptador `meta-social.ts` y su batería de contrato:** el issue (`issue.md:24`) lo pide y dice que es «el único
  archivo de `src/` donde puede aparecer `graph.facebook.com`». Eso no es así: la guardia
  `src/lib/n8n-sin-negocio.test.ts` › «C9» prohíbe `graph.facebook.com` en **todo** `src/` (línea 71) y comprueba que
  marca justo `src/lib/proveedores/meta-social.ts` (líneas 179–184); y la skill `plataforma-automatizacion` dice que
  ningún archivo de la app llama a la API de Meta. Gana la skill. Además `contrato.test-kit.ts` hoy solo tiene la batería
  del CRM. RF-58 no lo necesita: la app arma y n8n publica (P1).
- Un aviso a Sergio cuando una publicación queda `fallida` o cuando una pasada no confirma: la Spec no lo define; hoy
  queda en los logs de Railway y en el historial de ejecuciones de n8n.

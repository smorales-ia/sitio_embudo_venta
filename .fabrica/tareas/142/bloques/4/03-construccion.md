# Construcción · tarea 142 · bloque 4/6 (RF-59) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/social.ts | A | La decisión del webhook de Meta: `manejarVerificacionMeta`, `manejarWebhookMeta`, `contienePalabraClave`, `enlaceDm`, `crearLimitador` y `verificarFirmaMeta` (`sha256=<hex>`, `timingSafeEqual`). Orden de entrada: secreto (503) → firma sobre el cuerpo crudo (401) → Supabase (503) → JSON (400) → zod (desconocido = 200 sin escribir) → límite de 60 por minuto. Por evento: lee `interacciones` por `id_externo` (ya visto = nada); en un comentario busca la publicación por `red` e `id_externo` (ajena = nada); encola las salidas con `encolarSalida` (clave `social:<id>:<tipo>`) y después inserta `interacciones` (`on_conflict=id_externo`, `ignore-duplicates`), como pide RO-06. Reutiliza `pedirSupabase` y `encolarSalida` de `src/lib/salidas.ts`, sin cambiarlos. Logs solo con evento, paso, red, tipo, estado e intentos |
| src/content/social.ts | A | Los cuatro textos de §12.8 tal cual, con `{enlace}` y `{publicación}` sin reemplazar |
| src/app/api/social/meta/route.ts | A | `GET` (reto, `text/plain`) y `POST` (`request.text()`, `x-hub-signature-256`, `META_APP_SECRET`, `META_VERIFY_TOKEN`, `leerConfigSupabase`). Un limitador único del módulo. Sin `export const runtime` |
| src/app/escritura/page.tsx | M | `metadataBase` desde `urlSitio()` y `openGraph.images: ["/iapro-logo.png"]` (R4), mismo patrón que `/escritura/videos` |
| docs/embudo-escritura/publicaciones.md | — | Sin cambios: §2 ya dice lo que pide R7 (lo avisó `02-pruebas.md`; C23 en verde) |

## Criterios → test que lo cubre
Todos en `src/lib/social.test.ts`, verdes con `pnpm exec vitest run src/lib/social.test.ts src/lib/n8n-sin-negocio.test.ts` (2 archivos, 34 casos).
- RF-59 · C1 → «C1 · reto de verificación»
- RF-59 · C2 → «C2 · token de verificación equivocado responde 403»
- RF-59 · C3 → «C3 · sin META_VERIFY_TOKEN responde 503»
- RF-59 · C4 → «C4 · sin META_APP_SECRET responde 503»
- RF-59 · C5 → «C5 · 401 con firma inválida»
- RF-59 · C6 → «C6 · sin Supabase responde 503»
- RF-59 · C7 → «C7 · cuerpo ilegible 400 y desconocido 200 sin escribir»
- RF-59 · C8 → «C8 · comentario en publicación nuestra encola respuesta y DM con sus UTM»
- RF-59 · C9 → «C9 · comentario de Facebook encola respuesta y DM con fb_dm»
- RF-59 · C10 → «C10 · la palabra clave ESCRITURA sin mayúsculas, tildes ni signos»
- RF-59 · C11 → «C11 · comentario sin ESCRITURA se registra y no se responde»
- RF-59 · C12 → «C12 · mensaje directo responde con el enlace»
- RF-59 · C13 → «C13 · cuenta propia, publicación ajena y repetido no hacen nada»
- RF-59 · C14 → «C14 · RO-06 · fallo en cada escritura y reintento sin duplicar»
- RF-59 · C15 → «C15 · Supabase caído responde 502 y el log no trae datos de la persona»
- RF-59 · C16 → «C16 · RN-23 · no guarda más campos que los permitidos»
- RF-59 · C17 → «C17 · más de 60 eventos por minuto se acusan con 200 y se descartan»
- RF-59 · C18 → «C18 · responde a cualquier hora»
- RF-59 · C19 → «C19 · cada texto de social.ts está tal cual en el documento»
- RF-59 · C20 → «C20 · la ruta lee el cuerpo crudo y los secretos del servidor»
- RF-59 · C21 → «C21 · sin hosts de Meta ni token de página en la app» + `src/lib/n8n-sin-negocio.test.ts` (11 en verde)
- RF-59 · C22 → «C22 · /escritura tiene og:image»
- RF-59 · C23 → «C23 · publicaciones.md §2 dice lo mismo que el código» (ya verde sin cambios)

Además: `pnpm typecheck` sin errores; `eslint` sobre los cuatro archivos tocados sin errores; `pnpm exec vitest run src/lib`
→ 51 archivos, 619 casos en verde; `pnpm brain:check` 0 errores; `pnpm spec:check` 0 errores;
`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/142/01-spec.md` → salida 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- `docs/embudo-escritura/publicaciones.md` no se tocó: §2 ya estaba corregido según R7 (el archivo queda fuera del diff,
  que es lo que pide CE1 si no hay cambio).
- `/escritura` arma `metadataBase` con un pequeño ayudante (`baseDelSitio(urlSitio())`) dentro del objeto `metadata`, en
  vez de la constante fuera del objeto de `/escritura/videos`: el test C22 busca el texto `urlSitio()` dentro del
  bloque `metadata`. El resultado es el mismo.
- Decisiones menores dentro de lo que la spec no fija: el `GET` exige además `hub.mode=subscribe` (403 si no) y
  responde 400 si falta `hub.challenge` con el token correcto. Un `utm_content` vacío en la fila de la publicación deja
  el enlace sin ese parámetro. Con varios eventos en un aviso, un fallo de Supabase en uno no frena los demás y la
  respuesta final es 502 (Meta reintenta; las claves y el `id_externo` absorben la repetición). El límite cuenta solo
  los comentarios nuevos y mensajes de otras personas (lo propio, ecos, ediciones y reacciones no gastan cupo).

## Notas fuera de alcance (FA-128)
- El riesgo de Meta de §6 de la spec sigue en pie: el DM tras un comentario va con `carga.id` = id de la persona; si
  Meta exige `recipient: { comment_id }` para quien solo comentó, hay que tocar `n8n/codigo/salidas.mjs`,
  `cargaSocialSchema` y el workflow (riesgo alto). Lo cruza INT-1.
- La firma de Meta no trae marca de tiempo: un aviso repetido es posible y lo absorbe la idempotencia (clave de la
  salida e `id_externo` único), no una ventana de tiempo.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

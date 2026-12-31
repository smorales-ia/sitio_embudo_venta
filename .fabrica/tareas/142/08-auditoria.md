VEREDICTO: PASA

INTEGRACIÓN: PASA

# Auditoría ciega · tarea 142 · tanda E (RF-60, RF-57, RF-58, RF-59, RN-23, INT-1) · 29-dic-2026

Modo tanda (`auditor-tanda.md`). Leí solo las seis `01-spec-*.md`, el brain por su índice y mapa, las skills de proyecto y el código. Diff medido: `git fetch origin dev` y `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` → 28 archivos, +4211/−16. Rama `fabrica/142-escritura-redes-publicaciones-privacidad`, HEAD `adf4eb2`.

## Comandos que corrí (gate una sola vez, sobre la cabeza de la tanda)

| Comando | Resultado |
|---|---|
| `test -d node_modules \|\| pnpm install --frozen-lockfile` | instaló (FA-138), exit 0 |
| `node scripts/fabrica/alcance.mjs verificar 142` | `CE1 OK · 141 archivos, todos en la spec o en .fabrica/tareas/142/` · `CE2 OK · ninguna línea agregada calza con un patrón de secreto` · `CE3 OK · brain:check sin errores` · `Carril según el diff: completo` · `Criterios estándar: CUMPLE` (CE4 no aplica: no toca `plantillas/produccion/**`) |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0 |
| `TZ=UTC pnpm test` | `Test Files 54 passed (54)` · `Tests 649 passed (649)` · exit 0 |
| `pnpm test:hooks` | exit 0 |
| `pnpm brain:check` | exit 0 (aviso `[tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)`: no es de este diff, `.claude/` no cambia) |
| `pnpm spec:check` | exit 0 |
| `pnpm build` | exit 0; aparecen `ƒ /api/publicaciones/pendientes`, `ƒ /api/publicaciones/hecha`, `ƒ /api/interacciones/purgar`, `ƒ /api/social/meta`, `○ /escritura` |
| INT-1 C9 (a): `pnpm vitest run` con los 17 archivos literales de la spec | `Test Files 17 passed (17)` · `Tests 181 passed (181)` · exit 0 |
| `git status --short` tras el gate | vacío (el build no ensucia el árbol) |

## Criterios · `<RF> · Cn → OK/FAIL → evidencia`

### RF-60 · política de privacidad (bloque 1)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `grep -cxF '\| Meta (Instagram y Facebook) \| Recibir … 90 días \| Estados Unidos e Irlanda \|' content/legal/privacidad.md` → `1` (línea 52) |
| C2 | OK | `grep -A2 -xF '\| Meta \| Medición…'` imprime 3 líneas: medición (51), la de C1 (52), «Escritura en un clic» (53) |
| C3 | OK | `grep -A1 -xF -e '- Consentimiento para emails: hasta que lo retires.'` → esa línea y debajo `- Comentarios y mensajes que nos dejas en Instagram y Facebook: 90 días desde que los recibimos.` (línea 68) |
| C4 | OK | los dos `grep -c` → `1` y `1` |
| C5 | OK | `git diff --numstat origin/dev...HEAD -- content/legal/privacidad.md ':(exclude).fabrica'` → `2	0	content/legal/privacidad.md` |
| C6 | OK | `grep -c '{{' content/legal/privacidad.md` → `6`; `src/lib/tokens.test.ts` dentro de la suite de 17 archivos en verde |

### RF-57 · tabla de publicaciones, migración de carga y purga (bloque 2)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `docs/embudo-escritura/publicaciones.md:11-18`: 8 filas, cada enlace `https://iapro.cl/escritura?utm_source=…&utm_medium=social&utm_campaign=escritura&utm_content=…`; filas 6 y 8 con `ig_dm` y `fb_dm`. Test «RF-57 · C1» en verde (`publicaciones-tabla.test.ts:85`) |
| C2 | OK | pares (red, utm) de la tabla = los 10 de la spec; test «RF-57 · C2» (`:117`) en verde |
| C3 | OK | cabecera `publicaciones.md:5-6` dice `https://iapro.cl`; el diff borra `railway.app` y todo `…&utm_`; test «RF-57 · C3» (`:128`) |
| C4 | OK | `publicaciones.md` §2 (líneas 25-31): `**ESCRITURA**`, «sin distinguir mayúsculas, tildes ni signos», «no recibe nada», `` `interacciones` ``, «Los mensajes directos no llevan palabra clave»; ya no dice «cualquier comentario con texto» (R7). Test «RF-57 · C4» (`:138`) |
| C5 | OK | diseño §12.9 intacto (no está en el diff; leí el tramo: `45 a 60 s`, `\| 0–3 \|`, `e01`/`e02`/`e03`, «Comenta ESCRITURA y te mando el enlace.»); test «RF-57 · C5» (`:158`) |
| C6 | OK | `supabase/migrations/20261229120000_publicaciones_carga_y_purga.sql:13-28`: `insert into public.publicaciones (red, video, texto, utm_content, enlace)`, `as v (…)`, `where not exists (…p.red = v.red and p.utm_content = v.utm_content)`; 10 tuplas, una por línea (17-26), textos y enlaces literales de la tabla, videos `v1-publicidad-e0N.mp4`/`v2-como-funciona.mp4`; sin `programada_para` ni `'programada'`. Test «RF-57 · C6» (`:176`) compara con la tabla leída del `.md` |
| C7 | OK | `…sql:30-51`: `create or replace function public.interacciones_purgar()` `returns integer` `set search_path = ''` · `delete from public.interacciones where creado_en < now() - interval '90 days'` · `revoke execute … from public, anon, authenticated` · `grant execute … to service_role` · `grant delete on public.interacciones to service_role` |
| C8 | OK | sin `security definer`, `create policy`, `alter table`, `drop `, `truncate`, `update public.`, `disable row level security`; un solo `delete from` (línea 39). `git diff --name-only origin/dev...HEAD -- supabase/migrations ':(exclude).fabrica'` → solo `supabase/migrations/20261229120000_publicaciones_carga_y_purga.sql` |
| C9 | OK | `docs/brain/migraciones-aplicadas.md:18`: `\| \`…20261229120000_publicaciones_carga_y_purga.sql\` \| pendiente \| — \|`; las 5 anteriores siguen `aplicada` (el diff solo agrega 1 línea) |

### RF-58 · publicar: rutas y workflow `embudo-publicaciones` (bloque 3)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/publicaciones.ts:63-66,82-86`: `publicaciones_sin_config` con `ruta` y `falta: "N8N_HMAC_SECRET"`/`"supabase"`, 503 antes de cualquier `fetch`; test «C1 · 503 sin configuración» (`publicaciones.test.ts:146`) |
| C2 | OK | `verificarFirma` de `src/lib/firma.ts` sobre el cuerpo crudo (`publicaciones.ts:84`); test «C2 · 401 sin firma válida» (`:165`) |
| C3 | OK | `publicaciones.ts:213-218`: `GET …/rest/v1/publicaciones?select=…&estado=eq.programada&programada_para=lte.<ahora>&order=programada_para.asc&limit=50`; `estaVencida` vuelve a filtrar (`:131-134`); la respuesta lleva solo `{ id, red, video, texto }` (`:36-41,142`). Test «C3» (`:180-212`) afirma URL, filtros y cuerpo exacto |
| C4 | OK | `armarPublicacion` (`:137-143`) exige `https://` y texto no vacío; log `publicacion_incompleta` con `id`, `red`, `campos` sin valores (`:240`); test «C4» (`:214-235`) comprueba también que el log no trae el valor |
| C5 | OK | `asistirLinkedin` (`:150-198`): primero `encolarSalida` `destino: "correo"`, `tipo: "aviso_publicacion"`, `clave: aviso_publicacion:<id>` sin `lead_id`, después `PATCH …?id=eq.<id>&estado=eq.programada` `{"estado":"asistida"}`; test «C5» (`:237-273`) afirma orden `["GET","POST","PATCH"]`, asunto `Publicación asistida en LinkedIn · e01`, las 4 líneas en orden y que `armarSalida` de la cola acepta la carga |
| C6 | OK | `:167-171`: sin destinatario → log `publicacion_aviso_sin_destinatario` con `id`, `asunto`, `texto` y PATCH a `asistida` igual; test «C6» (`:275`) |
| C7 | OK | `:183-193`: si encolar falla → log `publicacion_aviso_no_encolado` `{id,status,intentos}` y `return` sin PATCH (sigue `programada`); clave recalculable; test «C7» (`:293`) |
| C8 | OK | `:223-226`: lectura fallida → `publicaciones_supabase_fallido` y 502; test «C8» (`:321`) |
| C9 | OK | `:287-316`: `GET …?select=id,estado&id=eq.<id>&limit=1` y `PATCH …&estado=eq.programada` `{estado:"publicada", id_externo, publicada_en: ahora}`; test «C9 · hecha guarda id_externo» (`:332`) |
| C10 | OK | `:307-309`: `publicacion_fallida` con `error.slice(0, 1000)` y PATCH `{estado:"fallida"}`; test «C10» (`:348`) |
| C11 | OK | `hechaSchema` (`:253-259`): `z.uuid()`, `idExterno` XOR `error` por `refine`; fila no `programada` → 200 sin PATCH (`:304`); `[]` → 404 (`:298`); test «C11» (`:369`) |
| C12 | OK | `:317-318`: `publicacion_sin_guardar` con `id` e `id_externo`, luego 502; test «C12» (`:394`) |
| C13 | OK | `src/content/publicaciones.ts:11-22`: rótulos «Texto de la publicación», «Enlace», «Video», «Cuándo» = encabezados de `publicaciones.md:9`; asunto `Publicación asistida en LinkedIn · {utm_content}`; HTML con `escapar`; test «C13» (`:405`) |
| C14 | OK | `grep -n "request.text()\|x-iapro-firma\|N8N_HMAC_SECRET\|leerConfigSupabase"` → los 4 patrones en los dos `route.ts` (líneas 9,12,15,16,17 de cada uno); `grep -c "EMAIL_AVISOS_DUENO" …pendientes/route.ts` → `1`; `grep -c "export const runtime"` → `0` y `0` |
| C15 | OK | `n8n/workflows/pruebas/embudo-publicaciones.json`: `name: embudo-publicaciones`, `active: false`, `settings.timezone: America/Santiago`, un `scheduleTrigger` `[{field:"hours",hoursInterval:1}]`, un solo nodo `n8n-nodes-base.code`, sin `if`/`switch`/`filter`; `grep -c credentials` → `0`; copia idéntica medida por el test «C15» (`publicaciones-n8n.test.ts:111`) |
| C16 | OK | `n8n/codigo/publicaciones.mjs:9-13` `firmar` igual a `src/lib/firma.ts`; el bloque nombra `/api/publicaciones/pendientes`, `/api/publicaciones/hecha`, `X-Iapro-Firma`; el `jsCode` usa `$env.APP_URL`, `$env.N8N_HMAC_SECRET`, `$env.META_PAGE_TOKEN`; `grep -rn "api.hubapi.com\|HUBSPOT_TOKEN" n8n/` → nada. Test «C16» (`:126`) |
| C17 | OK | `videoFacebook` → `/me/videos` `{file_url, description}` (`.mjs:21-23`); `Authorization: Bearer <token>` (`:62`); confirma `{id, idExterno}` (`:123,131`). Tests «C17» ×2 (`:142,165`) |
| C18 | OK | `.mjs:80-110`: `GET /me?fields=instagram_business_account` → `POST /<ig>/media` `{media_type:"REELS", video_url, caption}` → `GET /<k>?fields=status_code` con `esperar(10000)` entre consultas → `POST /<ig>/media_publish` `{creation_id}`. Test «C18» (`:185`) |
| C19 | OK | `.mjs:124-128`: error = `Meta respondió <estado>` o mensaje propio («Meta no terminó de procesar el video» tras 30 consultas, `:102-108`), nunca el cuerpo de Meta ni el token; sigue con la siguiente. Test «C19» (`:224`) |
| C20 | OK | `.mjs:129-141`: cuenta `sinConfirmar` y lanza «… 1 publicación sin confirmar» sin ids; sin publicaciones devuelve `{ publicaciones: 0 }` sin llamar a Meta (`:77`). Test «C20» (`:246`) |
| C21 | OK | `src/lib/n8n-sin-negocio.test.ts:93` suma `"embudo-publicaciones.json"`; la guardia pasa en la suite (C1–C11); `grep -rln "graph.facebook.com\|graph.instagram.com" src \| grep -v .test.ts` → nada |

### RF-59 · respuesta automática de Meta (bloque 4)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/social.ts:116-130`: `hub.mode=subscribe` + token en tiempo constante (`igualesSeguro`, `:85-87`) → 200 con `hub.challenge` tal cual; test «C1» (`social.test.ts:274`) |
| C2 | OK | `:124-126` → 403 con cuerpo vacío; test «C2» (`:279`) |
| C3 | OK | `:118-121`: `social_sin_config` `falta: "META_VERIFY_TOKEN"`, 503; test «C3» (`:288`) |
| C4 | OK | `:413-416`: `falta: "META_APP_SECRET"`, 503 antes de la firma; test «C4» (`:312`) |
| C5 | OK | `verificarFirmaMeta` (`:90-97`): exige prefijo `sha256=`, hex válido, largo igual y `timingSafeEqual`; test «C5» con los 4 casos (`:322`) |
| C6 | OK | `:418-421`: `falta: "supabase"` tras la firma válida; test «C6» (`:338`) |
| C7 | OK | `:423-430`: JSON ilegible → 400; `avisoSchema` no calza → 200 `{ok:true}` sin escribir; test «C7» (`:346`) |
| C8 | OK | `procesarEvento` (`:303-402`): dos `POST …/salidas?on_conflict=clave` `Prefer: resolution=ignore-duplicates,return=minimal`, claves `social:<id>:respuesta_comentario` y `social:<id>:dm`, DM con `enlaceDm("instagram","e01")` = `https://iapro.cl/escritura?utm_source=ig_dm&utm_medium=social&utm_campaign=escritura&utm_content=e01`; después `POST …/interacciones?on_conflict=id_externo` con `respondida_en = ahora`. Test «C8» (`:361-390`) afirma cuerpos exactos, headers y el orden `salidas, salidas, interacciones` (RO-06) |
| C9 | OK | `comentarioFacebookSchema` (`:182-192`): `field: feed`, `item: comment`, `verb: add`; `publicacionExterna = post_id`; test «C9» (`:392-424`) afirma `fb_dm`, `e02`, `nombre_mostrado: Persona Prueba` |
| C10 | OK | `contienePalabraClave` (`:44-48`): NFD sin marcas, minúsculas, `split(/[^\p{L}\p{N}]+/u).includes("escritura")` → «escrituras»/«reescritura» quedan fuera; test «C10» (`:426`) con los 9 casos |
| C11 | OK | `:347` solo encola si `contienePalabraClave`; sin ella `respuesta = null`, `respondida_en = null` y la fila igual se guarda (`:378-396`); test «C11» (`:435`) |
| C12 | OK | `:344-346`: mensaje → una salida `dm` con `social.mensajeEspontaneo` y `utm_content=dm` (`UTM_CONTENT_DM`, `:28`); `tipo: mensaje`, `publicacion_id: null`; no consulta `publicaciones` (`:320`); test «C12» (`:453-480`) para `instagram` y `page` |
| C13 | OK | `leerEventos` (`:215-268`): descarta `from.id === cuenta`, `is_echo`, `sender.id === cuenta`, `verb`≠`add`, `item`≠`comment`; `visto` (`:306-316`) y publicación ajena (`:337`) devuelven sin escribir; test «C13» (`:482-514`) con 14 casos y gemelo de presencia |
| C14 | OK | `:359-400`: salidas antes que `interacciones`; cualquier fallo → `false` → 502 (`:450`); claves recalculables; test «C14» (`:516-546`) cubre fallo en fila, en 1.ª y en 2.ª salida y el reintento |
| C15 | OK | `supabaseFallido` (`:280-291`) loguea solo `paso, red, tipo, status, intentos`; test «C15» (`:548`) revisa cada línea del logger |
| C16 | OK | `filaInteraccion` (`src/lib/interacciones.ts:35-41`) filtra a `CAMPOS_INTERACCION`; `carga: { red, id, texto }` (`social.ts:366`); test «C16» (`:561`) |
| C17 | OK | `crearLimitador` (`:67-82`) y `:442-448` (`social_meta_limite` con `descartados`); test «C17» (`:579-606`): 60 procesados, el 61 sin `fetch`, cupo del minuto y reinicio a los 61 s |
| C18 | OK | no hay ventana horaria en `social.ts`; test «C18» (`:608`) a las 06:00Z |
| C19 | OK | `src/content/social.ts:8-17` = diseño §12.8 palabra por palabra (leí el tramo: comentario público, DM tras comentario, DM espontáneo, asunto «Comentario en LinkedIn · {publicación}»); test «C19» (`:623`) |
| C20 | OK | `src/app/api/social/meta/route.ts`: exporta `GET` (16) y `POST` (27), `request.text()` (28), `x-hub-signature-256` (31), `META_APP_SECRET` (32), `META_VERIFY_TOKEN` (19), `leerConfigSupabase` (33); sin `export const runtime` ni `NEXT_PUBLIC_` (grep → nada); `grep -c timingSafeEqual src/lib/social.ts` → `3`; test «C20» (`:637`) |
| C21 | OK | `grep -rln META_PAGE_TOKEN src --include=*.ts --include=*.tsx \| grep -v .test.ts` → nada; `graph.facebook.com` en `src/` no-test → nada; `SOCIAL_PROVEEDOR` fuera de `proveedores/` → nada; guardia en verde; test «C21» (`:655`) |
| C22 | OK | `src/app/escritura/page.tsx:20-25`: `metadataBase: baseDelSitio(urlSitio())`, `openGraph.images: ["/iapro-logo.png"]`; `ls public/iapro-logo.png` → 132 539 bytes; test «C22» (`:664`) |
| C23 | OK | `publicaciones.md` §2 (25-31) sin «cualquier comentario con texto», con `ESCRITURA`; §1 y §3 siguen; test «C23» (`:675`) |

### RN-23 · campos permitidos, escribir primero y purga diaria (bloque 5)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/interacciones.ts:20-41`: `CAMPOS_INTERACCION` = los 9 campos en ese orden; `filaInteraccion` copia solo los presentes; test «RN-23 · C1» (`interacciones.test.ts:88`) |
| C2 | OK | `grep -c filaInteraccion src/lib/social.ts` → 2 (import `:16`, uso `:378`); test «RN-23 · C2» (`social.test.ts:711`) con email, teléfono y foto de más |
| C3 | OK | `social.ts:346,350,353`: `carga.id` es `evento.idExterno` (comentario) o `evento.usuario` (persona del evento); test «RN-23 · C3» (`:738`) |
| C4 | OK | `comentarioFacebookSchema` exige `item: comment` y `verb: add`: una `reaction` no pasa el `safeParse` → nada (`:238-239`); test «RN-23 · C4» (`:750`) |
| C5 | OK | `src/content/social.ts` no contiene correo/email/teléfono/celular/whatsapp/rut/dirección (leído entero); test «RN-23 · C5» (`:766`) |
| C6 | OK | `interacciones.ts:79-100`: `POST <url>/rest/v1/rpc/interacciones_purgar` con `{}` y lectura RPC (`pedirSupabase(..., true)`), log `interacciones_purgadas` con `borradas`, `RUTA_PURGA_INTERACCIONES = "/api/interacciones/purgar"`; test «RN-23 · C6» (`interacciones.test.ts:123`) |
| C7 | OK | `:75` → 401 antes de `fetch`; test «RN-23 · C7» (`:139`) |
| C8 | OK | `:60-63,74,76`: `interacciones_sin_config` con `falta`; test «RN-23 · C8» (`:153`) |
| C9 | OK | `:88-98`: `interacciones_supabase_fallido` con `status`/`intentos` o `motivo: "respuesta ilegible"`; el reintento (404 sin reintento) lo hace `pedirSupabase` de la cola; test «RN-23 · C9» (`:169`) |
| C10 | OK | `src/app/api/interacciones/purgar/route.ts`: solo `POST` (11); `manejarPurgaInteracciones` (8,13), `request.text()` (12), `x-iapro-firma` (15), `process.env.N8N_HMAC_SECRET` (16), `leerConfigSupabase(process.env)` (17), `"Cache-Control": "no-store"` (19); sin `runtime`; test «RN-23 · C10» (`:193`) |
| C11 | OK | `embudo-salidas.json` (diff): 2 `scheduleTrigger` y 2 `code`; 1.º sigue `minutes/10` → «Pasada de salidas»; 2.º `{field:"days", daysInterval:1, triggerAtHour:4, triggerAtMinute:0}` → solo «Purga de interacciones»; su `jsCode` nombra `/api/interacciones/purgar`, `X-Iapro-Firma`, `$env.APP_URL`, `$env.N8N_HMAC_SECRET`, copia el bloque puro `salidas` y no dice `90`, `days`, `rpc/` ni `supabase`; test «RN-23 · C11» (`salidas-n8n.test.ts:141-164`) mide cada punto |
| C12 | OK | el `jsCode` lanza si `datos.ok !== true` y devuelve `[{ json: { borradas } }]`; test «RN-23 · C12» (`:166`) lo ejecuta como `AsyncFunction` y valida la firma con `verificarFirma` |
| C13 | OK | `salidas-n8n.test.ts` C20–C24, `n8n-sin-negocio.test.ts` C1–C11 e `integracion-cerebro.test.ts` dentro de la suite de 17 archivos: 181 passed; `n8n/codigo/salidas.mjs` no está en el diff |
| C14 | OK | diseño §15 (`01-diseno-construccion.md:407-410`): `interacciones_purgar()`, `` `embudo-salidas` ``, «una vez al día», `` `POST /api/interacciones/purgar` ``, «El día que `pg_cron` esté habilitado», «debe colgar de `pg_cron` y no de n8n»; el diff borra «programada en Supabase con `pg_cron` o». Test «RN-23 · C14» (`:215`) |
| C15 | OK | `06-videos-y-sesiones.md:37` (fila «**Meta for Developers**»): «Antes de suscribir el webhook, abrir `/legal/privacidad` … la fila «Meta (Instagram y Facebook)»»; test «RN-23 · C15» (`:236`) |

### INT-1 · integración (bloque 6)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/integracion-redes.test.ts:314-374`: siembra desde la migración (`filasDeLaMigracion`, `:56-78`, 10 filas), 4 pasadas reales con `pasadaPublicaciones`; LinkedIn `asistida` + 1 `aviso_publicacion`; Instagram espera su video (`publicacion_incompleta` `campos:["video"]`), luego `media` → `status_code` → `media_publish` y queda `publicada` con `id_externo = 18000000000000100`; la 4.ª pasada no repite nada; 8 filas siguen `borrador`. En verde |
| C2 | OK | `:376-454`: (a),(a),(c),(d) → 200; exactamente 4 salidas `social` con las claves de la spec (ninguna de (b) ni (c)); 3 filas de `interacciones` solo con `CAMPOS_INTERACCION`; `/api/salidas/pendientes` las devuelve como `{destino,id,objetivo,red,texto,tipo}` y `peticionMeta` da `/18000000000000001/replies`, `/me/messages` con `recipient.id`, `/<fb>/comments`; tras `hecha` quedan `hecha` y otra pasada no devuelve `social`. En verde |
| C3 | OK | `:456-486`: URL de cada DM entregado y `enlaceDm` de las 6 filas IG/FB = origen `https://iapro.cl`, ruta `/escritura`, exactamente los 4 UTM con los valores del `enlace` sembrado; `page.tsx` con `openGraph` e `iapro-logo.png`; el archivo existe. En verde |
| C4 | OK | `:488-536`: firmas cruzadas (n8n↔Meta) → 401 sin tocar Supabase y tablas intactas; `GET` con `N8N_HMAC_SECRET` → 403 sin `4242`, con `META_VERIFY_TOKEN` → 200 `4242`; los tres `route.ts` de n8n no exportan `GET`; `META_PAGE_TOKEN` en ningún `.ts/.tsx` no-test de `src/`. En verde |
| C5 | OK | `:538-581`: la salida `aviso_publicacion` pasa por `mensajeBrevoSalida` real: `to[0].email = dueno@ejemplo.cl`, `subject = Publicación asistida en LinkedIn · e01`, HTML con el enlace sembrado, texto con las 4 líneas en orden y sin `!`/`¡`; tras `hecha` no vuelve. En verde |
| C6 | OK | `:583-619`: RPC `…/rest/v1/rpc/interacciones_purgar` = nombre de la función de la migración; `interval '90 days'`; cada `CAMPOS_INTERACCION` es columna de `create table public.interacciones` (14-dic); `privacidad.md` (fila Meta y viñeta §5) con `90 días`; fila Meta for Developers con «Meta (Instagram y Facebook)»; `jsCode` del nodo contiene `/api/interacciones/purgar`. En verde |
| C7 | OK | `:621-639`: §2 con `**ESCRITURA**`; cada texto IG/FB sembrado contiene «Comenta ESCRITURA» y `contienePalabraClave` lo reconoce; ningún texto de LinkedIn lo trae (medido en la migración: filas 17,20,21,24 no lo contienen). En verde |
| C8 | OK | `:641-…`: con Supabase en 500 las 4 rutas → 502 sin lanzar, la pasada termina en `Error`, la API simulada no recibe nada y ninguna línea de `console.log/error` ni el `Error` contiene `persona.prueba`, `17841400000000001`, `Quiero la ESCRITURA`, `dueno@ejemplo.cl` ni un secreto. En verde |
| C9 | OK | (a) suite de 17 archivos: `17 passed · 181 passed`; (b) `git diff --name-only origin/dev...HEAD -- 'src/lib/salidas.ts' 'n8n/codigo/salidas.mjs' 'src/lib/proveedores' 'supabase/migrations/20261214120000_embudo_escritura.sql' 'src/lib/integracion-*.test.ts'(los 4) ':(exclude).fabrica'` → vacío; (c) `git diff --name-only origin/dev...HEAD -- 'docs/_md' 'docs/brain/spec-mapa.md' ':(exclude).fabrica'` → vacío |

## Integración · `clase → Cn → OK/FAIL → evidencia` (medida por mí en el diff completo)

| Clase | Cn de INT-1 | Veredicto | Lo que medí |
|---|---|---|---|
| navegación | C3 | OK | La tanda no crea pantallas (`pnpm build` lista las mismas rutas `○` que antes más 4 `ƒ /api/...`). El único salto nuevo es el enlace del DM → `/escritura`, que existe (`src/app/escritura/page.tsx`) y ahora lleva `og:image`; los 10 enlaces de la migración y los de `publicaciones.md` apuntan a `https://iapro.cl/escritura` con sus 4 UTM. Ninguna página nueva sin entrada: no hay páginas nuevas |
| permisos | C4 | OK | Sin sesión ni roles (skill `stack-app`): cada Route Handler nuevo aplica su puerta antes de leer el cuerpo: `/api/social/meta` → `META_APP_SECRET` sobre el cuerpo crudo en tiempo constante (`social.ts:90-97,417`) y `META_VERIFY_TOKEN` en el GET; `/api/publicaciones/*` y `/api/interacciones/purgar` → `X-Iapro-Firma` con `N8N_HMAC_SECRET` (`verificarFirma`). Las firmas no se cruzan (INT-1 C4). Sin secreto → 503, nunca 200. `META_PAGE_TOKEN` solo en `n8n/` |
| estados | C1, C2 | OK | Transiciones de `publicaciones` solo en el servidor y siempre con `estado=eq.programada`: `programada → publicada \| fallida \| asistida` (`publicaciones.ts:90-98`); `borrador` nunca se entrega; `salidas` `pendiente → hecha` por la cola de RF-44 sin tocar `salidas.ts`; `interacciones` nace una vez por `id_externo` (`on_conflict=id_externo`). El recorrido punta a punta (migración → pasada → Meta → comentario → cola → `hecha`) tiene su test (`integracion-redes.test.ts` C1–C2) |
| documentos | C5 | OK | El único «documento» que dispara la tanda es el correo de aviso asistido: se arma en la app (`src/content/publicaciones.ts`), viaja por la cola y se prueba con `mensajeBrevoSalida` real, datos inventados y `fetch` simulado (INT-1 C5; RF-58 C5, C13). Ningún test habla con Brevo, Meta, n8n ni el Supabase `ymoppdobhtffxoojkskt` (greps de hosts reales en los tests → nada; secretos generados con `randomBytes`) |

Las cuatro clases tienen su Cn marcado `**Integración:** <clase>` en `01-spec-INT-1.md` (C1, C2 estados · C3 navegación · C4 permisos · C5 documentos).

## Alcance (archivo del diff → dentro / fuera)

Los 28 archivos del diff están en la unión de las tablas §4 de las seis specs (CE1 OK):
- RF-60: `content/legal/privacidad.md` → dentro.
- RF-57: `docs/embudo-escritura/publicaciones.md`, `supabase/migrations/20261229120000_publicaciones_carga_y_purga.sql`, `docs/brain/migraciones-aplicadas.md`, `src/lib/publicaciones-tabla.test.ts` → dentro.
- RF-58: `src/lib/publicaciones.ts`, `src/lib/publicaciones.test.ts`, `src/content/publicaciones.ts`, `src/app/api/publicaciones/{pendientes,hecha}/route.ts`, `n8n/workflows/pruebas/embudo-publicaciones.json`, `n8n/codigo/publicaciones.mjs`, `n8n/codigo/publicaciones.d.mts`, `src/lib/publicaciones-n8n.test.ts`, `src/lib/n8n-sin-negocio.test.ts` → dentro.
- RF-59: `src/app/api/social/meta/route.ts`, `src/lib/social.ts`, `src/lib/social.test.ts`, `src/content/social.ts`, `src/app/escritura/page.tsx`, (`publicaciones.md` §2) → dentro.
- RN-23: `src/lib/interacciones.ts`, `src/lib/interacciones.test.ts`, `src/app/api/interacciones/purgar/route.ts`, `n8n/workflows/pruebas/embudo-salidas.json`, `src/lib/salidas-n8n.test.ts`, `docs/embudo-escritura/01-diseno-construccion.md`, `docs/embudo-escritura/06-videos-y-sesiones.md` → dentro.
- INT-1: `src/lib/integracion-redes.test.ts` → dentro.
- Fuera de alcance: ninguno.

## Reglas duras

| Regla | Veredicto | Evidencia |
|---|---|---|
| Spec (`docs/_md/**`) y mapa intactos (R4) | OK | `git diff --name-only origin/dev...HEAD -- docs/_md docs/brain/spec-mapa.md` → vacío |
| `docs/decisiones-equipo.md` intacto; `content/legal/` solo lo que pide RF-60 | OK | diff de `docs/decisiones-equipo.md` → vacío; `content/legal/privacidad.md` +2/−0 (RF-60 C5) |
| Sin `NEXT_PUBLIC_*` secreto, sin `"use client"` que importe servidor | OK | greps en los 6 archivos nuevos de `src/` → nada |
| Secretos solo en servidor; `META_PAGE_TOKEN`/`BREVO_API_KEY` nunca en la app; `HUBSPOT_TOKEN`/`api.hubapi.com` nunca en n8n | OK | greps citados en RF-58 C16, RF-59 C21; CE2 OK |
| Webhooks verificados sobre el cuerpo crudo antes de leerlos, en tiempo constante | OK | `social.ts:417` antes de `JSON.parse` (`:425`); `verificarFirma` en las tres rutas de n8n antes de parsear |
| n8n no decide (RN-15, guardia C1–C11) | OK | `n8n-sin-negocio.test.ts` en verde con `embudo-publicaciones.json` en su lista; el nodo de purga no nombra `90`, `days`, `rpc/`, `supabase` |
| La app no llama a Brevo ni a Meta; `graph.facebook.com` solo en `n8n/` | OK | grep en `src/` no-test → nada |
| Cola idempotente por `clave`; confirmaciones idempotentes por estado | OK | `aviso_publicacion:<id>`, `social:<id_externo>:<tipo>`; `estado=eq.programada` en cada PATCH |
| Textos literales desde `src/content/` y de su documento fuente | OK | `social.ts` = diseño §12.8; rótulos de `publicaciones.ts` = `publicaciones.md:9`; tuteo, sin exclamaciones |
| Migración: RLS sin políticas, sin `security definer`, `grant` a `service_role`, fila RO-02 `pendiente` | OK | RF-57 C7–C9 |
| Supabase por PostgREST con `fetch`, 1 reintento; `fetch` simulado en todos los tests | OK | `pedirSupabase` de `salidas.ts` reutilizado; ningún test con `*.supabase.co` real |
| Spec 0.4.0 §6.9 RF-59 vs R7 | OK (gana la respuesta) | la Spec dice «un comentario → respuesta»; R7 (citada en RF-59 C8–C12, RF-57 C4) manda; el código y `publicaciones.md` §2 hacen lo de R7 |

## Observaciones que no cambian el veredicto (para Sergio y el bibliotecario)

1. **RF-59 no se puede marcar «construido» tal como está escrita en la Spec**: su última oración («Un comentario en LinkedIn no se responde: se avisa a `EMAIL_AVISOS_DUENO` con la respuesta sugerida») no la construye ningún bloque (no hay canal, TBD-18) y solo queda el asunto en `src/content/social.ts:17`. Es la P1 de INT-1: decisión de producto antes del paso 3 de Sergio (editar RF-59 según R7 y decidir esa oración).
2. **Riesgo de la tanda: alto** (`content/legal/**`, `supabase/migrations/**`, `n8n/workflows/**`, `n8n/codigo/**`): nunca auto-merge; lo mezcla Sergio. Pasos suyos en orden en `01-spec-INT-1.md` §6 (migración → `main` → Spec y mapa → n8n → variables Railway → webhook Meta → programar filas).
3. **Dos cruces que el gate no puede ver** (INT-1 P2 y RF-59 §6): que el `id` de `POST /me/videos` sea el `post_id` del comentario de Facebook, y que Meta acepte el DM a `recipient.id` de quien solo comentó. Se confirman con la primera publicación real.
4. **Skills de proyecto atrasadas por esta tanda** (no las toca ningún agente): `reglas-proyecto` («se lanza con el dominio de Railway») y TBD-03 quedaron viejos por R1 (`iapro.cl` responde desde el 29-dic); `plataforma-automatizacion` §Los workflows de hoy no dice que `embudo-salidas` también purga a las 4:00 ni que `embudo-publicaciones` ya existe. El diseño §11 (línea 263-266) aún dice «cualquier comentario → respuesta» (RF-59 §8).
5. Menor: `GET /api/social/meta` responde 400 si falta `hub.challenge` con token correcto (`social.ts:128`); la spec no lo nombra y no afecta a Meta, que siempre lo manda.
6. `brain:check` avisa `[tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)`: preexistente en `dev`, no es de este diff.

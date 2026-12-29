# Spec · bloque 4/6 · respuesta automática de Meta (tarea 142)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-59 · C1». -->

- **Bloque:** 4/6 · **RF:** RF-59 · **Base:** no

---

<!-- 01-spec-RF-59.md -->
# Spec · tarea 142 · bloque 4 · RF-59 · respuesta automática de Meta

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #142 (tanda, bloque 4 de 6)

## 1. Objetivo
Cuando alguien comenta la palabra ESCRITURA en una publicación nuestra de Instagram o Facebook, o nos escribe por
mensaje directo, Meta avisa a la app. La app verifica el aviso, decide qué responder y deja la respuesta en la cola de
salida para que n8n la entregue. Así nadie tiene que contestar a mano y la respuesta lleva el enlace a `/escritura` con
sus UTM. Un comentario sin la palabra clave queda anotado y no recibe nada (decisión R7 de Sergio).

## 2. Contexto (fuentes)
- **RF-59** (Spec §6.9, pendiente): `GET /api/social/meta` responde `hub.challenge` solo si `hub.verify_token` es
  `META_VERIFY_TOKEN`. `POST /api/social/meta` verifica `X-Hub-Signature-256` con `META_APP_SECRET` sobre el cuerpo
  crudo (401 si no calza), valida con zod y decide en la app. Un comentario en una publicación de `publicaciones` genera
  una salida `social` con la respuesta pública corta y otra con el DM con el enlace (`utm_source=ig_dm` o `fb_dm`,
  `utm_content` de la publicación). Un mensaje directo recibe el enlace y las tres respuestas rápidas. Los comentarios de
  la cuenta propia, de publicaciones ajenas o con un `id_externo` ya visto no producen nada y se responden con 200. Los
  textos van en `src/content/social.ts` (diseño §12.8) y cada decisión queda en `interacciones`. Más de 60 eventos por
  minuto se acusan con 200 y se descartan. El mapa no marca ⚠ en RF-59. **La Respuesta R7 cambia la regla de los
  comentarios** (ver abajo).
- **RN-23** (Spec §6.9): de comentarios y mensajes se guardan solo el id de la plataforma, el nombre mostrado, el texto,
  el enlace y la respuesta dada. Nunca se escribe a quien no escribió primero.
- **RN-15 y RN-16** (Spec §6.3): la decisión vive en la app y n8n solo transporta (guardia `src/lib/n8n-sin-negocio.test.ts`).
- **RF-44** (Spec §6.3, construido): la cola `salidas`, idempotente por `clave` (`encolarSalida` en `src/lib/salidas.ts`).
  La carga `social` es `{ red: instagram|facebook, id: /^[0-9_]+$/, texto }` (`cargaSocialSchema`). Los tipos `dm` y
  `respuesta_comentario` ya los transporta `embudo-salidas` (`peticionMeta` en `n8n/codigo/salidas.mjs`).
- **Diseño** `docs/embudo-escritura/01-diseno-construccion.md` §4.2 (columnas de `interacciones` y `publicaciones`), §11
  (respuesta automática, suscripción `comments`, `messages` y `feed`), §12.8 (textos literales), §14 (variables) y §15
  (cuerpo crudo antes de leer, cuerpo desconocido → 200 sin escribir, límite de 60 por minuto con log).
- **Tablas** (migración `supabase/migrations/20261214120000_embudo_escritura.sql`, ya aplicada): `interacciones`
  (`red`, `tipo` comentario|mensaje, `id_externo` unique, `publicacion_id`, `usuario_externo`, `nombre_mostrado`,
  `texto`, `respuesta`, `respondida_en`, `creado_en`) y `publicaciones` (`red`, `utm_content`, `enlace`, `id_externo`…),
  con `select, insert, update` para `service_role`.
- **RO-03** (`docs/brain/reglas/tests.md`): los textos de `social.ts` se comparan con §12.8, que es su fuente real.
- **RO-06** (`docs/brain/reglas/salidas.md`): lo que no se recalcula solo (encolar) va antes de la escritura que lo
  condiciona (`interacciones`), con una `clave` que absorbe la repetición. Las pruebas cubren un fallo en cada escritura
  intermedia seguido del reintento.
- **Skill `plataforma-automatizacion`** §Firmas y webhooks (Meta → app) y §Comentarios y mensajes. Skill `stack-app`: no
  se exporta `runtime` en un Route Handler.
- **Respuestas del issue** (`issue.md` §Respuestas), que mandan sobre la Spec en esta tarea:
  - **R7**: solo se responde el comentario que contiene ESCRITURA, sin distinguir mayúsculas, tildes ni signos
    alrededor. Cualquier otro comentario en una publicación de la tabla no recibe respuesta pública ni DM, pero se
    registra en `interacciones` con la decisión y se responde 200. Los DM no necesitan palabra clave. Hay que corregir
    §2 de `docs/embudo-escritura/publicaciones.md` en esta tanda.
  - **R1**: los enlaces nacen con `https://iapro.cl`.
  - **R4**: `/escritura` lleva `og:image`, con el mismo patrón de RF-56 en `/escritura/videos`.
  - **R5**: las respuestas en redes salen a cualquier hora, sin ventana horaria.

## 3. Alcance
**SÍ**
- `GET /api/social/meta`: devuelve el reto de verificación solo con el token correcto. Responde 403 con otro token y 503
  si falta `META_VERIFY_TOKEN`. Compara el token en tiempo constante.
- `POST /api/social/meta`, en este orden: secreto (503), firma `X-Hub-Signature-256` (`sha256=<hex>`, HMAC-SHA256 del
  cuerpo crudo con `META_APP_SECRET`, comparada en tiempo constante; 401), Supabase configurado (503), JSON (400), zod
  (un cuerpo desconocido responde 200 sin escribir) y límite de 60 eventos por minuto.
- La decisión, en `src/lib/social.ts`, para comentarios de Instagram (`comments`), comentarios de la página de Facebook
  (`feed`, `item = comment`, `verb = add`) y mensajes directos (`messaging`) de las dos redes:
  - comentario con ESCRITURA en una publicación de la tabla → dos salidas `social` (`respuesta_comentario` y `dm`) y su
    fila en `interacciones` (R7);
  - comentario sin ESCRITURA en una publicación de la tabla → solo la fila en `interacciones`, sin respuesta (R7);
  - mensaje directo → una salida `dm` con el texto espontáneo y su fila en `interacciones` (R7: sin palabra clave);
  - cuenta propia, eco de un mensaje propio, publicación ajena, `id_externo` ya visto, o un cambio que no es un
    comentario nuevo → nada, con 200.
- El enlace del DM es `https://iapro.cl/escritura` con `utm_source` `ig_dm` o `fb_dm`, `utm_medium=social`,
  `utm_campaign=escritura` y el `utm_content` de la publicación (`dm` si es un mensaje espontáneo) (R1, RF-59).
- El orden de escrituras de RO-06: primero las salidas, con clave recalculable, y después `interacciones`.
- `src/content/social.ts` con los cuatro textos de §12.8, copiados tal cual.
- Corregir §2 de `docs/embudo-escritura/publicaciones.md` según R7.
- `og:image` en `/escritura` (R4).

**NO**
- La política de privacidad con Meta (→ #142 bloque 1 · Spec §3 RF-60).
- Cargar las filas de `publicaciones` y el dominio de su tabla en `publicaciones.md` §1 (→ #142 bloque 2 · Spec §6.9
  RF-57). Este bloque solo toca §2 de ese documento.
- El adaptador `src/lib/proveedores/meta-social.ts`, `POST /api/publicaciones/*` y el workflow `embudo-publicaciones`
  (→ #142 bloque 3 · Spec §6.9 RF-58). Este bloque encola con `encolarSalida`, como ya lo hace `src/lib/avisos.ts` con
  el correo. No lee `SOCIAL_PROVEEDOR` ni importa un adaptador (guardia C7).
- `interacciones_purgar()`, la purga a 90 días y el aviso de LinkedIn (→ #142 bloque 5 · Spec §6.9 RN-23, «purga a 90
  días y aviso de LinkedIn» en la tabla de bloques de la recepción). No hay canal que traiga a la app un comentario de
  LinkedIn (TBD-18). Este bloque solo deja en `social.ts` el asunto de ese aviso, porque es un texto de §12.8 (P4).
- Marcar RF-59 como construido en la Spec y regenerar el mapa (→ #142 bloque 6 · INT-1).
- Cambiar `src/lib/salidas.ts`, `cargaSocialSchema`, `n8n/codigo/salidas.mjs` o el workflow `embudo-salidas`.
- Una migración, una columna o una tabla nuevas.
- Configurar la app de Meta, suscribir el webhook o cargar `META_APP_SECRET` y `META_VERIFY_TOKEN` en Railway. Eso lo
  hace Sergio en la última tanda (diseño §17).
- Reescribir el diseño `01-diseno-construccion.md` (su §11 también dice «comentario → respuesta»; ver §8).
- Una dependencia nueva.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/app/api/social/meta/route.ts` | crear | `GET` y `POST`. Lee `request.text()`, `x-hub-signature-256`, `META_APP_SECRET`, `META_VERIFY_TOKEN` y `leerConfigSupabase(process.env)`. Usa un limitador único del módulo. Sin `export const runtime` |
| `src/lib/social.ts` | crear | Exporta `manejarVerificacionMeta`, `manejarWebhookMeta`, `contienePalabraClave(texto)`, `enlaceDm(red, utmContent)`, `crearLimitador()` y la verificación de firma. Recibe `fetch`, `sleep`, reloj y logger inyectados. Sin dependencias de Next.js |
| `src/lib/social.test.ts` | crear | Pruebas de C1 a C23 |
| `src/content/social.ts` | crear | `export const social = { comentarioPublico, mensajeTrasComentario, mensajeEspontaneo, asuntoAvisoLinkedin }`, literales de §12.8, con `{enlace}` y `{publicación}` sin reemplazar |
| `src/app/escritura/page.tsx` | modificar | `metadataBase` desde `urlSitio()` y `openGraph.images: ["/iapro-logo.png"]`, como `src/app/escritura/videos/page.tsx` (R4) |
| `docs/embudo-escritura/publicaciones.md` | modificar | Solo §2 «Palabra clave y respuesta», según R7 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 142`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de las pruebas** (inventados): cuenta de Instagram `17841400000000000`; página de Facebook `100000000000000`;
persona `17841400000000001` («persona.prueba»), en Facebook `200000000000001` («Persona Prueba»); publicación de
Instagram con fila `pub-ig-1` (`id_externo` `18000000000000100`, `utm_content` `e01`); publicación de Facebook con fila
`pub-fb-1` (`id_externo` `100000000000000_100000000000200`, `utm_content` `e02`). Los secretos de prueba son textos
inventados, como `secreto-app-prueba` y `token-verificacion-prueba`. Todo `fetch` es simulado.

**Del cambio:**
- **C1** · Dado `META_VERIFY_TOKEN = token-verificacion-prueba` · Cuando llega `GET` con `hub.mode=subscribe`,
  `hub.verify_token=token-verificacion-prueba` y `hub.challenge=1158201444` · Entonces responde 200 con el cuerpo
  exacto `1158201444`.
  · **Verifica:** `src/lib/social.test.ts` › «C1 · reto de verificación»
- **C2** · Dado el mismo token · Cuando llega `GET` con `hub.verify_token=otro`, o sin `hub.verify_token` · Entonces
  responde 403 y el cuerpo no contiene `1158201444`.
  · **Verifica:** `src/lib/social.test.ts` › «C2 · token de verificación equivocado responde 403»
- **C3** · Dado `META_VERIFY_TOKEN` sin valor · Cuando llega el `GET` de C1 · Entonces responde 503 y deja una línea de
  log con `evento: "social_sin_config"` y `falta: "META_VERIFY_TOKEN"`, sin el reto ni el token recibido.
  · **Verifica:** `src/lib/social.test.ts` › «C3 · sin META_VERIFY_TOKEN responde 503»
- **C4** · Dado `META_APP_SECRET` sin valor · Cuando llega un `POST` con cualquier cuerpo · Entonces responde 503, el
  log trae `evento: "social_sin_config"` y `falta: "META_APP_SECRET"`, y `fetchImpl` no se llamó.
  · **Verifica:** `src/lib/social.test.ts` › «C4 · sin META_APP_SECRET responde 503»
- **C5** · Dado `META_APP_SECRET = secreto-app-prueba` y el cuerpo de C8 · Cuando el encabezado
  `X-Hub-Signature-256` (a) falta, (b) es `sha256=` más el HMAC de otro cuerpo, (c) es el HMAC correcto sin el prefijo
  `sha256=` o (d) es `sha256=zz` · Entonces cada caso responde 401 y `fetchImpl` no se llamó.
  · **Verifica:** `src/lib/social.test.ts` › «C5 · 401 con firma inválida»
- **C6** · Dada una firma válida y `supabase: null` · Cuando llega el `POST` de C8 · Entonces responde 503, el log trae
  `evento: "social_sin_config"` y `falta: "supabase"`, y no hubo `fetch`.
  · **Verifica:** `src/lib/social.test.ts` › «C6 · sin Supabase responde 503»
- **C7** · Dada una firma válida · Cuando el cuerpo (a) no es JSON (`hola`) o (b) es JSON que no corresponde a Meta
  (`{"object":"user","entry":[]}` o `{"x":1}`) · Entonces (a) responde 400 y (b) responde 200 con `{ ok: true }`. En
  ninguno de los dos hay `fetch`.
  · **Verifica:** `src/lib/social.test.ts` › «C7 · cuerpo ilegible 400 y desconocido 200 sin escribir»
- **C8** · Dado Supabase simulado: `interacciones` sin el id `18000000000000001` y `publicaciones` con la fila
  `pub-ig-1` para `red=eq.instagram&id_externo=eq.18000000000000100` · Cuando llega un `POST` firmado con
  `object: "instagram"`, `entry[0].id = 17841400000000000` y un cambio `field: "comments"` con `value.id =
  18000000000000001`, `value.text = «Quiero la ESCRITURA, gracias»`, `value.from = { id: 17841400000000001, username:
  persona.prueba }` y `value.media.id = 18000000000000100` · Entonces se hacen dos `POST` a
  `/rest/v1/salidas?on_conflict=clave` con `Prefer: resolution=ignore-duplicates,return=minimal`:
  (1) `destino: social`, `tipo: respuesta_comentario`, `clave: social:18000000000000001:respuesta_comentario` y
  `carga: { red: instagram, id: 18000000000000001, texto: social.comentarioPublico }`;
  (2) `destino: social`, `tipo: dm`, `clave: social:18000000000000001:dm` y `carga: { red: instagram, id:
  17841400000000001, texto: social.mensajeTrasComentario }`, con `{enlace}` reemplazado por
  `https://iapro.cl/escritura?utm_source=ig_dm&utm_medium=social&utm_campaign=escritura&utm_content=e01`.
  Después hay un `POST` a `/rest/v1/interacciones?on_conflict=id_externo` con `red: instagram`, `tipo: comentario`,
  `id_externo: 18000000000000001`, `publicacion_id: pub-ig-1`, `respuesta: social.comentarioPublico` y `respondida_en`
  igual a `ahora` en ISO. La respuesta es 200.
  · **Respuesta:** issue.md §Respuestas R7 y R1
  · **Verifica:** `src/lib/social.test.ts` › «C8 · comentario en publicación nuestra encola respuesta y DM con sus UTM»
- **C9** · Dada la fila `pub-fb-1` para `red=eq.facebook&id_externo=eq.100000000000000_100000000000200` · Cuando llega
  `object: "page"`, `entry[0].id = 100000000000000` con un cambio `field: "feed"`, `value.item = comment`, `value.verb =
  add`, `value.comment_id = 100000000000200_100000000000300`, `value.post_id = 100000000000000_100000000000200`,
  `value.message = «escritura»` y `value.from = { id: 200000000000001, name: Persona Prueba }` · Entonces se encolan
  `respuesta_comentario` con `carga.id = 100000000000200_100000000000300` y `red: facebook`, y `dm` con
  `carga.id = 200000000000001` y el enlace
  `https://iapro.cl/escritura?utm_source=fb_dm&utm_medium=social&utm_campaign=escritura&utm_content=e02`. La fila de
  `interacciones` lleva `red: facebook` y `nombre_mostrado: Persona Prueba`. La respuesta es 200.
  · **Respuesta:** issue.md §Respuestas R7 y R1
  · **Verifica:** `src/lib/social.test.ts` › «C9 · comentario de Facebook encola respuesta y DM con fb_dm»
- **C10** · Dada la función `contienePalabraClave` · Cuando recibe `¡Escritura!`, `quiero la escritúra`, `#ESCRITURA`,
  `ESCRITURA.` y `  escritura  ` · Entonces devuelve `true` para cada uno. Cuando recibe `qué caro`, `escrituras`,
  `reescritura` y la cadena vacía · Entonces devuelve `false` para cada uno.
  · **Respuesta:** issue.md §Respuestas R7
  · **Verifica:** `src/lib/social.test.ts` › «C10 · la palabra clave ESCRITURA sin mayúsculas, tildes ni signos»
- **C11** · Dado el escenario de C8 con `value.text = «qué caro»` · Cuando llega el `POST` · Entonces no hay ningún
  `POST` a `/rest/v1/salidas` y hay un solo `POST` a `/rest/v1/interacciones` con `publicacion_id: pub-ig-1`,
  `texto: qué caro`, `respuesta: null` y `respondida_en: null`. La respuesta es 200.
  · **Respuesta:** issue.md §Respuestas R7
  · **Verifica:** `src/lib/social.test.ts` › «C11 · comentario sin ESCRITURA se registra y no se responde»
- **C12** · Dado `interacciones` sin el id `m_prueba_1` · Cuando llega `object: "instagram"`, `entry[0].id =
  17841400000000000` con `messaging[0] = { sender: { id: 17841400000000001 }, recipient: { id: 17841400000000000 },
  message: { mid: m_prueba_1, text: «Hola, quiero saber más» } }` · Entonces se encola una sola salida `tipo: dm` con
  `clave: social:m_prueba_1:dm` y `carga: { red: instagram, id: 17841400000000001, texto: social.mensajeEspontaneo }`,
  con `{enlace}` igual a
  `https://iapro.cl/escritura?utm_source=ig_dm&utm_medium=social&utm_campaign=escritura&utm_content=dm`. Después se
  inserta en `interacciones` `tipo: mensaje`, `publicacion_id: null` y `respuesta: social.mensajeEspontaneo` con el
  enlace ya puesto. No se consulta `publicaciones`. Con `object: "page"` y `entry[0].id = 100000000000000`, el mismo
  mensaje da `red: facebook` y `utm_source=fb_dm`.
  · **Respuesta:** issue.md §Respuestas R7 («los mensajes directos no llevan palabra clave»)
  · **Verifica:** `src/lib/social.test.ts` › «C12 · mensaje directo responde con el enlace»
- **C13** · Dados los cuerpos de C8, C9 y C12 · Cuando (a) el comentario tiene `from.id` igual a `entry[0].id`; (b) el
  mensaje tiene `message.is_echo: true` o `sender.id` igual a `entry[0].id`; (c) `publicaciones` responde `[]` para el
  `media.id` o el `post_id`; (d) `interacciones` ya tiene ese `id_externo`; (e) el cambio de Facebook tiene `verb:
  edited`, `verb: remove` o `item: reaction` · Entonces cada caso responde 200, sin ningún `POST` a `/rest/v1/salidas` ni
  a `/rest/v1/interacciones`.
  · **Verifica:** `src/lib/social.test.ts` › «C13 · cuenta propia, publicación ajena y repetido no hacen nada»
- **C14** · Dado el escenario de C8 con Supabase respondiendo 500 a los dos intentos del `POST` a
  `/rest/v1/interacciones` · Cuando llega el `POST` · Entonces responde 502 y las dos salidas ya se pidieron. Cuando se
  repite la misma llamada con Supabase respondiendo bien · Entonces se vuelven a pedir las dos salidas con las mismas
  `clave` de C8, se inserta `interacciones` y responde 200. Dado ahora que el primer `POST` a `/rest/v1/salidas`
  responde 500 en sus dos intentos · Entonces responde 502 sin ningún `POST` a `/rest/v1/interacciones`.
  · **Verifica:** `src/lib/social.test.ts` › «C14 · RO-06 · fallo en cada escritura y reintento sin duplicar»
- **C15** · Dado Supabase respondiendo 500 a la lectura de `interacciones` · Cuando llega el `POST` de C8 · Entonces
  responde 502 y queda una línea de log con `evento: "social_supabase_fallido"`. Ninguna línea de log de la llamada
  contiene `ESCRITURA, gracias`, `persona.prueba` ni `17841400000000001`.
  · **Verifica:** `src/lib/social.test.ts` › «C15 · Supabase caído responde 502 y el log no trae datos de la persona»
- **C16** · Dados C8 y C12 · Cuando se inspeccionan los cuerpos enviados a Supabase · Entonces el de `interacciones`
  tiene exactamente las claves `red`, `tipo`, `id_externo`, `publicacion_id`, `usuario_externo`, `nombre_mostrado`,
  `texto`, `respuesta` y `respondida_en`, y la `carga` de cada salida tiene exactamente `red`, `id` y `texto`.
  · **Verifica:** `src/lib/social.test.ts` › «C16 · RN-23 · no guarda más campos que los permitidos»
- **C17** · Dado un limitador nuevo (`crearLimitador()`) y `ahora = 2026-12-30T15:00:00Z` · Cuando llega un `POST`
  firmado con 61 mensajes directos de `mid` distintos · Entonces se procesan los primeros 60 y el 61 no genera ningún
  `fetch`. Queda una línea de log `evento: "social_meta_limite"` con `descartados: 1` y la respuesta es 200. Cuando
  llega un mensaje nuevo con `ahora = 2026-12-30T15:01:01Z` · Entonces se procesa.
  · **Verifica:** `src/lib/social.test.ts` › «C17 · más de 60 eventos por minuto se acusan con 200 y se descartan»
- **C18** · Dado `ahora = 2026-12-30T06:00:00Z` (03:00 en Chile) y el escenario de C8 · Cuando llega el `POST` ·
  Entonces se encolan las dos salidas de C8, igual que a cualquier otra hora.
  · **Respuesta:** issue.md §Respuestas R5
  · **Verifica:** `src/lib/social.test.ts` › «C18 · responde a cualquier hora»
- **C19** · Dado `src/content/social.ts` · Cuando se compara cada uno de sus cuatro textos con
  `docs/embudo-escritura/01-diseno-construccion.md` §12.8 · Entonces cada uno aparece tal cual en esa sección:
  comentario público, DM tras el comentario, DM espontáneo y el asunto `Comentario en LinkedIn · {publicación}`.
  · **Verifica:** `src/lib/social.test.ts` › «C19 · cada texto de social.ts está tal cual en el documento»
- **C20** · Dado `src/app/api/social/meta/route.ts` · Cuando se lee como texto · Entonces exporta `GET` y `POST`,
  contiene `request.text()`, `x-hub-signature-256`, `META_APP_SECRET`, `META_VERIFY_TOKEN` y `leerConfigSupabase`, y no
  contiene `export const runtime` ni `NEXT_PUBLIC_`. `src/lib/social.ts` contiene `timingSafeEqual`.
  · **Verifica:** `src/lib/social.test.ts` › «C20 · la ruta lee el cuerpo crudo y los secretos del servidor»
- **C21** · Dados `src/lib/social.ts`, `src/content/social.ts` y la ruta de C20 · Cuando corre la guardia · Entonces
  pasa, y ninguno de los tres archivos contiene `graph.facebook.com`, `SOCIAL_PROVEEDOR` ni `META_PAGE_TOKEN`.
  · **Verifica:** `pnpm vitest run src/lib/n8n-sin-negocio.test.ts src/lib/social.test.ts` en verde. El caso
  «C21 · sin hosts de Meta ni token de página en la app» está en `src/lib/social.test.ts`
- **C22** · Dado `src/app/escritura/page.tsx` · Cuando se lee como texto · Entonces su `metadata` contiene
  `metadataBase`, `openGraph` e `iapro-logo.png`, y `public/iapro-logo.png` existe.
  · **Respuesta:** issue.md §Respuestas R4
  · **Verifica:** `src/lib/social.test.ts` › «C22 · /escritura tiene og:image»
- **C23** · Dado `docs/embudo-escritura/publicaciones.md` · Cuando se lee su §2 «Palabra clave y respuesta» · Entonces
  no contiene `cualquier comentario con texto`, sí contiene `ESCRITURA` y el archivo sigue teniendo las secciones §1 y §3.
  · **Respuesta:** issue.md §Respuestas R7 («corrige §2 en esta misma tanda»)
  · **Verifica:** `src/lib/social.test.ts` › «C23 · publicaciones.md §2 dice lo mismo que el código»

## 6. Riesgos y supuestos
- **Riesgo de datos:** en producción, la ruta escribe en `salidas` y en `interacciones` de Supabase. Lo irreversible
  viene después, cuando n8n entrega lo que la app encoló: una respuesta pública o un DM no se borran. Dos cosas impiden
  la repetición: la `clave` de cada salida y el `id_externo` único de `interacciones`, revisado antes de encolar (C13 d
  y C14). Las pruebas nunca hablan con Supabase ni con Meta.
- **Riesgo de Meta (no lo puede verificar el gate):** el DM tras un comentario se encola con `carga.id` = el id de la
  persona (`from.id`), y `embudo-salidas` lo manda como `recipient: { id }` a `/me/messages`. Puede que Meta solo acepte
  escribirle a alguien que solo comentó con una «respuesta privada» (`recipient: { comment_id }`). Si es así, el DM
  falla 5 veces y queda `fallida`, mientras la respuesta pública ya dijo «Te lo mandé por mensaje directo». Se confirma
  en la última tanda, cuando Sergio active el webhook. Corregirlo toca `n8n/codigo/salidas.mjs`, el workflow y
  `cargaSocialSchema` (riesgo alto), y queda fuera de este bloque.
- **Riesgo de que el comentario no se vincule:** si el `id_externo` que guarda RF-58 en `publicaciones` no es el
  `media.id` (Instagram) o el `post_id` (Facebook) que trae el aviso, todo comentario cae en «publicación ajena» y nadie
  recibe respuesta. Lo cruza INT-1 con la spec de RF-58.
- **Seguridad:** la firma se verifica sobre el cuerpo crudo antes de parsearlo, en tiempo constante. `META_APP_SECRET`
  y `META_VERIFY_TOKEN` se usan solo en el servidor. `META_PAGE_TOKEN` nunca entra a la app. Los logs llevan solo
  eventos e ids internos, nunca el texto, el nombre ni el id de la persona (C15).
- **Nivel esperado:** `medio` por `src/app/api/**` (contrato de riesgo y skill `plataforma-automatizacion`: un Route
  Handler que recibe webhooks es al menos medio). El revisor-riesgo puede subirlo a `alto` por el juicio de «un cambio
  que el gate no puede verificar en Meta». La tanda completa ya es `alto` por `content/legal/**`, `supabase/migrations/**`
  y `n8n/**` de otros bloques.
- **S1** · Forma de los avisos de Meta: Instagram trae `object: instagram` con `entry[].changes[]` (`field: comments`,
  `value.id`, `text`, `from.id`, `from.username`, `media.id`) o con `entry[].messaging[]`. Facebook trae `object: page`
  con `field: feed` (`item`, `verb`, `comment_id`, `post_id`, `message`, `from.id`, `from.name`) o `messaging[]`
  (`sender.id`, `recipient.id`, `message.mid`, `message.text`, `message.is_echo`). `entry[].id` es la cuenta propia.
  Fuente: diseño §11 (suscripción `comments`, `messages`, `feed`) y el formato público de los Webhooks de Meta. Los ids
  de las pruebas son inventados.
- **S2** · Cuando RF-59 dice «nada», significa que no se escribe nada: ni salida ni fila en `interacciones` (RN-23:
  guardar lo mínimo). R7 pide registrar solo el comentario sin palabra clave de una publicación de la tabla.
- **S3** · «La decisión tomada» de R7 queda en la fila de `interacciones`: `respuesta` y `respondida_en` en `null` si no
  se respondió, y con el texto y la hora si se respondió. La tabla no tiene una columna de decisión, y agregarla pide una
  migración (fuera de alcance).
- **S4** · En un comentario, `respuesta` guarda la respuesta pública. El DM queda en su salida. La columna es una sola
  (diseño §4.2).
- **S5** · El enlace lleva `utm_medium=social` y `utm_campaign=escritura`, como el enlace de publicaciones del diseño
  §11 y la fila 1 de `publicaciones.md`. Las filas de DM abrevian ese prefijo con «…».
- **S6** · El dominio es `https://iapro.cl` (R1), escrito fijo en `src/lib/social.ts` y no tomado de `urlSitio()`,
  porque un enlace publicado no se puede cambiar. La skill `reglas-proyecto` todavía dice «se lanza con el dominio de
  Railway»: ese dato quedó viejo desde el 29-dic (R1). No es un choque con la decisión, que ya preveía el paso a
  `iapro.cl`.
- **S7** · `usuario_externo` se guarda como parte del «id de la plataforma» que permite RN-23 (columna del diseño §4.2).
- **S8** · El límite de 60 por minuto cuenta cada comentario o mensaje, después de verificar la firma, en memoria de un
  solo proceso (diseño §15 no pide más). Tras un reinicio el conteo parte de cero.
- **S9** · Un `GET` con token equivocado responde 403, que es lo que Meta espera de un reto rechazado. La Spec dice solo
  «responde el reto solo si…».
- **S10** · Este bloque no lee `SOCIAL_PROVEEDOR`: lo prohíbe la guardia C7 fuera de `src/lib/proveedores/`. Lo que
  pasa con `SOCIAL_PROVEEDOR=ninguno` en el webhook no lo define RF-59 (ver §8).

## 7. Preguntas abiertas
- P1 · ¿Qué `utm_content` lleva el enlace de un DM espontáneo, que no viene de ninguna publicación? Esta spec usa `dm`
  (C12) · **Bloquea:** no · **Se resuelve con:** Spec RF-59 y skill `plataforma-automatizacion` §Reglas («utm_content
  propio de cada publicación o correo»). Ninguna nombra el DM espontáneo.
- P2 · ¿Cada mensaje nuevo de una misma conversación recibe otra vez el texto espontáneo? Esta spec sigue la Spec al pie
  de la letra («un mensaje directo → respuesta»): cada `mid` nuevo responde. Así, el «gracias» de alguien que ya recibió
  el enlace vuelve a recibirlo · **Bloquea:** no · **Se resuelve con:** Spec RF-59 y R7 («se manda igual que antes»).
- P3 · ¿«escrituras» (plural) o «reescritura» cuentan como la palabra clave? Esta spec exige la palabra completa
  ESCRITURA y solo ignora mayúsculas, tildes y signos alrededor (C10) · **Bloquea:** no · **Se resuelve con:** R7
  («sin distinguir mayúsculas, tildes ni signos alrededor»).
- P4 · ¿Por qué canal llega a la app un comentario de LinkedIn para avisar a `EMAIL_AVISOS_DUENO`? LinkedIn no tiene API
  ni app aprobada (TBD-18). La recepción dejó «aviso de LinkedIn» en el bloque 5. Este bloque solo deja el asunto en
  `social.ts` · **Bloquea:** no · **Se resuelve con:** Spec RF-59 (última oración), TBD-18, diseño §12.8. Lo cruza INT-1.
- P5 · R7 contradice el texto de la Spec RF-59 («un comentario en una publicación de `publicaciones` → … respuesta»).
  La fábrica no edita `docs/_md/**`, así que Sergio tiene que actualizar ese criterio al marcar RF-59 como construido
  (INT-1) · **Bloquea:** no · **Se resuelve con:** issue.md §Respuestas R7.

## 8. Fuera de la Spec
- El diseño `01-diseno-construccion.md` §11 todavía dice «comentario en una publicación de `publicaciones` → respuesta
  pública corta + DM». Quedó viejo por R7, que solo pidió corregir `publicaciones.md` §2. No se toca aquí.
- Qué hace el webhook con `SOCIAL_PROVEEDOR=ninguno`. RF-43 dice que `ninguno` desactiva el tipo, pero RF-59 no dice si
  el webhook igual registra o encola. Hoy encola siempre y la entrega depende de n8n.
- Que la persona no escriba datos personales por mensaje (RN-23 «nunca se piden») se cumple porque los textos de §12.8
  no los piden. No hay nada que construir.

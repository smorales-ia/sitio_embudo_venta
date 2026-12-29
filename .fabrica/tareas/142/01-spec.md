# Spec · bloque 5/6 · purga a 90 días y aviso de LinkedIn (tarea 142)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RN-23 · C1». -->

- **Bloque:** 5/6 · **RF:** RN-23 · **Base:** no

---

<!-- 01-spec-RN-23.md -->
# Spec · tarea 142 · RN-23 · comentarios y mensajes: solo los campos permitidos, nadie recibe lo que no pidió y purga diaria a los 90 días (bloque 5 de la tanda E)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #142 · **Bloque:** 5/6 «purga a 90 días y aviso de LinkedIn»
- **Respuestas aplicadas:** R2 (la purga la llama `embudo-salidas` una vez al día y el diseño deja escrito lo de `pg_cron`) de `issue.md` §Respuestas.

## 1. Objetivo
Lo que la app guarda de un comentario o un mensaje en Instagram y Facebook queda limitado, en un solo lugar del código,
a lo que permite RN-23; la app solo escribe a quien le escribió primero y nunca pide datos personales; y la tabla
`interacciones` se vacía de lo que tiene más de 90 días todos los días, con `embudo-salidas` llamando a una ruta firmada
de la app (n8n no decide ni habla con Supabase). Es la parte de ley 21.719 de la respuesta automática (RF-59).

## 2. Contexto (fuentes)
- Spec §6.9 · **RN-23**: se guardan solo «el id de la plataforma, el nombre mostrado, el texto, el enlace y la respuesta
  dada»; «nunca se piden datos personales por mensaje»; «nunca se escribe a quien no escribió primero»; `interacciones`
  se purga a los 90 días (`interacciones_purgar()`); Meta en `privacidad.md` (RF-60) antes de activar el webhook.
  Criterio de la Spec: `src/lib/social.test.ts` («no guarda más campos que los permitidos»); la migración define
  `interacciones_purgar()`; el webhook de Meta se activa en la última tanda después de publicar la política. Sin ⚠ en el mapa.
- Spec §6.9 · **RF-59** (el webhook que escribe `interacciones` y encola las salidas `social`; lo construye el bloque 4)
  y §3 · **RF-60** (la fila de Meta en la política; bloque 1).
- Spec §6.3 · **RN-15** (la app decide, n8n transporta) y **RN-16** (si algo falla, el dato queda pendiente o en los logs).
- **Respuesta R2** (`issue.md` §Respuestas): «la llama el workflow `embudo-salidas`, una vez al día»; «La función
  `interacciones_purgar()` igual se crea en la migración, así que mañana se puede pasar a `pg_cron` sin tocar código»;
  «Deja escrito en el diseño que el día que `pg_cron` esté habilitado, la obligación legal debería colgar de ahí y no de n8n».
- Spec hermana `01-spec-RF-57.md` (bloque 2): crea `supabase/migrations/20261229120000_publicaciones_carga_y_purga.sql`
  con `public.interacciones_purgar()` (`returns integer`, sin `security definer`, `execute` y `delete` solo para
  `service_role`, borra lo de `creado_en < now() - interval '90 days'`; su C7 y S5–S6) y su fila del registro RO-02; deja
  a este bloque la llamada diaria y la nota de §15 (su §3 NO). Spec hermana `01-spec-RF-60.md` (bloque 1): la fila
  «Meta (Instagram y Facebook)» de la política y su NO «la purga a 90 días (→ bloques 2 y 5)».
- Diseño `docs/embudo-escritura/01-diseno-construccion.md` §4 (línea 120: columnas de `interacciones`), §11 (líneas
  268–270: qué se guarda) y §15 (líneas 407–408: «programada en Supabase con `pg_cron` o llamada por `embudo-salidas`
  una vez al día, sin decidir nada») y §12.8 (líneas 356–359: los textos de `social.ts`).
- `docs/embudo-escritura/06-videos-y-sesiones.md` §2 (línea 37: fila de Meta for Developers, donde Sergio suscribe el
  webhook en la última tanda) y `docs/embudo-escritura/05-fabrica-lista.md` línea 45 («el webhook de Meta no se activa
  hasta que la política esté publicada»).
- Código medido: `src/lib/salidas.ts` (`pedirSupabase` con 1 reintento y lectura de RPC, `cargaSocialSchema` con `id` =
  objetivo, patrón 503/401/502 de `verificarEntrada`), `src/lib/firma.ts` (`verificarFirma`), `src/lib/supabase.ts`
  (`leerConfigSupabase`, `cabecerasSupabase`), `src/app/api/salidas/hecha/route.ts` (patrón de ruta),
  `n8n/workflows/pruebas/embudo-salidas.json` y `n8n/codigo/salidas.mjs` (bloque puro `salidas` con `firmar`),
  `src/lib/salidas-n8n.test.ts` (C20 toma el **primer** `scheduleTrigger` y el **primer** nodo Code),
  `src/lib/integracion-cerebro.test.ts` línea 343 (también el primer nodo Code), `src/lib/n8n-sin-negocio.test.ts`.
- Skills `plataforma-datos` (`SUPABASE_SECRET_KEY` solo en el servidor; `fetch` simulado) y `plataforma-automatizacion`
  (n8n no decide; un flujo pregunta a una ruta firmada; un webhook se activa en la última tanda en el PC de Sergio).
- Sin adjuntos. `Grep "→ #142"` en `.fabrica/tareas/`: nada.

**Medición de la premisa (FA-48, 29-dic-2026):**
- No existen `src/lib/interacciones.ts`, `src/lib/social.ts`, `src/content/social.ts` ni `src/app/api/interacciones/`
  (Glob). `social.ts` y `src/content/social.ts` los crea el bloque 4 (RF-59), que se construye antes que este.
- `embudo-salidas.json` tiene un solo disparo (cada 10 minutos) y un solo nodo Code; ninguno llama a una purga.
- `interacciones` (migración del 14-dic, líneas 80–92) no tiene columna `enlace` y `src/lib/migracion-escritura.test.ts`
  C10 lo fija: el enlace de RN-23 viaja dentro de `respuesta` y por `publicacion_id`.
- Duda 4 de la recepción («`docs/decisiones-equipo.md` y Spec §6 dicen otra cosa»): falsa. `decisiones-equipo.md` no
  nombra `interacciones` ni los 90 días (Grep) y RN-23 no fija quién llama a la función; solo el diseño §15 daba dos
  opciones, y R2 elige una.

## 3. Alcance
**SÍ**
- `src/lib/interacciones.ts` con la lista fija de columnas que la app puede escribir en `interacciones` y la función
  que arma la fila descartando todo lo demás (C1).
- Toda escritura de `src/lib/social.ts` a `interacciones` pasa por esa función; con un evento de Meta que trae datos de
  más, a Supabase no llega ninguno (C2).
- La app solo escribe a quien escribió primero: cada salida `social` va al comentario o a la persona del evento que la
  originó, y un evento que no es un comentario ni un mensaje (una reacción) no escribe nada (C3, C4).
- Ningún texto de `src/content/social.ts` pide un dato personal (C5).
- `POST /api/interacciones/purgar`, firmada con `X-Iapro-Firma`: llama a `interacciones_purgar()` por PostgREST y
  responde cuántas filas borró, con 401, 503 y 502 como las rutas de la cola (C6 a C10).
- `embudo-salidas` suma un disparo diario a las 4:00 de Chile y un nodo que solo firma, llama a esa ruta y falla si la
  app no responde `ok` (R2; C11, C12), sin romper las pruebas de hoy del workflow (C13).
- Diseño §15: la purga la llama `embudo-salidas` una vez al día y, cuando `pg_cron` esté habilitado, debe colgar de ahí
  (R2; C14).
- `06-videos-y-sesiones.md` §2, fila de Meta: antes de suscribir el webhook se comprueba que la política publicada ya
  muestra a Meta para comentarios y mensajes (RN-23; C15).

**NO**
- Crear `interacciones_purgar()`, otra migración o la fila del registro RO-02: ya los tiene el bloque 2 (→ #142 bloque 2
  · Spec §6.9 RF-57 y RN-23; `01-spec-RF-57.md` C7 y C9). Tampoco `pg_cron` ni `cron.schedule` (R2).
- Cambiar las tablas `interacciones` o `publicaciones`, `cargaSocialSchema` (R3: sigue solo `instagram` y `facebook`) o
  cualquier otra parte de `src/lib/salidas.ts`.
- La decisión de responder (palabra ESCRITURA de R7, cuenta propia, publicación ajena, repetido, 60 eventos por minuto),
  la firma de Meta y los textos de `src/content/social.ts`: bloque 4 (→ #142 bloque 4 · Spec §6.9 RF-59). Este bloque
  solo agrega las pruebas de C2 a C5 y, si C2 lo exige, el uso de `filaInteraccion`.
- El aviso de LinkedIn (publicación `asistida` con correo a `EMAIL_AVISOS_DUENO`, y el aviso por un comentario):
  RN-23 no lo pide; lo piden RF-58 (criterio «linkedin sin app queda asistida y avisa») y RF-59 (→ #142 bloques 3 y 4 ·
  Spec §6.9 RF-58 y RF-59). Ver P1.
- `content/legal/privacidad.md` (→ #142 bloque 1 · Spec §3 RF-60). Marcar RN-23 en la Spec y regenerar el mapa
  (→ #142 bloque 6, INT-1); `docs/_md/**` no se toca.
- `n8n/codigo/salidas.mjs` y el nodo «Pasada de salidas»: no cambian (el nodo nuevo copia el bloque puro tal cual).
- El resto de `01-diseno-construccion.md` (solo cambia el punto de §15 de C14) y de `06-videos-y-sesiones.md` (solo la
  fila de C15). `docs/brain/infra-y-cuentas.md` §4.1 dice lo publicado en producción y no cambia con este PR.
- Publicar o reimportar `embudo-salidas` en el n8n iapro · PRODUCCIÓN: paso de Sergio (§6).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/interacciones.ts` | crear | `CAMPOS_INTERACCION`, `filaInteraccion`, `RUTA_PURGA_INTERACCIONES` y `manejarPurgaInteracciones` (C1, C6–C9) |
| `src/lib/interacciones.test.ts` | crear | tests de C1, C6 a C10, C14 y C15 |
| `src/app/api/interacciones/purgar/route.ts` | crear | `POST` que delega en `manejarPurgaInteracciones` (C10) |
| `src/lib/social.ts` | modificar | solo si C2 no pasa: cada fila de `interacciones` sale de `filaInteraccion` |
| `src/lib/social.test.ts` | modificar | tests de C2 a C5 (el archivo lo crea el bloque 4) |
| `n8n/workflows/pruebas/embudo-salidas.json` | modificar | disparo diario a las 4:00 y nodo «Purga de interacciones» después de los de hoy (C11, C12) |
| `src/lib/salidas-n8n.test.ts` | modificar | tests de C11 y C12 |
| `docs/embudo-escritura/01-diseno-construccion.md` | modificar | el punto de la purga de §15 (C14) |
| `docs/embudo-escritura/06-videos-y-sesiones.md` | modificar | la fila de Meta for Developers de §2 (C15) |

Carril esperado: `sin-ui` (código de servidor y n8n, sin pantalla).

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 142`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/142/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Valores de prueba inventados: Supabase `{ url: "https://proyecto-prueba.supabase.co", key: "clave-prueba" }`,
secreto de firma `prueba-prueba-prueba`, reloj `2026-12-30T07:00:00.000Z`, comentario `17900000000000001`, persona
`17800000000000002`, publicación de Instagram con `id_externo` `17800000000000099`. «Los 9 campos» son, en este orden:
`red`, `tipo`, `id_externo`, `publicacion_id`, `usuario_externo`, `nombre_mostrado`, `texto`, `respuesta`, `respondida_en`.

- **C1** · Dado un objeto con los 9 campos (`red: "instagram"`, `tipo: "comentario"`, `id_externo: "17900000000000001"`,
  `publicacion_id` un uuid de prueba, `usuario_externo: "17800000000000002"`, `nombre_mostrado: "usuario.prueba"`,
  `texto: "ESCRITURA"`, `respuesta: null`, `respondida_en: null`) más `email: "cliente.prueba@ejemplo.cl"`,
  `telefono: "+56 9 1111 1111"`, `foto: "https://ejemplo.cl/foto.jpg"`, `id` y `creado_en` · Cuando se llama
  `filaInteraccion(objeto)` · Entonces devuelve un objeto cuyas claves son exactamente los 9 campos, con los mismos
  valores; `CAMPOS_INTERACCION` es igual a la lista de los 9 campos; y con un objeto que trae solo `red`, `tipo` e
  `id_externo` devuelve solo esas 3 claves
  · **Verifica:** `src/lib/interacciones.test.ts` › «RN-23 · C1 · la fila de interacciones solo lleva los campos permitidos»
- **C2** · Dado un `POST /api/social/meta` con firma válida de un comentario de Instagram con texto `ESCRITURA` en la
  publicación `17800000000000099` (que la tabla simulada de `publicaciones` devuelve), cuyo `value` trae además
  `email: "cliente.prueba@ejemplo.cl"` y `telefono: "+56 9 1111 1111"` y cuyo `from` trae `foto: "https://ejemplo.cl/foto.jpg"`
  · Cuando lo procesa la función de `src/lib/social.ts` que atiende esa ruta, con `fetch` simulado · Entonces cada cuerpo
  enviado (POST o PATCH) a una URL que contiene `/rest/v1/interacciones` tiene solo claves de los 9 campos y ninguno
  contiene `cliente.prueba@ejemplo.cl`, `+56 9 1111 1111` ni `foto.jpg`; y `src/lib/social.ts` usa `filaInteraccion`
  · **Verifica:** `src/lib/social.test.ts` › «RN-23 · C2 · no guarda más campos que los permitidos»; y
  `grep -c "filaInteraccion" src/lib/social.ts` → un número mayor que `0`
- **C3** · Dado el comentario de C2 (sin los campos de más), del usuario `17800000000000002` y con id `17900000000000001`,
  y por separado un mensaje directo de Instagram del usuario `17800000000000003` · Cuando cada uno se procesa como en C2
  · Entonces cada cuerpo enviado a una URL que contiene `/rest/v1/salidas` con `destino` `social` tiene en `carga.id` uno
  de los ids del evento que lo originó: `17900000000000001` o `17800000000000002` para el comentario, y
  `17800000000000003` para el mensaje; ninguno lleva otro id
  · **Verifica:** `src/lib/social.test.ts` › «RN-23 · C3 · solo se escribe a quien escribió primero»
- **C4** · Dado un `POST /api/social/meta` con firma válida de un evento `feed` de Facebook con `item: "reaction"`,
  `verb: "add"` y `from.id: "17800000000000004"` sobre una publicación de la tabla · Cuando se procesa como en C2 ·
  Entonces responde 200 y no hay ninguna llamada a `fetch` con una URL que contenga `/rest/v1/salidas` ni
  `/rest/v1/interacciones`
  · **Verifica:** `src/lib/social.test.ts` › «RN-23 · C4 · una reacción no es escribir primero: no se guarda ni se responde nada»
- **C5** · Dado `src/content/social.ts` · Cuando el test recorre todos sus textos (cada valor de tipo string, también
  dentro de objetos y listas) · Entonces ninguno coincide con `/(correo|e-?mail|tel[eé]fono|celular|whatsapp|\brut\b|direcci[oó]n)/i`
  · **Verifica:** `src/lib/social.test.ts` › «RN-23 · C5 · ningún texto de social.ts pide un dato personal»
- **C6** · Dado `manejarPurgaInteracciones` con cuerpo `""`, firma `X-Iapro-Firma` válida sobre `""` con el secreto de
  prueba, Supabase de prueba y `fetch` simulado que responde 200 con el cuerpo `3` · Cuando se llama · Entonces devuelve
  `{ status: 200, body: { ok: true, borradas: 3 } }`; hay exactamente una llamada a `fetch`, `POST` a
  `https://proyecto-prueba.supabase.co/rest/v1/rpc/interacciones_purgar`, con el header `apikey: clave-prueba` y cuerpo
  `{}`; el logger recibe en `log` un JSON con `evento: "interacciones_purgadas"` y `borradas: 3`; y
  `RUTA_PURGA_INTERACCIONES` es `"/api/interacciones/purgar"`
  · **Respuesta:** issue.md §Respuestas R2
  · **Verifica:** `src/lib/interacciones.test.ts` › «RN-23 · C6 · la purga llama a interacciones_purgar y responde cuántas borró»
- **C7** · Dado lo de C6 pero con la firma calculada con otro secreto (y, en otro caso, sin firma) · Cuando se llama ·
  Entonces devuelve `{ status: 401, body: { ok: false } }` y `fetch` no se llama
  · **Verifica:** `src/lib/interacciones.test.ts` › «RN-23 · C7 · 401 con firma inválida y sin tocar Supabase»
- **C8** · Dado lo de C6 sin secreto (`secreto: undefined`) · Cuando se llama · Entonces devuelve
  `{ status: 503, body: { ok: false } }`, el logger recibe en `error` un JSON con `evento: "interacciones_sin_config"` y
  `falta: "N8N_HMAC_SECRET"`, y `fetch` no se llama; y con secreto y firma válidos pero `supabase: null`, devuelve 503
  con `falta: "supabase"` y `fetch` no se llama
  · **Verifica:** `src/lib/interacciones.test.ts` › «RN-23 · C8 · 503 sin secreto o sin Supabase»
- **C9** · Dado lo de C6 · Cuando Supabase responde 500 en los dos intentos · Entonces devuelve
  `{ status: 502, body: { ok: false } }`, hubo 2 llamadas a `fetch` y el logger recibe en `error` un JSON con
  `evento: "interacciones_supabase_fallido"`, `status: 500` e `intentos: 2`; con 404 (la función todavía no está en la
  base) devuelve 502 tras 1 sola llamada, con `status: 404`; y con 200 y cuerpo `"x"` devuelve 502 con
  `motivo: "respuesta ilegible"`
  · **Verifica:** `src/lib/interacciones.test.ts` › «RN-23 · C9 · 502 si Supabase falla, sin reintentar un 404»
- **C10** · Dado `src/app/api/interacciones/purgar/route.ts` · Cuando el test lo lee como texto y lo importa · Entonces
  exporta `POST` como función y ningún `GET`; el texto contiene `manejarPurgaInteracciones`, `request.text()`,
  `x-iapro-firma`, `process.env.N8N_HMAC_SECRET`, `leerConfigSupabase(process.env)` y `"Cache-Control": "no-store"`, y
  no contiene `export const runtime`
  · **Verifica:** `src/lib/interacciones.test.ts` › «RN-23 · C10 · la ruta firmada delega en manejarPurgaInteracciones»
- **C11** · Dado `n8n/workflows/pruebas/embudo-salidas.json` · Cuando el test lo lee · Entonces tiene exactamente 2
  nodos `n8n-nodes-base.scheduleTrigger` y 2 `n8n-nodes-base.code`; en el arreglo `nodes`, el primer disparo sigue con
  `{ interval: [{ field: "minutes", minutesInterval: 10 }] }` conectado a «Pasada de salidas» y el primer Code es
  «Pasada de salidas»; el segundo disparo tiene
  `{ interval: [{ field: "days", daysInterval: 1, triggerAtHour: 4, triggerAtMinute: 0 }] }` y `connections` lo une solo
  al nodo Code «Purga de interacciones»; el `jsCode` de ese nodo contiene `/api/interacciones/purgar`, `X-Iapro-Firma`,
  `$env.APP_URL` y `$env.N8N_HMAC_SECRET`, su tramo entre `// <bloque-puro salidas>` y `// </bloque-puro>` es igual al de
  `n8n/codigo/salidas.mjs`, y no contiene `90`, `days`, `rpc/` ni `supabase` (sin distinguir mayúsculas)
  · **Respuesta:** issue.md §Respuestas R2
  · **Verifica:** `src/lib/salidas-n8n.test.ts` › «RN-23 · C11 · embudo-salidas llama a la purga una vez al día sin decidir nada»
- **C12** · Dado el `jsCode` de «Purga de interacciones» ejecutado como `AsyncFunction("$env", "require", jsCode)` con
  `this.helpers.httpRequest` simulado y `$env` `{ APP_URL: "https://app-prueba.cl/", N8N_HMAC_SECRET: "prueba-prueba-prueba" }`
  · Cuando la app simulada responde `{ ok: true, borradas: 2 }` · Entonces hubo una sola petición, `POST` a
  `https://app-prueba.cl/api/interacciones/purgar`, cuyo header `X-Iapro-Firma` pasa `verificarFirma` sobre el cuerpo
  enviado con ese secreto, y el nodo devuelve `[{ json: { borradas: 2 } }]`; y cuando responde `{ ok: false }` o
  `httpRequest` lanza, la ejecución termina con error (la promesa se rechaza)
  · **Verifica:** `src/lib/salidas-n8n.test.ts` › «RN-23 · C12 · el nodo de purga firma, llama y falla si la app no responde ok»
- **C13** · Dado el workflow con sus nodos nuevos · Cuando se corren las pruebas de hoy del workflow y de la guardia ·
  Entonces pasan sin cambiar ninguna de sus aserciones (RF-44 C20 a C24, RN-15 C1 a C11 e integración del cerebro C2)
  · **Verifica:** `pnpm vitest run src/lib/salidas-n8n.test.ts src/lib/n8n-sin-negocio.test.ts src/lib/integracion-cerebro.test.ts`
  → todas las pruebas en verde (antes, si falta: `test -d node_modules || pnpm install --frozen-lockfile`)
- **C14** · Dado `docs/embudo-escritura/01-diseno-construccion.md` · Cuando el test toma el tramo desde
  `## 15. Seguridad y privacidad` hasta `## 16.` · Entonces el tramo contiene `interacciones_purgar()`,
  `` `embudo-salidas` ``, `una vez al día`, `` `POST /api/interacciones/purgar` ``,
  ``El día que `pg_cron` esté habilitado`` y ``debe colgar de `pg_cron` y no de n8n``, y no contiene
  ``programada en Supabase con `pg_cron` o``
  · **Respuesta:** issue.md §Respuestas R2
  · **Verifica:** `src/lib/interacciones.test.ts` › «RN-23 · C14 · el diseño dice quién llama la purga y que pasa a pg_cron cuando exista»
- **C15** · Dado `docs/embudo-escritura/06-videos-y-sesiones.md` · Cuando el test toma la línea que empieza con
  `| **Meta for Developers**` · Entonces contiene `Antes de suscribir el webhook`, `/legal/privacidad` y
  `Meta (Instagram y Facebook)` (el nombre de la fila de `01-spec-RF-60.md` C1)
  · **Verifica:** `src/lib/interacciones.test.ts` › «RN-23 · C15 · el paso de Meta pide la política publicada antes del webhook»

Camino de error: la ruta no tiene persona del otro lado; sus errores son los de C7 a C9 (401, 503, 502 con su log, sin
el detalle) y el nodo de n8n termina en error para que la ejecución fallida se vea en n8n (C12). Una purga que falla un
día se repite al siguiente: borrar lo de más de 90 días es idempotente. Sin mutación desde la interfaz, no aplica el
feedback de progreso.

## 6. Riesgos y supuestos
- **Riesgo de datos:** la ruta borra filas de `interacciones` de **producción**, y eso no se deshace; es justamente la
  obligación de RN-23 y la función solo toca lo creado hace más de 90 días (`01-spec-RF-57.md` C7). La fábrica no la
  llama nunca (`fetch` simulado). Ni la app ni n8n mandan `creado_en`: es el reloj de la purga y lo pone la base (C1).
- **Orden en producción:** (1) aplicar la migración del bloque 2 (registro RO-02 en `pendiente`); sin ella la ruta
  responde 502 cada día (C9, 404) sin dañar nada; (2) mezclar a `main` la política del bloque 1; (3) reimportar
  `embudo-salidas` en el n8n iapro · PRODUCCIÓN **sobre un flujo nuevo y vacío** (trampa del editor,
  `docs/brain/infra-y-cuentas.md` §4: importar agrega nodos al flujo abierto) y reemplazar el publicado el 22-dic-2026;
  (4) recién entonces suscribir el webhook de Meta (C15). Todo eso es de Sergio en la última tanda y va a «Pendientes» del PR.
- **Seguridad:** la ruta exige firma con `N8N_HMAC_SECRET` antes de leer nada (C7) y n8n no recibe ninguna clave de
  Supabase (C11: el nodo no nombra `supabase` ni `rpc/`). Los logs llevan solo conteos y estados, nunca datos de una persona.
- **Nivel esperado:** **alto**, por `n8n/workflows/**` (`riesgo.reglas_proyecto` de `factory.config.json`); la ruta nueva
  sube a medio por `src/app/api/**`. La tanda ya es alta por `content/legal/**` y `supabase/migrations/**`. Nada lo baja.
- **S1 · la función la crea el bloque 2** con el nombre `public.interacciones_purgar()`, sin argumentos y `returns
  integer` (`01-spec-RF-57.md` C7, S6); por eso PostgREST la expone en `/rest/v1/rpc/interacciones_purgar` y responde el
  número de filas borradas (C6).
- **S2 · la purga pasa por una ruta firmada de la app** y no por una llamada de n8n a Supabase: la clave de Supabase vive
  solo en el servidor (skill `plataforma-datos`) y un flujo que necesita algo de la base se lo pide a la app (skill
  `plataforma-automatizacion`, regla de oro). La ruta es un medio técnico de R2, no una regla nueva.
- **S3 · la hora (4:00 de Chile)** es técnica: R2 pide «una vez al día» y no fija hora; a esa hora no hay campañas ni
  avisos. El workflow ya trae `timezone: America/Santiago`.
- **S4 · el nodo nuevo copia el bloque puro `salidas` completo** para firmar con la misma `firmar` que ya prueban C20 y
  C21 (copia idéntica, sin un bloque nuevo en `n8n/codigo/`).
- **S5 · «los campos permitidos» son las 9 columnas escribibles de `interacciones`** (migración del 14-dic, líneas
  80–92, sin `id` ni `creado_en`, que pone la base): id de la plataforma = `id_externo` y `usuario_externo`; nombre
  mostrado = `nombre_mostrado`; texto = `texto`; respuesta dada = `respuesta` y `respondida_en`; `red`, `tipo` y
  `publicacion_id` no son datos de la persona. El «enlace» de RN-23 no tiene columna (la fija
  `migracion-escritura.test.ts` C10): va dentro de `respuesta` y por `publicacion_id`. La «decisión tomada» de R7 se lee
  en `respuesta` y `respondida_en` vacíos.
- **S6 · «escribir primero» = comentar o mandar un mensaje.** Una reacción, un «me gusta» o un seguimiento no lo son
  (C4). Fuente: RN-23 («nunca se escribe a quien no escribió primero») y RF-59 (solo comentarios y mensajes generan respuesta).
- **S7 · la lista de C5** sale de los datos que el embudo trata como personales (email, celular o teléfono, RUT,
  dirección; skill `reglas-proyecto` §Ley 21.719 y `CLAUDE.md` innegociable 1). Los textos de §12.8 del diseño (líneas
  356–359) no contienen ninguna de esas palabras (medido).

## 7. Preguntas abiertas
- P1 · La recepción llama a este bloque «purga a 90 días y aviso de LinkedIn», pero la Spec pone el aviso de LinkedIn en
  RF-58 (con su prueba «linkedin sin app queda asistida y avisa») y en RF-59. Las specs de los bloques 3 y 4 aún no
  existen: la de integración (INT-1) debe comprobar que lo tienen en su SÍ · **Bloquea:** no · **Se resuelve con:** Spec
  §6.9 RF-58 y RF-59; `01-spec-RF-58.md` y `01-spec-RF-59.md` cuando estén.
- P2 · La skill `plataforma-automatizacion` («Los workflows de hoy») dice que `embudo-salidas` corre cada 10 minutos y
  nada más. Con este bloque también llama a la purga cada día a las 4:00. Ningún agente toca `.claude/`: ¿lo actualiza
  Sergio o el bibliotecario al cerrar la tanda? · **Bloquea:** no · **Se resuelve con:** issue.md §Respuestas R2.
- P3 · Si el bloque 4 necesita una columna para guardar la decisión de R7 (por ejemplo `decision`), esa columna exige una
  migración que hoy no existe y entraría a la lista de C1. ¿La integración lo concilia? · **Bloquea:** no · **Se
  resuelve con:** S5 (la decisión se lee de `respuesta` vacía) y la spec del bloque 4.

## 8. Fuera de la Spec
- La ruta `POST /api/interacciones/purgar` y el disparo diario de `embudo-salidas`: la Spec RN-23 pide la purga a los 90
  días pero no dice quién la llama; los pide R2 del issue y entran como el modo de cumplir RN-23.
- La nota de `pg_cron` en el diseño §15: la pide R2; la Spec no la nombra.

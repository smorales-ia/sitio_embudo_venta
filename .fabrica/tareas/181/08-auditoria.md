VEREDICTO: PASA

> La tarea 181 tiene dos bloques y cada uno pasó su auditoría ciega, hecha por un auditor distinto que verificó
> solo desde el estado final. Abajo van las dos, en orden. El informe del bloque 2 está además, sin juntar, en
> `08-auditoria-int1.md`.

# Auditoría ciega · tarea 181 · bloque 1 · RF-96 · aviso al dueño cuando la copia del estado de S1 se rinde

- Rama `claude/rf96-aviso-importacion-s1` · commits `ab68dfa` (pruebas) y `88ffaa1` (construcción) · diff medido con
  `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` tras `git fetch origin dev` · árbol limpio.
- Leído: `01-spec-RF-96.md`, la Spec §2.7 (líneas 200–225, RF-96 en la 212), `docs/brain/reglas/salidas.md` (RO-06,
  RO-08) y `tests.md` (RO-03), las 4 skills de proyecto y `referencia.md`. Ningún informe de otro agente.
- Veredicto: **PASA, con 3 observaciones no bloqueantes** (abajo). Ningún Cn en FAIL, alcance limpio, reglas duras OK,
  gate completo medido por mí en verde.

## Criterios

| Criterio | Resultado | Evidencia |
|---|---|---|
| CE1 | OK | `alcance.mjs verificar 181`: «CE1 OK · 19 archivos, todos en la spec o en .fabrica/tareas/181/» |
| CE2 | OK | «CE2 OK · ninguna línea agregada calza con un patrón de secreto» |
| CE3 | OK | «CE3 OK · brain:check sin errores» (solo avisos `[tamano]` de agentes, preexistentes) |
| CE4 | n/a | el diff no toca `plantillas/produccion/**` |
| C1 | OK | `src/content/email-campana.ts:694-709` los 10 textos iguales a la tabla de la spec; diseño `docs/campana-marketing/01-diseno-construccion.md:432-449` (§6.9 entre §6.8 y `## 7.`); prueba «RF-96 · C1» en verde dentro de `pnpm test` |
| C2 | OK | `armarAvisoImportacionS1` (`email-campana.ts:715-731`): orden de líneas, `escapar(linea)` en cada `<p>`, `motivo.trim() \|\| "sin detalle"`; sin «baja» ni «unsubscribe»; prueba «RF-96 · C2» verde |
| C3 | OK | `src/lib/avisos.ts:249-251` GET `select=id,error&tipo=eq.importar_estado_s1&estado=eq.fallida`; alta por `encolarSalida` (`salidas.ts:804-811`, `on_conflict=clave`, `Prefer: resolution=ignore-duplicates,return=minimal`); carga solo `destinatario, asunto, html, texto` (`avisos.ts:145-150`); sin `lead_id` (`salidas.ts:801` lo omite si `undefined`); prueba «RF-96 · C3» verde |
| C4 | OK | lectura previa `select=id&clave=eq.<clave>&limit=1` (`avisos.ts:254-255`) y `continue` si hay fila (`avisos.ts:305-316`); clave `aviso_importacion_s1:<id>` sin reloj (`avisos.ts:240`); prueba «RF-96 · C4» (incluido el gemelo …009) verde |
| C5 | OK | `avisos.ts:286-296`: sin destinatario (`undefined` o `"  "`, por `trim()`), `logger.log` JSON con `evento`, `salida`, `asunto`, `texto`, sin `POST`; prueba «RF-96 · C5» verde |
| C6 | OK | con `[]` el bucle no corre: 1 GET, 0 POST, ningún log con «aviso_importacion_s1»; prueba «RF-96 · C6» verde |
| C7 | OK | (a) `avisos.ts:276` → `aviso_importacion_s1_supabase_fallido` con `status`/`intentos`; (b) `aLosLogs` `aviso_no_encolado` con `clave` (`avisos.ts:120-131,155`) y la pasada siguiente repite la misma clave; (c) `supabase: null` → `aviso_no_encolado` con `motivo`, sin `fetch` (`avisos.ts:268-271`); prueba «RF-96 · C7» verde |
| C8 | OK | la clave de Supabase solo va en cabeceras de `pedirSupabase` (`salidas.ts:122`), nunca al cuerpo ni a un log; `aLosLogs` no imprime el destinatario; `supabaseFallido` solo `status`/`intentos`; el `catch` general escribe `motivo: "inesperado"` (`avisos.ts:319-321`); prueba «RF-96 · C8» verde (incluye el centinela con forma de secreto en el `catch`) |
| C9 | OK | `manejarPendientesSalidas` llama `pasadaAvisoImportacionS1` justo después de `pasadaCrm` y fuera del bloque `if (deps.sitio && deps.secreto)` (`salidas.ts:647-658`); respuesta `200 { salidas }` (`salidas.ts:697`); prueba «RF-96 · C9» verde (orden `["patch","aviso"]`) |
| C10 | OK | la pasada del aviso nunca lanza y no toca `salidas` (la variable de respuesta); prueba «RF-96 · C10» verde |
| C11 | OK | `pnpm vitest run src/lib/n8n-sin-negocio.test.ts src/lib/integracion-campana.test.ts src/lib/integracion-campana-c.test.ts src/lib/integracion-asistencia.test.ts` → «Test Files 4 passed (4) · Tests 46 passed (46)»; `git diff origin/dev...HEAD -- 'src/lib/integracion-*.test.ts' 'src/lib/n8n-sin-negocio.test.ts' ':(exclude).fabrica' \| wc -c` → `0` |

## Alcance (archivo del diff → dentro / fuera)

| Archivo | §4 de la spec | Veredicto |
|---|---|---|
| `docs/campana-marketing/01-diseno-construccion.md` (+21) | sí | dentro |
| `src/content/email-campana.ts` (+48/−1) | sí | dentro |
| `src/content/email-campana.test.ts` (+81) | sí | dentro |
| `src/lib/avisos.ts` (+124/−4) | sí | dentro |
| `src/lib/avisos.test.ts` (+269) | sí | dentro |
| `src/lib/salidas.ts` (+15/−2) | sí | dentro; solo `export` de `TIPO_IMPORTAR_S1`, un `import`, el comentario de `emailDueno` y la llamada. `importacionS1Hecha`, `pasadaCrm`, `cuerpoIntentoFallido`, `encolarSalida` y `MAX_INTENTOS` intactos |
| `src/lib/salidas.test.ts` (+70/−3) | sí | dentro; el cambio a la prueba de RF-44 (`:302-306`) solo excluye la lectura nueva del filtro «lecturas de la cola», no baja ninguna afirmación |

Alcance NO comprobado: sin `supabase/migrations/**`, sin `n8n/**`, sin `src/app/api/**`, sin `docs/_md/**`, sin
`package.json`/lockfile, sin `docs/decisiones-equipo.md` ni `content/legal/**` en el diff.

## Punto 2 · sin migración ni columna nueva

- `git diff --stat` no trae `supabase/migrations/**`. La marca «ya se avisó» es la fila `aviso_importacion_s1:<id>` en
  `salidas` (`avisos.ts:240,254-255,305`). La tabla la admite tal cual: `tipo text not null` **sin** `check`
  (`supabase/migrations/20261214120000_embudo_escritura.sql:42`), `lead_id` nulo permitido (`:43`), `clave unique`
  (`:45`), y ninguna otra migración crea triggers sobre `salidas` (Grep `salidas` en `supabase/migrations/`, solo
  comentarios y el `insert` de RF-61).

## Punto 3 · secretos

- La clave de Supabase solo viaja en cabeceras (`salidas.ts:122 cabecerasSupabase`); ni el cuerpo del `POST` ni un log
  la tocan (C8, medido). `HUBSPOT_TOKEN` no aparece en el diff (Grep `HUBSPOT_TOKEN|sb_secret|Bearer|apikey` sobre los
  archivos del diff: solo el valor inventado `sb_secret_prueba181` de las pruebas, que se afirma ausente).
- El texto que entra al correo es la columna `error`, que solo escriben mensajes de la app: `hubspot-crm.ts:404`
  («HubSpot no devolvió el estado de S1 (estado N, K intentos)»), `:226-232` (red, status, respuesta ilegible) y
  `salidas.ts:407`. Ninguno concatena cuerpos de respuesta ni cabeceras.
- El correo del dueño aparece solo en `carga.destinatario`; `aLosLogs` (`avisos.ts:120-131`) y los tres eventos nuevos
  no lo imprimen. Los logs nuevos llevan `salida` (uuid), `asunto`, `texto` y `motivo` (el `error`): sin datos personales.

## Punto 4 · el correo dice la verdad (afirmación → qué lo cumple)

| Afirmación | Cumple | Evidencia |
|---|---|---|
| «falló 5 veces seguidas y la cola dejó de intentarla» | sí | `MAX_INTENTOS = 5` (`salidas.ts:35`); `cuerpoIntentoFallido` pone `fallida` al 5.º (`:164-170`); `pasadaCrm` solo lee `estado=eq.pendiente&intentos=lt.5` (`:480`) |
| «no sale ningún correo de seguimiento del Diagnóstico, ni el boletín» | sí | `pasadaSecuenciaDiagnostico` vuelve con `s1_esperando_importacion` si `!importacionS1Hecha` **antes** de S1, S2, S3 y S4/boletín (`secuencia-diagnostico.ts:1056-1070`); `pasadaSegmentos` recibe la misma marca (`salidas.ts:666-673`) |
| «Motivo del último intento» = `error` | sí | cada intento fallido reescribe `error` (`cuerpoIntentoFallido`, `:168`); la lectura trae `select=id,error` de la fila `fallida` |
| «sin detalle» cuando no hay motivo | sí | mismo literal que `cuerpoIntentoFallido` (`salidas.ts:168`) y `armarAvisoImportacionS1` (`email-campana.ts:717`) |
| Paso 2 · la línea SQL reabre la salida | sí | `update public.salidas set estado = 'pendiente', intentos = 0 where clave = 'crm:importar_estado_s1'`: la clave existe (`20261230120000_campana_segmentos.sql:120-121`, `CLAVE_IMPORTAR_S1` en `salidas.ts:74`); sin trigger ni `check` que impida `fallida → pendiente`; `pasadaCrm` la vuelve a tomar por `destino=eq.crm&tipo=in.(…importar_estado_s1)&estado=eq.pendiente&intentos=lt.5` (`:480`) |
| Paso 3 · «en su próxima pasada, dentro de 10 minutos» | sí, con matiz (O2) | `n8n/workflows/pruebas/embudo-salidas.json:6-11` `minutesInterval: 10`; el route de `POST /api/salidas/pendientes` corre `pasadaCrm` en cada pasada |
| Cierre · «llega una sola vez … no llega otro» | sí | clave fija por salida (`avisos.ts:240`) + lectura previa + `ignore-duplicates`; probado en C4 |
| Cierre · «el motivo queda en los logs de Railway» | sí | la línea `aviso_importacion_s1_ya_avisado` con `motivo` (`avisos.ts:307-315`) cada pasada mientras siga `fallida` (probado en C4); sin destinatario, `aviso_importacion_s1_sin_destinatario` lleva el `texto` con el motivo. Es la **única** línea que lleva el motivo: `salida_fallida` de `pasadaCrm` (`salidas.ts:493-495`) no lo imprime |
| Asunto · «Los correos del Diagnóstico están detenidos» | parcial (O1) | lo que se frena es el seguimiento (S1–S4 y boletín). Los recordatorios de la cita (`embudo-recordatorios`, RF-26–28) y el aviso de asistencia al dueño (RF-63, `salidas.ts:692`, no mira `importada`) **siguen saliendo** |

## Reglas duras

- `reglas-proyecto` (auditor): `docs/decisiones-equipo.md` y `content/legal/**` sin cambios; `docs/_md/**` y el mapa
  intactos (`spec:check` «al día»). Textos literales en `src/content/` con prueba «tal cual» (RO-03).
- `plataforma-datos`: PostgREST con `fetch` inyectado, sin SDK; ninguna `NEXT_PUBLIC_*`; sin propiedades de HubSpot.
- `plataforma-automatizacion`: n8n no decide (guardia `n8n-sin-negocio` verde, C11); salida idempotente por `clave`
  recalculable (RO-06); la app no llama a Brevo; el correo sale por `embudo-salidas` como cualquier `correo`
  (`n8n/codigo/salidas.mjs:22,28`: sin `nombre` omite `name`; `tags` toma el `tipo`).
- RO-08 (clave por evento): la spec se aparta a propósito (S2/P2, «una sola vez»); el cierre del correo lo declara.
- `stack-app`: lógica en `src/lib/` con prueba co-ubicada; sin dependencias nuevas; `pnpm build` verde.

## Comandos que corrí (todos en esta sesión, nube, Node 22)

| Comando | Resultado |
|---|---|
| `TZ=UTC pnpm test` | «Test Files 65 passed (65) · Tests 855 passed (855)» · exit 0 |
| `pnpm typecheck` | «✓ Types generated successfully» + `tsc --noEmit` sin salida · exit 0 |
| `pnpm lint` | «28 problems (0 errors, 28 warnings)»; ninguna en líneas nuevas (`avisos.test.ts:295` está en el bloque RF-48 previo; las nuevas empiezan en la 313) |
| `pnpm spec:check` | «docs/brain/spec-mapa.md al día (sha 83ef21a44998555c) · 118 archivos revisados · 0 errores · 0 avisos» |
| `pnpm brain:check` | solo avisos `[tamano]` preexistentes en `.claude/agents/*`; `alcance.mjs` lo lee como «sin errores» |
| `pnpm test:hooks` | «fail 0 · skipped 28» (saltos por entorno: sin gitleaks, fuera del origen de la fábrica, sin `capturas.json`) |
| `pnpm build` | exit 0 (rutas compiladas, sin error) |
| `node scripts/fabrica/alcance.mjs verificar 181` | «Criterios estándar: CUMPLE · Carril según el diff: completo» |
| `pnpm vitest run …` (C11) | 4 archivos · 46 pruebas · verde |
| `git diff … integracion/n8n-sin-negocio` (C11) | 0 bytes |

## Observaciones (no bloqueantes; ninguna es FAIL de un Cn)

- **O1 · asunto más amplio que lo que se frena.** «Los correos del Diagnóstico están detenidos» abarca también los
  recordatorios de la cita y el aviso de asistencia, que no se detienen. La introducción sí es exacta («de seguimiento
  … ni el boletín»). El asunto lo fija la spec (C2) y es texto de producto: va a P1 para que Sergio decida si prefiere,
  por ejemplo, «Los correos de seguimiento del Diagnóstico están detenidos».
- **O2 · «dentro de 10 minutos» supone dos cosas fuera del código:** que el workflow `embudo-salidas` esté activo en el
  n8n iapro · PRODUCCIÓN y que la app tenga CRM (`CRM_PROVEEDOR=hubspot` con `HUBSPOT_TOKEN`): sin CRM, `pasadaCrm`
  deja la salida esperando sin gastar intentos (`salidas.ts:507`), así que el reintento no ocurre a los 10 min. En
  producción ambas se cumplen hoy, por eso no es FAIL.
- **O3 · una línea de log por pasada mientras siga `fallida`.** La spec §3 decía «si existe, no hace nada más con esa
  fila»; el código agrega `aviso_importacion_s1_ya_avisado` cada 10 min hasta que Sergio la reabra. Es lo que hace
  verdadero el cierre del correo y es una sola línea sin datos personales; la anoto porque es ruido acotado en los logs
  de Railway que la spec no describía (sí describía el equivalente sin destinatario, §6).

Pendientes para el responsable: ninguno que frene el merge. P1 y P2 de la spec siguen abiertas como preguntas de producto.

---

# Auditoría ciega · tarea 181 · bloque 2 · INT-1 · integración de la tanda D

- Rama `claude/int1-tanda-d-integracion` · `HEAD` = `origin/dev` = `c720b77` (el bloque 1 ya está en `dev`). El cambio
  de este bloque es **un archivo sin seguimiento**, `src/lib/integracion-aviso-importacion.test.ts` (801 líneas), todavía
  sin commit: `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` sale vacío y `git ls-files --others
  --exclude-standard` (sin `.fabrica/`) lista solo ese archivo. Medido tras `git fetch origin dev`.
- Leído: `01-spec-INT-1.md`, `01-spec-RF-96.md`, `referencia.md`, las 4 skills de proyecto, y el código que la prueba
  recorre (`src/lib/avisos.ts`, `src/lib/salidas.ts`, `src/content/email-campana.ts`, `src/lib/hubspot.ts`,
  `src/lib/proveedores/hubspot-crm.ts`, `src/lib/email/rutas.ts`, `src/lib/correos/secuencia-escritura.ts`,
  `n8n/codigo/salidas.mjs`, `supabase/migrations/20261230120000_campana_segmentos.sql`). Ningún informe de otro agente.
- Veredicto: **PASA, con 1 hallazgo `baja` (un comentario falso) y 4 observaciones no bloqueantes**. Ningún Cn en
  FAIL, alcance limpio, reglas duras OK, gate medido por mí en verde.

## Criterios

| Criterio | Resultado | Evidencia |
|---|---|---|
| CE1 | OK (con salvedad) | `node scripts/fabrica/alcance.mjs verificar 181` → «CE1 OK · 0 archivos»: mide el diff commiteado, que está vacío. El único archivo real del bloque (sin seguimiento) es el de §4. Ver observación O1 |
| CE2 | OK | «CE2 OK · ninguna línea agregada…» (sobre diff vacío). Medido por mí sobre el archivo nuevo: `grep -nE "pat-…\|xkeysib-\|eyJ…\|sb_secret_[A-Za-z0-9]{10,}\|AKIA…\|ghp_…\|-----BEGIN"` → sin coincidencias; los 4 secretos se generan con `randomBytes` (`:22-26`); `sb_secret_` aparece solo como prefijo |
| CE3 | OK | «CE3 OK · brain:check sin errores» (solo el aviso `[tamano] .claude/agents/revisor-ux.md — 61 líneas`, preexistente en `dev`, fuera del diff) |
| CE4 | n/a | el diff no toca plantillas copia de producción |
| C1 | OK | `:560-594`: intentos 1-4 `pendiente` sin aviso ni `secuencia:`; tras P(5) `{ fallida, 5, error: MOTIVO }` y un aviso `{ clave: aviso_importacion_s1:<id>, destino: correo, pendiente, lead_id: null }`; P(5) no lo trae, P(6) lo trae con `destinatario = dueno@ejemplo.cl` y tras confirmar queda `hecha` con `id_externo brevo-<k>`; al final 5 búsquedas, 1 alta, 1 aviso, `correo_secuencia` nulo, log `s1_esperando_importacion` (existe: `secuencia-diagnostico.ts:1059`). No pasa por construcción: `altasDelAviso()` cuenta los `POST …salidas?on_conflict=clave` con `tipo = aviso_importacion_s1` (`:497-503`), así que quitar la lectura «ya se avisó» de `avisos.ts:300-316` daría 4 altas y rojo |
| C2 | OK | `:596-631`: `to = [{ email: dueno }]`, `headers = {}`, `tags = ["aviso_importacion_s1"]` (lo da `armarSalida`, `salidas.ts:273-274`); los textos se comparan contra `avisoImportacionS1.asunto/rotulo/titulo/sql/cierre` de `src/content/email-campana.ts:694-709` (`:602,607-610`), **no** contra literales de la prueba; sin `http`, «baja», «unsubscribe», `/email/baja`, `?t=`; mensaje y carga sin datos de Ana, «Bearer», «apikey» ni secretos |
| C3 | OK | `:633-666`: tres eventos (`opened`, `spam`, `unsubscribed`) con `Bearer <BREVO_WEBHOOK_TOKEN>` → 200; `correo_eventos` sin filas; **ninguna** llamada `fetch` nueva (más fuerte que lo pedido); fila de Ana idéntica y `consentimiento_marketing = true`. Camino real: `rutas.ts:144-145` → `codigoCorreoDelEvento` devuelve `null` porque `CODIGOS_MEDIDOS` (`secuencia-escritura.ts:739-745`) solo tiene SE/S1/S2/S3/S4. Gemelo de presencia con `s1-e1` sí escribe (`:662-663`) |
| C4 | OK | `:668-691`: la línea SQL se lee del `carga.texto` del aviso con regex y se aplica a la fila de su `clave` (`aplicarLineaDeSergio`, `:526-537`), así C4 cae si el texto del correo y la clave real se separan; P(9) → `hecha`, 6 búsquedas; al final `correo_secuencia = s1`, existe `secuencia:<ANA>:s1-e1`, 1 alta, 1 aviso, log `s1_importado` (`salidas.ts:432`) y ninguna línea con «aviso_importacion_s1» en P(9)-P(11) |
| C5 | OK | `:693-716`: con HubSpot aún caído, tras P(13) `{ fallida, 5 }`; 10 búsquedas; 1 alta, 1 aviso `hecha`; ninguna respuesta de P(9)-P(14) trae el aviso; cada línea `aviso_importacion_s1_ya_avisado` lleva MOTIVO (`avisos.ts:308-314`) |
| C6 | OK | `:718-743`: `EMAIL_AVISOS_DUENO = ""` → tras P(6) `fallida`, 0 avisos, 0 altas y exactamente 2 logs `aviso_importacion_s1_sin_destinatario` con `salida = <id>` (P(5) y P(6)); cada P afirma su 200 (`pedir`, `:480-485`); al volver el destinatario: 1 aviso tras P(7), P(8) lo trae, P(9) sigue en 1 |
| C7 | OK | `:745-773`: 503 solo a las altas del aviso en P(5) → 200, `fallida`, 2 altas (la primera y su reintento de `pedirSupabase`), 0 avisos, `logger.error` `aviso_no_encolado` con `clave` = `aviso_importacion_s1:<id>`; Supabase 500 en P(6) → 502 y 0 avisos; P(7) → 1 aviso con esa clave; P(8) lo devuelve; final 1 aviso |
| C8 | OK | `:775-795`: (a) firma con otra clave, (b) `hecha` con otra clave, (c) sin encabezado → 401 las tres; `llamadas.slice(desde)` vacío (ni Supabase ni HubSpot); aviso sigue `pendiente`, la salida `crm` idéntica (`toEqual(copia)`); P(6) bien firmada devuelve el aviso. `avisosSoloAlDueno()` al final de C1-C8 cubre el «además» del criterio |
| C9 | OK | `:797-811`: `HUBSPOT_TOKEN = ""` → `crearProveedorCrm` nulo → `pasadaCrm` salta la fila (`salidas.ts:506`): `{ pendiente, 0 }`, 0 avisos, 0 altas, 0 búsquedas, ninguna línea con «aviso_importacion_s1», log `s1_esperando_importacion` |
| Regla común C1-C9 | OK | `logsSinDatosPersonales()` (`:549-553`) exige al menos una línea y ninguna con `@ejemplo.cl`, «Ana Prueba», `+56900000000` ni los 4 secretos; se llama como último `expect` de los 9 casos |
| C10 · comando 1 | OK | `pnpm vitest run <los 17 objetivos de la spec>` → «Test Files 22 passed (22) · Tests 375 passed (375)», sin `failed` |
| C10 · comando 2 | OK | `git diff --name-only origin/dev...HEAD -- 'n8n' 'supabase/migrations' 'content/legal' 'docs/_md' 'src/app/api' 'src/lib/correos' 'src/lib/proveedores' 'src/lib/email' <las 8 integraciones> 'src/lib/n8n-sin-negocio.test.ts' ':(exclude).fabrica'` → sin salida |

## Alcance (archivo → dentro / fuera)

| Archivo | Estado | Alcance |
|---|---|---|
| `src/lib/integracion-aviso-importacion.test.ts` | nuevo, sin seguimiento | **dentro** (§4 de `01-spec-INT-1.md`) |
| `.fabrica/tareas/181/**` | informes de la tarea | fuera del diff medido (carpeta de la tarea) |

Nada más cambia frente a `origin/dev`: `git diff --name-only origin/dev...HEAD -- . ':(exclude).fabrica'` vacío.

## Reglas duras

- **Sin red real y sin producción:** `fetch` global reemplazado (`vi.stubGlobal`, `:347`); un host no simulado lanza y
  `afterEach` exige `fallosDelModelo` vacío (`:353`); los únicos hosts nombrados son `abcdefghijklmnopqrst.supabase.co`
  (inventado) y `api.hubapi.com` (el doble). Ni `ymoppdobhtffxoojkskt`, ni `52065410`, ni Brevo, ni Graph.
- **Sin secretos:** generados por corrida (`:22-26`); `afterEach` (`:354-363`) revisa URL y cuerpo de cada llamada;
  `logsSinDatosPersonales` revisa los logs. Ningún valor secreto en el archivo.
- **Textos desde `src/content/`:** C2 compara con `avisoImportacionS1` (`email-campana.ts:694-709`). El único literal
  de correo en la prueba es `MOTIVO` (`:35`), que es el mensaje de error de `hubspot-crm.ts:404` con un 401 (dato de
  prueba, no texto de interfaz; `hubspot.ts:66-68` no reintenta un 401, por eso «1 intentos»).
- **Intocables:** `docs/_md/**`, `content/legal/**`, `docs/decisiones-equipo.md`, `supabase/migrations/**`, `n8n/**`,
  `src/app/api/**`, los adaptadores, las integraciones anteriores y `n8n-sin-negocio.test.ts`: sin cambios (C10 · 2).
- **n8n no decide:** la prueba usa `mensajeBrevoSalida` y `firmar` del bloque puro (`n8n/codigo/salidas.mjs`) tal cual;
  `n8n-sin-negocio.test.ts` en verde dentro de C10 y del `pnpm test`.
- **Dobles no permisivos en lo que importa:** filtro PostgREST no modelado → `throw` (`:141`); ruta o método no
  modelado → `throw` (`:252,:298`); `lead_eventos` por `POST` → 403 (`:267`); `on_conflict` con fila existente → 201
  sin insertar (`:264`); `PATCH` respeta los filtros (`filtroPendiente`). La RPC `importar_estado_s1` (`:222-238`)
  calza con la migración (`:60-113`: solo filas con `correo_secuencia` y `correo_estado` nulos, `s1`,
  `consentimiento_marketing = false` con `baja`/`queja`). Los triggers leen sus columnas del SQL (`:60-72`).

## Comandos que corrí (todos en verde)

| Comando | Resultado |
|---|---|
| `test -d node_modules` | ok |
| `node scripts/fabrica/alcance.mjs verificar 181` | CE1 OK (0 archivos: diff vacío) · CE2 OK · CE3 OK · «Carril según el diff: completo» · «Criterios estándar: CUMPLE» |
| `pnpm vitest run src/lib/integracion-aviso-importacion.test.ts` | 1 archivo, 9 pruebas, 931 ms |
| C10 · comando 1 (17 objetivos) | 22 archivos, 375 pruebas |
| C10 · comando 2 (`git diff --name-only …`) | sin salida |
| `pnpm test` | 66 archivos, 864 pruebas |
| `pnpm typecheck` | `next typegen` ok · `tsc --noEmit` exit 0 |
| `pnpm lint` | 0 errores, 28 avisos (preexistentes; `pnpm exec eslint src/lib/integracion-aviso-importacion.test.ts` → exit 0, sin avisos) |
| `pnpm build` | **no repetido**: el diff no toca páginas, `next.config.ts` ni dependencias (regla d del auditor) |

## Hallazgos

### H1 · `baja` · comentario falso en el doble de HubSpot (`src/lib/integracion-aviso-importacion.test.ts:310-313`)

El comentario dice: «La copia de un `upsert_contacto` (la encola el trigger cuando S1 escribe en el lead) lee antes el
contacto», y la rama devuelve `{ properties: { hs_object_id: "500" } }` a todo `GET /crm/v3/objects/contacts/…`.
No es cierto en este recorrido ni en el código:
- `upsertContacto` (`src/lib/proveedores/hubspot-crm.ts:292-300`) llama directo a `upsertContact`
  (`src/lib/hubspot.ts:137-151`), que solo hace el `POST …/batch/upsert`; no lee el contacto antes.
- El `GET` por email (`leerContactoPorEmail`) vive en `idContactoPorEmail` (`hubspot-crm.ts:278-284`) y lo usan solo
  `crearNegocio` y `moverNegocio` (`:302`, `:311`), que esta prueba nunca dispara: Ana es `oferta = diagnostico` y el
  modelo solo encola `upsert_contacto` (`:171-178`); `grep -n "negocio"` en el archivo da solo `crm_negocio_id: null` (`:420`).
- La rama viene del patrón `integracion-campana.test.ts:382-383`, donde sí se ejercita (leads `escritura`). Aquí es
  código muerto con una explicación inventada.

No da falsa seguridad (la rama nunca corre y ningún Cn depende de ella) y por eso no baja el veredicto; es el defecto
típico que se pidió buscar. Arreglo sugerido en el bloque: borrar la rama o cambiar el comentario por «rama heredada del
patrón; no se ejercita aquí». Las demás afirmaciones del archivo (encabezado `:8-12`, `:31`, `:35`, `:57`, `:80`,
`:158`, `:220`, `:267-268`, `:302`, `:355-357`, `:403`, `:515`, `:525`, `:540`, `:650-653`, `:661`, `:709-710`) las
contrasté con el código y son ciertas; los 9 nombres de prueba describen lo que cada caso mide.

## Observaciones (no bloquean)

- **O1 · Auditoría sobre un archivo sin commit.** `alcance.mjs verificar` midió un diff vacío porque el test no está
  commiteado. Para que esta auditoría valga en el PR, el commit que agregue el test debe ir **junto** con este informe
  (o antes de él en la misma sesión): un commit de código posterior a `08-auditoria-int1.md` la deja vieja
  (`auditoria-vigente.mjs`, referencia §Auditoría vigente). Recomiendo volver a correr `alcance.mjs verificar 181`
  tras el commit: CE1 debe seguir OK con 1 archivo.
- **O2 · `Prefer` no distinguido en el `POST` del modelo** (`:263-264`): trata igual `ignore-duplicates` y
  `merge-duplicates`. Lo cubre la unitaria RF-96 · C3 (`avisos.test.ts`), así que la integración no lo repite; queda
  anotado como límite del doble.
- **O3 · Filtros sobre columnas incrustadas se ignoran** (`:153`, `columna.includes(".")` → `true`) y `proyectar`
  devuelve `null` para una columna inexistente (`:170`) en vez del 400 de PostgREST. Es el patrón de
  `integracion-campana.test.ts`; ninguna ruta de este recorrido depende de esos dos casos.
- **O4 · La «copia» de C4 es de cero filas.** HubSpot «vuelve» con `{ results: [] }` (semilla de la spec, `:302-304`),
  así que `importarEstadoS1` del modelo (`:222-238`) no copia ninguna fila en este archivo; lo que C4 prueba es que la
  salida reabierta llega a `hecha` y S1 arranca. La copia con filas la cubren `salidas.test.ts` y la tanda C. Coherente
  con la spec, pero conviene saberlo al leer el nombre «la copia se hace».

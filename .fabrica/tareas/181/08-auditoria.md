VEREDICTO: PASA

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

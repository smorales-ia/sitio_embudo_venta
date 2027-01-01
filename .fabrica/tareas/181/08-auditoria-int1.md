VEREDICTO: PASA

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

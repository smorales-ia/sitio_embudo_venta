# Spec · tarea 163 · bloque 6 · RF-71 · reanudación por el estado del lead

Estado: LISTA

- **Interfaz:** APP (transversal a la réplica, `replica/`) · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #163
  (tanda C, bloque 6 «reanudación y resumen», junto con RF-72)

## 1. Objetivo
Hoy `--email` solo cambia el email de la corrida: el runner vuelve a recorrer todas las etapas pedidas y repetiría el
contacto y las preguntas de un lead que ya los tiene. Con este bloque, al retomar un lead (el caso típico: una corrida que
quedó `DETENIDO`), el runner lee su `paso_embudo` y su `calificacion` en el Supabase de pruebas (y, si ya agendó, su cita y
sus recordatorios en el espejo del CRM), y sigue por la etapa que corresponde sin repetir lo que ya quedó guardado. Así la
sesión asistida y Sergio pueden retomar el mismo lead sin crear otro y sin ensuciar sus datos.

## 2. Contexto (fuentes)
- **Spec §7.2 RF-71** (leída por el mapa, línea 445; sin ⚠): «con `--email` se lee `paso_embudo` y `calificacion` en el
  Supabase de pruebas y se sigue por la etapa que corresponde, sin repetir efectos; dentro de cada etapa, un paso cuyo
  efecto ya está presente se salta y se anota. Un email sin la marca del runner termina en `NO CORRIÓ` antes de abrir el
  navegador». Verificación: `replica/reanudar.test.mjs`, un caso por cada estado de la tabla del diseño §5.2 («en agenda
  no reenvía contacto ni preguntas», «descartado solo verifica la pantalla de descarte», «sin marca no abre el navegador»).
- **Diseño** `docs/replica-autonoma/01-diseno-construccion.md` §5.2 (la tabla de siete estados: no existe →
  contacto; `contacto` / `pendiente` → preguntas; `preguntas` con motivo de descarte → verifica el descarte y termina;
  `agenda` / `califica` → cita; `agendado` con cita en el espejo → recordatorios; recordatorios ya marcados → correos si
  la etapa está encendida, si no `ETAPA LISTA`; sin marca → `NO CORRIÓ` antes del navegador), §5.3 (`DETENIDO` «se
  retoma el mismo lead, por su email»), §4.1 (el atributo `correos` del perfil: «si la etapa de correos se ejecuta»,
  D10) y §6 (contrato común de las etapas). Manda la Spec.
- **Spec §7.2 RF-67** (los tres resultados: `NO CORRIÓ` = no escribió nada), **RF-68** (etapas encadenadas; una imagen
  por paso ejecutado «y ninguna de los pasos saltados»), **RF-74** (barreras que fallan cerradas; B-08 «estado del
  lead»). **Spec §7.3 RF-75** (la etapa `entrada` abre la ruta de la oferta, decide las cookies y compara el
  encabezado: no escribe en Supabase ni en el espejo), **RF-78** y **RF-79** (la cita y las dos marcas de recordatorio
  en el espejo). **Spec §7.9 RN-30** («Sin esa marca no se crea ni se retoma un lead»), **RN-28** y **RN-32** (solo el
  Supabase de pruebas; navegador y Supabase simulados en las pruebas).
- **Issue #163** (`issue.md`, cuerpo): «La reanudación se prueba con un caso por cada estado de la tabla de 01 §5.2, y un
  email sin la marca del runner termina en NO CORRIÓ antes de abrir el navegador» · «Navegador y Supabase simulados;
  cero red». Sin sección «Respuestas».
- **Lo que la tanda B deja a RF-71** (Grep `→ #163` en `.fabrica/tareas/162/`): `01-spec-RF-68.md` §3 NO («Decidir qué
  paso saltar al retomar un lead por su estado … aquí solo existe `saltar`»), `01-spec-RF-74.md` §3 NO («qué estados
  acepta cada etapa y leer el lead con `--email` … B-08 recibe `acepta` y `estadoLead` como dato»), `01-spec-INT-1.md`
  §3 NO («decidir por qué etapa seguir al retomar con `--email`»). Todo eso está en el SÍ de abajo, salvo lo que cada
  módulo de etapa hace por dentro (§3 NO y P2).
- **Skill `plataforma-datos`** (la clave del Supabase de pruebas viaja solo en `apikey`; `fetch` simulado siempre;
  `iapro_cita_estado` vale `agendada` o `cancelada`) y **`stack-app`** (fila «Réplica autónoma»: `replica/` no importa
  la app salvo `src/lib/firma.ts` y los catálogos). `CLAUDE.md`, innegociables 2 y 3.
- **Premisa medida** (FA-48, 2-ene-2027, con Read):
  - `replica/runner.mjs` `correrReplica` ya corta en `NO CORRIÓ` antes de abrir el navegador un `--email` de otro dominio
    (B-05 en `guardia.arrancar`) y `replica/integracion.test.mjs` lo prueba («INT-1 · C3»). Falta todo lo demás: el
    runner no lee el lead y `correrCadena` (`replica/etapas.mjs`) corre siempre la lista entera que da `--etapa`.
  - `correrCadena` ya trae `contexto.saltar(paso, motivo)`, que anota `paso saltado <etapa> · <paso>: <motivo>` en
    `notas` y no toma imagen; y ya da `DETENIDO` a una etapa que se detiene cuando hay `email` (RF-68).
  - La app no guarda en el navegador en qué pantalla va la persona (`src/components/funnel/Funnel.tsx`, `useState`): un
    navegador nuevo siempre abre el formulario de contacto. Ver §6 Riesgos y P2.
  - El email que guarda la app va en minúsculas (`src/lib/lead.ts`, `emailSchema` con `.toLowerCase()`). Las
    calificaciones son `pendiente`, `califica`, `no_es_para_ti` y `no_es_momento`; los pasos, `contacto`, `preguntas`,
    `agenda` y `agendado` (`src/lib/lead.ts`, `CALIFICACIONES` y `PASOS`).
  - El espejo guarda el cuerpo que iría a HubSpot (`supabase/replica/20270101120000_replica.sql`, tabla `hubspot_espejo`:
    `id`, `recibido_en`, `metodo`, `ruta`, `cuerpo`); el cuerpo de un contacto es `{ inputs: [{ idProperty: "email", id:
    <email>, properties }] }` (`src/lib/hubspot.ts`, `buildUpsertBody`).
  - `replica/ambientes.json` trae `dev.correos: false`. No hay `CLAUDE.md` de carpeta ni RO para `replica/`. Las specs
    hermanas de esta tanda (`01-spec-RF-70.md` … `01-spec-INT-1.md`) no existen todavía en esta carpeta.

## 3. Alcance
**SÍ**
- **Leer el estado** · `replica/reanudar.mjs` exporta `leerEstadoLead({ supabase, email, fetchImpl })`, con `supabase` =
  `{ url, clave }`. Solo hace `GET` sin cuerpo y con el encabezado `apikey` = `clave`:
  - a `<url>/rest/v1/leads?…` con `paso_embudo` y `calificacion` en el `select` y el filtro `email=eq.<email en
    minúsculas, con encodeURIComponent>`;
  - solo si el lead está en `agendado`, a `<url>/rest/v1/hubspot_espejo?…` con un filtro que contiene ese mismo email
    codificado, para leer sus filas (`id`, `cuerpo`).
  Devuelve `{ ok: true, estado }` con `estado = { lead, cita, recordatorios }`: `lead` = `null` si `leads` no trae filas
  o `{ paso_embudo, calificacion }` si trae una; `cita` y `recordatorios` = lo que da `resumirEspejo` (abajo), o `false`
  los dos si no se leyó el espejo. Devuelve `{ ok: false, causa }` si una lectura responde distinto de 200, si la red
  lanza, si la respuesta no es una lista o si `leads` trae más de una fila. La causa no trae la clave ni la dirección.
- **Leer el espejo** · `resumirEspejo(filas, email)`, pura. Considera solo los `cuerpo.inputs[*]` cuyo `id` es ese email
  (sin distinguir mayúsculas). `cita` = `true` si la última propiedad `iapro_cita_estado` de esas entradas, en orden de
  `id` de fila, vale `agendada`. `recordatorios` = `true` si alguna trae `iapro_recordatorio_24h` no vacía **y** alguna
  trae `iapro_recordatorio_1h` no vacía.
- **Decidir por dónde seguir** · `planDeReanudacion({ estado, pedida, etapas, correos })`, pura, con la tabla del diseño
  §5.2. `pedida` es el valor de `--etapa`; `etapas`, el registro (`ETAPAS`); `correos`, el atributo del perfil del
  ambiente (encendida solo si es `true`). La etapa de partida es:

  | Estado leído | Etapa de partida | Modo |
  |---|---|---|
  | `lead: null` | `contacto` | `normal` |
  | `contacto` / `pendiente` | `preguntas` | `normal` |
  | `preguntas` / `no_es_para_ti` o `no_es_momento` | `preguntas` | `descarte` (termina en `preguntas`) |
  | `agenda` / `califica` | `cita` | `normal` |
  | `agendado` / `califica`, `cita: true`, `recordatorios: false` | `recordatorios` | `normal` |
  | `agendado` / `califica`, `cita: true`, `recordatorios: true` | `correos` si `correos === true`; si no, ninguna | `normal` |
  | cualquier otro | — (`{ ok: false, causa }` que nombra el `paso_embudo` y la `calificacion` leídos) | — |

  Devuelve `{ ok: true, correr, saltadas, modo, estado }`: `correr` = los nombres de la lista pedida
  (`resolverEtapas(pedida, etapas)`) desde la etapa de partida, en su orden (en `descarte`, hasta `preguntas`), más
  `entrada` al principio si fue pedida y queda al menos otra etapa en `correr` (S2); `saltadas` = las demás etapas de la
  lista pedida, cada una `{ etapa, motivo }` con un motivo que nombra el `paso_embudo` y la `calificacion` leídos.
  Si la lista pedida es una sola etapa (que no sea `entrada`) y va **después** de la etapa de partida (en `descarte`,
  después de `preguntas`), devuelve `{ ok: false, causa }` que nombra la etapa pedida y la que corresponde. Sin etapa de
  partida (todo hecho), una sola etapa pedida queda en `saltadas`.
- **Saber si un efecto ya está** · `contexto.reanudacion.hecho(efecto)`, para que cada etapa salte y anote con
  `contexto.saltar` un paso cuyo efecto ya está presente: `contacto` → hay lead; `preguntas` → la calificación no es
  `pendiente`; `cita` → `estado.cita`; `recordatorios` → `estado.recordatorios`. Otro nombre lanza un `Error` que lo nombra.
- **La cadena** · `correrCadena` (`replica/etapas.mjs`) acepta una clave opcional más, `reanudacion` (lo que devolvió
  `planDeReanudacion`). Con ella: corre solo las etapas de `correr`, en su orden, con la misma pestaña; no carga ni
  llama las de `saltadas` y deja por cada una en `notas` una línea `etapa saltada <etapa>: <motivo>`; cada etapa que
  corre recibe `contexto.reanudacion = { estado, modo, hecho }`. Sin esa clave, `correrCadena` queda como lo fijan
  RF-68 e INT-1 de #162 y `contexto.reanudacion` no existe.
- **El runner** · `correrReplica` (`replica/runner.mjs`), solo con `--email` y en `dev`: después de `guardia.arrancar`
  (así un email sin la marca corta antes, sin ninguna lectura) y antes de abrir el navegador, llama a `leerEstadoLead`
  con `{ url: env.SUPABASE_URL, clave: env.SUPABASE_SECRET_KEY }` y a `planDeReanudacion` con el `correos` del perfil
  de `dev`, y después:
  - lectura o plan con `ok: false` → `NO CORRIÓ` (1) sin abrir el navegador, con `Paso: reanudacion` y la causa;
  - `correr` vacío → `ETAPA LISTA` (0) sin abrir el navegador ni cargar etapas; el resumen nombra el `paso_embudo` y la
    `calificacion` leídos y cada etapa saltada;
  - si no, pasa `reanudacion` a `correrCadena`, junto a `lead`, `autorizar` y `tomarFoto` (`armarCadena` conserva sus
    nueve claves, RF-67 · C9).
  Sin `--email`, `correrReplica` no hace ninguna lectura más que las de la guardia. `correr` (RF-67) no cambia.
- `replica/reanudar.test.mjs` (`node:test`, `node:assert/strict`) con red, navegador y cargador simulados y datos
  inventados, que entra en `pnpm replica:check` por su patrón.
- En `replica/integracion.test.mjs` (de #162), solo la red simulada: responde a la lectura del estado (la que no es la
  de la fila centinela) con una lista vacía, para que sus casos con `--email` («INT-1 · C3» (b) y «INT-1 · C6» (c))
  sigan afirmando lo mismo que hoy. Ningún criterio de #162 cambia.

**NO**
- Lo que cada módulo real de etapa hace por dentro con `contexto.reanudacion`: pasar por las pantallas anteriores sin
  repetir su `POST /api/lead` y mirar la pantalla de descarte sin volver a responder. Los módulos `entrada`, `contacto`
  y `preguntas` los crean sus bloques de esta tanda (Spec §7.3 RF-75 a RF-77, bloques 2 a 4) y los de `cita`,
  `recordatorios` y `correos` la tanda D (→ #164 · Spec §7.3 RF-78 a RF-80; su issue los pide:
  `docs/replica-autonoma/02-plan-construccion-tandas.md:245`). Esta spec les da `reanudacion.hecho` y `saltar`, y no
  toca `replica/etapas/`. Ver P2.
- El resumen con sus siete secciones y la fila de `replica_corridas`, incluido «un DETENIDO explica cómo retomar ese
  mismo lead» (Spec §7.2 RF-72): es la otra RF de este bloque, con su propia spec `01-spec-RF-72.md`.
- La relectura y la comparación con la ficha (Spec §7.2 RF-70, bloque 1 de esta tanda). Si su módulo ya trae una lectura
  de `leads` o del espejo, se reutiliza sin cambiarla (S5).
- Cambiar las barreras (`replica/barreras.mjs`, B-05 y B-08 incluidas), el navegador (`replica/navegador.mjs`), el kit,
  `replica/ambientes.json`, `replica/Dockerfile`, `src/`, `supabase/`, la Spec, `factory.config.json` o cualquier
  `package.json`. Ninguna dependencia nueva. Ninguna escritura nueva: la reanudación solo lee.
- Reanudar en `production`: ahí la corrida ya termina en `NO CORRIÓ` antes del navegador (#162 · INT-1 · C4) y no se lee
  nada.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `replica/reanudar.mjs` | crear | `leerEstadoLead`, `resumirEspejo`, `planDeReanudacion` y el `hecho` de `contexto.reanudacion` |
| `replica/reanudar.test.mjs` | crear | C1 a C13, con red, navegador y cargador simulados |
| `replica/runner.mjs` | modificar | `correrReplica`: con `--email` en `dev`, leer el estado y planear antes de abrir el navegador; pasar `reanudacion` a la cadena |
| `replica/etapas.mjs` | modificar | `correrCadena`: clave opcional `reanudacion` (correr solo `correr`, anotar `saltadas`, dar `contexto.reanudacion`) |
| `replica/integracion.test.mjs` | modificar | solo la red simulada responde `[]` a la lectura del estado del lead (C14) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 163`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 (de los bloques de la tanda) y de `.fabrica/tareas/163/` · CE2 ninguna línea
agregada con un secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de todos los casos** (inventados). Como en `replica/integracion.test.mjs` de #162:
- `ENV_DEV` = `{ SUPABASE_URL: "https://pruebas.ejemplo.test", SUPABASE_SECRET_KEY: "base-secreta-ejemplo",
  N8N_HMAC_SECRET: "hmac-del-transporte", CALENDLY_WEBHOOK_SECRET: "webhook-agenda-falso" }`; `SUPA` =
  `{ url: "https://pruebas.ejemplo.test", clave: "base-secreta-ejemplo" }`.
- `DEV` = la entrada `dev` de `replica/ambientes.json`, leída por la prueba; `D` = `DEV.direccion`, `M` = `DEV.marca`.
  `EMAIL` = `"replica-71@" + M`. `BASE` = `["--caso", "diagnostico-califica-agenda", "--etapa", "todo", "--ambiente",
  "dev"]`; `RETOMA` = `BASE` + `["--email", EMAIL]`. `reloj` = `{ ahora: () => Date.parse("2027-01-02T15:00:00Z") }`.
- **Red simulada** (registra método, URL, encabezados y cuerpo de cada pedido, en orden): `GET D/api/salud` → 200
  `{ ok: true, supabase: "ok" }`; `GET` a `https://pruebas.ejemplo.test/rest/v1/leads?…` que contiene
  `encodeURIComponent(DEV.centinela.email)` → 200 `[{ id: "00000000-0000-0000-0000-000000000001" }]`; cualquier otro
  `GET` a `…/rest/v1/leads?…` → 200 con las `FILAS_LEAD` del caso (`[]` si el caso no dice); `GET` a
  `https://pruebas.ejemplo.test/rest/v1/hubspot_espejo?…` → 200 con las `FILAS_ESPEJO` del caso (`[]` si no dice);
  `POST` a `https://pruebas.ejemplo.test/storage/v1/object/replica/…` → 200 `{ Key: "x" }`; todo lo demás se rechaza
  con `TypeError("red no simulada")`.
- `CONTACTO n (props)` = `{ id: n, cuerpo: { inputs: [{ idProperty: "email", id: EMAIL, properties: { email: EMAIL,
  ...props } }] } }`.
- **Seis etapas simuladas** (una por nombre de `ETAPAS`), cada una un módulo congelado de pasos `["revisar"]` cuyo
  `correr` guarda el `contexto` recibido, corre `contexto.paso("revisar", fn)` y devuelve `{ resultado: "ETAPA LISTA" }`;
  el cargador de prueba cuenta con qué nombres se llamó. Abridor y CDP simulados, los de `replica/integracion.test.mjs`.
- Durante todo el archivo, `globalThis.fetch` se cambia por una función que cuenta sus llamadas y lanza.

**Del cambio:**
- **C1** · Dado `BASE` + `["--email", "persona@otro.ejemplo.test"]` · Cuando se llama `correrReplica` · Entonces da
  `NO CORRIÓ` con `codigo: 1`, el resumen contiene `B-05`, el abridor tiene 0 llamadas, el cargador 0 llamadas y la red
  0 pedidos (tampoco la lectura del estado)
  · **Verifica:** `replica/reanudar.test.mjs` › «C1 · sin marca no abre el navegador»
- **C2** · Dado `FILAS_LEAD = [{ paso_embudo: "contacto", calificacion: "pendiente" }]` · Cuando se llama
  `leerEstadoLead({ supabase: SUPA, email: "Replica-71@" + M.toUpperCase(), fetchImpl })` · Entonces devuelve
  `{ ok: true, estado: { lead: { paso_embudo: "contacto", calificacion: "pendiente" }, cita: false, recordatorios: false } }`;
  la red recibió exactamente 1 pedido, `GET`, sin cuerpo, con `apikey: base-secreta-ejemplo`, a una URL que empieza con
  `https://pruebas.ejemplo.test/rest/v1/leads?`, contiene `paso_embudo`, `calificacion` y
  `"email=eq." + encodeURIComponent(EMAIL)` (el email en minúsculas); y con `FILAS_LEAD = []` devuelve `lead: null`
  · **Verifica:** `replica/reanudar.test.mjs` › «C2 · lee paso y calificación del lead con un solo GET»
- **C3** · Dado `FILAS_LEAD = [{ paso_embudo: "agendado", calificacion: "califica" }]` y `FILAS_ESPEJO = [CONTACTO 1
  ({ iapro_paso_embudo: "contacto" }), CONTACTO 2 ({ iapro_cita_estado: "agendada" })]` · Cuando se llama
  `leerEstadoLead` como en C2 · Entonces la red recibió 2 pedidos `GET` con `apikey: base-secreta-ejemplo`, el 2.º a una
  URL que empieza con `https://pruebas.ejemplo.test/rest/v1/hubspot_espejo?` y contiene `encodeURIComponent(EMAIL)`, y
  el estado es `{ lead: { paso_embudo: "agendado", calificacion: "califica" }, cita: true, recordatorios: false }`; en C2
  (lead en `contacto`) no hubo ningún pedido a `hubspot_espejo`
  · **Verifica:** `replica/reanudar.test.mjs` › «C3 · con el lead agendado lee su cita en el espejo»
- **C4** · Dado `resumirEspejo(filas, EMAIL)` con (a) `[CONTACTO 1 ({ iapro_cita_estado: "agendada" }), CONTACTO 2
  ({ iapro_cita_estado: "cancelada" })]`; (b) las mismas con los `id` cambiados (la `cancelada` con `id` 1 y la
  `agendada` con `id` 2); (c) `[CONTACTO 1 ({ iapro_cita_estado: "agendada", iapro_recordatorio_24h:
  "2027-01-03T12:00:00Z" })]`; (d) lo de (c) más `CONTACTO 2 ({ iapro_recordatorio_1h: "2027-01-04T11:00:00Z" })`; (e) lo
  de (d) con el `id` de las entradas cambiado a `"otra@" + M`; (f) lo de (d) con `iapro_recordatorio_1h: ""` · Cuando se
  llama · Entonces (a) `cita: false`; (b) `cita: true`; (c) `cita: true, recordatorios: false`; (d) `cita: true,
  recordatorios: true`; (e) `cita: false, recordatorios: false`; (f) `recordatorios: false`
  · **Verifica:** `replica/reanudar.test.mjs` › «C4 · la cita y los recordatorios salen del espejo de ese email»
- **C5** · Dado, por separado, la red que (a) responde 503 a la lectura de `leads` del lead; (b) lanza `TypeError` en
  ella; (c) responde 200 con `{ "no": "lista" }`; (d) responde 200 con dos filas · Cuando se llama `leerEstadoLead` y, con
  la misma red, `correrReplica` con `RETOMA` · Entonces `leerEstadoLead` devuelve `{ ok: false, causa }` en los cuatro;
  `correrReplica` da `NO CORRIÓ` con `codigo: 1`, el resumen contiene `reanudacion`, no contiene `base-secreta-ejemplo`
  ni `pruebas.ejemplo.test`, y el abridor y el cargador tienen 0 llamadas
  · **Verifica:** `replica/reanudar.test.mjs` › «C5 · si no se puede leer el estado, NO CORRIÓ antes del navegador»
- **C6** · Dado `planDeReanudacion({ estado, pedida: "todo", etapas: ETAPAS, correos: false })` · Cuando se llama con
  cada estado de la tabla del diseño §5.2 · Entonces devuelve `ok: true` y:
  (a) `lead: null` → `correr` `["entrada", "contacto", "preguntas", "cita", "recordatorios", "correos"]`, `saltadas` `[]`;
  (b) `contacto` / `pendiente` → `correr` `["entrada", "preguntas", "cita", "recordatorios", "correos"]`, `saltadas` con
  solo `contacto`;
  (c) `preguntas` / `no_es_para_ti` y (c') `preguntas` / `no_es_momento` → `correr` `["entrada", "preguntas"]`, `modo:
  "descarte"`, `saltadas` `contacto`, `cita`, `recordatorios` y `correos`;
  (d) `agenda` / `califica` → `correr` `["entrada", "cita", "recordatorios", "correos"]`, `saltadas` `contacto` y
  `preguntas`;
  (e) `agendado` / `califica` con `cita: true` → `correr` `["entrada", "recordatorios", "correos"]`;
  (f) `agendado` / `califica` con `cita: true, recordatorios: true` → `correr` `[]` y `saltadas` las seis; con
  `correos: true`, `correr` `["entrada", "correos"]`.
  En todos, `modo` es `"normal"` salvo (c) y (c'), y el `motivo` de cada saltada contiene el `paso_embudo` y la
  `calificacion` del estado
  · **Verifica:** `replica/reanudar.test.mjs` › «C6 · un plan por cada estado de la tabla»
- **C7** · Dado `pedida: "todo"` y los estados (a) `agenda` / `pendiente`; (b) `agendado` / `califica` con `cita: false`;
  (c) `preguntas` / `pendiente`; (d) `paso_embudo: "otro"`, `calificacion: "califica"`; (e) `{ paso_embudo: undefined,
  calificacion: undefined }` · Cuando se llama `planDeReanudacion` y, con la red que da ese estado, `correrReplica` con
  `RETOMA` · Entonces `planDeReanudacion` devuelve `ok: false` con una `causa` que contiene el `paso_embudo` y la
  `calificacion` leídos (en (a), `agenda` y `pendiente`); `correrReplica` da `NO CORRIÓ` con `codigo: 1`, el resumen
  contiene esa causa y `reanudacion`, el abridor tiene 0 llamadas y la red ningún `POST`
  · **Verifica:** `replica/reanudar.test.mjs` › «C7 · un estado fuera de la tabla termina en NO CORRIÓ nombrándolo»
- **C8** · Dado el estado `agenda` / `califica` y una sola etapa pedida: (a) `pedida: "contacto"`; (b) `pedida: "cita"`;
  (c) `pedida: "correos"`; y el estado `preguntas` / `no_es_para_ti` con (d) `pedida: "cita"` · Cuando se llama
  `planDeReanudacion` · Entonces (a) `ok: true`, `correr` `[]`, `saltadas` con solo `contacto`; (b) `correr` `["cita"]`;
  (c) `ok: false` con una causa que contiene `correos` y `cita`; (d) `ok: false` con una causa que contiene `cita` y
  `no_es_para_ti`
  · **Verifica:** `replica/reanudar.test.mjs` › «C8 · con una sola etapa no se adelanta ni repite»
- **C9** · Dado `RETOMA`, `FILAS_LEAD = [{ paso_embudo: "agenda", calificacion: "califica" }]` y las seis etapas
  simuladas · Cuando se llama `correrReplica` · Entonces da `ETAPA LISTA` con `codigo: 0`; el cargador se llamó
  exactamente con `entrada`, `cita`, `recordatorios` y `correos`, en ese orden; `correr` de `contacto` y de `preguntas`
  no se llamó; ningún pedido de la red es un `POST` a `D`; `cadena.notas` trae una línea que empieza con `etapa saltada
  contacto: ` y otra con `etapa saltada preguntas: `, y las dos contienen `agenda` y `califica`; cada etapa que corrió
  vio `contexto.reanudacion.estado.lead` igual a `{ paso_embudo: "agenda", calificacion: "califica" }` y
  `contexto.reanudacion.modo === "normal"`; y `cadena.fotos` es `["01-entrada-revisar", "02-cita-revisar",
  "03-recordatorios-revisar", "04-correos-revisar"]`
  · **Verifica:** `replica/reanudar.test.mjs` › «C9 · en agenda no reenvía contacto ni preguntas»
- **C10** · Dado `RETOMA`, `FILAS_LEAD = [{ paso_embudo: "preguntas", calificacion: "no_es_para_ti" }]` y las seis etapas
  simuladas · Cuando se llama `correrReplica` · Entonces da `ETAPA LISTA` con `codigo: 0`; el cargador se llamó
  exactamente con `entrada` y `preguntas`; `preguntas` vio `contexto.reanudacion.modo === "descarte"`; `cita`,
  `recordatorios` y `correos` no se cargaron y cada una tiene su línea `etapa saltada <etapa>: ` en `cadena.notas`, con
  `no_es_para_ti`; y ningún pedido de la red es un `POST` a `D`
  · **Verifica:** `replica/reanudar.test.mjs` › «C10 · descartado solo verifica la pantalla de descarte»
- **C11** · Dado `RETOMA`, `FILAS_LEAD = [{ paso_embudo: "agendado", calificacion: "califica" }]` y `FILAS_ESPEJO` con la
  cita `agendada` y los dos recordatorios no vacíos (las filas de C4 (d)) · Cuando se llama `correrReplica` con (a) el
  `ambientes.json` del repo (`dev.correos: false`) y (b) una copia con `dev.correos = true` · Entonces (a) da `ETAPA
  LISTA` con `codigo: 0`, el abridor y el cargador tienen 0 llamadas, la red ningún `POST`, y el resumen contiene
  `agendado`, `califica` y `correos`; (b) da `ETAPA LISTA` y el cargador se llamó exactamente con `entrada` y `correos`.
  Y con `FILAS_ESPEJO` solo con la cita (las filas de C4 (c)), el cargador se llama con `entrada`, `recordatorios` y
  `correos`
  · **Verifica:** `replica/reanudar.test.mjs` › «C11 · con la cita y los recordatorios hechos sigue a correos solo si está encendida»
- **C12** · Dado `RETOMA`, `FILAS_LEAD = [{ paso_embudo: "contacto", calificacion: "pendiente" }]` y una `preguntas`
  simulada de pasos `["llenar", "responder"]` cuyo `correr` hace `if (contexto.reanudacion.hecho("contacto"))
  contexto.saltar("llenar", "el contacto ya está guardado")` y después corre el paso `responder` · Cuando se llama
  `correrReplica` · Entonces `cadena.notas` contiene `paso saltado preguntas · llenar: el contacto ya está guardado`;
  ninguna foto de `cadena.fotos` contiene `preguntas-llenar` y una contiene `preguntas-responder`;
  `hecho("preguntas")`, `hecho("cita")` y `hecho("recordatorios")` dieron `false` dentro de esa etapa; y una
  `preguntas` que llama `hecho("otra")` deja `DETENIDO` con `codigo: 3` y un resumen que contiene `otra`
  · **Verifica:** `replica/reanudar.test.mjs` › «C12 · dentro de la etapa, un paso con su efecto presente se salta y se anota»
- **C13** · Dado `BASE` sin `--email` y las seis etapas simuladas · Cuando se llama `correrReplica` · Entonces da `ETAPA
  LISTA`; el cargador se llamó con los seis nombres de `ETAPAS` en su orden; ninguna etapa recibió la clave
  `reanudacion` en su `contexto` (`"reanudacion" in contexto` es `false`); y todo pedido de la red a
  `https://pruebas.ejemplo.test/rest/v1/leads?` contiene `encodeURIComponent(DEV.centinela.email)` (sin `--email` no hay
  lectura del estado) y ninguno va a `hubspot_espejo`
  · **Verifica:** `replica/reanudar.test.mjs` › «C13 · sin --email la cadena es la de siempre»
- **C14** · Dado los bloques de la tanda aplicados · Cuando se corre `pnpm replica:check` en la raíz · Entonces termina
  con código 0; su salida contiene «C9 · en agenda no reenvía contacto ni preguntas», «INT-1 · C3 · un email de otro
  dominio termina en NO CORRIÓ antes de abrir el navegador» e «INT-1 · C6 · una barrera que falla antes del primer POST
  deja NO CORRIÓ» (los de #162 siguen en verde con la red que responde `[]` al estado); y su línea de fallos dice 0
  (`# fail 0` o `ℹ fail 0`)
  · **Verifica:** `pnpm replica:check` y su salida

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno nuevo. La reanudación solo hace `GET` al Supabase de pruebas (`leads` y
  `hubspot_espejo`); no escribe en la base, en el orquestador ni en el CRM, y no pasa por la guardia porque no escribe
  (B-06 deja pasar las lecturas). Su efecto es el contrario: evita que una corrida retomada repita el `POST /api/lead`
  del contacto o de las preguntas, que en la base haría retroceder `paso_embudo` (el trigger de
  `supabase/migrations/20261128200000_leads.sql` anota cada cambio en `lead_eventos`). En `production` no se lee nada.
- **Riesgo de seguridad:** la clave viaja solo en `apikey` (C2, C3) y ninguna causa la nombra (C5). El email va en la
  consulta de lectura, como ya hace B-03 con la fila centinela: es un email del dominio de réplica, sin buzón (RN-30),
  no un dato personal; el de una persona real nunca llega aquí porque B-05 corta antes (C1).
- **Riesgo de que no sirva en `dev` real:** la app no recuerda en qué pantalla va la persona
  (`src/components/funnel/Funnel.tsx`, `useState`), así que en un navegador nuevo la etapa de partida solo llega a su
  pantalla pasando por las anteriores. Que lo haga sin repetir la escritura depende de cómo cada módulo real use
  `contexto.reanudacion` (§3 NO, P2). Esta spec deja la decisión, el plan y la cadena probados con etapas simuladas.
- **Nivel esperado de este bloque: medio**, por la regla `replica/**` de `factory.config.json` (`riesgo.reglas_proyecto`,
  medio, `excepto_tests: true`): lo suben `replica/reanudar.mjs`, `replica/runner.mjs` y `replica/etapas.mjs`; las
  pruebas no cuentan. Lo subiría a alto tocar `replica/Dockerfile`, `src/`, `supabase/migrations/`,
  `factory.config.json` o un `package.json`, que esta spec excluye. El nivel de la tanda lo fija el bloque que más sube.
- **Carril:** `sin-ui` previsible (código sin pantalla de la app, skill `stack-app`); lo calcula `alcance.mjs`.
- **S1** · «Motivo de descarte» = `calificacion` `no_es_para_ti` o `no_es_momento` con `paso_embudo = preguntas` · fuente:
  `src/lib/calificacion.ts` («quien es descartado se queda en "preguntas"») y `CALIFICACIONES` de `src/lib/lead.ts`.
- **S2** · La etapa `entrada` corre al retomar cuando fue pedida y queda otra etapa por correr, aunque la tabla del diseño
  diga «empieza por la etapa de contacto»: `entrada` no escribe en Supabase ni en el espejo (Spec RF-75), así que no
  repite ningún efecto (RF-71), y es la que abre la ruta de la oferta en el navegador nuevo. Así además siguen iguales
  «INT-1 · C3» (b) y «INT-1 · C6» (c) de #162, que retoman y esperan que `entrada` corra · fuente: Spec RF-71 y RF-75;
  `replica/integracion.test.mjs`. Ver P1.
- **S3** · Un estado que la tabla no nombra (p. ej. `agenda` / `pendiente`, o `agendado` sin cita en el espejo) termina en
  `NO CORRIÓ` antes del navegador y no en seguir por la etapa más parecida · fuente: Spec RF-74 («barreras … que fallan
  cerradas») y RNF-09 (falla cerrada); B-08 ya rechaza escribir con un estado que la etapa no acepta.
- **S4** · «Recordatorios ya marcados» = las dos marcas, `iapro_recordatorio_24h` e `iapro_recordatorio_1h`, no vacías en
  el espejo; con una sola se sigue por `recordatorios`, donde la etapa salta el paso del que ya está (RF-71, «dentro de
  cada etapa») · fuente: Spec RF-78 («las `iapro_cita_*` del espejo con las dos marcas de recordatorio») y RF-79 (la
  etapa prueba los dos recordatorios). «Con cita en el espejo» = la última `iapro_cita_estado` vale `agendada` (una
  cancelada no cuenta) · fuente: Spec RF-78 y skill `plataforma-datos` (valores `agendada` · `cancelada`).
- **S5** · Si el bloque 1 (RF-70) deja en `replica/relectura.mjs` una lectura `GET` de `leads` o de `hubspot_espejo`,
  `leerEstadoLead` la reutiliza sin cambiarla (FA-125); si no, hace sus propios `GET` con la forma de C2 y C3 · fuente:
  `00-recepcion.md` (bloque 1 = relectura contra el Supabase de pruebas y el espejo, base).
- **S6** · La etapa de correos está «encendida» solo con `correos === true` en el perfil de `dev` · fuente: diseño §4.1
  (atributo `correos`, D10) y `replica/ambientes.json` (`dev.correos: false`).
- **S7** · Con una sola `--etapa` anterior a la de partida, se salta y la corrida da `ETAPA LISTA` sin abrir el navegador
  (no repite efectos); con una posterior, `NO CORRIÓ` (la etapa pedida todavía no corresponde y B-08 la frenaría después
  de abrir el navegador) · fuente: Spec RF-71 («se sigue por la etapa que corresponde, sin repetir efectos») y RF-74
  (B-08). C8.
- **S8** · `correr` (RF-67, sin guardia ni red) no reanuda: sus pruebas llaman sin `env` ni Supabase · fuente:
  `01-spec-INT-1.md` de #162, S2.
- **S9** · Los comandos de C14 no se corrieron al escribir esta spec (esta sesión no tiene terminal y los módulos de la
  tanda no existen todavía). Los corre el auditor sobre la tanda completa.

## 7. Preguntas abiertas
- P1 · ¿Al retomar, la etapa `entrada` corre antes de la etapa de partida (S2), o la corrida parte literalmente en la
  etapa de la tabla del diseño §5.2 («empieza por la etapa de contacto»)? · **Bloquea:** no · **Se resuelve con:**
  Spec RF-75 (`entrada` no escribe) y RF-71 («sin repetir efectos»); si el responsable prefiere la lectura literal, cambian
  C6, C9 a C11 y la red de #162 en `replica/integracion.test.mjs`.
- P2 · Los módulos reales de etapa (`contacto` y `preguntas` de esta tanda, `cita`, `recordatorios` y `correos` de #164)
  tienen que usar `contexto.reanudacion.hecho` para pasar por las pantallas anteriores sin que salga otra vez su
  `POST /api/lead` (la app lo manda sola al pulsar Continuar o la última respuesta, `Funnel.tsx`) y, en `descarte`, para
  mirar la pantalla de descarte sin volver a responder. ¿Lo fijan las specs de RF-76 y RF-77 de esta tanda y lo junta
  INT-1? · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-76.md`, `01-spec-RF-77.md` y `01-spec-INT-1.md` de esta
  tanda (aún no escritas) y la spec de #164.

## 8. Fuera de la Spec
- El formato exacto de las líneas `etapa saltada <etapa>: <motivo>` y el nombre de las funciones (`leerEstadoLead`,
  `resumirEspejo`, `planDeReanudacion`, `reanudacion.hecho`): técnicos, fijados aquí para que el probador escriba antes
  que el constructor. Cómo se lee cada línea en el resumen legible es de RF-72.
- La forma exacta del filtro de PostgREST sobre `hubspot_espejo` (por ejemplo sobre `cuerpo->inputs`): la decide el
  constructor; C3 solo fija el método, el prefijo, el email codificado y el encabezado.

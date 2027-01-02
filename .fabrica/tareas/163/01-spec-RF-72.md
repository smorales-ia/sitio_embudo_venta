# Spec · tarea 163 · bloque 6 · RF-72 · resumen legible y fila de datos de la corrida

Estado: LISTA

- **Interfaz:** APP (transversal a la réplica, `replica/`) · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #163
  (tanda C, bloque 6 «reanudación y resumen», junto con RF-71)

## 1. Objetivo
Hoy el resumen de una corrida es la línea `RESULTADO: …` más la etapa, el paso y la causa, y no queda ningún registro de
la corrida en el Supabase de pruebas. Con este bloque, el resumen trae siempre las siete secciones fijas de la Spec, en
español de Chile, con toda hora en hora de Chile y su marca, y con «Cómo seguir» al final, que en un `DETENIDO` da el
comando exacto para retomar ese mismo lead. Además, una corrida que abrió el navegador deja su fila en
`replica_corridas` con el resultado por etapa, el commit de `dev` probado, los hallazgos y las excepciones declaradas.
Lo leen Sergio y la sesión asistida, y la fila la usará el decisor de la tanda E.

## 2. Contexto (fuentes)
- **Spec §7.2 RF-72** (por el mapa, línea 446, sin ⚠): las secciones fijas «Qué pasó», «Acciones fuera de la
  pantalla», «Valores distintos de la ficha», «Textos distintos de la ficha», «Eventos del Pixel», «Diferencias que se
  esperan» y «Cómo seguir», en español de Chile y con toda hora en hora de Chile y su marca; la fila de
  `replica_corridas` guarda el resultado por etapa, el commit de `dev` probado, los hallazgos y las excepciones
  declaradas. Pruebas que nombra: `replica/resumen.test.mjs` («trae las siete secciones», «un DETENIDO explica cómo
  retomar ese mismo lead sin crear otro», «toda hora lleva “(hora de Chile)”»).
- **Spec §7.9 RN-31** (línea 511): las acciones fuera de la pantalla se declaran una por una, con método y ruta, en la
  sección «Acciones fuera de la pantalla»; prueba `replica/resumen.test.mjs` («la sección lista cada acción fuera de
  pantalla con su método y su ruta»). **Spec §7.1** (fila «Todo pasa por la pantalla»: esas rutas son las únicas
  excepciones «y se declaran una por una en cada corrida»).
- **Spec §4 RNF-12** (línea 251): «la primera línea dice el resultado, la última sección dice qué hacer, en español de
  Chile y con la hora de Chile marcada».
- **Spec §7.2 RF-67** (primera línea `RESULTADO: ` y ninguna otra; `DETENIDO` = ya escribió un lead; `NO CORRIÓ` = no
  escribió nada; tope de 20 minutos), **RF-73** (ningún secreto en el resumen ni en `replica_corridas`: `[oculto]`),
  **RF-74** (barreras antes de cada escritura; después de una falla, ninguna escritura más), **RF-92** (`GET /api/salud`
  trae `commit`, ya construido: `src/lib/supabase.ts`, `estadoSalud`). **Spec §7.9 RN-28** (solo el Supabase de
  pruebas), **RN-30** (marca del runner), **RN-32** (navegador y Supabase simulados en las pruebas), **RN-35** (la lista
  de diferencias esperadas vive en el README del kit y es cerrada).
- **Diseño** `docs/replica-autonoma/01-diseno-construccion.md`: §16.1 (ejemplo de resumen: cabecera «Caso … · etapa … ·
  30-12-2026 11:40 (hora de Chile) · dev, commit …» y las siete secciones), §6 (contrato de cada etapa:
  `fuera_de_pantalla [{ metodo, ruta }]`, `diferencias [{ campo, esperado, guardado }]`, `textos_distintos`,
  `pixel [{ evento, intentado }]`, `notas`), §6.2 (las acciones fuera de pantalla), §5.3 (`DETENIDO` «se retoma el mismo
  lead, por su email»), §12.1 («Retomar una corrida detenida: igual, agregando `--email <el del resumen>`»), §11.3
  (escritura en el Supabase de pruebas: solo `replica_*` y el bucket), §8.1 (el decisor leerá las filas de
  `replica_corridas` con su commit, caso, estado y fecha). Manda la Spec.
- **Lo que otras specs de esta tanda dejan a RF-72** (Grep `→ #163` y «RF-72»): `01-spec-RF-70.md` §3 NO («Mostrar las
  diferencias y los textos distintos en el resumen … o guardarlos en `replica_corridas` (→ #163 · bloque 6 · Spec §7.2
  RF-72)»); `01-spec-RF-71.md` §3 NO y §8 («el resumen con sus siete secciones y la fila de `replica_corridas`, incluido
  “un DETENIDO explica cómo retomar ese mismo lead”»; «cómo se lee cada línea en el resumen legible es de RF-72»);
  `01-spec-RF-75.md`, `01-spec-RF-76.md` y `01-spec-RF-77.md` §3 NO (el resumen y la fila). Todo está en el SÍ.
- **Skills:** `plataforma-datos` (la clave del Supabase de pruebas solo en `apikey`; `fetch` simulado siempre; ningún
  dato personal en un log), `reglas-proyecto` §Ley 21.719 y §Textos y tono (español simple, tuteo, sin exclamaciones),
  `stack-app` (fila «Réplica autónoma»: `replica/` no importa la app). `CLAUDE.md`, innegociables 2 y 3.
- **Issue #163** (`issue.md:16`): «Toda hora del resumen va en hora de Chile y lo dice. Navegador y Supabase simulados;
  cero red». Su sección «Respuestas» está vacía.
- **Premisa medida** (FA-48, 2-ene-2027, con Read y Glob):
  - `replica/resumen.mjs` y `replica/resumen.test.mjs` no existen. `replica/resultado.mjs` (`armarResumen`) arma solo la
    línea `RESULTADO: <resultado>` y las líneas que recibe; `replica/runner.mjs` le pasa `Etapa:`, `Paso:`, `Causa:` o
    `Etapas que terminaron: …` (`lineasDeCadena`, `antesDelNavegador`). Nada escribe en `replica_corridas`.
  - `supabase/replica/20270101120000_replica.sql` ya trae `replica_corridas` con `id`, `creado_en` (default `now()`),
    `commit`, `caso`, `estado`, `etapas` (jsonb), `hallazgos` (jsonb) y `excepciones` (jsonb), con `insert` para
    `service_role`: no hace falta ninguna columna.
  - La guardia ya deja escribir en `/rest/v1/replica_…` del Supabase de pruebas (`replica/barreras.mjs`, B-06,
    `RUTAS_MEMORIA`) y B-08 deja pasar lo que va `desde: "supabase"`; esa escritura no enciende la marca del lead
    (`esEscrituraDelLead`). B-10 solo rechaza `DELETE`.
  - `correrCadena` (`replica/etapas.mjs`) guarda en `porEtapa` lo que devolvió cada etapa (`{ ...propio, etapa }`), así
    que sus `fuera_de_pantalla`, `diferencias`, `textos_distintos` y `pixel` llegan al runner; RF-70 les suma los de la
    relectura. `cargarKit` (`replica/kit.mjs`) devuelve el texto del `README.md` del kit, con `## Diferencias esperadas`.
  - `replica/integracion.test.mjs` de #162 cuenta pedidos exactos (INT-1 · C9: `m.red.pedidos.length === 23`) y exige
    ningún `POST` tras una falla de la guardia (C5, C6); `01-spec-RF-71.md` C7 y C11 (a) exigen «la red ningún `POST`»
    cuando la corrida termina antes de abrir el navegador. Por eso la fila solo se escribe cuando `registrar` está
    encendido (lo enciende `principal`, la línea de comandos) y el navegador se abrió (S1, S2).
  - `replica/limpiador.test.mjs` › «C17 · principal protege la consola y la red de la corrida» fija que `principal`
    escribe tal cual el resumen que le devuelve `correrImpl`.

## 3. Alcance
**SÍ**
- **Módulo** `replica/resumen.mjs` (solo módulos `node:` y rutas `./`), que exporta:
  - `SECCIONES`: la lista congelada de los siete títulos de la Spec, en el orden de §2.
  - `horaDeChile(ms)`: `"DD-MM-AAAA HH:MM (hora de Chile)"` del instante `ms` en `America/Santiago`, con su horario de
    verano.
  - `seccionesDelResumen({ resultado, argv, caso, etapa, ambiente, email, dominio, inicio, commit, cadena, lineas,
    readme, fila })`: las líneas que van después de `RESULTADO: …` (el runner se las pasa a `salidaDe`). Son, en orden:
    la cabecera, y cada título de `SECCIONES` en una línea sola seguido de sus líneas. Lo que va en cada una:
    - **Cabecera:** `Caso «<caso>» · etapa «<etapa>»` + (con email: ` · lead <email mostrado>`) + ` · <horaDeChile(inicio)>
      · <ambiente>, commit <commit>.`; lo que falte dice `sin dato` y el commit que no se leyó, `desconocido`.
    - **Email mostrado:** el email tal cual si termina en `@<dominio>` (el dominio de réplica, `marca` del perfil; sin
      distinguir mayúsculas); si no, o sin dominio, el texto `[email fuera del dominio de réplica]`. Vale para la
      cabecera y para «Cómo seguir».
    - **«Qué pasó»:** primero las `lineas` recibidas (hoy `Etapa:`, `Paso:`, `Causa:` o `Etapas que terminaron: …`, sin
      cambiarlas); después una línea por entrada de `cadena.porEtapa`, `- <etapa>: <resultado>` y, si no es
      `ETAPA LISTA`, ` en el paso <paso>: <causa>`; después `- <nota>` por cada `cadena.notas`; y al final, si se intentó
      guardar la fila, `- La fila de la corrida quedó guardada en replica_corridas.` o
      `- La fila de la corrida no se guardó: <motivo>.`
    - **«Acciones fuera de la pantalla»:** `- <METODO> <ruta> · etapa <etapa>` por cada par método y ruta distinto de los
      `fuera_de_pantalla` de cada etapa, en orden de aparición (un par repetido en la misma etapa sale una vez); sin
      ninguna, `- Ninguna.`
    - **«Valores distintos de la ficha»:** `- <etapa> · <campo>: la ficha dice <E> y quedó <G>` por cada `diferencias`
      de cada etapa; con `ausente: true`, `… la ficha dice <E> y no está`. Cada valor se muestra así: un texto con forma
      de fecha y hora ISO 8601 con zona (`Z` o `±HH:MM`) → `horaDeChile`; `""` → `«» (vacío)`; otro texto → `«<texto>»`;
      `null` → `null`; número o booleano → tal cual; objeto o lista → su JSON. Sin ninguna, `- Ninguno.`
    - **«Textos distintos de la ficha»:** por cada `textos_distintos` de cada etapa, `- <etapa> · pantalla <pantalla> ·
      <clave>: ` + `se esperaba «<esperado>» y no aparece` (`visto` nulo) o `se esperaba «<esperado>» y se vio
      «<visto>»`; con `categoria: "dato de la ficha"`, `la clave no lleva a un texto de src/content (dato de la ficha)`.
      Sin ninguno, `- Ninguno.`
    - **«Eventos del Pixel»:** por cada `pixel` de cada etapa, `- <evento>: intentado` o `- <evento>: no intentado`;
      con `evento` nulo, `carga del script del Pixel` en su lugar. Sin ninguno, `- Ninguno.`
    - **«Diferencias que se esperan»:** `- <primera celda>` por cada fila de la tabla que sigue a `## Diferencias
      esperadas` en `readme` (sin la fila de títulos ni la de guiones), en su orden; sin `readme`,
      `- Ninguna: el kit del caso no se pudo leer.`; con la tabla vacía, `- Ninguna.`
    - **«Cómo seguir»** (la última sección; ningún título después): con `ETAPA LISTA`, `Nada: la corrida quedó lista.` y,
      si las diferencias y los textos distintos suman N > 0, `Hay N diferencias con la ficha para revisar.`; con
      `DETENIDO`, `Ya quedó escrito un lead. Corrige la causa y retoma ese mismo lead, sin crear otro:` y la línea
      `node replica/runner.mjs <argv sin --email ni su valor> --email <email mostrado>` (sin email, en su lugar
      `Ya quedó escrito un lead, pero la corrida no alcanzó a informar su email: búscalo en leads del Supabase de
      pruebas antes de volver a lanzar.`); con `NO CORRIÓ`, `No quedó nada escrito. Corrige la causa y vuelve a lanzar la
      corrida:` y `node replica/runner.mjs <argv tal cual, con el email mostrado en vez del valor de --email>`.
    Una `cadena` nula o una etapa sin esas listas cuentan como listas vacías; una lista que no es lista se ignora.
  - `filaDeCorrida({ caso, commit, resultado, cadena })`: el objeto con exactamente `commit`, `caso`, `estado`
    (= `resultado`), `etapas` (`[{ etapa, resultado }]` por `porEtapa`, más `paso` y `causa` si la entrada los trae),
    `hallazgos` (por etapa en orden de `porEtapa`: `{ tipo: "valor", etapa, ...diferencia }` de cada `diferencias` y
    después `{ tipo: "texto", etapa, ...texto }` de cada `textos_distintos`, con sus valores sin convertir) y
    `excepciones` (`[{ etapa, metodo, ruta }]`, los mismos pares de la sección «Acciones fuera de la pantalla»).
  - `guardarCorrida({ supabase, fila, fetchImpl, autorizar })`: pide permiso con `autorizar({ metodo: "POST", url,
    desde: "supabase" })` y, si lo da, hace un `POST` a `<supabase.url sin "/" final>/rest/v1/replica_corridas` con los
    encabezados `apikey` = `supabase.clave`, `Content-Type: application/json` y `Prefer: return=minimal`, y el cuerpo
    `JSON.stringify(fila)`. Nunca lanza ni reintenta: `{ ok: true }` con respuesta 2xx, o `{ ok: false, motivo }`
    (`la guardia no autorizó guardarla`, `respuesta <código>`, `sin red` o lo que falte), sin la clave ni la dirección.
- **El runner** (`replica/runner.mjs`):
  - `correrReplica`: **toda** salida suya (antes del navegador, al terminar la cadena y en el `catch` final) lleva las
    líneas de `seccionesDelResumen`, con `inicio` = `reloj.ahora()` al empezar, `dominio` = la `marca` del perfil del
    ambiente, el `readme` del kit si se cargó y la `cadena` si corrió. Después de pasar `guardia.arrancar`, deja
    `marca.email` (la marca «ya escribió» de `crearMarca`) con el email de la corrida.
  - `correrReplica` acepta `registrar` (por omisión `false`). Con `registrar: true` y **solo si abrió el navegador**,
    después de cerrar la pestaña: lee `GET <dirección del perfil>/api/salud` con el `fetch` protegido (commit = su campo
    `commit` si es un texto no vacío; si no, o si falla, `desconocido`), arma la fila con `filaDeCorrida`, la pasa por
    `limpiador.limpiarValor` y la guarda con `guardarCorrida` (el `fetch` protegido y `autorizar` = la guardia de la
    corrida, `guardia.antesDeEscribir`). Guardarla o no **no cambia** el resultado ni el código: solo agrega su línea en
    «Qué pasó».
  - `principal`: llama a `correrImpl` con `registrar: true`; el resumen que arma ella misma (el del tope de 20 minutos y
    el de su `catch`) también lleva las siete secciones, con el email de `marca.email`, `dominio` = la `marca` del
    perfil `dev` de `replica/ambientes.json` e `inicio` = la hora a la que arrancó (`reloj` inyectable, por omisión
    `Date.now()`).
- `replica/resumen.test.mjs` (`node:test`, `node:assert/strict`) con red, CDP, abridor y cargador simulados y datos
  inventados, que entra en `pnpm replica:check` por su patrón.

**NO**
- Cambiar `correr` (RF-67, la corrida sin guardia que no usa la línea de comandos): su resumen queda como hoy.
- Cambiar la primera línea `RESULTADO: <resultado>` o `replica/resultado.mjs`; cambiar las líneas `Etapa:`, `Paso:`,
  `Causa:` que ya arma el runner (las citan las pruebas de #162 y de esta tanda).
- Clasificar los hallazgos en sus categorías y estados y compararlos con los diez controles, incluidas las excepciones
  del kit de §9.2 del diseño (→ #165 · Spec §7.6 RF-86 y RF-87; su issue los pide:
  `docs/replica-autonoma/02-plan-construccion-tandas.md:261`, «4 comparación con los diez controles … 5 clasificación
  de hallazgos»). Aquí un hallazgo es cada diferencia y cada texto distinto, sin categoría nueva.
- Leer filas de `replica_corridas`, contar corridas del día o decidir si correr (→ #165 · Spec §7.5 RF-84;
  `02-plan-construccion-tandas.md:262`, «el recolector solo lee … las últimas filas de replica_corridas»), y borrar sus
  filas a los 90 días (→ #165 · Spec §7.5 RF-85; `02-plan-construccion-tandas.md:261`, «3 limpieza programada»).
- Decidir por qué etapa seguir al retomar y leer el estado del lead (es RF-71, la otra spec de este bloque).
- Cambiar `replica/barreras.mjs`, `replica/etapas.mjs`, `replica/navegador.mjs`, `replica/kit.mjs`,
  `replica/evidencia.mjs`, `replica/limpiador.mjs`, el kit, `replica/ambientes.json`, `replica/Dockerfile`,
  `supabase/` (la tabla ya tiene sus columnas), `src/`, la Spec, `factory.config.json` o cualquier `package.json`.
  Ninguna dependencia nueva. Ningún `PATCH`, `DELETE` ni reintento hacia `replica_corridas`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `replica/resumen.mjs` | crear | `SECCIONES`, `horaDeChile`, `seccionesDelResumen`, `filaDeCorrida`, `guardarCorrida` |
| `replica/resumen.test.mjs` | crear | C1 a C16, con red, CDP, abridor y cargador simulados |
| `replica/runner.mjs` | modificar | `correrReplica`: secciones en toda salida, `marca.email`, opción `registrar` (commit y fila); `principal`: `registrar: true` y secciones en el resumen del tope y del `catch` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 163`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 (de los bloques de la tanda) y de la carpeta de la tarea · CE2 ninguna línea
agregada con un secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de todos los casos** (inventados), como en `replica/integracion.test.mjs` de #162:
- `ENV_DEV` = `{ SUPABASE_URL: "https://pruebas.ejemplo.test", SUPABASE_SECRET_KEY: "base-secreta-ejemplo",
  N8N_HMAC_SECRET: "hmac-del-transporte", CALENDLY_WEBHOOK_SECRET: "webhook-agenda-falso" }`. `DEV` = la entrada `dev`
  de `replica/ambientes.json`, leída por la prueba; `D` = `DEV.direccion`, `M` = `DEV.marca`.
- `BASE` = `["--caso", "diagnostico-califica-agenda", "--etapa", "todo", "--ambiente", "dev"]`; `reloj` =
  `{ ahora: () => Date.parse("2027-01-02T15:00:00Z") }`; `EMAIL_CORRIDA` = `"diagnostico-califica-agenda-20270102-1200@"
  + M` (el que arma el runner con ese reloj); `HORA` = `"02-01-2027 12:00 (hora de Chile)"`.
- **Red simulada** (registra método, URL, encabezados y cuerpo de cada pedido, en orden): `GET D/api/salud` → 200
  `{ ok: true, supabase: "ok", commit: "0b078a2" }` (o 503 desde que el caso lo pide); `GET` a
  `https://pruebas.ejemplo.test/rest/v1/leads?…` → 200 `[{ id: "00000000-0000-0000-0000-000000000001" }]`; `POST` a
  `https://pruebas.ejemplo.test/storage/v1/object/replica/…` → 200 `{ Key: "x" }`; `POST` a
  `https://pruebas.ejemplo.test/rest/v1/replica_corridas` → 201 sin cuerpo (o el código que el caso diga); todo lo demás
  se rechaza con `TypeError("red no simulada")`. Abridor y CDP simulados, los de `replica/integracion.test.mjs`.
- **`ETAPAS_C`**, seis módulos congelados que corren su primer paso con `contexto.paso(<paso>, async () => {})` y
  devuelven `{ resultado: "ETAPA LISTA", ...lo suyo }`:
  - `entrada` (pasos `["abrir"]`): `textos_distintos: [T1, T2]`, `pixel: [{ evento: null, intentado: true }, { evento:
    "PageView", intentado: true }]`, con `T1` = `{ categoria: "texto", pantalla: "entrada", clave:
    "src/content/landing.ts#encabezado.titular", esperado: "Titular de ejemplo", visto: null }` y `T2` = `{ categoria:
    "dato de la ficha", pantalla: "entrada", clave: "src/content/landing.ts#encabezado.noExiste", esperado: null, visto:
    null }`;
  - `contacto` (`["revisar"]`): `diferencias: [V1, V2, V3, V4]`, con `V1` = `{ campo: "leads.empresa", esperado: "Réplica
    SpA", guardado: "Réplica SpA " }`, `V2` = `{ campo: "leads.telefono", esperado: null, guardado: "" }`, `V3` =
    `{ campo: "leads.privacidad_aceptada_en", esperado: null, guardado: "2027-01-02T15:01:30Z" }`, `V4` = `{ campo:
    "espejo.iapro_utm_source", esperado: "ig_bio", guardado: null, ausente: true }`;
  - `preguntas` (`["revisar"]`): nada más;
  - `cita` (`["revisar"]`): `fuera_de_pantalla: [{ metodo: "POST", ruta: "/api/calendly" }, { metodo: "POST", ruta:
    "/api/calendly" }]`, `pixel: [{ evento: "Schedule", intentado: true }]`;
  - `recordatorios` (`["revisar"]`): `fuera_de_pantalla: [{ metodo: "GET", ruta: "/api/recordatorios/pendientes" },
    { metodo: "POST", ruta: "/api/recordatorios/enviado" }]`;
  - `correos` (`["revisar", "enviar"]`): corre `revisar`, llama `contexto.saltar("enviar", "la Spec §2.7 todavía no está
    en dev")` y devuelve `pixel: [{ evento: "Lead", intentado: false }]`.
- **`DETENIDA`**: `entrada` simulada de pasos `["abrir"]` y `contacto` de pasos `["enviar"]` cuyo `enviar` hace
  `await contexto.antesDeEscribir(ESCRITURA_LEAD())` (la de `replica/integracion.test.mjs`) y después lanza
  `new Error("se cayó la pantalla")`.
- `seccion(resumen, titulo)` = las líneas que siguen a la línea igual a `titulo` hasta la próxima línea igual a un
  título de `SECCIONES` (o hasta el final).
- Durante todo el archivo, `globalThis.fetch` se cambia por una función que cuenta sus llamadas y lanza; al final,
  sus llamadas son 0.

**Del cambio:**
- **C1** · Dado `correrReplica` con `reloj` y, por separado, (a) `BASE` con `ETAPAS_C`; (b) `["--caso"]`; (c) `BASE` +
  `["--email", "persona@otro.ejemplo.test"]`; (d) `BASE` con `DETENIDA` · Cuando se llama · Entonces (a) da `ETAPA
  LISTA`, (b) y (c) `NO CORRIÓ`, (d) `DETENIDO`; en los cuatro la primera línea empieza con `RESULTADO: ` y es la única
  así, cada título de `SECCIONES` aparece exactamente una vez como línea sola y en el orden de la Spec, ninguna línea
  después de «Cómo seguir» es un título, y `SECCIONES` es exactamente `["Qué pasó", "Acciones fuera de la pantalla",
  "Valores distintos de la ficha", "Textos distintos de la ficha", "Eventos del Pixel", "Diferencias que se esperan",
  "Cómo seguir"]`
  · **Verifica:** `replica/resumen.test.mjs` › «C1 · trae las siete secciones»
- **C2** · Dado (a) de C1 · Cuando se lee la segunda línea del resumen · Entonces es exactamente `Caso
  «diagnostico-califica-agenda» · etapa «todo» · lead ` + `EMAIL_CORRIDA` + ` · ` + `HORA` + ` · dev, commit
  desconocido.`; en (b) es `Caso «sin dato» · etapa «sin dato» · ` + `HORA` + ` · sin dato, commit desconocido.`; y en
  (c) contiene `lead [email fuera del dominio de réplica]` y el resumen entero no contiene `persona@otro.ejemplo.test`
  · **Verifica:** `replica/resumen.test.mjs` › «C2 · la cabecera nombra caso, etapa, lead, hora y commit sin un email ajeno»
- **C3** · Dado (a) y (d) de C1 · Cuando se lee `seccion(resumen, "Qué pasó")` · Entonces en (a) contiene
  `Etapas que terminaron: entrada, contacto, preguntas, cita, recordatorios, correos`, las seis líneas `- <etapa>: ETAPA
  LISTA` en el orden de `ETAPAS` y la línea `- paso saltado correos · enviar: la Spec §2.7 todavía no está en dev`; en
  (d) contiene `Etapa: contacto`, `Paso: enviar`, `- entrada: ETAPA LISTA` y una línea que empieza con `- contacto:
  DETENIDO en el paso enviar: ` y contiene `se cayó la pantalla`; y en ninguno hay una línea que empiece con
  `- La fila de la corrida` (sin `registrar`)
  · **Verifica:** `replica/resumen.test.mjs` › «C3 · qué pasó trae la causa, cada etapa y sus notas»
- **C4** · Dado (a) de C1 y, aparte, `BASE` con seis etapas simuladas que solo devuelven `{ resultado: "ETAPA LISTA" }` ·
  Cuando se lee `seccion(resumen, "Acciones fuera de la pantalla")` · Entonces en (a) es exactamente `["- POST
  /api/calendly · etapa cita", "- GET /api/recordatorios/pendientes · etapa recordatorios", "- POST
  /api/recordatorios/enviado · etapa recordatorios"]` y en la otra, exactamente `["- Ninguna."]`
  · **Verifica:** `replica/resumen.test.mjs` › «C4 · la sección lista cada acción fuera de pantalla con su método y su ruta»
- **C5** · Dado (a) de C1 y la corrida de C4 sin datos · Cuando se lee `seccion(resumen, "Valores distintos de la
  ficha")` · Entonces en (a) es exactamente `["- contacto · leads.empresa: la ficha dice «Réplica SpA» y quedó «Réplica
  SpA »", "- contacto · leads.telefono: la ficha dice null y quedó «» (vacío)", "- contacto ·
  leads.privacidad_aceptada_en: la ficha dice null y quedó 02-01-2027 12:01 (hora de Chile)", "- contacto ·
  espejo.iapro_utm_source: la ficha dice «ig_bio» y no está"]`, y sin datos `["- Ninguno."]`
  · **Verifica:** `replica/resumen.test.mjs` › «C5 · los valores distintos distinguen null, vacío y ausente»
- **C6** · Dado (a) de C1 y la corrida de C4 sin datos · Cuando se leen `seccion(resumen, "Textos distintos de la
  ficha")` y `seccion(resumen, "Eventos del Pixel")` · Entonces los textos son exactamente `["- entrada · pantalla
  entrada · src/content/landing.ts#encabezado.titular: se esperaba «Titular de ejemplo» y no aparece", "- entrada ·
  pantalla entrada · src/content/landing.ts#encabezado.noExiste: la clave no lleva a un texto de src/content (dato de la
  ficha)"]` y los eventos `["- carga del script del Pixel: intentado", "- PageView: intentado", "- Schedule:
  intentado", "- Lead: no intentado"]`; sin datos, `["- Ninguno."]` en las dos; y `seccionesDelResumen` con un texto
  distinto `{ categoria: "texto", pantalla: "gracias", clave: "k", esperado: "A", visto: "B" }` en la etapa `preguntas`
  da la línea `- preguntas · pantalla gracias · k: se esperaba «A» y se vio «B»`
  · **Verifica:** `replica/resumen.test.mjs` › «C6 · textos distintos y eventos del Pixel, uno por línea»
- **C7** · Dado (a) de C1 y, aparte, `BASE` con `--caso` `caso-que-no-existe` · Cuando se lee `seccion(resumen,
  "Diferencias que se esperan")` · Entonces en (a) es `"- " + <primera celda>` de cada fila de la tabla que sigue a
  `## Diferencias esperadas` en `replica/casos/diagnostico-califica-agenda/kit/README.md` (leída por la prueba), en su
  orden: 6 líneas, la primera contiene `guardadoEnHubSpot` y la última `La etapa de correos se omite`; y con el caso sin
  kit (`NO CORRIÓ`) es exactamente `["- Ninguna: el kit del caso no se pudo leer."]`
  · **Verifica:** `replica/resumen.test.mjs` › «C7 · las diferencias que se esperan salen del README del kit»
- **C8** · Dado (d) de C1 con una `marca` de `crearMarca()` y, aparte, `DETENIDA` con `BASE` + `["--email", "retoma-72@"
  + M]` · Cuando se lee `seccion(resumen, "Cómo seguir")` · Entonces en (d) es exactamente `["Ya quedó escrito un lead.
  Corrige la causa y retoma ese mismo lead, sin crear otro:", "node replica/runner.mjs --caso
  diagnostico-califica-agenda --etapa todo --ambiente dev --email " + EMAIL_CORRIDA]` y `marca.email === EMAIL_CORRIDA`;
  en la otra, la segunda línea termina en `--email retoma-72@` + `M` y contiene `--email` una sola vez
  · **Verifica:** `replica/resumen.test.mjs` › «C8 · un DETENIDO explica cómo retomar ese mismo lead sin crear otro»
- **C9** · Dado (a), (b) y (c) de C1 y la corrida de C4 sin datos · Cuando se lee `seccion(resumen, "Cómo seguir")` ·
  Entonces (a) es exactamente `["Nada: la corrida quedó lista.", "Hay 6 diferencias con la ficha para revisar."]`; sin
  datos, `["Nada: la corrida quedó lista."]`; (b) es `["No quedó nada escrito. Corrige la causa y vuelve a lanzar la
  corrida:", "node replica/runner.mjs --caso"]`; y (c) es `["No quedó nada escrito. Corrige la causa y vuelve a lanzar
  la corrida:", "node replica/runner.mjs --caso diagnostico-califica-agenda --etapa todo --ambiente dev --email [email
  fuera del dominio de réplica]"]`
  · **Verifica:** `replica/resumen.test.mjs` › «C9 · cómo seguir dice qué hacer con cada resultado»
- **C10** · Dado `horaDeChile` y la corrida (a) de C1 · Cuando se llama `horaDeChile(Date.parse("2027-01-02T15:00:00Z"))`,
  `horaDeChile(Date.parse("2027-07-02T15:00:00Z"))` y se corre (a) con `reloj` en `2027-07-02T15:00:00Z` · Entonces dan
  `"02-01-2027 12:00 (hora de Chile)"` y `"02-07-2027 11:00 (hora de Chile)"`; la cabecera de esa corrida contiene
  `02-07-2027 11:00 (hora de Chile)`; en el resumen de (a) cada coincidencia de `/\d{1,2}:\d{2}/g` va seguida
  inmediatamente de ` (hora de Chile)` y el resumen no contiene `2027-01-02T15:01:30Z` ni `T15:`
  · **Verifica:** `replica/resumen.test.mjs` › «C10 · toda hora lleva “(hora de Chile)”»
- **C11** · Dado el `porEtapa` que deja (a) de C1 y el de (d) · Cuando se llama `filaDeCorrida({ caso:
  "diagnostico-califica-agenda", commit: "0b078a2", resultado, cadena })` · Entonces sus claves son exactamente `commit`,
  `caso`, `estado`, `etapas`, `hallazgos` y `excepciones`; con (a): `estado: "ETAPA LISTA"`, `etapas` = los seis
  `{ etapa, resultado: "ETAPA LISTA" }` en el orden de `ETAPAS`, `hallazgos` = `[{ tipo: "texto", etapa: "entrada",
  ...T1 }, { tipo: "texto", etapa: "entrada", ...T2 }, { tipo: "valor", etapa: "contacto", ...V1 }, … V2, V3, V4]` (con
  `V3.guardado` igual a `"2027-01-02T15:01:30Z"`) y `excepciones` = `[{ etapa: "cita", metodo: "POST", ruta:
  "/api/calendly" }, { etapa: "recordatorios", metodo: "GET", ruta: "/api/recordatorios/pendientes" }, { etapa:
  "recordatorios", metodo: "POST", ruta: "/api/recordatorios/enviado" }]`; con (d): `estado: "DETENIDO"` y la entrada de
  `contacto` en `etapas` trae `resultado: "DETENIDO"`, `paso: "enviar"` y una `causa` que contiene `se cayó la pantalla`
  · **Verifica:** `replica/resumen.test.mjs` › «C11 · la fila guarda resultado por etapa, commit, hallazgos y excepciones»
- **C12** · Dado `guardarCorrida({ supabase: { url: "https://pruebas.ejemplo.test/", clave: "base-secreta-ejemplo" },
  fila: F, fetchImpl, autorizar })` con `F` = la fila de C11 (a) y, por separado, (a) `autorizar` que responde
  `{ ok: true }` y la red 201; (b) `autorizar` `{ ok: false }`; (c) la red 500; (d) la red que lanza `TypeError` ·
  Cuando se llama · Entonces (a) `autorizar` recibió una vez `{ metodo: "POST", url:
  "https://pruebas.ejemplo.test/rest/v1/replica_corridas", desde: "supabase" }` antes del único pedido, que es `POST` a
  esa URL con `apikey: base-secreta-ejemplo`, `Content-Type: application/json` y `Prefer: return=minimal`, y cuyo cuerpo
  leído con `JSON.parse` es igual a `F`; devuelve `{ ok: true }`; (b) la red tiene 0 pedidos y devuelve `ok: false` con un
  `motivo` que contiene `guardia`; (c) y (d) devuelven `ok: false` con `motivo` `respuesta 500` y `sin red`; ninguna
  promesa se rechaza y ningún `motivo` contiene `base-secreta-ejemplo` ni `pruebas.ejemplo.test`
  · **Verifica:** `replica/resumen.test.mjs` › «C12 · la fila se guarda con un solo POST a replica_corridas tras la guardia»
- **C13** · Dado `BASE`, `ENV_DEV` y `ETAPAS_C` · Cuando se llama `correrReplica` con (a) `registrar: true` y (b) sin
  `registrar` · Entonces los dos dan `ETAPA LISTA` con `codigo: 0`; en (a) hay exactamente un `POST` a
  `https://pruebas.ejemplo.test/rest/v1/replica_corridas`, es el último `POST` de la red, y su cuerpo tiene `commit:
  "0b078a2"`, `caso: "diagnostico-califica-agenda"`, `estado: "ETAPA LISTA"`, 6 `etapas`, 6 `hallazgos` y 3
  `excepciones`; la cabecera termina en `dev, commit 0b078a2.` y «Qué pasó» trae `- La fila de la corrida quedó guardada
  en replica_corridas.`; en (b) no hay ningún pedido a `…/rest/v1/replica_corridas` y la cabecera termina en `dev, commit
  desconocido.`
  · **Verifica:** `replica/resumen.test.mjs` › «C13 · con registrar la corrida deja su fila y el commit probado»
- **C14** · Dado `registrar: true` y, por separado, (a) `ETAPAS_C` con la red que responde 503 a `replica_corridas`; (b)
  `DETENIDA` cambiada para que `enviar`, tras su primera escritura, ponga la salud de `dev` en 503 y pida una segunda
  escritura `ESCRITURA_LEAD()` (como «INT-1 · C5» (b) de #162); (c) `BASE` + `["--email", "persona@otro.ejemplo.test"]`;
  (d) `["--caso", "diagnostico-califica-agenda", "--etapa", "todo", "--ambiente", "production"]` con `env: {}` · Cuando
  se llama `correrReplica` · Entonces (a) da `ETAPA LISTA` con `codigo: 0` y «Qué pasó» trae `- La fila de la corrida no
  se guardó: respuesta 503.`; (b) da `DETENIDO` con `codigo: 3`, ningún `POST` llega a `replica_corridas` y «Qué pasó»
  trae una línea que empieza con `- La fila de la corrida no se guardó: ` y contiene `guardia`; (c) y (d) dan `NO
  CORRIÓ`, el abridor tiene 0 llamadas, la red 0 pedidos y ninguna línea empieza con `- La fila de la corrida`
  · **Verifica:** `replica/resumen.test.mjs` › «C14 · sin fila la corrida conserva su resultado y lo dice»
- **C15** · Dado `registrar: true`, `ETAPAS_C` cambiada para que `contacto` llame `contexto.saltar("revisar", "clave
  base-secreta-ejemplo")` y su `V1.guardado` sea `"hmac-del-transporte"` · Cuando se llama `correrReplica` · Entonces el
  cuerpo del `POST` a `replica_corridas` y el resumen contienen `[oculto]` y ninguno contiene `base-secreta-ejemplo` ni
  `hmac-del-transporte`
  · **Verifica:** `replica/resumen.test.mjs` › «C15 · la fila y el resumen salen limpios de secretos»
- **C16** · Dado `principal` con `t.mock.timers` en `setTimeout`, `escribir` y `salir` espías y `reloj` en
  `2027-01-02T15:00:00Z`, y (a) un `correrImpl` que guarda su argumento y devuelve `{ resultado: "ETAPA LISTA", codigo:
  0, resumen: "RESULTADO: ETAPA LISTA" }`; (b) un `correrImpl` que hace `marca.email = "caso-72@" + M`, enciende la
  marca y nunca termina; (c) uno que nunca termina sin encender la marca · Cuando termina (a) o pasan 20 minutos en (b)
  y (c) · Entonces (a) el argumento trae `registrar: true` y lo escrito es exactamente `RESULTADO: ETAPA LISTA`; (b) lo
  escrito empieza con `RESULTADO: DETENIDO`, trae las siete secciones en orden (como C1), contiene `20 minutos` y `HORA`,
  y su «Cómo seguir» termina en `--email caso-72@` + `M`; (c) empieza con `RESULTADO: NO CORRIÓ` y su «Cómo seguir»
  empieza con `No quedó nada escrito.`
  · **Verifica:** `replica/resumen.test.mjs` › «C16 · la línea de comandos registra la corrida y su resumen del tope trae las secciones»
- **C17** · Dado los bloques de la tanda aplicados · Cuando se corre `pnpm replica:check` en la raíz · Entonces termina
  con código 0; su salida contiene «C1 · trae las siete secciones», «C8 · un DETENIDO explica cómo retomar ese mismo lead
  sin crear otro», «C10 · toda hora lleva “(hora de Chile)”», «INT-1 · C9 · una imagen limpia por paso, en orden y tras
  la guardia», «C16 · el tope del servicio termina una corrida colgada» y «C17 · principal protege la consola y la red de
  la corrida» (las de #162 siguen en verde sin cambios); y su línea de fallos dice 0 (`# fail 0` o `ℹ fail 0`)
  · **Verifica:** `pnpm replica:check` y su salida

## 6. Riesgos y supuestos
- **Riesgo de datos:** una sola escritura nueva, un `INSERT` por corrida en `replica_corridas` del Supabase de pruebas
  (`embudo-iapro-pruebas`), que pasa por las diez barreras (B-06 la deja solo en `/rest/v1/replica_…` de
  `SUPABASE_URL`); no toca `leads`, el espejo, el proyecto `embudo-iapro`, el portal del CRM ni n8n (RN-28). La fila se
  borra a los 90 días con la limpieza de RF-85 (#165), pero es una escritura real en `dev` cada vez que se lanza la
  línea de comandos y la réplica no la deshace. En `production` no se lee ni se escribe nada (C14 (d)).
- **Riesgo de seguridad:** la clave viaja solo en `apikey` (C12); la fila pasa por `limpiarValor` y por el `fetch`
  protegido (C15, RF-73); un email que no es del dominio de réplica nunca sale en el resumen (C2, C9), porque el resumen
  va a la consola y a los logs (skill `reglas-proyecto` §Ley 21.719; skill `plataforma-datos`, revisor-seguridad).
- **Nivel esperado de este bloque: medio**, por la regla `replica/**` de `factory.config.json` (`riesgo.reglas_proyecto`,
  `excepto_tests: true`): lo suben `replica/resumen.mjs` y `replica/runner.mjs`. Lo subiría a alto tocar
  `replica/Dockerfile`, `supabase/`, `src/`, `factory.config.json` o un `package.json`, que esta spec excluye. El nivel de
  la tanda lo fija el bloque que más sube (RF-70 cambia `replica/Dockerfile`: alto).
- **Carril:** `sin-ui` previsible (código sin pantalla de la app, skill `stack-app`); lo calcula `alcance.mjs`.
- **S1** · La fila se escribe solo si la corrida abrió el navegador: una corrida que termina antes no escribió nada
  (RF-67, `NO CORRIÓ`) y la spec de RF-71 (C7, C11 (a)) exige que ahí la red no reciba ningún `POST` · fuente: Spec
  RF-67, `01-spec-RF-71.md` §5. Consecuencia: esas corridas no dejan fila (P1).
- **S2** · `registrar` está apagado por omisión en `correrReplica` y lo enciende `principal`: así la línea de comandos
  siempre registra y las pruebas de #162, que cuentan pedidos exactos (INT-1 · C9), no cambian · fuente:
  `replica/integracion.test.mjs`, `01-spec-RF-71.md` §3 («Ningún criterio de #162 cambia»).
- **S3** · Guardar la fila no cambia el resultado: es memoria de la réplica, no una escritura del lead
  (`esEscrituraDelLead`), y tras una falla de la guardia no se escribe (RF-74, «ninguna escritura más»); el resumen lo
  dice en «Qué pasó» · fuente: Spec RF-67 y RF-74; `replica/barreras.mjs`.
- **S4** · «Las excepciones declaradas» de la fila son las acciones fuera de pantalla de la corrida, porque la Spec llama
  así a esas rutas y dice que se declaran «en cada corrida»; las excepciones de la comparación que declara el kit son de
  RF-86 · fuente: Spec §7.1 y RN-31; diseño §9.2.
- **S5** · «Los hallazgos» de la fila son, por ahora, las diferencias y los textos distintos de cada etapa, sin
  categoría nueva: la clasificación es de RF-87 (#165) · fuente: Spec RF-70 («un texto distinto … es hallazgo de
  categoría texto») y RF-87.
- **S6** · El commit de `dev` probado sale del `commit` de `GET /api/salud` de `dev` leído al final de la corrida
  (RF-92, ya construido); si no se puede leer, `desconocido`, la misma palabra de RF-92 · fuente: Spec RF-92 y
  `src/lib/supabase.ts` (`estadoSalud`).
- **S7** · Los textos del resumen son de la réplica, no de la interfaz del embudo, y por eso viven en `replica/resumen.mjs`
  y no en `src/content/` (el innegociable 4 habla de la interfaz); siguen el tono de la skill `reglas-proyecto` (tuteo,
  sin exclamaciones) · fuente: skill `reglas-proyecto` §Textos y tono; diseño §16.1.
- **S8** · La forma de la hora (`DD-MM-AAAA HH:MM (hora de Chile)`) es la del ejemplo del diseño §16.1 y del decisor
  (§16.2) · fuente: diseño §16.1 y §16.2; `replica/runner.mjs` ya usa `America/Santiago` (`selloDeChile`).
- **S9** · Los comandos de C17 no se corrieron al escribir esta spec (sesión sin terminal; los módulos de la tanda no
  existen todavía). Los corre el auditor sobre la tanda completa.

## 7. Preguntas abiertas
- P1 · Una corrida lanzada a mano que termina en `NO CORRIÓ` antes de abrir el navegador no deja fila (S1). ¿Debe contar
  igual para el tope diario del decisor (RF-84 dice «cuenta también las lanzadas a mano»)? · **Bloquea:** no · **Se
  resuelve con:** la spec de RF-84 en #165; si debe contar, `registrar` también escribiría antes del navegador, y
  cambiarían C14 (c) y los criterios C7 y C11 (a) de `01-spec-RF-71.md`.
- P2 · ¿Cómo sabrá el decisor que hay «una corrida en curso» (diseño §8.2, fila 2)? Esta spec escribe la fila al
  terminar, no al empezar · **Bloquea:** no · **Se resuelve con:** la spec de RF-84 en #165 (la tabla ya da `update` a
  `service_role`).

## 8. Fuera de la Spec
- El nombre de las funciones, la opción `registrar`, `marca.email` y el texto exacto de cada línea (la cabecera, «Nada:
  la corrida quedó lista.», «Ya quedó escrito un lead…», «No quedó nada escrito…», `- Ninguno.`): técnicos, fijados aquí
  para que el probador escriba antes que el constructor. La Spec solo fija los siete títulos, su orden y la marca de hora.
- Tapar en el resumen un email que no es del dominio de réplica (C2, C9): la Spec no lo nombra; sale de la ley 21.719 y
  de RN-30, y no agrega comportamiento al embudo.

# Spec · tarea 82 · fix: /empezar declara oferta «diagnostico» (RF-46 · P1)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** fix · **Scope:** embudo-iapro · **Issue:** #82

## 1. Objetivo
El flujo del Diagnóstico (`/empezar`) pasa a mandar `oferta: "diagnostico"` en sus 4 llamadas a `POST /api/lead`, para
que quien pasó antes por `/escritura/empezar` con el mismo correo vuelva a quedar como `diagnostico` en Supabase (la
oferta más reciente manda). Lo que ve la persona no cambia. La Spec RF-46 se aclara en el mismo PR.

## 2. Contexto (fuentes)
- **Spec RF-46** (§6.4): `Funnel` por oferta; «sin oferta, usa los de `landing.ts`: `/empezar` no cambia». Sin ⚠ en el mapa.
- **Spec RF-42** (§6.3): `POST /api/lead` acepta `oferta` opcional y `toLeadRow` la escribe solo si viene; la columna
  `leads.oferta` tiene default `diagnostico`.
- **Spec §6** (introducción) y skill `reglas-proyecto`: «la oferta `diagnostico` no cambia de comportamiento».
- **Spec RF-15** (§2.1) y skill `plataforma-datos`: HubSpot no tiene propiedad de oferta (decisión D3); se envían solo
  las propiedades que vienen.
- **Decisión de Sergio** citada en el cuerpo del issue #82 (`issue.md:18`, «issue #74, "Respuestas", RF-46 · P1»): sí,
  `/empezar` manda `oferta: "diagnostico"` explícito en las cuatro llamadas; el comportamiento visible no cambia.
  Nace de la pregunta P1 de la spec hermana `.fabrica/tareas/74/01-spec-RF-46.md` §7 (y de su supuesto S6).
- **Regla de #66** (spec `.fabrica/tareas/66/01-spec-RF-42.md`, «RF-42 · P1»): una fila por email, la oferta más
  reciente manda y el historial queda en `lead_eventos`.
- **RO-01** (`docs/brain/reglas/spec.md`): si cambia una RF, se revisan `CLAUDE.md` y las 4 skills de proyecto en el
  mismo PR (ver S4).
- Notas del issue #82 (`issue.md:20`): toca `flujoDiagnostico` en `src/lib/embudo.ts`; el caso C9 de `lead.test.ts` se
  actualiza; la tarea agrega a la Spec la línea que aclara «no cambia» y regenera el mapa.
- Sin ADR que nombre `oferta` ni `flujoDiagnostico` (`docs/brain/decisiones/`); sin `CLAUDE.md` de carpeta en
  `src/lib/`, `src/components/funnel/` ni `docs/_md/`.

## 3. Alcance
**SÍ**
- `flujoDiagnostico` (el flujo de `/empezar` y de `flujoDe(undefined)`) declara `oferta: "diagnostico"`; con eso las
  4 llamadas de `Funnel` a `POST /api/lead` (contacto, preguntas, celular, agendado) llevan `oferta: "diagnostico"`,
  también la del descartado (paso `preguntas`).
- Los cuerpos del Diagnóstico siguen siendo los de hoy salvo la clave `oferta`: sin `respuestasEscritura` y con las
  mismas propiedades de HubSpot.
- Lo que ve la persona en `/empezar` no cambia: mismo flujo, misma agenda (enlace y textos del Diagnóstico) y misma
  página de gracias (`/gracias`).
- Se ajustan los comentarios de `src/lib/embudo.ts` que hoy dicen que el Diagnóstico no manda `oferta`.
- Se actualizan las pruebas que afirman lo contrario: `embudo-oferta.test.ts` (línea 25, `toBeUndefined()`) y
  `lead.test.ts` («RF-46 · C9 · sin oferta los 4 cuerpos son los de hoy»).
- La Spec RF-46 se aclara en su misma fila (texto exacto en C7) y el mapa se regenera con `pnpm spec:mapa`.

**NO**
- `src/components/funnel/Funnel.tsx` no se modifica (ya pasa `flujo.oferta` / `flujoDe(oferta).oferta` en las 4
  llamadas); tampoco se «simplifica» `flujoDe(oferta).oferta` de la línea 111.
- `src/app/empezar/page.tsx` sigue con `<Funnel />` (sin prop `oferta`): `ScheduleStep` y `rutaGracias` siguen
  recibiendo la prop de `Funnel` tal como hoy.
- `conOferta` y las funciones `leadDelContacto`, `leadDeLasPreguntas`, `leadDelCelular` y `leadDelAgendado` no cambian:
  una llamada sin `oferta` sigue sin la clave (Spec RF-42 «solo si vienen»).
- `src/lib/lead.ts`, `src/lib/supabase.ts`, `src/lib/registroLead.ts`, `src/lib/hubspot.ts` y `src/app/api/**`: el
  servidor ya acepta y escribe `oferta: "diagnostico"` (S5).
- Ninguna migración ni corrección de las filas que ya quedaron como `escritura` (ver §8).
- Textos (`src/content/**`), pantallas, Pixel y Calendly: sin cambios.
- La columna «Estado» de RF-46, la versión de la Spec y su historial (líneas 1–14): sin cambios (S3, P1).
- `CLAUDE.md` y las skills de `.claude/`: no cambian (S4) y ningún agente los toca.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/embudo.ts` | modificar | `flujoDiagnostico` con `oferta: "diagnostico"`; comentarios de `FlujoOferta.oferta`, `flujoDiagnostico` y `conOferta` al día |
| `src/lib/embudo-oferta.test.ts` | modificar | línea 25 al nuevo valor; casos de C1, C5 y C6 |
| `src/lib/lead.test.ts` | modificar | el caso «RF-46 · C9» se reemplaza por los de C2, C3 y C4 |
| `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` | modificar | solo la fila de RF-46 (línea 295), texto exacto de C7 |
| `docs/brain/spec-mapa.md` | modificar | regenerado con `pnpm spec:mapa` (cambia el sha256) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 82`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (solo lo propio de esta tarea):
- **C1** · Dado `flujoDe` de `src/lib/embudo.ts` · Cuando se llama con `undefined` y con `"diagnostico"` · Entonces
  ambas devuelven `flujoDiagnostico` y su `oferta` es `"diagnostico"`; `flujoDe("escritura").oferta` es `"escritura"`;
  `flujoDiagnostico` conserva lo de hoy: `preguntas` = `[preguntas.rol, preguntas.tamano, preguntas.proceso,
  preguntas.plazo]` de `landing.ts`, `calificar` = el de `src/lib/calificacion.ts`, `descarte` = el de `landing.ts`,
  `etiquetaEmpresa` = `"Empresa"`, `agenda` = `{ titulo: pasoAgenda.titulo, texto: pasoAgenda.texto }` y
  `encabezado` = `undefined`
  · **Decisión:** de Sergio, citada en el cuerpo del issue #82 (§2)
  · **Verifica:** `src/lib/embudo-oferta.test.ts` › «RF-46 · P1 · C1 · el flujo del Diagnóstico declara oferta diagnostico»
  (y la línea 25 del caso «RF-46 · C5» deja de afirmar `toBeUndefined()`)
- **C2** · Dado el contacto inventado `{ nombre: "Cliente Prueba", email: "cliente.prueba@estudio-prueba.cl", empresa:
  "Estudio Prueba", aceptaPrivacidad: true, consentimientoMarketing: false }`, la fecha `2026-12-16T12:00:00.000Z`, los
  UTM `{ source: "instagram", content: "video-01" }` y las respuestas `{ rol: "gerente", tamano: "51-200", proceso:
  "documentos", plazo: "1-3_meses" }` · Cuando se arman los 4 cuerpos con `oferta = flujoDe(undefined).oferta`
  (`leadDelContacto`, `leadDeLasPreguntas` con `"califica"`, `leadDelCelular` con `"+56911111111"` y `leadDelAgendado`)
  · Entonces son, con `toEqual`: `{ email, paso: "contacto", nombre: "Cliente Prueba", empresa: "Estudio Prueba",
  aceptaPrivacidad: true, consentimientoMarketing: false, fechaConsentimiento, calificacion: "pendiente", utm, oferta:
  "diagnostico" }` · `{ email, paso: "agenda", respuestas, calificacion: "califica", oferta: "diagnostico" }` ·
  `{ email, paso: "agenda", telefono: "+56911111111", oferta: "diagnostico" }` · `{ email, paso: "agendado",
  calificacion: "califica", oferta: "diagnostico" }`; ninguno trae `respuestasEscritura`; `leadSchema.safeParse` de
  cada uno da `success: true` con `data.oferta === "diagnostico"`
  · **Decisión:** de Sergio, citada en el cuerpo del issue #82 (§2)
  · **Verifica:** `src/lib/lead.test.ts` › «RF-46 · P1 · C2 · el Diagnóstico manda oferta diagnostico en las 4 llamadas»
  (reemplaza a «RF-46 · C9 · sin oferta los 4 cuerpos son los de hoy»)
- **C3** · Dado el email y las respuestas de C2 · Cuando se arma `leadDeLasPreguntas(email, respuestas,
  "no_es_para_ti", flujoDe(undefined).oferta)` y lo mismo con `"no_es_momento"` · Entonces el primero es, con
  `toEqual`, `{ email, paso: "preguntas", respuestas, calificacion: "no_es_para_ti", oferta: "diagnostico" }`, el
  segundo trae `paso: "preguntas"`, `calificacion: "no_es_momento"` y `oferta: "diagnostico"`, y ambos pasan
  `leadSchema.safeParse` con `success: true`
  · **Decisión:** de Sergio, citada en el cuerpo del issue #82 (§2)
  · **Verifica:** `src/lib/lead.test.ts` › «RF-46 · P1 · C3 · el descartado del Diagnóstico también declara la oferta»
- **C4** · Dado cada uno de los 4 cuerpos de C2 · Cuando se calcula `toHubSpotProperties(leadSchema.parse(cuerpo))` y
  `toHubSpotProperties(leadSchema.parse(<el mismo cuerpo sin la clave oferta>))` · Entonces los dos objetos son iguales
  (`toEqual`) y ninguna clave del resultado contiene el texto `oferta`
  · **Verifica:** `src/lib/lead.test.ts` › «RF-46 · P1 · C4 · declarar la oferta no cambia lo que va a HubSpot»
- **C5** · Dado `urls = { diagnostico: "https://calendly.com/iapro-prueba/diagnostico", escritura:
  "https://calendly.com/iapro-prueba/demo-escritura" }` · Cuando se llama `rutaGracias(flujoDe(undefined).oferta)` y
  `agendaDeOferta(flujoDe(undefined).oferta, urls)` · Entonces la ruta es `"/gracias"` y la agenda es igual (`toEqual`)
  a `agendaDeOferta(undefined, urls)`, con `titulo` = `pasoAgenda.titulo` y `texto` = `pasoAgenda.texto`
  · **Verifica:** `src/lib/embudo-oferta.test.ts` › «RF-46 · P1 · C5 · /empezar ve la misma agenda y la misma página de gracias»
- **C6** · Dado el código de `src/components/funnel/Funnel.tsx` y de `src/app/empezar/page.tsx` · Cuando la prueba los
  lee con `readFileSync` · Entonces `Funnel.tsx` tiene exactamente 4 apariciones de `enviarLead(`; para cada nombre de
  `leadDelContacto`, `leadDeLasPreguntas`, `leadDelCelular` y `leadDelAgendado` hay una línea que calza con la expresión
  `<nombre>\([^;]*(flujo|flujoDe\(oferta\))\.oferta\)` (hoy calzan las líneas 79, 95, 104 y 111); y `page.tsx`
  contiene `<Funnel />`
  · **Verifica:** `src/lib/embudo-oferta.test.ts` › «RF-46 · P1 · C6 · las 4 llamadas de Funnel llevan la oferta del flujo»
  y `git diff --name-only origin/dev...HEAD -- src/components/funnel/Funnel.tsx src/app/empezar/page.tsx ':(exclude).fabrica'`
  → salida vacía
- **C7** · Dado la fila de RF-46 de la Spec (línea 295) · Cuando se aplica el cambio · Entonces, en la columna
  «Requisito», el final `` usa los de `landing.ts`: `/empezar` no cambia `` queda como
  `` usa los de `landing.ts`: `/empezar` no cambia lo que ve la persona y cada `POST /api/lead` suyo lleva `oferta: "diagnostico"` ``;
  en la columna «Criterio verificable», `` («el flujo de escritura manda oferta en las 4 llamadas») `` queda como
  `` («el flujo de escritura manda oferta en las 4 llamadas», «el Diagnóstico manda oferta diagnostico en las 4 llamadas») ``;
  nada más de la Spec cambia y el mapa queda al día
  · **Decisión:** notas del issue #82, «la tarea agrega la línea que lo aclara» (§2)
  · **Verifica:** sin vitest (es texto de la Spec), con estos comandos desde la raíz del repo; hoy los dos `grep` dan `0`:

  ```
  grep -cF '`/empezar` no cambia lo que ve la persona y cada `POST /api/lead` suyo lleva `oferta: "diagnostico"`' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md
  # → 1
  grep -cF '«el Diagnóstico manda oferta diagnostico en las 4 llamadas»' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md
  # → 1
  git diff --numstat origin/dev...HEAD -- docs/_md ':(exclude).fabrica'
  # → una sola fila: 1, 1 y docs/_md/Embudo_iapro_Especificacion_v0_4_0.md (separados por tabulador)
  pnpm spec:check
  # → código de salida 0
  ```

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto**, por `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` (`docs/_md/**` es alto en el
  contrato): nunca auto-merge, lo revisa y mergea Sergio. Sin la Spec, el código solo sería **bajo** (`src/lib/embudo.ts`
  y tests; ningún `src/app/api/**`, ni `src/lib/lead.ts`, que es medio en `riesgo.reglas_proyecto`). Subiría a medio
  si el constructor tocara `src/lib/lead.ts` o `src/app/api/**` (fuera de §4) o pasara de 400 líneas de código.
- **Riesgo de datos (irreversible, en producción tras el merge a `main`):** cada lead de `/empezar` escribe
  `leads.oferta = 'diagnostico'` en Supabase. Para un lead nuevo es el mismo valor del default; para uno que estaba en
  `escritura`, la fila cambia a `diagnostico`, el trigger `leads_evento_cambio` agrega una fila en `lead_eventos` (el
  historial que pidió #66) y, como en cualquier update, `leads_encolar_crm` encola su `upsert_contacto` (migración
  `supabase/migrations/20261214120000_embudo_escritura.sql`, líneas 136–162). Es lo que pide la decisión. HubSpot no
  cambia (C4). Las pruebas usan funciones puras o `fetch` simulado: la fábrica no habla con Supabase ni HubSpot.
- **Riesgo de seguridad:** ninguno nuevo; sin secretos ni datos personales en juego (C2–C5 con datos inventados).
- **S1** · La decisión de Sergio se toma del cuerpo del issue #82 (`issue.md:18`), que cita «issue #74, Respuestas,
  RF-46 · P1». La copia local del issue de #74 en su carpeta de tarea trae la sección «Respuestas» vacía: se confía en
  la cita del issue #82, que lleva la etiqueta `fabrica` puesta por la cuenta del responsable.
- **S2** · Solo cambia `flujoDiagnostico`: `conOferta` sigue omitiendo la clave cuando la oferta es `undefined`, porque
  así lo nombra el issue (`issue.md:20`, «toca `flujoDiagnostico`») y RF-42 dice «solo si vienen».
- **S3** · La aclaración de RF-46 va en su misma fila, sin subir la versión ni agregar una línea «Agregado a 0.4.0» al
  historial: el issue pide «la línea que lo aclara» y el comportamiento visible no cambia (Spec §6, introducción). Ver P1.
- **S4** · RO-01 revisado: el `CLAUDE.md` raíz no habla de la clave `oferta`; `reglas-proyecto` («la oferta
  `diagnostico` no cambia de comportamiento») y `plataforma-datos` («`leads.oferta` (default `diagnostico`)») calzan con
  el cambio; `plataforma-automatizacion` y `stack-app` no la nombran. No hay que tocarlos.
- **S5** · El servidor ya acepta y guarda la oferta explícita: `leadSchema` acepta `"diagnostico"`
  (`src/lib/lead.test.ts` «C4 · oferta acepta solo diagnostico y escritura») y `toLeadRow` la escribe
  (`src/lib/supabase.test.ts` «C6 · sin oferta sigue siendo diagnostico», líneas 188–193). Esas pruebas, `embudo.test.ts`
  (no nombra `oferta`) e `integracion-escritura.test.ts` (líneas 352–366, que ya usan `flujoDe(undefined).oferta`)
  siguen en verde sin tocarse.
- **S6** · El redactor no tuvo terminal: los comandos de C7 no se corrieron; el estado de hoy (0 coincidencias) y la
  expresión de C6 (calza las líneas 79, 95, 104 y 111 de `Funnel.tsx`) se comprobaron con Grep.

## 7. Preguntas abiertas
- P1 · ¿La aclaración de RF-46 debe quedar además como una línea «Agregado a 0.4.0 · 16-dic-2026» en el historial de la
  Spec? · **Bloquea:** no (S3: el issue pide solo «la línea que lo aclara») · **Se resuelve con:** Sergio en la revisión del PR.

## 8. Fuera de la Spec
- Corregir las filas que ya quedaron como `escritura` por este problema (una migración o un script sobre producción):
  el issue no lo pide y la Spec no lo cubre; se corrigen solas cuando la persona vuelve a pasar por `/empezar`.

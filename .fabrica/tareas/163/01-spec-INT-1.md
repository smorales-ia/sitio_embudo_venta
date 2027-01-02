# Spec · tarea 163 · bloque 7 · INT-1 · integración de la tanda C (relectura, entrada, contacto, preguntas, oferta, reanudación y resumen)

Estado: LISTA

- **Interfaz:** APP (transversal a la réplica, `replica/`) · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #163
  (tanda C, bloque 7 de 7, integración)

## 1. Objetivo
Los bloques 1 a 6 dejan por separado la relectura (RF-70), las etapas reales `entrada`, `contacto` y `preguntas` (RF-75
a RF-77), el recorrido por oferta (RF-81), la reanudación (RF-71) y el resumen con su fila (RF-72). Este bloque las corre
juntas en `correrReplica`, con las etapas reales del cargador por omisión, una pestaña que imita el embudo de `dev` y red
y Supabase simulados, y pone los enganches mínimos para que calcen. Así Sergio y la sesión asistida pueden confiar en que
una corrida de `dev` recorre la landing hasta la agenda, se detiene donde empieza la tanda D y lo cuenta en su resumen.
No agrega comportamiento al embudo.

## 2. Contexto (fuentes)
- **Specs de la tanda**, en esta misma carpeta: `01-spec-RF-70.md` (bloque 1, base), `01-spec-RF-75.md` (2),
  `01-spec-RF-76.md` (3), `01-spec-RF-77.md` (4), `01-spec-RF-81.md` (5), `01-spec-RF-71.md` y `01-spec-RF-72.md` (6).
  Cada criterio de abajo cita los que une.
- **Lo que las hermanas dejan a INT-1** (Grep de «INT-1» en esas specs, 2-ene-2027), todo en el SÍ o en §7:
  RF-76 P1 («si ya fijaron otro nombre para lo mismo, manda el del bloque anterior y el bloque de integración (INT-1) lo
  une»), RF-75 P1 (el lector de claves y `textoDe` de RF-70), RF-77 S4 (formato de `progreso`, «INT-1 los une») y RF-71
  P2 (los módulos reales con `contexto.reanudacion`, «¿… y lo junta INT-1?»).
- **Spec §7.2:** RF-67 (tres resultados; `DETENIDO` = ya escribió un lead), RF-68 (cadena que se detiene en la primera
  etapa que no termina, nombrando etapa y paso; una imagen por paso ejecutado, ninguna de los saltados), RF-70, RF-71,
  RF-72, RF-73 (ningún secreto ni firma en ninguna salida) y RF-74 (barreras **antes de cada escritura**; tras una falla,
  ninguna escritura más). **§7.3:** RF-75, RF-76, RF-77 y RF-81. **§7.9:** RN-28, RN-29, RN-30, RN-31 (toda acción por
  la pantalla; las excepciones se declaran con método y ruta), RN-32 y RN-34. Leídas por el mapa (líneas 437-461), sin ⚠.
- **Spec §1.2-§1.3** (RF-04, RF-24, RN-01 a RN-03) para el orden de las pantallas del embudo, que la pestaña simulada
  imita: contacto → 4 preguntas → celular → agenda, o descarte (`src/components/funnel/Funnel.tsx`).
- **Diseño** `docs/replica-autonoma/01-diseno-construccion.md` §5.2 (tabla de reanudación; el descartado «verifica el
  descarte y termina»), §6 (contrato común de la etapa), §6.2 (la cola como acción fuera de pantalla), §9.4 (en `dev` el
  contacto llega al espejo solo por la cola `crm`) y D14 (no hay n8n de pruebas). Manda la Spec.
- **Specs de #162** (tanda B, en `dev`): `01-spec-INT-1.md` (C1 supone que `replica/etapas/` no existe; C9 fija que antes
  de cada escritura la guardia lee la salud y la fila centinela) y `01-spec-RF-74.md` (B-08, estado del lead en el primer
  paso de una etapa).
- **Premisa medida** (FA-48, 2-ene-2027, con Read y Grep): `replica/etapas/` no existe; `correrCadena`
  (`replica/etapas.mjs:155-164`) no deja entrada en `porEtapa` para una etapa que no se pudo cargar; `correrReplica`
  (`replica/runner.mjs:311-414`) no pasa `literal` ni `dormir` a la cadena y ninguna hermana lo agrega (RF-76 lo pide en
  el contexto y lo deja a RF-70, que no lo crea); `replica/integracion.test.mjs:237-254` («INT-1 · C1») usa el cargador
  por omisión y espera que la cadena se corte en `entrada` · `cargar`; el botón «Atrás» pinta `<span
  aria-hidden="true">←</span> {navegacion.atras}` (`src/components/funnel/ui.tsx:60`) y la ficha del primer kit lo espera
  como botón de `preguntas` (`ficha.json:31`); `01-spec-RF-77.md` no llama a `antesDeEscribir` antes de los clics que
  emiten `POST /api/lead`. No hay `CLAUDE.md` de carpeta ni ADR para `replica/`.
- `CLAUDE.md`, innegociables 2, 3 y 4. Skills `spec-factory` §Tanda (cuatro clases), `stack-app` (fila «Réplica
  autónoma»), `plataforma-datos` (la clave solo en `apikey`; `fetch` simulado) y `plataforma-automatizacion` (la cola
  `salidas` y su firma).
- Issue #163 (`issue.md:16`): «Navegador y Supabase simulados; cero red». Su sección «Respuestas» está vacía.

## 3. Alcance
**SÍ**
- Prueba `replica/integracion-tanda-c.test.mjs` (`node:test`, `node:assert/strict`) que corre `correrReplica` con el
  **cargador por omisión** (los módulos reales de `replica/etapas/`), una pestaña simulada del embudo, red simulada y
  datos inventados, y entra en `pnpm replica:check` por su patrón.
- `correrReplica` (`replica/runner.mjs`) entrega a `correrCadena` dos claves más: `literal(clave)` = el `texto` de
  `literalDe(clave)` de `replica/relectura.mjs` (RF-70) o `null` si no da `ok: true`; y `dormir`, la opción nueva
  `dormir` de `correrReplica` (por omisión, una espera real de `ms` milisegundos). `armarCadena` conserva sus nueve
  claves (#162 RF-67 · C9).
- `replica/etapas/preguntas.mjs`: (a) cuando la pantalla final es la de descarte, resuelve `ETAPA LISTA` con
  `terminaCaso: true` (el corte de cadena de RF-76 · C15; el descartado termina en `preguntas`, RF-71 y diseño §5.2);
  (b) antes de cada `clic` que hace emitir un `POST /api/lead` a la página (la respuesta de la 4.ª pregunta y el botón
  del celular) llama `contexto.antesDeEscribir({ metodo: "POST", url: <origen>/api/lead, desde: "pantalla", urlPagina:
  <pestana.ubicacion()>, etapa: { nombre: "preguntas", acepta: [{ paso_embudo: "contacto", calificacion: "pendiente" }],
  primera }, estadoLead })`, con `primera` = `true` solo la primera vez y `estadoLead` = `{ paso_embudo, calificacion }`
  de la fila que devuelve `contexto.relectura.releer()` justo antes; si la guardia no autoriza, no pulsa (Spec RF-74).
- `replica/navegador.mjs`, solo si falta al llegar aquí: `textoDe` y `clic` no cuentan el texto de los nodos con
  `aria-hidden="true"`, así el botón «← Atrás» de `ui.tsx` se lee y se pulsa por su literal (RF-77 · C16 (a)).
- `replica/integracion.test.mjs` de #162, solo si al llegar aquí sigue fallando: «INT-1 · C1» pasa
  `cargarEtapa: async () => null` en vez del cargador por omisión, porque su premisa («`replica/etapas/` no existe en esta
  tanda») deja de ser cierta con esta tanda; afirma lo mismo que hoy.

**NO**
- Rehacer un bloque o cambiar sus criterios. Si un criterio de aquí falla por un bloque, se arregla en ese bloque y con
  su spec (§7 nombra los choques que hay que arreglar antes de construir los bloques 2 a 4).
- Las etapas `cita`, `recordatorios` y `correos`, la reserva simulada y la pantalla de gracias después de reservar
  (→ #164 · Spec §7.3 RF-78 a RF-80; el cuerpo de su issue los pide: `docs/replica-autonoma/02-plan-construccion-tandas.md:245`,
  «Requisitos: RF-78, RF-79, RF-80, RF-83»). #164 aún no tiene spec. Aquí la corrida `todo` se detiene en `cita` ·
  `cargar`.
- Los ocho kits restantes de diseño §7.3, incluido `escritura-demo` (→ #164 · Spec §7.4 RF-83, misma línea). Aquí el
  kit de descarte vive en una carpeta temporal de la prueba.
- Que los módulos reales `contacto` y `preguntas` retomen un lead ya escrito por la pantalla (P1): la reanudación se une
  aquí con la etapa `entrada` real y la etapa siguiente que falta.
- La comparación con los diez controles, la clasificación de hallazgos y el decisor (→ #165 · Spec §7.5-§7.6 RF-84 a
  RF-87; `02-plan-construccion-tandas.md:260`).
- Tocar `src/`, `supabase/`, la Spec, `factory.config.json`, cualquier `package.json`, `replica/Dockerfile` (ya lo tocan
  RF-70 y RF-75), `replica/barreras.mjs`, `replica/limpiador.mjs`, `replica/ambientes.json` o los kits de
  `replica/casos/`. Ninguna dependencia nueva.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `replica/integracion-tanda-c.test.mjs` | crear | INT-1 · C1 a C8, con pestaña del embudo, red y Supabase simulados |
| `replica/runner.mjs` | modificar | `correrReplica` pasa `literal` (de `relectura.mjs`) y `dormir` a `correrCadena`; opción `dormir` |
| `replica/etapas/preguntas.mjs` | modificar | `terminaCaso: true` en el descarte; `antesDeEscribir` antes de cada clic que emite `POST /api/lead` |
| `replica/navegador.mjs` | modificar | solo si falta: `textoDe` y `clic` sin el texto `aria-hidden` |
| `replica/navegador.test.mjs` | modificar | solo si se tocó `navegador.mjs`: prueba INT-1 · C9 |
| `replica/integracion.test.mjs` | modificar | solo si sigue fallando: «INT-1 · C1» de #162 con `cargarEtapa: async () => null` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 163`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 (de los siete bloques) y de la carpeta de la tarea · CE2 ninguna línea agregada con
un secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de todos los casos** (inventados). Como en `replica/integracion.test.mjs` de #162:
- `ENV_DEV` = `{ SUPABASE_URL: "https://pruebas.ejemplo.test", SUPABASE_SECRET_KEY: "base-secreta-ejemplo",
  N8N_HMAC_SECRET: "hmac-del-transporte", CALENDLY_WEBHOOK_SECRET: "webhook-agenda-falso" }`. `DEV` = la entrada `dev`
  de `replica/ambientes.json`, leída por la prueba; `D` = `DEV.direccion`, `M` = `DEV.marca`. `reloj` =
  `{ ahora: () => Date.parse("2027-01-02T15:00:00Z") }`; `EMAIL_CORRIDA` = `"diagnostico-califica-agenda-20270102-1200@"
  + M`. `BASE` = `["--caso", "diagnostico-califica-agenda", "--etapa", "todo", "--ambiente", "dev"]`. `dormir` = espía
  que resuelve al instante.
- **Pestaña del embudo** (la entrega el abridor simulado `({ origen, alEscribir }) => …`): un objeto con los métodos que
  fijan RF-70 · C14, RF-75 · C19 a C21 y RF-76 · C17 y C18, que imita `Funnel.tsx` en `origen`: tras `navegar` muestra el
  encabezado y el banner de cookies; tras la decisión de cookies, el formulario de contacto; tras pulsar su botón con la
  privacidad marcada, la 1.ª pregunta; una pregunta por pantalla con su progreso y «Atrás»; tras la 4.ª respuesta, el
  celular (o el descarte que la prueba indique) y, tras su botón, la agenda. Los textos que muestra salen de
  `src/content/landing.ts` leído por la prueba (nunca escritos en ella). Cada vez que la página emitiría un `POST /api/lead`
  (el botón del contacto, la 4.ª respuesta y el botón del celular) lo agrega a `escrituras()`, llama `alEscribir()` y lo
  anota en la **línea de tiempo**, la misma lista donde la red anota sus pedidos. `pixel()` trae un intento `{ evento:
  null, estado: "intentado" }` desde que se aceptan las cookies. Anota la secuencia de pantallas que mostró.
- **Red simulada** (anota método, URL, encabezados y cuerpo en la línea de tiempo): `GET D/api/salud` → 200 `{ ok: true,
  supabase: "ok", commit: "0b078a2" }`; `GET …/rest/v1/leads?…` con el email centinela → la fila centinela; con otro email
  → `[]` hasta el `POST /api/lead` del contacto, `FILA_CONTACTO` (= `ficha.supabase.contacto` + `{ id: "L-1", email,
  privacidad_aceptada_en: "2027-01-02T15:00:30Z" }`) hasta la 4.ª respuesta y, desde ahí, `FILA_PREGUNTAS` (=
  `FILA_CONTACTO` + `ficha.supabase.preguntas`), salvo que el caso diga otra cosa; `lead_eventos`, `citas` y `salidas` →
  `[]`; `hubspot_espejo` → `[]` hasta el primer `POST D/api/salidas/pendientes` y después un upsert de contacto con
  `ficha.hubspot.contacto` (el espejo solo cambia con la cola, diseño §9.4); `POST D/api/salidas/pendientes` → 200
  `{ "correo": [], "social": [] }`; `POST …/storage/v1/object/replica/…` → 200 `{ Key: "x" }`; `POST
  …/rest/v1/replica_corridas` → 201; todo lo demás, `TypeError("red no simulada")`.
- `seccion(resumen, titulo)` = las líneas entre esa línea y el próximo título de `SECCIONES` (RF-72).
- Durante todo el archivo, `globalThis.fetch` se cambia por una función que cuenta sus llamadas y lanza.

**Del cambio:**
- **C1** · Dado `BASE`, `ENV_DEV`, `reloj`, `dormir`, el cargador por omisión, la pestaña del embudo y la red simulada ·
  Cuando se llama `correrReplica` · Entonces da `DETENIDO` con `codigo: 3`; «Qué pasó» contiene `Etapa: cita` y `Paso:
  cargar`; `cadena.porEtapa.map((e) => [e.etapa, e.resultado])` es `[["entrada", "ETAPA LISTA"], ["contacto", "ETAPA
  LISTA"], ["preguntas", "ETAPA LISTA"]]`; `navegar` se llamó una sola vez, con `D + "/empezar?utm_source=ig_bio&utm_medium=social"`;
  la pestaña mostró, en orden, entrada, contacto, las preguntas `rol`, `tamano`, `rol` (tras «Atrás»), `tamano`,
  `proceso`, `plazo`, celular y agenda; `cadena.fotos` es, en orden, `01-entrada-abrir`, `02-entrada-textos`,
  `03-entrada-utm`, `04-entrada-cookies`, `05-entrada-pixel`, `06-contacto-formulario`, `07-contacto-enviar`,
  `08-contacto-releer`, `09-contacto-espejo`, `10-preguntas-pregunta-1`, `11-preguntas-atras`, `12-preguntas-pregunta-2`,
  `13-preguntas-pregunta-3`, `14-preguntas-pregunta-4`, `15-preguntas-celular`, `16-preguntas-pantalla-final` y
  `17-preguntas-relectura`; ninguna etapa trae `textos_distintos` no vacío ni una diferencia cuyo `campo` empiece con
  `leads.`
  · **Integración:** navegación — de la entrada con UTM al contacto, las cuatro preguntas con su vuelta atrás, el celular
  y la agenda, en una sola pestaña y con las etapas reales (une RF-75 · C2 y C14, RF-76 · C1 y C4, RF-77 · C1, C2 y C7,
  RF-81 · C8, RF-68 y #162 INT-1 · C1)
  · **Verifica:** `replica/integracion-tanda-c.test.mjs` › «INT-1 · C1 · la corrida recorre la landing hasta la agenda y se detiene en cita»
- **C2** · Dado lo de C1 y, aparte, (b) la misma corrida con la red que, desde el `POST /api/lead` del contacto, responde
  la fila del lead con `paso_embudo: "agenda"` y `calificacion: "califica"` · Cuando se llama `correrReplica` ·
  Entonces en C1 la línea de tiempo trae exactamente 3 `POST /api/lead` de la pestaña y, justo antes de cada uno, un
  `GET D/api/salud` y un `GET` de `leads` con el email centinela (la guardia antes de cada escritura), y el `POST
  D/api/salidas/pendientes` también va precedido por ese par; en (b) da `DETENIDO` con `codigo: 3`, la cadena se detuvo
  en `preguntas` · `pregunta-4` con una causa que contiene `B-08`, `escrituras()` trae un solo `POST /api/lead` (el del
  contacto), la pestaña no recibió el `clic` de la respuesta de la 4.ª pregunta, y ningún pedido posterior al rechazo es
  un `POST`
  · **Integración:** permisos — cada escritura de las etapas reales pasa antes por la guardia y una barrera que falla en
  `preguntas` no deja escribir más (une #162 RF-74 · C16 y C17, RF-76 · C2 y C6, RF-77 · C2 con el enganche de §3 SÍ)
  · **Verifica:** `replica/integracion-tanda-c.test.mjs` › «INT-1 · C2 · la guardia va antes de cada POST de las etapas reales»
- **C3** · Dado `BASE` + `["--email", "replica-int-c@" + M]` y la red que responde a la lectura del estado de ese lead
  `[{ paso_embudo: "agenda", calificacion: "califica" }]` · Cuando se llama `correrReplica` · Entonces da `DETENIDO` con
  `codigo: 3` y «Qué pasó» contiene `Etapa: cita` y `Paso: cargar`; `cadena.porEtapa` trae solo `entrada` con `ETAPA
  LISTA`; `cadena.notas` trae una línea que empieza con `etapa saltada contacto: ` y otra con `etapa saltada preguntas: `,
  las dos con `agenda` y `califica`; `cadena.fotos` son los cinco de `entrada`; `escrituras()` está vacía y ningún
  pedido de la red es un `POST` a `D`; y «Cómo seguir» es exactamente `["Ya quedó escrito un lead. Corrige la causa y
  retoma ese mismo lead, sin crear otro:", "node replica/runner.mjs --caso diagnostico-califica-agenda --etapa todo
  --ambiente dev --email replica-int-c@" + M]`
  · **Integración:** estados — un lead en `agenda` retomado no vuelve a pasar por contacto ni preguntas y el resumen dice
  cómo seguir con el mismo lead (une RF-71 · C9, RF-75 · C14 y RF-72 · C8)
  · **Verifica:** `replica/integracion-tanda-c.test.mjs` › «INT-1 · C3 · retomar un lead en agenda corre solo entrada y sigue por cita»
- **C4** · Dado una raíz temporal (`raizCasos`, RF-81) con el caso `descarte-int-c`, copia del primer kit con
  `respuestas.rol = "estudiante"`, la ficha sin las pantallas `celular` y `agenda` y con la pantalla `descarte` cuyo texto
  es `src/content/landing.ts#descarte.noEsParaTi.titulo`, `supabase.preguntas` con `rol: "estudiante"`, `calificacion:
  "no_es_para_ti"` y `paso_embudo: "preguntas"`; la pestaña del embudo que tras la 4.ª respuesta muestra ese descarte; y
  la red que desde la 4.ª respuesta responde esa fila · Cuando se llama `correrReplica` con `--caso descarte-int-c` ·
  Entonces da `ETAPA LISTA` con `codigo: 0`; `cadena.porEtapa` trae `entrada`, `contacto` y `preguntas`, y la de
  `preguntas` trae `terminaCaso: true`; `cadena.notas` incluye `el caso termina en la etapa preguntas`; ninguna foto
  termina en `-preguntas-celular`; `escrituras()` trae 2 `POST /api/lead`; ninguna diferencia tiene `campo` que empiece
  con `leads.`; y la primera línea de «Cómo seguir» es `Nada: la corrida quedó lista.`
  · **Integración:** estados — un descarte termina la corrida en `preguntas`, sin pasar a `cita` (une RF-77 · C3,
  RF-76 · C15, RF-71 · C6 (c), RF-81 · C5 y RF-72 · C9)
  · **Verifica:** `replica/integracion-tanda-c.test.mjs` › «INT-1 · C4 · un descarte termina la corrida en preguntas»
- **C5** · Dado lo de C1, con `registrar: true` y la red que desde la 4.ª respuesta responde `FILA_PREGUNTAS` con
  `calificacion: "no_es_momento"` · Cuando se llama `correrReplica` · Entonces da `DETENIDO`; la entrada `preguntas` de
  `cadena.porEtapa` tiene resultado `ETAPA LISTA` y sus `diferencias` incluyen `{ campo: "leads.calificacion", esperado:
  "califica", guardado: "no_es_momento" }`; `seccion(resumen, "Valores distintos de la ficha")` incluye la línea `-
  preguntas · leads.calificacion: la ficha dice «califica» y quedó «no_es_momento»`; y el cuerpo del `POST` a
  `replica_corridas` trae en `hallazgos` `{ tipo: "valor", etapa: "preguntas", campo: "leads.calificacion", esperado:
  "califica", guardado: "no_es_momento" }`
  · **Integración:** estados — una calificación distinta de la ficha queda anotada de la relectura al resumen y a la fila,
  sin detener (une RF-77 · C9, RF-70 · C8 y RF-72 · C5 y C11)
  · **Verifica:** `replica/integracion-tanda-c.test.mjs` › «INT-1 · C5 · una calificación distinta llega al resumen y a la fila»
- **C6** · Dado lo de C1 con `registrar: true` · Cuando se llama `correrReplica` · Entonces hay exactamente un `POST` a
  `https://pruebas.ejemplo.test/rest/v1/replica_corridas`, es el último `POST` de la red y su cuerpo trae `commit:
  "0b078a2"`, `caso: "diagnostico-califica-agenda"`, `estado: "DETENIDO"`, `etapas.map((e) => [e.etapa, e.resultado])`
  igual al `porEtapa` de C1 y `excepciones` exactamente `[{ etapa: "contacto", metodo: "POST", ruta:
  "/api/salidas/pendientes" }]`; la segunda línea del resumen termina en `dev, commit 0b078a2.`; «Acciones fuera de la
  pantalla» es exactamente `["- POST /api/salidas/pendientes · etapa contacto"]`; «Eventos del Pixel» es exactamente
  `["- carga del script del Pixel: intentado"]`; «Qué pasó» trae `- La fila de la corrida quedó guardada en
  replica_corridas.`; «Cómo seguir» termina en `--email ` + `EMAIL_CORRIDA`; el `POST D/api/salidas/pendientes` lleva
  `x-iapro-firma` que cumple `/^t=\d+,v1=[0-9a-f]{64}$/`; y ni el resumen, ni `JSON.stringify(cadena)`, ni el cuerpo de
  la fila contienen `base-secreta-ejemplo`, `hmac-del-transporte` ni el valor de esa firma
  · **Integración:** documentos — la corrida no entrega correos ni llama a Meta, Calendly ni al CRM; sus únicas salidas
  son las imágenes, el resumen y la fila, limpias de secretos (une RF-72 · C11 y C13, RF-76 · C6 y C16, RF-75 · C12,
  RF-73, RN-29 y RN-31)
  · **Verifica:** `replica/integracion-tanda-c.test.mjs` › «INT-1 · C6 · la fila y el resumen cuentan la corrida real sin secretos»
- **C7** · Dado `--caso diagnostico-califica-agenda --etapa contacto --ambiente dev`, `ENV_DEV`, `dormir` y un
  `cargarEtapa` espía cuya etapa `contacto` guarda el `contexto` y resuelve `ETAPA LISTA` sin escribir · Cuando se llama
  `correrReplica` · Entonces `contexto.literal("src/content/landing.ts#pasoContacto.boton")` es igual a
  `literalDe("src/content/landing.ts#pasoContacto.boton").texto` de `replica/relectura.mjs`;
  `contexto.literal("src/content/landing.ts#no.existe")` y `contexto.literal("src/content/../config/empresa.ts#x.y")` son
  `null`; `contexto.dormir === dormir`; `contexto.oferta` es `OFERTAS.diagnostico` de `replica/ofertas.mjs` (`===`);
  `contexto.origen` y `contexto.direccion` valen `D`; `contexto.kit.recorrido` es igual (`deepEqual`) al `recorrido.json`
  del caso; y `typeof contexto.relectura.releer` y `typeof contexto.firmar` son `"function"`
  · **Verifica:** `replica/integracion-tanda-c.test.mjs` › «INT-1 · C7 · la corrida da a cada etapa lo que piden los siete bloques»
- **C8** · Dado todos los casos de `replica/integracion-tanda-c.test.mjs` · Cuando terminan · Entonces el
  `globalThis.fetch` cambiado tiene 0 llamadas y cada pedido de la red simulada va al host de `D` o a
  `pruebas.ejemplo.test` (ninguno a `calendly.com`, `facebook.com`, `connect.facebook.net`, `brevo.com` ni
  `api.hubapi.com`)
  · **Verifica:** `replica/integracion-tanda-c.test.mjs` › «INT-1 · C8 · ninguna prueba de la tanda sale a la red real»
- **C9** · Dado `crearPestana` con el CDP simulado de `replica/navegador.test.mjs` · Cuando se llama `textoDe("button")`
  y `clic("Atrás")` · Entonces la `expression` de cada orden `Runtime.evaluate` contiene `aria-hidden` (no cuenta el texto
  de los nodos `aria-hidden="true"`, como el «←» de `src/components/funnel/ui.tsx:60`) · Si el bloque 4 ya lo dejó
  probado con RF-77 · C16 (a) para `clic`, aquí solo se prueba `textoDe`
  · **Verifica:** `replica/navegador.test.mjs` › «INT-1 · C9 · textoDe y clic leen «Atrás» sin la flecha aria-hidden»
- **C10** · Dado los siete bloques aplicados · Cuando se corre, desde la raíz, (a) `grep -rlE --include='*.mjs' "export
  (async )?function literalDe" replica/`; (b) `grep -rlE --include='*.mjs' "from ['\"][^'\"]*src/|import\(['\"][^'\"]*src/"
  replica/ | grep -v '\.test\.mjs$'`; (c) `git diff origin/dev...HEAD --name-only -- src supabase docs/_md
  ':(exclude).fabrica'` · Entonces (a) imprime solo `replica/relectura.mjs` (un solo lector de literales en la tanda); (b)
  no imprime nada (ningún módulo importa la app: los literales se leen como texto); (c) no imprime nada (la tanda no tocó
  la app, la base ni la Spec)
  · **Verifica:** los tres comandos, tal como están escritos, y su salida
- **C11** · Dado los siete bloques aplicados · Cuando se corre `pnpm replica:check` en la raíz · Entonces termina con
  código 0; su salida contiene «INT-1 · C1 · la corrida recorre la landing hasta la agenda y se detiene en cita», «INT-1 ·
  C1 · la corrida completa llega hasta la primera etapa que falta» (de #162), «C9 · en agenda no reenvía contacto ni
  preguntas» y «C1 · trae las siete secciones»; y su línea de fallos dice 0 (`# fail 0` o `ℹ fail 0`)
  · **Verifica:** `pnpm replica:check` y su salida

## 6. Riesgos y supuestos
- **Riesgo de datos:** este bloque no escribe en ninguna base: la prueba usa pestaña, red y Supabase simulados (RN-32,
  innegociable 3). Lo que la unión habilita cuando el servicio `replica` corra en `dev` (paso de Sergio, fuera del
  repo): por la pantalla, hasta 3 `POST /api/lead` de un lead `@replica.invalid` en el Supabase de pruebas, un `POST
  /api/salidas/pendientes` que entrega al espejo **todas** las salidas `crm` pendientes de `dev` (RF-76 §6), las imágenes
  del bucket `replica` y una fila de `replica_corridas`. Nada de eso se deshace solo: lo borra la limpieza de RF-85
  (#165). En `production` no se abre el navegador (#162 INT-1 · C4).
- **Riesgo de seguridad:** la clave del Supabase de pruebas y la firma de la cola no salen en el resumen, la cadena ni la
  fila (C6, RF-73). Ver P4: una spec hermana da la clave a la etapa.
- **Nivel esperado de este bloque: medio**, por `replica/**` de `riesgo.reglas_proyecto` (`excepto_tests: true`): lo
  suben `replica/runner.mjs`, `replica/etapas/preguntas.mjs` y, si se toca, `replica/navegador.mjs`. **La tanda entera
  sale alta** por `replica/Dockerfile` (`**/Dockerfile`, `scripts/fabrica/riesgo.mjs`; bloques 1 y 2): la mezcla Sergio.
  Lo subiría tocar `src/`, `supabase/` o un `package.json` (C10 (c) lo vigila).
- **Carril:** `sin-ui` previsible (código sin pantalla de la app, skill `stack-app`); lo calcula `alcance.mjs`.
- **S1** · Donde dos bloques fijan lo mismo con otra forma, manda el anterior y los siguientes lo reutilizan · fuente:
  `01-spec-RF-76.md` P1 y `01-spec-RF-75.md` P1. Por eso el lector es `literalDe` de `replica/relectura.mjs` (C7, C10) y
  `textoDe` tiene el contrato de RF-70 · C14 (lista de textos).
- **S2** · `contexto.origen` (RF-75) y `contexto.direccion` (RF-76) nombran el mismo valor, `perfil.direccion`; C7 fija
  que coinciden. Dejar uno solo sería rehacer un bloque.
- **S3** · La pestaña simulada imita `Funnel.tsx` y no ejecuta la `expression` de `navegador.mjs`; que `clic`, `escribir`
  y `textoDe` funcionen dentro de la página se ve en la primera corrida real en `dev` (`01-spec-RF-76.md` S4). C9 solo fija
  que la expresión excluye `aria-hidden`.
- **S4** · La escritura de `preguntas` se describe a la guardia con la forma de la de `contacto` (RF-76 · C2) y B-08 la
  revisa solo la primera vez · fuente: Spec RF-74 («antes de cada escritura») y `replica/barreras.mjs:287-303`.
- **S5** · Los comandos de C10 y C11 no se corrieron: `replica/etapas/`, `replica/relectura.mjs` y la prueba no existen
  todavía y esta sesión no tiene terminal. Los corre el auditor sobre la tanda completa.

## 7. Preguntas abiertas
- P1 · **Decisión de producto, para Sergio:** la app no recuerda en qué pantalla va la persona (`Funnel.tsx`,
  `useState`), así que al retomar con `--email` un lead que quedó en `contacto` o descartado, la réplica solo llega a las
  preguntas o al descarte volviendo a enviar el formulario o las respuestas (el mismo `POST /api/lead` otra vez), y la
  Spec RF-71 pide seguir «sin repetir efectos». ¿Al retomar, la réplica puede volver a enviar lo mismo (y lo anota), o
  solo relee la base sin pasar por esas pantallas? · **Bloquea:** no (esta spec une la reanudación con `entrada` y
  etapas que faltan, C3); sí la reanudación real en `dev` de esos dos estados · **Se resuelve con:** Spec RF-71 y
  diseño §5.2; hoy lo dejan a otro `01-spec-RF-71.md` §3 NO, `01-spec-RF-76.md` §3 NO y `01-spec-RF-77.md` §3 NO.
- P2 · **Choque técnico, antes del bloque 2:** RF-70 · C14 fija `textoDe(selector)` = lista de textos y RF-75 · C20,
  texto del primer elemento o `null`; RF-70 crea `literalDe` en `replica/relectura.mjs` (`{ ok, texto }`) y RF-75 otro en
  `replica/textos.mjs` (cadena o `null`). Por S1 manda RF-70: hay que ajustar en `01-spec-RF-75.md` C7, C8, C15, C16,
  C20, C23 y la fila `replica/textos.mjs` de su §4 · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-75.md` P1.
- P3 · **Alcance sin dueño dentro de la tanda, antes del bloque 4:** los rótulos de las opciones
  (`preguntas.<id>.opciones[].label`, una lista) y el progreso (`progreso.texto`, una función) no los resuelve el lector
  de RF-70 (C2 los rechaza), RF-70 §3 NO deja el progreso a RF-77 y RF-77 §3 NO deja la resolución a RF-70 (su S1). Sin
  eso no se construyen RF-77 · C2 a C6 y C11. Propuesta: sumar a `01-spec-RF-77.md` §4 la lectura de una opción por su
  `value` y del texto de progreso, en `replica/relectura.mjs` · **Bloquea:** no (esta spec) · **Se resuelve con:**
  `01-spec-RF-70.md` §3 NO y `01-spec-RF-77.md` S1.
- P4 · **Choque técnico, antes del bloque 3:** RF-70 fija que la clave del Supabase no llega a la etapa (§3 SÍ, C15) y
  RF-76 le pasa `contexto.supabase` con la clave y relee por su cuenta (C4, C15, C16). Por S1 manda RF-70: `contacto`
  relee con `contexto.relectura.releer()` · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-76.md` P1.
- P5 · En `dev` el espejo solo cambia cuando alguien pide la cola (diseño §9.4, D14) y solo `contacto` la pide; la
  relectura del espejo de `preguntas` (RF-77 · C9, `hubspot.preguntas` de su C15) verá siempre la calificación del
  contacto. ¿`preguntas` pide también la cola, como acción fuera de pantalla declarada (RN-31)? Cambiaría RF-77 · C12 ·
  **Bloquea:** no (C1 no afirma el espejo de `preguntas`) · **Se resuelve con:** `01-spec-RF-76.md` S2 y diseño §6.2.
- P6 · La oferta `escritura` no pasa de `entrada` con las etapas reales: `contacto` busca los rótulos de
  `src/content/landing.ts` (RF-76 §3 SÍ) y el de empresa de `escritura` es otro (`src/content/escritura.ts:141`,
  `etiquetaEmpresa`); RF-81 deja la lógica de cada etapa a su bloque. Spec RF-81 pide «sus textos» · **Bloquea:** no (el
  primer caso de `escritura` con etapas reales es `escritura-demo`, de #164) · **Se resuelve con:** `01-spec-RF-76.md`
  §3 NO y `01-spec-RF-81.md` §3 NO, antes de que #164 escriba su spec.
- P7 · El bloque 2 es el primero que crea `replica/etapas/entrada.mjs` y con eso «INT-1 · C1» de #162 deja de cortar en
  `entrada` · `cargar`: su gate falla si no adapta esa prueba (§3 SÍ, última línea). `01-spec-RF-75.md` §4 ya trae
  `replica/integracion.test.mjs` · **Bloquea:** no · **Se resuelve con:** `replica/integracion.test.mjs:237-254`.

## 8. Fuera de la Spec
- El nombre del archivo de prueba, la opción `dormir` de `correrReplica` y la forma de la escritura que `preguntas`
  describe a la guardia: técnicos, fijados aquí para que el probador escriba antes que el constructor.

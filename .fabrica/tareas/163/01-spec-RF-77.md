# Spec · tarea 163 · RF-77 · etapa `preguntas` de la réplica

Estado: LISTA

- **Interfaz:** APP (réplica, `replica/`) · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #163 · **Bloque:** 4/7 de la tanda

## 1. Objetivo
El runner de la réplica gana su tercera etapa: responde las cuatro preguntas del caso por la pantalla, como lo haría una
persona, comprueba el texto de progreso de cada una, la vuelta con «Atrás» sin ningún `POST /api/lead` y la pantalla
final (celular y agenda, o descarte), y relee la calificación en `leads` y en el espejo del CRM. Sirve a quien mira la
réplica (Sergio y la fábrica) para saber si las preguntas y la calificación de las dos ofertas siguen funcionando en `dev`.

## 2. Contexto (fuentes)
- **Spec RF-77** (§7.3): la etapa `preguntas` y su criterio verificable (`replica/etapas/preguntas.test.mjs`: un caso por
  camino de cada oferta; «califica llega a la agenda con `calificacion = califica`», «estudiante ve la pantalla de
  descarte y queda en `preguntas`», «atrás no emite POST»).
- **Spec RN-01, RN-02, RN-03** (§1.3): los tres caminos de `diagnostico` (califica · «no es para ti» por rol estudiante ·
  «todavía no es el momento» por tamaño «Solo yo» o plazo «Solo estoy explorando»); el descartado queda con
  `paso = preguntas`.
- **Spec RN-17** (§6.4): los caminos de `escritura` (`rol = otro` o `mutuarias = no` → «no es para ti»;
  `operaciones = ninguna` o `plazo = explorando` → «todavía no es el momento»; lo demás califica).
- **Spec RF-04** (§1.2): cuatro preguntas, una por pantalla, con botón para volver. **RF-24** (§1.2): quien califica ve
  la pantalla del celular antes de la agenda, y es obligatoria para ver los horarios. **RF-46** (§6.4): las preguntas
  propias de `escritura` (`rol`, `operaciones`, `mutuarias`, `plazo`).
- **Spec RF-68** (§7.2): etapas con pasos nombrados y una imagen por paso ejecutado, ninguna de los pasos saltados.
- **Spec RF-70** (§7.2): relectura y comparación; una diferencia se anota y la etapa sigue; solo detiene lo que impide
  avanzar (un rótulo que la ficha espera y la pantalla no muestra). Lo construye el bloque 1 de esta tanda.
- **Spec RF-82** (§7.4): la ficha cita la clave de `src/content` de cada texto; el kit se valida antes de abrir el
  navegador y lo que falte se nombra. **RN-31** (§7.9): toda acción pasa por la pantalla. **RN-34** (§7.9): la ficha sale
  de la Spec y de `src/content`.
- Diseño `docs/replica-autonoma/01-diseno-construccion.md` §6 (contrato común de la etapa: `resultado`, `etapa`, `paso`,
  `causa`, `fuera_de_pantalla`, `diferencias` `[{ campo, esperado, guardado }]`, `textos_distintos`
  `[{ pantalla, esperado, visto }]`, `pixel`, `fotos`, `notas`; cota de 2 min), §6.1 (contrato de la pestaña: `clic`,
  `escribir`, `textoDe`…), §7.1 (la ficha trae «el texto de progreso» por pantalla) y §7.3 (los nueve casos, que dan los
  caminos de cada oferta).
- Respuestas del responsable en el issue #162 (tanda B): **RF-82 · P2** («La tanda C lo usa en la etapa preguntas»: el
  `contacto.celular` del kit llena el paso del celular) y **RF-69 · P1** (las tandas C y D agregan `clic`, `escribir`,
  `marcar`, `textoDe`… a `crearPestana`). La spec RF-82 de #162 deja a esta RF exigir `contacto.celular` en el validador
  del kit (su §3 NO).
- Issue #163, cuerpo: «Los textos que compara la ficha son los literales de src/content/landing.ts y
  src/content/escritura.ts: la ficha cita la clave de cada uno y NO se copia ningún texto al runner»; «El recorrido por
  oferta no duplica etapas»; «Navegador y Supabase simulados; cero red».
- Código medido (FA-48): `replica/etapas/` no existe; `replica/etapas.mjs` (`cargarEtapa` carga
  `replica/etapas/<nombre>.mjs`, valida `pasos` y `correr`); `crearPestana` de `replica/navegador.mjs` hoy solo trae
  `navegar`, `revisarAncho`, `foto`, `enviar`, `cerrar`, `anotaciones`, `pixel` y `hallazgos`;
  `src/components/funnel/Funnel.tsx` (orden contacto → 4 preguntas → celular → agenda, progreso «Paso N de 7» con
  `progreso.texto` de `src/content/landing.ts`, descarte sin barra de progreso; la 3.ª llamada a `POST /api/lead` sale
  solo al responder la 4.ª pregunta); `QuestionStep.tsx` (cada opción es un botón con su `label` y `aria-pressed`);
  `ui.tsx` (título con `data-focus-target`, botón «Atrás» de `navegacion.atras`). El recorrido del primer kit **ya**
  declara `"oferta": "diagnostico"` (la recepción decía que faltaba) y su ficha no trae ni el progreso ni
  `hubspot.preguntas`. `pnpm replica:check` corre `node --test "replica/**/*.test.mjs"`, que incluye la subcarpeta
  `replica/etapas/`.
- Sin ⚠ en el mapa para RF-77, RN-01 a RN-03 ni RN-17. Sin ADR de la réplica; sin `CLAUDE.md` en `replica/`.

## 3. Alcance
**SÍ**
- Módulo `replica/etapas/preguntas.mjs` con `pasos` = `pregunta-1`, `atras`, `pregunta-2`, `pregunta-3`, `pregunta-4`,
  `celular`, `pantalla-final`, `relectura` (en ese orden) y `correr(contexto)`, que `cargarEtapa("preguntas")` carga y
  `correrCadena` acepta sin cambiar `replica/etapas.mjs`.
- Parte de la primera pregunta, la pantalla que deja la etapa `contacto`. El orden de las preguntas es el de los títulos
  de la pantalla `preguntas` de la ficha (claves `…#preguntas.<id>.titulo`); la respuesta de cada una es
  `recorrido.respuestas[<id>]`, y el rótulo que pulsa es el `label` de esa opción en el **mismo archivo de
  `src/content` que nombra la clave** (`landing.ts` para `diagnostico`, `escritura.ts` para `escritura`), leído por la
  vía de RF-70. Así una sola etapa sirve a las dos ofertas, sin ramas por oferta.
- En cada una de las cuatro preguntas compara el título y el texto de progreso con la ficha; el progreso esperado es
  `progreso.texto(actual, total)` de `src/content/landing.ts` con el `actual` y el `total` de la ficha. Un texto
  distinto va a `textos_distintos` y la etapa sigue.
- En la 2.ª pregunta pulsa «Atrás» (rótulo de `src/content/landing.ts#navegacion.atras`), comprueba que vuelve a la 1.ª
  con su respuesta marcada (`aria-pressed="true"`) y que en ese tramo no salió ningún `POST /api/lead`; después vuelve a
  pulsar la respuesta y sigue. Lo que no calce va a `diferencias` y la etapa sigue.
- Pantalla final según la ficha: si después de `preguntas` la ficha trae la pantalla `celular`, escribe
  `recorrido.contacto.celular` en el campo del celular, pulsa su botón y comprueba la pantalla `agenda`; si trae la
  pantalla `descarte`, comprueba esa pantalla y no ejecuta el paso `celular` (sin imagen de ese paso).
- Relee por la relectura de RF-70 la fila de `leads` del email del lead contra `ficha.supabase.preguntas` y el contacto
  del espejo contra `ficha.hubspot.preguntas`; cada valor distinto va a `diferencias` y la etapa sigue.
- Se detiene con `DETENIDO`, nombrando el paso y el rótulo, cuando la pantalla no muestra un rótulo que la ficha espera
  (una opción, el botón del celular, el campo del celular) o cuando el rótulo de una respuesta no está en su archivo de
  `src/content`; desde ahí no pulsa nada más ni relee.
- No hace ninguna acción fuera de la pantalla: `fuera_de_pantalla` vacío y nunca llama `pestana.pedir`.
- `replica/kit.mjs`: si la ficha trae la pantalla `celular`, el recorrido debe traer `contacto.celular` con texto; si no,
  `cargarKit` lo nombra antes de abrir el navegador.
- Ficha del primer kit: el progreso de las pantallas `preguntas` (2 a 5 de 7), `celular` (6 de 7) y `agenda` (7 de 7), y
  `hubspot.preguntas` con `iapro_calificacion = "califica"` e `iapro_paso_embudo = "agenda"`.
- En `crearPestana` (`replica/navegador.mjs`), **solo lo que falte** de lo que esta etapa usa, con la forma del diseño
  §6.1: `clic(rotulo)`, `escribir(rotulo, texto)`, `textoDe(selector)` y un registro de las escrituras que el filtro dejó
  pasar (método, origen y ruta, sin query ni cuerpo). Si los bloques 2 y 3 de esta tanda ya los dejaron, se reutilizan
  sin cambiarlos (FA-125).

**NO**
- La relectura y la comparación en sí (leer `leads` y el espejo, resolver una clave de `src/content`, armar
  `diferencias` y `textos_distintos`) y la vía por la que el servicio lee `src/content/` (`replica/Dockerfile`)
  (→ #163 · RF-70, bloque 1 · Spec §7.2). Esta etapa las usa.
- Las rutas de cada oferta, el catálogo de respuestas con su `NO CORRIÓ` antes del navegador y la pantalla de gracias
  `/escritura/gracias` (→ #163 · RF-81, bloque 5 · Spec §7.3).
- Retomar un lead por su estado y saltar un paso cuyo efecto ya está (p. ej. «descartado solo verifica la pantalla de
  descarte» con `--email`) (→ #163 · RF-71, bloque 6 · Spec §7.2).
- El resumen y la fila de `replica_corridas` (→ #163 · RF-72, bloque 6 · Spec §7.2).
- El contacto y su formulario, y la entrada con UTM y cookies (→ #163 · RF-76 y RF-75, bloques 3 y 2 · Spec §7.3).
- El `iframe` de Calendly, la reserva simulada y el evento `Schedule` (tanda D, #164 según «Pedidos hermanos» de la
  recepción y sin spec todavía · Spec RF-78 §7.3; la pide `docs/replica-autonoma/02-plan-construccion-tandas.md:134`).
- Los ocho kits restantes del diseño §7.3, incluido `escritura-demo` (tanda D, #164 · Spec RF-83 §7.4; plan, línea 139,
  «los ocho kits restantes»): aquí los caminos de descarte y de `escritura` se prueban con kits en memoria dentro de la
  prueba.
- Comparar el ancho a 375 px y el foco en el título (K9) (tanda E, #165 según la recepción · Spec RF-86 §7.6; plan,
  línea 144; la spec RF-69 de #162 ya lo dejó allá).
- Calcular la calificación en el runner: el runner no trae las reglas RN-01 a RN-03 ni RN-17; lo esperado sale de la
  ficha (RN-34). Tampoco importar `src/lib/calificacion.ts` ni `src/lib/ofertas/escritura.ts`.
- Escribir en `replica/etapas/preguntas.mjs` un texto de la interfaz (rótulo, título, progreso): innegociable 4 de
  `CLAUDE.md` y cuerpo del issue. La prueba sí trae esos literales, como lo que muestra la pestaña simulada y lo que se
  espera ver.
- Tocar `src/`, `supabase/`, la Spec, `factory.config.json`, `package.json`, `replica/package.json`,
  `replica/Dockerfile`, `replica/runner.mjs`, `replica/etapas.mjs`, `replica/barreras.mjs`, `replica/limpiador.mjs` o el
  `recorrido.json` del primer kit. Ninguna dependencia nueva.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `replica/etapas/preguntas.mjs` | crear | la etapa `preguntas` (§3 SÍ) |
| `replica/etapas/preguntas.test.mjs` | crear | pruebas C1 a C12 y C14, con pestaña, relectura y Supabase simulados (`node:test`) |
| `replica/kit.mjs` | modificar | exigir `contacto.celular` cuando la ficha trae la pantalla `celular` (C13) |
| `replica/kit.test.mjs` | modificar | pruebas C13 y C15 |
| `replica/casos/diagnostico-califica-agenda/kit/ficha.json` | modificar | progreso de `preguntas`, `celular` y `agenda`, y `hubspot.preguntas` (C15) |
| `replica/navegador.mjs` | modificar | solo si falta: `clic`, `escribir`, `textoDe` y el registro de escrituras (C16) |
| `replica/navegador.test.mjs` | modificar | solo si se agregó algo a `navegador.mjs`: prueba C16 con CDP simulado |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 163`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/163/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (solo lo propio de esta RF). Las pruebas se llaman «RF-77 · Cn · …» para no chocar con los nombres de
otros bloques en el mismo archivo. En todas: pestaña simulada que imita el flujo de `Funnel` (una pantalla por pregunta,
botones por `label`, «Atrás», celular, agenda y descarte), relectura y Supabase simulados, cero red, y el email
`replica-77@replica.invalid`.

- **C1** · Dado `replica/etapas/preguntas.mjs` · Cuando se carga con `cargarEtapa("preguntas")` de `replica/etapas.mjs`
  · Entonces el módulo trae `pasos` igual a `["pregunta-1", "atras", "pregunta-2", "pregunta-3", "pregunta-4", "celular",
  "pantalla-final", "relectura"]` y una función `correr`, y `correrCadena({ etapa: "preguntas", … })` con la pestaña del
  C2 no termina con la causa «no tiene un módulo válido»
  · **Verifica:** `replica/etapas/preguntas.test.mjs` › «RF-77 · C1 · el registro carga la etapa preguntas con sus ocho pasos»
- **C2** · Dado la pestaña en la pregunta «¿Cuál es tu rol?» de `/empezar`, el recorrido `diagnostico` con respuestas
  `{ rol: "dueno", tamano: "11-50", proceso: "documentos", plazo: "este_mes" }` y `contacto.celular = "+56900000000"`,
  la ficha del primer kit (con C15) y una relectura que devuelve `leads` `{ calificacion: "califica", paso_embudo:
  "agenda" }` y el espejo `{ iapro_calificacion: "califica", iapro_paso_embudo: "agenda" }` · Cuando corre la etapa
  · Entonces la pestaña recibe, en este orden, `clic` de «Dueño/a o socio/a», «Atrás», «Dueño/a o socio/a», «11 a 50»,
  «Cotizaciones, contratos o documentos», «Este mes»; `escribir("Tu celular (WhatsApp)", "+56900000000")`; `clic` de «Ver
  horarios disponibles»; ve el título «Elige la hora de tu diagnóstico», y la etapa devuelve `resultado = "ETAPA
  LISTA"`, `diferencias = []` y `textos_distintos = []`
  · **Verifica:** `replica/etapas/preguntas.test.mjs` › «RF-77 · C2 · califica llega a la agenda con calificacion = califica»
- **C3** · Dado la pestaña en la 1.ª pregunta de `/empezar` y, para cada fila, un kit en memoria `diagnostico` cuya ficha
  trae después de `preguntas` la pantalla `descarte` con el título de la fila y `supabase.preguntas` con su
  `calificacion` y `paso_embudo = "preguntas"`, y una relectura que devuelve esos mismos valores · Cuando corre la etapa
  · Entonces la etapa ve el título de la fila, no llama `escribir`, no ejecuta el paso `celular` (ninguna imagen con
  rótulo que termine en `-preguntas-celular`) y devuelve `ETAPA LISTA` con `diferencias = []`:

  | Fila | Respuestas | Título de la pantalla final | `calificacion` |
  |---|---|---|---|
  | estudiante | `estudiante`, `11-50`, `documentos`, `este_mes` | «Este diagnóstico es para empresas» | `no_es_para_ti` |
  | solo yo | `dueno`, `1`, `atencion`, `este_mes` | «Todavía no es el momento, y está bien» | `no_es_momento` |
  | explorando | `gerente`, `51-200`, `ventas`, `explorando` | «Todavía no es el momento, y está bien» | `no_es_momento` |

  · **Verifica:** `replica/etapas/preguntas.test.mjs` › «RF-77 · C3 · estudiante ve la pantalla de descarte y queda en
  preguntas», «RF-77 · C3 · solo yo ve todavía no es el momento», «RF-77 · C3 · explorando ve todavía no es el momento»
- **C4** · Dado la pestaña en la pregunta «¿Cuál es tu rol en el estudio?» de `/escritura/empezar`, un kit en memoria
  `escritura` con respuestas `{ rol: "titular", operaciones: "6-15", mutuarias: "si", plazo: "este_mes" }`,
  `contacto.celular = "+56900000000"`, una ficha cuyos títulos citan `src/content/escritura.ts#preguntas.<id>.titulo`
  y cuya pantalla `agenda` cita `src/content/escritura.ts#flujo.agenda.titulo`, y una relectura con `calificacion =
  "califica"` · Cuando corre la misma etapa · Entonces pulsa «Abogado/a titular o socio/a», «6 a 15», «Sí, escrituramos
  para mutuarias o bancos» y «Este mes», escribe el celular, pulsa «Ver horarios disponibles», ve «Elige la hora de tu
  demo» y devuelve `ETAPA LISTA` con `diferencias = []`
  · **Verifica:** `replica/etapas/preguntas.test.mjs` › «RF-77 · C4 · escritura califica llega a la agenda de la demo»
- **C5** · Dado la pestaña en la 1.ª pregunta de `/escritura/empezar` y, para cada fila, un kit en memoria `escritura`
  como el de C3 (pantalla `descarte` con el título de la fila, `paso_embudo = "preguntas"`) · Cuando corre la etapa
  · Entonces ve el título de la fila, no ejecuta el paso `celular` y devuelve `ETAPA LISTA` con `diferencias = []`:

  | Fila | Respuestas | Título de la pantalla final | `calificacion` |
  |---|---|---|---|
  | rol otro | `otro`, `6-15`, `si`, `este_mes` | «Esto es para estudios que escrituran mutuos hipotecarios» | `no_es_para_ti` |
  | sin mutuarias | `titular`, `6-15`, `no`, `este_mes` | «Esto es para estudios que escrituran mutuos hipotecarios» | `no_es_para_ti` |
  | ninguna | `abogado`, `ninguna`, `si`, `este_mes` | «Cuando tengas la primera operación, aquí estamos» | `no_es_momento` |
  | mirando | `procurador`, `1-5`, `a_veces`, `explorando` | «Cuando tengas la primera operación, aquí estamos» | `no_es_momento` |

  · **Verifica:** `replica/etapas/preguntas.test.mjs` › «RF-77 · C5 · rol otro…», «RF-77 · C5 · sin mutuarias…»,
  «RF-77 · C5 · ninguna…», «RF-77 · C5 · mirando…» (un caso por fila)
- **C6** · Dado el recorrido y la ficha de C2 · Cuando corre la etapa y la pestaña simulada muestra el progreso de cada
  pantalla · Entonces la etapa compara «Paso 2 de 7», «Paso 3 de 7», «Paso 4 de 7» y «Paso 5 de 7» en las cuatro
  preguntas, «Paso 6 de 7» en el celular y «Paso 7 de 7» en la agenda; y si la pestaña muestra «Paso 3 de 8» en la 2.ª
  pregunta, `textos_distintos` trae una entrada con `esperado = "Paso 3 de 7"` y `visto = "Paso 3 de 8"`, y la etapa
  igual termina en `ETAPA LISTA`
  · **Verifica:** `replica/etapas/preguntas.test.mjs` › «RF-77 · C6 · un progreso distinto queda en textos_distintos y no detiene»
- **C7** · Dado la pestaña en la 2.ª pregunta tras pulsar «Dueño/a o socio/a» · Cuando la etapa pulsa «Atrás»
  · Entonces la pestaña vuelve al título «¿Cuál es tu rol?» con «Dueño/a o socio/a» como la opción de `aria-pressed="true"`,
  el registro de escrituras de la pestaña no suma ningún `POST` con ruta `/api/lead` entre antes y después del clic, la
  etapa vuelve a pulsar «Dueño/a o socio/a» y la imagen del paso `atras` queda con rótulo `02-preguntas-atras` cuando la
  etapa corre sola en `correrCadena`
  · **Verifica:** `replica/etapas/preguntas.test.mjs` › «RF-77 · C7 · atrás no emite POST y vuelve con la respuesta marcada»
- **C8** · Dado una pestaña simulada que, al pulsar «Atrás», (a) no marca ninguna opción, o (b) registra un `POST
  /api/lead` · Cuando corre la etapa · Entonces (a) `diferencias` trae una entrada con `esperado = "Dueño/a o socio/a"` y
  `guardado = null`, y (b) una entrada con `esperado = 0` y `guardado = 1` para los `POST /api/lead` del paso `atras`; en
  los dos casos la etapa sigue y termina en `ETAPA LISTA`
  · **Verifica:** `replica/etapas/preguntas.test.mjs` › «RF-77 · C8 · atrás sin la respuesta marcada o con un POST queda en diferencias y no detiene»
- **C9** · Dado el caso de C2, pero la relectura devuelve `leads.calificacion = "no_es_momento"` y el espejo
  `iapro_calificacion = "no_es_momento"` · Cuando corre la etapa · Entonces `diferencias` trae dos entradas, una por la
  fila de `leads` y otra por el espejo, cada una con `esperado = "califica"` y `guardado = "no_es_momento"`, y la etapa
  termina en `ETAPA LISTA`
  · **Verifica:** `replica/etapas/preguntas.test.mjs` › «RF-77 · C9 · una calificación distinta en leads o en el espejo queda en diferencias»
- **C10** · Dado (a) el caso de C2 con una pestaña que en la 2.ª pregunta no muestra el botón «11 a 50», o (b) el caso
  de C2 con una pestaña que tras la 4.ª pregunta muestra el descarte «Todavía no es el momento, y está bien» en vez del
  celular · Cuando corre la etapa · Entonces devuelve `resultado = "DETENIDO"` con (a) `paso = "pregunta-2"` y una
  `causa` que contiene «11 a 50», o (b) `paso = "celular"` y una `causa` que contiene «Tu celular (WhatsApp)»; después
  de eso la pestaña no recibe otro `clic` ni `escribir` y la relectura no se llama
  · **Verifica:** `replica/etapas/preguntas.test.mjs` › «RF-77 · C10 · un rótulo que la ficha espera y la pantalla no muestra deja DETENIDO con ese rótulo»
- **C11** · Dado el caso de C2 con `recorrido.respuestas.tamano = "9-9"`, un valor que no está en
  `src/content/landing.ts#preguntas.tamano.opciones` · Cuando corre la etapa · Entonces devuelve `DETENIDO` en el paso
  `pregunta-2` con una `causa` que contiene `tamano` y `9-9`, sin pulsar nada en esa pantalla
  · **Verifica:** `replica/etapas/preguntas.test.mjs` › «RF-77 · C11 · una respuesta sin rótulo en src/content deja DETENIDO nombrando la pregunta y el valor»
- **C12** · Dado las corridas de C2 a C5 · Cuando termina cada una · Entonces la etapa devolvió `fuera_de_pantalla = []`
  y `pixel = []`, y la pestaña simulada nunca recibió `pedir`
  · **Verifica:** `replica/etapas/preguntas.test.mjs` › «RF-77 · C12 · la etapa no hace acciones fuera de la pantalla»
- **C13** · Dado un kit en memoria cuya ficha trae la pantalla `celular` y cuyo `recorrido.contacto` no trae `celular`
  (o lo trae como `""`) · Cuando se llama `cargarKit(<caso>, { raiz })` · Entonces devuelve `ok = false` y `faltantes`
  incluye `<caso>/kit/recorrido.json · campo contacto.celular: falta`; el primer kit real sigue dando `ok = true`
  · **Verifica:** `replica/kit.test.mjs` › «RF-77 · C13 · con la pantalla del celular el recorrido debe traer contacto.celular»
- **C14** · Dado `replica/etapas/preguntas.mjs` construido · Cuando se corre
  `grep -cE 'Dueño/a|Solo yo|Solo estoy|Este mes|Atrás|Paso [0-9]|Ver horarios|Tu celular|Elige la hora|Estudiante|escrituramos|Todavía no' replica/etapas/preguntas.mjs`
  · Entonces la salida es `0` (ningún texto de la interfaz escrito en la etapa, ni en un comentario; innegociable 4 de
  `CLAUDE.md`)
  · **Verifica:** ese comando y, en la prueba, «RF-77 · C14 · la etapa no trae textos de la interfaz» con la misma lista
- **C15** · Dado la ficha de `replica/casos/diagnostico-califica-agenda/kit/ficha.json` · Cuando se lee · Entonces la
  pantalla `preguntas` trae `progreso` = cuatro entradas con `clave = "src/content/landing.ts#progreso.texto"`, `total = 7`
  y `actual` 2, 3, 4 y 5 en ese orden; `celular` trae una con `actual = 6` y `agenda` una con `actual = 7`;
  `hubspot.preguntas` es `{ "iapro_calificacion": "califica", "iapro_paso_embudo": "agenda" }`; y
  `node --test replica/kit.test.mjs` termina con código 0 (las pruebas de RF-82 siguen en verde)
  · **Verifica:** `replica/kit.test.mjs` › «RF-77 · C15 · la ficha del primer kit trae el progreso y la calificación del espejo»
- **C16** · Dado `crearPestana` con un CDP simulado (solo si este bloque agregó algo a `replica/navegador.mjs`; si ya lo
  dejaron los bloques 2 o 3, este criterio se cumple con sus pruebas y no se duplica) · Cuando (a) se llama `clic("Atrás")`
  con un botón cuyo texto es «← Atrás» y el «←» es `aria-hidden`, (b) `clic` con un rótulo que no está o que está dos
  veces, (c) la página hace un `POST` permitido a `/api/lead?x=1` · Entonces (a) pulsa ese botón, (b) rechaza con un error
  que nombra el rótulo, y (c) el registro de escrituras lista `{ metodo: "POST", origen, ruta: "/api/lead" }` sin la query
  · **Verifica:** `replica/navegador.test.mjs` › «RF-77 · C16 · clic por rótulo y registro de escrituras sin query»

## 6. Riesgos y supuestos
- **Riesgo de datos:** en una corrida real la etapa escribe, por la pantalla de `dev`, la 3.ª y la 4.ª llamada a
  `POST /api/lead` de un lead con la marca `replica.invalid` en el Supabase de pruebas y en el espejo; nunca en
  `production` (RN-28; la guardia de RF-74 ya lo impide antes del navegador). Las pruebas no tocan ninguna base: todo
  simulado (innegociable 3, RN-32). No hay migración ni escritura al orquestador.
- **Riesgo de seguridad:** ninguno nuevo; la etapa no lee secretos ni llama a la red por su cuenta. El celular del kit es
  ficticio (`+56900000000`, Respuesta RF-82 · P2 de #162) y no va a ningún log propio de la etapa.
- **Nivel esperado: medio**, por `riesgo.reglas_proyecto` de `factory.config.json` (`replica/**`, medio, excepto tests):
  lo suben `replica/etapas/preguntas.mjs`, `replica/kit.mjs`, el `ficha.json` y, si se toca, `replica/navegador.mjs`. Lo
  subiría a **alto** tocar `replica/Dockerfile`, `package.json`, `factory.config.json` o un `CLAUDE.md` (todos en el NO).
- **S1** · La relectura de RF-70 (bloque 1) llega a la etapa por el contexto o por un módulo que la etapa importa, y ofrece
  releer `leads` y el espejo contra una sección de la ficha y resolver una clave de `src/content`; las pruebas la simulan.
  Fuente: Spec RF-70 y `00-recepcion.md` (bloque 1 es base). Si RF-70 no resuelve una clave que es función
  (`progreso.texto`), C6 queda sin vía y se anota como pendiente del bloque 1, no se copia el texto.
- **S2** · La etapa `contacto` (RF-76, bloque 3) deja la pestaña en la 1.ª pregunta. Fuente: Spec RF-76 y el orden de
  `Funnel.tsx`. Si la 1.ª pregunta no está en pantalla, la etapa se detiene por C10 nombrando su rótulo.
- **S3** · Lo que la etapa espera (calificación, pantalla final) sale de la ficha y no de reglas del runner (RN-34): si la
  app califica distinto, lo muestra la pantalla (C10) o la relectura (C9). Fuente: RN-34 y diseño §7.1.
- **S4** · El formato de `progreso` en la ficha (lista de `{ clave, actual, total }` por pantalla) lo fija esta RF: el
  diseño §7.1 dice que la ficha trae el texto de progreso, pero no su forma. RF-76 usará el mismo si agrega el progreso
  del contacto; INT-1 los une.
- **S5** · C14 no se pudo correr antes de escribirlo: el archivo aún no existe. La lista de la expresión se tomó de los
  `label` y títulos de `src/content/landing.ts` y `src/content/escritura.ts` que la etapa usa.

## 7. Preguntas abiertas
- Ninguna que bloquee. RF-77, RN-01 a RN-03 y RN-17 dicen qué debe pasar en cada camino, y las respuestas del issue
  #162 fijan el uso del celular y quién agrega los métodos de la pestaña.

## 8. Fuera de la Spec
- Nada del issue queda fuera para esta RF. El formato de `progreso` en la ficha (S4) es un detalle técnico del kit y no
  una regla de producto.

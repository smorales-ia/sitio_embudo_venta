# Spec · bloque 3/7 · flujo y preguntas (tarea 74)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-46 · C1». -->

- **Bloque:** 3/7 · **RF:** RF-46 · **Base:** sí

---

<!-- 01-spec-RF-46.md -->
# Spec · tarea 74 · RF-46 · flujo por pasos `/escritura/empezar` con `Funnel` por oferta

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #74 · **Bloque:** 3/7 (flujo y preguntas, base)

## 1. Objetivo
Quien llega a «Agendar una demo» de la oferta «Escritura en un clic» recorre `/escritura/empezar`: el mismo embudo por
pasos de `/empezar` (contacto, 4 preguntas, celular, agenda) pero con el encabezado, la etiqueta de la empresa, las 4
preguntas del estudio escriturador, la calificación y los textos de la oferta, y cada envío del lead marcado con
`oferta: "escritura"` para que Supabase sepa de qué oferta viene. `/empezar` (el Diagnóstico) no cambia en nada.

## 2. Contexto (fuentes)
- **Spec RF-46** (§6.4): `/escritura/empezar` reutiliza `Funnel` con la oferta; mismo contacto (etiqueta «Estudio o
  empresa»), casillas, campo trampa, UTM y celular (RF-24); 4 preguntas propias (`rol`, `operaciones`, `mutuarias`,
  `plazo`, valores del diseño §12.3); cada `POST /api/lead` lleva `oferta: "escritura"`; `Funnel` recibe textos,
  preguntas y calificación por oferta y, sin oferta, usa los de `landing.ts`: `/empezar` no cambia. Criterio de la Spec:
  `src/lib/ofertas/escritura.test.ts` («cada pregunta usa exactamente los valores de la tabla»), `src/lib/embudo.test.ts`
  sigue en verde, `src/lib/lead.test.ts` («el flujo de escritura manda oferta en las 4 llamadas»). Sin ⚠ en el mapa.
- **Spec §6.2** (fila `/escritura/empezar`: contacto, 4 preguntas, celular, agenda; `src/app/escritura/empezar/page.tsx`,
  `src/components/funnel/`) · **§6.1** fila «Posicionamiento fijo» (nunca «IA que redacta» ni proveedores de IA).
- **Spec RN-17** (§6.4): quien es descartado queda en Supabase y en el CRM con `paso = preguntas` y el motivo; sus
  pantallas ofrecen los videos y la prueba gratis, no Instagram. La regla y los textos son del bloque 2; este bloque
  solo usa su resultado y muestra sus pantallas.
- **Spec RF-42** (§6.3, construido en #66): `leadSchema` acepta `oferta` y `respuestasEscritura`; `toLeadRow` los
  escribe solo si vienen (`src/lib/lead.ts`, `src/lib/supabase.ts`, medido). Las respuestas de la oferta viajan en
  `respuestasEscritura`, nunca en `respuestas` (spec de #66 RF-42 · S2; issue #66 §Respuestas RF-43 · P1: el rol de la
  oferta queda solo en Supabase).
- **Spec RF-12** (campo trampa: sin Pixel si viene lleno), **RF-13** (foco al título de cada paso), **RF-15** (hasta 4
  llamadas a `POST /api/lead`), **RF-17** y **RN-16** (la persona sigue avanzando aunque falle un servicio), **RF-23**
  (paso de contacto) y **RF-24** (celular solo para quien califica, 4.ª llamada con `paso = agenda`).
- Diseño `docs/embudo-escritura/01-diseno-construccion.md`: §3 filas «Flujo por pasos de la oferta» (`Funnel` con
  `oferta="escritura"`; preguntas y calificación en `src/lib/ofertas/escritura.ts`; cambio compatible en `Funnel.tsx`) y
  «Calificación» (`calificarEscritura`; `src/lib/calificacion.ts` sin cambios); §7 «Flujo por pasos» (casillas, campo
  trampa, UTM, celular y Pixel son los mismos); §12.2 (encabezado y contacto), §12.3 (las 4 preguntas), §12.4 (descarte)
  y §12.5 (celular y agenda: título y texto).
- Fuente visual: `docs/embudo-escritura/v0/flujo/` (solo forma; su `README.md` dice que la fábrica cambia su estado por
  el `Funnel` parametrizado).
- Skills: `reglas-proyecto` (textos literales solo en `src/content/`; tuteo; el lead nunca bloquea), `plataforma-datos`
  (Supabase primero, HubSpot después; valores de HubSpot exactos), `stack-app` (vitest en ambiente node, sin
  dependencias de testing; Server Component → Client Component solo con props serializables).
- Medido (FA-48), 16-dic-2026: no existen `src/app/escritura/`, `src/content/escritura.ts` ni `src/lib/ofertas/` (los
  crean los bloques 1 y 2). `Funnel.tsx` importa `preguntas`, `descarte` y `calificar` fijos y arma los 4 cuerpos del
  lead en línea; `Encabezado.tsx`, `ContactStep.tsx` y `ScheduleStep.tsx` leen sus textos fijos de `landing.ts`;
  `DiscardScreen` ya acepta `href`; `QuestionStep` ya es genérico (`Pregunta<V>`). `lead.ts` ya trae `OFERTAS`,
  `ROLES_ESCRITURA`, `OPERACIONES_ESCRITURA`, `MUTUARIAS_ESCRITURA` y `PLAZOS_ESCRITURA`.

## 3. Alcance
**SÍ**
- Página `/escritura/empezar` que muestra el `Funnel` con `oferta="escritura"` y metadatos propios (S5).
- `Funnel` recibe la oferta (prop opcional, cadena) y toma de su «flujo» los textos, las 4 preguntas, la calificación y
  las pantallas de descarte; sin oferta usa el flujo del Diagnóstico, idéntico a hoy.
- Flujo de la oferta: encabezado §12.2 (título y texto, sin la etiqueta, la lista ni el público del Diagnóstico),
  etiqueta del campo empresa «Estudio o empresa», las 4 preguntas §12.3 en orden `rol`, `operaciones`, `mutuarias`,
  `plazo`, título y texto de la agenda §12.5, y las pantallas de descarte que deja RN-17.
- Recorrido de 7 pantallas con barra «Paso n de 7»: contacto → 4 preguntas → celular (solo si califica) → agenda; el
  descartado va a su pantalla sin pasar por el celular.
- Los 4 cuerpos de `POST /api/lead` se arman en `src/lib/embudo.ts` (lógica pura) y, con la oferta, cada uno lleva
  `oferta: "escritura"`; las respuestas van en `respuestasEscritura` y nunca en `respuestas`.
- Mismo contacto, casillas, campo trampa, UTM, celular, Pixel (`Lead`, `Schedule`) y envío en segundo plano que hoy.
- Textos §12.2, §12.3 y §12.5 (agenda) en `src/content/escritura.ts`; si el bloque 1 ya los dejó ahí, se reutilizan
  sin duplicarlos.

**NO**
- La regla de calificación `calificarEscritura`, los textos y destinos de las pantallas de descarte (→ #74 · RN-17 ·
  Spec §6.4, bloque 2). Este bloque solo los conecta al `Funnel`.
- La URL de la agenda (`calendlyUrlEscritura`, `NEXT_PUBLIC_CALENDLY_URL_ESCRITURA`), el aviso «La agenda está en
  configuración» con la URL vacía y el webhook que guarda la cita (→ #74 · RF-47 · Spec §6.4, bloque 4).
- Pasar a `/escritura/gracias` al confirmar la reserva (→ #74 · RF-49 · Spec §6.4, bloque 6): en este bloque la reserva
  sigue yendo a `/gracias`.
- La landing `/escritura`, su botón de demo con UTM, el menú del sitio y las claves nuevas de `src/config/publico.ts`
  (→ #74 · RF-45 · Spec §6.4, bloque 1).
- Cambiar el servidor: `src/app/api/lead/route.ts`, `src/lib/lead.ts`, `src/lib/supabase.ts`, `src/lib/registroLead.ts`,
  `src/lib/hubspot.ts` (RF-42 ya está construido); crear o usar una propiedad u opción de HubSpot.
- Cambiar `/empezar`, `src/content/landing.ts`, `src/lib/calificacion.ts` o `src/lib/embudo.test.ts`; que `/empezar`
  mande `oferta` (P1).
- Cambiar `QuestionStep.tsx`, `CelularStep.tsx`, `DiscardScreen.tsx`, `ui.tsx`, `CalendlyInline.tsx` o `enviarLead.ts`.
- Copiar a `src/` código o textos de `docs/embudo-escritura/v0/flujo/` que el diseño §12 no fija (S4).
- Dependencias nuevas, incluidas las de testing.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/app/escritura/empezar/page.tsx` | crear | Server Component: `metadata` propia (S5) y `<Funnel oferta="escritura" />` |
| `src/components/funnel/Funnel.tsx` | modificar | prop `oferta?`; toma del flujo (`flujoDe`) textos, preguntas, calificación y descarte; los 4 cuerpos con los armadores de `embudo.ts` |
| `src/components/funnel/Encabezado.tsx` | modificar | sin oferta, igual que hoy; con el flujo de la oferta, solo título (`h1`) y texto §12.2 |
| `src/components/funnel/ContactStep.tsx` | modificar | etiqueta del campo empresa recibida por prop; por defecto la de `landing.ts` |
| `src/components/funnel/ScheduleStep.tsx` | modificar | título y texto de la agenda recibidos por props; por defecto los de `landing.ts` (la URL sigue igual: es de RF-47) |
| `src/lib/embudo.ts` | modificar | tipo `FlujoOferta`, `flujoDiagnostico`, `flujoDe`, `secuenciaDe`, `pasoTrasPlazo`, `leadDelContacto`, `leadDeLasPreguntas`, `leadDelCelular` (con `oferta` opcional) y `leadDelAgendado`; lo exportado hoy no cambia |
| `src/lib/ofertas/escritura.ts` | modificar | `PREGUNTAS_ESCRITURA` y `flujoEscritura` (lo crea el bloque 2 con `calificarEscritura`) |
| `src/content/escritura.ts` | modificar | textos §12.2, §12.3 y §12.5 (agenda) del flujo, si el bloque 1 no los dejó (lo crea el bloque 1) |
| `src/lib/ofertas/escritura.test.ts` | modificar | RF-46 · C1 a C4 (lo crea el bloque 2) |
| `src/lib/lead.test.ts` | modificar | RF-46 · C7 a C9 |
| `src/lib/embudo-oferta.test.ts` | crear | RF-46 · C5, C6, C10 y C11 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 74`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/74/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio.** Valores inventados comunes: contacto `{ nombre: "Cliente Prueba", email: "cliente.prueba@estudio-prueba.cl",
empresa: "Estudio Prueba", aceptaPrivacidad: true, consentimientoMarketing: false }`, fecha
`"2026-12-16T12:00:00.000Z"`, UTM `{ source: "instagram", content: "video-01" }`, respuestas que califican
`{ rol: "titular", operaciones: "6-15", mutuarias: "si", plazo: "este_mes" }`, celular `"+56911111111"`. Los nombres
de los casos llevan el prefijo «RF-46 ·» porque comparten archivo con otros bloques de la tanda. No hay mensaje de
error visible ni botón en vuelo: el lead sale en segundo plano y la persona sigue (Spec RF-17, RN-16; C10).

Preguntas y textos de la oferta (`src/lib/ofertas/escritura.ts`)
- **C1** · Dado `flujoEscritura` · Cuando la prueba lee sus preguntas · Entonces `PREGUNTAS_ESCRITURA` es
  `["rol", "operaciones", "mutuarias", "plazo"]`, `flujoEscritura.preguntas.map(p => p.id)` es igual, y los `value` de
  sus opciones son, en orden, `[...ROLES_ESCRITURA]`, `[...OPERACIONES_ESCRITURA]`, `[...MUTUARIAS_ESCRITURA]` y
  `[...PLAZOS_ESCRITURA]` de `src/lib/lead.ts`
  · **Verifica:** `src/lib/ofertas/escritura.test.ts` › «RF-46 · C1 · cada pregunta usa exactamente los valores de la tabla»
- **C2** · Dado `flujoEscritura.preguntas` · Cuando la prueba compara títulos y etiquetas · Entonces son exactamente:
  `rol` «¿Cuál es tu rol en el estudio?» con «Abogado/a titular o socio/a», «Abogado/a del estudio», «Procurador/a o
  asistente», «Estudiante u otro»; `operaciones` «¿Cuántas escrituras hacen al mes?» con «1 a 5», «6 a 15», «16 a 40»,
  «Más de 40», «Ninguna todavía»; `mutuarias` «¿Trabajan con mutuarias o bancos?» con «Sí, escrituramos para mutuarias
  o bancos», «A veces», «No hago escrituras con mutuo hipotecario»; `plazo` «¿Cuándo te gustaría empezar?» con «Este
  mes», «En 1 a 3 meses», «Solo estoy mirando»
  · **Verifica:** `src/lib/ofertas/escritura.test.ts` › «RF-46 · C2 · títulos y etiquetas de las 4 preguntas tal cual el diseño §12.3»
- **C3** · Dado `flujoEscritura` · Cuando la prueba lee sus textos · Entonces `oferta` es `"escritura"`;
  `encabezado` es `{ titulo: "Agenda tu demo de Escritura en un clic", texto: "Son 30 minutos por videollamada, con tu
  propia matriz si quieres. Antes, tres datos y cuatro preguntas para preparar la demo a tu medida." }`;
  `etiquetaEmpresa` es «Estudio o empresa»; `agenda` es `{ titulo: "Elige la hora de tu demo", texto: "Son 30 minutos
  por videollamada. Te llega la invitación a tu correo apenas reserves." }`; `calificar` es (`toBe`) `calificarEscritura`
  de RN-17; y ningún texto del flujo contiene «redacta» ni «Diagnóstico»
  · **Verifica:** `src/lib/ofertas/escritura.test.ts` › «RF-46 · C3 · encabezado, empresa, agenda y calificación de la oferta»
- **C4** · Dado `flujoEscritura.descarte` · Cuando la prueba lo lee · Entonces `noEsParaTi.titulo` es «Esto es para
  estudios que escrituran mutuos hipotecarios», `noEsParaTi.boton` «Ver cómo funciona» y `noEsParaTi.href`
  `"/escritura/videos"`; `noEsMomento.titulo` es «Cuando tengas la primera operación, aquí estamos» y `noEsMomento.boton`
  «Probar gratis 14 días»; y ninguno de los dos `href` es `undefined` ni `INSTAGRAM_URL` (une RN-17 con este bloque)
  · **Verifica:** `src/lib/ofertas/escritura.test.ts` › «RF-46 · C4 · el descarte de la oferta no manda a Instagram»

Recorrido (`src/lib/embudo.ts`)
- **C5** · Dado `flujoDe` · Cuando se llama con `undefined`, con `"diagnostico"` y con `"escritura"` · Entonces las dos
  primeras devuelven `flujoDiagnostico` y la tercera `flujoEscritura` (`toBe`); `flujoDiagnostico.oferta` es
  `undefined`; sus preguntas son (`toBe`) `preguntas.rol`, `preguntas.tamano`, `preguntas.proceso` y `preguntas.plazo`
  de `landing.ts`, en ese orden; `calificar` es (`toBe`) `calificar` de `src/lib/calificacion.ts`; `descarte` es (`toBe`)
  `descarte` de `landing.ts`; `etiquetaEmpresa` es «Empresa»; `agenda` es `{ titulo: pasoAgenda.titulo, texto:
  pasoAgenda.texto }`
  · **Verifica:** `src/lib/embudo-oferta.test.ts` › «RF-46 · C5 · sin oferta el flujo es el del Diagnóstico de hoy»
- **C6** · Dado `flujoEscritura` · Cuando se llama `secuenciaDe(flujoEscritura)` y `pasoTrasPlazo` con el resultado de
  `flujoEscritura.calificar` · Entonces la secuencia es `["contacto", "rol", "operaciones", "mutuarias", "plazo",
  "celular", "agenda"]` (7 pantallas); `secuenciaDe(flujoDiagnostico)` es igual a `SECUENCIA`; las respuestas que
  califican llevan a `"celular"`, con `rol: "otro"` a `"no_es_para_ti"` y con `plazo: "explorando"` a `"no_es_momento"`
  (une RN-17 con RF-24: el descartado no ve el celular)
  · **Verifica:** `src/lib/embudo-oferta.test.ts` › «RF-46 · C6 · 7 pantallas y solo quien califica ve el celular»

Los 4 cuerpos de `POST /api/lead`
- **C7** · Dado el contacto, la fecha, el UTM, las respuestas que califican y el celular comunes · Cuando se arman
  `leadDelContacto(contacto, fecha, utm, "escritura")`, `leadDeLasPreguntas(email, respuestas, "califica",
  "escritura")`, `leadDelCelular(email, "+56911111111", "escritura")` y `leadDelAgendado(email, "escritura")` ·
  Entonces son `toEqual` a, en orden: `{ email, paso: "contacto", nombre: "Cliente Prueba", empresa: "Estudio Prueba",
  aceptaPrivacidad: true, consentimientoMarketing: false, fechaConsentimiento: fecha, calificacion: "pendiente", utm,
  oferta: "escritura" }`; `{ email, paso: "agenda", respuestasEscritura: respuestas, calificacion: "califica", oferta:
  "escritura" }` (sin la clave `respuestas`); `{ email, paso: "agenda", telefono: "+56911111111", oferta: "escritura" }`;
  `{ email, paso: "agendado", calificacion: "califica", oferta: "escritura" }`. Cada uno pasa `leadSchema.safeParse`
  con `data.oferta === "escritura"`, y `toHubSpotProperties` del segundo ya parseado no trae `iapro_rol`, `iapro_plazo`,
  `iapro_tamano_empresa` ni `iapro_proceso_principal`
  · **Verifica:** `src/lib/lead.test.ts` › «RF-46 · C7 · el flujo de escritura manda oferta en las 4 llamadas»
- **C8** · Dado respuestas `{ rol: "otro", operaciones: "6-15", mutuarias: "si", plazo: "este_mes" }` · Cuando se arma
  `leadDeLasPreguntas(email, respuestas, "no_es_para_ti", "escritura")` · Entonces es `{ email, paso: "preguntas",
  respuestasEscritura: respuestas, calificacion: "no_es_para_ti", oferta: "escritura" }` y pasa `leadSchema`; con
  `"no_es_momento"` trae `paso: "preguntas"` y `calificacion: "no_es_momento"` (Spec RN-17: queda con el motivo)
  · **Verifica:** `src/lib/lead.test.ts` › «RF-46 · C8 · el descartado de la oferta queda en preguntas con su motivo»
- **C9** · Dado el contacto, la fecha y el UTM comunes y las respuestas del Diagnóstico `{ rol: "gerente", tamano:
  "51-200", proceso: "documentos", plazo: "1-3_meses" }` · Cuando se arman los 4 cuerpos sin oferta · Entonces son los
  de hoy: `{ email, paso: "contacto", nombre, empresa, aceptaPrivacidad: true, consentimientoMarketing: false,
  fechaConsentimiento, calificacion: "pendiente", utm }`; `{ email, paso: "agenda", respuestas, calificacion:
  "califica" }`; `{ email, paso: "agenda", telefono }`; `{ email, paso: "agendado", calificacion: "califica" }`; ninguno
  tiene la clave `oferta` ni `respuestasEscritura` (`"oferta" in cuerpo` es `false`); y con `utm` en `null` el primero no
  trae `utm` con valor
  · **Verifica:** `src/lib/lead.test.ts` › «RF-46 · C9 · sin oferta los 4 cuerpos son los de hoy»

Envío y estructura
- **C10** · Dado `fetch` simulado con `vi.stubGlobal` · Cuando se llama `enviarLead(leadDelContacto(contacto, fecha,
  utm, "escritura"), "")` · Entonces `fetch` recibe `"/api/lead"` con `method: "POST"` y un `body` cuyo JSON trae
  `oferta: "escritura"` y no trae `website`; con trampa `"bot"` el JSON trae `website: "bot"`; y con `fetch` que rechaza
  `Error("red caída")`, la promesa resuelve `undefined` sin lanzar (Spec RF-12, RF-17, RN-16)
  · **Verifica:** `src/lib/embudo-oferta.test.ts` › «RF-46 · C10 · el lead de la oferta sale con oferta y nunca bloquea»
- **C11** · Dado el texto de los archivos (lectura con `readFileSync`, como `src/lib/salidas-n8n.test.ts`) · Cuando la
  prueba lo busca · Entonces `src/app/escritura/empezar/page.tsx` contiene `<Funnel oferta="escritura" />` y
  `export const metadata`; `src/app/empezar/page.tsx` contiene `<Funnel />`; en `src/components/funnel/Funnel.tsx`
  ninguna línea con `from "@/content/landing"` nombra `preguntas`, `descarte`, `encabezado` ni `pasoAgenda`, no aparece
  `from "@/lib/calificacion"` ni el texto `paso: "`, y sí aparecen `leadDelContacto(`, `leadDeLasPreguntas(`,
  `leadDelCelular(`, `leadDelAgendado(`, `trackPixel("Lead")` y `trackPixel("Schedule")`;
  `src/components/funnel/ScheduleStep.tsx` no contiene `{pasoAgenda.titulo}` ni `{pasoAgenda.texto}`; y ningún archivo
  de §4 bajo `src/components/` o `src/app/` importa `@/lib/supabase`, `@/lib/hubspot` ni `@/lib/registroLead`
  · **Verifica:** `src/lib/embudo-oferta.test.ts` › «RF-46 · C11 · Funnel toma todo del flujo y /empezar sigue igual»
- **C12** · Dado la rama de la tanda · Cuando se corre `git diff origin/dev...HEAD -- src/app/empezar/page.tsx
  src/content/landing.ts src/lib/calificacion.ts src/lib/embudo.test.ts src/lib/calificacion.test.ts
  src/components/funnel/QuestionStep.tsx src/components/funnel/CelularStep.tsx src/components/funnel/DiscardScreen.tsx
  src/lib/enviarLead.ts ':(exclude).fabrica'` y después `pnpm vitest run src/lib/embudo.test.ts
  src/lib/calificacion.test.ts` · Entonces el diff sale vacío y vitest termina con código 0 y todos sus casos en verde
  (Spec RF-46: «`src/lib/embudo.test.ts` sigue en verde»; `/empezar` no cambia)
  · **Verifica:** los dos comandos y su salida (no es un test: mide que nada del Diagnóstico se tocó)
- **C13** · Dado `pnpm build` terminado · Cuando se corre `PORT=3100 pnpm start` en segundo plano, se espera 10 s y se
  guardan `curl -s http://localhost:3100/escritura/empezar` y `curl -s http://localhost:3100/empezar` · Entonces el HTML
  de `/escritura/empezar` contiene `<title>Agenda tu demo de Escritura en un clic`, «Son 30 minutos por videollamada, con
  tu propia matriz si quieres.», «Estudio o empresa», «¿A quién le enviamos la invitación?», «Paso 1 de 7» y
  `name="website"`, y no contiene «Descubre qué tareas de tu empresa puede hacer la IA por ti» ni «Diagnóstico gratuito
  · 30 minutos»; el HTML de `/empezar` contiene «Descubre qué tareas de tu empresa puede hacer la IA por ti» y
  `<title>Diagnóstico gratuito de automatización con IA`, y no contiene «Estudio o empresa» (`grep -c` de cada texto: ≥ 1
  o 0 según corresponda a cada lista; al final, `pkill -f "next start"`)
  · **Verifica:** los comandos de arriba; no va en vitest porque `Funnel` es un componente de cliente y el proyecto no
  tiene dependencias para renderizarlo en el ambiente node (skill `stack-app` §Tests)

## 6. Riesgos y supuestos
- **Riesgo de datos:** cada paso de `/escritura/empezar` en producción escribe en Supabase (`leads`: `oferta`, `rol`,
  `operaciones_mes`, `mutuarias`, `plazo`, `calificacion`, `paso_embudo`, `telefono`; el trigger suma `lead_eventos` y la
  salida `crm`) y en HubSpot (portal sin pruebas: contacto con `firstname`, `email`, `company`, `phone`,
  `lifecyclestage`, `iapro_paso_embudo`, `iapro_calificacion`, consentimiento y UTM). Es irreversible una vez desplegado.
  Ninguna propiedad ni valor nuevo llega a HubSpot: las respuestas de la oferta van solo en `respuestasEscritura` (C7).
  Con el mismo email en las dos ofertas, la fila es una y `rol` y `plazo` quedan con el último flujo (#66 RF-42 · S8).
  Las pruebas no tocan red (`fetch` simulado).
- **Riesgo de seguridad:** `Funnel` es de cliente: no importa nada de servidor (C11); ningún dato personal va en la URL
  (solo los `utm_*`); el campo trampa y el consentimiento siguen como hoy (C10, C13).
- **Riesgo de tanda:** hasta que el bloque 4 (RF-47) parametrice la URL, la agenda de `/escritura/empezar` carga el
  Calendly del Diagnóstico, y hasta el bloque 6 (RF-49) la reserva va a `/gracias`. Si alguno de esos bloques queda
  parcial, el PR no debe entrar así: lo vigila el bloque de integración (INT-1).
- **Nivel esperado:** este bloque es `bajo` por archivos (`src/components/**`, `src/lib/**`, una página; ninguno en
  `src/app/api/**`). La tanda sale al menos `medio` por `src/app/api/calendly/route.ts` (bloque 4) y por pasar de 400
  líneas. Lo subiría a `medio` por juicio tocar `src/lib/hubspot.ts`, `src/app/api/lead/route.ts` o mandar un valor
  nuevo a una propiedad de HubSpot (skill `plataforma-datos`); a `alto`, tocar `package.json`, el lockfile o
  `next.config.ts`.
- **S1** · Nombres que fija esta spec para que las pruebas los lean: `flujoEscritura` y `PREGUNTAS_ESCRITURA` en
  `src/lib/ofertas/escritura.ts`; `FlujoOferta`, `flujoDiagnostico`, `flujoDe`, `secuenciaDe`, `leadDelContacto`,
  `leadDeLasPreguntas` y `leadDelAgendado` en `src/lib/embudo.ts` (`leadDelCelular` y `pasoTrasPlazo` ya existen y
  conservan su firma: el 3.er argumento `oferta` es opcional). La página pasa la cadena `oferta="escritura"` (diseño
  §3) y `Funnel` elige el flujo con `flujoDe`: un Server Component no puede pasar funciones como `calificar` a un
  componente de cliente.
- **S2** · `calificarEscritura` es el nombre del diseño §3 fila «Calificación» y lo crea el bloque 2 (RN-17). Si ese
  bloque lo exporta con otro nombre, C3 compara con esa exportación.
- **S3** · El bloque 1 (RF-45) crea `src/content/escritura.ts` con su prueba «cada texto … está tal cual en §12». Los
  textos del flujo (§12.2, §12.3, §12.5 agenda) se agregan ahí con la forma `Pregunta<V>` de `landing.ts`
  (`id`, `titulo`, `opciones: { value, label }[]`) para que `QuestionStep` los muestre sin cambios; si el bloque 1 ya
  los dejó, se reutilizan. Las specs de los bloques 1, 2, 4 y 6 aún no estaban escritas al redactar esta (fase «solo
  specs»): cada línea del NO cita la fila de la Spec que lo pone en ese bloque, y el bloque de integración lo comprueba.
- **S4** · El v0 del flujo usa «Tu nombre», «Tu email de trabajo» y «Quiero recibir ideas y casos por correo»; manda el
  diseño §12.2 («mismos campos y textos de `landing.ts`»): solo cambia la etiqueta de la empresa. El mensaje de error
  del campo sigue siendo «Escribe el nombre de tu empresa.» y el celular usa `pasoCelular` sin cambios (§12.5).
- **S5** · La Spec no fija los metadatos de `/escritura/empezar`; sin ellos la pestaña diría «Diagnóstico gratuito de
  automatización con IA», contra el posicionamiento de §6.1. Se usan el título y el texto de §12.2 (`title` = título,
  `description` = texto), como RF-45 pide «metadatos propios» para la landing.
- **S6** · `/empezar` sigue sin mandar `oferta` (Spec RF-46 «`/empezar` no cambia» y C9; Spec RF-42 «solo si vienen»).
  Ver P1.
- **S7** · El redactor no tiene terminal en esta etapa: los comandos de C12 y C13 no se corrieron; rutas y nombres se
  comprobaron con Glob, Grep y lectura (`ui.tsx` arma «Paso 1 de 7» en un solo nodo de texto; `layout.tsx` agrega
  « · iapro» al título con su plantilla, por eso C13 busca solo el comienzo del `<title>`).

## 7. Preguntas abiertas
- P1 · Sergio respondió en #66 (RF-42 · P1) «la oferta más reciente manda», pero la Spec RF-46 dice que `/empezar` no
  cambia y RF-42 que la oferta se escribe solo si viene: quien pasa por `/escritura/empezar` y después por `/empezar` con
  el mismo correo queda con `oferta = escritura`. ¿Debe `/empezar` mandar `oferta: "diagnostico"`? · **Bloquea:** no
  (gana la Spec en este bloque: C9 y C12) · **Se resuelve con:** respuesta de Sergio en el issue; si dice que sí, es un
  cambio de una línea en `flujoDiagnostico` y en el caso C9, y la Spec RF-46 cambia su «no cambia».
- P2 · Para la agenda de la oferta, el diseño §12.5 dice «sinConfigurar: los de `landing.ts`», cuyo texto termina «…
  coordinar la hora de tu diagnóstico». ¿Se acepta la palabra «diagnóstico» en el aviso de la oferta o lleva un texto
  propio? · **Bloquea:** no (es del bloque 4, RF-47) · **Se resuelve con:** respuesta de Sergio y diseño §12.5.

## 8. Fuera de la Spec
- El wordmark «iapro» del encabezado del embudo (`SiteHeader.tsx`) lleva a `/empezar` también desde
  `/escritura/empezar`; la Spec no dice adónde debe llevar en la oferta. No entra.
- «Móvil a 375 px sin desborde» (notas del issue): no es criterio de RF-46; lo mira el revisor de interfaz con la regla
  de la skill `stack-app`.
- El título del iframe del calendario («Calendario para agendar el diagnóstico») no tiene texto de la oferta en el
  diseño §12; es de la agenda (RF-47).

# Spec · bloque 3/5 · S4 y boletín mensual, con su alta desde el pie del sitio (tarea 153)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-66 · C1». -->

- **Bloque:** 3/5 · **RF:** RF-66 · **Base:** no

---

<!-- 01-spec-RF-66.md -->
# Spec · tarea 153 · bloque 3 · RF-66 · Segmento S4 y boletín mensual, con su alta desde el pie del sitio

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #153 (tanda, bloque 3 de 5) · rehecha con
  la sección «Respuestas» del issue (RF-66 · P1 a P4)

## 1. Objetivo
Quien quedó «no es para ti» (S4) y quien se suscribe desde el pie del sitio reciben un solo correo al mes, el mismo
para todos, con un caso y una idea, sin venta ni botón de agenda. El pie de la Home y de `/documentos` suma el
formulario del boletín (email y dos casillas), que guarda por `POST /api/lead` sin preguntas ni teléfono y sin pisarle
la calificación a quien ya es lead. Cierra TBD-16; lo decide la app leyendo Supabase y n8n solo transporta.

## 2. Contexto (fuentes)
- **Spec RF-66** (§2.7): un solo correo al mes con un caso y una idea, sin venta ni llamado a agendar, **igual para S4 y
  para quien se suscribe desde el pie**; el formulario del pie pide el email y la casilla de marketing y guarda el lead
  con `calificacion = no_es_para_ti` y `correo_secuencia = 's4'` por `POST /api/lead`, sin preguntas ni teléfono. Sus
  pruebas nombradas: `src/lib/correos/secuencia-diagnostico.test.ts` («S4 recibe solo el boletín», «el boletín no lleva
  llamado a agendar») y `src/lib/lead.test.ts` («el alta del boletín no pide teléfono ni preguntas») → C1, C17, C18.
- **Spec TBD-16** (§5, cerrado): «Pasa a RF-66 … el formulario pide la casilla de marketing». **RN-24** (§2.7): `s4`
  quien tiene `calificacion = no_es_para_ti` o se suscribió al boletín; `ninguna` sin consentimiento. **RN-25**: un
  correo de marketing cada 2 días por persona, sumando todo. **RN-11** (§2.6): horario hábil. **RN-13**: enlaces con
  token, sin datos personales en la URL. **RN-27**: la baja manda. **§2.7.1**: textos en `src/content/email-campana.ts`,
  literales del diseño §6, con el saludo, el pie legal, la baja y el escape de §2.6.1; un caso real solo con
  `confirmado: true`, si no, el bloque genérico.
- **Spec RN-05** (§1.3): sin aceptar la política de privacidad no se guarda ningún dato de contacto. **RN-04**:
  `lifecyclestage = lead` solo al crear el contacto (paso de contacto). **RF-12**: campo trampa. **RF-14**: zod en
  `POST /api/lead`, campos desconocidos se descartan. **RF-17**: si un servicio falla, la persona sigue y el lead queda
  en los logs. **RF-22**: el consentimiento de marketing con su fecha y hora.
- **Respuestas del issue** (`issue.md` §Respuestas), que mandan sobre la spec anterior:
  - **RF-66 · P1**: dos casillas, la de privacidad obligatoria con el texto que ya usa `/empezar`, y la de marketing.
  - **RF-66 · P2**: los mismos textos de `/empezar` para el email y la casilla de marketing; botón «Suscribiendo…»
    mientras envía; «Listo, te llega el próximo caso del mes.» al terminar; el mismo aviso de error de red que ya usa
    el formulario del embudo (ver P1 de §7: ese aviso no existe).
  - **RF-66 · P3**: si el email ya es un lead, solo se guarda la casilla de marketing con su fecha; conserva su
    calificación y su segmento y recibe lo de su segmento, no el boletín.
  - **RF-66 · P4**: el boletín sale del mismo banco que rota S3, en el mismo orden para todos; quien viene del pie no
    tiene proceso y le toca la rotación general.
- **Cuerpo del issue** («Notas»): «El boletín de S4 es el mismo del pie del sitio y cierra TBD-16: nunca lleva oferta ni
  botón de agenda. El alta desde el pie usa POST /api/lead con calificacion = no_es_para_ti y correo_secuencia = s4,
  pide solo el email y la casilla de marketing … sin la casilla no se guarda nada (RN-05 y RN-27)». «Todo con fetch y
  reloj simulados».
- **Diseño** `docs/campana-marketing/01-diseno-construccion.md` (la Spec manda sobre él, línea 10): D7 (línea 28, un
  solo boletín para S4 y el pie); §3 fila S4 (línea 104); §4 `boletin_ultimo_envio` (línea 140); §6 reglas de lectura
  (líneas 172-177); **§6.6** (líneas 292-312: asunto «Un caso real de IA aplicada a PyMEs · <mes>», vista previa,
  cuerpo con «[El caso del mes]» y «[Para copiar]», línea final, `utm_content = boletin-<aaaa-mm>`, «Nunca lleva botón de
  agenda ni oferta»); §8 (líneas 357-370).
- **Copy del pie**: `docs/contenido/sitio-iapro-v3.md` §2.10 (líneas 374-382): título «Un caso real de IA aplicada a
  PyMEs, cada mes en tu correo.» y botón «Suscribirme».
- **Código medido (FA-48, 31-dic-2026):**
  - El formulario del embudo no muestra ningún aviso de red: `enviarLead` (`src/lib/enviarLead.ts:13-15`) traga el
    error y la persona avanza; ningún texto de `src/content/` habla de conexión o de reintentar (Grep «Intenta|conexi»).
  - `leadSchema` (`src/lib/lead.ts:114-144`) exige la privacidad solo en `paso = contacto`; no conoce `correoSecuencia`.
    `toLeadRow` (`src/lib/supabase.ts:27-63`) no escribe ninguna columna `correo_*`. `registrarLead`
    (`src/lib/registroLead.ts:28-74`) hace upsert por email con `merge-duplicates`: con el alta del pie tal cual,
    pisaría la calificación de un lead existente (lo que P3 prohíbe).
  - La búsqueda por email sin email en la URL ya existe: `POST /rest/v1/rpc/lead_por_email` con `{ p_email }`
    (`supabase/migrations/20261216120000_lead_por_email.sql`), usada por `src/lib/conversion.ts:245-265`.
  - `toHubSpotProperties` (`src/lib/hubspot.ts:12-42`) manda `lifecyclestage = lead` con `paso = contacto` y siempre
    `iapro_paso_embudo`.
  - `segmentoDe` (`src/lib/correos/segmentos.ts:117-160`) ya da `s4` a `calificacion = no_es_para_ti` con
    consentimiento y `oferta = diagnostico` (default de la columna, `20261214120000_embudo_escritura.sql:7`).
  - `pasadaSecuenciaDiagnostico` (`src/lib/correos/secuencia-diagnostico.ts:652-665`) corre S1 y S2 con la compuerta de
    la importación y de RN-11; `entregarCorreo` (`:491-541`) y `armarSalidaCorreo` (`:400-433`) se reutilizan.
  - `clicNoCuenta` (`src/lib/correos/motor.ts:72-80`) filtra el clic de robot con `correo_ultimo_envio`, y
    `puedeRecibirMarketing` (`src/lib/correos/frecuencia.ts:20-24`) recibe una lista de fechas.
  - `src/lib/integracion-campana.test.ts:736-737` y `:825` esperan que DANI (`s4`) no reciba ningún correo: con el
    boletín esas aserciones quedan falsas.
  - `src/lib/sitio.test.ts:195-198` («sin boletín, sin /seguridad y sin Términos») prohíbe «Suscribirme».
- **Specs hermanas (DF-063):** `.fabrica/tareas/153/01-spec-RN-27.md` (bloque 1) deja en su SÍ el catálogo de S3 con
  `confirmado`, su bloque genérico (C10, C11) y la salida de `baja` al marcar la casilla otra vez (C3), y en su NO deja a
  este bloque el boletín y el alta del pie (línea 90). `.fabrica/tareas/153/01-spec-RF-97.md` (bloque 4) reconoce
  `boletin-<aaaa-mm>` en el webhook (SÍ línea 45; C3 a C5, C8). `.fabrica/tareas/153/01-spec-RF-65.md` (bloque 2) deja
  S4 a este bloque (NO línea 74). Grep `→ #153` en las demás tareas: `151/01-spec-RF-62.md:123` (el alta del boletín con
  `correo_secuencia = 's4'`), `151/01-spec-RN-25.md:208-211` (el boletín cuenta para RN-25),
  `151/01-spec-RN-24.md:357-363` (quien está en `s4` con `oferta = escritura` sigue recibiendo el boletín) y
  `152/01-spec-RF-64.md:59` (los textos de S4 y del boletín): los cuatro están en el SÍ.
- RO-03 (`docs/brain/reglas/tests.md`): prueba «tal cual» contra el documento de donde sale cada texto. Skills
  `reglas-proyecto` (§Textos y tono, §Ley 21.719), `plataforma-datos` (email nunca en la URL, upsert por email,
  HubSpot sin propiedades nuevas), `plataforma-automatizacion` (la app decide, cola `salidas`), `stack-app` (textos en
  `src/content/`, tests co-ubicados, sin dependencias nuevas).
- Sin ⚠ en el mapa para RF-66. Sin adjuntos.

## 3. Alcance
**SÍ**
- **`POST /api/lead` acepta el alta del boletín**: un cuerpo con `correoSecuencia: "s4"`, `paso: "contacto"`,
  `calificacion: "no_es_para_ti"`, `aceptaPrivacidad: true` y `consentimientoMarketing: true`. Sin teléfono, nombre,
  empresa ni preguntas: si vienen, se descartan. Sin la privacidad o sin la casilla de marketing responde 400 y no
  guarda nada. Un cuerpo sin `correoSecuencia` (el del embudo) se valida y se guarda igual que hoy.
- **Email nuevo**: queda en `leads` con `calificacion = no_es_para_ti`, `correo_secuencia = 's4'`, el consentimiento con
  su fecha y la privacidad aceptada, y en HubSpot como contacto nuevo con `lifecyclestage = lead`,
  `iapro_paso_embudo = contacto` e `iapro_calificacion = no_es_para_ti` (supuesto S1). Sin propiedad nueva en HubSpot.
- **Email que ya es lead** (Respuesta P3): solo se guarda `consentimiento_marketing = true` y `fecha_consentimiento`;
  no cambia su calificación, su segmento, su paso ni su etapa, ni en Supabase ni en HubSpot.
- **Supabase caído o sin configurar**: el alta queda completa en los logs, HubSpot recibe solo el consentimiento
  (supuesto S2) y la respuesta es 202 (RF-17).
- **El formulario del pie** (`BoletinPie`), solo en el pie del sitio (`esRutaDelSitio`): título y botón del copy
  §2.10; email, casilla de privacidad obligatoria y casilla de marketing con los textos de `/empezar` (Respuestas P1 y
  P2), la de marketing sin marcar; campo trampa (RF-12); validación en el navegador con los mensajes de `/empezar`;
  botón deshabilitado con «Suscribiendo…» mientras envía y «Listo, te llega el próximo caso del mes.» al terminar.
- **El correo del boletín** en `src/content/email-campana.ts`: asunto, vista previa, saludo, «el caso del mes», «para
  copiar», firma, línea final y pie legal con la baja, literales del diseño §6.6, con el escape de §2.6.1 y **sin**
  botón ni enlace de agenda.
- **El contenido del mes** (Respuesta P4): sale del catálogo de S3 que deja el bloque 1, en una sola rotación general
  igual para todos (supuesto S4); sin ningún caso confirmado va el mismo bloque genérico que el quincenal de S3.
- **La pasada mensual de S4** dentro de `pasadaSecuenciaDiagnostico`: a quien está en `s4` con consentimiento y sin
  estado de salida, una vez por mes calendario de Chile (código `boletin-<aaaa-mm>`), con RN-25 y RN-11; sale por la cola
  como `correo` de tipo `secuencia`, con clave `secuencia:<lead>:boletin-<aaaa-mm>`, y deja `boletin_ultimo_envio`,
  `correo_ultimo_envio` (supuesto S5) y su fila `enviado` en `correo_eventos`. Tope de 50 por pasada.
- Ajustar las pruebas viejas que el boletín vuelve falsas: `src/lib/sitio.test.ts:195-198` (TBD-16 pasó a RF-66) y las
  aserciones de DANI en `src/lib/integracion-campana.test.ts:736-737` y `:825`.

**NO**
- La salida de `baja` de quien vuelve a marcar la casilla, el catálogo de casos de S3 con su `confirmado` y su bloque
  genérico (→ #153 bloque 1 · Spec RN-27 y §2.7.1; en el SÍ de `.fabrica/tareas/153/01-spec-RN-27.md:66-83`). Este
  bloque solo guarda el consentimiento; la pasada de segmentos de ese bloque decide si la persona sale de la baja.
- S3: su cadencia, su rotación por proceso, la invitación y la pausa (→ #153 bloque 2 · Spec RF-65; en el SÍ de
  `.fabrica/tareas/153/01-spec-RF-65.md:42-68`).
- Medir en `POST /api/email/brevo` los eventos de `boletin-<aaaa-mm>` (→ #153 bloque 4 · Spec RF-97; en el SÍ de
  `.fabrica/tareas/153/01-spec-RF-97.md:44-58`).
- Cambiar `src/app/api/lead/route.ts`, `src/lib/salidas.ts`, `src/lib/correos/segmentos.ts`, `src/lib/embudo.ts`,
  `src/lib/enviarLead.ts`, `n8n/**`, una migración (la columna `boletin_ultimo_envio` ya está en
  `20261230120000_campana_segmentos.sql`), `content/legal/privacidad.md` (Brevo ya está, TBD-12) o la Spec.
- Crear una propiedad u opción de HubSpot (D4; el cupo va en 9 de 10).
- Un evento del Pixel o un UTM propio para el alta del pie; el formulario en el pie del embudo (`/empezar`,
  `/escritura/*`).
- Cambiar textos de `/empezar` (`src/content/landing.ts`) o de S1, S2 y S3; editar `docs/contenido/sitio-iapro-v3.md`,
  el diseño o `docs/brain/`.
- Leer `asistio`, `correo_paso` o `correo_agendo_desde` en S4, o cambiar su `correo_estado`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/lead.ts` | modificar | `leadSchema`: `correoSecuencia` (solo `"s4"`), sus reglas (paso contacto, privacidad, marketing, `no_es_para_ti`) y el descarte de nombre, empresa, teléfono, respuestas y oferta en el alta |
| `src/lib/lead.test.ts` | modificar | C1 y C3 |
| `src/lib/supabase.ts` | modificar | `toLeadRow` escribe `correo_secuencia`; si hace falta, la búsqueda por `rpc/lead_por_email` y el `PATCH` por id |
| `src/lib/supabase.test.ts` | modificar | C2 |
| `src/lib/registroLead.ts` | modificar | el alta del boletín: lead nuevo, lead existente y Supabase caído (C4 a C6) |
| `src/lib/registroLead.test.ts` | modificar | C4 a C6 |
| `src/lib/hubspot.ts` | modificar | solo si hace falta para mandar únicamente las propiedades del consentimiento (C5, C6), sin cambiar lo que `processLead` manda hoy |
| `src/lib/hubspot.test.ts` | modificar | solo junto con la fila de arriba; las pruebas actuales siguen sin editarse |
| `src/lib/boletin.ts` | crear | `boletinSchema`, `leadDelBoletin` y `suscribirBoletin` (navegador) |
| `src/lib/boletin.test.ts` | crear | C7 a C10 |
| `src/components/BoletinPie.tsx` | crear | `BoletinPie` (estado y envío) y `BoletinPieVista` (lo que se ve en cada estado) |
| `src/components/SiteFooter.tsx` | modificar | monta `BoletinPie` en el pie del sitio |
| `src/content/sitio.ts` | modificar | `boletinPie`: título, botón, «Suscribiendo…» y «Listo…» |
| `src/lib/sitio.test.ts` | modificar | C11 y C12; la prueba de las líneas 195-198 deja de prohibir «Suscribirme» |
| `src/content/email-campana.ts` | modificar | textos del boletín (§6.6), `codigoBoletin`, rotación general y `armarCorreoBoletin` |
| `src/content/email-campana.test.ts` | modificar | C13 a C16 |
| `src/lib/correos/secuencia-diagnostico.ts` | modificar | lectura de `s4`, decisión mensual, armado y pasada S4 con `entregarCorreo` |
| `src/lib/correos/secuencia-diagnostico.test.ts` | modificar | C17 a C24 |
| `src/lib/integracion-campana.test.ts` | modificar | C25: solo las aserciones de DANI de las líneas 736-737 y 825 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 153`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes (inventados): `F` = `"2027-02-01T12:59:00.000Z"`; `A` = `2027-02-01T13:00:00Z` (lunes
10:00 en Chile); `ALTA` = `{ email: "pedro@ejemplo.cl", paso: "contacto", aceptaPrivacidad: true,
consentimientoMarketing: true, fechaConsentimiento: F, calificacion: "no_es_para_ti", correoSecuencia: "s4" }`; uuid
`U` = `00000000-0000-4000-8000-000000000066`; Supabase `https://abcdefghijklmnopqrst.supabase.co` y HubSpot con `fetch`
simulado (como `fetchPorHost` de `registroLead.test.ts`). Lead `B` de la pasada = `{ id: "lead-s4", email:
"pedro@ejemplo.cl", nombre: "Pedro Prueba", empresa: null, oferta: "diagnostico", calificacion: "no_es_para_ti",
proceso_principal: null, consentimiento_marketing: true, correo_secuencia: "s4", correo_estado: null,
correo_ultimo_envio: null, boletin_ultimo_envio: "2027-01-04T14:00:00Z", citas: [], correo_eventos: [] }`; la pasada
corre con `importacionS1Hecha: true`, `sitio = https://sitio-prueba.cl`, un secreto de prueba y un `fetch` que responde
`B` a todo `GET /rest/v1/leads?` (salvo que el criterio diga otra cosa), 201 a todo `POST` y 204 a todo `PATCH`.

- **C1** · Dado `ALTA` y, aparte, `ALTA` con `telefono: "+56900000000"`, `nombre: "Pedro"`, `empresa: "Empresa
  Prueba"`, `respuestas: { rol: "dueno" }` y `oferta: "escritura"` · Cuando se llama `leadSchema.safeParse` con cada uno
  · Entonces los dos dan `success: true`, `data.email` es `"pedro@ejemplo.cl"` y el segundo no trae las claves
  `telefono`, `nombre`, `empresa`, `respuestas`, `respuestasEscritura` ni `oferta`
  · **Verifica:** `src/lib/lead.test.ts` › «RF-66 · C1 · el alta del boletín no pide teléfono ni preguntas»
- **C2** · Dado `leadSchema.parse(ALTA)` y `A` · Cuando se llama `toLeadRow` · Entonces devuelve exactamente `{ email:
  "pedro@ejemplo.cl", paso_embudo: "contacto", calificacion: "no_es_para_ti", consentimiento_marketing: true,
  fecha_consentimiento: F, privacidad_aceptada_en: "2027-02-01T13:00:00.000Z", correo_secuencia: "s4" }`; y con el
  cuerpo que arma `leadDelContacto` del embudo (sin `correoSecuencia`) la fila no tiene la clave `correo_secuencia`
  · **Verifica:** `src/lib/supabase.test.ts` › «RF-66 · C2 · la fila del alta del boletín»
- **C3** · Dado `ALTA` con un cambio cada vez: (a) `aceptaPrivacidad: false`, (b) `consentimientoMarketing: false`, (c)
  sin `consentimientoMarketing`, (d) `calificacion: "califica"`, (e) `paso: "preguntas"`, (f) `correoSecuencia: "s1"` ·
  Cuando se llama `leadSchema.safeParse` · Entonces los seis dan `success: false`; `erroresPorCampo` da en (a)
  `aceptaPrivacidad: "Para continuar debes aceptar la política de privacidad."`, en (b) y (c) la clave
  `consentimientoMarketing`, en (d) la clave `calificacion`, y en (f) la clave `correoSecuencia`
  · **Verifica:** `src/lib/lead.test.ts` › «RF-66 · C3 · sin privacidad o sin la casilla de marketing no se guarda nada»
- **C4** · Dado Supabase que responde `[]` a `POST /rest/v1/rpc/lead_por_email` y 201 al resto, y HubSpot 200 ·
  Cuando se llama `registrarLead(leadSchema.parse(ALTA), …)` con `ahora` = `A` · Entonces, en este orden: 1 `POST` a
  `/rest/v1/rpc/lead_por_email` con cuerpo `{ p_email: "pedro@ejemplo.cl" }`; 1 `POST` a
  `/rest/v1/leads?on_conflict=email` con la fila exacta de C2; 1 upsert a HubSpot cuyas `properties` son exactamente
  `{ email: "pedro@ejemplo.cl", lifecyclestage: "lead", iapro_paso_embudo: "contacto", iapro_calificacion:
  "no_es_para_ti", iapro_consentimiento_marketing: "true", iapro_fecha_consentimiento: F }`; y la marca `{ email,
  hubspot_sincronizado: true, hubspot_intento_en: "2027-02-01T13:00:00.000Z" }`; responde `status: 200`, y ninguna URL
  pedida contiene `@` ni `%40`
  · **Verifica:** `src/lib/registroLead.test.ts` › «RF-66 · C4 · un email nuevo queda en s4 y en HubSpot como lead»
- **C5** · Dado Supabase que responde `[{ id: U, oferta: "diagnostico", email: "pedro@ejemplo.cl" }]` a
  `rpc/lead_por_email` y 204 o 201 al resto, y HubSpot 200 · Cuando se llama `registrarLead(leadSchema.parse(ALTA), …)`
  · Entonces hay 1 `PATCH` a `/rest/v1/leads?id=eq.00000000-0000-4000-8000-000000000066` con cuerpo exactamente
  `{ consentimiento_marketing: true, fecha_consentimiento: F }`; las `properties` enviadas a HubSpot son exactamente
  `{ email: "pedro@ejemplo.cl", iapro_consentimiento_marketing: "true", iapro_fecha_consentimiento: F }`; y ningún
  cuerpo enviado a Supabase ni a HubSpot contiene `no_es_para_ti`, `"s4"`, `calificacion`, `correo_secuencia`,
  `paso_embudo`, `iapro_paso_embudo` ni `lifecyclestage`
  · **Respuesta:** issue.md §Respuestas RF-66 · P3
  · **Verifica:** `src/lib/registroLead.test.ts` › «RF-66 · C5 · un lead que ya existe solo guarda la casilla de marketing»
- **C6** · Dado Supabase que responde 500 a toda llamada (y, en otra pasada, `supabase: null`), y HubSpot 200 · Cuando
  se llama `registrarLead(leadSchema.parse(ALTA), …)` · Entonces no lanza, responde `status: 202` con
  `guardadoEnSupabase: false`; no hay ningún `POST` a `/rest/v1/leads` ni `PATCH`; HubSpot recibe exactamente las
  `properties` de C5; y el logger recibe una línea JSON con `evento: "lead_supabase_fallido"` (con `null`,
  `evento: "lead_sin_supabase"`) que trae la fila de C2
  · **Verifica:** `src/lib/registroLead.test.ts` › «RF-66 · C6 · Supabase caído: el alta queda en los logs y no pisa nada»
- **C7** · Dado el formulario `{ email: "pedro@", aceptaPrivacidad: false, consentimientoMarketing: false }` y, aparte,
  `{ email: " Pedro@Ejemplo.cl ", aceptaPrivacidad: true, consentimientoMarketing: true }` · Cuando se valida con
  `boletinSchema` y se arma `leadDelBoletin(formulario válido, F)` · Entonces el primero falla con `email: "Escribe un
  email válido, por ejemplo nombre@tuempresa.cl."`, `aceptaPrivacidad: "Para continuar debes aceptar la política de
  privacidad."` y la clave `consentimientoMarketing`; el segundo pasa; y `leadDelBoletin` devuelve exactamente `ALTA`,
  que `leadSchema` acepta
  · **Respuesta:** issue.md §Respuestas RF-66 · P1 y P2
  · **Verifica:** `src/lib/boletin.test.ts` › «RF-66 · C7 · el formulario pide email, privacidad y marketing»
- **C8** · Dado un `enviar` simulado y el formulario de C7 con datos inválidos · Cuando se llama `suscribirBoletin` ·
  Entonces `enviar` no se llama y devuelve `estado: "inicial"` con los errores de C7; con el formulario válido y la
  trampa `"x"`, `enviar` se llama una vez con `(leadDelBoletin(formulario, <ahora ISO>), "x")` y devuelve
  `estado: "listo"`; y con el `enviar` por defecto (`enviarLead`) y `fetch` global que rechaza con `TypeError("Failed to
  fetch")`, `fetch` se llama una vez a `/api/lead` con un cuerpo que trae `"correoSecuencia":"s4"` y la función
  devuelve `estado: "listo"` (supuesto S3)
  · **Respuesta:** issue.md §Respuestas RF-66 · P2
  · **Verifica:** `src/lib/boletin.test.ts` › «RF-66 · C8 · el envío no deja a la persona esperando»
- **C9** · Dado `renderToStaticMarkup(createElement(BoletinPie))` · Cuando se lee el HTML · Entonces contiene «Un caso
  real de IA aplicada a PyMEs, cada mes en tu correo.», «Email de trabajo», `placeholder="nombre@tuempresa.cl"`,
  `type="email"`, «Acepto la », un enlace `href="/legal/privacidad"` con «política de privacidad», «Quiero recibir ideas
  y casos de automatización por email.», exactamente 2 `type="checkbox"` y ninguno `checked`, un input
  `name="website"` y un botón «Suscribirme»; y no contiene `type="tel"`, «Nombre» ni «Empresa»
  · **Respuesta:** issue.md §Respuestas RF-66 · P1 y P2
  · **Verifica:** `src/lib/boletin.test.ts` › «RF-66 · C9 · el formulario del pie con los textos de /empezar»
- **C10** · Dado `BoletinPieVista` · Cuando se renderiza con `estado: "enviando"`, con `estado: "listo"` y con
  `estado: "inicial"` y los errores de C7 · Entonces con `enviando` el botón tiene `disabled` y dice «Suscribiendo…»
  (sin «Suscribirme»); con `listo` contiene «Listo, te llega el próximo caso del mes.» y no contiene ningún botón
  «Suscribirme»; con errores contiene «Revisa los campos marcados para continuar.», «Escribe un email válido, por ejemplo
  nombre@tuempresa.cl.», «Para continuar debes aceptar la política de privacidad.» y la casilla de marketing con
  `aria-invalid="true"` (supuesto S6)
  · **Respuesta:** issue.md §Respuestas RF-66 · P2
  · **Verifica:** `src/lib/boletin.test.ts` › «RF-66 · C10 · enviando, listo y errores»
- **C11** · Dado `docs/contenido/sitio-iapro-v3.md` leído del disco · Cuando se comparan los textos de `boletinPie`
  (`src/content/sitio.ts`) · Entonces `boletinPie.titulo` y `boletinPie.boton` están tal cual en ese documento;
  `boletinPie.enviando` es «Suscribiendo…» y `boletinPie.listo` es «Listo, te llega el próximo caso del mes.» (fuente:
  la Respuesta, no el copy, RO-03); la prueba de la línea 195 sigue prohibiendo `/seguridad` y «Términos» en `{ home,
  documentos, menuSitio, pieSitio }`; y `grep -nE "Quiero recibir ideas|Acepto la |Email de trabajo|Revisa los campos"
  src/content/sitio.ts src/components/BoletinPie.tsx` no imprime nada (los textos de `/empezar` se importan de
  `landing.ts`, no se copian)
  · **Respuesta:** issue.md §Respuestas RF-66 · P2
  · **Verifica:** `src/lib/sitio.test.ts` › «RF-66 · C11 · los textos del boletín del pie» y ese comando
- **C12** · Dado el texto de `src/components/SiteFooter.tsx` leído del disco · Cuando se busca `<BoletinPie` ·
  Entonces aparece exactamente una vez, después de `esRutaDelSitio(pathname)` y antes del último `return (` (el pie del
  embudo), y el archivo importa `BoletinPie` de `@/components/BoletinPie`
  · **Verifica:** `src/lib/sitio.test.ts` › «RF-66 · C12 · el boletín va solo en el pie del sitio»
- **C13** · Dado el diseño §6 normalizado como en `disenoNormalizado` de `email-campana.test.ts` · Cuando se buscan los
  textos fijos del boletín de `email-campana.ts` · Entonces aparecen en él: el comienzo del asunto «Un caso real de IA
  aplicada a PyMEs · », la vista previa «Qué se automatizó, qué cambió y qué puedes copiar.» y la línea final «Recibes
  esto porque pediste casos de automatización. Te das de baja en un clic abajo.»
  · **Verifica:** `src/content/email-campana.test.ts` › «RF-66 · C13 · los textos del boletín están tal cual en el diseño §6.6»
- **C14** · Dado `DATOS` de `email-campana.test.ts` y un catálogo inyectado con una sola entrada confirmada `{ asunto:
  "Asunto de prueba", caso: "Caso de prueba.", idea: "Idea de prueba.", confirmado: true }` · Cuando se llama
  `armarCorreoBoletin(new Date("2027-02-01T13:00:00Z"), DATOS, catálogo)` · Entonces el asunto es «Un caso real de IA
  aplicada a PyMEs · febrero», la vista previa la de C13, y el texto contiene en este orden «Hola Ana:», «Caso de
  prueba.», «Idea de prueba.», «Equipo iapro», la línea final de C13, `DATOS.enlaceBaja` y `DATOS.enlacePrivacidad`; ni
  el texto ni el HTML contienen `DATOS.enlaceAgenda`, `/agendar`, «Elegir», «agendar», «Agendar» ni «Asunto de prueba»;
  con `nombre: ""` el texto empieza con «Hola:»
  · **Verifica:** `src/content/email-campana.test.ts` › «RF-66 · C14 · el boletín sin botón de agenda ni oferta»
- **C15** · Dado un catálogo inyectado con `atencion` = [A1 `confirmado: true`, A2 `confirmado: false`], `documentos` =
  [D1 `confirmado: true`], `ventas` = [V1 `confirmado: true`] y los demás procesos vacíos · Cuando se arma el boletín
  con `ahora` el día 15 de enero, febrero, marzo y abril de 2027 a las 13:00Z, una vez con `DATOS` (proceso
  `documentos`) y otra con `proceso: undefined` · Entonces los cuatro meses llevan el caso y la idea de A1, D1, V1 y A1,
  en ese orden; nunca los de A2; y el HTML con y sin proceso es el mismo; y con un catálogo sin ninguna entrada
  confirmada el caso y la idea son los del bloque genérico del quincenal de S3 (bloque 1, RN-27 · C10)
  · **Respuesta:** issue.md §Respuestas RF-66 · P4
  · **Verifica:** `src/content/email-campana.test.ts` › «RF-66 · C15 · la rotación general, igual para todos»
- **C16** · Dado `codigoBoletin` · Cuando se llama con `2027-02-01T13:00:00Z`, `2027-03-01T02:30:00Z` (28 de febrero
  23:30 en Chile) y `2027-12-10T13:00:00Z` · Entonces devuelve `"boletin-2027-02"`, `"boletin-2027-02"` y
  `"boletin-2027-12"`; y con `DATOS` con nombre `<img src=x onerror="alert(1)">` y empresa `<b>Hack</b>` el HTML del
  boletín no contiene `<img src=x`, y el asunto, la vista previa y el texto no contienen `!`, `¡`, `{`, `}` ni `[`
  · **Verifica:** `src/content/email-campana.test.ts` › «RF-66 · C16 · el mes en hora de Chile y el escape»
- **C17** · Dado el `fetch` de los datos comunes, que responde `B` a todo `GET /rest/v1/leads?`, y `ahora` = `A` ·
  Cuando corre `pasadaSecuenciaDiagnostico` · Entonces hay un `GET` a `/rest/v1/leads?` cuya URL contiene
  `correo_secuencia=eq.s4` y `consentimiento_marketing=is.true` y no contiene `@` ni `%40`; hay exactamente 1 `POST` a
  `/rest/v1/salidas`, con `destino: "correo"`, `tipo: "secuencia"`, `clave: "secuencia:lead-s4:boletin-2027-02"`,
  `carga.etiqueta: "boletin-2027-02"`, `carga.asunto: "Un caso real de IA aplicada a PyMEs · febrero"` y claves de
  `carga` solo `destinatario`, `nombre`, `asunto`, `html`, `texto`, `cabeceras` y `etiqueta`; después 1 `PATCH` a
  `/rest/v1/leads?id=eq.lead-s4` con cuerpo exactamente `{ correo_ultimo_envio: "2027-02-01T13:00:00.000Z",
  boletin_ultimo_envio: "2027-02-01T13:00:00.000Z" }` y 1 `POST` a `/rest/v1/correo_eventos` con `{ lead_id: "lead-s4",
  codigo: "boletin-2027-02", tipo: "enviado", en: "2027-02-01T13:00:00.000Z" }`; ninguna salida lleva etiqueta `s1-e`,
  `s2-e` ni `s3-`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-66 · C17 · S4 recibe solo el boletín»
- **C18** · Dado lo mismo de C17 · Cuando se lee la `carga` encolada · Entonces ni `carga.html` ni `carga.texto`
  contienen `/agendar`, «Elegir» ni «agendar»; la carga trae `https://sitio-prueba.cl/email/baja?t=` y las cabeceras
  `List-Unsubscribe` (con `/api/email/baja?t=`) y `List-Unsubscribe-Post: List-Unsubscribe=One-Click`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-66 · C18 · el boletín no lleva llamado a agendar»
- **C19** · Dado `B` con `boletin_ultimo_envio: "2027-02-01T13:00:00Z"` · Cuando corre la pasada con `ahora` =
  `2027-02-26T13:00:00Z` (viernes) · Entonces no hay `POST` a `salidas`; con `ahora` = `2027-03-01T13:00:00Z` (lunes)
  hay uno con clave `secuencia:lead-s4:boletin-2027-03` y asunto «Un caso real de IA aplicada a PyMEs · marzo»; y con
  `boletin_ultimo_envio: null` y `ahora` = `A` hay uno con clave `secuencia:lead-s4:boletin-2027-02` (supuesto S7)
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-66 · C19 · un solo boletín por mes calendario»
- **C20** · Dado `B` con `boletin_ultimo_envio: null` y `correo_ultimo_envio: "2027-01-31T13:00:00Z"` (1 día antes de
  `A`) · Cuando corre la pasada con `ahora` = `A` · Entonces no hay `POST` a `salidas`; con
  `"2027-01-30T13:00:00Z"` (2 días) sí hay uno; y con `boletin_ultimo_envio: "2027-03-31T13:00:00Z"`,
  `correo_ultimo_envio: null` y `ahora` = `2027-04-01T13:00:00Z` (otro mes, pero 1 día) no hay ninguno
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-66 · C20 · RN-25 también en el boletín»
- **C21** · Dado `B` con un cambio cada vez: `correo_estado` `"baja"`, `"rebote"`, `"queja"`, `"convertido"` o
  `"pausado"`; `consentimiento_marketing: false`; `correo_secuencia` `"s3"` o `"ninguna"` · Cuando corre la pasada con
  `ahora` = `A` · Entonces no hay ningún `POST` a `salidas` con etiqueta `boletin-`; y con `correo_estado` `"activo"`,
  `"terminado"` o `"agendo"`, o con `oferta: "escritura"`, sí hay uno con clave `secuencia:lead-s4:boletin-2027-02`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-66 · C21 · quién recibe el boletín y quién no»
- **C22** · Dado `ahora` = `2027-02-06T13:00:00Z` (sábado), y aparte `importacionS1Hecha: false` con `ahora` = `A` ·
  Cuando corre la pasada · Entonces no hay ningún `GET` cuya URL contenga `correo_secuencia=eq.s4` ni ningún `POST` a
  `salidas`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-66 · C22 · horario hábil e importación también en S4»
- **C23** · Dado que el `GET` de S4 (URL con `correo_secuencia=eq.s4`) responde 400 con `code: "42703"`, y en otra
  pasada 500 · Cuando corre la pasada con `ahora` = `A` · Entonces no lanza, no hay `POST` a `salidas` con etiqueta
  `boletin-`, y el logger recibe una línea JSON con `evento: "secuencia_sin_migracion"` y `secuencia: "s4"` (42703) o
  `evento: "secuencia_supabase_fallido"` y `secuencia: "s4"` (500), sin `pedro@ejemplo.cl` ni «Pedro»; y si el `POST` a
  `salidas` responde 500 en sus intentos, no hay `PATCH` a `leads` ni `POST` a `correo_eventos`, y la pasada siguiente
  con la cola sana usa la misma clave `secuencia:lead-s4:boletin-2027-02`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-66 · C23 · si Supabase o la cola fallan nadie se queda esperando»
- **C24** · Dado 51 leads como `B` (ids distintos) · Cuando corre la pasada con `ahora` = `A` · Entonces hay
  exactamente 50 `POST` a `salidas` con etiqueta `boletin-2027-02`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-66 · C24 · tope de 50 boletines por pasada»
- **C25** · Dado `src/lib/integracion-campana.test.ts` con el boletín construido · Cuando corre `pnpm vitest run
  src/lib/integracion-campana.test.ts` · Entonces pasa entero; en «INT-1 · C2» y «INT-1 · C5» DANI ya no está en las
  listas de «ningún correo», y en «INT-1 · C5» todos los `codigosDe(DANI)` cumplen `/^boletin-\d{4}-\d{2}$/`, sin dos
  del mismo mes; las demás aserciones de esas pruebas quedan iguales
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C2 …» e «INT-1 · C5 …» (el comando, salida «passed»)

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible en producción):** el alta del pie escribe en `leads` de Supabase producción (fila
  nueva, o `consentimiento_marketing` y `fecha_consentimiento` de un lead existente) y en el contacto de HubSpot (portal
  real); los triggers `leads_crm_alta` y `leads_crm_cambio` encolan además la copia al CRM. Cada boletín encolado es un
  correo real a una persona, una vez al mes, a todo `s4` con consentimiento: no se deshace. Lo contienen C5 (no pisa la
  calificación de nadie), C3 (sin las dos casillas no se guarda nada), C19 a C21 y la clave idempotente. Las pruebas usan
  solo `fetch` simulado; ninguna toca Supabase, HubSpot ni Brevo.
- **Riesgo legal (ley 21.719):** cualquiera puede escribir el email de otra persona y marcar las casillas; con eso esa
  persona queda con el consentimiento en `true` y, si estaba en `baja`, el bloque 1 la saca de la baja. El mismo hueco
  existe hoy en `/empezar`; aquí basta un campo. La Spec no pide confirmar el email (§8).
- **Riesgo de las pruebas compartidas:** el bloque 2 (S3) también vuelve falsas aserciones de
  `src/lib/integracion-campana.test.ts` (INT-1 P2 de esta tanda); los dos bloques tocan esas líneas y se construyen en
  orden, así que el bloque 3 parte de lo que dejó el 2.
- **El contenido del boletín hoy:** el catálogo de S3 del bloque 1 no tiene entradas confirmadas (RN-27 P1), así que
  cada mes sale el mismo bloque genérico hasta que Sergio confirme casos (diseño §9 paso 3).
- **Nivel esperado:** **alto** para la tanda: `docs/campana-marketing/02-plan-construccion-tandas.md` §1 la fija
  «riesgo alto siempre» (correo saliente y privacidad que el gate no verifica). Este bloque solo da **medio** por
  script: `src/lib/lead.ts` (medio por `riesgo.reglas_proyecto`), `src/lib/supabase.ts` y `src/lib/registroLead.ts`
  (medio, skill `plataforma-datos`); `src/lib/hubspot.ts`, si se toca, sube por `herramientas[]`. El juicio lo deja al
  menos en medio porque cambia lo que se escribe en HubSpot y lo que se encola. Lo subiría tocar
  `src/app/api/lead/route.ts`, `src/lib/salidas.ts`, `supabase/migrations/**`, `n8n/**` o `content/legal/`.
- **S1** · El lead nuevo entra con `paso = contacto`, porque RN-04 manda `lifecyclestage = lead` al crear el contacto y
  RF-03 crea el contacto con ese paso; el alta no pasó por las preguntas. La Respuesta P3 no contestó esta parte (ver
  P4). Fuente: Spec RN-04, RF-03.
- **S2** · Si Supabase no responde, no se sabe si el email ya era lead: HubSpot recibe solo el consentimiento, para no
  pisar una calificación que no se conoce; la fila completa queda en los logs. Fuente: Respuesta P3 («pisarle la
  calificación … lo sacaría de su secuencia») y RF-17.
- **S3** · Sin red, la persona ve «Listo…» igual: es lo que hace hoy el formulario del embudo, al que remite la
  Respuesta P2 (`enviarLead` traga el error, `src/lib/enviarLead.ts:13-15`). Ver P1.
- **S4** · «Rotación general»: una sola lista para todos, con las entradas confirmadas del catálogo de S3 en el orden de
  `PROCESOS` (`src/lib/lead.ts`) y, dentro de cada proceso, en el orden del catálogo; el mes `m` del año `a` (hora de
  Chile) lleva la entrada `(a × 12 + m − 1) mod N`. Así el boletín de un mes es el mismo para todos, como pide RF-66
  («igual para S4 y para quien se suscribe desde el pie») y el código `boletin-<aaaa-mm>`, y nadie repite un caso hasta
  acabar la lista. El caso va en «el caso del mes» y la idea en «para copiar». Fuente: Respuesta P4, Spec RF-66, diseño
  §6.6. Ver P5.
- **S5** · El boletín deja también `correo_ultimo_envio`: así S1, S2, S3 y SE lo cuentan para RN-25 sin leer otra
  columna (handoff de `151/01-spec-RN-25.md:208-211`), y el filtro del clic de robot de RN-12 (`clicNoCuenta`, que
  usa `correo_ultimo_envio`) vale también para el boletín. Fuente: `src/lib/correos/motor.ts:72-80`,
  `src/lib/correos/frecuencia.ts:1-9`.
- **S6** · Sin la casilla de marketing se muestra «Revisa los campos marcados para continuar.» (el resumen de errores de
  `/empezar`, `src/content/landing.ts:77`) y la casilla queda marcada como inválida: `/empezar` no tiene un texto propio
  para esa casilla, porque allá es opcional. Ver P2.
- **S7** · El primer boletín de quien recién entra a `s4` sale en la primera pasada hábil que RN-25 permita, ese mismo
  mes. Nada en la Spec lo atrasa. Fuente: Spec RF-66.
- **S8** · La etiqueta y el `utm_content` del boletín son `boletin-<aaaa-mm>` (diseño §6.6); RF-97 nombra `s4-e<n>`, y el
  bloque 4 reconoce las dos (`01-spec-RF-97.md` C3, C8). El boletín no tiene enlace propio fuera de la baja y la
  política, que no llevan UTM en S1 ni S2, así que la regla de UTM de §2.7.1 no tiene dónde aplicarse. Ver P6.
- **S9** · Quien está en `s4` con `oferta = escritura` recibe el boletín igual: la pasada lee por `correo_secuencia`
  (C21). Fuente: `151/01-spec-RN-24.md:357-363`.

## 7. Preguntas abiertas
- P1 · La Respuesta P2 pide «el mismo aviso de error de red que ya usa el formulario del embudo», pero ese formulario no
  tiene ninguno: si la red falla, la persona sigue sin aviso (`src/lib/enviarLead.ts:13-15`). Aquí se hace igual: sin
  red, se ve «Listo…» (S3, C8). ¿Basta así, o quieres un aviso propio? Si es así, escribe su texto · **Bloquea:** no ·
  **Se resuelve con:** Respuesta RF-66 · P2 y el código del embudo; texto de Sergio si quiere aviso.
- P2 · Si la persona no marca la casilla de marketing, se ve el resumen de errores de `/empezar` (S6, C10). ¿Basta, o
  quieres una frase propia bajo la casilla? · **Bloquea:** no · **Se resuelve con:** cuerpo del issue («sin la casilla
  no se guarda nada») y `src/content/landing.ts:77`.
- P3 · Quien ya es lead con `calificacion = pendiente` (dejó `/empezar` en la primera pantalla) y se suscribe desde el
  pie conserva `pendiente` (Respuesta P3), y RN-24 no le da segmento: no recibe nada, tampoco el boletín. ¿Basta así? ·
  **Bloquea:** no · **Se resuelve con:** Respuesta RF-66 · P3 y Spec RN-24.
- P4 · ¿El lead nuevo del pie entra con `paso = contacto` (y `lifecyclestage = lead` en HubSpot)? La Respuesta P3 no lo
  dice; se supone que sí (S1) · **Bloquea:** no · **Se resuelve con:** Spec RN-04 y RF-03.
- P5 · «Rotación general»: se lee como un solo orden para todos, por mes calendario (S4). Si querías que cada persona
  empiece por el primer caso al suscribirse, cambia C15 · **Bloquea:** no · **Se resuelve con:** Respuesta RF-66 · P4 y
  Spec RF-66 («igual para S4 y para quien se suscribe desde el pie»).
- P6 · ¿El boletín se etiqueta `boletin-<aaaa-mm>` (diseño §6.6) o `s4-e<n>` (Spec RF-97)? Se usa el del diseño (S8);
  el webhook reconoce las dos · **Bloquea:** no · **Se resuelve con:** Spec RF-97 y diseño §6.6; `01-spec-RF-97.md` §7 P1.

## 8. Fuera de la Spec
- Confirmar el email antes de suscribir (doble opt-in): la Spec no lo pide; queda el riesgo de §6.
- Spec RF-01 dice «sin widget de Calendly ni boletín» y `docs/contenido/sitio-iapro-v3.md:17` dice «No se construye»: los
  dos quedaron viejos con TBD-16 cerrado. Los actualiza una sesión local; aquí no se toca `docs/_md/` ni el copy.
- Un evento del Pixel o UTM propios para el alta del pie, y un día fijo del mes para enviar el boletín a todos a la vez.

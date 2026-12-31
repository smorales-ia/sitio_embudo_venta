# Spec · bloque 2/4 · asistencia en un clic: token, aviso y pantalla (tarea 152)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-63 · C1». -->

- **Bloque:** 2/4 · **RF:** RF-63 · **Base:** no

---

<!-- 01-spec-RF-63.md -->
# Spec · tarea 152 · RF-63 · asistencia en un clic: token, aviso al dueño y pantalla (bloque 2 de la tanda)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #152 · **Bloque:** 2/4 (no base)

## 1. Objetivo
Después de cada reunión del Diagnóstico, Sergio recibe un correo con los datos del lead y dos botones («Sí, asistió»
y «No llegó»). Un clic deja la marca `leads.asistio` en Supabase y le muestra una pantalla de confirmación, sin tocar
HubSpot ni dar de baja a nadie. Esa marca es la que elige la rama de S2 (RF-64, bloque 3).

## 2. Contexto (fuentes)
- Spec §2.7 · **RF-63** (asistencia en un clic: aviso 30 min después del fin de cada cita `agendada`, a
  `EMAIL_AVISOS_DUENO`, dos botones con el token de RN-13, `POST /api/cita/asistencia` idempotente que escribe
  `leads.asistio` y `asistio_en`, nunca da de baja, `GET` solo muestra la pantalla; prueba en
  `src/lib/correos/asistencia.test.ts`).
- Spec §2.6 · **RN-13** (token `<id>.<firma>` con clave derivada de `N8N_HMAC_SECRET`, distinto por uso; ninguna URL
  lleva el email ni el nombre).
- Spec §2.7.1 (textos del aviso y de las pantallas de `/cita/asistencia` en `src/content/email-campana.ts`, literales
  de `docs/campana-marketing/01-diseno-construccion.md` §6) · Spec §1.1 fila `/cita/asistencia` (solo para el dueño,
  con token firmado; vive en `src/app/cita/asistencia/` y `src/app/api/cita/asistencia/route.ts`).
- Spec §6.3 · **RF-44** (cola `salidas`, destino `correo`, idempotente por `clave`) y **RN-16** (si algo falla, el dato
  queda pendiente o en los logs y nada se detiene).
- Diseño de la campaña `docs/campana-marketing/01-diseno-construccion.md`: §0 D4 y D5 (sin propiedad de HubSpot; la
  marca en un clic), §4 (columnas `asistio`, `asistio_en`, `asistio_aviso_en`), §5 (flujo, `POST` y no `GET`,
  idempotencia, «Ya estaba marcada»), §6 (regla de `{nombre}` = primera palabra), §6.7 (aviso `aviso-asistencia`:
  asunto, cuerpo, sin baja), §6.8 (pantallas literales), §8 (el aviso no lleva datos de más).
- Migración ya aplicada `supabase/migrations/20261230120000_campana_segmentos.sql` (agrega `asistio`, `asistio_en`,
  `asistio_aviso_en`; el trigger `leads_crm_cambio` no mira `asistio`, así que marcarla no encola nada al CRM).
- Patrones del código que se reutilizan (FA-125): `src/lib/email/token.ts` (`firmarToken`, `leerToken`),
  `src/lib/avisos.ts` (aviso al dueño por la cola), `src/app/email/baja/page.tsx` y `src/app/api/email/baja/route.ts`
  (pantalla con botón que hace `POST` y vuelve con 303), `src/lib/recordatorios.ts` (`diaChile`, `horaChile`),
  `src/lib/salidas.ts` (`encolarSalida`, `pedirSupabase`, `armarSalida`).
- RO-03 (`docs/brain/reglas/tests.md`): un texto nuevo se prueba «tal cual» contra el diseño §6.7 y §6.8.
- Skills de proyecto: `plataforma-automatizacion` (la cola, toda URL de correo con UTM, n8n no decide), `plataforma-datos`
  (PostgREST con `fetch`, email nunca en la URL), `stack-app` (sin `runtime` en el Route Handler, tests en `src/lib/`).
- El mapa no marca ⚠ en RF-63 ni en RN-13. Sin adjuntos. El issue no trae «Respuestas».

## 3. Alcance
**SÍ**
- Un uso nuevo del token, `"asistencia"`, en `USOS_TOKEN`: un token de asistencia no sirve para baja, agendar ni saas,
  y ninguno de esos sirve para asistencia.
- La pasada del aviso, dentro de `POST /api/salidas/pendientes` (en el mismo bloque que ya exige `sitio` y `secreto`):
  por cada cita de la oferta `diagnostico` en estado `agendada` cuyo fin (`inicio` + 30 min) pasó hace 30 min o más,
  y cuyo lead no tiene `asistio_aviso_en` igual o posterior al `inicio` de esa cita, encola una salida `correo` a
  `EMAIL_AVISOS_DUENO` y después escribe `leads.asistio_aviso_en`. La app vuelve a comprobar cada fila que lee
  (estado, oferta, ventana y marca), no solo el filtro de la consulta (RN-15).
- El aviso: asunto, datos (nombre, empresa, email, proceso principal y tamaño con la etiqueta del formulario, día y hora
  de la cita en hora de Chile), los dos botones y la línea final de §6.7; sin enlace de baja, sin cabeceras de baja y
  sin el teléfono.
- Los dos botones apuntan a `<sitio>/cita/asistencia?t=<token asistencia>&r=si` y `…&r=no`, con
  `utm_source=email&utm_content=aviso-asistencia`; ninguna URL lleva el email ni el nombre.
- Sin `EMAIL_AVISOS_DUENO` la pasada no lee nada y lo deja en los logs; si Supabase o la cola fallan, lo deja en los
  logs, no escribe `asistio_aviso_en` y la pasada siguiente lo reintenta sin duplicar (misma `clave`).
- `POST /api/cita/asistencia` (Route Handler nuevo, solo `POST`): con un token de asistencia válido y `r` = `si` o
  `no`, escribe `asistio` (`true`/`false`) y `asistio_en` solo si `asistio` todavía es nulo; la segunda vez responde
  «ya marcada» sin escribir. Nunca toca `correo_estado` ni `consentimiento_marketing`, ni llama a otro host que Supabase.
- Desde el formulario de la pantalla (`origen=pagina`) responde 303 a `/cita/asistencia?resultado=…`; sin `origen`,
  responde JSON con su código (como `POST /api/email/baja`).
- La pantalla `/cita/asistencia` (`GET`): pinta uno de los cinco casos de §6.8 según `resultado` y el token; en «Antes
  de marcar» muestra los dos botones como formularios `POST`. Nunca lee ni escribe Supabase. No se indexa.
- Si al construir este bloque falta en `src/content/email-campana.ts` algún texto de §6.7 o §6.8 (lo deja el bloque 1,
  RF-64, según la tabla de bloques de la tanda y el «Orden sugerido» del issue, punto 1), este bloque lo agrega literal
  desde el diseño, con su prueba «tal cual» (RO-03). Si ya está, no lo duplica ni lo cambia.

**NO**
- La rama de S2 y sus correos `s2-e1`, `s2-e2`, `s2-e3`, el silencio hasta el fin de la cita y el paso a S3 a los 15
  días (bloques 1 y 3 de esta misma tanda: RF-64 y RN-26).
- Volver `asistio` a nulo cuando la persona reagenda (RF-63 no lo dice; ver P1).
- Ninguna migración nueva (las tres columnas ya existen), ningún workflow ni cambio en `n8n/`, ninguna propiedad ni
  salida `crm` de HubSpot (Spec §2.7, D4).
- Avisos de la oferta `escritura` (su demo tiene sus propios avisos, RF-48) ni de citas `cancelada` o `hecha`.
- Tocar `src/lib/avisos.ts`, `src/lib/calendly-webhook.ts`, `src/lib/correos/segmentos.ts` ni los textos de S2.
- Cambiar `docs/campana-marketing/`, la Spec o `docs/brain/INDICE.md`.
- Dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/email/token.ts` | modificar | agregar el uso `"asistencia"` a `USOS_TOKEN` (y su comentario) |
| `src/lib/enlaces-saas.test.ts` | modificar | la línea que fija `USOS_TOKEN` exacto pasa a la lista con `"asistencia"` (hoy `["agendar", "baja", "saas"]`, línea 73) |
| `src/lib/correos/asistencia.ts` | crear | la pasada del aviso, el armado del aviso, la marca (`manejarAsistencia`) y el caso de la pantalla (`armarPantallaAsistencia`), con `fetch`, reloj y logger inyectados |
| `src/lib/correos/asistencia.test.ts` | crear | pruebas de C1..C16 |
| `src/lib/salidas.ts` | modificar | `PendientesSalidasDeps` recibe `emailDueno`; `manejarPendientesSalidas` llama a la pasada del aviso dentro del bloque con `sitio` y `secreto` |
| `src/app/api/salidas/pendientes/route.ts` | modificar | pasa `emailDueno: process.env.EMAIL_AVISOS_DUENO` |
| `src/app/api/cita/asistencia/route.ts` | crear | `POST` que lee el formulario o la query, llama a `manejarAsistencia` y responde 303 o JSON |
| `src/app/cita/asistencia/page.tsx` | crear | la pantalla de §6.8, con los formularios `POST` y `robots: noindex` |
| `src/content/email-campana.ts` | modificar | solo si falta un texto de §6.7 o §6.8 (ver §3 SÍ, último punto) |
| `src/content/email-campana.test.ts` | modificar | solo junto con la fila de arriba: la prueba «tal cual» del texto agregado |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 152`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/152/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no hay plantillas copia de producción).

Datos inventados de todas las pruebas: lead `11111111-1111-4111-8111-111111111111`, nombre «Ana Prueba», empresa
«Empresa Prueba», email `ana@ejemplo.cl`, teléfono `+56911111111`, `proceso_principal = documentos`,
`tamano_empresa = 2-10`; cita `22222222-2222-4222-8222-222222222222`, `oferta = diagnostico`, `estado = agendada`,
`inicio = 2027-01-05T13:00:00Z` (10:00 en Chile); `emailDueno` = `dueno@ejemplo.cl`; sitio
`https://sitio.ejemplo.cl`; secreto `secreto-de-prueba`. `fetch`, reloj y logger simulados siempre.

**Token (RN-13)**
- **C1** · Dado `firmarToken(lead, "asistencia", secreto)` · Cuando se lee con `leerToken` · Entonces devuelve el id
  del lead con el uso `"asistencia"` y `null` con `"baja"`, `"agendar"` y `"saas"`; y un token firmado con `"baja"`,
  `"agendar"` o `"saas"` leído con `"asistencia"` devuelve `null`
  · **Verifica:** `src/lib/correos/asistencia.test.ts` › «C1 · un token de baja no sirve para marcar asistencia, ni al revés»

**El aviso al dueño (pasada de la cola)**
- **C2** · Dado la cita de ejemplo y el lead con `asistio_aviso_en = null` · Cuando corre la pasada con
  `ahora = 2027-01-05T14:00:00Z` (fin + 30 min) · Entonces hace un `POST` a `…/rest/v1/salidas?on_conflict=clave` con
  `destino = "correo"`, `tipo = "aviso_asistencia"`, `clave = "aviso_asistencia:22222222-2222-4222-8222-222222222222"`,
  `lead_id` del lead, `carga.destinatario = "dueno@ejemplo.cl"` y `carga.etiqueta = "aviso-asistencia"`; y después un
  `PATCH` a `…/rest/v1/leads?id=eq.11111111-1111-4111-8111-111111111111` cuyo cuerpo es exactamente
  `{ "asistio_aviso_en": "2027-01-05T14:00:00.000Z" }`
  · **Verifica:** `src/lib/correos/asistencia.test.ts` › «C2 · el aviso sale a los 30 minutos del fin de la cita»
- **C3** · Dado la misma cita · Cuando corre la pasada con `ahora = 2027-01-05T13:59:00Z` · Entonces no hay ningún
  `POST` a `salidas` ni `PATCH` a `leads`
  · **Verifica:** `src/lib/correos/asistencia.test.ts` › «C3 · antes de los 30 minutos del fin no sale»
- **C4** · Dado una primera pasada que ya encoló el aviso y dejó `asistio_aviso_en = 2027-01-05T14:00:00Z` · Cuando
  corre una segunda pasada a las `2027-01-05T14:10:00Z` con esa fila · Entonces no hay ningún `POST` a `salidas`; y si la
  primera pasada encoló pero su `PATCH` respondió 500, la segunda vuelve a hacer el `POST` con la misma `clave`
  · **Verifica:** `src/lib/correos/asistencia.test.ts` › «C4 · el aviso sale una sola vez por cita»
- **C5** · Dado la pasada de C2 · Cuando se mira la carga encolada · Entonces `asunto` es «¿Asistió Ana de Empresa
  Prueba?»; `texto` y `html` contienen «Ana Prueba», «Empresa Prueba», `ana@ejemplo.cl`, «Cotizaciones, contratos o
  documentos», «2 a 10», «10:00», «Sí, asistió», «No llegó» y «Si no aprietas nada, no se le manda ningún correo.»; ni
  `texto` ni `html` contienen `+56911111111` ni `/email/baja`; la carga no tiene la clave `cabeceras`, y `armarSalida`
  sobre esa fila devuelve `cabeceras` igual a `{}`
  · **Verifica:** `src/lib/correos/asistencia.test.ts` › «C5 · el aviso lleva los datos y los botones, sin baja ni teléfono»
- **C6** · Dado la carga de C5 · Cuando se extraen los dos enlaces de `html` · Entonces ambos empiezan con
  `https://sitio.ejemplo.cl/cita/asistencia?`, llevan `r=si` y `r=no` respectivamente, `utm_source=email`,
  `utm_content=aviso-asistencia` y un `t` para el que `leerToken(t, "asistencia", secreto)` devuelve el id del lead;
  ninguno contiene `ana@ejemplo.cl` ni «Ana»
  · **Verifica:** `src/lib/correos/asistencia.test.ts` › «C6 · los dos botones llevan el token de asistencia»
- **C7** · Dado tres citas leídas: una con `oferta = escritura`, una con `estado = cancelada` y una que terminó hace más
  de 72 horas (`inicio = 2027-01-01T13:00:00Z`, `ahora = 2027-01-05T14:00:00Z`) · Cuando corre la pasada · Entonces no
  hay ningún `POST` a `salidas` (la app las descarta aunque la consulta las devuelva)
  · **Verifica:** `src/lib/correos/asistencia.test.ts` › «C7 · ni escritura, ni canceladas, ni citas viejas»
- **C8** · Dado `emailDueno` vacío o ausente · Cuando corre `manejarPendientesSalidas` con `sitio` y `secreto` · Entonces
  ninguna llamada de `fetch` va a `…/rest/v1/citas` para el aviso, ningún `POST` a `salidas` lleva
  `tipo = "aviso_asistencia"`, el logger recibe una línea con `"evento":"aviso_asistencia_sin_destinatario"` y la
  respuesta sigue siendo 200 con `salidas`
  · **Verifica:** `src/lib/correos/asistencia.test.ts` › «C8 · sin EMAIL_AVISOS_DUENO no se lee ni se encola nada»
- **C9** · Dado `emailDueno` configurado y la lectura de `citas` respondiendo 500 dos veces (o el `POST` a `salidas`
  respondiendo 500 dos veces) · Cuando corre `manejarPendientesSalidas` · Entonces responde 200, no hay ningún `PATCH`
  con `asistio_aviso_en`, el logger recibe una línea con `"evento":"aviso_asistencia_supabase_fallido"` (lectura) o
  `"evento":"aviso_asistencia_no_encolado"` (cola), y ninguna línea del logger contiene `ana@ejemplo.cl`,
  `dueno@ejemplo.cl` ni «Ana Prueba»
  · **Verifica:** `src/lib/correos/asistencia.test.ts` › «C9 · si Supabase falla, la cola sigue y nada queda marcado»

**La marca (`POST /api/cita/asistencia`)**
- **C10** · Dado un token de asistencia válido del lead y `r = si`, con Supabase devolviendo una fila al `PATCH` ·
  Cuando se llama a `manejarAsistencia` con `ahora = 2027-01-05T14:20:00Z` · Entonces hace un solo `PATCH` a una URL que
  contiene `leads?id=eq.11111111-1111-4111-8111-111111111111` y `asistio=is.null`, con cuerpo exactamente
  `{ "asistio": true, "asistio_en": "2027-01-05T14:20:00.000Z" }`, y responde 200 con `estado = "marcada"`; con `r = no`
  el cuerpo lleva `"asistio": false`
  · **Verifica:** `src/lib/correos/asistencia.test.ts` › «C10 · el clic escribe asistio y asistio_en»
- **C11** · Dado el lead ya marcado: el `PATCH` condicionado devuelve `[]` y la lectura del lead devuelve su fila ·
  Cuando se llama otra vez a `manejarAsistencia` (con `r = si` o con `r = no`) · Entonces responde 200 con
  `estado = "ya_marcada"`, y cada `PATCH` que se hizo lleva `asistio=is.null` en su URL
  · **Verifica:** `src/lib/correos/asistencia.test.ts` › «C11 · dos clics dejan una sola marca»
- **C12** · Dado un token alterado, uno de otro secreto o uno firmado con `"baja"` · Cuando se llama a `manejarAsistencia`
  · Entonces responde 401 y `fetch` no se llamó; con un token válido y `r = talvez`, responde 400 sin `fetch`; con un
  token válido de un uuid que no tiene lead (`PATCH` y lectura devuelven `[]`), responde 404
  · **Verifica:** `src/lib/correos/asistencia.test.ts` › «C12 · 401 con token inválido»
- **C13** · Dado cualquier llamada de C10 a C12 · Cuando se revisan todas las llamadas de `fetch` · Entonces todas van a
  la URL de Supabase de la configuración, ninguna a `/rest/v1/salidas`, y ningún cuerpo contiene las claves
  `correo_estado` ni `consentimiento_marketing`
  · **Verifica:** `src/lib/correos/asistencia.test.ts` › «C13 · marcar asistencia nunca da de baja ni toca el CRM»
- **C14** · Dado sin secreto o sin configuración de Supabase · Cuando se llama a `manejarAsistencia` · Entonces responde
  503, el logger recibe `"evento":"asistencia_sin_config"` con el nombre de lo que falta y `fetch` no se llamó; y con el
  `PATCH` respondiendo 500 dos veces responde 502 con `"evento":"asistencia_supabase_fallido"`, sin el email del lead en
  el log
  · **Verifica:** `src/lib/correos/asistencia.test.ts` › «C14 · sin configuración o con Supabase caído no marca»
- **C15** · Dado el Route Handler · Cuando se llama a su `POST` con un formulario `t=<token válido>&r=si&origen=pagina`
  (con el `fetch` global simulado por `vi.stubGlobal` y las variables por `vi.stubEnv`) · Entonces responde 303 con
  `Location` `/cita/asistencia?resultado=asistio`; con `r=no`, `resultado=no_llego`; ya marcada, `resultado=ya_marcada`;
  token inválido, `resultado=invalido`; con Supabase caído (502) o sin configuración (503), `Location` es
  `/cita/asistencia?t=<el mismo token>` (vuelve a «Antes de marcar» para reintentar); y sin `origen` responde JSON con el
  código de `manejarAsistencia` (401 con token inválido). El módulo `src/app/api/cita/asistencia/route.ts` no exporta
  `GET` ni `runtime`
  · **Verifica:** `src/lib/correos/asistencia.test.ts` › «C15 · la ruta responde 303 a la pantalla y no tiene GET»

**La pantalla (`GET /cita/asistencia`)**
- **C16** · Dado `armarPantallaAsistencia` · Cuando se llama con cada entrada · Entonces devuelve título y texto
  literales del diseño §6.8 y si van los botones: sin `resultado` y con token de asistencia válido → «¿Asistió a la
  reunión?», su texto y los botones «Sí, asistió» y «No llegó»; `resultado=asistio` → «Listo, quedó como asistió»;
  `resultado=no_llego` → «Listo, quedó como no llegó»; `resultado=ya_marcada` → «Ya estaba marcada»;
  `resultado=invalido`, sin token o con un token de baja → «Este enlace ya no sirve»; solo el primer caso trae botones.
  Y el archivo `src/app/cita/asistencia/page.tsx` contiene `method="post"`, `action="/api/cita/asistencia"`, los campos
  ocultos `t` y `origen` (valor `pagina`), un botón `name="r"` con `value="si"` y otro con `value="no"`, e `index: false`;
  y no contiene `supabase` ni `fetch(`
  · **Verifica:** `src/lib/correos/asistencia.test.ts` › «C16 · la pantalla muestra cada caso y el GET no escribe»

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** en producción, cada aviso es un correo real a Sergio (no se retira una vez que n8n
  lo entrega) y cada clic escribe `leads.asistio` en el proyecto `embudo-iapro`. El `PATCH` condicionado a
  `asistio=is.null` impide pisar una marca; la `clave` por cita impide un segundo correo. Las pruebas nunca hablan con
  Supabase, n8n ni Brevo (`fetch` simulado).
- **Al encender:** la primera pasada en producción encola un aviso por cada cita `agendada` del Diagnóstico que terminó
  en las últimas 72 horas (S1): pueden llegar varios juntos. Es lo que pide RF-63 para «cada cita agendada».
- **Seguridad:** el token no lleva datos personales; la ruta valida el token antes de leer la base y valida `r` con zod;
  el `GET` no escribe (los antivirus de correo abren los enlaces, diseño §5 y §10). Los logs llevan `lead_id`, nunca
  email ni nombre. `EMAIL_AVISOS_DUENO` no es secreta, pero su valor tampoco va a un log.
- **Nivel esperado: medio.** Lo suben solos `src/app/api/cita/asistencia/route.ts` y
  `src/app/api/salidas/pendientes/route.ts` (`src/app/api/**`) y `src/lib/salidas.ts` (`riesgo.reglas_proyecto`).
  Carril `completo` (hay pantalla). Lo subiría a **alto**: tocar `supabase/migrations/**`, `n8n/**`, un `CLAUDE.md`,
  `docs/brain/INDICE.md` o `docs/_md/**`, o cambiar lo que un trigger de `leads` encola.
- **Pruebas existentes:** como la pasada del aviso solo lee con `emailDueno` (C8) y ninguna prueba actual lo pasa, las
  de `src/lib/salidas.test.ts` y `src/lib/integracion-*.test.ts` que cuentan llamadas de `fetch` no cambian. La única
  prueba existente que cambia es la de `USOS_TOKEN` exacto (`src/lib/enlaces-saas.test.ts:73`).
- **S1 · Ventana de 72 horas:** el aviso solo sale para citas cuyo fin fue hace entre 30 minutos y 72 horas. Fuente:
  RF-64 («sin respuesta a `asistio` después de 72 horas, no sale ninguno»): un aviso más tarde ya no cambia nada, y evita
  avisos de reuniones viejas al encender. Ver P2.
- **S2 · Fin de la cita = `inicio` + 30 min:** la tabla `citas` no tiene fin; fuente: diseño §5 paso 1 y el evento de 30
  min de Calendly (skill `plataforma-automatizacion` §Calendly).
- **S3 · Solo la oferta `diagnostico`:** RF-63 está en §2.7, la campaña del Diagnóstico (RF-62 calcula segmentos solo de
  esa oferta); la demo de `escritura` tiene sus avisos propios (RF-48).
- **S4 · «Una sola vez por cita»** se mide con la `clave` `aviso_asistencia:<id de la cita>` y con `asistio_aviso_en`
  igual o posterior al `inicio` de esa cita (diseño §4: `asistio_aviso_en` existe «para que el aviso salga una sola vez
  por cita»). Una cita nueva del mismo lead tiene su propio aviso.
- **S5 · La respuesta va aparte del token** (`r = si|no`): RN-13 da un token por uso y el diseño §5 pide «otro
  propósito» para asistencia, no uno por botón. La primera respuesta manda; la segunda, sea cual sea, ve «Ya estaba
  marcada» (diseño §5).
- **S6 · UTM en los botones:** `utm_source=email` y `utm_content=aviso-asistencia` (código del diseño §6.7), por la regla
  de la skill `plataforma-automatizacion` («toda URL que se mande por correo lleva sus UTM»). Sin `utm_medium`: el aviso
  no es de ningún segmento (§2.7.1 lo define como `<segmento>`).
- **S7 · Sin `EMAIL_AVISOS_DUENO`** no se marca `asistio_aviso_en`: el aviso sale cuando se configure, dentro de la
  ventana de S1. Mismo criterio que `src/lib/avisos.ts` (`aviso_dueno_sin_destinatario`).
- **S8 · Error del servidor al marcar:** el diseño §6.8 no trae texto para «no se pudo guardar». La ruta vuelve a la
  pantalla «Antes de marcar» con el mismo token para reintentar, sin texto inventado. Ver P3.
- **S9 · Textos:** los de §6.7 y §6.8 los deja el bloque 1 en `src/content/email-campana.ts`; ni la página ni
  `asistencia.ts` escriben un texto propio. Los rótulos de los datos del cuerpo del aviso (el diseño §6.7 nombra los
  campos, no sus rótulos) son los que deje el bloque 1; las pruebas de este bloque solo exigen los valores. El botón en
  vuelo no aplica: es un formulario HTML sin JavaScript, como `/email/baja`.

## 7. Preguntas abiertas
- P1 · Cuando la persona reagenda después de una reunión ya marcada, ¿quién vuelve `asistio` a nulo para que el aviso de
  la cita nueva se pueda marcar? Hoy, en ese caso, el clic de la cita nueva muestra «Ya estaba marcada». · **Bloquea:** no ·
  **Se resuelve con:** diseño §3 («Reagenda → vuelve a S2 desde cero») y la spec del bloque 3 (RN-26) o la de
  integración; RF-63 no lo dice.
- P2 · ¿El aviso de una reunión que terminó hace más de 72 horas debe salir igual? Supuesto S1: no. · **Bloquea:** no ·
  **Se resuelve con:** Spec RF-64 (72 horas) y diseño §3.
- P3 · ¿Qué texto ve Sergio si el clic no se pudo guardar porque Supabase no respondió? Supuesto S8: vuelve a la pantalla
  con los botones, sin texto nuevo. · **Bloquea:** no · **Se resuelve con:** diseño §6.8 (no trae ese caso).
- P4 · Si el lead no tiene empresa, el asunto «¿Asistió {nombre} de {empresa}?» queda cojo. ¿Se omite «de {empresa}»? ·
  **Bloquea:** no · **Se resuelve con:** diseño §6.7; lo decide el texto del bloque 1 (las pruebas de este bloque usan un
  lead con empresa).

## 8. Fuera de la Spec
- Un segundo aviso al dueño cuando una reunión queda varios días sin marcar: ni la Spec ni el diseño lo piden; no entra.
- Medir la «Respuesta de asistencia» (diseño §7): es una lectura de Sergio sobre Supabase, sin código en esta tanda.

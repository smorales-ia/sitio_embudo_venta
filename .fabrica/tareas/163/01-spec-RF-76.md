# Spec · tarea 163 · RF-76 · etapa `contacto` de la réplica

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #163 (tanda C, bloque 3 de 7, no base)

## 1. Objetivo
La réplica (el runner de `replica/`) gana su segunda etapa real: llena el formulario de contacto de la landing de `dev`
como lo haría una persona, lo envía y relee lo que quedó en el Supabase de pruebas y en el espejo del CRM. Así Sergio
sabe, sin que un lead real lo sufra, si el paso de contacto guarda bien, si el campo trampa frena a los bots y si sin la
casilla de privacidad no sale nada.

## 2. Contexto (fuentes)
- **Spec RF-76** (§7.3): llena nombre, email de trabajo y empresa, marca privacidad y, solo si el caso lo dice,
  marketing; pulsa Continuar y relee. `leads` con `paso_embudo = contacto`, `calificacion = pendiente`,
  `privacidad_aceptada_en` no nulo y `consentimiento_marketing` igual al caso; espejo con `iapro_paso_embudo = contacto`
  y `lifecyclestage = lead`. Campo trampa lleno → la app responde ok y no queda fila (RF-12); sin privacidad → aparece
  el literal y no sale ningún `POST /api/lead` (RN-05). Verifica: `replica/etapas/contacto.test.mjs` («el caso bot no
  deja fila», «sin privacidad no sale ningún POST y aparece el literal», «el espejo recibe lifecyclestage lead una sola
  vez»).
- **Spec RF-70** (§7.2): una diferencia se anota y la etapa sigue; solo detiene lo que impide avanzar (un rótulo que la
  pantalla no muestra). **RF-68** (§7.2): etapas con pasos nombrados e imagen por paso. **RF-74** y diseño §11.1
  (B-02, B-05, B-07, B-08): barreras antes de cada escritura. **RF-23** (§1.2): campos del paso de contacto. **RF-12**,
  **RN-04**, **RN-05** (§1.3).
- **Spec RN-30** (marca del runner), **RN-31** (toda acción por la pantalla; la cola de salida es excepción declarada
  con método y ruta), **RN-32** (ningún secreto en una salida), **RN-34** (la ficha cita la clave de `src/content`; ningún
  texto se copia al runner: issue #163, notas).
- **Diseño** `docs/replica-autonoma/01-diseno-construccion.md`: §6 (contrato de la etapa: `resultado`, `paso`, `causa`,
  `fuera_de_pantalla`, `diferencias`, `textos_distintos`, `notas`; cota de `contacto` 2 min), §6.1 (contrato de la
  pestaña: `clic(rotulo)` con texto exacto y falla si hay más de uno, `escribir`, `marcar`, `textoDe`), §6.2 (`POST
  /api/salidas/pendientes` firmado con `N8N_HMAC_SECRET` de `dev` como acción fuera de pantalla), §7.2 (recorrido:
  `contacto` con nombre, empresa y `consentimientoMarketing`; `bot`), §7.3 (casos `diagnostico-bot` y
  `diagnostico-sin-privacidad`), §9.4 (en `dev` no hay `HUBSPOT_TOKEN`: el contacto llega al espejo **por la cola
  `crm`**; `privacidad_aceptada_en` cambia en cada corrida), D14 (no hay n8n de pruebas).
- **Código medido (FA-48):** `replica/etapas/` no existe; la pestaña de `replica/navegador.mjs` no tiene `clic`,
  `escribir`, `marcar`, `textoDe` ni lista de escrituras («Las tandas C y D suman métodos a la pestaña», línea 122);
  `correrCadena` (`replica/etapas.mjs:171-202`) da a la etapa solo `etapa`, `pestana`, `email`, `corrida`, `lead`,
  `antesDeEscribir`, `saltar` y `paso`; la guardia (`replica/barreras.mjs:287-303`) exige en cada escritura `etapa: {
  nombre, acepta, primera }` y `estadoLead`; `src/app/api/salidas/pendientes/route.ts` firma sobre cuerpo vacío.
- **Textos** (`src/content/landing.ts`, `pasoContacto`, solo lectura): rótulos de campos, privacidad (`antes` + `link` +
  `despues`, como los arma `src/components/funnel/ContactStep.tsx:139-149`), `marketing`, `boton`, `trampa` y
  `errores.privacidad` (el que muestra el formulario, vía `src/lib/lead.ts:71`).
- **Specs hermanas leídas:** #162 `01-spec-RF-69.md` (NO, líneas 107-110: el resto de la pestaña lo suman las tandas C y
  D), `01-spec-RF-68.md` (NO, línea 102: los módulos de etapa son de #163), `01-spec-INT-1.md` (NO, líneas 117-124:
  llenar el formulario con `contexto.lead` es de #163 · RF-76). Ninguna otra spec de esta tanda existe todavía.
- **Pruebas:** `pnpm replica:check` = `node --test "replica/**/*.test.mjs"` (`package.json:12`): recoge las de
  `replica/etapas/` y las nuevas de `replica/` (responde la duda 4 de la recepción).

## 3. Alcance
**SÍ**
- Módulo `replica/etapas/contacto.mjs` con `pasos = ["formulario", "enviar", "releer", "espejo"]` y `correr(contexto)`
  para la oferta `diagnostico`. Cada paso corre dentro de `contexto.paso(nombre, fn)` (imagen por paso, RF-68).
- Los rótulos salen **solo** de `contexto.literal(clave)` con estas claves de `src/content/landing.ts#…`:
  `pasoContacto.campos.nombre.label`, `pasoContacto.campos.email.label`, `pasoContacto.campos.empresa.label`,
  `pasoContacto.privacidad.antes` + `.link` + `.despues` (unidos sin separador), `pasoContacto.marketing`,
  `pasoContacto.boton`, `pasoContacto.trampa` y `pasoContacto.errores.privacidad`. El módulo guarda claves, nunca textos.
- `formulario`: escribe `contexto.lead.nombre`, `contexto.email` y `recorrido.contacto.empresa`; marca privacidad salvo
  que `recorrido.contacto.aceptaPrivacidad === false`; marca marketing solo si
  `recorrido.contacto.consentimientoMarketing === true`; si `recorrido.bot === true`, escribe
  `https://bot.replica.invalid` en el campo trampa.
- `enviar`: lee `leads` del email una vez (estado previo), pide permiso con `contexto.antesDeEscribir` para
  `POST <direccion>/api/lead` desde la pantalla y después pulsa el botón.
- `releer`: lee `leads` del email hasta 10 veces, con `contexto.dormir(1000)` entre lecturas, y compara la fila con
  `ficha.supabase.contacto` columna por columna, más `privacidad_aceptada_en` no nulo. Cada diferencia va a
  `diferencias` como `{ campo: "leads.<columna>", esperado, guardado }`; ninguna detiene la etapa.
- `espejo`: con la fila ya presente, pide permiso y hace **un** `POST <direccion>/api/salidas/pendientes` con cuerpo
  vacío y `X-Iapro-Firma` = `contexto.firmar("")`, lo declara en `fuera_de_pantalla` y después lee `hubspot_espejo`:
  compara con `ficha.hubspot.contacto` el upsert de ese email con `iapro_paso_embudo = contacto` y cuenta cuántos
  upserts de ese email traen `lifecyclestage = lead` (debe ser 1).
- Caso bot y caso sin privacidad: la etapa verifica lo que pide RF-76, no llama a la cola y termina `ETAPA LISTA` con
  `terminaCaso: true`.
- Un rótulo que la pantalla no muestra, o una clave sin literal, detiene la etapa con `DETENIDO` y el rótulo o la clave
  en la causa, antes de pulsar el botón.
- `replica/etapas.mjs` (`correrCadena`): pasa al contexto de cada etapa `kit`, `literal`, `supabase`, `fetchImpl`,
  `direccion`, `firmar` y `dormir` si los recibe (sin cambiar lo que ya pasa), y una etapa que termina `ETAPA LISTA`
  con `terminaCaso: true` corta la cadena en `ETAPA LISTA` sin cargar las siguientes.
- `replica/runner.mjs` (`correrReplica`): entrega a `correrCadena` el `kit` validado, la `direccion` del perfil y un
  `firmar` hecho con `N8N_HMAC_SECRET` del `env`, cuya firma se registra en el limpiador (RF-73).
- `replica/firma.mjs`: `crearFirmador({ secreto, reloj, alFirmar })` → `firmar(cuerpo)` = `t=<unix>,v1=<hex>`,
  HMAC-SHA256 de `<t>.<cuerpo>` (formato de `src/lib/firma.ts` y de la skill `plataforma-automatizacion` §Firmas), con
  `node:crypto` y sin importar nada de la app.
- `replica/navegador.mjs`: la pestaña suma `escribir(rotulo, texto)`, `marcar(rotulo, valor)`, `clic(rotulo)`,
  `textoDe(selector)` y `ubicacion()` (las que no existan al empezar el bloque; las que ya dejó RF-75 en el bloque 2 se
  reutilizan sin cambiarlas) y `escrituras()`, la lista de escrituras que el filtro dejó pasar (método, origen y ruta,
  sin query ni cuerpo).

**NO**
- La oferta `escritura` (su rótulo de empresa y sus rutas) y un valor fuera del catálogo de la oferta: RF-81, bloque 5
  de esta tanda (Spec §7.3). Aquí, una `oferta` distinta de `diagnostico` no se recorre.
- Saltar el contacto cuando el lead ya existe o retomar por `--email`: RF-71, bloque 6 (Spec §7.2). Aquí la guardia
  (B-08) rechaza escribir si el lead ya existe.
- Cómo el servicio lee los literales de `src/content` (el `literal` real, el `Dockerfile`) y la comparación general de
  textos de cada pantalla con la ficha: RF-70, bloque 1 (Spec §7.2, RN-34). Esta etapa solo usa `literal` para actuar y
  para el literal del error de privacidad.
- La entrada, los UTM y las cookies: RF-75, bloque 2. Las preguntas y el celular: RF-77, bloque 4.
- Los eventos del Pixel (RF-12 dice que el bot no los envía; RF-76 no lo pide a esta etapa) y el código HTTP de cada
  `POST` (control K6): la comparación de Spec §7.6 (RF-86).
- El resumen con sus siete secciones y la fila de `replica_corridas`: RF-72, bloque 6.
- Los kits `diagnostico-bot` y `diagnostico-sin-privacidad` y los demás casos: tanda D (Spec RF-83; plan
  `02-plan-construccion-tandas.md:139-140`, «los ocho kits restantes»). Aquí viven en memoria dentro de la prueba.
- Tocar `src/`, `supabase/`, la Spec, `factory.config.json`, `package.json`, `replica/package.json`,
  `replica/Dockerfile`, `replica/ambientes.json`, los kits, `replica/barreras.mjs`, `replica/limpiador.mjs`,
  `replica/kit.mjs` o las pruebas de la tanda B (`replica/*.test.mjs` que ya existen). Ninguna dependencia nueva.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `replica/etapas/contacto.mjs` | crear | la etapa `contacto`: pasos, rótulos por clave, relectura de `leads` y del espejo, cola firmada |
| `replica/etapas/contacto.test.mjs` | crear | C1 a C12, C15 y C16 con pestaña, Supabase, cola y reloj simulados |
| `replica/etapas.mjs` | modificar | el contexto lleva `kit`, `literal`, `supabase`, `fetchImpl`, `direccion`, `firmar` y `dormir`; `terminaCaso` corta la cadena |
| `replica/runner.mjs` | modificar | `correrReplica` entrega `kit`, `direccion` y `firmar` a la cadena |
| `replica/firma.mjs` | crear | `crearFirmador` con `node:crypto` |
| `replica/firma.test.mjs` | crear | C14 |
| `replica/navegador.mjs` | modificar | `escribir`, `marcar`, `clic`, `textoDe`, `ubicacion` y `escrituras()` en la pestaña |
| `replica/navegador-formulario.test.mjs` | crear | C17 y C18 con CDP simulado |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 163`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de los casos** (inventados; `node:test` y `node:assert/strict`, sin red):
- `KIT` = el kit de `cargarKit("diagnostico-califica-agenda")` (`replica/kit.mjs`), leído por la prueba; `R` =
  `KIT.recorrido`, `F` = `KIT.ficha`. Las variantes se arman en memoria: `R_MKT` (con
  `contacto.consentimientoMarketing: true`), `R_BOT` (con `bot: true`) y `R_SINPRIV` (con
  `contacto.aceptaPrivacidad: false`).
- `EMAIL` = `"contacto-76@replica.invalid"`, `LEAD` = `{ email: EMAIL, nombre: R.contacto.nombre }`, `D` =
  `"https://dev.ejemplo.test"`, `SUPA` = `{ url: "https://pruebas.supabase.invalid", clave: "clave-ficticia-76" }`.
- `literal(clave)` = `"L·" + <lo que va después de "#">` (p. ej. `"L·pasoContacto.boton"`); `PRIV` =
  `"L·pasoContacto.privacidad.antesL·pasoContacto.privacidad.linkL·pasoContacto.privacidad.despues"`.
- `FIRMA` = `"t=1,v1=ab"`, devuelta por un `firmar` espía; `dormir` = espía que resuelve al instante.
- **Pestaña simulada:** muestra los rótulos de `literal`; anota cada `escribir`, `marcar` y `clic` en orden; `ubicacion()`
  = `D + "/empezar"`; al `clic("L·pasoContacto.boton")`, si privacidad está marcada agrega `{ metodo: "POST", origen: D,
  ruta: "/api/lead" }` a `escrituras()` y la base simulada crea la fila; si no, `textoDe("body")` pasa a incluir
  `"L·pasoContacto.errores.privacidad"` y no agrega nada.
- **Red simulada** (`fetchImpl`): `GET SUPA.url + "/rest/v1/leads…"` responde la lista de filas del email;
  `GET SUPA.url + "/rest/v1/hubspot_espejo…"` responde las filas del espejo; `POST D + "/api/salidas/pendientes"` responde
  200 `{ "correo": [], "social": [] }`. `FILA` = `{ ...F.supabase.contacto, email: EMAIL, privacidad_aceptada_en:
  "2027-01-02T15:00:00Z" }`; `UPSERT(props)` = `{ metodo: "POST", ruta: "/crm/v3/objects/contacts/batch/upsert", cuerpo:
  { inputs: [{ idProperty: "email", id: EMAIL, properties: { email: EMAIL, ...props } }] } }`.
- **Contexto de etapa** (`CTX`): `{ etapa: "contacto", pestana, email: EMAIL, lead: LEAD, kit: { recorrido: R, ficha: F },
  literal, supabase: SUPA, fetchImpl, direccion: D, firmar, dormir, antesDeEscribir: espía que responde `{ ok: true }`,
  saltar, paso: espía que anota el nombre y corre la función }`.

**Del cambio:**
- **C1** · Dado `CTX` con la base sin fila hasta el clic y `FILA` después, y el espejo con `UPSERT(F.hubspot.contacto)` ·
  Cuando se llama `correr(CTX)` de `replica/etapas/contacto.mjs` · Entonces la pestaña recibió, en este orden,
  `escribir("L·pasoContacto.campos.nombre.label", R.contacto.nombre)`, `escribir("L·pasoContacto.campos.email.label",
  EMAIL)`, `escribir("L·pasoContacto.campos.empresa.label", R.contacto.empresa)`, `marcar(PRIV, true)` y
  `clic("L·pasoContacto.boton")`; ningún `marcar` con `"L·pasoContacto.marketing"` ni `escribir` con
  `"L·pasoContacto.trampa"`; `paso` se llamó con `formulario`, `enviar`, `releer` y `espejo`, en ese orden; y `pasos`
  del módulo es `["formulario", "enviar", "releer", "espejo"]`
  · **Verifica:** `replica/etapas/contacto.test.mjs` › «C1 · llena el formulario con el lead y el caso»
- **C2** · Dado el mismo `CTX` · Cuando corre la etapa · Entonces `antesDeEscribir` recibió, antes del `clic` del botón,
  exactamente `{ metodo: "POST", url: D + "/api/lead", desde: "pantalla", urlPagina: D + "/empezar", etapa: { nombre:
  "contacto", acepta: [null], primera: true }, estadoLead: null }`; y, con un `antesDeEscribir` que lanza `Error("la
  barrera B-05 no autorizó la escritura")`, la pestaña no recibe ningún `clic` y `correr` no resuelve `ETAPA LISTA`
  · **Verifica:** `replica/etapas/contacto.test.mjs` › «C2 · pide permiso antes de enviar y sin permiso no pulsa»
- **C3** · Dado `CTX` con `kit.recorrido = R_MKT` · Cuando corre la etapa · Entonces la pestaña recibió
  `marcar("L·pasoContacto.marketing", true)` una sola vez, después de `marcar(PRIV, true)` y antes del `clic`
  · **Verifica:** `replica/etapas/contacto.test.mjs` › «C3 · marketing solo si el caso lo dice»
- **C4** · Dado `CTX` con `FILA` y el espejo con un único `UPSERT(F.hubspot.contacto)` · Cuando corre la etapa · Entonces
  resuelve `resultado: "ETAPA LISTA"`, `diferencias` es `[]` y no trae `terminaCaso`; cada llamada de la etapa a
  `SUPA.url` es `GET` con el encabezado `apikey` igual a `SUPA.clave`
  · **Verifica:** `replica/etapas/contacto.test.mjs` › «C4 · lead y espejo iguales a la ficha dejan ETAPA LISTA sin diferencias»
- **C5** · Dado `CTX` con la fila releída igual a `FILA` pero `paso_embudo: "preguntas"` y `privacidad_aceptada_en:
  null` · Cuando corre la etapa · Entonces resuelve `ETAPA LISTA` y `diferencias` incluye `{ campo:
  "leads.paso_embudo", esperado: "contacto", guardado: "preguntas" }` y `{ campo: "leads.privacidad_aceptada_en",
  esperado: "no nulo", guardado: null }`
  · **Verifica:** `replica/etapas/contacto.test.mjs` › «C5 · una columna distinta se anota y la etapa sigue»
- **C6** · Dado `CTX` con `FILA` · Cuando corre la etapa · Entonces la red recibió **un** `POST D +
  "/api/salidas/pendientes"` con cuerpo `""` y encabezado `x-iapro-firma` igual a `FIRMA`, después de la primera lectura
  de `leads` que trajo la fila y antes de la primera lectura de `hubspot_espejo`; `firmar` se llamó con `""`;
  `antesDeEscribir` recibió para él un objeto con `metodo: "POST"`, `url: D + "/api/salidas/pendientes"` y `desde:
  "fuera_de_pantalla"`; y el resultado trae `fuera_de_pantalla: [{ metodo: "POST", ruta: "/api/salidas/pendientes" }]`
  · **Verifica:** `replica/etapas/contacto.test.mjs` › «C6 · la cola se pide firmada, declarada y antes de leer el espejo»
- **C7** · Dado `CTX` con `FILA` y el espejo con `UPSERT({ ...F.hubspot.contacto, iapro_calificacion: "califica" })` ·
  Cuando corre la etapa · Entonces resuelve `ETAPA LISTA` y `diferencias` incluye `{ campo: "espejo.iapro_calificacion",
  esperado: "pendiente", guardado: "califica" }`
  · **Verifica:** `replica/etapas/contacto.test.mjs` › «C7 · una propiedad distinta del espejo se anota»
- **C8** · Dado `CTX` con `FILA` y (a) el espejo con dos `UPSERT(F.hubspot.contacto)` o (b) el espejo vacío · Cuando
  corre la etapa · Entonces en (a) `diferencias` incluye `{ campo: "espejo.lifecyclestage", esperado: "lead una vez",
  guardado: "2 veces" }`, en (b) `{ campo: "espejo.lifecyclestage", esperado: "lead una vez", guardado: "0 veces" }`, y
  en ambos resuelve `ETAPA LISTA`; con un solo upsert (C4) esa diferencia no aparece
  · **Verifica:** `replica/etapas/contacto.test.mjs` › «C8 · el espejo recibe lifecyclestage lead una sola vez»
- **C9** · Dado `CTX` con `kit.recorrido = R_BOT` y la base sin fila en ninguna lectura, aunque la pestaña agregue el
  `POST /api/lead` a `escrituras()` · Cuando corre la etapa · Entonces la pestaña recibió
  `escribir("L·pasoContacto.trampa", "https://bot.replica.invalid")` antes del `clic`; `leads` se leyó 11 veces (1 previa
  y 10 en `releer`) y `dormir` se llamó 9 veces, siempre con `1000`; no hubo ningún `POST` a `/api/salidas/pendientes` ni
  lectura de `hubspot_espejo`; resuelve `{ resultado: "ETAPA LISTA", terminaCaso: true }` con `diferencias: []`. Con la
  misma entrada y una fila en la base, `diferencias` incluye `{ campo: "leads", esperado: "ninguna fila", guardado: "1
  fila" }`
  · **Verifica:** `replica/etapas/contacto.test.mjs` › «C9 · el caso bot no deja fila»
- **C10** · Dado `CTX` con `kit.recorrido = R_SINPRIV` · Cuando corre la etapa · Entonces la pestaña no recibió
  `marcar(PRIV, …)`, sí recibió el `clic` del botón, `escrituras()` no trae ningún `POST` con ruta `/api/lead`, `leads` no
  trae fila tras las 10 lecturas, no hubo `POST` a la cola, y resuelve `{ resultado: "ETAPA LISTA", terminaCaso: true }`
  con `diferencias: []` y `textos_distintos: []`. Si la pantalla no muestra `"L·pasoContacto.errores.privacidad"`,
  `textos_distintos` incluye `{ pantalla: "contacto", esperado: "L·pasoContacto.errores.privacidad", visto: null }` y la
  etapa igual resuelve `ETAPA LISTA`; si `escrituras()` trae un `POST /api/lead`, `diferencias` incluye `{ campo:
  "POST /api/lead", esperado: "ninguno", guardado: "1" }`
  · **Verifica:** `replica/etapas/contacto.test.mjs` › «C10 · sin privacidad no sale ningún POST y aparece el literal»
- **C11** · Dado `CTX` con una pestaña que no muestra `"L·pasoContacto.campos.empresa.label"` (su `escribir` rechaza con
  ese rótulo) · Cuando corre la etapa · Entonces resuelve `resultado: "DETENIDO"`, `paso: "formulario"` y una `causa`
  que contiene `L·pasoContacto.campos.empresa.label`; `antesDeEscribir` no se llamó y la pestaña no recibió `clic`
  · **Verifica:** `replica/etapas/contacto.test.mjs` › «C11 · un rótulo que no existe detiene con ese rótulo en la causa»
- **C12** · Dado `CTX` con un `literal` que devuelve `null` para `src/content/landing.ts#pasoContacto.boton` · Cuando
  corre la etapa · Entonces resuelve `resultado: "DETENIDO"` con una `causa` que contiene
  `src/content/landing.ts#pasoContacto.boton`, sin llamar a `antesDeEscribir` ni a `clic`
  · **Verifica:** `replica/etapas/contacto.test.mjs` › «C12 · una clave sin literal detiene nombrando la clave»
- **C13** · Dado el cambio aplicado · Cuando se corre, desde la raíz,
  `grep -rnE "Email de trabajo|Continuar|Acepto la|Para continuar debes|Sitio web \(deja" replica --include=*.mjs` ·
  Entonces la salida está vacía: el módulo guarda claves de `src/content`, no textos (RN-34; issue #163, notas). La misma
  búsqueda sobre `replica/`, hecha con Grep al escribir esta spec, da vacío hoy.
  · **Verifica:** el comando, salida vacía
- **C14** · Dado `crearFirmador({ secreto: "hmac-ficticio-76", reloj: { ahora: () => 1798902000000 }, alFirmar })` con
  `alFirmar` espía · Cuando se llama `firmar("")` · Entonces devuelve `"t=1798902000,v1=" + createHmac("sha256",
  "hmac-ficticio-76").update("1798902000.").digest("hex")` (calculado en la prueba con `node:crypto`) y `alFirmar` se
  llamó una vez con ese mismo texto; con `secreto: ""` o sin él, `firmar("")` lanza un error; y, desde la raíz,
  `grep -oE "from ['\"][^'\"]+['\"]" replica/firma.mjs | grep -v "['\"]node:"` da vacío
  · **Verifica:** `replica/firma.test.mjs` › «C14 · firma t y v1 sobre el cuerpo y la registra», y el comando
- **C15** · Dado `correrCadena` de `replica/etapas.mjs` con `etapa: "contacto"`, un cargador espía y las opciones `kit`,
  `literal`, `supabase`, `fetchImpl`, `direccion`, `firmar` y `dormir` · Cuando corre · Entonces el contexto que recibe
  la etapa trae esas siete claves con los mismos objetos (`===`) además de las que ya pasaba; y con `etapa: "todo"`, una
  `entrada` simulada que resuelve `{ resultado: "ETAPA LISTA" }` y una `contacto` simulada que resuelve `{ resultado:
  "ETAPA LISTA", terminaCaso: true }`, el cargador se llamó solo con `entrada` y `contacto`, el resultado es `ETAPA
  LISTA` y `notas` incluye `"el caso termina en la etapa contacto"`. `node --test replica/etapas.test.mjs` sigue con
  código 0
  · **Verifica:** `replica/etapas/contacto.test.mjs` › «C15 · la cadena entrega el contexto y corta con terminaCaso»
- **C16** · Dado `correrReplica` con `argv` `["--caso", "diagnostico-califica-agenda", "--etapa", "contacto",
  "--ambiente", "dev"]`, el `ENV_DEV` de #162 `01-spec-INT-1.md` (§5, «Datos de todos los casos»), una red simulada que
  responde la salud con `supabase: "ok"` y la fila centinela, un abridor simulado y un cargador espía cuya etapa resuelve
  `ETAPA LISTA` sin escribir · Cuando corre · Entonces el contexto de `contacto` trae `kit` igual (`deepEqual`) a
  `cargarKit("diagnostico-califica-agenda").kit`, `direccion` igual a `dev.direccion` de `replica/ambientes.json` (leído
  por la prueba) y un `firmar` cuyo `firmar("")` cumple `/^t=\d+,v1=[0-9a-f]{64}$/`; ni `resumen` ni `cadena` (en
  `JSON.stringify`) contienen el `N8N_HMAC_SECRET` de `ENV_DEV`
  · **Verifica:** `replica/etapas/contacto.test.mjs` › «C16 · el runner da a la etapa el kit, la dirección y la firma»
- **C17** · Dado `crearPestana` con un CDP simulado como el de `replica/navegador.test.mjs` (responde `Target.createTarget`,
  `Target.attachToTarget` y las órdenes de preparación) · Cuando se arma la pestaña · Entonces `escribir`, `marcar`,
  `clic`, `textoDe`, `ubicacion` y `escrituras` son funciones; y, tras `cerrar()`, `escribir("Nombre", "x")`,
  `marcar("x", true)`, `clic("x")`, `textoDe("body")` y `ubicacion()` rechazan con un error cuyo mensaje es
  `"la pestaña está cerrada"`, sin que el CDP reciba ninguna orden después de `Target.closeTarget`
  · **Verifica:** `replica/navegador-formulario.test.mjs` › «C17 · la pestaña suma el formulario y cerrada no manda nada»
- **C18** · Dado una pestaña con origen `D` · Cuando el CDP simulado pausa `POST D + "/api/lead?x=1"` (pasa) y `POST
  "https://otro.ejemplo.test/api/lead"` (se corta) · Entonces `escrituras()` es exactamente `[{ metodo: "POST", origen:
  D, ruta: "/api/lead" }]`, sin la query, y lo que devuelve es una copia (cambiarla no cambia la siguiente llamada)
  · **Verifica:** `replica/navegador-formulario.test.mjs` › «C18 · escrituras lista solo lo que pasó, sin query»
- **Suite:** `pnpm replica:check` (`node --test "replica/**/*.test.mjs"`) termina con código 0, incluidas las pruebas de la
  tanda B sin cambios.

## 6. Riesgos y supuestos
- **Riesgo de datos:** en una corrida real la etapa escribe en el **Supabase de pruebas** por la app de `dev` (una fila
  de `leads`, sus `lead_eventos` y su salida `crm` por el trigger `leads_crm_alta`) y, al pedir la cola, la app entrega al
  espejo **todas** las salidas `crm` pendientes de `dev` y suma un intento a las `correo` o `social` con la carga
  incompleta (skill `plataforma-automatizacion` §La cola). No se borra nada y no sale ningún correo: en `dev` no hay n8n
  que entregue (diseño D14). Nada toca `production` ni el portal `52065410` (RN-28): la guardia lo impide antes de cada
  escritura y en `production` el runner no abre el navegador (#162 INT-1).
- **Riesgo de seguridad:** la etapa nunca recibe `N8N_HMAC_SECRET`: solo `firmar`, y la firma queda registrada en el
  limpiador (RF-73). El email del runner va en la URL de lectura del Supabase de pruebas (como ya hace B-03): es del
  dominio `replica.invalid`, no un dato personal (RN-30).
- **Nivel esperado: medio**, por la regla `replica/**` de `riesgo.reglas_proyecto` (`factory.config.json:237-241`; las
  pruebas no cuentan). Subiría a **alto** si el cambio tocara `replica/Dockerfile`, `package.json`,
  `factory.config.json`, `supabase/` o `src/`, todos fuera de §4.
- **S1** · La casilla de privacidad se deja sin marcar solo con `recorrido.contacto.aceptaPrivacidad === false`; el
  nombre viene del campo `aceptaPrivacidad` del formulario (`src/lib/lead.ts:71`). RF-82 no nombra este campo en el
  recorrido; el caso `diagnostico-sin-privacidad` (diseño §7.3) lo necesita.
- **S2** · Dejar el contacto en el espejo exige pedir la cola: en `dev` no hay `HUBSPOT_TOKEN` y el contacto llega solo
  por la cola `crm` (diseño §9.4), y nadie más la pide en `dev` (D14). La cola es excepción declarada (RN-31, §6.2) y la
  guardia ya la admite (`replica/barreras.mjs:39-44`).
- **S3** · `privacidad_aceptada_en` se compara solo como no nulo porque es hora del servidor (diseño §9.4).
- **S4** · Lo que la pestaña hace dentro de la página (buscar el rótulo exacto, escribir en un campo de React, marcar,
  pulsar) no se puede probar con el CDP simulado del gate: C17 y C18 prueban el contrato y el cierre, y el comportamiento
  en la página se mide en la primera corrida real sobre `dev` (diseño §13, «Punta a punta»).
- **S5** · 10 lecturas con 1 s entre ellas (unos 10 s) caben en la cota de 2 min de la etapa (diseño §6).
- **S6** · Los comandos de C13 y C14 no se pudieron correr en la terminal (esta sesión no tiene Bash); la búsqueda de C13
  se hizo con Grep sobre `replica/` y da vacío.

## 7. Preguntas abiertas
- P1 · Los nombres que esta spec fija en el contexto de la etapa (`kit`, `literal`, `supabase`, `fetchImpl`,
  `direccion`, `firmar`, `dormir`) pueden chocar con los que fijen las specs de RF-70 (bloque 1) y RF-75 (bloque 2), que
  aún no existen · **Bloquea:** no · **Se resuelve con:** las specs de esos bloques; si ya fijaron otro nombre para lo
  mismo, manda el del bloque anterior y el bloque de integración (INT-1) lo une.
- P2 · RF-76 dice que con el campo trampa «la app responde ok»; la pestaña ve la petición pero no su respuesta, así que
  aquí se mide el efecto (no queda fila) · **Bloquea:** no · **Se resuelve con:** el control K6 de la comparación (Spec
  §7.6, RF-86; diseño §9.1).

## 8. Fuera de la Spec
- El valor `https://bot.replica.invalid` del campo trampa, el corte de la cadena con `terminaCaso` y la lista
  `escrituras()` de la pestaña: son técnica para cumplir RF-76 (casos bot y sin privacidad, diseño §7.3), no requisitos
  nuevos del producto.

# Spec · bloque 2/4 · adaptadores, batería de contrato y HubSpot con negocios (tarea 66)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-43 · C1». -->

- **Bloque:** 2/4 · **RF:** RF-43 · **Base:** no

---

<!-- 01-spec-RF-43.md -->
# Spec · tarea 66 · RF-43 · adaptadores de herramientas y HubSpot con negocios

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #66 · **Bloque:** 2/4 (adaptadores, batería de contrato y HubSpot con negocios)
- **Versión:** rehecha con las «Respuestas» del issue (`issue.md` §Respuestas RF-43 · P1 a P4); la numeración C1..C18 de la
  versión anterior se mantiene (otras specs de la tanda la citan) y se suman C19 y C20.

## 1. Objetivo
Crear la capa de adaptadores `src/lib/proveedores/`: las cuatro interfaces (CRM, correo, redes, agenda), la elección de
cada herramienta por variable y el adaptador de HubSpot, que envuelve `src/lib/hubspot.ts` sin cambiarlo y suma los
negocios del pipeline «Escritura en un clic» buscados por etiqueta. Es para el servidor (la cola de RF-44 y las tandas
siguientes): cambiar de herramienta tocará solo su adaptador y su variable, y HubSpot no recibe ninguna propiedad ni opción nueva.

## 2. Contexto (fuentes)
- Spec §6.3 · RF-43 (requisito y su criterio: `contrato.test-kit.ts` y `hubspot-crm.test.ts` «crea el negocio en la
  etapa pedida», «mueve el negocio», «no crea propiedades», todo con `fetch` simulado; `elegirProveedor('crm', env)`
  devuelve `ninguno` cuando la variable lo dice). Sin ⚠ en el mapa.
- Spec §6.1 (fila «Un solo CRM»: pipeline «Escritura en un clic» con etapas Lead · Demo agendada · Demo hecha · Prueba
  · Cliente · Perdido; no se crea `iapro_oferta`) · Spec §6.3 · RF-42 (valores de `etapa_venta`) · Spec §6.4 · RF-47
  (la cancelación deja la etapa en `calificado`) · Spec §6.5 · RF-51 y RN-18 (dueñas de cuándo se crea y mueve el
  negocio; tanda C) · Spec §4 · RNF-04 (pruebas sin servicios reales), RNF-07 (las cuatro variables `*_PROVEEDOR` son del
  servidor y no secretas; `BREVO_API_KEY` y `META_PAGE_TOKEN` solo en n8n) y RNF-08 (la herramienta se usa solo por su
  adaptador; su criterio de `grep "api.hubapi.com"`). Spec §6.3 · RF-44 (credenciales de Brevo y Meta solo en n8n).
- Spec §2.1 · RF-15 (upsert por email), RF-16 (reintentos), RF-17 (sin token no se llama) y RN-04 (`lifecyclestage`
  solo en el paso de contacto, ya dentro de `toHubSpotProperties`).
- **Respuestas** (`issue.md` §Respuestas): RF-43 · P1 (el rol de la oferta `escritura` queda solo en Supabase; no se
  agregan opciones a la propiedad de rol en HubSpot) · RF-43 · P2 (nombre del negocio «<empresa o estudio> · Escritura
  en un clic»; sin empresa, «<nombre y apellido> · Escritura en un clic») · RF-43 · P3 (los adaptadores de correo y
  redes de la app solo arman la salida para la cola; el envío real lo hace n8n con sus credenciales) · RF-43 · P4 (al
  cancelar la demo el negocio no se mueve y queda en «Demo agendada»; al reagendar se reutiliza el mismo negocio; pasarlo
  a perdido lo decide el responsable en el CRM).
- Diseño `docs/embudo-escritura/01-diseno-construccion.md` §3 (fila «Adaptadores»), §5 (firmas de las interfaces,
  variables y adaptador de HubSpot), §4.2 (columnas de `citas` y `publicaciones`), §6 (credenciales solo en n8n), §14
  (variables) y D3, D10. El issue lo pide como supuesto. Plan `docs/embudo-escritura/02-plan-construccion-tandas.md` §4
  Tanda A (líneas 76 a 80: deja las interfaces y el adaptador de HubSpot con contactos y negocios).
- Skill `plataforma-datos` (§HubSpot: sin propiedades nuevas, valores exactos de `src/lib/lead.ts`, una opción nueva se
  crea antes en HubSpot y nunca desde la fábrica; §Nunca en tests), skill `plataforma-automatizacion` (n8n transporta;
  `BREVO_API_KEY` y `META_PAGE_TOKEN` solo en n8n) y skill `stack-app` (tests co-ubicados con `fetch` y `sleep`
  inyectados; sin dependencias nuevas).
- Specs hermanas de la tanda: `01-spec-RF-42.md` (C5 y C7: la fila de escritura trae `rol: "titular"` y la llamada
  directa de RF-15 no manda las respuestas de la oferta a HubSpot), `01-spec-RF-44.md` (usa `crearProveedorCrm`,
  `upsertContacto` que rechaza si HubSpot falla, y la forma `CorreoArmado`), `01-spec-RN-15.md` (C7 y la guardia de
  hosts) y `01-spec-INT-1.md` (cita RF-43 · C2, C3, C5, C6 y C15). Ninguna deja nada a esta con `→ #66 · RF-43` que no
  esté en el SÍ.
- Código medido (FA-48, hoy): `src/lib/proveedores/` no existe (Glob). `src/lib/hubspot.ts` exporta `upsertContact`,
  `buildUpsertBody`, `toHubSpotProperties` (recibe `Lead`, no `LeadRow`), `leerContactoPorEmail`, `leerContactoPorId`,
  `buscarContactos`, `HUBSPOT_UPSERT_URL`, `HUBSPOT_SEARCH_URL` y `HUBSPOT_CONTACTS_URL`; `pedirConReintentos` no se
  exporta y `upsertContact` no devuelve el cuerpo de HubSpot (no da el id del contacto). `LeadRow` es
  `Record<string, string | boolean | null>` en `src/lib/supabase.ts`, con una sola columna `nombre` (nombre y apellido
  juntos; `contactoSchema` de `src/lib/lead.ts` exige `nombre` y `empresa` en el paso de contacto). `vitest.config.mts`
  incluye `src/**/*.test.ts` (entra la subcarpeta). Fuera de tests, `api.hubapi.com` solo aparece en `src/lib/hubspot.ts`,
  y `api.brevo.com`, `graph.facebook.com`, `BREVO_API_KEY` y `META_PAGE_TOKEN` en ningún archivo de `src/` (Grep).

## 3. Alcance
**SÍ**
- `src/lib/proveedores/crm.ts`: `ETAPAS_VENTA` (`lead`, `calificado`, `demo_agendada`, `demo_hecha`, `prueba`,
  `cliente`, `perdido`), el tipo `EtapaVenta`, el mapa etapa ↔ etiqueta y la interfaz del diseño §5:
  `ProveedorCrm { upsertContacto(lead: LeadRow): Promise<{ idExterno: string }>; crearNegocio(lead: LeadRow, etapa: EtapaVenta): Promise<{ idExterno: string }>; moverNegocio(idExterno: string, etapa: EtapaVenta): Promise<void>; negociosModificadosDesde(desde: Date): Promise<Array<{ idExterno: string; etapa: EtapaVenta; email: string }>> }`.
  Si al construir este bloque `src/lib/lead.ts` ya exporta los valores de `etapa_venta` (bloque 1), se importan de ahí (FA-125).
- `src/lib/proveedores/correo.ts`: `CorreoArmado { destinatario: string; asunto: string; html: string; texto: string; cabeceras: Record<string, string> }`
  (lo que RF-44 arma para `correo`) y `ProveedorCorreo { enviar(correo: CorreoArmado): Promise<{ idExterno: string }> }`,
  con un comentario que diga que en la app el adaptador de correo solo arma la salida para la cola y que el envío real
  lo hace n8n con su credencial (Respuesta RF-43 · P3).
- `src/lib/proveedores/social.ts`: `RedSocial = "instagram" | "facebook" | "linkedin"` (diseño §4.2), `PublicacionVideo { video: string; texto: string; enlace: string }`
  y `ProveedorSocial { responderComentario(red: RedSocial, idComentario: string, texto: string); enviarMensaje(red: RedSocial, idUsuario: string, texto: string); publicarVideo(red: RedSocial, publicacion: PublicacionVideo) }`,
  las tres con `Promise<{ idExterno: string }>`, con el mismo comentario de P3 (redes: arma para la cola, envía n8n).
- Ningún archivo de `src/lib/proveedores/` llama a la API de Brevo o de Meta ni nombra sus credenciales (Respuesta
  RF-43 · P3; Spec RF-44 y RNF-07).
- `src/lib/proveedores/agenda.ts`: `Cita { oferta: string; proveedor: string; idExterno: string; inicio: string; estado: "agendada" | "cancelada" | "hecha"; enlace?: string; reprogramar?: string; reservadaEn?: string }`
  (columnas de `citas`, diseño §4.2) y `ProveedorAgenda { urlReserva(oferta: string, prefill: { nombre?: string; email?: string; utm?: Utm | null }): string; leerEvento(webhook: unknown): Cita | null }`.
- `src/lib/proveedores/elegir.ts`: `elegirProveedor(tipo: "crm" | "correo" | "social" | "agenda", env)` lee
  `CRM_PROVEEDOR`, `CORREO_PROVEEDOR`, `SOCIAL_PROVEEDOR` o `AGENDA_PROVEEDOR` y devuelve el nombre: sin la variable (o
  vacía, como lee `leerConfigSupabase`) el de por defecto (`hubspot`, `brevo`, `meta`, `calendly`); con `ninguno`,
  `ninguno`. Y `crearProveedorCrm(env, deps?)`: `null` si el CRM elegido es `ninguno`; si es `hubspot`, el adaptador
  de HubSpot con `HUBSPOT_TOKEN` de `env` (`deps` lleva `fetchImpl` y `sleep` para las pruebas).
- `src/lib/proveedores/hubspot-crm.ts`: `crearProveedorCrmHubspot({ token, fetchImpl?, sleep? }): ProveedorCrm`, con
  este contrato HTTP (Bearer `token` en cada llamada; S7):

  | Método | Llamadas a HubSpot, en orden |
  |---|---|
  | `upsertContacto(fila)` | `upsertContact` de `hubspot.ts` (`POST HUBSPOT_UPSERT_URL`, con sus reintentos RF-16) y luego `leerContactoPorEmail(email, ["hs_object_id"])` (`GET https://api.hubapi.com/crm/v3/objects/contacts/<email>?idProperty=email&properties=hs_object_id`); `idExterno` = `hs_object_id` |
  | pipeline y etapas (una vez por instancia) | `GET https://api.hubapi.com/crm/v3/pipelines/deals` → `results[]` con `id`, `label` y `stages[]` (`id`, `label`); se toma el de `label` «Escritura en un clic» |
  | `crearNegocio(fila, etapa)` | `POST https://api.hubapi.com/crm/v3/objects/deals` con `{ properties: { dealname, pipeline, dealstage } }`; `idExterno` = `id` de la respuesta |
  | `moverNegocio(id, etapa)` | `PATCH https://api.hubapi.com/crm/v3/objects/deals/<id>` con `{ properties: { dealstage } }` |
  | `negociosModificadosDesde(desde)` | `POST https://api.hubapi.com/crm/v3/objects/deals/search` con los filtros `pipeline EQ <id>` y `hs_lastmodifieddate GTE String(desde.getTime())`, `properties: ["dealstage"]`, `limit: 100` (con `paging.next.after`, como `buscarContactos`); por cada negocio con etapa conocida, `GET https://api.hubapi.com/crm/v3/objects/deals/<id>?associations=contacts` y `leerContactoPorId(<idContacto>, ["email"])` de `hubspot.ts` |

  Etapa ↔ etiqueta por nombre (Spec §6.1): `lead` «Lead» · `demo_agendada` «Demo agendada» · `demo_hecha` «Demo
  hecha» · `prueba` «Prueba» · `cliente` «Cliente» · `perdido` «Perdido». `calificado` no tiene etapa en el pipeline:
  ni `crearNegocio` ni `moverNegocio` escriben con ella (Respuesta RF-43 · P4: al cancelar la demo el negocio no se mueve).
- Nombre del negocio (`dealname`, Respuesta RF-43 · P2): `<empresa> · Escritura en un clic` con la columna `empresa` de
  la fila; si `empresa` falta, es `null` o queda vacía tras quitar espacios, `<nombre> · Escritura en un clic` con la
  columna `nombre` (nombre y apellido). Separador: espacio, punto medio `·` (U+00B7), espacio.
- `upsertContacto` manda a HubSpot solo las 17 propiedades que ya existen (las 12 del lead de la Spec §2.1.1 y
  `email`, `firstname`, `phone`, `company`, `lifecyclestage`), con las mismas reglas de `toHubSpotProperties`; una
  columna sin propiedad (`oferta`, `etapa_venta`, `operaciones_mes`, `mutuarias`, `correo_*`, `interes`, `saas_*`,
  `privacidad_aceptada_en`, `hubspot_*`) no se manda, y un valor fuera de las opciones de `src/lib/lead.ts` (`ROLES`,
  `TAMANOS`, `PROCESOS`, `PLAZOS`, `CALIFICACIONES`, `PASOS`) tampoco: el rol de la oferta `escritura` queda solo en
  Supabase (Respuesta RF-43 · P1).
- Caminos de error: HubSpot caído, sin token, pipeline o etapa que no existen, `calificado`, y una fila sin `empresa`
  ni `nombre` → el método rechaza con un `Error` cuyo mensaje no contiene el token, sin escribir el negocio.
- `src/lib/proveedores/contrato.test-kit.ts`: la batería de contrato del CRM,
  `probarContratoCrm(nombre: string, fabricar: (escenario: "arriba" | "caido") => ProveedorCrm): void`, que registra un
  `describe("contrato CRM · <nombre>")` con los cinco casos de C16 y no nombra ninguna herramienta. Lo escribe el
  constructor: su nombre no termina en `.test.ts` (el candado no lo cuenta como test y vitest no lo corre solo); lo
  corre `hubspot-crm.test.ts`.

**NO**
- Cambiar `src/lib/hubspot.ts` (RF-43: «sin cambiarlo»), ni exportar de ahí `pedirConReintentos`: las llamadas de
  negocios van sin reintento propio (S4).
- Cambiar `src/lib/lead.ts` (riesgo medio por `reglas_proyecto`; sus valores son las opciones de HubSpot), `src/lib/supabase.ts`,
  `src/lib/registroLead.ts` o `src/app/api/lead/route.ts`: la llamada directa de RF-15 sigue igual (Spec RF-44) y la
  `oferta` y las respuestas de la oferta las trae RF-42 (→ #66 · RF-42 · Spec §6.3, bloque 1 de esta tanda).
- Agregar opciones de rol de la oferta `escritura` (`titular`, `abogado`, `procurador`, `otro`) a la propiedad
  `iapro_rol` de HubSpot, o a `ROLES` (Respuesta RF-43 · P1).
- Usar el adaptador desde la cola, las rutas `POST /api/salidas/*` o el workflow `embudo-salidas` (→ #66 · RF-44 · Spec
  §6.3, bloque 3 de esta tanda).
- Decidir cuándo se crea o mueve el negocio: encolarlo al agendar, reutilizar el mismo negocio al reagendar, no
  moverlo al cancelar (Respuesta RF-43 · P4), asociarlo al contacto y guardar `crm_negocio_id` en `leads` (Spec §6.5 ·
  RF-51 y Spec §6.4 · RF-47; tandas B y C del plan, `02-plan-construccion-tandas.md` líneas 97 a 100, aún sin issue; el
  issue #66 no pide esas RF). Este adaptador solo ejecuta lo que se le pide y rechaza `calificado` (C13).
- `POST /api/crm/etapas`, aplicar la etapa según RN-18 y el workflow `embudo-crm-etapas` (Spec §6.5 · RF-52 y RN-18;
  tanda C del plan, aún sin issue).
- Los adaptadores concretos `brevo-correo.ts`, `meta-social.ts` y `calendly-agenda.ts` y sus baterías de contrato:
  RF-43 no los nombra y el plan de la tanda A (líneas 78 a 80) deja solo las interfaces y el de HubSpot. Cuando
  lleguen, arman la salida para la cola y no envían (Respuesta RF-43 · P3).
- Crear en HubSpot el pipeline, sus etapas, una propiedad o una opción: lo hace el responsable en la última tanda
  (diseño D10 y §17; skill `plataforma-datos`).
- Una dependencia nueva (SDK de HubSpot u otra): `fetch` como `hubspot.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/proveedores/crm.ts` | crear | `ETAPAS_VENTA`, `EtapaVenta`, `ProveedorCrm` y el mapa etapa ↔ etiqueta |
| `src/lib/proveedores/correo.ts` | crear | `CorreoArmado`, `ProveedorCorreo` y el comentario de P3 |
| `src/lib/proveedores/social.ts` | crear | `RedSocial`, `PublicacionVideo`, `ProveedorSocial` y el comentario de P3 |
| `src/lib/proveedores/agenda.ts` | crear | `Cita`, `ProveedorAgenda` |
| `src/lib/proveedores/interfaces.test.ts` | crear | C4 (dobles en memoria de las cuatro interfaces) |
| `src/lib/proveedores/elegir.ts` | crear | `elegirProveedor`, `crearProveedorCrm` |
| `src/lib/proveedores/elegir.test.ts` | crear | C1 a C3 |
| `src/lib/proveedores/hubspot-crm.ts` | crear | `crearProveedorCrmHubspot` |
| `src/lib/proveedores/hubspot-crm.test.ts` | crear | C5 a C16 y C19 |
| `src/lib/proveedores/contrato.test-kit.ts` | crear | `probarContratoCrm` (batería de contrato, C16) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio.** En los de HubSpot: `token = "pat-123"`, `sleep` simulado que resuelve al tiro, y un `fetch` simulado
que responde por método y URL. Su pipeline de prueba: `GET .../crm/v3/pipelines/deals` → 200 `{ results: [{ id:
"p-ventas", label: "Pipeline de ventas", stages: [] }, { id: "p-escritura", label: "Escritura en un clic", stages: [{ id:
"s-lead", label: "Lead" }, { id: "s-demo-agendada", label: "Demo agendada" }, { id: "s-demo-hecha", label: "Demo hecha" },
{ id: "s-prueba", label: "Prueba" }, { id: "s-cliente", label: "Cliente" }, { id: "s-perdido", label: "Perdido" }] }] }`.
La fila inventada `FILA_ESCRITURA = { email: "prueba@estudio.cl", nombre: "Cliente Prueba", empresa: "Estudio Prueba",
paso_embudo: "preguntas", calificacion: "califica", rol: "titular", plazo: "este_mes", oferta: "escritura",
etapa_venta: "calificado", operaciones_mes: "6-15", mutuarias: "si", privacidad_aceptada_en:
"2026-12-15T12:00:00.000Z", hubspot_sincronizado: false }`.

- **C1** · Dado `env = {}` y, aparte, `env = { CRM_PROVEEDOR: "", CORREO_PROVEEDOR: "", SOCIAL_PROVEEDOR: "",
  AGENDA_PROVEEDOR: "" }` · Cuando se llama `elegirProveedor` con `"crm"`, `"correo"`, `"social"` y `"agenda"` ·
  Entonces devuelve, en los dos casos, `"hubspot"`, `"brevo"`, `"meta"` y `"calendly"`
  · **Verifica:** `src/lib/proveedores/elegir.test.ts` › «C1 · sin variable elige la herramienta por defecto»
- **C2** · Dado `env = { CRM_PROVEEDOR: "ninguno" }` · Cuando se llama `elegirProveedor('crm', env)` y
  `elegirProveedor('correo', env)` · Entonces devuelve `"ninguno"` y `"brevo"`; y con `CORREO_PROVEEDOR`,
  `SOCIAL_PROVEEDOR` y `AGENDA_PROVEEDOR` en `"ninguno"`, cada tipo devuelve `"ninguno"`
  · **Verifica:** `src/lib/proveedores/elegir.test.ts` › «C2 · elegirProveedor devuelve ninguno cuando la variable lo dice»
- **C3** · Dado `env = { CRM_PROVEEDOR: "ninguno", HUBSPOT_TOKEN: "pat-123" }` y un `fetch` simulado · Cuando se
  llama `crearProveedorCrm(env, { fetchImpl })` · Entonces devuelve `null` y `fetch` no se llamó; con `env = {
  HUBSPOT_TOKEN: "pat-123" }` devuelve un objeto con las funciones `upsertContacto`, `crearNegocio`, `moverNegocio` y
  `negociosModificadosDesde`
  · **Verifica:** `src/lib/proveedores/elegir.test.ts` › «C3 · con ninguno no hay adaptador de CRM»
- **C4** · Dado un doble en memoria tipado como `ProveedorCrm`, `ProveedorCorreo`, `ProveedorSocial` y
  `ProveedorAgenda` con las firmas de §3 · Cuando se llama un método de cada uno · Entonces cada promesa resuelve
  `{ idExterno: "x" }` (o `undefined` en `moverNegocio`), `urlReserva` devuelve un `string` y `leerEvento({})` devuelve
  `null`; y `pnpm typecheck` termina con código 0
  · **Verifica:** `src/lib/proveedores/interfaces.test.ts` › «C4 · las cuatro interfaces aceptan un doble con las firmas del diseño» y `pnpm typecheck`
- **C5** · Dado el lead de diagnóstico `L = { email: "prueba@estudio.cl", paso: "contacto", nombre: "Cliente Prueba",
  empresa: "Estudio Prueba", aceptaPrivacidad: true, consentimientoMarketing: false, utm: { source: "instagram" } }`
  validado con `leadSchema`, HubSpot que responde 200 al upsert y 200 `{ properties: { hs_object_id: "501" } }` a la
  lectura por email · Cuando se llama `upsertContacto(toLeadRow(L))` · Entonces resuelve `{ idExterno: "501" }`; la
  primera llamada es `POST` a `HUBSPOT_UPSERT_URL` y su cuerpo, leído con `JSON.parse`, es igual (`toEqual`) a
  `buildUpsertBody(toHubSpotProperties(L))` (sin `privacidad_aceptada_en`); la segunda es `GET` a una URL que empieza
  con `https://api.hubapi.com/crm/v3/objects/contacts/prueba%40estudio.cl?` y contiene `idProperty=email`; ambas con
  `Authorization: Bearer pat-123`
  · **Verifica:** `src/lib/proveedores/hubspot-crm.test.ts` › «C5 · upsertContacto envuelve hubspot.ts y devuelve el id del contacto»
- **C6** · Dado `FILA_ESCRITURA` y HubSpot como en C5 · Cuando se llama `upsertContacto(FILA_ESCRITURA)` · Entonces
  `inputs[0].properties` del cuerpo enviado a `HUBSPOT_UPSERT_URL` es exactamente (`toEqual`) `{ email:
  "prueba@estudio.cl", firstname: "Cliente Prueba", company: "Estudio Prueba", iapro_paso_embudo: "preguntas",
  iapro_calificacion: "califica", iapro_plazo: "este_mes" }`: sin `iapro_rol` (`titular` no está en `ROLES`: el rol de
  la oferta queda solo en Supabase), sin `lifecyclestage`, sin `oferta`, `iapro_oferta`, `etapa_venta`,
  `operaciones_mes` ni `mutuarias` · **Respuesta:** issue.md §Respuestas RF-43 · P1
  · **Verifica:** `src/lib/proveedores/hubspot-crm.test.ts` › «C6 · upsertContacto de escritura no manda columnas sin propiedad ni valores fuera de las opciones»
- **C7** · Dado HubSpot que responde 503 a cada intento del upsert · Cuando se llama `upsertContacto(FILA_ESCRITURA)`
  · Entonces la promesa rechaza con un `Error` cuyo `message` no contiene `pat-123`, y no hubo ningún `GET` a
  `.../crm/v3/objects/contacts/` (el reintento de RF-16 lo hace `upsertContact`)
  · **Verifica:** `src/lib/proveedores/hubspot-crm.test.ts` › «C7 · con HubSpot caído upsertContacto rechaza sin mostrar el token»
- **C8** · Dado `crearProveedorCrmHubspot({ token: "", fetchImpl })` · Cuando se llama cada uno de los cuatro métodos
  (con `FILA_ESCRITURA`, `"demo_agendada"`, `"9001"` y `new Date("2026-12-15T10:00:00.000Z")`) · Entonces las cuatro
  promesas rechazan y `fetch` no se llamó ninguna vez (como RF-17: sin token no se llama a HubSpot)
  · **Verifica:** `src/lib/proveedores/hubspot-crm.test.ts` › «C8 · sin token ningún método llama a HubSpot»
- **C9** · Dado el pipeline de prueba y `POST .../crm/v3/objects/deals` que responde 201 `{ id: "9001" }` · Cuando se
  llama `crearNegocio(FILA_ESCRITURA, "demo_agendada")` · Entonces resuelve `{ idExterno: "9001" }`; hubo un `GET` a
  `https://api.hubapi.com/crm/v3/pipelines/deals` y un `POST` a `https://api.hubapi.com/crm/v3/objects/deals` cuyo
  `properties`, leído con `JSON.parse`, es exactamente (`toEqual`) `{ dealname: "Estudio Prueba · Escritura en un clic",
  pipeline: "p-escritura", dealstage: "s-demo-agendada" }` · **Respuesta:** issue.md §Respuestas RF-43 · P2
  · **Verifica:** `src/lib/proveedores/hubspot-crm.test.ts` › «C9 · crea el negocio en la etapa pedida»
- **C10** · Dado el pipeline de prueba y `PATCH .../crm/v3/objects/deals/9001` que responde 200 · Cuando se llama
  `moverNegocio("9001", "prueba")` · Entonces resuelve `undefined` y hubo un `PATCH` a
  `https://api.hubapi.com/crm/v3/objects/deals/9001` cuyo cuerpo, leído con `JSON.parse`, es `{ properties: {
  dealstage: "s-prueba" } }`
  · **Verifica:** `src/lib/proveedores/hubspot-crm.test.ts` › «C10 · mueve el negocio»
- **C11** · Dado un mismo adaptador y el pipeline de prueba · Cuando se llama `crearNegocio(FILA_ESCRITURA,
  "demo_agendada")` dos veces y `moverNegocio("9001", "cliente")` una · Entonces hubo exactamente 1 `GET` a
  `.../crm/v3/pipelines/deals` (la etiqueta se busca una vez y queda en memoria); con un adaptador nuevo, la primera
  llamada vuelve a hacer ese `GET`
  · **Verifica:** `src/lib/proveedores/hubspot-crm.test.ts` › «C11 · busca el pipeline por etiqueta una sola vez»
- **C12** · Dado `GET .../crm/v3/pipelines/deals` que responde 200 solo con «Pipeline de ventas» · Cuando se llama
  `crearNegocio(FILA_ESCRITURA, "demo_agendada")` dos veces sobre el mismo adaptador · Entonces las dos rechazan con
  un `Error` cuyo `message` contiene «Escritura en un clic», no hubo ningún `POST` a `.../crm/v3/objects/deals` y hubo
  2 `GET` al pipeline (la falta no queda en memoria)
  · **Verifica:** `src/lib/proveedores/hubspot-crm.test.ts` › «C12 · sin el pipeline Escritura en un clic no crea el negocio»
- **C13** · Dado el pipeline de prueba sin la etapa «Perdido» · Cuando se llama `moverNegocio("9001", "perdido")`, y
  con el pipeline completo, `crearNegocio(FILA_ESCRITURA, "calificado")` y `moverNegocio("9001", "calificado")` ·
  Entonces las tres rechazan y no hubo ningún `PATCH` ni `POST` a `.../crm/v3/objects/deals` (Spec §6.1: `calificado`
  no es etapa del pipeline; al cancelar la demo el negocio no se mueve y queda en «Demo agendada»)
  · **Respuesta:** issue.md §Respuestas RF-43 · P4
  · **Verifica:** `src/lib/proveedores/hubspot-crm.test.ts` › «C13 · una etapa sin etiqueta en el pipeline no escribe el negocio»
- **C14** · Dado el pipeline de prueba; `POST .../crm/v3/objects/deals/search` que responde 200 `{ results: [{ id:
  "9001", properties: { dealstage: "s-demo-hecha" } }, { id: "9002", properties: { dealstage: "s-otra" } }] }` (sin
  `paging`); `GET .../crm/v3/objects/deals/9001?associations=contacts` → 200 `{ id: "9001", associations: { contacts:
  { results: [{ id: "501" }] } } }`; y `GET .../crm/v3/objects/contacts/501?properties=email` → 200 `{ properties: {
  email: "prueba@estudio.cl" } }` · Cuando se llama `negociosModificadosDesde(new Date("2026-12-15T10:00:00.000Z"))` ·
  Entonces resuelve exactamente `[{ idExterno: "9001", etapa: "demo_hecha", email: "prueba@estudio.cl" }]` (9002 queda
  fuera: su etapa no es una de las seis), y el cuerpo de la búsqueda trae los filtros `{ propertyName: "pipeline",
  operator: "EQ", value: "p-escritura" }` y `{ propertyName: "hs_lastmodifieddate", operator: "GTE", value:
  "1797328800000" }`
  · **Verifica:** `src/lib/proveedores/hubspot-crm.test.ts` › «C14 · negociosModificadosDesde traduce la etapa y trae el email»
- **C15** · Dado cada escenario de C5 a C14 y C19 · Cuando se revisan todas las llamadas a `fetch` · Entonces ninguna
  URL contiene `/crm/v3/properties` (no se crea ni se lee el esquema de propiedades) y toda clave de
  `inputs[0].properties` enviada a `HUBSPOT_UPSERT_URL` está entre las 17 de §3
  · **Verifica:** `src/lib/proveedores/hubspot-crm.test.ts` › «C15 · no crea propiedades»
- **C16** · Dado `hubspot-crm.test.ts`, que llama `probarContratoCrm("hubspot", fabricar)` con un `fetch` simulado
  «arriba» (responde como en C5, C9, C10 y C14 a cualquier email) y otro «caido» (503 a toda llamada) · Cuando se corre
  `pnpm vitest run src/lib/proveedores/hubspot-crm.test.ts --reporter=verbose` · Entonces la salida lista como pasados,
  dentro de «contrato CRM · hubspot», los cinco casos «upsertContacto devuelve un idExterno no vacío», «crearNegocio
  devuelve un idExterno no vacío», «moverNegocio resuelve», «negociosModificadosDesde devuelve al menos un negocio con
  etapa de ETAPAS_VENTA y email» y «con el servicio caído los cuatro métodos rechazan»
  · **Verifica:** ese comando y su salida (la batería vive en `contrato.test-kit.ts`, que vitest no corre solo)
- **C17** · Dado el diff de la rama · Cuando se corre
  `grep -rl "api.hubapi.com" src --include='*.ts' | grep -v '\.test\.ts$' | sort` · Entonces la salida es exactamente
  dos líneas: `src/lib/hubspot.ts` y `src/lib/proveedores/hubspot-crm.ts` (RNF-08: HubSpot solo por su adaptador;
  `contrato.test-kit.ts` no nombra la herramienta)
  · **Verifica:** ese comando (hoy, medido con Grep, la lista fuera de tests es solo `src/lib/hubspot.ts`)
- **C18** · Dado `src/lib/hubspot.ts` de `origin/dev` · Cuando se corre
  `git diff origin/dev...HEAD -- src/lib/hubspot.ts src/lib/hubspot.test.ts ':(exclude).fabrica'` · Entonces la salida
  está vacía (RF-43: lo envuelve sin cambiarlo; RF-15, RF-16 y RF-17 siguen igual)
  · **Verifica:** ese comando, salida vacía
- **C19** · Dado el pipeline de prueba, `POST .../crm/v3/objects/deals` que responde 201 `{ id: "9001" }` y tres
  variantes de `FILA_ESCRITURA`: sin la clave `empresa`, con `empresa: null` y con `empresa: "  "` · Cuando se llama
  `crearNegocio(fila, "demo_agendada")` con cada una · Entonces en las tres el `dealname` enviado es exactamente
  `"Cliente Prueba · Escritura en un clic"`; y con una fila sin `empresa` ni `nombre` la promesa rechaza y no hubo
  ningún `POST` a `.../crm/v3/objects/deals` (S5) · **Respuesta:** issue.md §Respuestas RF-43 · P2
  · **Verifica:** `src/lib/proveedores/hubspot-crm.test.ts` › «C19 · sin empresa el negocio lleva el nombre de la persona»
- **C20** · Dado el diff de la rama · Cuando se corre
  `grep -rlE "api\.brevo\.com|graph\.facebook\.com|BREVO_API_KEY|META_PAGE_TOKEN" src/lib/proveedores` y, aparte,
  `grep -c "n8n" src/lib/proveedores/correo.ts src/lib/proveedores/social.ts` · Entonces la primera no imprime nada
  (ningún adaptador de la app llama a Brevo o a Meta ni nombra sus credenciales) y la segunda imprime un número mayor
  que 0 para cada uno de los dos archivos (el comentario que dice que n8n hace el envío real)
  · **Respuesta:** issue.md §Respuestas RF-43 · P3
  · **Verifica:** esos dos comandos (hoy `src/lib/proveedores/` no existe; medido con Grep, ninguno de esos cuatro textos
  está en `src/` fuera de tests)

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura real en esta RF: todo con `fetch` simulado (RNF-04; skill `plataforma-datos`
  §Nunca). Nada llama todavía al adaptador en producción: lo usará la cola (RF-44, bloque 3). Cuando se use, crea y
  mueve negocios en el portal de producción (irreversible desde la app): por eso C9 a C13 y C19 fijan qué se escribe y
  C12, C13 y C19 prueban que sin pipeline, sin etapa o sin nombre no se escribe nada. El pipeline aún no existe en
  HubSpot (D10): en producción `crearNegocio` rechazará (C12) hasta que el responsable lo cree en la última tanda.
- **Riesgo de seguridad:** el token solo en el header `Authorization`; ningún mensaje de error ni log lo contiene (C7);
  `src/lib/proveedores/**` es solo de servidor (ningún `"use client"` lo importa). Ninguna credencial de Brevo o Meta
  entra a la app (C20; Spec RNF-07).
- **Rol de la oferta en HubSpot:** con la Respuesta RF-43 · P1, `iapro_rol` no tendrá `titular`, `abogado`,
  `procurador` ni `otro`. Esta RF lo cubre en `upsertContacto` (C6); la llamada directa de RF-15 lo cubre RF-42 · C7
  (las respuestas de la oferta no llegan a `toHubSpotProperties`). Si una tanda posterior mandara esos roles por
  `processLead`, el upsert entero fallaría (skill `plataforma-datos` §Cómo se escribe).
- **Nivel esperado:** el script probablemente da **bajo** (lib nueva en `src/lib/proveedores/`; el patrón
  `src/lib/*hubspot*` de `factory.config.json` no parece alcanzar la subcarpeta). El juicio lo sube a **medio**:
  `hubspot-crm.ts` cambia qué se escribe en HubSpot (negocios nuevos; skill `plataforma-datos` §revisor-riesgo). Más de
  400 líneas de código también lo suben a medio. La tanda completa sale **alta** por la migración del bloque 1.
- **S1** · Los valores de `etapa_venta` son los de Spec RF-42; si el bloque 1 ya los exporta en `src/lib/lead.ts`, se
  importan (no se duplican) y `crm.ts` reexporta el tipo.
- **S2** · Etapa ↔ etiqueta por el mismo nombre (Spec §6.1: Lead · Demo agendada · Demo hecha · Prueba · Cliente ·
  Perdido); la comparación de etiquetas es exacta.
- **S3** · Un valor de selección que no es opción de la propiedad en HubSpot se omite del upsert: mandarlo hace fallar
  el upsert entero (skill `plataforma-datos`); el dato igual queda en Supabase, la fuente principal (Respuesta RF-43 · P1).
- **S4** · Las llamadas de negocios no se reintentan dentro del adaptador: `hubspot.ts` no exporta su política de
  reintentos y no se cambia (RF-43); quien reintenta es la cola (RF-44: hasta 5 intentos). El upsert sí reintenta
  (RF-16, dentro de `upsertContact`).
- **S5** · La «empresa o estudio» y el «nombre y apellido» de la Respuesta RF-43 · P2 son las columnas `empresa` y
  `nombre` de `leads` (no hay columna de apellido: `toLeadRow` escribe `nombre` con el texto completo). Una fila sin
  ninguna de las dos no se da en el flujo (`contactoSchema` exige ambas en el paso de contacto); si llega, el adaptador
  rechaza sin escribir en vez de inventar un nombre que la respuesta no da (C19).
- **S6** · La memoria del pipeline es por instancia del adaptador (así cada prueba parte limpia); quien lo use en
  producción guarda la instancia a nivel de módulo (bloque 3).
- **S7** · Rutas de la API pública de HubSpot CRM v3 (las de contactos ya las usa `hubspot.ts`); el `id` del contacto
  sale de `leerContactoPorEmail` porque `upsertContact` no devuelve el cuerpo y `hubspot.ts` no se cambia.
- **S8** · Un valor de `*_PROVEEDOR` que no es el de por defecto ni `ninguno` (p. ej. `pipedrive`) no tiene adaptador
  en esta tanda; el constructor elige qué hace y lo anota en `03-construccion.md` (sin criterio: la Spec no lo dice).
- **S9** · Las firmas de `ProveedorCorreo` y `ProveedorSocial` son las del diseño §5 (la Spec RF-43 fija solo los
  nombres de los métodos). Con la Respuesta RF-43 · P3 sus adaptadores de la app arman la salida y no envían; qué
  `idExterno` devuelven al armar lo fija la tanda que los construya (C y E del plan), sin cambiar `salidas.ts` (diseño §5).
- **Nota:** el redactor no tiene terminal en esta etapa: los comandos de C16 a C18 y C20 no se corrieron; las listas de
  hoy de C17 y C20 se midieron con Grep sobre `src/`.

## 7. Preguntas abiertas
- Ninguna. Las cuatro de la versión anterior (RF-43 · P1 a P4) están respondidas en `issue.md` §Respuestas y aplicadas
  en C6, C9, C13, C19 y C20.

## 8. Fuera de la Spec
- Los adaptadores concretos de Brevo, Meta y Calendly (`brevo-correo.ts`, `meta-social.ts`, `calendly-agenda.ts`):
  los nombra el diseño §3 y la recepción, pero no RF-43 ni el plan de la tanda A; ningún issue los pide aún. Su forma
  (arman, no envían) ya la fija la Respuesta RF-43 · P3.

# Spec · bloque 7/7 · integración (tarea 74)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «INT-1 · C1». -->

- **Bloque:** 7/7 · **RF:** INT-1 · **Base:** no

---

<!-- 01-spec-INT-1.md -->
# Spec · tarea 74 · INT-1 · integración de la tanda B (landing, flujo, agenda, avisos y gracias de la oferta escritura)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #74 · **Bloque:** 7/7 «integración» (une los bloques 1 a 6)

## 1. Objetivo
Probar juntas las piezas que los seis bloques construyen por separado: una persona llega por el menú a `/escritura`,
pasa a `/escritura/empezar` con sus UTM, deja su contacto y sus 4 respuestas (el lead queda en Supabase con la oferta),
reserva su demo, Calendly avisa y la app guarda la cita, avanza la etapa, encola el negocio y los dos avisos; el
recordatorio sale con los textos de la oferta; una reprogramación y una cancelación dejan todo en su lugar. Es para
Sergio y el servidor: comprueba que los bloques calzan (nombres, columnas, textos, enlaces) sin agregar comportamiento.

## 2. Contexto (fuentes)
- Specs de la tanda (leídas completas, versión de la fase «solo specs»): `01-spec-RF-45.md` (C3 a C9, C11, C13, C15; S1,
  S3, S4), `01-spec-RN-17.md` (C5, C7, C8, C11; P2: «el bloque de integración (INT-1) los iguala con la ruta de Spec
  RF-54»), `01-spec-RF-46.md` (valores comunes; C2 a C7, C11, C13; S1), `01-spec-RF-47.md` (C2 a C5, C8 a C12, C16, C18,
  C19; S1, S3 a S5), `01-spec-RF-48.md` (preámbulo; C2, C3, C5 a C7, C9, C10, C12, C14, C16, C17, C20; S1, S5) y
  `01-spec-RF-49.md` (C1, C3, C6, C9, C11, C12; S3, S8; su §8 deja a INT-1 la pregunta del encabezado).
- Spec §6.4 (RF-45 a RF-49, RN-17), §6.2 (rutas `/escritura`, `/escritura/empezar`, `/escritura/gracias`), §6.3 (RF-42,
  RF-44, RN-16), §6.5 RN-18 («la única vuelta atrás automática es la cancelación de la demo»), §6.7 RF-54 («Lo usan la
  landing, el descarte, `/escritura/gracias`…»; `NEXT_PUBLIC_SAAS_ESCRITURA_URL` tiene prioridad), §2.4 RF-25 (firma
  `Calendly-Webhook-Signature`; «una reprogramación deja la cita nueva»), RF-26 y RF-29 (firma de n8n; 503 sin
  secreto). Leídas por el mapa; sin ⚠ para estos IDs.
- Diseño `docs/embudo-escritura/01-diseno-construccion.md` §8 (cita y avisos), §9 punto 1 (enlace de entrada «se usa
  en la landing, en `/escritura/gracias`…»), §10 (fachada «Ver el video») y §12.1 a §12.6 (textos).
- Skills: `plataforma-datos` (Supabase primero y HubSpot después; el email nunca en la URL de Supabase; `fetch`
  simulado siempre; migraciones = riesgo alto), `plataforma-automatizacion` (la app decide y arma, n8n transporta;
  webhook verificado sobre el cuerpo crudo), `stack-app` (tests co-ubicados en `src/lib/`, ambiente node; Route
  Handler sin `runtime`; un componente cliente no importa nada del servidor), `reglas-proyecto` (textos literales en
  `src/content/`; la persona nunca queda bloqueada; `/empezar` no cambia).
- Código medido (FA-48), 16-dic-2026: los Route Handlers `src/app/api/lead/route.ts`, `src/app/api/calendly/route.ts`
  y `src/app/api/recordatorios/pendientes/route.ts` leen `process.env` en cada llamada y no inyectan `fetch` (usan el
  global); `verificarFirma` (`src/lib/firma.ts`) acepta `t=<unix>,v1=<hex>` con 180 s de tolerancia para Calendly y
  n8n; `firmar(crypto, cuerpo, secreto, ahoraMs)` existe en `n8n/codigo/salidas.mjs`; `armarSalida({ id, destino, tipo,
  intentos, carga })` de `src/lib/salidas.ts` exige en `correo` `destinatario`, `asunto`, `html` y `texto`;
  `toLeadRow` escribe `nombre`, `empresa`, `telefono`, `rol`, `operaciones_mes`, `mutuarias`, `plazo`, `oferta` y
  `utm_*`; `citas` tiene `lead_id`, `oferta`, `proveedor`, `id_externo` (unique), `inicio`, `estado`, `enlace`,
  `reprogramar`, `reservada_en`, y `service_role` tiene `select, insert, update` sobre ella; `BotonAgendar` arma en el
  servidor el enlace con la búsqueda vacía; ningún archivo de `src/components/funnel/` importa hoy un módulo del
  servidor y solo leen `process.env.NEXT_PUBLIC_CALENDLY_URL`. No existen aún (Glob) `src/app/escritura/`,
  `src/content/escritura.ts`, `src/lib/ofertas/`, `src/lib/avisos.ts`, `src/lib/enlaces-saas.ts`, la migración
  `20261216120000_lead_por_email.sql` ni `src/lib/integracion-escritura.test.ts`: los crean los bloques 1 a 6.
- Sin ADR ni RO del tema; sin adjuntos; el issue no trae «Respuestas».

## 3. Alcance
**SÍ**
- Un test de integración co-ubicado que recorre las piezas reales (los tres Route Handlers de arriba, los armadores de
  `src/lib/embudo.ts`, `flujoDe`, `calificarEscritura`, `agendaDeOferta`, `rutaGracias`, `armarGracias`,
  `enlaceAgendar`, `enlacePruebaEscritura`, los avisos a través del webhook y `armarSalida`) con Supabase y HubSpot
  simulados en memoria (§5, preámbulo).
- Navegación: menú → `/escritura` → botón de demo → `/escritura/empezar` con UTM → flujo de la oferta → al reservar,
  `/escritura/gracias`; `/empezar` sigue yendo a `/gracias`; el título y el texto del paso de agenda salen de un solo
  lugar para las dos piezas que los usan (RF-46 y RF-47); las pantallas responden 200 en el build.
- Permisos: el webhook de Calendly y la ruta de recordatorios rechazan sin firma o sin secreto antes de tocar Supabase,
  HubSpot o la cola; ningún archivo de pantalla ni de lógica del navegador de la tanda importa un módulo del servidor
  ni lee una variable que no sea `NEXT_PUBLIC_*`.
- Estados: el recorrido del lead de la oferta (contacto → preguntas → celular → agendado → `demo_agendada` →
  reprogramación → cancelación → `calificado`), con la cita, la etapa, la salida de negocio y los avisos de cada paso,
  idempotente ante el mismo aviso repetido; cada columna que la tanda usa existe en las migraciones y la función
  `lead_por_email` devuelve las que leen los avisos.
- Documentos: los dos avisos y el de cancelación salen con los datos que el flujo guardó (etiquetas de §12.3, hora de
  Chile, enlace al CRM) y la cola los puede entregar (`armarSalida`); el recordatorio de 24 h de esa cita sale con los
  textos de la oferta; los tres botones de prueba gratis usan la misma URL del SaaS, con la prioridad de
  `NEXT_PUBLIC_SAAS_ESCRITURA_URL` (Spec RF-54) y sin datos personales.
- Lo mínimo para unir, solo si un criterio queda en rojo con los bloques ya construidos (§4, filas condicionales).

**NO**
- Rehacer un bloque o cambiar lo que fijan sus criterios: landing, menú, `enlaces-saas.ts` y `publico.saasEscrituraUrl`
  (→ #74 · RF-45 · Spec §6.4), calificación y descarte (→ #74 · RN-17 · Spec §6.4), `Funnel` por oferta y los 4 cuerpos
  (→ #74 · RF-46 · Spec §6.4), agenda, cita, etapa y negocio (→ #74 · RF-47 · Spec §6.4), avisos y recordatorios de la
  oferta (→ #74 · RF-48 · Spec §6.4), gracias, fachada del video y `rutaGracias` (→ #74 · RF-49 · Spec §6.4).
- Resolver los choques entre specs de §7 (P1 «Ver el video», P2 ruta exacta de la prueba gratis): los decide Sergio en
  la ronda de respuestas; esta spec solo prueba lo que hoy calza en todas.
- El enlace con token `l` al SaaS y `/escritura/videos` (Spec §6.7 RF-54 y §6.8 RF-56; tanda D, sin número de issue:
  `docs/embudo-escritura/02-plan-construccion-tandas.md` §Tanda D); crear o mover el negocio en HubSpot (Spec §6.5
  RF-51; tanda C, sin número de issue).
- Cambiar el logo del encabezado en las páginas de la oferta (P3; `src/components/SiteHeader.tsx` no se toca).
- Cambiar `src/app/api/lead/route.ts`, `src/lib/registroLead.ts`, `src/lib/hubspot.ts`, `src/lib/salidas.ts`,
  `src/lib/firma.ts`, `src/lib/proveedores/**`, `n8n/**`, `src/content/landing.ts`, `src/content/recordatorios.ts`,
  `/empezar` o `/gracias`.
- Un Postgres o un servidor HTTP en memoria, una dependencia nueva, hablar con Supabase, HubSpot, Calendly, Brevo o n8n
  reales, aplicar migraciones o activar el webhook (pasos de Sergio en la última tanda).
- Un módulo de producción para los dobles: viven dentro del archivo de prueba.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/integracion-escritura.test.ts` | crear | C1, C2 y C4 a C15, con el Supabase y el HubSpot en memoria del preámbulo de §5 |
| `supabase/migrations/20261216120000_lead_por_email.sql` | modificar | solo si C12 queda en rojo: que `public.lead_por_email` devuelva las columnas que leen los avisos; sin cambiar lo que fija RF-47 · C19 |
| `src/lib/calendly-webhook.ts` | modificar | solo si C7, C8, C10 o C11 quedan en rojo por cómo se enlazan la cita (RF-47) y los avisos (RF-48); sin cambiar lo que fijan sus Cn |
| `src/lib/ofertas/escritura.ts` | modificar | solo si C15 queda en rojo: el destino del descarte «todavía no es el momento» toma la URL del SaaS de `src/lib/enlaces-saas.ts`; sin `process.env` en este archivo (RN-17 · C11) |
| `src/lib/enlaces-saas.ts` | modificar | solo si C15 queda en rojo porque no expone la URL del SaaS ya resuelta con `NEXT_PUBLIC_SAAS_ESCRITURA_URL`: exportarla; sin cambiar lo que fijan RF-45 · C5 a C7 |
| `src/app/escritura/gracias/page.tsx` | modificar | solo si C15 queda en rojo: la URL del SaaS con la prioridad de `NEXT_PUBLIC_SAAS_ESCRITURA_URL` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 74`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Preámbulo común** (valores inventados; ninguno es de una persona real):
- Variables con `vi.stubEnv`: `SUPABASE_URL = "https://abcdefghijklmnopqrst.supabase.co"`, `SUPABASE_SECRET_KEY =
  "sb_secret_x"`, `HUBSPOT_TOKEN = "pat-123"`, `CALENDLY_WEBHOOK_SECRET = "calendly-prueba-prueba"`, `N8N_HMAC_SECRET =
  "prueba-prueba-prueba"`, `EMAIL_AVISOS_DUENO = "dueno@ejemplo.cl"`; ninguna `NEXT_PUBLIC_*` definida salvo en C15.
  Cada caso hace `vi.resetModules()` y después importa las rutas con `await import(…)`.
- Reloj: `vi.useFakeTimers({ toFake: ["Date"] })` y `vi.setSystemTime` con: T0 `2026-11-30T14:50:00.000Z` (las 4
  llamadas del lead), T1 `2026-11-30T15:00:30.000Z` (reserva), T2 `2026-12-01T16:00:00.000Z` (recordatorios), T3
  `2026-12-01T17:00:00.000Z` (reprogramación), T4 `2026-12-01T17:30:00.000Z` (cancelación) y T5
  `2026-12-01T17:31:00.000Z`. Firma de Calendly: `calendly-webhook-signature: firmar(crypto, cuerpo,
  "calendly-prueba-prueba", Date.now())`; firma de n8n: `x-iapro-firma: firmar(crypto, "", "prueba-prueba-prueba",
  Date.now())`, con `firmar` de `n8n/codigo/salidas.mjs`. Cada ruta se llama con `new Request("http://localhost/api/…",
  { method, body, headers })`.
- Lead (los valores comunes de `01-spec-RF-46.md`): contacto `{ nombre: "Cliente Prueba", email:
  "cliente.prueba@estudio-prueba.cl", empresa: "Estudio Prueba", aceptaPrivacidad: true, consentimientoMarketing: false
  }`, UTM `{ source: "instagram", content: "video-01" }`, respuestas `{ rol: "titular", operaciones: "6-15", mutuarias:
  "si", plazo: "este_mes" }`, celular `"+56911111111"`.
- Reserva R1: `{ event: "invitee.created", payload: { email, uri: INV1, created_at: "2026-11-30T15:00:00.000Z",
  reschedule_url: "https://calendly.com/reschedulings/AAAA", scheduled_event: { name: "Demo Escritura en un clic",
  start_time: "2026-12-02T12:00:00.000Z", location: { join_url: "https://meet.google.com/aaa-bbbb-ccc" } } } }` con
  `INV1 = "https://api.calendly.com/scheduled_events/EV1/invitees/INV1"`. R2: igual con `uri: INV2`
  (`https://api.calendly.com/scheduled_events/EV2/invitees/INV2`), `created_at: "2026-12-01T17:00:00.000Z"` y
  `start_time: "2026-12-03T13:00:00.000Z"`.
- `fetch` global con `vi.stubGlobal`, que responde por host y guarda cada llamada (método, URL, headers, cuerpo):
  - **Supabase en memoria** (modelo de la API, no la base; no modela triggers: `lead_eventos` y la salida
    `crm`/`upsert_contacto` son de RF-42 y ya tienen su prueba de texto). `POST /rest/v1/leads?on_conflict=email` mezcla
    por email (un lead nuevo recibe `id` `"00000000-0000-4000-8000-000000000001"` y `oferta: "diagnostico"` si no
    viene). `POST /rest/v1/rpc/lead_por_email` devuelve 200 con las filas de `leads` cuyo email en minúsculas es
    `p_email` en minúsculas, con todas sus columnas. `POST /rest/v1/citas?on_conflict=id_externo` mezcla por
    `id_externo` (fila nueva con `id` uuid inventado). `POST /rest/v1/salidas?on_conflict=clave` inserta solo si la
    `clave` no existe (fila con `estado: "pendiente"`, `intentos: 0`). `GET` y `PATCH` sobre `leads`, `citas` y `salidas`
    aplican los filtros `eq.`, `neq.`, `in.(…)` e `is.null`, `select` (con `leads(<cols>)` incrustado por `lead_id`) y,
    con `Prefer: return=representation`, devuelven las filas cambiadas. Un filtro u operador que el modelo no entienda
    hace fallar la prueba con su nombre (no se ignora).
  - **HubSpot en memoria.** `POST` a `HUBSPOT_UPSERT_URL` mezcla las `properties` por email y responde 200 con
    `{ status: "COMPLETE", results: [{ id: "123", properties: { hs_object_id: "123" } }] }`; `GET
    https://api.hubapi.com/crm/v3/objects/contacts/<email>?idProperty=email…` responde 200 `{ id: "123", properties: {
    hs_object_id: "123" } }` si el contacto existe; `POST` a `HUBSPOT_SEARCH_URL` aplica cada filtro `EQ` por igualdad y
    `BETWEEN` comparando `Date.parse` del valor guardado con `value` y `highValue` (ms) y responde `{ results: [{ id:
    "123", properties: <solo las pedidas> }] }`; cualquier otra URL, 404.
- «Llamadas a Supabase» = las que empiezan con `https://abcdefghijklmnopqrst.supabase.co/rest/v1/`. Los casos C6 a C11
  van en orden y cada uno parte del estado que deja el anterior.
- No hay mensaje de error en pantalla ni botón en vuelo propios de esta spec: el lead sale en segundo plano (RF-46 ·
  C10) y los webhooks responden 2xx aunque falle una herramienta (RF-47 · C14, RF-48 · C15).

Navegación
- **C1** · Dado `menuSitio` de `src/content/sitio.ts`, `esRutaDelSitio` y `enlaceAgendar` de `src/lib/sitio.ts`,
  `flujoDe` de `src/lib/embudo.ts`, `rutaGracias` de `src/lib/calendly.ts` y el texto de
  `src/app/escritura/empezar/page.tsx` · Cuando la prueba recorre el camino · Entonces `menuSitio.items` tiene
  exactamente un ítem con `label` «Escritura en un clic» y su `href` es `"/escritura"`; `esRutaDelSitio("/escritura")`
  es `true`; `enlaceAgendar("", "escritura")` es
  `"/escritura/empezar?utm_source=sitio_web&utm_medium=referral&utm_content=escritura"`; la página de
  `/escritura/empezar` contiene `<Funnel oferta="escritura" />`; `flujoDe("escritura").oferta` es `"escritura"` y
  `rutaGracias(flujoDe("escritura").oferta)` es `"/escritura/gracias"`; y `rutaGracias(flujoDe(undefined).oferta)` es
  `"/gracias"` · **Integración:** navegación (une RF-45 · C4, C8 y C9 con RF-46 · C5 y C11 y RF-49 · C1 y C11)
  · **Verifica:** `src/lib/integracion-escritura.test.ts` › «C1 · del menú a gracias, cada pieza lleva a la siguiente»
- **C2** · Dado `urls = { diagnostico: "https://calendly.com/ejemplo/30min", escritura:
  "https://calendly.com/ejemplo/demo-escritura" }` · Cuando se llama `agendaDeOferta(flujoDe("escritura").oferta, urls)`,
  `agendaDeOferta(flujoDe(undefined).oferta, urls)` y `agendaDeOferta("escritura", { ...urls, escritura: "" })` ·
  Entonces el `titulo` y el `texto` de la primera son iguales a `flujoDe("escritura").agenda.titulo` y `.texto` («Elige la
  hora de tu demo»), con `url` `"https://calendly.com/ejemplo/demo-escritura"`; los de la segunda son iguales a
  `flujoDe(undefined).agenda` («Elige la hora de tu diagnóstico»), con `url` `"https://calendly.com/ejemplo/30min"`; y
  la tercera tiene `url` `null` · **Integración:** navegación (une RF-46 · C3 y C5 con RF-47 · C2 y C3: el paso de agenda
  tiene una sola fuente de textos)
  · **Verifica:** `src/lib/integracion-escritura.test.ts` › «C2 · la agenda de cada oferta muestra los mismos textos en el flujo y en ScheduleStep»
- **C3** · Dado `pnpm build` terminado · Cuando se corre `PORT=3100 pnpm start` en segundo plano, se espera 10 s y se
  guardan con `curl -s` las páginas `/`, `/escritura`, `/escritura/empezar`, `/escritura/gracias` y `/empezar` de
  `http://localhost:3100` (y con `curl -s -o /dev/null -w "%{http_code}"` su código) · Entonces las cinco responden
  `200`; el HTML de `/` contiene `href="/escritura"`; el de `/escritura` contiene
  `href="/escritura/empezar?utm_source=sitio_web&amp;utm_medium=referral&amp;utm_content=escritura"` y «Agendar una demo
  de 30 minutos»; el de `/escritura/empezar` contiene «Paso 1 de 7» y «Estudio o empresa»; el de `/escritura/gracias`
  contiene «Listo, tu demo está agendada» y «Probar gratis 14 días mientras esperas» y no contiene `<iframe`; el de
  `/empezar` contiene «Descubre qué tareas de tu empresa puede hacer la IA por ti» y no contiene «Estudio o empresa»
  (`grep -c` de cada texto: ≥ 1 o 0 según la lista; al final, `pkill -f "next start"`) · **Integración:** navegación
  (une RF-45 · C11 y C15, RF-46 · C13 y RF-49 · C9 en el mismo build)
  · **Verifica:** los comandos de arriba y su salida; no va en vitest porque las páginas y `Funnel` no se montan en el
  ambiente node (skill `stack-app` §Tests)

Permisos
- **C4** · Dado el preámbulo (Supabase, HubSpot y `EMAIL_AVISOS_DUENO` configurados) y el cuerpo de R1 · Cuando se
  llama `POST` de `src/app/api/calendly/route.ts` sin header de firma, con una firma hecha con el secreto
  `"otro-secreto-otro"` y, aparte, con `CALENDLY_WEBHOOK_SECRET` borrado; y `GET` de
  `src/app/api/recordatorios/pendientes/route.ts` sin header de firma y con `N8N_HMAC_SECRET` borrado · Entonces el
  webhook responde 401, 401 y 503 con cuerpo `{ ok: false }`; la ruta de recordatorios responde 401 y 503 con cuerpo
  `{ ok: false }`; y en las cinco llamadas `fetch` no se llamó ni una vez (ni Supabase, ni HubSpot, ni la cola)
  · **Integración:** permisos (une RF-47 · C16 y RF-48 · C12 y C17 con sus Route Handlers y las variables reales)
  · **Verifica:** `src/lib/integracion-escritura.test.ts` › «C4 · sin firma o sin secreto nadie toca Supabase, HubSpot ni la cola»
- **C5** · Dado el texto (con `readFileSync`) de `src/app/escritura/page.tsx`, `src/app/escritura/empezar/page.tsx`,
  `src/app/escritura/gracias/page.tsx`, cada `.tsx` de `src/components/escritura/` y de `src/components/funnel/`
  (listados con `readdirSync`), `src/lib/ofertas/escritura.ts`, `src/lib/embudo.ts`, `src/lib/enlaces-saas.ts`,
  `src/lib/escritura-gracias.ts`, `src/lib/calendly.ts` y `src/content/escritura.ts` · Cuando la prueba los revisa ·
  Entonces ninguno contiene un `from` de `"@/lib/supabase"`, `"@/lib/hubspot"`, `"@/lib/registroLead"`,
  `"@/lib/salidas"`, `"@/lib/avisos"`, `"@/lib/calendly-webhook"`, `"@/lib/recordatorios"`, `"@/lib/firma"` ni
  `"@/content/email-escritura"`, y ninguno calza con `/process\.env\.(?!NEXT_PUBLIC_)/` · **Integración:** permisos
  (une la frontera navegador/servidor de RF-46 · C11 y RN-17 · C11 con las pantallas de RF-45 y RF-49 y el webhook de
  RF-47 y RF-48)
  · **Verifica:** `src/lib/integracion-escritura.test.ts` › «C5 · ninguna pieza del navegador importa el servidor ni lee un secreto»

Estados: el recorrido del lead de la oferta
- **C6** · Dado el Supabase y el HubSpot en memoria vacíos y el reloj en T0 · Cuando se llama `POST` de
  `src/app/api/lead/route.ts`, en orden, con `leadDelContacto(contacto, T0 ISO, utm, "escritura")`,
  `leadDeLasPreguntas(email, respuestas, calificarEscritura(respuestas), "escritura")`, `leadDelCelular(email,
  "+56911111111", "escritura")` y `leadDelAgendado(email, "escritura")` · Entonces las cuatro responden 200 con
  `guardadoEnSupabase: true`; `leads` tiene exactamente 1 fila, con `oferta: "escritura"`, `paso_embudo: "agendado"`,
  `calificacion: "califica"`, `rol: "titular"`, `operaciones_mes: "6-15"`, `mutuarias: "si"`, `plazo: "este_mes"`,
  `nombre: "Cliente Prueba"`, `empresa: "Estudio Prueba"`, `telefono: "+56911111111"`, `utm_source: "instagram"` y
  `utm_content: "video-01"`, sin `etapa_venta` con valor; y el contacto de HubSpot no tiene `iapro_rol`, `iapro_plazo`,
  `iapro_tamano_empresa`, `iapro_proceso_principal` ni `iapro_oferta` · **Integración:** estados (une RF-46 · C7 y RN-17 ·
  C5 con `toLeadRow` de RF-42 por la ruta real)
  · **Verifica:** `src/lib/integracion-escritura.test.ts` › «C6 · el flujo de la oferta deja un lead escritura completo»
- **C7** · Dado el estado de C6 y el reloj en T1 · Cuando Calendly llama `POST` de `src/app/api/calendly/route.ts` con
  R1 firmado · Entonces responde 200 `{ ok: true }`; `citas` tiene 1 fila `{ lead_id: <id del lead>, oferta:
  "escritura", proveedor: "calendly", id_externo: INV1, inicio: "2026-12-02T12:00:00.000Z", estado: "agendada", enlace:
  "https://meet.google.com/aaa-bbbb-ccc", reprogramar: "https://calendly.com/reschedulings/AAAA", reservada_en:
  "2026-11-30T15:00:00.000Z" }`; el lead tiene `etapa_venta: "demo_agendada"`; `salidas` tiene exactamente 3 filas:
  `{ destino: "crm", tipo: "negocio", clave: "negocio:<id del lead>" }`, `{ destino: "correo", tipo: "aviso_cita", clave:
  "aviso_cita:prospecto:" + INV1 }` y `{ destino: "correo", tipo: "aviso_cita", clave: "aviso_cita:dueno:" + INV1 }`, las
  tres con `lead_id` del lead y `estado: "pendiente"`; el contacto de HubSpot tiene `iapro_cita_estado: "agendada"` e
  `iapro_cita_inicio: "2026-12-02T12:00:00.000Z"`; y la primera llamada a Supabase de esta reserva ocurre antes que la
  primera a `https://api.hubapi.com` · **Integración:** estados (une RF-46 · C7, el lead que guardó C6, con RF-47 · C5 y
  RF-48 · C12)
  · **Verifica:** `src/lib/integracion-escritura.test.ts` › «C7 · la reserva guarda la cita, avanza la etapa y encola negocio y avisos»
- **C8** · Dado el estado de C7 y el reloj en T1 + 60 s · Cuando Calendly repite R1 firmado · Entonces responde 200;
  `citas` sigue con 1 fila; `salidas` sigue con las mismas 3 filas (ninguna clave nueva); el lead sigue en
  `demo_agendada`; y ningún `PATCH` de esta llamada cambia `etapa_venta` · **Integración:** estados (une RF-47 · C8 y C9
  con RF-48 · C10)
  · **Verifica:** `src/lib/integracion-escritura.test.ts` › «C8 · el mismo aviso de Calendly dos veces no duplica nada»
- **C9** · Dado el estado de C8 y el reloj en T2 · Cuando n8n llama `GET` de
  `src/app/api/recordatorios/pendientes/route.ts` con su firma · Entonces responde 200; `body.recordatorios` tiene
  exactamente 1 elemento, con `email: "cliente.prueba@estudio-prueba.cl"`, `tipo: "24h"`, `asunto: "Mañana es tu demo
  con iapro (09:00 hrs)"` y un `cuerpo` que contiene «Ten a mano una operación tuya.» y no contiene «diagnóstico»; y la
  URL del `GET` a Supabase tiene la ruta `/rest/v1/citas`, contiene `oferta=eq.escritura` y `estado=eq.agendada` y no
  contiene `@` ni `%40` · **Integración:** estados (une la fila de `citas` que escribe RF-47 · C5 con la que lee
  RF-48 · C17 y C20)
  · **Verifica:** `src/lib/integracion-escritura.test.ts` › «C9 · la cita guardada hace que el recordatorio salga con los textos de la demo»
- **C10** · Dado el estado de C9 y el reloj en T3 · Cuando Calendly llama, firmados y en este orden, con
  `{ event: "invitee.canceled", payload: { email, uri: INV1, rescheduled: true } }` y con R2 · Entonces las dos
  responden 200; la cita INV1 queda `estado: "cancelada"` y hay una cita INV2 `oferta: "escritura"`, `estado:
  "agendada"`, `inicio: "2026-12-03T13:00:00.000Z"`; el lead sigue en `demo_agendada` y ningún `PATCH` lo pasó por
  `calificado`; `salidas` suma exactamente 2 filas (`aviso_cita:prospecto:` + INV2 y `aviso_cita:dueno:` + INV2), sin
  `aviso_cita:cancelada:` + INV1 ni una segunda salida `negocio`; y el texto del aviso al prospecto de INV2 contiene «Nos
  vemos el jueves 3 de diciembre a las 10:00 (hora de Chile).» · **Integración:** estados (une RF-25 «una reprogramación
  deja la cita nueva» con RF-47 · C8 y C12 y RF-48 · C14)
  · **Verifica:** `src/lib/integracion-escritura.test.ts` › «C10 · la reprogramación cambia la cita sin retroceder la etapa ni avisar cancelación»
- **C11** · Dado el estado de C10 y el reloj en T4 · Cuando Calendly llama, firmado, con `{ event: "invitee.canceled",
  payload: { email, uri: INV2, rescheduled: false } }` y después, en T5, n8n llama `GET` de
  `src/app/api/recordatorios/pendientes/route.ts` con su firma · Entonces el webhook responde 200; la cita INV2 queda
  `estado: "cancelada"`; el lead queda en `etapa_venta: "calificado"`; `salidas` suma exactamente 1 fila `{ destino:
  "correo", tipo: "aviso_cita", clave: "aviso_cita:cancelada:" + INV2 }` y ninguna `crm`; el contacto de HubSpot tiene
  `iapro_cita_estado: "cancelada"`; y la ruta de recordatorios responde 200 con `{ recordatorios: [] }`
  · **Integración:** estados (une RF-47 · C10, RN-18 «cancelación vuelve a calificado», RF-48 · C6 y C14 y RF-25)
  · **Verifica:** `src/lib/integracion-escritura.test.ts` › «C11 · la cancelación vuelve a calificado, avisa al dueño y apaga el recordatorio»
- **C12** · Dado todas las llamadas a Supabase de C6 a C11 y el texto de `supabase/migrations/` · Cuando la prueba junta
  (a) las claves de cada cuerpo de `POST` y `PATCH` a `citas`, `salidas` y `leads`, (b) las columnas de cada filtro de
  sus URL (todo parámetro salvo `select`, `order`, `limit` y `on_conflict`) más la de `on_conflict=`, y (c) las columnas
  dentro de `leads(…)` de cada `select` · Entonces cada columna de `citas` y `salidas` aparece como palabra en su bloque
  `create table if not exists public.<tabla> (…);` de `20261214120000_embudo_escritura.sql`, y cada columna de `leads`
  aparece en el bloque `create table if not exists public.leads (…);` de `20261128200000_leads.sql` o en un `add column
  if not exists <columna>` de una migración; la clave del cuerpo de `rpc/lead_por_email` es `p_email`; y el texto de
  `20261216120000_lead_por_email.sql` desde `create or replace function public.lead_por_email` hasta su primer `revoke`
  contiene `returns setof public.leads` o, como palabra, cada una de `id`, `email`, `nombre`, `empresa`, `telefono`,
  `rol`, `operaciones_mes`, `mutuarias`, `plazo`, `utm_source`, `utm_content`, `oferta` y `etapa_venta`
  · **Integración:** estados (une RF-47 · C5 y C19 con RF-48 · S1 y las migraciones de RF-42: lo que el doble en memoria
  da por hecho existe en la base)
  · **Verifica:** `src/lib/integracion-escritura.test.ts` › «C12 · cada columna que la tanda usa existe y lead_por_email trae lo que leen los avisos»

Documentos
- **C13** · Dado las salidas `aviso_cita` que deja C7 · Cuando la prueba lee su `carga` · Entonces la del prospecto
  tiene `destinatario: "cliente.prueba@estudio-prueba.cl"`, `asunto: "Tu demo de Escritura en un clic quedó agendada"` y
  un `texto` que contiene «Hola Cliente Prueba.», «Nos vemos el miércoles 2 de diciembre a las 09:00 (hora de Chile).»
  y «Enlace de la videollamada: https://meet.google.com/aaa-bbbb-ccc»; la del dueño tiene `destinatario:
  "dueno@ejemplo.cl"`, `asunto: "Demo agendada · Estudio Prueba · miércoles 2 de diciembre 09:00"` y un `texto` con las
  líneas «Nombre: Cliente Prueba», «Estudio: Estudio Prueba», «Celular: +56911111111», «Rol: Abogado/a titular o
  socio/a», «Operaciones al mes: 6 a 15», «Mutuarias: Sí, escrituramos para mutuarias o bancos», «Plazo: Este mes»,
  «Origen: instagram / video-01» y «Contacto en el CRM: https://app.hubspot.com/contacts/52065410/record/0-1/123»; y
  cada etiqueta de esas cuatro respuestas es el `label` de la opción con ese `value` en `flujoDe("escritura").preguntas`
  · **Integración:** documentos (une RF-46 · C2 y C7, lo que el flujo guardó, con RF-47 · C5 y RF-48 · C2 y C3)
  · **Verifica:** `src/lib/integracion-escritura.test.ts` › «C13 · los avisos llevan lo que la persona respondió en el flujo»
- **C14** · Dado cada salida `aviso_cita` que dejan C7, C10 y C11 (cinco filas) · Cuando se llama `armarSalida({ id:
  <su id>, destino, tipo, intentos: 0, carga })` de `src/lib/salidas.ts` con cada una · Entonces las cinco devuelven
  `ok: true` con `salida.destino: "correo"`, el `destinatario` de su carga y un `html` que no contiene `undefined`,
  `null`, `{` ni `}`; la de cancelación tiene `asunto: "Demo cancelada · Estudio Prueba"` y `destinatario:
  "dueno@ejemplo.cl"`; ninguna trae `cabeceras` con `List-Unsubscribe`; y ninguna línea de `console.log` ni
  `console.error` de C6 a C11 contiene `dueno@ejemplo.cl`, `sb_secret_x` ni `pat-123` · **Integración:** documentos (une
  RF-48 · C2, C6, C7 y C9 con `armarSalida` de RF-44, tanda A: n8n puede entregar cada aviso)
  · **Verifica:** `src/lib/integracion-escritura.test.ts` › «C14 · cada aviso encolado se puede entregar como correo»
- **C15** · Dado `NEXT_PUBLIC_SAAS_ESCRITURA_URL` sin definir · Cuando la prueba arma los tres destinos de la prueba
  gratis: `enlacePruebaEscritura("", urlSaasEscritura(process.env.NEXT_PUBLIC_SAAS_ESCRITURA_URL))` (landing),
  `flujoDe("escritura").descarte.noEsMomento.href` (descarte) y `armarGracias({ videoId: undefined, saasUrl:
  publico.saasEscrituraUrl }).prueba.href` (gracias), y lo repite con `vi.stubEnv("NEXT_PUBLIC_SAAS_ESCRITURA_URL",
  "https://saas.ejemplo.cl")` y `vi.resetModules()` antes de importar de nuevo · Entonces sin la variable los tres
  empiezan con `https://juridico.iapro.cl`, y con la variable el de la landing y el del descarte empiezan con
  `https://saas.ejemplo.cl/crear-cuenta`; en los seis casos `new URL(href)` no tiene los parámetros `l`, `email`,
  `nombre` ni `telefono` y el `href` no contiene `@`; y el texto de `src/app/escritura/gracias/page.tsx` contiene
  `NEXT_PUBLIC_SAAS_ESCRITURA_URL` o `urlSaasEscritura(` · **Integración:** documentos (une RF-45 · C5 y C7 con RN-17 · C8
  y RF-49 · C6 por la regla de Spec RF-54: una sola URL del SaaS, con la prioridad de la variable pública; ningún bloque
  es dueño de esa prioridad en el descarte: RN-17 la deja a RF-46 y RF-46 no la nombra, así que la une este bloque)
  · **Verifica:** `src/lib/integracion-escritura.test.ts` › «C15 · los tres botones de prueba gratis usan la misma URL del SaaS sin datos personales»

Conjunto
- **C16** · Dado la tanda terminada · Cuando se corre `pnpm vitest run src/lib/escritura.test.ts
  src/lib/ofertas/escritura.test.ts src/lib/sitio.test.ts src/lib/calendly.test.ts src/lib/calendly-webhook.test.ts
  src/lib/recordatorios.test.ts src/lib/lead.test.ts src/lib/embudo.test.ts src/lib/embudo-oferta.test.ts
  src/lib/avisos.test.ts src/lib/migracion-lead-por-email.test.ts src/lib/integracion-escritura.test.ts` · Entonces
  termina con código 0 y «Test Files» y «Tests» sin `failed`: los archivos de prueba que comparten varios bloques
  (`escritura.test.ts`: RF-45 y RF-49; `ofertas/escritura.test.ts`: RN-17 y RF-46; `sitio.test.ts`: RF-45 y RF-49;
  `calendly.test.ts`: RF-47 y RF-49; `calendly-webhook.test.ts`: RF-25, RF-47 y RF-48) pasan juntos, sin que un bloque
  haya roto el caso de otro · **Integración:** estados (une todos los bloques en una sola corrida)
  · **Verifica:** el comando de arriba y su salida (el gate corre además `pnpm test` completo)

## 6. Riesgos y supuestos
- **Riesgo de datos:** esta spec no escribe nada real: Supabase y HubSpot son dobles en memoria y `fetch` está simulado
  (skills `plataforma-datos` y `plataforma-automatizacion` §Nunca). Lo irreversible de la tanda viene de los bloques: en
  producción, cada reserva de la oferta escribe en `citas`, `leads.etapa_venta` y `salidas` (negocio y avisos que n8n
  entrega por Brevo a una persona real y al dueño: un correo enviado no se deshace), y la migración
  `20261216120000_lead_por_email.sql` se aplica en el proyecto de producción en la última tanda, en el PC de Sergio.
  C7, C8, C10 y C11 fijan que nada se duplica ni retrocede.
- **Riesgo de seguridad:** C4 (firma antes de tocar nada), C5 (frontera navegador/servidor), C9 y C12 (el email nunca en
  la URL de Supabase), C14 (ni el correo del dueño ni claves en los logs) y C15 (ningún dato personal hacia el SaaS).
  Los valores del preámbulo son inventados; `sb_secret_x` y `pat-123` ya se usan en las pruebas actuales.
- **Nivel esperado: alto** para la tanda, por `supabase/migrations/20261216120000_lead_por_email.sql` (RF-47; skill
  `plataforma-datos`: se aplica en producción); sin ella sería **medio** por `src/app/api/calendly/route.ts` y
  `src/app/api/recordatorios/pendientes/route.ts` (`src/app/api/**`) y `src/config/publico.ts`
  (`riesgo.reglas_proyecto`). Lo propio de este bloque es un `*.test.ts` (bajo); la fila condicional de la migración, si
  se usa, es alta; la de `src/lib/calendly-webhook.ts`, medio por juicio (cambia qué se escribe). Nunca auto-merge: lo
  mezcla Sergio.
- **S1** · El Supabase en memoria modela la API REST, no la base: no corre triggers ni checks. Por eso C12 compara lo
  que la tanda usa con el texto de las migraciones, y `lead_eventos` (trigger de RF-42) no se afirma aquí. Fuente: spec
  INT-1 de #66, S1 y C9.
- **S2** · C7 a C11 llaman al Route Handler real de Calendly con las variables del preámbulo, así que prueban también
  que la ruta pasa `supabase` (RF-47 · C18) y `emailDueno` (RF-48 · C16) al manejador. Los bloques 4 y 5 inyectan esas
  dependencias en sus pruebas; aquí llegan por `process.env`.
- **S3** · Las pruebas de RF-47 (bloque 4) se escriben antes de que existan los avisos; RF-47 · C9 y C10 cuentan los
  `POST` a `salidas`. El bloque 5 (RF-48) las mantiene en verde sin tocarlas (en ellas `emailDueno` no viene, así que el
  aviso al dueño queda en los logs). C16 lo comprueba en una sola corrida.
- **S4** · `/escritura` usa el menú del sitio de RF-45; RF-49 también suma el ítem: C1 exige que quede una sola vez.
  RF-45 · C13 exige que los cambios de `sitio.test.ts` queden dentro de `describe("sitio · textos literales del copy
  v3"`; los casos de RF-49 · C11 y C12 van dentro de ese mismo `describe` para cumplir las dos specs.
- **S5** · En C10 la oferta de R2 sale del nombre del evento (RF-47 · S1), así que la cita nueva es `escritura` aunque
  el lead ya esté en `demo_agendada`; la salida de negocio no se repite por su clave `negocio:<id>` (RF-47 · S5).
- **S6** · El redactor no tiene terminal en esta etapa: ningún comando de C3 ni de C16 se corrió; las rutas y nombres se
  comprobaron con Glob, Grep y lectura (`BotonAgendar` arma el enlace en el servidor con la búsqueda vacía; React
  escribe `&` como `&amp;` en un atributo).
- **Choques entre specs hermanas** (reportados en §7; no los resuelve esta spec): P1 y P2.

## 7. Preguntas abiertas
- P1 · ¿El botón de la fachada del video en `/escritura/gracias` dice «Ver el video»? Ese texto está solo en el diseño
  §10 (página de videos), no en §12; la Spec RF-45 exige que cada texto de `src/content/escritura.ts` esté «tal cual en
  01-diseno-construccion.md §12» (RF-45 · C1), y RF-49 · C3 y S8 lo ponen en `escritura.ts` y cambian esa prueba para
  comparar contra el documento entero. Las dos specs no pueden pasar a la vez: el auditor marcará una · **Bloquea:** no
  (INT-1 no lo prueba; sí lo tiene que contestar Sergio antes de construir el bloque 6) · **Se resuelve con:** respuesta
  de Sergio en el issue: (a) sumar «Ver el video» a la lista de gracias del diseño §12.5, o (b) aceptar que la prueba
  de RF-45 compare con todo el documento (y la Spec RF-45 lo diga).
- P2 · ¿A dónde va «Probar gratis 14 días» antes de la tanda D? La Spec RF-54 dice que la landing, el descarte y
  `/escritura/gracias` usan el mismo enlace de entrada `<saasEscrituraUrl>/crear-cuenta?origen=embudo…` (diseño §9.1);
  hoy RF-45 · C5 lo arma así (sin `l`), RN-17 · C8 va a `<saasEscrituraUrl>/crear-cuenta` sin `origen` ni UTM y RF-49 · C6
  va a `<saasEscrituraUrl>` tal cual. C15 solo prueba lo que las tres comparten (la misma URL base y ningún dato
  personal) · **Bloquea:** no · **Se resuelve con:** Spec RF-54 (manda: el mismo enlace de entrada); propuesta para la
  ronda de respuestas: que RN-17 · C8 y RF-49 · C6 usen `enlacePruebaEscritura` de RF-45 (sin `l` hasta RF-54).
- P3 · En `/escritura/empezar` y `/escritura/gracias` el logo «iapro» del encabezado lleva a `/empezar`, el embudo del
  Diagnóstico (`src/components/SiteHeader.tsx`, línea 55). ¿Debe llevar a `/escritura` en las páginas de la oferta?
  · **Bloquea:** no · **Se resuelve con:** decisión de Sergio (la Spec §6.2 y §6.4 no lo dicen; lo dejan a INT-1
  `01-spec-RF-46.md` §8 y `01-spec-RF-49.md` §8).

## 8. Fuera de la Spec
- El destino del logo del encabezado en las páginas de la oferta (P3): la Spec no lo dice; no entra hasta que Sergio
  conteste.
- Nada más: el bloque de integración no trae pedidos propios; une RF-45 a RF-49 y RN-17 de la Spec §6.4.

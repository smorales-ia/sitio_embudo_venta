# Spec · bloque 4/4 · integración (tarea 66)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «INT-1 · C1». -->

- **Bloque:** 4/4 · **RF:** INT-1 · **Base:** no

---

<!-- 01-spec-INT-1.md -->
# Spec · tarea 66 · INT-1 · integración de la tanda A (migración, adaptadores y cola de salida)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #66 · **Bloque:** 4/4 «integración» (une los bloques 1, 2 y 3)
- **Reescrita con las «Respuestas» del issue** (DF-047): INT-1 · P1 y, porque cambian lo que se une, RF-42 · P1,
  RF-43 · P1 y P3, y RF-44 · P1 y P2. Cada criterio que sale de una respuesta lo dice con `**Respuesta:**`. Las specs
  hermanas se leyeron en su versión ya rehecha con las mismas respuestas.

## 1. Objetivo
Probar juntas las piezas que los bloques construyeron por separado: un lead de la oferta `escritura` entra por
`POST /api/lead`, la base (simulada en memoria) le encola su salida al CRM, y la propia app, en la pasada de
`POST /api/salidas/pendientes` que llama n8n, la ve nacer `hecha` o la reintenta con su adaptador de HubSpot; un correo
encolado llega armado a n8n y se confirma; una salida de negocio espera sin tocarse. Es para el servidor y para Sergio:
comprueba que nada se pierde ni se envía dos veces cuando las tres piezas se unen. No agrega comportamiento.

## 2. Contexto (fuentes)
- **Respuestas** (issue.md §Respuestas):
  - INT-1 · P1 y RF-44 · P1: «las salidas al CRM las manda la app con su HUBSPOT_TOKEN … El token no sale del servidor»
    → C5, C7, C8 y C13 (la salida `crm` nunca llega a n8n; la manda la ruta con el adaptador de RF-43).
  - RF-44 · P2: las salidas `crm` de tipo negocio «esperan pendientes hasta la tanda C» → C13.
  - RF-43 · P1: «el rol de la oferta escritura queda solo en Supabase» → C6 y C7.
  - RF-43 · P3: «los adaptadores de correo y redes de la app solo arman la salida para la cola; el envío real lo hace
    n8n» → C10.
  - RF-42 · P1: «Una fila por email; la oferta más reciente manda» → C6.
- Specs de la tanda (leídas, versión rehecha): `01-spec-RF-42.md` (C1, C5, C7, C8, C10, C11, C13: el trigger encola
  `crm`/`upsert_contacto` al crear el lead o al cambiar una columna de su lista; la marca `hubspot_*` y `oferta` no
  encolan; la `clave` lleva `new.id` y `new.actualizado_en`), `01-spec-RF-50.md` (C5), `01-spec-RF-43.md` (§3
  `CorreoArmado` y contrato HTTP; C2, C3, C5, C6, C13, C15), `01-spec-RF-44.md` (§3 y §4; C1 a C5, C8, C9, C11, C12, C15 a
  C19, C21, C23 y C25; S1, S2, S5), `01-spec-RN-15.md` (guardia: excluye los `*.test.ts`, así esta prueba puede nombrar
  hosts y `CRM_PROVEEDOR`) y `01-spec-RN-16.md` (C1, C2; su §3 NO deja «el recorrido de dos pasos de la salida `crm`
  (→ #66 · INT-1)»: está en el SÍ de esta spec, C4 a C7).
- Spec §6.3: RF-42, RF-43, RF-44 («la llamada directa a HubSpot de RF-15 se mantiene: una salida `crm` de un lead con
  `hubspot_sincronizado = true` nace `hecha`, y la de uno en `false` se reintenta», cierra TBD-14), RN-15 y RN-16.
  Spec §6.2 (rutas `POST /api/salidas/*` en `src/app/api/salidas/`). Spec §6.4 · RF-50. Spec §2.1 · RF-15, RF-17 y
  §2.5 · RF-30, RF-31. Spec RNF-02 (`HUBSPOT_TOKEN` solo en el servidor). Sin ⚠ en el mapa para estos IDs.
- Diseño `docs/embudo-escritura/01-diseno-construccion.md` §2 (principios 2 y 3), §4.2, §5 y §6 (el issue lo pide como
  supuesto).
- Skills: `plataforma-datos` (Supabase primero; `grant` a `service_role` en la migración porque el proyecto no da acceso
  automático a tablas nuevas; RLS sin políticas; el email nunca en la URL de Supabase; `fetch` simulado siempre),
  `plataforma-automatizacion` (n8n transporta; nunca una API real en un test), `stack-app` (tests co-ubicados en
  `src/lib/`; Route Handler sin `runtime`).
- Código medido (FA-48), 15-dic-2026, de nuevo en esta reescritura: `src/app/api/lead/route.ts` llama `registrarLead`
  con `leerConfigSupabase(process.env)` y `process.env.HUBSPOT_TOKEN`, sin inyectar `fetch`, `sleep` ni reloj;
  `registrarLead` marca `hubspot_sincronizado` / `hubspot_intento_en` con un segundo upsert por email (`POST
  /rest/v1/leads?on_conflict=email`); `toLeadRow` solo escribe las columnas que vienen (un cuerpo de contacto sin
  `consentimientoMarketing` no deja `consentimiento_marketing`); `toHubSpotProperties` toma `rol` y `plazo` solo de
  `respuestas`. `20261128200000_leads.sql` define `leads.id uuid`, `hubspot_intento_en`, `actualizado_en` y da a
  `service_role` `select, insert, update` en `leads`. Aún no existen (Glob) `src/lib/salidas*`, `src/lib/proveedores/`,
  `src/app/api/salidas/`, `n8n/codigo/salidas*`, `n8n/workflows/pruebas/embudo-salidas.json`, la migración
  `20261214120000_embudo_escritura.sql` ni `src/lib/integracion-cerebro.test.ts`: los crean los bloques 1 a 4.

## 3. Alcance
**SÍ**
- Un test de integración co-ubicado que recorre las piezas reales (Route Handlers `POST` de `src/app/api/lead/route.ts`,
  `src/app/api/salidas/pendientes/route.ts` y `src/app/api/salidas/hecha/route.ts`, `encolarSalida`, el adaptador de
  HubSpot que elige `crearProveedorCrm(process.env)` y las funciones puras de `n8n/codigo/salidas.mjs`) con Supabase y
  HubSpot simulados en memoria (§5, preámbulo).
- Permisos: n8n entra a las dos rutas de la cola solo con su firma; sin firma o sin secreto, no; n8n solo llama a esas
  dos rutas; ninguna clave pública de Supabase lee ni escribe los objetos nuevos, y `service_role` tiene sobre `salidas`
  lo que la cola usa.
- Estados: el recorrido de la salida `crm` de un lead `escritura` en dos pasos (paso 1 con HubSpot arriba → nace `hecha`;
  paso 2 con HubSpot caído → queda `pendiente` → la pasada de la app la reintenta con su token y queda `hecha` con su id
  externo), con el CRM en `ninguno`, y el de una salida `correo` (`pendiente` → `hecha` o → `fallida`).
- Estados: una salida `crm` de tipo `negocio` encolada queda `pendiente`, sin intentos ni llamadas a HubSpot, aunque la
  pasada corra.
- Estados: cada columna que la app escribe, filtra o pide en `salidas` y en `leads(…)` existe en las migraciones.
- Documentos: un correo encolado con la forma `CorreoArmado` de RF-43 llega a n8n armado y `mensajeBrevoSalida` lo
  convierte en el mensaje de Brevo, sin el teléfono; Brevo nunca se llama; la cola no deja datos personales en los logs
  ni el email en una URL de Supabase.
- Lo mínimo para unir, solo si un criterio queda en rojo con los bloques ya construidos (§4, filas condicionales).

**NO**
- Rehacer un bloque o cambiar lo que fijan sus criterios: migración, `oferta` en `leadSchema` y `toLeadRow`
  (→ #66 · RF-42 · Spec §6.3), la vista (→ #66 · RF-50 · Spec §6.4), interfaces y adaptador de HubSpot
  (→ #66 · RF-43 · Spec §6.3), cola, rutas y workflow (→ #66 · RF-44 · Spec §6.3), la guardia de n8n
  (→ #66 · RN-15 · Spec §6.3) y los casos de `registroLead.test.ts` (→ #66 · RN-16 · Spec §6.3).
- Cambiar `src/app/api/lead/route.ts`, `src/lib/registroLead.ts`, `src/lib/hubspot.ts`, `src/lib/firma.ts`,
  `src/lib/proveedores/**`, `n8n/codigo/salidas.mjs` o `n8n/workflows/pruebas/embudo-salidas.json`.
- Entregar a n8n una salida `crm` o poner `HUBSPOT_TOKEN` en n8n (Respuesta RF-44 · P1 e INT-1 · P1).
- Ejecutar salidas `negocio` o `mover_negocio`, el nombre del negocio, qué pasa con él al cancelar o reagendar la demo
  (Respuestas RF-43 · P2 y P4), las pantallas `/escritura/*` y los productores de correos o de respuestas en redes
  (tandas B, C y E, aún sin issue; Spec §6.4, §6.5 y §6.9).
- Un Postgres en memoria o cualquier dependencia nueva; hablar con el proyecto de producción de Supabase, con HubSpot,
  Brevo, Meta o n8n reales; aplicar la migración o activar el workflow (paso de Sergio en la última tanda).
- Un módulo de producción para el Supabase simulado: vive dentro del archivo de prueba.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/integracion-cerebro.test.ts` | crear | C1 a C14, con el Supabase y el HubSpot en memoria del preámbulo de §5 |
| `src/lib/salidas.ts` | modificar | solo si C7, C9 o C13 quedan en rojo con los bloques construidos (p. ej. el `select` de la lectura `crm` no trae las columnas del lead que el adaptador manda); sin cambiar lo que fijan los Cn de RF-44 |
| `supabase/migrations/20261214120000_embudo_escritura.sql` | modificar | solo si C3 queda en rojo: los privilegios del `grant … to service_role` sobre `public.salidas`; nada más |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Preámbulo común** (valores inventados; ninguno es de una persona real):
- Variables con `vi.stubEnv`: `SUPABASE_URL = "https://abcdefghijklmnopqrst.supabase.co"`, `SUPABASE_SECRET_KEY =
  "sb_secret_x"`, `HUBSPOT_TOKEN = "pat-123"`, `N8N_HMAC_SECRET = "prueba-prueba-prueba"`; `CRM_PROVEEDOR` sin definir
  salvo en C8. Cada caso fija las variables, hace `vi.resetModules()` y después importa las rutas con `await import(…)`
  (S4).
- Reloj: `vi.useFakeTimers({ toFake: ["Date"] })` y `vi.setSystemTime` con las horas de cada caso (T1 =
  `2026-12-15T12:00:00.000Z`). Firma de n8n: `x-iapro-firma: firmar(crypto, cuerpo, "prueba-prueba-prueba", Date.now())`
  de `n8n/codigo/salidas.mjs`. Cada ruta se llama con `new Request("http://localhost/api/…", { method: "POST", body, headers })`.
- `fetch` global con `vi.stubGlobal`, que responde por host:
  - **Supabase en memoria** (modelo de la base, no la base: S1). `POST /rest/v1/leads?on_conflict=email` mezcla por email
    (un lead nuevo recibe `id` uuid inventado y `oferta: "diagnostico"` si no viene) y, como el trigger de RF-42 · C13,
    si el lead es nuevo o el cuerpo cambia una columna de la lista de C13, agrega a `salidas` `{ id, destino: "crm", tipo:
    "upsert_contacto", lead_id, carga: {}, clave: "crm:<lead id>:<reloj ISO>", estado: "pendiente", intentos: 0, error:
    null, creado_en: <reloj ISO>, hecha_en: null, id_externo: null }` (la marca `hubspot_*` y `oferta` no encolan). `POST
    /rest/v1/salidas?on_conflict=clave` inserta si la `clave` no existe (con `estado: "pendiente"`, `intentos: 0`,
    `error: null`, `hecha_en: null`, `id_externo: null`, `creado_en`). `GET /rest/v1/salidas?…` aplica los filtros
    `eq.`, `lt.` e `in.(…)`, `order` y `limit`, y devuelve solo las columnas del `select`; `leads(<cols>)` incrusta el
    lead por `lead_id` con solo esas columnas (`leads(*)`: todas). `PATCH /rest/v1/salidas?…` aplica el cuerpo a las
    filas que cumplen todos los filtros. Guarda cada llamada (método, URL, cuerpo).
  - **HubSpot en memoria.** `POST` a `HUBSPOT_UPSERT_URL` responde 200 con HubSpot «arriba» y 400 con HubSpot «caído»
    (S6); `GET https://api.hubapi.com/crm/v3/objects/contacts/…` responde 200 `{ id: "501", properties: { hs_object_id:
    "501", email: "prueba@estudio.cl" } }`; cualquier otra URL, 404. Guarda cada llamada con sus headers.
- «La auditoría» de cada paso de una salida son sus propias columnas (`estado`, `intentos`, `error`, `hecha_en`,
  `id_externo`); la de `leads` (`lead_eventos`) la escribe un trigger que la prueba de texto de RF-42 · C12 ya cubre.
- No hay pantalla: no aplican feedback de progreso ni mensaje canónico. El camino de error es el de n8n (C1) y el de
  una herramienta caída o apagada (C6, C8, C12): la persona sigue y la salida espera.

Permisos
- **C1** · Dado `N8N_HMAC_SECRET` definido y el Supabase en memoria vacío · Cuando se llama `POST` de
  `pendientes/route.ts` (cuerpo `""`) y de `hecha/route.ts` (cuerpo `{"id":"00000000-0000-4000-8000-000000000001"}`) sin
  header de firma (como lo haría un navegador), con una firma hecha con el secreto `"otro-secreto-otro"` y con la firma de
  n8n · Entonces sin firma y con la firma ajena las dos responden 401 con cuerpo `{ ok: false }` y `fetch` no se llamó;
  con la firma de n8n, `pendientes` responde 200 `{ salidas: [] }` con header `Cache-Control: no-store` y `hecha` responde
  404 `{ ok: false }`; y con `N8N_HMAC_SECRET` borrado de `process.env`, las dos responden 503 `{ ok: false }` sin llamar
  a `fetch` · **Integración:** permisos (une RF-44 · C1, C2 y C17, probadas en `salidas.ts`, con sus Route Handlers y
  la firma de RF-44 · C21)
  · **Verifica:** `src/lib/integracion-cerebro.test.ts` › «C1 · solo n8n con su firma entra a la cola»
- **C2** · Dado el código del nodo `n8n-nodes-base.code` de `n8n/workflows/pruebas/embudo-salidas.json` · Cuando la prueba
  extrae cada texto entre comillas que empieza con `/api/` · Entonces el conjunto es exactamente `{ "/api/salidas/pendientes",
  "/api/salidas/hecha" }`, y por cada uno existe `src/app/api/<ruta sin /api/>/route.ts` y su módulo, importado, exporta
  una función `POST` · **Integración:** permisos (une RF-44 · C21, el workflow, con las rutas de su §4 y la Spec §6.2)
  · **Verifica:** `src/lib/integracion-cerebro.test.ts` › «C2 · n8n solo llama a las rutas de la cola que existen»
- **C3** · Dado el texto de `supabase/migrations/20261214120000_embudo_escritura.sql` en minúsculas y con los espacios
  seguidos reducidos a uno · Cuando la prueba enumera cada `create table if not exists public.<x>` y cada `create or replace
  view public.<x>` · Entonces la lista incluye `citas`, `salidas`, `correo_eventos`, `publicaciones`, `interacciones`,
  `conversiones` y `embudo_metrica`; cada tabla tiene `alter table public.<x> enable row level security`; cada objeto tiene
  una sentencia `revoke all on` que lo nombra y termina en `from anon, authenticated` y una `grant … to service_role` que
  lo nombra; ninguna sentencia `grant` que lo nombre incluye `anon`, `authenticated` ni `public` después de `to`; el texto
  no contiene `create policy`; y en la sentencia `grant … to service_role` que nombra `public.salidas`, los privilegios
  (entre `grant` y ` on `) son `all` o incluyen `select`, `insert` y `update` (la cola lee, encola y marca: C4 a C13)
  · **Integración:** permisos (une RF-42 · C11 y RF-50 · C5 con lo que RF-44 · C4, C15 y C18 hacen sobre `salidas`)
  · **Verifica:** `src/lib/integracion-cerebro.test.ts` › «C3 · ninguna clave pública entra y service_role puede lo que la cola usa»

Estados: la salida `crm` de un lead `escritura`
- **C4** · Dado el reloj en T1, HubSpot «arriba» y el Supabase en memoria vacío · Cuando se llama `POST` de
  `src/app/api/lead/route.ts` con `{ email: "prueba@estudio.cl", paso: "contacto", nombre: "Cliente Prueba", empresa:
  "Estudio Prueba", aceptaPrivacidad: true, oferta: "escritura" }` · Entonces responde 200 `{ ok: true,
  guardadoEnSupabase: true, guardadoEnHubSpot: true }`; el lead en memoria tiene `oferta: "escritura"`,
  `hubspot_sincronizado: true` y `hubspot_intento_en: "2026-12-15T12:00:00.000Z"`; y `salidas` tiene exactamente 1 fila,
  `destino: "crm"`, `tipo: "upsert_contacto"`, `estado: "pendiente"`, `intentos: 0`, con `lead_id` igual al `id` del lead
  · **Integración:** estados (une RF-42 · C1 y C5, la ruta de RF-15 sin cambios y el trigger de RF-42 · C13)
  · **Verifica:** `src/lib/integracion-cerebro.test.ts` › «C4 · paso 1 de escritura: queda en Supabase con su oferta y su salida crm pendiente»
- **C5** · Dado el estado que deja C4 y el reloj en `2026-12-15T12:01:00.000Z` · Cuando n8n llama `POST` de
  `pendientes/route.ts` con su firma · Entonces responde 200 `{ salidas: [] }` (la salida `crm` no se entrega a n8n); la
  salida de C4 queda `estado: "hecha"`, `hecha_en: "2026-12-15T12:01:00.000Z"`, `intentos: 0`; y en esta llamada no hubo
  ninguna petición a `https://api.hubapi.com` · **Integración:** estados (une RF-44 · C8, «nace hecha si HubSpot ya
  sincronizó», con la marca que deja `registrarLead` en C4; S2)
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 y RF-44 · P1 (el CRM lo resuelve la app, no n8n)
  · **Verifica:** `src/lib/integracion-cerebro.test.ts` › «C5 · la salida del paso 1 nace hecha sin llamar al CRM»
- **C6** · Dado el estado que deja C5, el reloj en `2026-12-15T12:05:00.000Z` y HubSpot «caído» · Cuando se llama `POST`
  de `src/app/api/lead/route.ts` con `{ email: "prueba@estudio.cl", paso: "preguntas", oferta: "escritura", calificacion:
  "califica", respuestasEscritura: { rol: "titular", operaciones: "6-15", mutuarias: "si", plazo: "este_mes" } }` ·
  Entonces responde 202 `{ ok: true, guardadoEnSupabase: true, guardadoEnHubSpot: false }`; `leads` en memoria tiene
  exactamente 1 fila, con `oferta: "escritura"`, `paso_embudo: "preguntas"`, `rol: "titular"`, `operaciones_mes: "6-15"`,
  `mutuarias: "si"`, `plazo: "este_mes"`, `nombre: "Cliente Prueba"`, `hubspot_sincronizado: false` y
  `hubspot_intento_en: "2026-12-15T12:05:00.000Z"`; `salidas` tiene 2 filas: la de C4 sigue `hecha` y la nueva es
  `crm` / `upsert_contacto` / `pendiente` con `intentos: 0` y `creado_en: "2026-12-15T12:05:00.000Z"`; en esta llamada
  no hubo ningún `PATCH` a `/rest/v1/salidas`; y las `properties` del upsert a HubSpot de RF-15 no traen las claves
  `iapro_rol`, `iapro_plazo` ni `iapro_oferta` · **Integración:** estados (une RF-42 · C1, C7 y C15 con RN-16 · C1 y C2
  pasando por la ruta)
  · **Respuesta:** issue.md §Respuestas RF-42 · P1 (una fila por email) y RF-43 · P1 (el rol de la oferta queda solo en Supabase)
  · **Verifica:** `src/lib/integracion-cerebro.test.ts` › «C6 · paso 2 con HubSpot caído: la persona sigue y la salida queda pendiente»
- **C7** · Dado el estado que deja C6, el reloj en `2026-12-15T12:15:00.000Z` y HubSpot «arriba» · Cuando n8n llama
  `POST` de `pendientes/route.ts` con su firma · Entonces responde 200 `{ salidas: [] }` (la salida `crm` no se entrega a
  n8n); en esta llamada hubo exactamente 1 `POST` a `HUBSPOT_UPSERT_URL`, con header `Authorization: Bearer pat-123` y
  `inputs[0].properties` igual (`toEqual`) a `{ email: "prueba@estudio.cl", firstname: "Cliente Prueba", company:
  "Estudio Prueba", iapro_paso_embudo: "preguntas", iapro_calificacion: "califica", iapro_plazo: "este_mes" }` (sin
  `iapro_rol`); ninguna URL contiene `/crm/v3/properties`; la salida de C6 queda `estado: "hecha"`, `hecha_en:
  "2026-12-15T12:15:00.000Z"`, `id_externo: "501"`; y la de C4 no cambia (`hecha_en: "2026-12-15T12:01:00.000Z"`)
  · **Integración:** estados (une RF-44 · C9, «la de uno en `false` se reintenta», con RF-43 · C5, C6 y C15 a través de
  `crearProveedorCrm(process.env)`, y con RF-44 · C19; S3)
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 y RF-44 · P1 (la app manda el CRM con su `HUBSPOT_TOKEN`) y RF-43 · P1
  · **Verifica:** `src/lib/integracion-cerebro.test.ts` › «C7 · la pasada de la app reintenta lo que HubSpot no recibió, con los datos del lead»
- **C8** · Dado el estado que deja C6, `CRM_PROVEEDOR = "ninguno"`, el reloj en `2026-12-15T12:15:00.000Z` y HubSpot
  «arriba» · Cuando n8n llama `POST` de `pendientes/route.ts` con su firma · Entonces responde 200 `{ salidas: [] }`, no
  hubo ninguna petición a `https://api.hubapi.com`, y la salida de C6 sigue `estado: "pendiente"` con `intentos: 0`
  · **Integración:** estados (une RF-43 · C2 y C3 con RF-44 · C11 a través de la ruta)
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 (sin el CRM de la app, nadie más lo manda: n8n tampoco)
  · **Verifica:** `src/lib/integracion-cerebro.test.ts` › «C8 · con el CRM en ninguno la salida espera sin perder intentos»
- **C9** · Dado todas las llamadas a `/rest/v1/salidas` que guardó el Supabase en memoria en C1 y C4 a C13 · Cuando la
  prueba junta (a) las claves de cada cuerpo de `POST` y `PATCH`, (b) las columnas de cada filtro de la URL (todo
  parámetro salvo `select`, `order`, `limit`, `offset` y `on_conflict`) más la columna de `order=` y la de `on_conflict=`,
  y (c) las columnas del `select` fuera de `leads(…)` · Entonces cada una aparece como palabra en el bloque `create table
  if not exists public.salidas (…);` de la migración nueva; y cada columna dentro de `leads(…)` (salvo `*`) aparece en el
  bloque `create table if not exists public.leads (…);` de `20261128200000_leads.sql` o en un `add column if not exists
  <columna>` de la migración nueva · **Integración:** estados (une RF-42 · C8 y C10 y RF-44 · C19 con lo que RF-44 · C4,
  C8, C15, C18 y C25 leen y escriben)
  · **Verifica:** `src/lib/integracion-cerebro.test.ts` › «C9 · cada columna que la cola usa existe en las migraciones»

Documentos y estados: una salida `correo`
- **C10** · Dado el estado que deja C5, el reloj en `2026-12-15T12:20:00.000Z` y `encolarSalida` llamada (con la
  configuración de Supabase del preámbulo y el `fetch` global) con `{ destino: "correo", tipo: "aviso_cita", clave:
  "aviso_cita:prueba:1", leadId: <id del lead de C4>, carga }`, donde `carga` es un `CorreoArmado` de
  `src/lib/proveedores/correo.ts` `{ destinatario: "prueba@estudio.cl", asunto: "Asunto de prueba", html: "<p>Hola</p>",
  texto: "Hola", cabeceras: { "List-Unsubscribe": "<https://sitio-prueba.cl/baja?t=x>" } }` más `nombre: "Cliente
  Prueba"`, `etiqueta: "aviso-cita-prueba"` y `telefono: "+56911111111"` · Cuando n8n llama `POST` de
  `pendientes/route.ts` con su firma · Entonces `body.salidas` tiene 1 elemento; `mensajeBrevoSalida(body.salidas[0],
  "hola@correo-prueba.cl", "contacto@correo-prueba.cl")` es igual (`toEqual`) a `{ sender: { name: "iapro", email:
  "hola@correo-prueba.cl" }, to: [{ email: "prueba@estudio.cl", name: "Cliente Prueba" }], replyTo: { email:
  "contacto@correo-prueba.cl" }, subject: "Asunto de prueba", htmlContent: "<p>Hola</p>", textContent: "Hola", headers: {
  "List-Unsubscribe": "<https://sitio-prueba.cl/baja?t=x>" }, tags: ["aviso-cita-prueba"] }`; el texto de la respuesta no
  contiene `+56911111111`; y no hubo ninguna petición a un host que no sea el de Supabase (Brevo lo llama n8n)
  · **Integración:** documentos (une la forma `CorreoArmado` de RF-43 con RF-44 · C18, C5 y C23 por la ruta real)
  · **Respuesta:** issue.md §Respuestas RF-43 · P3 (la app solo arma la salida; el envío real lo hace n8n)
  · **Verifica:** `src/lib/integracion-cerebro.test.ts` › «C10 · un correo encolado llega a n8n armado para Brevo, sin el teléfono»
- **C11** · Dado la salida `correo` entregada en C10 y el mismo reloj · Cuando n8n llama `POST` de `hecha/route.ts` con su
  firma y `{ id: <id de esa salida>, idExterno: "<msg-1@brevo>" }`, repite exactamente la misma llamada y después llama
  `pendientes` con su firma · Entonces las dos confirmaciones responden 200 `{ ok: true }`; la salida queda `estado:
  "hecha"`, `id_externo: "<msg-1@brevo>"`, `hecha_en: "2026-12-15T12:20:00.000Z"`; la segunda confirmación no hizo
  ningún `PATCH`; y `pendientes` devuelve `{ salidas: [] }` · **Integración:** estados (une RF-44 · C15, C17 y C19 por
  las rutas reales)
  · **Verifica:** `src/lib/integracion-cerebro.test.ts` › «C11 · n8n confirma el correo una vez y la confirmación repetida no cambia nada»
- **C12** · Dado el estado que deja C11 y otra salida `correo` encolada como en C10 con `clave: "aviso_cita:prueba:2"` ·
  Cuando n8n llama cinco veces `POST` de `hecha/route.ts` con su firma y `{ id: <su id>, error: "Brevo respondió 400" }`
  y después llama `pendientes` con su firma · Entonces las cinco confirmaciones responden 200 `{ ok: true }`; tras la
  cuarta la salida tiene `intentos: 4` y `estado: "pendiente"`; tras la quinta, `intentos: 5`, `estado: "fallida"` y
  `error: "Brevo respondió 400"`; y `pendientes` devuelve `{ salidas: [] }` · **Integración:** estados (une RF-44 · C16 y
  C12 por las rutas reales: «no entrega más de 5 intentos»)
  · **Verifica:** `src/lib/integracion-cerebro.test.ts` › «C12 · cinco errores de n8n dejan el correo fallida y fuera de la cola»

Estados: una salida de negocio en espera
- **C13** · Dado el estado que deja C7 (las dos salidas `crm` del lead, `hecha`), el reloj en `2026-12-15T12:30:00.000Z`,
  HubSpot «arriba» y `encolarSalida` llamada con `{ destino: "crm", tipo: "negocio", clave: "negocio:prueba:1", leadId:
  <id del lead de C4>, carga: { etapa: "demo_agendada" } }` · Cuando n8n llama `POST` de `pendientes/route.ts` con su
  firma dos veces seguidas · Entonces las dos responden 200 `{ salidas: [] }`; la salida de negocio sigue `estado:
  "pendiente"`, `intentos: 0`, `error: null`, `hecha_en: null`; ninguna llamada a `fetch` es un `PATCH` cuya URL
  contiene `id=eq.<id de esa salida>`; y en esas dos llamadas no hubo ninguna petición a `https://api.hubapi.com` (ni
  upsert, ni `/crm/v3/pipelines`, ni `/crm/v3/objects/deals`) · **Integración:** estados (une RF-44 · C25 y C18 con la
  pasada real de la ruta y el adaptador de RF-43, que no se usa para negocios en esta tanda: RF-43 · C13)
  · **Respuesta:** issue.md §Respuestas RF-44 · P2 (esperan pendientes hasta la tanda C) e INT-1 · P1
  · **Verifica:** `src/lib/integracion-cerebro.test.ts` › «C13 · una salida de negocio espera pendiente sin tocar el CRM»

Documentos: privacidad del recorrido
- **C14** · Dado cada caso de C1 a C13 · Cuando la prueba revisa (a) todos los textos que recibieron `console.log` y
  `console.error` durante las llamadas a las rutas de la cola (`pendientes` y `hecha`) y (b) la URL de cada llamada a
  `https://abcdefghijklmnopqrst.supabase.co` · Entonces ningún texto de (a) contiene `prueba@estudio.cl`,
  `+56911111111`, `pat-123` ni `sb_secret_x`, y ninguna URL de (b) contiene `@` ni `%40` · **Integración:** documentos
  (une RF-44 · C4 y C10 con el recorrido completo: los datos del lead viajan a HubSpot y a n8n en el cuerpo, nunca a un
  log de la cola ni a una URL de Supabase)
  · **Verifica:** `src/lib/integracion-cerebro.test.ts` › «C14 · la cola no deja datos personales ni claves en los logs ni en las URL de Supabase»

**No aplica: navegación** — la tanda no crea ni cambia pantallas ni enlaces: `/escritura`, `/escritura/empezar`,
`/escritura/gracias` y `/escritura/videos` son de RF-45, RF-46, RF-49 y RF-56 (Spec §6.2 y §6.4, tanda B y siguientes,
aún sin issue), y ninguna spec de esta tanda nombra un archivo de pantalla. El camino de n8n a las rutas está en C2.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura real: Supabase y HubSpot son dobles en memoria y el `fetch` global está
  simulado (skills `plataforma-datos` y `plataforma-automatizacion` §Nunca). Lo irreversible de la tanda es la migración
  del bloque 1 (y la fila condicional de §4): se aplica en el proyecto de producción en la última tanda, en el PC de
  Sergio, y desde entonces cada alta o cambio de un lead escribe en `salidas` y la pasada de la app escribe contactos en
  el portal de HubSpot con `HUBSPOT_TOKEN` (sin portal de pruebas). C5 a C8 y C13 fijan que no se manda dos veces, no se
  pierde una salida y una de negocio no se toca antes de la tanda C.
- **Riesgo de seguridad:** C1 y C3 son las puertas (firma HMAC sobre el cuerpo crudo; RLS sin políticas y solo
  `service_role`); C5, C7, C8 y C13 fijan que ninguna salida `crm` llega a n8n (el token de HubSpot no sale del servidor,
  Respuesta INT-1 · P1); C14 vigila logs y URL. Los valores de las variables del preámbulo son inventados y ya se usan en
  las pruebas actuales (`sb_secret_x`, `pat-123`).
- **Nivel esperado: alto** para la tanda: `supabase/migrations/**` (skill `plataforma-datos`: se aplica en producción) y
  el workflow que el gate no puede verificar en n8n (skill `plataforma-automatizacion`); `src/app/api/**` ya da medio.
  Lo propio de este bloque es un `*.test.ts` (bajo); la fila condicional de la migración, si se usa, es alta, y la de
  `src/lib/salidas.ts` sube a medio por juicio (cambia qué se manda a HubSpot). Nunca auto-merge: lo mezcla Sergio.
- **Choque reportado** (heredado de `01-spec-RF-44.md` §6, no bloquea): la letra de la Spec RF-44 («`crm`: cuerpo listo
  para la API» entre lo que devuelve `pendientes`) y la skill `plataforma-automatizacion` §Estado de hoy («ejecuta por
  destino (`crm` HubSpot, …)») ponen a n8n mandando el CRM; la Respuesta INT-1 · P1, RNF-02, `CLAUDE.md` Innegociable 2 y
  la skill `plataforma-datos` §Token lo dejan en la app. Esta spec sigue la respuesta; alinear la Spec y la skill es
  trabajo de Sergio fuera de esta tarea.
- **S1** · El Supabase en memoria modela el trigger de RF-42 · C13 (encola al crear el lead o al cambiar una columna de
  su lista; la marca `hubspot_*` y `oferta` no encolan). No reemplaza a la base: el trigger real se prueba por su texto
  (RF-42 · C13) y en producción el día que Sergio aplica la migración. Fuente: `01-spec-RF-42.md` C13, S5 y S7.
- **S2** · C5 depende de que «nace hecha» compare `hubspot_intento_en >= creado_en` de la salida (`01-spec-RF-44.md` S2):
  con el reloj congelado, la marca de `registrarLead` y el `creado_en` del modelo valen lo mismo (T1). En la base real
  `creado_en` lo pone Postgres y la marca la app; el desfase de relojes está en el riesgo operativo de RF-44.
- **S3** · El reintento de C7 manda los datos que HubSpot no recibió en el paso 2 (los del lead que el adaptador puede
  mandar, RF-43 §3), no solo el email: Spec RF-44 («la de uno en `false` se reintenta») y TBD-14. Para eso la lectura
  `crm` de RF-44 pide en `leads(…)` las columnas que `upsertContacto` usa; si no, se ajusta ese `select` (fila
  condicional de §4).
- **S4** · Las rutas se importan de nuevo en cada caso (`vi.resetModules()`), porque el adaptador puede quedar guardado a
  nivel de módulo (`01-spec-RF-43.md` S6) y C8 cambia `CRM_PROVEEDOR`.
- **S5** · Los ids de `salidas` y `leads` son uuid (`01-spec-RF-44.md` S5; `leads.id uuid` medido en
  `20261128200000_leads.sql`); el modelo usa uuid inventados.
- **S6** · «HubSpot caído» responde 400 en el doble: `hubspot.ts` no reintenta un 4xx y no espera (con 503 esperaría
  tiempo real, porque la ruta no inyecta `sleep`); el camino es el mismo (`lead_hubspot_fallido`, RF-17). El 503 con
  reintentos ya lo prueba RN-16 · C1 en `registroLead.test.ts`.
- **S7** · (Ya no es supuesto: Respuesta INT-1 · P1 y RF-44 · P1.) Las salidas `crm` las manda la app dentro de la
  pasada de `pendientes`, con el `ProveedorCrm` de RF-43 y `HUBSPOT_TOKEN`; por eso en C5, C7, C8 y C13 `body.salidas`
  llega vacío.
- **S8** · C13 usa `encolarSalida` con `tipo: "negocio"` como lo hará la tanda B (Respuesta RF-44 · P2; `01-spec-RF-44.md`
  §3 SÍ, «la usan las tandas siguientes»). La `carga` es inventada: qué lleva una salida de negocio lo fija RF-51
  (tanda C).
- **Nota:** el redactor no tiene terminal en esta etapa: ningún comando se corrió; las rutas de §4 y las de las specs
  hermanas se comprobaron con Glob y Grep.

## 7. Preguntas abiertas
- Ninguna. La P1 de la versión anterior (¿manda el CRM la app o n8n?) la contestó Sergio (issue.md §Respuestas INT-1 ·
  P1: la app con su `HUBSPOT_TOKEN`) y está aplicada en C5, C7, C8 y C13.

## 8. Fuera de la Spec
- Nada: el bloque de integración no trae pedidos propios; une RF-42, RF-43, RF-44, RF-50, RN-15 y RN-16 de la Spec §6.3
  y §6.4.

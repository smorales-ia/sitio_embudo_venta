# Spec · tarea 66 · RF-44 · cola de salida: rutas firmadas para n8n y workflow embudo-salidas

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #66 · **Bloque:** 3/4 (cola de salida, rutas firmadas y workflow embudo-salidas, junto a RN-15 y RN-16)
- **Reescrita con las «Respuestas» del issue** (DF-047): RF-44 · P1 y P2, RF-43 · P3 e INT-1 · P1. Cada criterio que sale de una respuesta lo dice con `**Respuesta:**`.

## 1. Objetivo
Construir la cola de salida del cerebro: todo lo que el embudo manda hacia el CRM, el correo o las redes queda como una
fila de `salidas` en Supabase. El CRM lo manda la propia app con su token de HubSpot; correo y redes los entrega n8n
cada 10 minutos (pide lo pendiente ya armado, lo envía con Brevo o Meta y confirma). Así ningún envío se pierde ni se
repite, y lo que HubSpot no recibió en el momento (TBD-14) se reintenta solo. No cambia nada que vea la persona ni el
comportamiento de la oferta `diagnostico`.

## 2. Contexto (fuentes)
- **Spec RF-44** (§6.3): rutas firmadas `POST /api/salidas/pendientes` (hasta 50 salidas `pendiente` con menos de 5
  intentos, armadas por destino) y `POST /api/salidas/hecha` `{ id, idExterno?, error? }` (marca `hecha` o suma un
  intento, idempotente); workflow `embudo-salidas` cada 10 min, sin `IF` de negocio, credenciales solo en n8n
  (`BREVO_API_KEY`, `META_PAGE_TOKEN`); RF-15 se mantiene: la salida `crm` de un lead con `hubspot_sincronizado = true`
  nace `hecha` y la de uno en `false` se reintenta (cierra TBD-14). Criterio de la Spec: `src/lib/salidas.test.ts`,
  `src/lib/salidas-rutas.test.ts`, `src/lib/salidas-n8n.test.ts`. Sin ⚠ en el mapa.
- **Respuestas** (issue.md §Respuestas):
  - RF-44 · P1 e INT-1 · P1: «las salidas al CRM las manda la app con su HUBSPOT_TOKEN … El token no sale del servidor;
    RNF-02 y el CLAUDE.md no cambian» → C4, C8 a C11 y C22.
  - RF-44 · P2: las salidas `crm` de tipo negocio «esperan pendientes hasta la tanda C» → C25.
  - RF-43 · P3: «los adaptadores de correo y redes de la app solo arman la salida para la cola; el envío real lo hace
    n8n con sus credenciales» → C5, C6, C23, C24 y S4.
- **Spec §6.2** (rutas en `src/app/api/salidas/`) · **§6.1** fila «El cerebro es Supabase» · **TBD-14** (cerrado, pasa a
  RF-44) · **RNF-02** (`HUBSPOT_TOKEN` solo en el servidor; solo `N8N_HMAC_SECRET` vive también en n8n; `BREVO_API_KEY`
  solo en n8n) · **RNF-07** (`META_PAGE_TOKEN` solo en n8n) · **RNF-08** (cambiar de herramienta no toca `salidas.ts`;
  `api.hubapi.com` solo en `hubspot.ts` y `hubspot-crm.ts`) · `CLAUDE.md` Innegociable 2.
- **Spec RF-42** (bloque 1: tabla `salidas` con RLS y el trigger de `leads` que encola `salidas(destino='crm')`) y
  **RF-43** (bloque 2: `ProveedorCrm.upsertContacto` y `elegirProveedor('crm', env)`, que devuelve `ninguno` si la
  variable lo dice). Sus specs en esta tanda (leídas en su versión de la fase specs; se rehacen en esta misma ronda):
  `01-spec-RF-42.md` (C10: columnas de `salidas`, sin `id_externo`; C13: el trigger encola `tipo = 'upsert_contacto'`
  con `on conflict (clave) do nothing`, y la marca `hubspot_*` no encola) y `01-spec-RF-43.md`
  (`crearProveedorCrm(env, deps?)` en `src/lib/proveedores/elegir.ts`, `null` con `ninguno`; `upsertContacto` rechaza
  si HubSpot falla; `CorreoArmado { destinatario, asunto, html, texto, cabeceras }`).
- **Spec §2.4** (firma `X-Iapro-Firma: t=<unix>,v1=<hex>`, HMAC-SHA256 de `<t>.<cuerpo>` con `N8N_HMAC_SECRET`; 503 sin
  secreto) y **RF-30** (la marca `hubspot_sincronizado` / `hubspot_intento_en` de `registrarLead`).
- Diseño (supuesto que el issue manda usar): `docs/embudo-escritura/01-diseno-construccion.md` §2 principio 2 (fila con
  destino, carga y clave; nunca dos veces lo mismo), §3 fila «Cola de salida» (`src/lib/salidas.ts`, rutas,
  `n8n/workflows/pruebas/embudo-salidas.json`, `n8n/codigo/salidas.mjs`), §4.2 fila `salidas` (columnas y estados
  `pendiente` · `hecha` · `fallida`), §5 última viñeta, §6 viñetas 1 a 3, §13 y §15 («`HUBSPOT_TOKEN` sigue solo en la
  app»; `salidas.carga` nunca entrega el celular a `correo` ni `social`).
- Issue #66 §Notas: «hubspot_sincronizado true = salida hecha»; todo `fetch` simulado; workflow con prueba de copia
  idéntica y sin ningún IF de negocio.
- Specs hermanas del mismo bloque (leídas): `01-spec-RN-15.md` (C5: el código de n8n no nombra campos de negocio; C7 y
  C8: `salidas.ts` y las rutas no importan `hubspot.ts` ni un adaptador concreto, ni nombran `CRM_PROVEEDOR` ni un host;
  S2: el reparto por destino va dentro del nodo Code) y `01-spec-RN-16.md` (§6: «nace hecha» no puede usar el valor
  que dejó el paso anterior).
- Skills: `plataforma-datos` (PostgREST con `fetch`, 1 reintento en 429, 5xx y red, email nunca en la URL; §Token:
  `HUBSPOT_TOKEN` solo en el servidor), `plataforma-automatizacion` (§Reglas: n8n transporta; workflow con prueba de
  copia idéntica en `src/lib/*n8n*.test.ts`), `stack-app` (Route Handler sin export `runtime`; secretos solo en el
  servidor). Patrones a reutilizar (FA-125): `src/lib/firma.ts` (`verificarFirma`, `RespuestaRuta`),
  `src/lib/supabase.ts` (`leerConfigSupabase`, `cabecerasSupabase`), `src/app/api/email/pendientes/route.ts`,
  `src/lib/email/n8n.test.ts`, `n8n/codigo/email-envios.mjs` y su `.d.mts`.
- Medido (FA-48), 15-dic-2026 (de nuevo en esta reescritura): no existen `src/lib/salidas*`, `src/app/api/salidas/`,
  `n8n/codigo/salidas.mjs` ni `n8n/workflows/pruebas/embudo-salidas.json`; `src/lib/proveedores/` y la migración
  `20261214120000_embudo_escritura.sql` tampoco (los crean los bloques 1 y 2). Existen `verificarFirma`,
  `RespuestaRuta`, `leerConfigSupabase` y `cabecerasSupabase`.

## 3. Alcance
**SÍ**
- `POST /api/salidas/pendientes` y `POST /api/salidas/hecha`: 503 sin `N8N_HMAC_SECRET` o sin la configuración de
  Supabase, 401 si la firma no calza, sin leer el cuerpo antes de verificar.
- `pendientes` devuelve a n8n hasta 50 salidas `correo` y `social` en estado `pendiente` con menos de 5 intentos, tal
  como las dejó armadas quien las encoló: `correo` con destinatario, nombre, asunto, HTML, texto, cabeceras (las de
  baja, si la carga las trae) y etiqueta; `social` con red, id del objetivo y texto. Nunca entrega otra clave de la carga
  (p. ej. el celular) ni una salida `crm`.
- Una salida con carga incompleta no se entrega: suma un intento con su error.
- En la misma pasada, la app manda ella misma las salidas `crm` de tipo `upsert_contacto`, con el `ProveedorCrm` de
  RF-43 (que usa `HUBSPOT_TOKEN` en el servidor): la de un lead que HubSpot ya recibió por RF-15 después de crearse la
  salida queda `hecha` sin llamar al CRM («nace hecha»); las demás se mandan y quedan `hecha` o suman un intento
  (reintento de TBD-14); con `CRM_PROVEEDOR = ninguno` no se mandan.
- Las salidas `crm` de tipo `negocio` o `mover_negocio` quedan `pendiente`: la pasada no las lee, no las entrega a n8n
  ni les suma intentos (Respuesta RF-44 · P2).
- `hecha`: con `{ id, idExterno? }` marca `hecha` y guarda el id externo; con `{ id, error }` suma un intento y guarda el
  error; al quinto intento la salida pasa a `fallida`; una salida que ya no está `pendiente` no cambia (idempotente);
  un id que no existe responde 404.
- `encolarSalida`: alta de una salida idempotente por `clave` (la usan las tandas siguientes).
- Si Supabase no responde, la ruta responde 502 tras 1 reintento y registra el fallo sin datos personales.
- Workflow `embudo-salidas` (n8n, cada 10 min) con su bloque puro en `n8n/codigo/salidas.mjs`: pide pendientes
  firmando, entrega `correo` con Brevo y `social` con la API Graph de Meta, y confirma cada una en `hecha` firmando;
  sin nodos `IF` ni `Switch`, sin credenciales en el JSON, sin `HUBSPOT_TOKEN` ni el host de HubSpot.
- La columna `salidas.id_externo` (texto, opcional) en la migración de la tanda (C19): la spec de RF-42 no la trae.

**NO**
- El resto de la migración: tabla `salidas` (estados, `clave` única, RLS) y el trigger de `leads` que encola la salida
  `crm` (→ #66 · RF-42 · Spec §6.3, bloque 1). De ese archivo esta spec solo agrega `id_externo` (C19).
- Las interfaces de los adaptadores, el adaptador de HubSpot, los adaptadores de correo y redes que arman la carga, y
  `elegirProveedor` / `crearProveedorCrm` (→ #66 · RF-43 · Spec §6.3, bloque 2).
- La guardia de RN-15 y los casos de `registroLead` de RN-16 (→ #66 · RN-15 y RN-16 · Spec §6.3, mismo bloque 3).
- Cambiar `src/lib/hubspot.ts`, `src/lib/registroLead.ts`, `src/lib/firma.ts`, `src/lib/supabase.ts` o las rutas de
  §2.4 y §2.6: la llamada directa de RF-15 se mantiene (Spec RF-44).
- Entregar a n8n una salida `crm`, poner `HUBSPOT_TOKEN` en n8n o cambiar RNF-02 o el `CLAUDE.md` (Respuesta RF-44 · P1).
- Ejecutar salidas `crm` de tipo `negocio` o `mover_negocio` (Spec RF-51; tanda C, aún sin issue:
  `docs/embudo-escritura/02-plan-construccion-tandas.md` línea 97; Respuesta RF-44 · P2).
- Producir salidas `correo` o `social` (avisos de la cita RF-48, secuencia SE RF-53, respuestas RF-59: tandas B, C y E,
  aún sin issue; plan líneas 85, 97 y 117), el horario hábil de los correos de marketing (Spec RF-53, diseño §12.7) y
  la purga de `interacciones` (Spec RN-23).
- Activar el workflow en n8n, cargar variables en n8n o en Railway, o aplicar la migración: paso de Sergio en la última
  tanda (skill `plataforma-automatizacion` §Reglas; diseño §17).
- Cambiar el texto de la Spec RF-44 o de una skill (ver §6, «Choques reportados»).
- Dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/salidas.ts` | crear | `manejarPendientesSalidas`, `manejarHechaSalida`, `armarSalida`, `encolarSalida` y la pasada `crm`; reutiliza `verificarFirma`, `RespuestaRuta`, `cabecerasSupabase`; recibe el `ProveedorCrm` inyectado (sin importar `hubspot.ts` ni un adaptador concreto) |
| `src/lib/salidas.test.ts` | crear | C4 a C13, C18, C19 y C25 (`fetch`, `sleep`, reloj, logger y `ProveedorCrm` simulados) |
| `src/lib/salidas-rutas.test.ts` | crear | C1 a C3 y C14 a C17 |
| `src/app/api/salidas/pendientes/route.ts` | crear | `POST`: cuerpo crudo, `x-iapro-firma`, `N8N_HMAC_SECRET`, `leerConfigSupabase(process.env)` y el CRM con `crearProveedorCrm(process.env)` de `src/lib/proveedores/elegir.ts` (RF-43; `null` = `ninguno`); responde con `Cache-Control: no-store` |
| `src/app/api/salidas/hecha/route.ts` | crear | `POST`: cuerpo crudo, firma, secreto y Supabase → `manejarHechaSalida` |
| `n8n/codigo/salidas.mjs` | crear | bloque puro `// <bloque-puro salidas>` … `// </bloque-puro>`: `firmar`, `mensajeBrevoSalida`, `peticionMeta` |
| `n8n/codigo/salidas.d.mts` | crear | tipos del bloque puro para la prueba (como `email-envios.d.mts`) |
| `n8n/workflows/pruebas/embudo-salidas.json` | crear | disparo cada 10 min y un nodo Code con la copia del bloque puro; sin credenciales |
| `src/lib/salidas-n8n.test.ts` | crear | C20 a C24 |
| `supabase/migrations/20261214120000_embudo_escritura.sql` | modificar | solo la columna `id_externo text` en `create table … salidas` (C19); nada más |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/66/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio.** Valores comunes de las pruebas (inventados): secreto `"prueba-prueba-prueba"`; Supabase
`{ url: "https://abcdefghijklmnopqrst.supabase.co", key: "sb_secret_x" }`; `ahora` = `2026-12-15T13:00:00.000Z`; firma
hecha con `firmar` de `n8n/codigo/salidas.mjs` (o HMAC-SHA256 de `<t>.<cuerpo>`) sobre ese `ahora`; `fetch`, `sleep` y
`logger` simulados; `crm` = objeto simulado con `upsertContacto` (contrato de RF-43) o `null` (= `ninguno`); ids de
salida `"00000000-0000-4000-8000-00000000000N"`, abreviados `…0N` (S5). «Las dos rutas» = `manejarPendientesSalidas` y
`manejarHechaSalida`. No hay pantalla: no aplica feedback de progreso ni mensaje canónico; el camino de error es el de
n8n (C1 a C3, C7, C10, C13, C14).

Rutas firmadas
- **C1** · Dado `secreto: undefined` · Cuando se llama cada una de las dos rutas con un cuerpo cualquiera · Entonces
  responde `{ status: 503, body: { ok: false } }`, no llama a `fetch` y `logger.error` recibe un JSON con
  `evento: "salidas_sin_config"` y `falta: "N8N_HMAC_SECRET"`
  · **Verifica:** `src/lib/salidas-rutas.test.ts` › «C1 · 503 sin secreto»
- **C2** · Dado el secreto y una firma ausente (`null`), una hecha con otro secreto y una con `t` de hace 10 minutos ·
  Cuando se llama cada una de las dos rutas · Entonces las tres responden `{ status: 401, body: { ok: false } }` y no
  llaman a `fetch`
  · **Verifica:** `src/lib/salidas-rutas.test.ts` › «C2 · 401 sin firma o con firma que no calza»
- **C3** · Dado el secreto, una firma válida y `supabase: null` · Cuando se llama cada una de las dos rutas · Entonces
  responde `{ status: 503, body: { ok: false } }`, no llama a `fetch` y el log trae `evento: "salidas_sin_config"` y
  `falta: "supabase"`
  · **Verifica:** `src/lib/salidas-rutas.test.ts` › «C3 · 503 sin Supabase»

Pendientes: lectura y armado (`correo`, `social`)
- **C4** · Dado una firma válida sobre el cuerpo vacío, `crm: null` y Supabase que responde `[]` a toda lectura ·
  Cuando se llama `manejarPendientesSalidas` · Entonces responde `{ status: 200, body: { salidas: [] } }` y hace un
  `GET` a `https://abcdefghijklmnopqrst.supabase.co/rest/v1/salidas?…` cuya URL contiene `estado=eq.pendiente`,
  `intentos=lt.5`, `destino=in.(correo,social)`, `order=creado_en.asc` y `limit=50`, con el header
  `apikey: sb_secret_x`; ninguna URL llamada contiene un `@`; la lectura que alimenta `body.salidas` no pide `crm`
  · **Respuesta:** issue.md §Respuestas RF-44 · P1 (el CRM no se entrega a n8n)
  · **Verifica:** `src/lib/salidas.test.ts` › «C4 · pide hasta 50 pendientes con menos de 5 intentos»
- **C5** · Dado la fila `{ id: "…01", destino: "correo", tipo: "aviso_cita", intentos: 0, carga: { destinatario:
  "cliente.prueba@ejemplo.cl", nombre: "Cliente", asunto: "Asunto de prueba", html: "<p>Hola</p>", texto: "Hola",
  cabeceras: { "List-Unsubscribe": "<https://sitio-prueba.cl/baja?t=x>" }, etiqueta: "aviso-cita-prospecto", telefono:
  "+56 9 1111 1111" } }` · Cuando `manejarPendientesSalidas` la arma · Entonces `body.salidas[0]` es exactamente
  `{ id: "…01", destino: "correo", tipo: "aviso_cita", destinatario: "cliente.prueba@ejemplo.cl", nombre: "Cliente",
  asunto: "Asunto de prueba", html: "<p>Hola</p>", texto: "Hola", cabeceras: { "List-Unsubscribe":
  "<https://sitio-prueba.cl/baja?t=x>" }, etiqueta: "aviso-cita-prospecto" }` (sin `telefono`); y con la misma carga
  sin `nombre`, `cabeceras` ni `etiqueta`, trae `nombre: ""`, `cabeceras: {}` y `etiqueta: "aviso_cita"` (el tipo)
  · **Respuesta:** issue.md §Respuestas RF-43 · P3 (la app solo arma; envía n8n)
  · **Verifica:** `src/lib/salidas.test.ts` › «C5 · arma cada destino: correo»
- **C6** · Dado la fila `{ id: "…02", destino: "social", tipo: "respuesta_comentario", intentos: 1, carga: { red:
  "instagram", id: "17900000000000001", texto: "Te dejo el enlace", nombre_mostrado: "Cliente Prueba" } }` · Cuando
  `manejarPendientesSalidas` la arma · Entonces `body.salidas[0]` es exactamente `{ id: "…02", destino: "social", tipo:
  "respuesta_comentario", red: "instagram", objetivo: "17900000000000001", texto: "Te dejo el enlace" }`
  · **Respuesta:** issue.md §Respuestas RF-43 · P3
  · **Verifica:** `src/lib/salidas.test.ts` › «C6 · arma cada destino: social»
- **C7** · Dado una fila `correo` con `intentos: 2` y carga sin `asunto`, y una `social` con `intentos: 0` y carga sin
  `texto` · Cuando se llama `manejarPendientesSalidas` · Entonces ninguna de las dos va en `body.salidas`, y cada una
  recibe un `PATCH` a `/rest/v1/salidas` con `id=eq.<su id>`, `estado=eq.pendiente` e `intentos=eq.<su valor>` en la
  URL y cuerpo con `intentos` = su valor + 1 y un `error` no vacío; la respuesta sigue siendo 200
  · **Verifica:** `src/lib/salidas.test.ts` › «C7 · una carga incompleta no se entrega y suma un intento»

Pendientes: pasada `crm` que manda la app (RF-15 + TBD-14)
- **C8** · Dado Supabase que responde a la lectura `crm` (un `GET` a `/rest/v1/salidas` cuya URL contiene
  `destino=eq.crm`, `tipo=eq.upsert_contacto`, `estado=eq.pendiente`, `intentos=lt.5`, `limit=50` y un `select` que
  incluye `leads(`) la fila `{ id: "…03", tipo: "upsert_contacto", intentos: 0, creado_en: "2026-12-15T12:00:00.000Z",
  leads: { email: "cliente.prueba@ejemplo.cl", hubspot_sincronizado: true, hubspot_intento_en:
  "2026-12-15T12:00:01.000Z" } }` y un `crm` simulado · Cuando se llama `manejarPendientesSalidas` · Entonces
  `crm.upsertContacto` no se llama, `…03` no va en `body.salidas`, y hay un `PATCH` con `id=eq.…03` y
  `estado=eq.pendiente` en la URL cuyo cuerpo es `{ estado: "hecha", hecha_en: "2026-12-15T13:00:00.000Z" }`
  · **Respuesta:** issue.md §Respuestas RF-44 · P1
  · **Verifica:** `src/lib/salidas.test.ts` › «C8 · nace hecha si HubSpot ya sincronizó»
- **C9** · Dado la fila de C8 pero con `hubspot_intento_en: "2026-12-15T11:00:00.000Z"` (sincronizado en un paso
  anterior a la salida), otra `…04` con `hubspot_sincronizado: false`, y `crm.upsertContacto` que resuelve
  `{ idExterno: "501" }` · Cuando se llama `manejarPendientesSalidas` · Entonces `crm.upsertContacto` se llama 2 veces,
  cada una con el objeto `leads` de su fila, ninguna de las dos va en `body.salidas`, y cada salida recibe un `PATCH`
  con cuerpo `{ estado: "hecha", hecha_en: "2026-12-15T13:00:00.000Z", id_externo: "501" }`
  · **Respuesta:** issue.md §Respuestas RF-44 · P1 (la app manda el CRM con su adaptador)
  · **Verifica:** `src/lib/salidas.test.ts` › «C9 · reintenta lo que HubSpot no recibió, también el paso 2 de un lead ya sincronizado»
- **C10** · Dado la fila `…04` (sincronizado `false`, `intentos: 1`) y `crm.upsertContacto` que rechaza con
  `Error("HubSpot respondió 503")` · Cuando se llama `manejarPendientesSalidas` · Entonces la respuesta es 200, hay un
  `PATCH` con `intentos=eq.1` en la URL y cuerpo `{ intentos: 2, error: "HubSpot respondió 503" }` (sin `estado`), y
  `logger.error` recibe un JSON con `evento: "salida_fallida"`, `destino: "crm"` e `id: "…04"`; ningún texto pasado al
  logger contiene `cliente.prueba@ejemplo.cl`
  · **Respuesta:** issue.md §Respuestas RF-44 · P1
  · **Verifica:** `src/lib/salidas.test.ts` › «C10 · un fallo del CRM suma un intento y no bloquea la pasada»
- **C11** · Dado `crm: null` (`CRM_PROVEEDOR = ninguno`) y las filas `…03` de C8 y `…04` de C9 · Cuando se llama
  `manejarPendientesSalidas` · Entonces `…03` recibe el `PATCH` a `hecha` de C8, `…04` no recibe ningún `PATCH` y
  `body.salidas` no trae ninguna de las dos
  · **Respuesta:** issue.md §Respuestas RF-44 · P1 (sin el CRM de la app, nadie más lo manda)
  · **Verifica:** `src/lib/salidas.test.ts` › «C11 · con el CRM en ninguno no se manda nada al CRM»
- **C12** · Dado la fila `…04` con `intentos: 4` y `crm.upsertContacto` que rechaza · Cuando se llama
  `manejarPendientesSalidas` · Entonces el `PATCH` lleva `intentos=eq.4` en la URL y su cuerpo tiene `intentos: 5`,
  `estado: "fallida"` y un `error` no vacío; y por C4 y C8 ninguna lectura pide filas con 5 intentos o más
  · **Verifica:** `src/lib/salidas.test.ts` › «C12 · no entrega más de 5 intentos: el quinto la deja fallida»
- **C13** · Dado Supabase que responde 503 a la lectura de pendientes `correo` y `social` · Cuando se llama
  `manejarPendientesSalidas` con firma válida · Entonces hace exactamente 2 `GET` a esa URL (1 reintento), responde
  `{ status: 502, body: { ok: false } }` y `logger.error` recibe un JSON con `evento: "salidas_supabase_fallido"` y
  `status: 503`
  · **Verifica:** `src/lib/salidas.test.ts` › «C13 · Supabase caído responde 502 tras un reintento»

Hecha (confirmación de n8n)
- **C14** · Dado firma válida y los cuerpos `no-json`, `{}`, `{ "id": 7 }` y `{ "id": "…01", "error": 5 }` · Cuando se
  llama `manejarHechaSalida` · Entonces cada uno responde `{ status: 400, body: { ok: false } }` y no hace ningún `PATCH`
  · **Verifica:** `src/lib/salidas-rutas.test.ts` › «C14 · cuerpo inválido responde 400»
- **C15** · Dado `{ "id": "…01", "idExterno": "<msg-1@brevo>" }` y Supabase que lee esa salida (un `GET` con
  `id=eq.…01`) como `{ id: "…01", estado: "pendiente", intentos: 0 }` · Cuando se llama `manejarHechaSalida` · Entonces
  hace un `PATCH` a `/rest/v1/salidas` con `id=eq.…01` y `estado=eq.pendiente` en la URL y cuerpo `{ estado: "hecha",
  hecha_en: "2026-12-15T13:00:00.000Z", id_externo: "<msg-1@brevo>" }`, y responde `{ status: 200, body: { ok: true } }`
  · **Verifica:** `src/lib/salidas-rutas.test.ts` › «C15 · marca hecha con su id externo»
- **C16** · Dado `{ "id": "…02", "error": "Meta respondió 400" }` y la salida leída como `{ estado: "pendiente",
  intentos: 2 }` · Cuando se llama `manejarHechaSalida` · Entonces el `PATCH` lleva `intentos=eq.2` en la URL y cuerpo
  `{ intentos: 3, error: "Meta respondió 400" }`, y responde 200 `{ ok: true }`; leída con `intentos: 4`, el cuerpo es
  `{ intentos: 5, error: "Meta respondió 400", estado: "fallida" }`
  · **Verifica:** `src/lib/salidas-rutas.test.ts` › «C16 · un error suma un intento»
- **C17** · Dado la salida leída como `{ estado: "hecha", intentos: 0 }` · Cuando se llama `manejarHechaSalida` con
  `{ id }`, con `{ id, idExterno }` y con `{ id, error }` · Entonces las tres responden 200 `{ ok: true }` sin ningún
  `PATCH`; y Dado que Supabase responde `[]` a la lectura · Entonces responde `{ status: 404, body: { ok: false } }`
  · **Verifica:** `src/lib/salidas-rutas.test.ts` › «C17 · idempotente: una salida ya resuelta no cambia, y un id inexistente es 404»

Alta idempotente y columna
- **C18** · Dado `{ destino: "correo", tipo: "aviso_cita", clave: "aviso_cita:prospecto:ev-1", carga: { destinatario:
  "cliente.prueba@ejemplo.cl" }, leadId: "…09" }` · Cuando se llama `encolarSalida` dos veces · Entonces cada llamada es
  un `POST` a `https://abcdefghijklmnopqrst.supabase.co/rest/v1/salidas?on_conflict=clave` con `Prefer` que contiene
  `resolution=ignore-duplicates` y cuerpo `{ destino, tipo, clave, carga, lead_id: "…09" }` (sin `estado` ni
  `intentos`: los pone la base); con Supabase en 503 resuelve `{ ok: false, … }` tras 2 intentos y nunca lanza
  · **Verifica:** `src/lib/salidas.test.ts` › «C18 · idempotente por clave»
- **C19** · Dado `supabase/migrations/20261214120000_embudo_escritura.sql` · Cuando la prueba lee su texto · Entonces el
  bloque `create table if not exists public.salidas (…)` contiene la línea de la columna `id_externo text`
  · **Verifica:** `src/lib/salidas.test.ts` › «C19 · la tabla salidas guarda el id externo»

Workflow `embudo-salidas` (n8n)
- **C20** · Dado `n8n/workflows/pruebas/embudo-salidas.json` · Cuando la prueba lo parsea · Entonces `name` es
  `embudo-salidas`, el nodo `n8n-nodes-base.scheduleTrigger` tiene `parameters.rule` igual a `{ interval: [{ field:
  "minutes", minutesInterval: 10 }] }`, el bloque entre `// <bloque-puro salidas>` y `// </bloque-puro>` del nodo
  `n8n-nodes-base.code` es idéntico al de `n8n/codigo/salidas.mjs`, y el código completo del nodo compila como
  `new AsyncFunction("$env", "require", codigo)`
  · **Verifica:** `src/lib/salidas-n8n.test.ts` › «C20 · copia idéntica del JSON, cada 10 minutos»
- **C21** · Dado el código del nodo Code · Cuando la prueba lo lee · Entonces contiene `"/api/salidas/pendientes"`,
  `"/api/salidas/hecha"`, `"X-Iapro-Firma"`, `$env.APP_URL` y `$env.N8N_HMAC_SECRET`; y una firma de `firmar(crypto,
  cuerpo, secreto, ahoraMs)` sobre `""` y sobre `{"id":"…01","idExterno":"x"}` la acepta `verificarFirma` de
  `src/lib/firma.ts`
  · **Verifica:** `src/lib/salidas-n8n.test.ts` › «C21 · pide y confirma en la app firmando»
- **C22** · Dado el texto del JSON y el código del nodo · Cuando la prueba los busca · Entonces el código contiene
  `$env.BREVO_API_KEY` y `$env.META_PAGE_TOKEN`; el JSON no contiene `"credentials"`, `n8n-nodes-base.if`,
  `n8n-nodes-base.switch`, `HUBSPOT_TOKEN`, `hubapi`, `up.railway.app`, `iapro.cl/` ni `xkeysib-`
  · **Respuesta:** issue.md §Respuestas RF-44 · P1 (el token de HubSpot no sale del servidor)
  · **Verifica:** `src/lib/salidas-n8n.test.ts` › «C22 · sin secretos, sin HubSpot y sin ningún IF de negocio»
- **C23** · Dado la salida `correo` armada de C5 · Cuando se llama `mensajeBrevoSalida(salida, "hola@correo-prueba.cl",
  "contacto@correo-prueba.cl")` · Entonces devuelve exactamente `{ sender: { name: "iapro", email:
  "hola@correo-prueba.cl" }, to: [{ email: "cliente.prueba@ejemplo.cl", name: "Cliente" }], replyTo: { email:
  "contacto@correo-prueba.cl" }, subject: "Asunto de prueba", htmlContent: "<p>Hola</p>", textContent: "Hola", headers:
  { "List-Unsubscribe": "<https://sitio-prueba.cl/baja?t=x>" }, tags: ["aviso-cita-prospecto"] }`; con `nombre: ""`,
  `to` es `[{ email: "cliente.prueba@ejemplo.cl" }]`; sin el tercer argumento, `replyTo` es el remitente; y el código
  del nodo contiene `mensajeBrevoSalida(salida, $env.EMAIL_REMITENTE_MARKETING, $env.EMAIL_REMITENTE)`
  · **Respuesta:** issue.md §Respuestas RF-43 · P3 (el envío real lo hace n8n)
  · **Verifica:** `src/lib/salidas-n8n.test.ts` › «C23 · arma el mensaje de Brevo tal como lo mandó la app»
- **C24** · Dado salidas `social` armadas como en C6 · Cuando se llama `peticionMeta(salida)` · Entonces con `tipo:
  "respuesta_comentario"` y `red: "instagram"` devuelve `{ ruta: "/17900000000000001/replies", cuerpo: { message: "Te
  dejo el enlace" } }`; con `red: "facebook"`, `{ ruta: "/17900000000000001/comments", cuerpo: { message: "Te dejo el
  enlace" } }`; y con `tipo: "dm"`, `{ ruta: "/me/messages", cuerpo: { recipient: { id: "17900000000000001" },
  messaging_type: "RESPONSE", message: { text: "Te dejo el enlace" } } }`
  · **Respuesta:** issue.md §Respuestas RF-43 · P3
  · **Verifica:** `src/lib/salidas-n8n.test.ts` › «C24 · arma la petición a la API Graph sin decidir nada»

Salidas de negocio en espera
- **C25** · Dado un `crm` simulado y Supabase simulado que responde a cada `GET` a `/rest/v1/salidas` con las filas
  `{ id: "…05", destino: "crm", tipo: "negocio", estado: "pendiente", intentos: 0, carga: { etapa: "demo_agendada" } }`
  y `{ id: "…06", destino: "crm", tipo: "mover_negocio", estado: "pendiente", intentos: 0, carga: { etapa: "cliente" } }`
  solo si la URL no contiene `destino=in.(correo,social)` ni `tipo=eq.upsert_contacto` (y con `[]` si contiene alguno de
  los dos) · Cuando se llama `manejarPendientesSalidas` · Entonces responde `{ status: 200, body: { salidas: [] } }`,
  `crm.upsertContacto` no se llama y ninguna llamada a `fetch` es un `PATCH` cuya URL contiene `id=eq.…05` o `id=eq.…06`
  · **Respuesta:** issue.md §Respuestas RF-44 · P2 (esperan pendientes hasta la tanda C)
  · **Verifica:** `src/lib/salidas.test.ts` › «C25 · las salidas de negocio esperan pendientes sin sumar intentos»

## 6. Riesgos y supuestos
- **Riesgo de datos:** las rutas escriben en `salidas` de Supabase de producción cuando n8n las llame (marcar `hecha`
  o `fallida` no se deshace solo), y la pasada `crm` escribe contactos en HubSpot (portal 52065410, sin portal de
  pruebas) a través del adaptador de RF-43, con el `HUBSPOT_TOKEN` del servidor. En esta tanda nada corre contra
  producción: la migración se aplica y el workflow se activa en la última tanda, en el PC de Sergio (diseño §17). Las
  pruebas usan `fetch` y `ProveedorCrm` simulados (skill `plataforma-datos` §Nunca).
- **Riesgo de seguridad:** dos rutas nuevas que reciben llamadas de n8n: firma sobre el cuerpo crudo antes de leerlo,
  zod, 503 sin secreto, sin detalles internos en la respuesta. Ningún token de Brevo ni de Meta entra a la app; el
  token de HubSpot no sale de la app (Respuesta RF-44 · P1; RNF-02; diseño §15; C22). El email nunca va en una URL de
  Supabase ni en un log (C4, C10).
- **Nivel esperado: `alto`.** Lo suben `supabase/migrations/**` por C19 (skill `plataforma-datos`) y el juicio de
  `plataforma-automatizacion` («un cambio que el gate no puede verificar en n8n → alto») por `embudo-salidas.json`;
  `src/app/api/**` ya lo pone en medio. La tanda ya es alta por el bloque 1. Nunca auto-merge.
- **Riesgo operativo:** una pasada puede llamar al CRM hasta 50 veces con los reintentos del adaptador; si n8n corta
  la espera, la salida queda `pendiente` y se reintenta en la pasada siguiente (no se pierde; repetir el upsert por
  email no duplica el contacto). Si el reloj de la app va atrasado respecto de la base, una salida ya sincronizada
  puede reenviarse una vez (S2): mismo upsert, sin daño. Las salidas `negocio` que encole la tanda B se acumulan
  `pendiente` hasta la tanda C (C25): no cuentan intentos ni llegan a `fallida`.
- **Choques reportados** (no bloquean; gana lo innegociable y la respuesta de Sergio):
  - La letra de la Spec RF-44 («`crm`: cuerpo listo para la API» dentro de lo que devuelve `pendientes`) y la skill
    `plataforma-automatizacion` §Estado de hoy («ejecuta por destino (`crm` HubSpot, …)»), igual que el plan de tandas
    (línea 80, «destinos `crm` y `correo`»), ponen a n8n mandando el CRM. Chocan con `CLAUDE.md` Innegociable 2, RNF-02,
    la skill `plataforma-datos` §Token y la Respuesta RF-44 · P1, que dejan `HUBSPOT_TOKEN` solo en la app: esta spec
    sigue la respuesta. Alinear el texto de la Spec y de la skill es trabajo de `<responsable>` fuera de esta tarea.
- **S1** · (Ya no es supuesto: Respuesta RF-44 · P1 e INT-1 · P1.) Las salidas `crm` las manda la app, dentro de la
  pasada de `pendientes`, con el `ProveedorCrm` de RF-43; no se entregan a n8n. RNF-08 y `01-spec-RN-15.md` C8 impiden
  además que `salidas.ts` arme el cuerpo de HubSpot: lo arma el adaptador.
- **S2** · «Nace hecha» se aplica en la pasada, antes de la primera entrega: una salida `upsert_contacto` queda `hecha`
  sin llamar al CRM solo si su lead tiene `hubspot_sincronizado = true` **y** `hubspot_intento_en >= creado_en` de la
  salida (HubSpot recibió el cambio que la creó). Con el valor de un paso anterior se reintenta (C9). Fuentes: Spec
  RF-44 y RF-30, issue §Notas, `01-spec-RN-16.md` §6 y `01-spec-RF-42.md` C13 (el trigger crea la salida antes de
  llamar a HubSpot y la marca `hubspot_*` no encola: la regla no puede ir al nacer la fila).
- **S3** · Al quinto intento fallido la salida pasa a `fallida` (diseño §4.2 trae el estado; RF-44 deja de entregarla
  con 5 intentos). Una carga incompleta cuenta como intento fallido (C7).
- **S4** · La carga de cada destino la deja ya armada quien encola (los adaptadores de correo y redes de las tandas B,
  C y E, que «solo arman la salida para la cola»: Respuesta RF-43 · P3): `correo` = `{ destinatario, nombre?, asunto,
  html, texto, cabeceras?, etiqueta? }` (los campos de `CorreoArmado` de RF-43 más nombre y etiqueta) y `social` =
  `{ red, id, texto }` (Spec RF-44: «destinatario, asunto, HTML, texto y cabeceras de baja» y «red, id y texto»).
  `salidas.ts` solo valida y filtra esas claves. `etiqueta` se vuelve la etiqueta de Brevo, como hoy `s1-e3` o
  `recordatorio-1h`; si falta, va el `tipo`. `objetivo` es el id del comentario (respuesta) o del usuario (`dm`).
- **S5** · `salidas.id` es `uuid` como `leads.id`; si la migración de RF-42 lo define `bigint`, el esquema zod de
  `hecha` y los valores de las pruebas siguen a la migración. La lectura `crm` pide el lead embebido (`leads(…)`) con
  las columnas que `upsertContacto` usa, lo que exige la llave `salidas.lead_id → leads.id` de RF-42.
- **S6** · Ni el diseño §4.2 ni `01-spec-RF-42.md` C10 traen columna para el `idExterno` que recibe `hecha` (RF-44): se
  agrega `salidas.id_externo text` (C19), sin `not null` ni llave única. Si al construir este bloque la migración (o la
  spec de RF-42 rehecha en esta ronda) ya la trae, C19 pasa sin tocarla.
- **S7** · Las rutas de la API Graph de C24 (`/{id}/replies` en Instagram, `/{id}/comments` en Facebook, `/me/messages`
  con el token de página para el mensaje directo) son las de la documentación pública de Meta; la versión de la API y
  el host los pone el nodo Code. Las respuestas rápidas del mensaje directo llegan con RF-59 (tanda E).
- **S8** · El reparto por destino va dentro del nodo Code con una tabla `destino → función`, no con un nodo `Switch`
  (`01-spec-RN-15.md` S2); el código del nodo no nombra ningún campo de negocio de `01-spec-RN-15.md` C5 (`oferta`,
  `rol`, `plazo`, `interes`…). Una salida con un destino sin transporte se confirma con `error`.
- **S9** · El redactor no tiene terminal en esta etapa: rutas y nombres de §4 se comprobaron con Glob y Grep; ningún
  criterio usa `git diff`.

## 7. Preguntas abiertas
- Ninguna. Las dos de la fase specs (P1 quién manda el CRM y P2 las salidas de negocio) las contestó Sergio en el issue
  y están aplicadas en C4, C8 a C11, C22 y C25.

## 8. Fuera de la Spec
- Nada del issue queda fuera: pide RF-44 tal como la enuncia la Spec §6.3. El «horario hábil solo para correo de
  marketing» del diseño §6 no está en RF-44: lo trae la secuencia SE (Spec RF-53, diseño §12.7) cuando encole sus correos.

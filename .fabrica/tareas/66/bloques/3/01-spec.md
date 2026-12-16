# Spec · bloque 3/4 · cola de salida, rutas firmadas y workflow embudo-salidas (tarea 66)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-44 · C1». -->

- **Bloque:** 3/4 · **RF:** RF-44, RN-15, RN-16 · **Base:** no

---

<!-- 01-spec-RF-44.md -->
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

---

<!-- 01-spec-RN-15.md -->
# Spec · tarea 66 · RN-15 · la app decide, n8n transporta y cada herramienta se cambia por su adaptador

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #66 (tanda A, bloque 3 «cola de salida, rutas firmadas y workflow embudo-salidas», junto a RF-44 y RN-16) · **Respuestas:** issue.md §Respuestas (RN-15 · P1, RF-43 · P3, RF-44 · P1)

## 1. Objetivo
Dejar una prueba guardiana que impida que una regla de negocio se cuele en n8n o que una pieza del embudo hable
directo con una herramienta reemplazable (HubSpot, Brevo, Meta, Calendly) sin pasar por su adaptador. No cambia
nada que vea la persona: protege a Sergio de que mañana cambiar de CRM o de correo obligue a reescribir el embudo.

## 2. Contexto (fuentes)
- **Spec RN-15** (§6.3): toda decisión del embudo se calcula en la app a partir de Supabase; HubSpot, Calendly, Brevo,
  Meta, LinkedIn y n8n son reemplazables: cambiar uno toca solo su adaptador y su variable; ningún workflow de n8n
  contiene una condición de negocio. Criterio de la Spec: revisión del diff por el revisor de código, y los JSON de
  `n8n/workflows/pruebas/` sin nodos `IF` ni `Switch` salvo el de «hay filas o no». Sin ⚠ en el mapa.
- **Spec §6.1**, fila «El cerebro es Supabase»: qué es una decisión (quién califica, qué correo toca, qué respuesta se
  manda, en qué etapa está la venta) y «n8n nunca decide: transporta».
- **Spec RNF-08** (§4, apoyo; no es requisito de esta tanda): cambiar de herramienta no toca `src/lib/embudo*`,
  `salidas.ts`, `correos/` ni `social.ts`; `api.hubapi.com` solo en `hubspot.ts` y `hubspot-crm.ts`.
- **Spec RF-42** (columnas de `leads` con que la app decide: `oferta`, `etapa_venta`, `operaciones_mes`, `mutuarias`,
  `correo_*`, `interes`), **RN-17** (`rol`, `operaciones`, `mutuarias`, `plazo`), **§2.1.1** (`iapro_calificacion`,
  `iapro_paso_embudo`, `iapro_tamano_empresa`, `iapro_proceso_principal`, `iapro_consentimiento_marketing`) y **RN-04**
  (`lifecyclestage`): de ahí sale la lista de nombres de campo de negocio de C5.
- **Spec RF-43** (adaptadores en `src/lib/proveedores/`, variables `CRM_PROVEEDOR`, `CORREO_PROVEEDOR`,
  `SOCIAL_PROVEEDOR`, `AGENDA_PROVEEDOR`) y **RF-44** (`salidas.ts`, rutas `src/app/api/salidas/`, workflow
  `embudo-salidas` con `BREVO_API_KEY` y `META_PAGE_TOKEN` solo en n8n; §6.2 para la carpeta de las rutas).
- **Respuestas de Sergio** (issue.md §Respuestas), que mandan sobre la spec anterior:
  - RN-15 · P1: RN-15 se lee «en la app»; cambiar de herramienta de correo o redes puede tocar también su workflow de
    n8n → la guardia no vigila los hosts de correo y redes dentro de `n8n/` (C11).
  - RF-43 · P3: los adaptadores de correo y redes de la app solo arman la salida para la cola; el envío real lo hace
    n8n con sus credenciales → `api.brevo.com` y `graph.facebook.com` no aparecen en el código de `src/` (C9).
  - RF-44 · P1: las salidas al CRM las manda la app con su `HUBSPOT_TOKEN`, que no sale del servidor → el host y el
    token de HubSpot no aparecen en `n8n/` (C10).
- Diseño (supuesto que el issue manda usar): `docs/embudo-escritura/01-diseno-construccion.md` §2 punto 1 («La app
  decide, Supabase recuerda, n8n transporta»), §3 (rutas de cada pieza), §5 (cambiar de herramienta = adaptador +
  variable) y §6 (workflow `embudo-salidas` por destino, sin `IF` de negocio).
- Skills de proyecto: `plataforma-automatizacion` §Reglas («El orquestador transporta, no decide»; workflow en
  `n8n/workflows/pruebas/` con su prueba `src/lib/*n8n*.test.ts`), `plataforma-datos` §Token (`HUBSPOT_TOKEN` solo en
  el servidor), `CLAUDE.md` Innegociable 5 («n8n nunca decide»), `stack-app` §Tests (vitest co-ubicado en `src/lib/`).
- Patrón existente: `src/lib/recordatorios-n8n.test.ts` (lee el JSON del workflow con `readFileSync` y ya afirma
  `not.toContain("n8n-nodes-base.if")` para ese archivo).
- Specs hermanas leídas: `01-spec-RF-44.md` (crea `embudo-salidas.json`, `n8n/codigo/salidas.mjs`, `salidas.ts` y las
  dos rutas; S1 y S8: la pasada `crm` la hace la app con el `ProveedorCrm` inyectado y el reparto por destino va en el
  nodo Code) y `01-spec-RF-43.md` (`src/lib/proveedores/`: `elegir.ts`, `hubspot-crm.ts`, interfaces; `api.hubapi.com`
  solo en `hubspot.ts` y `proveedores/hubspot-crm.ts`). Ninguna otra spec deja algo a esta (Grep `→ #66` fuera de la
  carpeta 66: sin resultados). Sin adjuntos.

## 3. Alcance
**SÍ**
- Una prueba guardiana que recorre **todos** los `*.json` de `n8n/workflows/pruebas/` (incluido `embudo-salidas.json`
  de RF-44) y falla si alguno tiene un nodo `n8n-nodes-base.switch`, `n8n-nodes-base.filter` o
  `n8n-nodes-base.if`, salvo un único `if` por workflow que solo pregunta «hay filas o no» (S1).
- La misma prueba falla si el texto de un workflow de esa carpeta o de un `n8n/codigo/*.mjs` nombra un campo con que
  la app decide (lista cerrada de C5).
- La misma prueba falla si un archivo de código de `src/` fuera de `src/lib/proveedores/` importa un adaptador
  concreto (`hubspot-crm`, `brevo-correo`, `meta-social`, `calendly-agenda`) o nombra las variables de elección
  (`CRM_PROVEEDOR`, `CORREO_PROVEEDOR`, `SOCIAL_PROVEEDOR`, `AGENDA_PROVEEDOR`).
- La misma prueba falla si `src/lib/salidas.ts` o las dos rutas de `src/app/api/salidas/` importan `hubspot.ts` o un
  adaptador concreto, o nombran el host de una herramienta.
- La misma prueba falla si `api.hubapi.com` aparece en código de `src/` fuera de `src/lib/hubspot.ts` y
  `src/lib/proveedores/`, o si `api.brevo.com` o `graph.facebook.com` aparecen en cualquier código de `src/`
  (Respuesta RF-43 · P3).
- La misma prueba falla si un archivo de `n8n/workflows/pruebas/` o de `n8n/codigo/` nombra `api.hubapi.com` o
  `HUBSPOT_TOKEN`: el CRM lo maneja la app (Respuesta RF-44 · P1).
- Los hosts de correo y redes dentro de `n8n/` no son violación: ahí vive el transporte (Respuesta RN-15 · P1).
- Cada verificación se comprueba también contra un caso inventado en memoria que la viola (la guardia no pasa en
  vacío).

**NO**
- Crear el workflow `n8n/workflows/pruebas/embudo-salidas.json`, `n8n/codigo/salidas.mjs`, `src/lib/salidas.ts` ni
  las rutas `src/app/api/salidas/{pendientes,hecha}/route.ts`: los construye RF-44 en este mismo bloque 3
  (→ #66 · RF-44 · Spec §6.3). Esta spec solo los vigila.
- Crear `src/lib/proveedores/`, sus interfaces, `elegirProveedor`, `crearProveedorCrm` ni la batería
  `contrato.test-kit.ts` (→ #66 · RF-43 · Spec §6.3, bloque 2).
- Cambiar los workflows existentes (`embudo-recordatorios.json`, `embudo-email-envios.json`,
  `supabase-despierto.json`) ni `n8n/codigo/recordatorios.mjs` o `email-envios.mjs`: hoy ya cumplen (S5).
- Cambiar `src/lib/hubspot.ts`, `src/lib/registroLead.ts` ni las rutas de §2.4 y §2.6 que hoy llaman directo a
  HubSpot: la llamada directa de RF-15 se mantiene (Spec RF-44).
- Vigilar hosts de Brevo o de Meta dentro de `n8n/` (Respuesta RN-15 · P1).
- Mover el estado de la secuencia S1 de HubSpot a Supabase (Spec TBD-20, otra tanda).
- Un módulo nuevo de producción para la guardia: las ayudas viven dentro del archivo de prueba, como en
  `src/lib/recordatorios-n8n.test.ts`.
- Dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/n8n-sin-negocio.test.ts` | crear | prueba guardiana de RN-15: C1 a C11 (ayudas puras dentro del archivo, lectura con `readFileSync`/`readdirSync`, sin red) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/66/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio** (solo lo propio de esta tarea). «Código de `src/`» = cada archivo `*.ts` y `*.tsx` bajo `src/` que no
termina en `.test.ts` ni en `.test.tsx`. No hay pantalla ni mutación: no aplican mensaje canónico ni feedback de
progreso; el «camino de error» de una guardia es marcar la violación (C3, C4, C6, C7, C9, C10).
- **C1** · Dado la carpeta `n8n/workflows/pruebas/` tras el bloque 3 · Cuando la prueba lista sus archivos `*.json`
  con `readdirSync` · Entonces la lista contiene al menos `embudo-email-envios.json`, `embudo-recordatorios.json`,
  `embudo-salidas.json` y `supabase-despierto.json`, y cada uno se parsea como JSON con un arreglo `nodes`
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C1 · recorre todos los workflows de n8n/workflows/pruebas, incluido embudo-salidas»
- **C2** · Dado cada workflow de C1 · Cuando la prueba busca nodos de decisión · Entonces ningún nodo tiene `type`
  `n8n-nodes-base.switch` ni `n8n-nodes-base.filter`, y los de `type` `n8n-nodes-base.if` son a lo más uno por
  workflow y ese uno cumple S1 (exactamente una condición en `parameters.conditions.conditions`, con
  `operator.type = "array"` y `operator.operation` igual a `"empty"` o `"notEmpty"`)
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C2 · ningún workflow tiene IF, Switch ni Filter salvo el de hay filas o no»
- **C3** · Dado un workflow inventado en memoria con un nodo `{ name: "Por calificación", type: "n8n-nodes-base.switch" }`,
  otro con un `n8n-nodes-base.if` cuya única condición es `{ leftValue: "={{ $json.etapa }}", operator: { type: "string", operation: "equals" } }`
  y otro con un `n8n-nodes-base.filter` · Cuando se les aplica la verificación de C2 · Entonces cada uno queda
  marcado como violación con el `name` de su nodo
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C3 · la guardia marca un Switch, un IF de negocio y un Filter»
- **C4** · Dado un workflow inventado con un único `n8n-nodes-base.if` cuya única condición es
  `{ leftValue: "={{ $json.salidas }}", operator: { type: "array", operation: "notEmpty" } }` · Cuando se le aplica la
  verificación de C2 · Entonces no hay violación; y Dado el mismo workflow con dos nodos `if` así · Entonces sí la hay
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C4 · el IF de hay filas o no se admite una sola vez»
- **C5** · Dado el texto crudo de cada `*.json` de `n8n/workflows/pruebas/` y de cada `n8n/codigo/*.mjs` · Cuando la
  prueba lo busca con la expresión sin distinguir mayúsculas
  `(^|[^a-z])(calificacion|etapa_venta|oferta|rol|tamano_empresa|proceso_principal|plazo|operaciones_mes|mutuarias|paso_embudo|correo_secuencia|correo_paso|correo_estado|email_secuencia|email_paso|email_estado|interes|lifecyclestage|consentimiento_marketing)([^a-z]|$)`
  · Entonces no hay ninguna coincidencia en ningún archivo (hoy, medido con Grep sobre `n8n/`: «No matches found»)
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C5 · ningún workflow ni código de n8n nombra un campo con que la app decide»
- **C6** · Dado el texto inventado `if (s.etapa_venta === "cliente") return [];` y el texto `const tag = "recordatorio-24h";`
  · Cuando se les aplica la expresión de C5 · Entonces el primero coincide y el segundo no
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C6 · la búsqueda de campos de negocio detecta una condición en código»
- **C7** · Dado cada archivo de código de `src/` que no está bajo `src/lib/proveedores/` · Cuando la prueba busca
  imports (estáticos `from "…"` y dinámicos `import("…")`) · Entonces ninguno importa una ruta que termine en
  `proveedores/hubspot-crm`, `proveedores/brevo-correo`, `proveedores/meta-social` o `proveedores/calendly-agenda`, y
  ninguno contiene los textos `CRM_PROVEEDOR`, `CORREO_PROVEEDOR`, `SOCIAL_PROVEEDOR` ni `AGENDA_PROVEEDOR`; y Dado el
  texto inventado `import { crearHubspotCrm } from "@/lib/proveedores/hubspot-crm";` · Entonces la misma búsqueda lo
  marca
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C7 · fuera de proveedores nadie importa un adaptador concreto ni lee su variable»
- **C8** · Dado `src/lib/salidas.ts`, `src/app/api/salidas/pendientes/route.ts` y `src/app/api/salidas/hecha/route.ts`
  · Cuando la prueba los lee · Entonces los tres existen, ninguno importa una ruta que termine en `/hubspot` ni un
  adaptador concreto de C7, y ninguno contiene `api.hubapi.com`, `api.brevo.com` ni `graph.facebook.com`
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C8 · la cola de salida no habla directo con ninguna herramienta»
- **C9** · Dado cada archivo de código de `src/` · Cuando la prueba busca los hosts · Entonces `api.hubapi.com`
  aparece solo en `src/lib/hubspot.ts` o bajo `src/lib/proveedores/`, y `api.brevo.com` y `graph.facebook.com` no
  aparecen en ninguno, tampoco bajo `src/lib/proveedores/` (hoy, medido con Grep sobre `src/`: el único archivo que no
  es prueba con alguno de los tres es `src/lib/hubspot.ts`); y Dado el texto inventado
  `await fetch("https://graph.facebook.com/v21.0/me/messages", init);` atribuido a la ruta
  `src/lib/proveedores/meta-social.ts` · Entonces la misma búsqueda lo marca
  · **Respuesta:** issue.md §Respuestas RF-43 · P3
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C9 · el host de HubSpot vive solo en su adaptador y los de correo y redes no están en la app»
- **C10** · Dado el texto crudo de cada archivo de `n8n/workflows/pruebas/` y de `n8n/codigo/` · Cuando la prueba busca
  `api.hubapi.com` y `HUBSPOT_TOKEN` · Entonces no aparecen en ninguno (hoy, medido con Grep sobre `n8n/`: ninguno de
  los dos); y Dado el texto inventado `const r = await fetch("https://api.hubapi.com/crm/v3/objects/deals", { headers:
  { Authorization: "Bearer " + $env.HUBSPOT_TOKEN } });` · Entonces la misma búsqueda lo marca
  · **Respuesta:** issue.md §Respuestas RF-44 · P1
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C10 · n8n no habla con el CRM: lo hace la app con su token»
- **C11** · Dado el texto inventado `await fetch("https://api.brevo.com/v3/smtp/email", { headers: { "api-key":
  $env.BREVO_API_KEY } });` y el archivo real `n8n/workflows/pruebas/embudo-email-envios.json` (que hoy contiene
  `api.brevo.com`) · Cuando se les aplican las búsquedas de C5 y C10 · Entonces ninguna los marca, y ese archivo pasa
  también la verificación de C2
  · **Respuesta:** issue.md §Respuestas RN-15 · P1
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C11 · el transporte de correo y redes en n8n no es violación»

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. La prueba solo lee archivos del repo; no escribe en Supabase, HubSpot ni n8n, y no
  usa red ni secretos (los textos inventados nombran variables, nunca valores).
- **Riesgo de seguridad:** ninguno propio. La guardia ayuda al revisor de seguridad: un host de herramienta fuera de
  su adaptador, o el token de HubSpot en n8n, queda a la vista.
- **Nivel esperado:** para esta RN sola, `bajo` (un archivo `*.test.ts` en `src/lib/`). La tanda completa sale `alto`
  por `supabase/migrations/**` del bloque 1 (skill `plataforma-datos`) y al menos `medio` por `src/app/api/**` del
  bloque 3 (RF-44); el juicio de `plataforma-automatizacion` sube a `alto` lo que el gate no verifica en n8n (el
  workflow `embudo-salidas` no se activa en esta tanda: lo activa Sergio en la última, skill
  `plataforma-automatizacion` §Reglas).
- **Rojo esperado:** C1 y C8 fallan hasta que RF-44 cree `embudo-salidas.json`, `salidas.ts` y las dos rutas en este
  mismo bloque; C2 a C7 y C9 a C11 pasan de entrada (son guardias: el código de hoy ya cumple, S5). El probador lo
  anota así.
- **Aviso a los bloques 2 y 3:** con C9, ningún adaptador de `src/lib/proveedores/` (p. ej. un futuro
  `brevo-correo.ts` o `meta-social.ts`) puede llamar a Brevo o a Meta: solo arma la salida (Respuesta RF-43 · P3). Con
  C10, `embudo-salidas.json` y `n8n/codigo/salidas.mjs` no traen nada de HubSpot (coincide con `01-spec-RF-44.md` C22).
- **S1** · «Hay filas o no» = un nodo `n8n-nodes-base.if` con una sola condición de tipo `array` y operación `empty`
  o `notEmpty` (formato de condiciones del nodo IF v2 de n8n). Fuente: Spec RN-15 («salvo el de "hay filas o no"»);
  el formato del nodo, del propio n8n. Hoy ningún workflow usa un IF: los tres resuelven «hay filas o no» dentro del
  nodo Code.
- **S2** · Repartir por `destino` (`correo`, `social`) es transporte, no negocio (Spec RF-44 «armadas por destino»),
  pero por el criterio de RN-15 no puede ser un nodo `Switch`: el reparto va dentro del nodo Code de `embudo-salidas`
  (`n8n/codigo/salidas.mjs`), como ya fija `01-spec-RF-44.md` S8.
- **S3** · El «horario hábil solo para correo de marketing» del diseño §6 lo decide la app (que
  `POST /api/salidas/pendientes` no entregue esos correos fuera de horario), no n8n: si lo decidiera el workflow sería
  una condición de negocio (RN-15). Esta guardia no lo mide (no hay un nombre de campo que lo delate) y queda para el
  revisor de código, como dice el criterio de la Spec.
- **S4** · Las salidas `crm` las ejecuta la app dentro de la pasada de `pendientes` con el `ProveedorCrm` que la ruta
  obtiene de `crearProveedorCrm(process.env)` (`src/lib/proveedores/elegir.ts`) y que `salidas.ts` recibe inyectado
  (Respuesta RF-44 · P1; `01-spec-RF-44.md` §4 y S1). Por eso C8 no impide que la ruta importe `proveedores/elegir`:
  impide solo `hubspot.ts` y los adaptadores concretos.
- **S5** · Medido el 15-dic-2026 con Grep sobre el repo: 0 nodos `n8n-nodes-base.(if|switch|filter)` en `n8n/`; 0
  coincidencias de la expresión de C5 en `n8n/`; 0 apariciones de `api.hubapi.com` o `HUBSPOT_TOKEN` en `n8n/`;
  `api.brevo.com` en `n8n/` en `embudo-email-envios.json`, `embudo-recordatorios.json` y `supabase-despierto.json`
  (transporte, admitido por C11); 0 apariciones de `CRM_PROVEEDOR`, `CORREO_PROVEEDOR`, `SOCIAL_PROVEEDOR`,
  `AGENDA_PROVEEDOR` o `proveedores/` en `src/`; en `src/`, `api.hubapi.com` solo en `src/lib/hubspot.ts` entre los
  archivos que no son prueba, y `api.brevo.com` y `graph.facebook.com` en ninguno.
- **S6** · La primera mitad de RN-15 («toda decisión se calcula en la app a partir de Supabase») no tiene una señal
  mecánica completa: C2 a C11 cubren lo medible y lo demás es la «revisión del diff por el revisor de código» que la
  Spec pone como criterio.

## 7. Preguntas abiertas
- Ninguna. La P1 de la spec anterior (alcance de RN-15 frente a las credenciales de n8n) la respondió Sergio
  (issue.md §Respuestas RN-15 · P1) y queda aplicada en C11.

## 8. Fuera de la Spec
- Nada: el issue pide RN-15 tal como está en la Spec §6.3; no trae pedidos extra para esta regla.

---

<!-- 01-spec-RN-16.md -->
# Spec · tarea 66 · RN-16 · si un servicio falla, la persona sigue y la salida queda pendiente

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #66 · **Bloque:** 3/4 (cola de salida, rutas firmadas y workflow embudo-salidas, junto a RF-44 y RN-15)
- **Versión:** reescrita con las «Respuestas» de Sergio en `issue.md` (DF-047). Ninguna respuesta es de RN-16; la tocan RF-42 · P1, RF-43 · P1 y RF-44 · P1.

## 1. Objetivo
Probar que, con la oferta `escritura`, `registrarLead` nunca bloquea a la persona ni pierde el lead: si HubSpot falla
responde 202 y deja el lead en Supabase con `hubspot_sincronizado = false` (así su salida `crm` queda `pendiente` y la
reintenta después la propia app en la pasada de la cola), y si Supabase falla deja la fila completa, con su `oferta` y
sus respuestas, en los logs. Extiende RF-17 y RF-32 a la oferta nueva; la oferta `diagnostico` no cambia.

## 2. Contexto (fuentes)
- Spec §6.3 · RN-16 (regla y su criterio: `src/lib/registroLead.test.ts` «con oferta escritura y HubSpot caído responde
  202 y la salida queda pendiente»). Sin ⚠ en el mapa.
- Spec §2.1 · RF-16 (2 reintentos en 5xx) y RF-17 (sin HubSpot o tras el fallo: logs y 202). Spec §2.5 · RF-30 (orden
  Supabase → HubSpot → marca `hubspot_sincronizado`), RF-31 (upsert por email) y RF-32 (Supabase caído: fila completa
  en los logs, 1 reintento, HubSpot igual se intenta).
- Spec §6.3 · RF-42 (`oferta` y las respuestas de la oferta en `POST /api/lead`; `toLeadRow` las escribe; trigger de
  `leads` que encola en `salidas(destino='crm')`) y RF-44 (la salida `crm` de un lead con `hubspot_sincronizado = true`
  nace `hecha`; con `false`, se reintenta).
- **Respuestas** (`issue.md` §Respuestas):
  - RF-42 · P1: una fila por email; la oferta más reciente manda; el historial queda en `lead_eventos` (C1).
  - RF-43 · P1: el rol de la oferta `escritura` queda solo en Supabase (no va a HubSpot): si Supabase falla, la única
    copia de las respuestas de la oferta es la fila del log (C4, C5).
  - RF-44 · P1: las salidas al CRM las manda la app con su `HUBSPOT_TOKEN`, en la pasada de `POST /api/salidas/pendientes`
    (spec de RF-44, S1 y C9/C10); `registrarLead` no toca `salidas` (C2).
- Specs hermanas del bloque y de la tanda (leídas): `01-spec-RF-42.md` (C5: forma de `toLeadRow` con oferta; C7: con
  oferta `escritura` las respuestas van a Supabase y no a HubSpot, en este mismo archivo de prueba; C13: el trigger encola
  la salida `crm` en el primer upsert), `01-spec-RF-44.md` (S2 y C9: «nace hecha» exige `hubspot_intento_en >= creado_en`
  de la salida, así el paso 2 de un lead ya sincronizado se reintenta) y `01-spec-INT-1.md` (§3: recorrido de dos pasos
  paso 1 `hecha` → paso 2 `pendiente` → reintento `hecha`). Con eso queda resuelta la pregunta P1 de la versión anterior.
- Diseño `docs/embudo-escritura/01-diseno-construccion.md` §2 principio 3 («Nada bloquea a la persona», línea 60) y §5
  (línea 152: la cola marca hecha cuando `hubspot_sincronizado = true`). El issue lo pide como supuesto.
- Skill `plataforma-datos` (§Supabase: si uno falla el otro igual se intenta; nunca bloquea; `fetch` simulado siempre) y
  skill `reglas-proyecto` (§Textos y tono: si algo falla del lado del servidor, la persona sigue avanzando).
- Código medido (FA-48), 15-dic-2026: `src/lib/registroLead.ts` ya cumple RF-30 y RF-32 para `diagnostico` y nunca
  lanza; `Lead` y `toLeadRow` aún no tienen `oferta` (Grep `oferta` en `src/`: solo `src/content/sitio.ts`); no existen
  `salidas` ni la migración `20261214120000_embudo_escritura.sql`. Lo traen los bloques 1 (RF-42) y 3 (RF-44).
  `processLead` reintenta 2 veces (`maxRetries` 2) y su log `lead_hubspot_fallido` trae `payload` con el email.

## 3. Alcance
**SÍ**
- Con oferta `escritura` y HubSpot caído: `registrarLead` responde 202, guarda el lead (con `oferta` y sus respuestas)
  en `leads` por email y anota `hubspot_sincronizado: false`.
- Con oferta `escritura` y HubSpot caído: `registrarLead` no escribe en `salidas` ni marca nada como `hecha` (la salida
  queda `pendiente` para la pasada de la app, RF-44).
- Con oferta `escritura` y HubSpot caído: el lead queda en los logs con el evento `lead_hubspot_fallido` (RF-17).
- Con oferta `escritura` y Supabase caído o sin configurar: 202, HubSpot igual se intenta y la fila completa, con
  `oferta` y las respuestas de la oferta, queda en el log `lead_supabase_fallido` o `lead_sin_supabase` (RF-32).
- Con oferta `escritura` y sin red: `registrarLead` no lanza, responde 202 y la fila completa queda en los logs.
- La oferta `diagnostico` no cambia: los 5 casos de hoy de `src/lib/registroLead.test.ts` siguen iguales y en verde.

**NO**
- `oferta` y `respuestasEscritura` en `Lead`, `leadSchema`, `toLeadRow`, y el caso «con oferta escritura las respuestas
  van a Supabase y no a HubSpot» (→ #66 · RF-42 · Spec §6.3, bloque 1; `01-spec-RF-42.md` C5 y C7).
- La migración: tabla `salidas`, su estado inicial y el trigger de `leads` que encola la salida `crm` (→ #66 · RF-42 ·
  Spec §6.3, bloque 1; `01-spec-RF-42.md` C10 y C13).
- `src/lib/salidas.ts`, las rutas `POST /api/salidas/*`, la regla «nace hecha» y el reintento de la salida `crm` con el
  `HUBSPOT_TOKEN` de la app (→ #66 · RF-44 · Spec §6.3, mismo bloque; `01-spec-RF-44.md` C8 a C12).
- El recorrido de dos pasos de la salida `crm` (→ #66 · INT-1, bloque 4; `01-spec-INT-1.md` §3 «Estados»).
- RN-16 aplicada a la agenda (webhook de Calendly con `citas`), al correo (avisos de la cita) y a la red (Meta): ese
  código no existe en esta tanda; lo construyen RF-47 y RF-48 (tanda B, Spec §6.4) y RF-59 (tanda E, Spec §6.9), aún
  sin issue (`docs/embudo-escritura/02-plan-construccion-tandas.md`).
- Cambiar `src/lib/hubspot.ts`, `src/lib/supabase.ts`, los eventos de log existentes, el orden de RF-30 o el código de
  respuesta 200/202.
- `src/app/api/lead/route.ts` (no hace falta: devuelve el `status` de `registrarLead`).
- Cualquier dependencia nueva.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/registroLead.test.ts` | modificar | casos C1 a C5 con oferta `escritura`; los 5 casos de hoy (y el C7 de RF-42 del bloque 1) no se tocan (C6) |
| `src/lib/registroLead.ts` | modificar | solo si C1 a C5 quedan en rojo con los bloques 1 y 2 ya construidos; sin cambiar el orden ni los eventos de RF-30 y RF-32, y sin llamar a `salidas` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio.** Valores comunes (inventados): `fetch` simulado por host como `fetchPorHost` del archivo, `sleep`
simulado, `ahora` fijo `2026-11-28T20:00:00.000Z`, Supabase `{ url: "https://abcdefghijklmnopqrst.supabase.co", key:
"sb_secret_x" }`, `hubspot.token = "pat-123"` y el lead de la oferta `{ email: "prueba@estudio.cl", paso: "preguntas",
oferta: "escritura", calificacion: "califica", respuestasEscritura: { rol: "titular", operaciones: "6-15", mutuarias:
"si", plazo: "este_mes" } }` (forma de `01-spec-RF-42.md` C5). No hay pantalla: no aplica feedback de progreso ni
mensaje canónico; el camino de error es el de cada servicio caído (C1 a C5).

- **C1** · Dado el lead de la oferta, Supabase que responde 201 a cada llamada y HubSpot que responde 503 a cada intento
  · Cuando se llama `registrarLead` · Entonces resuelve `{ status: 202, guardadoEnSupabase: true, guardadoEnHubSpot:
  false }`; hay exactamente 3 llamadas a `HUBSPOT_UPSERT_URL` (RF-16) y exactamente 2 a una URL que contiene
  `/rest/v1/leads?on_conflict=email`, en el orden supabase, hubspot ×3, supabase; el cuerpo de la primera incluye
  `email: "prueba@estudio.cl"`, `oferta: "escritura"`, `rol: "titular"`, `operaciones_mes: "6-15"`, `mutuarias: "si"` y
  `plazo: "este_mes"`; el de la última es igual a `{ email: "prueba@estudio.cl", hubspot_sincronizado: false,
  hubspot_intento_en: "2026-11-28T20:00:00.000Z" }`
  · **Respuesta:** issue.md §Respuestas RF-42 · P1 (una fila por email) y RF-43 · P1 (las respuestas de la oferta viven solo en Supabase)
  · **Verifica:** `src/lib/registroLead.test.ts` › «C1 · con oferta escritura y HubSpot caído responde 202 y la salida queda pendiente»
- **C2** · Dado el mismo escenario de C1 · Cuando se llama `registrarLead` · Entonces ninguna URL llamada contiene
  `/rest/v1/salidas` y ningún cuerpo de ninguna llamada a `fetch` contiene el texto `"hecha"` (la salida `crm` de ese
  lead queda `pendiente`; la manda después la app en la pasada de la cola, RF-44)
  · **Respuesta:** issue.md §Respuestas RF-44 · P1 (las salidas al CRM las manda la app con su `HUBSPOT_TOKEN`, en la pasada de `POST /api/salidas/pendientes`)
  · **Verifica:** `src/lib/registroLead.test.ts` › «C2 · con oferta escritura y HubSpot caído no toca salidas ni marca nada como hecha»
- **C3** · Dado el mismo escenario de C1 · Cuando se llama `registrarLead` · Entonces `logger.error` recibe un JSON con
  `evento: "lead_hubspot_fallido"` cuyo `payload` (en texto) contiene `prueba@estudio.cl` (el lead queda en los logs, RF-17)
  · **Verifica:** `src/lib/registroLead.test.ts` › «C3 · con oferta escritura y HubSpot caído el lead queda en los logs»
- **C4** · Dado el lead de la oferta, Supabase que responde 503 a cada intento y HubSpot que responde 200 · Cuando se
  llama `registrarLead` · Entonces resuelve `{ status: 202, guardadoEnSupabase: false, guardadoEnHubSpot: true }`; hay
  exactamente 2 llamadas a Supabase (1 reintento, RF-32) y 1 a HubSpot, sin marca posterior; el primer JSON de
  `logger.error` tiene `evento: "lead_supabase_fallido"` y su `fila` trae `email: "prueba@estudio.cl"`, `oferta:
  "escritura"`, `rol: "titular"`, `operaciones_mes: "6-15"`, `mutuarias: "si"` y `plazo: "este_mes"`. Y Dado
  `supabase: null` y HubSpot 200 · Entonces resuelve `{ status: 202, guardadoEnSupabase: false, guardadoEnHubSpot:
  true }` y el primer JSON de `logger.log` tiene `evento: "lead_sin_supabase"` y una `fila` con esas mismas seis claves
  y valores
  · **Respuesta:** issue.md §Respuestas RF-43 · P1 (sin Supabase, la fila del log es la única copia de las respuestas de la oferta)
  · **Verifica:** `src/lib/registroLead.test.ts` › «C4 · con oferta escritura y Supabase caído o sin configurar la fila con su oferta queda en los logs»
- **C5** · Dado el lead de la oferta y un `fetch` que lanza `Error("sin red")` en cada llamada · Cuando se llama
  `registrarLead` · Entonces la promesa resuelve (no rechaza) `{ status: 202, guardadoEnSupabase: false,
  guardadoEnHubSpot: false }`, y `logger.error` recibe un JSON con `evento: "lead_supabase_fallido"` cuya `fila` trae
  `oferta: "escritura"` y `rol: "titular"`, y otro con `evento: "lead_hubspot_fallido"`
  · **Verifica:** `src/lib/registroLead.test.ts` › «C5 · con oferta escritura y sin red nunca lanza y el lead queda en los logs»
- **C6** · Dado `src/lib/registroLead.test.ts` de `origin/dev` · Cuando se corre la suite de la rama · Entonces los 5
  casos de hoy («guarda primero en Supabase, después en HubSpot y marca la sincronización», «si HubSpot falla, el lead
  queda en Supabase marcado como pendiente y responde 202», «si Supabase falla, igual intenta HubSpot y deja la fila
  completa en los logs», «sin configuración de Supabase, avisa en los logs y sigue con HubSpot», «nunca lanza aunque no
  haya red») pasan con el mismo nombre, y el diff de ese archivo no quita ninguna línea (solo agrega)
  · **Verifica:** `pnpm vitest run src/lib/registroLead.test.ts` lista esos 5 nombres como pasados; y
  `git diff origin/dev...HEAD -- src/lib/registroLead.test.ts ':(exclude).fabrica'` no muestra ninguna línea que
  empiece con `-` salvo la cabecera `---`.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura real: las pruebas usan `fetch` simulado y no hablan con el proyecto de
  producción de Supabase ni con HubSpot (skill `plataforma-datos` §Nunca). Esta RN no aplica la migración ni configura
  n8n; si `registroLead.ts` cambiara, lo que escribe en `leads` y en HubSpot en producción no puede cambiar (C1, C4).
- **Riesgo de pérdida (resuelto en las hermanas):** el trigger de RF-42 encola la salida `crm` en el primer upsert,
  antes de llamar a HubSpot. «Nace hecha» con el valor de un paso anterior perdería el cambio del paso actual; lo evitan
  `01-spec-RF-44.md` S2 y C9 (`hubspot_intento_en >= creado_en`) y lo recorre `01-spec-INT-1.md` (dos pasos). Esta RN
  solo garantiza su mitad: con HubSpot caído la marca dice `false` (C1) y nada marca `hecha` (C2).
- **Riesgo de bloqueo:** si el trigger de `salidas` (RF-42) falla dentro de la base, el upsert de `leads` entero falla y
  el lead queda solo en los logs (C4 lo cubre: la persona sigue). Lo cuida `01-spec-RF-42.md` (`on conflict (clave) do nothing`).
- **Nivel esperado:** bajo por los archivos de esta RN (`src/lib/registroLead*.ts`, lib pura y su test). Lo subiría a
  medio tocar `src/app/api/lead/route.ts` (`src/app/api/**`) o cambiar qué se escribe en HubSpot (juicio de la skill
  `plataforma-datos`). La tanda completa sale **alta** por la migración del bloque 1 (`supabase/migrations/**`) y el
  workflow de RF-44: no entra sola.
- **S1** · Al construir este bloque, `Lead` acepta `oferta` y `respuestasEscritura`, y `toLeadRow` las copia a `oferta`,
  `rol`, `operaciones_mes`, `mutuarias` y `plazo` (`01-spec-RF-42.md` C5, bloque 1, base de la tanda). Sin eso C1, C4 y
  C5 no compilan o quedan en rojo.
- **S2** · La salida `crm` la crea el trigger de `leads` en la base y queda `pendiente` mientras la pasada de la app no
  la resuelva (Spec RF-42 y RF-44; `01-spec-RF-44.md` S1, S2). En `registrarLead` «la salida queda pendiente» se observa
  así: el upsert lleva `oferta`, la marca dice `false` y nada toca `salidas` ni marca `hecha` (C1 y C2).
- **S3** · Con oferta `escritura` la llamada directa a HubSpot de RF-15 se sigue haciendo («La llamada directa a HubSpot
  de RF-15 se mantiene», Spec RF-44; issue §Notas; `01-spec-RF-42.md` C7), sin las respuestas de la oferta (Respuesta
  RF-43 · P1).
- **S4** · El redactor no tiene terminal en esta etapa: los comandos de C6 no se corrieron; su forma es la de `git diff`
  con `':(exclude).fabrica'` (FA-137) y la del script `test` del proyecto (`vitest run`).

## 7. Preguntas abiertas
- Ninguna. La P1 de la versión anterior («nace hecha» con el valor previo de `hubspot_sincronizado`) la resolvieron las
  specs de RF-44 (S2, C9) e INT-1 (§3); las Respuestas de Sergio no la contradicen.

## 8. Fuera de la Spec
- Nada: el issue pide RN-16 tal como la enuncia la Spec §6.3.

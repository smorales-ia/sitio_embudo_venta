# Spec · bloque 1/5 · espejo del CRM: migración, función y adaptador (tarea 161)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-93 · C1». -->

- **Bloque:** 1/5 · **RF:** RF-93 · **Base:** sí

---

<!-- 01-spec-RF-93.md -->
# Spec · tarea 161 · RF-93 · adaptador `espejo` del CRM, su función de borde y las tablas de la réplica

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #161 (tanda A, bloque 1 de 5, base)
- **Versión:** rehecha con las respuestas de Sergio (issue #161 §Respuestas, RF-93 · P1, P2 y P3).

## 1. Objetivo
El ambiente `dev` necesita un CRM de mentira donde quede lo que la app le mandaría a HubSpot, para que la réplica lo
relea sin tocar el portal real. Este bloque suma el adaptador `espejo` (se elige con `CRM_PROVEEDOR=espejo`), la
función de borde `hubspot-espejo` que guarda cada envío en `hubspot_espejo`, el SQL de las tablas de la réplica y su
documentación (README y la fila §9.4 del diseño). Sin la variable, todo sigue yendo a HubSpot igual que hoy.

## 2. Contexto (fuentes)
- **Spec RF-93** (§7.8): el adaptador, `CRM_ESPEJO_URL`, el mismo cuerpo que el adaptador de HubSpot, la función que
  guarda tal cual en `hubspot_espejo` y responde con la misma forma, la batería de contrato, «sin la variable nada
  cambia», `crm_espejo_invalido`. Sus cuatro casos de prueba nombrados van en C2, C3, C5 y C6.
- **Spec RNF-08** (§4): todo CRM por su adaptador en `src/lib/proveedores/` y la batería `contrato.test-kit.ts`;
  `api.hubapi.com` solo en `hubspot.ts` y `hubspot-crm.ts`.
- **Spec RN-28** (§7.9) y **RNF-11** (§4): nada de prueba llega al portal `52065410`, y los secretos quedan separados
  por ambiente. **RNF-07** (§4): ningún log imprime el valor de `CRM_PROVEEDOR` ni de las otras variables.
- **Spec RF-43** (§6.3): interfaz `ProveedorCrm` y elección por variable (`src/lib/proveedores/crm.ts`, `elegir.ts`).
  El método opcional `estadoCorreoS1` (RF-61) no lo ofrece un CRM que no tiene ese dato (comentario de `crm.ts`).
- **Spec RF-44** (§6.3): la cola `salidas` con destino `crm` es el camino por el que el espejo recibe el contacto en
  `dev`. **RF-15** y **RF-30** (§2): `processLead` escribe directo en HubSpot con `HUBSPOT_TOKEN` y la respuesta de
  `POST /api/lead` trae `guardadoEnHubSpot`.
- **Spec TBD-22** (§5): el Supabase de pruebas tiene la misma migración que producción y la función de borde del
  espejo. **RF-68** (bucket `replica`), **RF-72** y **RF-84** (fila de `replica_corridas`), **RF-90**
  (`replica_configuracion`) y **RF-85** (limpieza a 30 y 90 días) definen lo que guardan las tablas de la réplica.
- **RO-02** (`docs/brain/reglas/migraciones.md`): todo archivo de `supabase/migrations/` se registra `pendiente` y
  bloquea el paso de `dev` a `main` hasta que se aplica en producción.
- **Respuestas de Sergio** (issue #161 §Respuestas): **RF-93 · P1** el SQL de la réplica va en `supabase/replica/`,
  fuera de `supabase/migrations/`, y se aplica solo en el Supabase de pruebas en la última tanda · **RF-93 · P2**
  RF-93 no cambia: `hubspot.ts` no se toca, el espejo se alimenta por la cola `crm` (RF-44), en `dev`
  `guardadoEnHubSpot` es `false` y se corrige la fila §9.4 del diseño · **RF-93 · P3** la fila de `CRM_PROVEEDOR` y
  `CRM_ESPEJO_URL` en el README la agrega la fábrica en esta tanda; la skill `plataforma-datos` la edita Sergio.
- **Diseño (no normativo):** `docs/replica-autonoma/01-diseno-construccion.md` §0 D3 y D4, §2 (la función «acepta las
  rutas del CRM que usa la app y guarda cada llamada tal cual llegó»), §8.1, §9.4, §11.3, §12.2 y §14 L-15;
  `02-plan-construccion-tandas.md` §4 tanda A; `04-sesiones-y-ultima-tanda.md` §2, pasos 3, 4 y 7.
- **Issue #161** (notas): el espejo es un adaptador, no una variable de dirección; `hubspot.ts` no se toca; la
  migración de las tablas de la réplica va con RLS activo y sin políticas y **no** se aplica en producción.
- El mapa no marca ⚠ en RF-93, RNF-08 ni RN-28. Premisa medida (FA-48, 1-ene-2027): no hay `espejo` en `src/` ni en
  `supabase/` (no existen `supabase/functions/` ni `supabase/replica/`); `crearProveedorCrm` solo conoce `hubspot` y
  devuelve `null` con cualquier otro nombre; el README no tiene fila de `CRM_PROVEEDOR` ni de `CRM_ESPEJO_URL`; la
  fila §9.4 del diseño (hoy línea 387) dice «`guardadoEnHubSpot: true` apunta al espejo».
- Otras specs de la tanda: `01-spec-RF-95.md` también modifica `README.md` (fila de `CALENDLY_TOKEN` y paso 5 del
  despliegue), en otras líneas. Ninguna spec deja nada a esta (Grep `→ #161`: sin resultados).

## 3. Alcance
**SÍ**
- `crearProveedorCrm` entrega el adaptador `espejo` cuando `CRM_PROVEEDOR=espejo` y `CRM_ESPEJO_URL` empieza por
  `https://`. Con otra dirección (o sin ella) devuelve `null`, no llama a nada y registra `crm_espejo_invalido`.
- El espejo manda a la función las mismas llamadas que el adaptador de HubSpot (método, ruta desde `/crm/v3/` y cuerpo),
  con la dirección de `CRM_ESPEJO_URL` en vez de `https://api.hubapi.com`. Nunca manda `HUBSPOT_TOKEN`.
- El espejo pasa la batería de contrato de RNF-08 y no ofrece `estadoCorreoS1`.
- Sin `CRM_PROVEEDOR`, el proveedor sigue siendo `hubspot` aunque exista `CRM_ESPEJO_URL`.
- Función de borde `hubspot-espejo`: responde como HubSpot en las rutas que usa el adaptador, guarda cada escritura tal
  cual en `hubspot_espejo` y, si no puede guardarla, responde 503 (para el adaptador es un CRM caído).
- SQL de la réplica en `supabase/replica/`, fuera de `supabase/migrations/` (Respuesta RF-93 · P1): tablas
  `hubspot_espejo`, `replica_corridas` y `replica_configuracion` y bucket privado `replica`, con RLS activo, sin
  políticas y con `grant` solo a `service_role`.
- README: filas de `CRM_PROVEEDOR` y `CRM_ESPEJO_URL` en la tabla «Variables de entorno» (Respuesta RF-93 · P3).
- Diseño §9.4: la fila de `guardadoEnHubSpot` pasa a decir que en `dev` es `false` y que el contacto llega al espejo por
  la cola `crm` (RF-44), sin sumar ni quitar filas a esa lista cerrada (Respuesta RF-93 · P2).

**NO**
- Tocar `src/lib/hubspot.ts` (issue; Respuesta RF-93 · P2) ni `src/lib/proveedores/hubspot-crm.ts`: el espejo
  reutiliza su lógica sin cambiarlos (RF-43). Sus tests (`hubspot-crm.test.ts`, `elegir.test.ts`) quedan como están.
- Llevar al espejo las llamadas directas a HubSpot que no pasan por el adaptador: `processLead` (RF-15), el webhook de
  Calendly, los recordatorios y las rutas de correo siguen con `HUBSPOT_TOKEN` (Respuesta RF-93 · P2).
- Tocar `src/lib/registroLead.ts`, `src/lib/salidas.ts` o los triggers de `leads`: la cola `crm` ya encola y entrega
  con el proveedor que devuelve `crearProveedorCrm` (RF-44).
- `GET /api/salud` (`commit` y `configuracion`) y la suscripción de Calendly: son RF-92, RF-94 y RF-95, bloques 2, 3 y
  4 de esta misma tanda (#161). Las filas del README de `CALENDLY_TOKEN` y del paso 5 del despliegue son de RF-95.
- Poner un archivo en `supabase/migrations/` o una fila en `docs/brain/migraciones-aplicadas.md` (Respuesta RF-93 · P1, RO-02).
- Desplegar la función, correr el SQL en un Supabase o definir `CRM_PROVEEDOR` / `CRM_ESPEJO_URL` en un ambiente:
  son pasos de la última tanda (TBD-22, `04-sesiones-y-ultima-tanda.md` §2, pasos 3, 4 y 7).
- El runner, el verificador y todo `replica/` (Spec §7.2 a §7.7, RF-67 a RF-91).
- Dependencias nuevas (ni `@supabase/supabase-js` ni ninguna: PostgREST con `fetch`, skill `plataforma-datos`), otros
  tipos de proveedor (`correo`, `social`, `agenda`) y textos de `src/content/`.
- Editar `.claude/skills/plataforma-datos` para documentar `CRM_ESPEJO_URL`: lo hace Sergio al mezclar (Respuesta
  RF-93 · P3; `.claude/` está bajo candado).
- Otras filas o secciones del diseño: la respuesta pide corregir solo la fila §9.4.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/proveedores/elegir.ts` | modificar | rama `espejo` en `crearProveedorCrm`: valida `CRM_ESPEJO_URL`, registra `crm_espejo_invalido` |
| `src/lib/proveedores/espejo.ts` | crear | adaptador `espejo` de `ProveedorCrm` |
| `src/lib/proveedores/espejo.test.ts` | crear | C1 a C8 |
| `supabase/functions/hubspot-espejo/index.ts` | crear | función de borde; exporta `manejarEspejo` y arranca el servidor solo si existe `Deno` |
| `src/lib/proveedores/espejo-funcion.test.ts` | crear | C10 a C16 |
| `supabase/replica/20270101120000_replica.sql` | crear | tablas `hubspot_espejo`, `replica_corridas`, `replica_configuracion` y bucket `replica` |
| `src/lib/replica-migracion.test.ts` | crear | C17 a C19 (prueba de texto del SQL, como la de `segmentos.test.ts`) |
| `README.md` | modificar | filas de `CRM_PROVEEDOR` y `CRM_ESPEJO_URL` en «Variables de entorno»: C20 |
| `docs/replica-autonoma/01-diseno-construccion.md` | modificar | fila de `guardadoEnHubSpot` de §9.4: C21 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 161`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/161/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

Datos inventados de todos los casos: dirección del espejo `https://espejo.ejemplo.test/functions/v1/hubspot-espejo`;
fila `{ email: "persona.prueba@estudio-prueba.cl", nombre: "Persona Prueba", empresa: "Estudio Prueba",
paso_embudo: "contacto", utm_source: "instagram" }`; token ficticio `token-ficticio-hubspot`. `fetch` y `sleep`
simulados siempre (CLAUDE.md, innegociable 3).

**Del cambio** (adaptador · `src/lib/proveedores/espejo.test.ts`):
- **C1** · Dado `env = { CRM_PROVEEDOR: "espejo", CRM_ESPEJO_URL: "https://espejo.ejemplo.test/functions/v1/hubspot-espejo" }`
  y un `fetch` simulado que responde como la función · Cuando se llama `crearProveedorCrm(env, { fetchImpl, sleep })` y
  después `upsertContacto(fila)` · Entonces el resultado no es `null`, cada URL pedida empieza con
  `https://espejo.ejemplo.test/functions/v1/hubspot-espejo/crm/v3/` y ninguna empieza con `https://api.hubapi.com`. El
  mismo resultado se da si `CRM_ESPEJO_URL` termina en `/` (ninguna URL trae `//crm`).
  · **Verifica:** `src/lib/proveedores/espejo.test.ts` › «C1 · con espejo y dirección https las llamadas van a la función»
- **C2** · Dado `fabricar("arriba")` = el espejo con un `fetch` simulado que responde como la función, y
  `fabricar("caido")` = el espejo con un `fetch` que responde 503 a todo (con `sleep` simulado) · Cuando corre
  `probarContratoCrm("espejo", fabricar)` · Entonces pasan los cinco casos de la batería.
  · **Verifica:** `src/lib/proveedores/espejo.test.ts` › «contrato CRM · espejo» (los cinco casos de `contrato.test-kit.ts`; nombre de la Spec: «pasa la batería de contrato»)
- **C3** · Dado el adaptador de HubSpot (`crearProveedorCrm({ HUBSPOT_TOKEN: "token-ficticio-hubspot" }, …)`) y el
  espejo (env de C1), cada uno con su `fetch` simulado · Cuando los dos hacen `upsertContacto(fila)` · Entonces el
  `JSON.parse` del cuerpo del `POST` del espejo a `…/hubspot-espejo/crm/v3/objects/contacts/batch/upsert` es igual
  (`toEqual`) al del `POST` de HubSpot a `https://api.hubapi.com/crm/v3/objects/contacts/batch/upsert`, y
  `inputs[0].idProperty` es `"email"` e `inputs[0].id` es `"persona.prueba@estudio-prueba.cl"`.
  · **Verifica:** `src/lib/proveedores/espejo.test.ts` › «C3 · el cuerpo es idéntico al que iría a HubSpot»
- **C4** · Dado el adaptador de HubSpot y el espejo con las mismas respuestas simuladas (pipeline «Escritura en un clic»
  con sus seis etapas, contacto por email con id `101`, negocio creado con id `202`) · Cuando cada uno hace
  `crearNegocio(fila, "demo_agendada")` y `moverNegocio("202", "prueba")` · Entonces la lista de llamadas
  (método, ruta desde `/crm/v3/` y cuerpo) del espejo es igual a la de HubSpot.
  · **Verifica:** `src/lib/proveedores/espejo.test.ts` › «C4 · los negocios llevan la misma ruta y el mismo cuerpo que en HubSpot»
- **C5** · Dado `env = { HUBSPOT_TOKEN: "token-ficticio-hubspot", CRM_ESPEJO_URL: "https://espejo.ejemplo.test/functions/v1/hubspot-espejo" }`,
  sin `CRM_PROVEEDOR` · Cuando se llama `crearProveedorCrm(env, …)` y después `upsertContacto(fila)` · Entonces
  `elegirProveedor("crm", env)` es `"hubspot"`, el upsert va a `https://api.hubapi.com/crm/v3/objects/contacts/batch/upsert`
  y ninguna URL pedida contiene `espejo.ejemplo.test`.
  · **Verifica:** `src/lib/proveedores/espejo.test.ts` › «C5 · sin la variable el proveedor sigue siendo hubspot»
- **C6** · Dado `CRM_PROVEEDOR: "espejo"`, `HUBSPOT_TOKEN: "token-ficticio-hubspot"`, un logger simulado y, uno por
  caso, `CRM_ESPEJO_URL` = `"http://espejo.ejemplo.test/functions/v1/hubspot-espejo"`, `"espejo.ejemplo.test"`, `""`
  o sin la variable · Cuando se llama `crearProveedorCrm(env, { fetchImpl, logger })` · Entonces devuelve `null`,
  `fetchImpl` no se llama, `logger.error` se llama una vez con `{"evento":"crm_espejo_invalido","proveedor":"espejo"}`
  (JSON exacto) y ese texto no contiene `espejo.ejemplo.test` ni `token-ficticio-hubspot`.
  · **Verifica:** `src/lib/proveedores/espejo.test.ts` › «C6 · una dirección sin https se ignora y queda registrada»
- **C7** · Dado el env de C1 más `HUBSPOT_TOKEN: "token-ficticio-hubspot"` · Cuando el espejo corre sus cuatro métodos
  (`upsertContacto`, `crearNegocio`, `moverNegocio`, `negociosModificadosDesde`) · Entonces ninguna cabecera ni ningún
  cuerpo de ninguna llamada contiene `token-ficticio-hubspot`.
  · **Verifica:** `src/lib/proveedores/espejo.test.ts` › «C7 · el token de HubSpot nunca viaja al espejo»
- **C8** · Dado el espejo del env de C1 · Cuando se lee su propiedad `estadoCorreoS1` · Entonces es `undefined` (la
  salida `importar_estado_s1` espera `pendiente` sin gastar intentos, RF-61).
  · **Verifica:** `src/lib/proveedores/espejo.test.ts` › «C8 · el espejo no ofrece el estado de S1»
- **C9** · Dado el cambio aplicado · Cuando se corren `grep -rl "api.hubapi.com" src --include=*.ts --exclude=*.test.ts`
  y `git diff origin/dev...HEAD --stat -- src/lib/hubspot.ts src/lib/proveedores/hubspot-crm.ts src/lib/registroLead.ts ':(exclude).fabrica'`
  · Entonces la primera salida son exactamente dos líneas, `src/lib/hubspot.ts` y `src/lib/proveedores/hubspot-crm.ts`
  (en cualquier orden; RNF-08: el espejo no escribe el host de HubSpot), la segunda sale vacía (el espejo se alimenta
  por la cola `crm` y `hubspot.ts` no cambia), y `pnpm vitest run src/lib/n8n-sin-negocio.test.ts` pasa sin editarlo.
  · **Respuesta:** issue #161 §Respuestas RF-93 · P2
  · **Verifica:** los tres comandos y su salida

**Función de borde** (`src/lib/proveedores/espejo-funcion.test.ts`, que importa `manejarEspejo(req: Request,
deps: { supabaseUrl: string; clave: string; fetchImpl?: typeof fetch }): Promise<Response>` de
`supabase/functions/hubspot-espejo/index.ts`, con `supabaseUrl: "https://pruebas.ejemplo.test"`,
`clave: "clave-ficticia"` y el `fetch` de Supabase simulado):
- **C10** · Dado el `fetch` de Supabase respondiendo 201 · Cuando `manejarEspejo` recibe `POST https://ref.ejemplo.test/functions/v1/hubspot-espejo/crm/v3/objects/contacts/batch/upsert`
  con el cuerpo `buildUpsertBody({ email: "persona.prueba@estudio-prueba.cl", firstname: "Persona Prueba" })` · Entonces
  hace una sola llamada, `POST https://pruebas.ejemplo.test/rest/v1/hubspot_espejo`, con la cabecera
  `apikey: clave-ficticia` y un cuerpo JSON con `metodo: "POST"`, `ruta: "/crm/v3/objects/contacts/batch/upsert"` y
  `cuerpo` igual (`toEqual`) al recibido; responde 200 con JSON cuyo `results[0].id` es un texto no vacío y
  `results[0].properties.email` es `"persona.prueba@estudio-prueba.cl"`. Con la ruta que entrega el runtime de Supabase
  (`https://ref.ejemplo.test/hubspot-espejo/crm/v3/objects/contacts/batch/upsert`) el resultado es el mismo.
  · **Verifica:** `src/lib/proveedores/espejo-funcion.test.ts` › «C10 · el upsert queda guardado tal cual y responde con la forma de HubSpot»
- **C11** · Dado un upsert ya respondido para `persona.prueba@estudio-prueba.cl` · Cuando llega `GET …/crm/v3/objects/contacts/persona.prueba%40estudio-prueba.cl?idProperty=email&properties=hs_object_id`
  · Entonces responde 200 con `id` y `properties.hs_object_id` iguales al `results[0].id` de ese upsert, y sin llamar a
  Supabase. Para `otra.persona@estudio-prueba.cl` el id es otro.
  · **Verifica:** `src/lib/proveedores/espejo-funcion.test.ts` › «C11 · el contacto se lee por email con el mismo id del upsert»
- **C12** · Dado ningún estado previo · Cuando llega `GET …/crm/v3/pipelines/deals` · Entonces responde 200 con un
  `results` que trae un pipeline con `label` igual a `PIPELINE_ESCRITURA` y `stages` cuyas etiquetas son exactamente los
  seis valores no nulos de `ETIQUETA_ETAPA` (importados de `src/lib/proveedores/crm.ts` en la prueba), cada uno con un
  `id` de texto no vacío; no llama a Supabase.
  · **Verifica:** `src/lib/proveedores/espejo-funcion.test.ts` › «C12 · el pipeline del espejo trae las seis etapas de la oferta»
- **C13** · Dado el `fetch` de Supabase respondiendo 201 · Cuando llegan `POST …/crm/v3/objects/deals` (con un cuerpo
  de negocio), `PATCH …/crm/v3/objects/deals/202` (con `{ properties: { dealstage: "x" } }`) y
  `POST …/crm/v3/objects/deals/search` · Entonces el primero guarda una fila (`metodo: "POST"`, `ruta: "/crm/v3/objects/deals"`)
  y responde 2xx con un `id` de solo dígitos; el segundo guarda una fila (`metodo: "PATCH"`,
  `ruta: "/crm/v3/objects/deals/202"`) y responde 200; el tercero responde 200 con `{ "results": [] }` sin llamar a Supabase.
  · **Verifica:** `src/lib/proveedores/espejo-funcion.test.ts` › «C13 · crear y mover el negocio quedan guardados; la búsqueda responde vacía»
- **C14** · Dado, uno por caso, Supabase respondiendo 500 con el texto `detalle-interno`, el `fetch` de Supabase
  rechazando, un cuerpo que no es JSON y la ruta `GET …/crm/v3/objects/companies` · Cuando llega la llamada ·
  Entonces responde 503 en los dos primeros casos (y su cuerpo no contiene `clave-ficticia` ni `detalle-interno`), 400
  en el tercero y 404 en el cuarto; en el tercero y el cuarto no llama a Supabase.
  · **Verifica:** `src/lib/proveedores/espejo-funcion.test.ts` › «C14 · sin poder guardar responde 503 y lo desconocido no se guarda»
- **C15** · Dado el espejo del env de C1 con un `fetchImpl` que entrega cada llamada a `manejarEspejo` (Supabase
  simulado respondiendo 201) · Cuando hace `upsertContacto(fila)` y `crearNegocio(fila, "demo_agendada")` · Entonces
  los dos resuelven con un `idExterno` no vacío y Supabase recibió dos filas, la del upsert y la del negocio.
  · **Verifica:** `src/lib/proveedores/espejo-funcion.test.ts` › «C15 · el adaptador espejo funciona contra la función»
- **C16** · Dado `supabase/functions/hubspot-espejo/index.ts` · Cuando se corre `grep -c "^import" supabase/functions/hubspot-espejo/index.ts`
  y la prueba lo importa en Node · Entonces el conteo es `0` (sin `npm:`, `jsr:`, URL ni alias `@/`: corre igual en
  Deno y en el `typecheck`), importarlo no lanza ni abre un servidor, y `pnpm typecheck` y `pnpm lint` pasan.
  · **Verifica:** el comando y `src/lib/proveedores/espejo-funcion.test.ts` › «C16 · la función se importa sin Deno y sin abrir un servidor»

**SQL de la réplica** (`src/lib/replica-migracion.test.ts`, que lee `supabase/replica/20270101120000_replica.sql`
sin comentarios, en minúsculas y con los espacios juntados):
- **C17** · Dado el SQL · Cuando la prueba lo lee · Entonces trae `create table if not exists public.hubspot_espejo`
  con las columnas `id` (identidad, llave primaria), `recibido_en timestamptz not null default now()`,
  `metodo text not null`, `ruta text not null` y `cuerpo jsonb`; `alter table public.hubspot_espejo enable row level security`;
  y `grant select, insert, delete on public.hubspot_espejo to service_role` (la función guarda, el runner relee y la
  limpieza borra a los 30 días: RF-70, RF-85).
  · **Verifica:** `src/lib/replica-migracion.test.ts` › «C17 · hubspot_espejo guarda cada llamada con RLS activo»
- **C18** · Dado el SQL · Cuando la prueba lo lee · Entonces trae `create table if not exists public.replica_corridas`
  con `id`, `creado_en timestamptz not null default now()`, `commit text`, `caso text`, `estado text`,
  `etapas jsonb`, `hallazgos jsonb` y `excepciones jsonb` (RF-72, diseño §8.1), y
  `create table if not exists public.replica_configuracion` con `id`, `verificado_en timestamptz not null default now()`,
  `paso text not null`, `resultado text not null` con `check (resultado in ('en_orden', 'falla', 'no_verificable'))`
  y `causa text` (RF-90); las dos con `enable row level security` y con
  `grant select, insert, update, delete … to service_role` (RF-85: se borran a los 90 días).
  · **Verifica:** `src/lib/replica-migracion.test.ts` › «C18 · las tablas de la réplica existen con RLS activo»
- **C19** · Dado el SQL · Cuando la prueba lo lee · Entonces crea el bucket con
  `insert into storage.buckets (id, name, public) values ('replica', 'replica', false) on conflict (id) do nothing`;
  no trae `create policy` ni ningún `grant` a `anon` ni a `authenticated`; y la carpeta `supabase/migrations/` no trae
  ningún archivo cuyo nombre contenga `replica` (`ls supabase/migrations | grep -c replica` da `0`).
  · **Respuesta:** issue #161 §Respuestas RF-93 · P1
  · **Verifica:** `src/lib/replica-migracion.test.ts` › «C19 · el bucket replica es privado y nada queda abierto» y el comando

**Documentación** (se verifica con los comandos, no con vitest; en los patrones, el `.` a cada lado del nombre de la
variable calza con su comilla invertida):
- **C20** · Dado el cambio aplicado · Cuando se corren `grep -c '^| .CRM_PROVEEDOR. |' README.md` y
  `grep -c '^| .CRM_ESPEJO_URL. |' README.md` · Entonces cada uno da `1`; las dos líneas están en la tabla de
  «## Variables de entorno» (después de su encabezado `| Variable | Para qué | Si falta |` y antes de la línea «Las
  variables `NEXT_PUBLIC_*` quedan fijadas al compilar»); la de `CRM_PROVEEDOR` contiene `hubspot`, `espejo` y
  `ninguno`; la de `CRM_ESPEJO_URL` contiene `https://`, `dev` y `crm_espejo_invalido`; y ninguna de las dos contiene
  `supabase.co` (sin una dirección real).
  · **Respuesta:** issue #161 §Respuestas RF-93 · P3
  · **Verifica:** los dos `grep -c` y `grep -n 'CRM_PROVEEDOR\|CRM_ESPEJO_URL\|^| Variable |\|^Las variables' README.md`
  (lectura de las líneas y de su orden)
- **C21** · Dado el cambio aplicado · Cuando se corren `grep -c "guardadoEnHubSpot: true" docs/replica-autonoma/01-diseno-construccion.md`,
  `awk '/^### 9.4/,/^### 9.5/' docs/replica-autonoma/01-diseno-construccion.md | grep -c '^| '` y
  `awk '/^### 9.4/,/^### 9.5/' docs/replica-autonoma/01-diseno-construccion.md | grep 'guardadoEnHubSpot: false'`
  · Entonces el primero da `0`, el segundo da `8` (el encabezado y las mismas 7 filas de hoy: la lista cerrada no
  crece ni pierde filas) y el tercero da una sola línea, que empieza con `| ` y contiene `RF-44` y `HUBSPOT_TOKEN` (en
  `dev` no hay token, `processLead` no escribe en el CRM y el contacto llega al espejo por la cola `crm`).
  · **Respuesta:** issue #161 §Respuestas RF-93 · P2
  · **Verifica:** los tres comandos y su salida

## 6. Riesgos y supuestos
- **Riesgo de datos:** este bloque no escribe en ninguna base ni en el CRM. El SQL no lo corre la fábrica y la función
  no se despliega aquí (TBD-22, última tanda; Respuesta RF-93 · P1). Después, el espejo escribe solo donde apunte
  `CRM_ESPEJO_URL`, que se define solo en `dev`. En `production` no cambia nada mientras `CRM_PROVEEDOR` no exista (C5).
- **Riesgo de seguridad:** la función acepta cualquier `Bearer` y hay que desplegarla sin verificación de JWT (S7).
  Quien conozca su dirección puede agregar filas en `hubspot_espejo` del Supabase de **pruebas**: no lee otras tablas
  ni devuelve datos guardados. El token real de HubSpot nunca viaja al espejo (C7). El README no publica la dirección
  real (C20).
- **Nivel esperado: alto** para la tanda (RF-95 y RF-94 por juicio, recepción). En este bloque: `elegir.ts` es
  **medio** por juicio (cambia a qué CRM llega la escritura, skill `plataforma-datos`). El SQL de `supabase/replica/`
  no lo alcanza la regla `supabase/migrations/**` de `riesgo.reglas_proyecto`, y la función de borde no la prueba el
  gate contra el runtime de Supabase: el revisor-riesgo los sube a **alto** por juicio (skills `plataforma-datos`
  §Supabase y `plataforma-automatizacion` §revisor-riesgo). `README.md` y el diseño son **bajo**.
- **S1** · El SQL de la réplica va en `supabase/replica/`, sin fila en `migraciones-aplicadas.md`: lo confirmó Sergio
  (Respuesta RF-93 · P1) y lo separa `04-sesiones-y-ultima-tanda.md` §2, paso 3 («las de `supabase/migrations/`, en
  orden, más las tablas de la réplica»).
- **S2** · La función vive en `supabase/functions/hubspot-espejo/index.ts` (convención del CLI de Supabase; recepción,
  duda 2). Sin `import` y con `Deno` declarado en el mismo archivo, así la toman el `typecheck` (que incluye `**/*.ts`)
  y vitest.
- **S3** · Si `CRM_ESPEJO_URL` falta, está vacía o no empieza por `https://`, el espejo queda apagado (`null`) y **no**
  se vuelve a HubSpot: volver mandaría datos de prueba al portal (RN-28). El log no trae el valor (RNF-07). Con `null`,
  la salida `crm` espera `pendiente` como con `ninguno` (skill `plataforma-datos`, issue #79).
- **S4** · La función responde en las rutas que usa hoy el adaptador de HubSpot (diseño §2): upsert y lectura por email
  del contacto, pipelines, crear, mover y buscar negocios. La búsqueda responde vacía porque en el espejo nadie mueve
  negocios a mano (RF-52 es del CRM real). Da el mismo id a cada email sin guardar estado.
- **S5** · «Lo guarda tal cual» (RF-93) = cada escritura (`POST` y `PATCH` de contacto y negocio) con su método, su ruta
  y su cuerpo. Las lecturas y la búsqueda no se guardan.
- **S6** · En el runtime, la función toma la URL y la clave de su propio proyecto de las variables que Supabase le
  inyecta (`SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`) y las manda como `src/lib/supabase.ts` (`apikey`, y además
  `Bearer` si es un JWT). Si el proyecto de pruebas no tiene esa clave, la sesión de la última tanda le pone un secreto
  a la función. Nada de eso pasa por el repo.
- **S7** · El espejo manda un `Bearer` fijo que no es secreto, nunca `HUBSPOT_TOKEN` (RNF-11). La función no lo revisa
  (diseño §2: «guarda cada llamada tal cual llegó»). Se despliega con `--no-verify-jwt`: es un paso de la última tanda
  (`04-sesiones…` §2, paso 4).
- **S8** · Las columnas de `replica_corridas` y `replica_configuracion` son las mínimas que nombran RF-72, RF-84, RF-90
  y el diseño §8.1. Si las tandas del runner necesitan más, las suman con su propio SQL.
- **S9** · En `dev`, el contacto llega al espejo solo por la cola `crm` (`leads_crm_alta` → `POST /api/salidas/pendientes`,
  que en `dev` llama el runner porque no hay n8n de pruebas, D14), y `POST /api/lead` responde `guardadoEnHubSpot: false`
  con 202 (RF-30): lo fija la Respuesta RF-93 · P2 y lo deja escrito la fila §9.4 corregida (C21).
- **S10** · `README.md` lo modifican dos bloques de la tanda (este, con dos filas nuevas; RF-95, con la fila de
  `CALENDLY_TOKEN` y el paso 5): son líneas distintas y van en el mismo PR.

## 7. Preguntas abiertas
- Ninguna. P1, P2 y P3 de la versión anterior las respondió Sergio (issue #161 §Respuestas) y quedaron aplicadas en
  §3, C9, C19, C20, C21, S1 y S9.

## 8. Fuera de la Spec
- Crear el proyecto `embudo-iapro-pruebas`, correr el SQL, desplegar la función y definir `CRM_PROVEEDOR=espejo` y
  `CRM_ESPEJO_URL` en `dev`: son de TBD-22 y de la última tanda (`04-sesiones-y-ultima-tanda.md` §2), no de la fábrica.
- Documentar `CRM_ESPEJO_URL` en la skill `plataforma-datos`: lo hace Sergio al mezclar (Respuesta RF-93 · P3).
- Sumar `supabase/replica/**` y `supabase/functions/**` a `riesgo.reglas_proyecto` de `factory.config.json` (archivo
  de riesgo alto, lo decide Sergio): hoy solo los sube el juicio del revisor-riesgo.
- La fila §9.4 corregida deja ver que, en el paso `contacto` (diseño §6, RF-76), el espejo tiene el contacto solo
  después de una pasada de la cola: cómo lo espera el runner es de las tandas del runner, no de este bloque.

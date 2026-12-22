# Spec · bloque 1/6 · negocio en «Demo agendada» y movimientos (tarea escritura-c)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-51 · C1». -->

- **Bloque:** 1/6 · **RF:** RF-51 · **Base:** no

---

<!-- 01-spec-RF-51.md -->
# Spec · tarea escritura-c · RF-51 · negocio en «Demo agendada» y movimientos por la cola

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** escritura-c (tanda C, bloque 1 de 6)

## 1. Objetivo

Que cada lead de la oferta `escritura` que agenda su demo tenga su negocio en el pipeline «Escritura en un clic» del
CRM, creado por la cola de salida y asociado a su contacto, con el id guardado en `leads.crm_negocio_id`; y que los
cambios de etapa que hace la app muevan ese negocio, también por la cola. Lo usa Sergio para seguir cada demo en el
CRM sin tocar nada a mano; la persona nunca se entera ni se bloquea si el CRM falla.

## 2. Contexto (fuentes)

- **RF-51** (Spec §6.5): negocio creado por la cola (salida `crm`, tipo `negocio`) en la etapa «Demo agendada»,
  asociado a su contacto; los cambios posteriores de `etapa_venta` mueven el negocio (tipo `mover_negocio`); el id del
  negocio queda en `leads` (`crm_negocio_id`).
- **RF-44** (Spec §6.3): la cola `salidas`, su idempotencia por `clave`, los 5 intentos, las 50 por pasada y la pasada
  `crm` que manda la propia app con su `ProveedorCrm`. Construida: `src/lib/salidas.ts`.
- **RF-43** (Spec §6.3): `ProveedorCrm.crearNegocio` / `moverNegocio` y el pipeline buscado por etiqueta.
  Construido: `src/lib/proveedores/crm.ts` y `src/lib/proveedores/hubspot-crm.ts`.
- **RF-47** (Spec §6.4): el webhook de Calendly ya pone `etapa_venta = demo_agendada` y encola la salida `negocio`
  con clave `negocio:<id del lead>` y carga `{ etapa: "demo_agendada" }` (`src/lib/calendly-webhook.ts:286`).
- **RN-16** (Spec §6.3): si el CRM o la red fallan, nadie se bloquea y el dato queda `pendiente`.
- **RN-18** (Spec §6.5): el orden de las etapas y que `calificado` no es etapa del pipeline (`ETIQUETA_ETAPA`).
  Su aplicación completa es del bloque 2.
- **RF-42** (Spec §6.3): `leads.etapa_venta` y la tabla `salidas` de `supabase/migrations/20261214120000_embudo_escritura.sql`.
- **RO-02** (`docs/brain/reglas/migraciones.md`): toda migración nueva entra al registro
  `docs/brain/migraciones-aplicadas.md` como `pendiente` en el mismo PR.
- Skill `plataforma-datos`: D3, sin propiedades nuevas en HubSpot; una columna nueva va primero en una migración; las
  escrituras al CRM solo por `src/lib/hubspot.ts` y su adaptador; sin token, la salida `crm` espera `pendiente`
  (issue #79) sin gastar intentos.
- Skill `plataforma-automatizacion`: la cola `salidas`, su clave recalculable y que el destino `crm` lo entrega la
  propia app, nunca n8n (guardia C8 a C10 de `src/lib/n8n-sin-negocio.test.ts`).
- `docs/embudo-escritura/06-videos-y-sesiones.md` §Cuentas: el pipeline «Escritura en un clic» y sus seis etapas las
  crea el responsable en la última tanda.

## 3. Alcance

**SÍ**

- Migración nueva que agrega `leads.crm_negocio_id` (text), con su fila `pendiente` en el registro de RO-02.
- La pasada `crm` de `POST /api/salidas/pendientes` lee también las salidas de tipo `negocio` y `mover_negocio`
  (hoy solo lee `upsert_contacto`) y las entrega con el `ProveedorCrm` inyectado, en el mismo orden `creado_en.asc`.
- Salida `negocio`: crea el negocio en la etapa de su carga, guarda el id devuelto en `leads.crm_negocio_id` y deja la
  salida `hecha` con ese `id_externo`. Si el lead ya tiene `crm_negocio_id`, la salida queda `hecha` sin llamar al CRM.
- Salida `mover_negocio`: mueve el negocio guardado a la etapa de su carga; sin `crm_negocio_id` suma un intento con
  su error y se reintenta en la pasada siguiente.
- `encolarMoverNegocio` en `src/lib/salidas.ts`: encola la salida `mover_negocio` con clave recalculable
  `mover_negocio:<id del lead>:<etapa>` y no encola una etapa sin etiqueta de pipeline (`calificado`).
- El adaptador de HubSpot asocia el negocio al contacto del email del lead al crearlo.
- Falta de configuración en el CRM (sin el pipeline «Escritura en un clic» o sin la etapa pedida): la salida espera
  `pendiente` sin gastar intentos, con su log, igual que la falta de token (RN-16 · issue #79).
- Actualizar las dos pruebas de la tanda A que afirmaban que `negocio` y `mover_negocio` esperan sin entregarse.

**NO**

- `POST /api/crm/etapas`, el workflow `embudo-crm-etapas` y el orden de avance completo (RF-52 y RN-18 · Spec §6.5 ·
  bloque 2 de esta tanda): esta spec no lee etapas desde el CRM ni decide si un cambio es avance o retroceso.
- Quién lleva `etapa_venta` a `prueba`, `cliente` o `perdido` y llama a `encolarMoverNegocio`: el webhook de
  conversión (RF-55 · Spec §6.7 · tanda D). Acá solo queda construida y probada la función.
- La secuencia SE, sus correos y su medición (RF-53, RN-19 y RN-20 · Spec §6.6 · bloques 3 a 5 de esta tanda).
- Crear propiedades, el pipeline o sus etapas en HubSpot (D3 de la skill `plataforma-datos`; el pipeline lo crea el
  responsable, `docs/embudo-escritura/06-videos-y-sesiones.md`).
- Aplicar la migración en el Supabase de producción: es paso del responsable (RO-02).
- Tocar `src/lib/hubspot.ts`, la llamada directa de RF-15, `src/lib/calendly-webhook.ts` (ya encola la salida
  `negocio`), `src/lib/registroLead.ts` ni la interfaz pública de `ProveedorCrm` (sus cuatro métodos no cambian).
- Tocar `n8n/workflows/**` ni `n8n/codigo/**`: el destino `crm` lo entrega la app, no n8n.
- Reintentar o reencolar a mano lo que ya quedó `fallida`, y cambiar `MAX_INTENTOS` o `MAX_SALIDAS_POR_PASADA`.

## 4. Archivos a tocar

| Ruta | Acción | Qué |
|---|---|---|
| `supabase/migrations/20261221120000_crm_negocio_id.sql` | crear | `add column if not exists crm_negocio_id` en `public.leads`; solo agrega |
| `src/lib/migracion-crm-negocio.test.ts` | crear | C1 y C2: contenido de la migración y su fila en el registro de RO-02 |
| `docs/brain/migraciones-aplicadas.md` | modificar | fila de la migración nueva con estado `pendiente` y «Desde» `—` |
| `src/lib/salidas.ts` | modificar | la pasada `crm` entrega `negocio` y `mover_negocio`; `encolarMoverNegocio`; columnas `crm_negocio_id` y `lead_id` en la lectura |
| `src/lib/salidas.test.ts` | modificar | C3 a C8 de RF-51; reemplaza el caso «C25 · las salidas de negocio esperan pendientes sin sumar intentos» |
| `src/lib/proveedores/crm.ts` | modificar | error `CrmSinPipeline` para distinguir la configuración ausente del CRM |
| `src/lib/proveedores/hubspot-crm.ts` | modificar | `crearNegocio` asocia el contacto del email; pipeline o etapa que falta lanza `CrmSinPipeline` |
| `src/lib/proveedores/hubspot-crm.test.ts` | modificar | C9 y C10 de RF-51 |
| `src/lib/integracion-cerebro.test.ts` | modificar | C11: el caso «C13» pasa a afirmar el comportamiento nuevo de la salida `negocio` |

## 5. Criterios de aceptación

**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar escritura-c`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (el diff no toca plantillas copia de producción).

**Del cambio** (solo lo propio de RF-51):

- **C1** · Dado el archivo `supabase/migrations/20261221120000_crm_negocio_id.sql` · Cuando se lee su texto · Entonces
  contiene `alter table public.leads` con `add column if not exists crm_negocio_id` de tipo `text`, no contiene
  `drop table`, `drop column`, `alter column`, `truncate` ni `delete from`, y
  `supabase/migrations/20261214120000_embudo_escritura.sql` y `supabase/migrations/20261128200000_leads.sql` no
  aparecen en `git diff --name-only origin/dev...HEAD -- supabase/migrations ':(exclude).fabrica'`
  · **Verifica:** `src/lib/migracion-crm-negocio.test.ts` › «RF-51 · C1 · la migración solo agrega crm_negocio_id y no cambia las anteriores»
- **C2** · Dado `docs/brain/migraciones-aplicadas.md` · Cuando se lee su tabla · Entonces trae una fila con
  `` `supabase/migrations/20261221120000_crm_negocio_id.sql` ``, estado `pendiente` y «Desde» `—` (RO-02)
  · **Verifica:** `src/lib/migracion-crm-negocio.test.ts` › «RF-51 · C2 · la migración entra al registro como pendiente»
- **C3** · Dado una salida `crm` de tipo `negocio` con `intentos: 0`, carga `{ etapa: "demo_agendada" }` y su lead
  (`email: "cliente.prueba@ejemplo.cl"`, `empresa: "Estudio Prueba"`, `crm_negocio_id: null`), y un `ProveedorCrm`
  simulado cuyo `crearNegocio` devuelve `{ idExterno: "9001" }` · Cuando llega `POST /api/salidas/pendientes` firmado
  · Entonces la lectura de la cola pide `destino=eq.crm`, `tipo=in.(upsert_contacto,negocio,mover_negocio)`,
  `estado=eq.pendiente`, `intentos=lt.5`, `order=creado_en.asc` y `limit=50` con `crm_negocio_id` entre las columnas
  del lead; `crearNegocio` se llama una vez con la fila del lead y `"demo_agendada"`; el primer PATCH va a
  `leads?id=eq.<id del lead>&crm_negocio_id=is.null` con `{ "crm_negocio_id": "9001" }` y el siguiente deja la salida
  `{ estado: "hecha", hecha_en: "2026-12-15T13:00:00.000Z", id_externo: "9001" }`; la respuesta es
  `{ status: 200, body: { salidas: [] } }`
  · **Verifica:** `src/lib/salidas.test.ts` › «RF-51 · C3 · la salida de negocio crea el negocio y guarda crm_negocio_id»
- **C4** · Dado la misma salida `negocio` pendiente pero con su lead ya en `crm_negocio_id: "9001"` · Cuando llega esa
  misma pasada · Entonces no se llama `crearNegocio` ni `moverNegocio`, no hay PATCH a `leads` y la salida queda
  `{ estado: "hecha", hecha_en: "2026-12-15T13:00:00.000Z", id_externo: "9001" }`
  · **Verifica:** `src/lib/salidas.test.ts` › «RF-51 · C4 · con el negocio ya creado la salida se cierra sin llamar al CRM»
- **C5** · Dado una salida `crm` de tipo `mover_negocio` con `intentos: 0`, carga `{ etapa: "cliente" }` y su lead con
  `crm_negocio_id: "9001"` · Cuando llega la pasada · Entonces `moverNegocio` se llama una vez con `("9001", "cliente")`,
  `crearNegocio` no se llama y la salida queda `{ estado: "hecha", hecha_en: "2026-12-15T13:00:00.000Z", id_externo: "9001" }`
  · **Verifica:** `src/lib/salidas.test.ts` › «RF-51 · C5 · la salida de mover_negocio mueve el negocio guardado»
- **C6** · Dado una salida `mover_negocio` con `intentos: 1`, carga `{ etapa: "cliente" }` y su lead con
  `crm_negocio_id: null` · Cuando llega la pasada · Entonces no se llama `moverNegocio`, el PATCH va a la salida con
  `intentos=eq.1` y cuerpo `{ intentos: 2, error: "El lead no tiene negocio en el CRM" }`, la respuesta sigue siendo
  `{ status: 200, body: { salidas: [] } }` y el log de error trae
  `{"evento":"salida_fallida","destino":"crm",…}` sin el email del lead
  · **Verifica:** `src/lib/salidas.test.ts` › «RF-51 · C6 · mover sin negocio suma un intento y no bloquea la pasada»
- **C7** · Dado un lead con `id` `00000000-0000-4000-8000-000000000009` · Cuando se llama dos veces
  `encolarMoverNegocio` con la etapa `prueba` y una vez con `cliente` · Entonces cada llamada hace un POST a
  `https://abcdefghijklmnopqrst.supabase.co/rest/v1/salidas?on_conflict=clave` con
  `Prefer: resolution=ignore-duplicates,return=minimal` y cuerpo
  `{ destino: "crm", tipo: "mover_negocio", clave: "mover_negocio:00000000-0000-4000-8000-000000000009:prueba", carga: { etapa: "prueba" }, lead_id: "00000000-0000-4000-8000-000000000009" }`
  (la de `cliente`, con esa etapa en la clave y en la carga): las dos de `prueba` mandan la misma clave
  · **Verifica:** `src/lib/salidas.test.ts` › «RF-51 · C7 · encolarMoverNegocio es idempotente por clave»
- **C8** · Dado ese mismo lead · Cuando se llama `encolarMoverNegocio` con la etapa `calificado` (sin etiqueta en el
  pipeline, RN-18) · Entonces no se hace ninguna llamada a Supabase y la función responde sin lanzar
  · **Verifica:** `src/lib/salidas.test.ts` › «RF-51 · C8 · calificado no encola un movimiento»
- **C9** · Dado el pipeline «Escritura en un clic» con la etapa «Demo agendada» (`s-demo-agendada`) y el contacto
  `prueba@estudio.cl` con `hs_object_id` `501` · Cuando se llama `crearNegocio(FILA_ESCRITURA, "demo_agendada")` ·
  Entonces el POST a `https://api.hubapi.com/crm/v3/objects/deals` lleva, además de sus `properties`, la clave
  `associations` con `to.id` igual a `"501"` y `types[0]` igual a
  `{ associationCategory: "HUBSPOT_DEFINED", associationTypeId: 3 }`, ninguna llamada va a `/crm/v3/properties` y el
  resultado es `{ idExterno: "9001" }`
  · **Verifica:** `src/lib/proveedores/hubspot-crm.test.ts` › «RF-51 · C9 · asocia el negocio al contacto por email»
- **C10** · Dado un CRM cuyo pipeline «Escritura en un clic» no existe (solo «Pipeline de ventas») · Cuando se llama
  `crearNegocio(FILA_ESCRITURA, "demo_agendada")` y, en otro escenario, llega una salida `negocio` a la pasada con ese
  adaptador · Entonces el rechazo es un `CrmSinPipeline` (instancia de `Error`) cuyo mensaje nombra «Escritura en un
  clic» y no contiene el token, no hay POST a `https://api.hubapi.com/crm/v3/objects/deals`, y en la pasada la salida
  sigue `{ estado: "pendiente", intentos: 0 }` sin PATCH, con el log `{"evento":"crm_sin_pipeline",…}`
  · **Verifica:** `src/lib/proveedores/hubspot-crm.test.ts` › «RF-51 · C10 · sin el pipeline lanza CrmSinPipeline» y
  `src/lib/salidas.test.ts` › «RF-51 · C10 · sin el pipeline la salida espera pendiente sin gastar intentos»
- **C11** · Dado el escenario de integración con `HUBSPOT_TOKEN` puesto, el CRM simulado sin el pipeline de negocios y
  una salida `crm` de tipo `negocio` con clave `negocio:prueba:1` recién encolada · Cuando corren dos pasadas de
  `POST /api/salidas/pendientes` · Entonces cada pasada responde `{ status: 200, body: { salidas: [] } }`, la salida
  queda `{ estado: "pendiente", intentos: 0, error: null, hecha_en: null }`, ninguna otra salida de la cola se detiene
  y el lead sigue sin `crm_negocio_id`
  · **Verifica:** `src/lib/integracion-cerebro.test.ts` › «C13 · una salida de negocio con el CRM sin pipeline espera pendiente»

## 6. Riesgos y supuestos

- **Riesgo de datos (irreversible):** la migración agrega una columna en el Supabase **iapro de PRODUCCIÓN** (proyecto
  `embudo-iapro`); solo agrega y no toca datos, pero la aplica el responsable a mano (RO-02) y hasta entonces la
  columna no existe: una pasada contra producción con la migración sin aplicar deja la salida `negocio` sin poder
  guardar el id. Por eso su fila entra al registro como `pendiente` y el PR de `dev` a `main` no se mergea antes.
- **Riesgo de datos (irreversible):** crear y mover negocios escribe en el portal **52065410 de HubSpot**, que es el de
  producción (no hay portal de pruebas): un negocio creado dos veces no se borra solo. Lo contienen la clave única de
  la salida (`negocio:<id del lead>`, ya en producción por RF-47) y el corte por `crm_negocio_id` de C4.
- **Riesgo de seguridad:** ninguno nuevo. `HUBSPOT_TOKEN` y `SUPABASE_SECRET_KEY` siguen solo en el servidor; los logs
  nombran el evento y el id de la salida, nunca el email ni el valor de un campo (C6).
- **Nivel esperado: alto.** Lo sube `supabase/migrations/**` (`riesgo.reglas_proyecto`, alto). Sin esa fila serían
  medios `src/lib/salidas.ts` y `src/lib/proveedores/hubspot-crm.ts` (cambia qué se escribe en el CRM, juicio de la
  skill `plataforma-datos`). Sin auto-merge: lo mergea el responsable.
- **S1** · La salida `negocio` ya se encola sola al reservar la demo y nadie más la crea: esta spec no encola ninguna
  salida de tipo `negocio` (`src/lib/calendly-webhook.ts:286` · Spec RF-47).
- **S2** · La configuración ausente del CRM no gasta intentos: la falta del pipeline o de la etapa se trata como la
  falta de token (skill `plataforma-datos` §Token y ambientes, issue #79), porque el pipeline lo crea el responsable en
  la última tanda (`docs/embudo-escritura/06-videos-y-sesiones.md`) y RN-16 exige que el dato no se pierda. Sin esto,
  cada demo agendada antes de esa sesión quemaría sus 5 intentos y quedaría `fallida` para siempre.
- **S3** · Con `CRM_PROVEEDOR=ninguno` o sin `HUBSPOT_TOKEN` la salida `negocio` espera `pendiente` sin tocarse, como
  hoy hace `upsert_contacto` (`src/lib/salidas.ts`, rama `if (!crm) continue`): esta spec no cambia esa rama.
- **S4** · `ETIQUETA_ETAPA` de `src/lib/proveedores/crm.ts` es el mapa vigente de etapa a etiqueta y `calificado` no
  tiene etiqueta: por eso la cancelación de la demo (RF-47, `demo_agendada` → `calificado`) no mueve ningún negocio,
  que es lo que RN-18 pide («la única vuelta atrás automática»).
- **S5** · El tipo de asociación negocio → contacto de HubSpot es el definido por HubSpot con `associationTypeId: 3`;
  la asociación se arma en la misma llamada que crea el negocio, sin pedir nada más a la API.

## 7. Preguntas abiertas

- P1 · El negocio se asocia al contacto leyendo su `hs_object_id` por email; si el contacto todavía no está en HubSpot
  (RF-15 falló y su salida `upsert_contacto` sigue pendiente), ¿el negocio se crea igual sin asociación o espera? Esta
  spec lo resuelve esperando: `crearNegocio` rechaza y la salida se reintenta en la pasada siguiente, donde el
  `upsert_contacto` —encolado antes, y la lectura va por `creado_en.asc`— ya habrá corrido. · **Bloquea:** no ·
  **Se resuelve con:** Spec RF-51 («asociado a su contacto») y RN-16.
- P2 · Una salida `negocio` que quedó `fallida` tras 5 intentos no la reintenta nadie y su negocio no existirá en el
  CRM: ¿basta con que el responsable lo cree a mano, o la tanda D necesita una reencolada? · **Bloquea:** no ·
  **Se resuelve con:** Spec RF-44 (5 intentos y `fallida`) · queda para el PR como pendiente.

## 8. Fuera de la Spec

- Un aviso al responsable cuando una salida queda `fallida` (la Spec no define ningún aviso de la cola).
- Borrar o cerrar el negocio en el CRM cuando la demo se cancela: la Spec solo manda la etapa a `calificado`, que no
  es etapa del pipeline (RN-18), y no pide tocar el negocio.
- Guardar el id del contacto del CRM en `leads`: la Spec solo nombra `crm_negocio_id`.

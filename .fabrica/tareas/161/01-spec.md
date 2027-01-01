# Spec · bloque 3/5 · configuración en GET /api/salud (tarea 161)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-94 · C1». -->

- **Bloque:** 3/5 · **RF:** RF-94 · **Base:** no

---

<!-- 01-spec-RF-94.md -->
# Spec · tarea 161 · tanda A · bloque 3 · RF-94 · objeto `configuracion` en `GET /api/salud`

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #161 · **Bloque:** 3/5 (RF-94)
- **Versión:** reescrita con las Respuestas del issue (issue.md §Respuestas: RF-94 · P1, RF-94 · P2, RF-95 · P2 e INT-1 · P1).

## 1. Objetivo
`GET /api/salud` suma el objeto `configuracion`: un booleano por cada variable del servidor que el verificador de la
réplica necesita mirar y dos estados leídos con caché de un día (`calendly_webhook` y `crm_propiedades`). Así el
verificador (Spec RF-90) comprueba los pasos humanos H-01, H-03, H-04 y H-05 sin tener ningún secreto de `production`.
La respuesta nunca trae un valor de variable, y el contrato actual de la ruta (RF-33, 503 en todo lo que no es `ok`) se mantiene.

## 2. Contexto (fuentes)
- **Spec RF-94** (§7.8): los seis booleanos (`hubspot_token`, `calendly_token`, `calendly_webhook_secret`,
  `n8n_hmac_secret`, `brevo_webhook_token`, `supabase`); con caché de un día `calendly_webhook` (`suscrito`,
  `no_suscrito` o `sin_token`) y `crm_propiedades` (`completas` o la lista de las `iapro_*` de §2.1.1 que faltan),
  ambos por lectura; nunca un valor ni una porción de uno; si el CRM o Calendly no responden, `no_verificable` y el
  resto no cambia. Pruebas que nombra: `src/lib/salud.test.ts`.
- **Spec RF-33** (§2.5): `GET /api/salud` responde `ok`/`error`/`sin_configurar` sin datos; hoy en `estadoSalud` de
  `src/lib/supabase.ts` (200 solo con `supabase: ok`, si no 503). La tanda solo suma campos (issue #161, «Notas»).
- **Spec §2.1.1**: las 28 propiedades `iapro_*` (12 del lead, 7 de la cita, 9 del correo), en su orden.
- **Spec RF-95** (§7.8): la suscripción buena es la que apunta a `POST /api/calendly` «del propio dominio», con los
  eventos del script `scripts/calendly-suscribir.mjs` (`scope: "user"`).
- **Spec RNF-08** (§4): el CRM se usa solo por su adaptador de `src/lib/proveedores/`; `api.hubapi.com` solo en
  `hubspot.ts` y `proveedores/`. Guardia `src/lib/n8n-sin-negocio.test.ts` C7 y C9 (skill `plataforma-automatizacion`).
- **Spec RN-28** (§7.9): nada de prueba toca `production`; el verificador lee `production` solo por `GET /api/salud`
  (diseño §10.1, final).
- **RO-05** (`docs/brain/reglas/hubspot.md`): un uso nuevo de HubSpot nombra su alcance y lo compara con
  `docs/guias/tus-pasos.md` §2a y la skill `plataforma-datos` §Token.
- **Respuestas** (issue.md §Respuestas):
  - RF-94 · P1: sin `HUBSPOT_TOKEN`, `crm_propiedades` dice `sin_token` y no llama al CRM; `no_verificable` es solo
    cuando HubSpot no responde (C2, C14).
  - RF-94 · P2: `no_verificable` se guarda las mismas 24 h que los demás resultados, sin relectura anticipada (C13).
  - RF-95 · P2: `calendly_webhook` da `suscrito` solo con `state: active`; una suscripción `disabled` da `no_suscrito`
    (C8, C9). El hallazgo que eso abre es del verificador (RF-90), no de este bloque.
  - INT-1 · P1: el arranque (RF-95) no toca la caché de la salud; la ventana se corrige a las 24 h (§3 NO, §6).
- Diseño (no normativo, manda la Spec): `docs/replica-autonoma/01-diseno-construccion.md` §10.1 (H-01, H-03, H-04,
  H-05) y §14 (L-13: «solo booleanos y estados cerrados; la prueba busca cada secreto ficticio en la respuesta»).
- Sin ⚠ en el mapa para RF-94, RF-33 ni RNF-08.

## 3. Alcance
**SÍ**
- **Forma** de `configuracion` (claves exactas): `hubspot_token`, `calendly_token`, `calendly_webhook_secret`,
  `n8n_hmac_secret`, `brevo_webhook_token`, `supabase` (booleanos); `calendly_webhook`: `"suscrito" | "no_suscrito" |
  "sin_token" | "no_verificable"`; `crm_propiedades`: `"completas" | "sin_token" | "no_verificable" | string[]`.
- **Booleanos:** `true` si la variable tiene un valor que no queda vacío tras `trim()`; `supabase` es `true` si
  `leerConfigSupabase(env)` de `src/lib/supabase.ts` no es `null` (el mismo criterio que hoy da `sin_configurar`).
  Leer una variable nunca manda su valor a ningún lado.
- **`calendly_webhook`, por lectura:** sin `CALENDLY_TOKEN` → `sin_token` y no se llama a Calendly. Con token:
  `GET https://api.calendly.com/users/me` y después `GET https://api.calendly.com/webhook_subscriptions` con
  `organization`, `user` (del usuario leído) y `scope=user`, los dos con `Authorization: Bearer <token>`. `suscrito`
  si alguna suscripción tiene `callback_url` igual a `urlSitio(env)` + `/api/calendly` (`src/config/publico.ts`) **y**
  `state` igual a `"active"`; `no_suscrito` si ninguna cumple las dos cosas (también cuando la única hacia esa dirección
  tiene `state: "disabled"` o no trae `state`) (Respuesta RF-95 · P2); `no_verificable` si Calendly responde algo que
  no es 2xx, no hay red, o no hay dirección propia (`urlSitio` da `undefined`). Nunca un `POST`, `PATCH` ni `DELETE` a Calendly.
- **`crm_propiedades`, por lectura y por el adaptador:** sin `HUBSPOT_TOKEN` → `sin_token` y no se llama al CRM
  (Respuesta RF-94 · P1). Con token, la app toma el CRM con `crearProveedorCrm(env)` de `src/lib/proveedores/elegir.ts`
  y llama su método opcional nuevo `propiedadesFaltantes(nombres)`; si el proveedor es `null` o no lo ofrece →
  `no_verificable`. En el adaptador de HubSpot el método hace `GET https://api.hubapi.com/crm/v3/properties/contacts`
  con `Authorization: Bearer <token>` y devuelve las de `nombres` que no vienen en `results[].name`, en el orden
  recibido; ante algo que no es 2xx o sin red, rechaza con un error que no trae el token. Salud da `completas` si la
  lista sale vacía, la lista si no, y `no_verificable` si el método rechaza.
- **Lista de propiedades:** `PROPIEDADES_CRM`, exportada de `src/lib/salud.ts`: las 28 `iapro_*` de Spec §2.1.1 en
  su orden. Lo que devuelve `crm_propiedades` son solo nombres de esa lista, aunque el CRM mande otros.
- **Caché de un día** para `calendly_webhook` y `crm_propiedades`: una lectura sirve hasta 24 h después de hecha,
  también cuando dio `no_verificable` y sin relectura anticipada (Respuesta RF-94 · P2); a las 24 h se vuelve a leer.
  `sin_token` se calcula en cada llamada, antes de mirar la caché, y no llama a nada. La caché vive en el proceso y se
  puede inyectar para las pruebas.
- **Espera acotada:** cada `fetch` a Calendly y al CRM lleva `signal` (`AbortSignal.timeout(8_000)`, como
  `supabaseResponde`).
- **Respuesta completa:** `respuestaSalud(env, deps)` de `src/lib/salud.ts` devuelve el `status` y el `cuerpo` de
  `estadoSalud(env, fetchImpl)` (sin tocarlos) más la clave `configuracion`; `GET /api/salud` la usa y sigue con
  `await connection()` y `Cache-Control: no-store`.
- **Interfaz para las pruebas** (la fija esta spec para que el probador escriba antes que el constructor):
  - `estadoConfiguracion(env, deps?): Promise<Configuracion>` y `respuestaSalud(env, deps?): Promise<{ status: 200 | 503; cuerpo }>`,
    con `deps = { fetchImpl?: typeof fetch; ahora?: () => Date; cache?: CacheSalud }`;
  - `crearCacheSalud(): CacheSalud` (una caché vacía) y `PROPIEDADES_CRM: readonly string[]`;
  - en `ProveedorCrm` (`src/lib/proveedores/crm.ts`): `propiedadesFaltantes?(nombres: readonly string[]): Promise<string[]>`.
- **RO-05:** `docs/guias/tus-pasos.md` §2a nombra el alcance `crm.schemas.contacts.read` (leer las propiedades de
  contactos, RF-94) y deja el paso de Sergio para sumarlo a la clave `Embudo iapro`.

**NO**
- `commit` en `GET /api/salud` (→ #161 bloque 2 · RF-92 · Spec §7.8; está en el SÍ de `01-spec-RF-92.md`): este
  bloque no lo agrega ni lo quita; si ya está en el cuerpo de `estadoSalud`, pasa tal cual.
- Crear la suscripción de Calendly al arrancar (→ #161 bloque 4 · RF-95 · Spec §7.8; SÍ de `01-spec-RF-95.md`). Salud
  solo lee.
- Refrescar o vaciar la caché de la salud desde el arranque de RF-95, o exponer una forma de hacerlo: el arranque no
  toca la caché (Respuesta INT-1 · P1).
- Abrir el hallazgo por una suscripción `disabled`: lo hace el verificador (RF-90, otra tanda); aquí solo se informa
  `no_suscrito` (Respuesta RF-95 · P2).
- El adaptador `espejo` (→ #161 bloque 1 · RF-93 · Spec §7.8): no tiene que ofrecer `propiedadesFaltantes`; sin él,
  salud da `no_verificable` si hay `HUBSPOT_TOKEN` y `sin_token` si no.
- Cambiar `estadoSalud`, `supabaseResponde`, los códigos 200/503 o los valores de `ok` y `supabase` (RF-33).
- Crear propiedades o escribir en HubSpot, o sumar alcances a la clave: la lectura no escribe nada (skill `plataforma-datos`).
- Actualizar la skill `plataforma-datos` §Token (vive en `.claude/`, candado): paso de Sergio (§6).
- Editar la Spec para marcar RF-94 como construido, el mapa o `docs/brain/INDICE.md`.
- Logs nuevos (RF-94 no nombra ninguno), variables nuevas o dependencias nuevas.
- Un adaptador de agenda para leer suscripciones de Calendly (S9).
- Mostrar `configuracion` en una pantalla.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/salud.ts` | crear | `PROPIEDADES_CRM`, `crearCacheSalud`, `estadoConfiguracion`, `respuestaSalud` y la lectura de Calendly |
| `src/lib/salud.test.ts` | crear | pruebas de C1 a C15 y C17 (con `vi.mock("next/server")` para `connection` en C15) |
| `src/app/api/salud/route.ts` | modificar | responde con `respuestaSalud(process.env)` en vez de `estadoSalud`; `connection()` y `no-store` quedan |
| `src/lib/proveedores/crm.ts` | modificar | método opcional `propiedadesFaltantes` en `ProveedorCrm` |
| `src/lib/proveedores/hubspot-crm.ts` | modificar | implementa `propiedadesFaltantes` con `GET /crm/v3/properties/contacts` |
| `src/lib/proveedores/hubspot-crm.test.ts` | modificar | pruebas de C16 |
| `docs/guias/tus-pasos.md` | modificar | §2a: el alcance `crm.schemas.contacts.read` y para qué sirve (RO-05) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 161`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Valores ficticios de las pruebas** (los mismos de la spec de integración de esta tanda): cada secreto es de baja
entropía, solo letras minúsculas y guiones, sin dígitos, sin mayúsculas y sin el prefijo de ningún token real, para
que el job `secretos` (gitleaks, regla `generic-api-key`) no los confunda con una clave: `HUBSPOT_TOKEN` =
`hubspot-inventado`, `CALENDLY_TOKEN` = `calendly-de-prueba`, `CALENDLY_WEBHOOK_SECRET` = `webhook-agenda-falso`,
`N8N_HMAC_SECRET` = `hmac-del-transporte`, `BREVO_WEBHOOK_TOKEN` = `brevo-simulado` y `SUPABASE_SECRET_KEY` =
`base-secreta-ejemplo`; `SUPABASE_URL` = `https://abcdefghijklmnopqrst.supabase.co` y `SITIO_URL` = `https://embudo-prueba.example`.

**Del cambio:**
- **C1** · Dado un `env` con `HUBSPOT_TOKEN`, `CALENDLY_TOKEN`, `CALENDLY_WEBHOOK_SECRET`, `N8N_HMAC_SECRET`,
  `BREVO_WEBHOOK_TOKEN` y `SUPABASE_SECRET_KEY` con valores ficticios y `SUPABASE_URL` https · Cuando se llama
  `estadoConfiguracion(env, { fetchImpl, cache: crearCacheSalud() })` · Entonces los seis booleanos
  (`hubspot_token`, `calendly_token`, `calendly_webhook_secret`, `n8n_hmac_secret`, `brevo_webhook_token`,
  `supabase`) son `true` y el objeto tiene exactamente esas seis claves más `calendly_webhook` y `crm_propiedades`
  · **Verifica:** `src/lib/salud.test.ts` › «C1 · un booleano por variable: con valor es true»
- **C2** · Dado un `env` vacío, y otro con las mismas seis variables en `"   "` y `SUPABASE_URL` = `http://abcdefghijklmnopqrst.supabase.co`
  · Cuando se llama `estadoConfiguracion` con cada uno · Entonces los seis booleanos son `false`, `calendly_webhook` y
  `crm_propiedades` son `"sin_token"` y `fetchImpl` no se llamó ninguna vez
  · **Respuesta:** issue.md §Respuestas RF-94 · P1
  · **Verifica:** `src/lib/salud.test.ts` › «C2 · sin valor o solo espacios es false y sin token no llama a nada»
- **C3** · Dado el `env` de C1 y tres escenarios de `fetch` simulado: (a) Supabase, Calendly y el CRM responden bien;
  (b) Calendly y el CRM responden 500 con un cuerpo que repite cada valor ficticio; (c) sin red para Calendly y el CRM
  · Cuando se llama `respuestaSalud(env, { fetchImpl, cache: crearCacheSalud() })` en cada escenario · Entonces
  `JSON.stringify(cuerpo)` no contiene ningún valor ficticio completo ni ningún tramo de 6 caracteres seguidos de
  ninguno de ellos, ni `SUPABASE_URL`, ni `abcdefghijklmnopqrst`; la prueba descarta solo los tramos que forman parte
  de un nombre fijo del contrato (las claves y estados de §3 «Forma», `PROPIEDADES_CRM` y las claves y valores fijos
  del cuerpo de `estadoSalud`), que con los valores de arriba son `hubspo`, `ubspot`, `calend`, `alendl`, `lendly`,
  `webhoo`, `ebhook` y `secret`; los demás tramos (entre ellos todos los que llevan guion) se buscan; la prueba
  recorre la lista de valores y falla nombrando la variable cuyo valor aparece
  · **Verifica:** `src/lib/salud.test.ts` › «C3 · la respuesta no contiene ningún valor de variable: busca cada secreto ficticio y falla si aparece»
- **C4** · Dado `HUBSPOT_TOKEN` ficticio, sin `CRM_PROVEEDOR`, y `GET https://api.hubapi.com/crm/v3/properties/contacts`
  que responde 200 con `results` con las 28 de `PROPIEDADES_CRM` más `email` y `firstname` · Cuando se llama
  `estadoConfiguracion` · Entonces `crm_propiedades` es `"completas"`; la única llamada al CRM es esa URL, con método
  `GET`, encabezado `Authorization: Bearer <token ficticio>` y `signal` presente
  · **Verifica:** `src/lib/salud.test.ts` › «C4 · con token responde completas»
- **C5** · Dado lo de C4 pero `results` sin `iapro_cita_enlace` ni `iapro_interes` y con un nombre de más,
  `iapro_otra` · Cuando se llama `estadoConfiguracion` · Entonces `crm_propiedades` es exactamente
  `["iapro_cita_enlace", "iapro_interes"]` (orden de §2.1.1) y no incluye `iapro_otra`
  · **Verifica:** `src/lib/salud.test.ts` › «C5 · con token responde la lista de las que faltan»
- **C6** · Dado `HUBSPOT_TOKEN` ficticio, Supabase que responde 200 y el CRM que responde 500, 403 o rechaza por
  falta de red (un caso cada uno) · Cuando se llama `respuestaSalud` · Entonces `configuracion.crm_propiedades` es
  `"no_verificable"`, y `status`, `ok`, `supabase`, los seis booleanos y `calendly_webhook` son iguales a los del mismo
  `env` con el CRM respondiendo 200 (`status` 200)
  · **Verifica:** `src/lib/salud.test.ts` › «C6 · si el CRM no responde dice no_verificable y el resto no cambia»
- **C7** · Dado `HUBSPOT_TOKEN` ficticio y `CRM_PROVEEDOR` = `ninguno` · Cuando se llama `estadoConfiguracion` ·
  Entonces `crm_propiedades` es `"no_verificable"` y ninguna llamada de `fetchImpl` va a `https://api.hubapi.com`
  · **Verifica:** `src/lib/salud.test.ts` › «C7 · un CRM elegido que no lee propiedades dice no_verificable»
- **C8** · Dado `CALENDLY_TOKEN` ficticio, `SITIO_URL` = `https://embudo-prueba.example`, `GET https://api.calendly.com/users/me`
  que responde 200 con `resource.uri` = `https://api.calendly.com/users/USR1` y `resource.current_organization` =
  `https://api.calendly.com/organizations/ORG1`, y `GET https://api.calendly.com/webhook_subscriptions…` que responde
  200 con `collection` = `[{ "callback_url": "https://embudo-prueba.example/api/calendly", "state": "active" }]` ·
  Cuando se llama `estadoConfiguracion` · Entonces `calendly_webhook` es `"suscrito"`; hubo exactamente dos llamadas a
  Calendly, las dos `GET` con `Authorization: Bearer <token ficticio>` y `signal`; la segunda tiene en `searchParams`
  `organization` = ORG1, `user` = USR1 y `scope` = `user`
  · **Respuesta:** issue.md §Respuestas RF-95 · P2
  · **Verifica:** `src/lib/salud.test.ts` › «C8 · con la suscripción activa del propio dominio dice suscrito»
- **C9** · Dado lo de C8 pero con, en casos separados, (a) `collection` vacía; (b) solo
  `{ "callback_url": "https://otro.example/api/calendly", "state": "active" }`; (c) solo
  `{ "callback_url": "https://embudo-prueba.example/api/calendly", "state": "disabled" }`; (d) solo
  `{ "callback_url": "https://embudo-prueba.example/api/calendly" }` sin `state` · Cuando se llama
  `estadoConfiguracion` en cada caso · Entonces `calendly_webhook` es `"no_suscrito"` en los cuatro y ninguna llamada
  a `api.calendly.com` usa un método distinto de `GET`
  · **Respuesta:** issue.md §Respuestas RF-95 · P2 (casos c y d)
  · **Verifica:** `src/lib/salud.test.ts` › «C9 · sin una suscripción activa del propio dominio dice no_suscrito y no crea nada»
- **C10** · Dado `CALENDLY_TOKEN` ausente y `CALENDLY_WEBHOOK_SECRET` ficticio · Cuando se llama `estadoConfiguracion`
  · Entonces `calendly_webhook` es `"sin_token"`, `calendly_webhook_secret` es `true` y ninguna llamada va a
  `https://api.calendly.com`
  · **Verifica:** `src/lib/salud.test.ts` › «C10 · sin token dice sin_token»
- **C11** · Dado `CALENDLY_TOKEN` ficticio y `SITIO_URL` de C8, con `users/me` que responde 401, con
  `webhook_subscriptions` que responde 500, y sin red (un caso cada uno) · Cuando se llama `respuestaSalud` con Supabase
  respondiendo 200 · Entonces `calendly_webhook` es `"no_verificable"`, `status` es 200 y `crm_propiedades` y los
  booleanos son iguales a los del mismo `env` con Calendly respondiendo bien
  · **Verifica:** `src/lib/salud.test.ts` › «C11 · si Calendly no responde dice no_verificable y el resto no cambia»
- **C12** · Dado `CALENDLY_TOKEN` ficticio y sin `SITIO_URL` ni `RAILWAY_PUBLIC_DOMAIN` · Cuando se llama
  `estadoConfiguracion` · Entonces `calendly_webhook` es `"no_verificable"` y ninguna llamada va a `https://api.calendly.com`
  · **Verifica:** `src/lib/salud.test.ts` › «C12 · sin dirección propia no se puede comparar y dice no_verificable»
- **C13** · Dado el `env` de C4 y C8, una sola `cache = crearCacheSalud()` y `ahora` que devuelve `2027-01-02T12:00:00Z`
  · Cuando se llama `estadoConfiguracion` tres veces: a esa hora, a `2027-01-03T11:59:00Z` y a `2027-01-03T12:00:00Z`
  · Entonces la segunda llamada no hace ningún `fetch` a Calendly ni al CRM y devuelve los mismos `calendly_webhook` y
  `crm_propiedades` que la primera, y la tercera vuelve a leer los dos (el recuento de llamadas a cada uno sube); lo
  mismo pasa cuando la primera lectura de los dos dio `"no_verificable"` (Calendly y el CRM respondiendo 500): la
  segunda devuelve `"no_verificable"` sin ningún `fetch` aunque ya respondan 200, y la tercera los vuelve a leer
  · **Respuesta:** issue.md §Respuestas RF-94 · P2
  · **Verifica:** `src/lib/salud.test.ts` › «C13 · la lectura se guarda un día y a las 24 horas se repite»
- **C14** · Dado el `env` de C1 con la `cache` de C13 ya llena con `suscrito` y `completas` · Cuando se llama otra vez
  con `CALENDLY_TOKEN` y `HUBSPOT_TOKEN` vacíos antes de las 24 h · Entonces los dos campos son `"sin_token"` y no hay
  ningún `fetch` nuevo
  · **Respuesta:** issue.md §Respuestas RF-94 · P1
  · **Verifica:** `src/lib/salud.test.ts` › «C14 · sin token dice sin_token aunque haya una lectura guardada»
- **C15** · Dado el `env` de C1 y tres estados de Supabase: responde 200, responde 503 y sin `SUPABASE_URL` · Cuando se
  llama `respuestaSalud` y, con las mismas variables puestas con `vi.stubEnv` y `fetch` global simulado, `GET()` de
  `src/app/api/salud/route.ts` · Entonces `status` es el de `estadoSalud` para ese `env` (200, 503 y 503); el cuerpo es
  el de `estadoSalud` más la clave `configuracion` y sus claves son exactamente las de ese cuerpo más `configuracion`;
  la respuesta de la ruta tiene el mismo `status`, ese JSON y `Cache-Control: no-store`
  · **Verifica:** `src/lib/salud.test.ts` › «C15 · salud conserva su status y su cuerpo y suma configuracion»
- **C16** · Dado `crearProveedorCrmHubspot({ token: <ficticio>, fetchImpl })` y `GET https://api.hubapi.com/crm/v3/properties/contacts`
  que responde 200 con `results` = `[{ "name": "iapro_rol" }, { "name": "email" }]` · Cuando se llama
  `propiedadesFaltantes(["iapro_rol", "iapro_plazo"])` · Entonces devuelve `["iapro_plazo"]`, con una sola llamada
  `GET` a esa URL con `Authorization: Bearer <ficticio>`; y con la misma URL respondiendo 403 con un cuerpo que repite el
  token, la promesa rechaza y el mensaje del error no contiene el token
  · **Verifica:** `src/lib/proveedores/hubspot-crm.test.ts` › «C16 · propiedadesFaltantes lee las propiedades de contactos sin exponer el token»
- **C17** · Dado `PROPIEDADES_CRM` · Cuando la prueba lo compara con la lista de §2.1.1 escrita en el test ·
  Entonces es igual, en el mismo orden: `iapro_rol`, `iapro_tamano_empresa`, `iapro_proceso_principal`, `iapro_plazo`,
  `iapro_calificacion`, `iapro_paso_embudo`, `iapro_consentimiento_marketing`, `iapro_fecha_consentimiento`,
  `iapro_utm_source`, `iapro_utm_medium`, `iapro_utm_campaign`, `iapro_utm_content`, `iapro_cita_inicio`,
  `iapro_cita_estado`, `iapro_cita_reservada`, `iapro_cita_enlace`, `iapro_cita_reprogramar`, `iapro_recordatorio_24h`,
  `iapro_recordatorio_1h`, `iapro_email_secuencia`, `iapro_email_paso`, `iapro_email_estado`, `iapro_email_ultimo_envio`,
  `iapro_email_ultima_apertura`, `iapro_email_ultimo_clic`, `iapro_email_clics`, `iapro_email_agendo_desde`, `iapro_interes` (28)
  · **Verifica:** `src/lib/salud.test.ts` › «C17 · la lista de propiedades es la de §2.1.1»
- **C18** · Dado el cambio aplicado · Cuando se corre `pnpm vitest run src/lib/n8n-sin-negocio.test.ts` · Entonces
  termina en verde: `src/lib/salud.ts` no nombra `CRM_PROVEEDOR` ni `api.hubapi.com` y no importa un adaptador concreto
  (C7 y C9 de esa guardia)
  · **Verifica:** el comando, con salida sin fallos
- **C19** · Dado el cambio aplicado · Cuando se busca `crm.schemas.contacts.read` en `docs/guias/tus-pasos.md` ·
  Entonces aparece dentro de «### 2a. Crear el token en HubSpot» (antes de «### 2b.»), en la lista de permisos o en
  una línea que diga que sirve para que `GET /api/salud` lea las propiedades (RF-94)
  · **Verifica:** Grep `crm\.schemas\.contacts\.read` en `docs/guias/tus-pasos.md` con `-n`: al menos una línea, con
  número menor que la de `### 2b.` (hoy la línea 31)

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura. Con el cambio en `production`, la app hace lecturas (`GET`) al portal
  `52065410` y a Calendly con sus propios tokens, como mucho una vez al día por proceso y por campo gracias a la caché;
  ni la base ni n8n cambian. Los tests usan `fetch` simulado (RNF-04).
- **Riesgo de seguridad (L-13):** la ruta es pública. Lo que agrega dice qué variables están puestas y qué propiedades
  faltan (lo que la Spec permite), nunca un valor. C3 lo prueba con cada secreto ficticio y con un CRM y un Calendly
  que devuelven los valores en su error. La caché también acota cuántas veces alguien de afuera puede hacer que la app
  llame a HubSpot o a Calendly.
- **Nivel esperado:** `medio` por regla (`src/app/api/**` y `src/lib/**/*hubspot*`); `alto` por juicio del
  revisor-seguridad según la recepción (L-13). Lo subiría sin discusión: un valor o un tramo de un valor en la
  respuesta o en un log, o cualquier `POST`/`PATCH`/`DELETE` hacia HubSpot o Calendly desde salud. **Corrección
  respecto de la versión anterior:** la tanda ya no sale alta por una migración, porque el SQL de la réplica va en
  `supabase/replica/`, fuera de `supabase/migrations/` (Respuesta RF-93 · P1); el alto de la tanda viene del juicio
  (RF-95 escribe en Calendly de `production`, y este bloque por L-13), como dice `01-spec-INT-1.md` §6.
- **Paso de Sergio (RO-05):** para que `crm_propiedades` deje de decir `no_verificable` en `production`, la clave de
  servicio `Embudo iapro` necesita el permiso `crm.schemas.contacts.read`: en `https://app.hubspot.com/service-keys/52065410`
  → abrir `Embudo iapro` → **Editar** → marcar `crm.schemas.contacts.read` → **Guardar**. Sin él, HubSpot responde 403,
  el campo dice `no_verificable` y nada se rompe. La skill `plataforma-datos` §Token tiene que sumar el mismo alcance:
  vive en `.claude/` y la cambia Sergio (candado).
- **Aviso al verificador (RF-90):** un `no_verificable` queda guardado 24 h, sin relectura anticipada (Respuesta
  RF-94 · P2): si Calendly o HubSpot fallan justo cuando se lee, el campo lo dirá hasta la lectura siguiente o hasta
  que la app se reinicie. Igual con un `no_suscrito` leído justo después de un despliegue y antes de que el arranque
  (RF-95) cree la suscripción: el arranque no toca la caché y se corrige a las 24 h (Respuesta INT-1 · P1).
- **S1** · Un booleano es «la variable tiene valor»; para `supabase` es el criterio de `leerConfigSupabase` (dos
  variables y URL https). Fuente: RF-94 («un booleano por variable del servidor»), `src/lib/supabase.ts`.
- **S2** · Retirado: lo resolvió la Respuesta RF-94 · P1 (C2, C14).
- **S3** · La lectura de propiedades va por el CRM elegido, como método opcional del adaptador (igual que
  `estadoCorreoS1`): así `api.hubapi.com` sigue solo en `hubspot.ts` y `proveedores/`, y `salud.ts` no lee
  `CRM_PROVEEDOR`. Fuente: RNF-08; guardia `n8n-sin-negocio.test.ts` C7 y C9.
- **S4** · «Propio dominio» = `urlSitio(env)` + `/api/calendly` (`SITIO_URL`, `publico.sitioUrl` o
  `RAILWAY_PUBLIC_DOMAIN`; `urlSitio` ya quita la `/` final). Sin dirección no se puede comparar → `no_verificable`.
  Fuente: RF-95; `src/config/publico.ts` líneas 51 a 56.
- **S5** · Retirado: lo resolvió la Respuesta RF-94 · P2 (C13).
- **S6** · `GET /crm/v3/properties/contacts` pide el alcance `crm.schemas.contacts.read`, que la clave de hoy no
  tiene (`docs/guias/tus-pasos.md` §2a, línea 25; recepción, duda 5). Si HubSpot también lo acepta con
  `crm.objects.contacts.read`, el paso de Sergio sobra y nada más cambia.
- **S7** · Se mira la primera página de `webhook_subscriptions` (el constructor puede pedir `count=100`): la cuenta
  tiene pocas suscripciones (una sola hoy, `scripts/calendly-suscribir.mjs`).
- **S8** · Espera máxima de 8 s por llamada, la misma de `supabaseResponde` (`src/lib/supabase.ts`).
- **S9** · La lectura de Calendly vive en `src/lib/salud.ts`: `ProveedorAgenda` (`src/lib/proveedores/agenda.ts`) no
  lee suscripciones, no hay adaptador concreto de Calendly, y RF-95 pide reutilizar la lógica del script, no un
  adaptador. RF-95 (bloque 4) puede importar esta lectura para su «comprueba antes de crear»; si lo hace, tiene en
  cuenta que aquí `suscrito` exige `state: "active"` y RF-95 no cambia su regla de creación (Respuesta RF-95 · P2:
  «RF-95 no la toca»).
- **S10** · `state` ausente cuenta como no activo (C9 d): la Respuesta RF-95 · P2 da `suscrito` «solo con
  `state: active`». Fuente: issue.md §Respuestas RF-95 · P2.

## 7. Preguntas abiertas
- Ninguna. Las dos de la versión anterior (P1, `crm_propiedades` sin token; P2, caché de un `no_verificable`) las
  contestó Sergio (issue.md §Respuestas RF-94 · P1 y P2) y están aplicadas en C2, C13 y C14.

## 8. Fuera de la Spec
- Nada: el issue pide para este bloque solo lo que dice RF-94. Sumar el alcance a la skill `plataforma-datos` es un
  paso de Sergio (§6), no un requisito de la Spec. Que `suscrito` exija `state: "active"` no está en la Spec: lo fija
  la Respuesta RF-95 · P2 y cabe dentro de RF-94 (la Spec no define qué suscripción cuenta).

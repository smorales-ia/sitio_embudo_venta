# Spec · bloque 4/6 · medición por clic de la secuencia (tarea escritura-c)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RN-20 · C1». -->

- **Bloque:** 4/6 · **RF:** RN-20 · **Base:** no

---

<!-- 01-spec-RN-20.md -->
# Spec · tarea escritura-c · bloque 4 · RN-20 · medición por clic de la secuencia SE

Estado: LISTA

- **Interfaz:** `APP` · **Tipo:** feat · **Scope:** `embudo-iapro` · **Issue:** escritura-c (tanda C, bloque 4 de 6)

## 1. Objetivo

Que los eventos que Brevo avisa de los correos de la secuencia SE (etiquetas `se-e1` a `se-e5`) queden medidos en
Supabase: cada evento como fila de `correo_eventos` y el interés del lead (`leads.interes`) calculado por el clic con
las reglas de RN-12. Es para Sergio, que decide a quién llamar primero mirando quién hace clic; la secuencia S1 del
Diagnóstico sigue midiéndose en HubSpot, sin cambios.

## 2. Contexto (fuentes)

- **Spec §6.6 · RN-20** (línea 325, por el mapa): se mide por el clic con las reglas de RN-12, el estado vive en
  Supabase (`interes` en `leads`, eventos en `correo_eventos`); clic en `/agendar` o en el enlace del SaaS, o 2 clics →
  `caliente`; otro clic → `tibio`; decaimiento a 7 y 30 días; las aperturas solo se guardan.
- **Spec §6.6 · RF-53** (línea 320): `/api/email/brevo` (RF-36) escribe en `correo_eventos` los eventos de las etiquetas
  `se-e<n>`; el estado de SE vive **solo** en Supabase.
- **Spec §6.6 · RN-19** (línea 324): quién sale de la secuencia (es el bloque 5, no este).
- **Spec §2.6 · RN-12** (línea 188): un clic no cuenta si llega menos de 2 minutos después del envío o si es en el
  enlace de baja o de la política; clic en `/agendar` o 2 clics → `caliente`; otro clic → `tibio`; `caliente` baja a
  `tibio` a los 7 días sin clic y `tibio` a `frio` a los 30; las aperturas solo se guardan.
- **Spec §2.6 · RF-36** (línea 178): el webhook de Brevo exige `Authorization: Bearer <BREVO_WEBHOOK_TOKEN>` (401 si no
  calza) y acusa con 200, sin escribir, lo que no usa.
- **Spec §6.3 · RF-42** (línea 281) y `supabase/migrations/20261214120000_embudo_escritura.sql`: las columnas
  `leads.correo_ultimo_clic`, `correo_clics`, `interes` y la tabla `correo_eventos` (`lead_id`, `codigo`, `tipo` ∈
  `enviado · apertura · clic · rebote · queja · baja`, `enlace`, `en`) ya existen y están aplicadas en producción.
- **Spec §6.7 · RF-54** (línea 333): el enlace del SaaS (`saasEscrituraUrl`); su token y sus UTM son de la Tanda D.
- `docs/embudo-escritura/01-diseno-construccion.md` líneas 87 (cambio compatible en `src/lib/email/rutas.ts`: los
  eventos con etiqueta `se-e<n>` escriben en Supabase), 109 y 118 (`correo_eventos` = medición por clic, RN-20) y §12.7
  (líneas 346–352: los 5 correos `se-e1`…`se-e5`).
- `docs/embudo-escritura/02-plan-construccion-tandas.md` §4 «Tanda C» (líneas 104–112): este bloque deja
  «`/api/email/brevo` escribiendo `correo_eventos` para las etiquetas `se-e<n>`».
- **RO-02** (`docs/brain/reglas/migraciones.md`): toda migración nueva entra al registro
  `docs/brain/migraciones-aplicadas.md` con estado `pendiente` en el mismo PR.
- **Skills de proyecto:** `plataforma-datos` (el email va en el cuerpo y nunca en la URL; acceso por PostgREST con
  `fetch` y 1 reintento en 429/5xx/red; RLS activo sin políticas y `grant` a `service_role` en la migración; el ambiente
  dev va **sin** `HUBSPOT_TOKEN`), `plataforma-automatizacion` (la app decide, n8n solo transporta y ya manda la
  etiqueta), `stack-app` (tests co-ubicados en `src/lib/**`, `fetch` y reloj simulados), `reglas-proyecto` (ley 21.719:
  ningún dato personal en una URL ni en un log).
- **Orden de los bloques:** `issue.md:16` («3 secuencia SE … 4 eventos de Brevo a Supabase y medición por clic
  (RN-20)»): el bloque 3 construye `src/lib/correos/secuencia-escritura.ts` antes que este.
- **Premisa medida (FA-48):** hoy `manejarEventoBrevo` (`src/lib/email/rutas.ts:307`) escribe **solo** en HubSpot, no
  lee la etiqueta del evento y exige `HUBSPOT_TOKEN`; `clicNoCuenta` (`src/lib/email/secuencia.ts:217`),
  `interesTrasClic` (:169) e `interesDecaido` (:158) ya tienen las reglas de RN-12 y se reutilizan; `pedirSupabase`
  (`src/lib/salidas.ts:71`) es la puerta a PostgREST; `embudo-salidas` ya envía `tags: [salida.etiqueta]`
  (`n8n/codigo/salidas.mjs:28`); `SAAS_ESCRITURA_URL` ya existe (`src/lib/enlaces-saas.ts:19`); la función RPC
  `lead_por_email` (`supabase/migrations/20261216120000_lead_por_email.sql`) **no** devuelve las columnas `correo_*`
  ni `interes`, así que falta una función de lectura para esta medición.

## 3. Alcance

**SÍ**

- Reconocer en el evento de Brevo el código `se-e1`…`se-e5` que viene en `tags` (lista) o en `tag` (texto).
- Un evento con código `se-e<n>` se mide en Supabase, no en HubSpot: busca el lead por email (el email en el cuerpo) e
  inserta una fila en `correo_eventos` (`lead_id`, `codigo`, `tipo`, `enlace`, `en`).
- Mapear el evento de Brevo al `tipo` de `correo_eventos`: `click` → `clic`, `opened`/`unique_opened` → `apertura`,
  `hard_bounce` → `rebote`, `spam` → `queja`, `unsubscribed` → `baja`.
- Un clic que cuenta actualiza `leads`: `correo_clics` + 1, `correo_ultimo_clic` y `interes` (`caliente` si el enlace es
  el de `/agendar` o el del SaaS, o si con este el lead llega a 2 clics; si no, `tibio`).
- Un clic que no cuenta (RN-12: menos de 2 minutos desde `correo_ultimo_envio`, o enlace de `/email/baja` o de
  `/legal/`) no escribe nada.
- Una apertura solo se guarda: deja su fila en `correo_eventos` y no cambia `interes`.
- El decaimiento de RN-12 con el estado de Supabase: `caliente` → `tibio` a los 7 días sin clic, `tibio` → `frio` a los
  30, y se aplica en la pasada de la secuencia SE.
- Los eventos que no traen código `se-e<n>` siguen el camino de la S1 (HubSpot), igual que hoy.
- Camino de error del servidor: sin configuración de Supabase, 503 con su log; con Supabase caído, 502 con su log; un
  email que no está en `leads`, 200 sin escribir. Ningún log lleva el email, el enlace ni una clave.
- Migración nueva con la función de solo lectura `lead_correo_por_email`, con sus `revoke`/`grant`, y su fila
  `pendiente` en el registro de migraciones (RO-02).

**NO**

- Armar, encolar o enviar los 5 correos SE, sus textos y el estado del envío (`correo_secuencia`, `correo_paso`,
  `correo_estado`, `correo_ultimo_envio`, las filas `correo_eventos` de tipo `enviado`) y la pasada que los decide
  (→ bloque 3 · RF-53 · `issue.md:16`).
- Sacar de la secuencia o cambiar `correo_estado`, `correo_agendo_desde` o `consentimiento_marketing` por agendar,
  convertir, baja, rebote o queja, y la baja global (→ bloque 5 · RN-19 · `issue.md:16`).
- Tocar la secuencia S1: ni `src/lib/email/secuencia.ts`, ni las propiedades `iapro_email_*`, ni su estado en HubSpot
  (Spec §2.6, TBD-20). Las funciones de RN-12 se **reutilizan**, no se cambian.
- Crear o cambiar propiedades en HubSpot (decisión D3, skill `plataforma-datos`).
- Tocar `n8n/workflows/**` ni `n8n/codigo/**`: `embudo-salidas` ya manda `tags: [salida.etiqueta]`.
- `src/lib/enlaces-saas.ts` y el token `saas` del enlace del SaaS (→ Tanda D · Spec §6.7 · RF-54): aquí solo se compara
  el origen de `SAAS_ESCRITURA_URL`.
- Columna nueva para la apertura (`correo_ultima_apertura` no existe en §6.3) y cualquier otra columna o tabla nueva:
  la migración de este bloque solo agrega una función de lectura.
- Pantalla: no hay interfaz ni acción de usuario, así que no aplica la Regla D (feedback de progreso) ni hay texto nuevo
  en `src/content/`.

## 4. Archivos a tocar

| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/correos/secuencia-escritura.ts` | modificar | funciones de la medición: código de la etiqueta, tipo del evento, clic que cuenta, interés tras el clic, interés decaído y el registro del evento en Supabase (lectura del lead + `correo_eventos` + PATCH de `leads`); además aplica el decaimiento en la pasada de la secuencia. El archivo lo crea el bloque 3 (RF-53); si al construir no existiera, se crea aquí |
| `src/lib/correos/secuencia-escritura.test.ts` | modificar | tests de C1, C3–C10 |
| `src/lib/email/rutas.ts` | modificar | `manejarEventoBrevo`: lee la etiqueta y, con código `se-e<n>`, mide en Supabase en vez de HubSpot; `HUBSPOT_TOKEN` solo se exige para los eventos de la S1 |
| `src/lib/email/rutas.test.ts` | modificar | tests de C2, C11–C16 |
| `src/app/api/email/brevo/route.ts` | modificar | pasa `leerConfigSupabase(process.env)` a `manejarEventoBrevo` |
| `supabase/migrations/20261221120000_lead_correo_por_email.sql` | crear | función de solo lectura `lead_correo_por_email(p_email text)` → `id, email, correo_secuencia, correo_estado, correo_ultimo_envio, correo_ultimo_clic, correo_clics, interes`; `revoke` a `public, anon, authenticated` y `grant execute` a `service_role` |
| `src/lib/migracion-lead-correo.test.ts` | crear | test de C17 (texto del SQL y fila del registro) |
| `docs/brain/migraciones-aplicadas.md` | modificar | fila de la migración nueva con estado `pendiente` (RO-02) |

## 5. Criterios de aceptación

**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar escritura-c`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no se toca ninguna plantilla copia de producción).

**Del cambio:**

- **C1** · Dado los cuerpos `{"tags":["se-e3"]}`, `{"tag":"[\"se-e3\"]"}`, `{"tags":["s1-e3"]}` y uno sin etiqueta ·
  Cuando se pide el código de la secuencia SE del evento · Entonces los dos primeros dan `"se-e3"` y los dos últimos,
  `null`
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «RN-20 · C1 · el código sale de tags o de tag»
- **C2** · Dado un lead en `leads` con `id = "11111111-1111-4111-8111-111111111111"`, `correo_clics = 0`,
  `correo_ultimo_envio` de hace 3 horas e `interes = "frio"`, y Supabase y el Bearer de Brevo configurados · Cuando
  llega a `POST /api/email/brevo` el evento `{"event":"click","email":"ana@empresa-prueba.cl","tags":["se-e1"],"link":"https://embudo.example.cl/agendar?t=1.x","ts_event":<ahora>}`
  · Entonces la respuesta es 200, hay un `POST` a `<url>/rest/v1/correo_eventos` con
  `{ lead_id: "11111111-1111-4111-8111-111111111111", codigo: "se-e1", tipo: "clic", enlace: "https://embudo.example.cl/agendar?t=1.x", en: <ahora ISO> }`
  y un `PATCH` a `<url>/rest/v1/leads?id=eq.11111111-1111-4111-8111-111111111111` con
  `{ correo_clics: 1, correo_ultimo_clic: <ahora ISO>, interes: "caliente" }`, y ninguna llamada a `api.hubapi.com`
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RN-20 · C2 · un clic en la agenda con etiqueta se-e1 queda en Supabase»
- **C3** · Dado el mismo lead con `correo_clics = 0` y `correo_ultimo_envio` de hace 3 horas · Cuando el clic es en
  `https://embudo.example.cl/escritura/videos` · Entonces el PATCH a `leads` lleva `{ correo_clics: 1, interes: "tibio" }`
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «RN-20 · C3 · el primer clic en otro enlace deja tibio»
- **C4** · Dado el mismo lead con `correo_clics = 1` e `interes = "tibio"` · Cuando el clic es en
  `https://embudo.example.cl/escritura/videos` · Entonces el PATCH a `leads` lleva `{ correo_clics: 2, interes: "caliente" }`
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «RN-20 · C4 · dos clics dejan caliente»
- **C5** · Dado el mismo lead con `correo_clics = 0` · Cuando el clic es en
  `https://juridico.iapro.cl/crear-cuenta?origen=embudo&utm_source=email` · Entonces el PATCH a `leads` lleva
  `{ correo_clics: 1, interes: "caliente" }`
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «RN-20 · C5 · un clic en el enlace del SaaS deja caliente»
- **C6** · Dado el mismo lead con `correo_ultimo_envio` hace 90 segundos, y los clics en
  `https://embudo.example.cl/email/baja?t=1.x` y en `https://embudo.example.cl/legal/privacidad` (con el envío hace 3
  horas) · Cuando llega cada uno de esos tres eventos `click` con etiqueta `se-e2` · Entonces la respuesta es 200 y no
  hay ningún `POST` a `correo_eventos` ni `PATCH` a `leads`
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «RN-20 · C6 · el clic que no cuenta no escribe nada»
- **C7** · Dado el mismo lead con `interes = "tibio"` · Cuando llega el evento `{"event":"unique_opened","tags":["se-e2"]}`
  · Entonces se inserta en `correo_eventos` una fila con `{ codigo: "se-e2", tipo: "apertura" }` y no hay ningún `PATCH`
  a `leads`
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «RN-20 · C7 · la apertura solo se guarda»
- **C8** · Dado el mismo lead · Cuando llegan los eventos `hard_bounce` y `spam` con etiqueta `se-e2` · Entonces se
  inserta en `correo_eventos` una fila con `tipo: "rebote"` y otra con `tipo: "queja"`
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «RN-20 · C8 · rebote y queja quedan como evento»
- **C9** · Dado un lead con `interes = "caliente"` y `correo_ultimo_clic` hace 8 días, otro con `interes = "tibio"` y
  `correo_ultimo_clic` hace 31 días, y otro con `interes = "caliente"` y `correo_ultimo_clic` hace 6 días · Cuando se
  calcula el interés decaído con el reloj simulado · Entonces da `"tibio"`, `"frio"` y `undefined` (sin cambio)
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «RN-20 · C9 · el decaimiento es a 7 y 30 días»
- **C10** · Dado un lead de la secuencia SE con `interes = "caliente"` y `correo_ultimo_clic` hace 8 días · Cuando corre
  la pasada de la secuencia SE que arma los correos pendientes (RF-53) · Entonces entre sus llamadas hay un `PATCH` a
  `<url>/rest/v1/leads?id=eq.<id del lead>` con `{ interes: "tibio" }`
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «RN-20 · C10 · la pasada guarda el interés decaído»
- **C11** · Dado un contacto con `iapro_email_secuencia = "s1"`, `iapro_email_paso = "2"` e `iapro_email_clics = "0"` ·
  Cuando llega el evento `{"event":"click","tags":["s1-e2"],"link":"https://embudo.example.cl/agendar?t=1.x"}` ·
  Entonces hay un upsert a HubSpot con `{ iapro_email_clics: "1", iapro_interes: "caliente" }` y ninguna llamada a la
  URL de Supabase
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RN-20 · C11 · un evento de la S1 sigue midiéndose en HubSpot»
- **C12** · Dado Supabase configurado y `HUBSPOT_TOKEN` sin valor (el ambiente dev) · Cuando llega el evento `click` con
  etiqueta `se-e1` del lead de C2 · Entonces la respuesta es 200, se escribe en `correo_eventos` y en `leads`, y no hay
  ninguna llamada a `api.hubapi.com`
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RN-20 · C12 · la medición de SE no necesita HUBSPOT_TOKEN»
- **C13** · Dado `SUPABASE_URL` y `SUPABASE_SECRET_KEY` sin valor · Cuando llega el evento `click` con etiqueta `se-e1`
  · Entonces la respuesta es 503, el logger recibe
  `{"evento":"email_sin_config","ruta":"/api/email/brevo","falta":"supabase"}` y ese log no contiene
  `ana@empresa-prueba.cl`
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RN-20 · C13 · sin configuración de Supabase responde 503»
- **C14** · Dado un `fetch` simulado que responde 500 a la búsqueda del lead en las dos llamadas · Cuando llega el
  evento `click` con etiqueta `se-e1` · Entonces la respuesta es 502, el logger recibe un JSON con
  `"evento":"email_supabase_fallido"`, `"status":500` e `"intentos":2`, y ese log no contiene
  `ana@empresa-prueba.cl` ni la clave de Supabase
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RN-20 · C14 · Supabase caído responde 502 sin datos personales»
- **C15** · Dado un email que no está en `leads` (la búsqueda devuelve `[]`) · Cuando llega el evento `click` con
  etiqueta `se-e1` · Entonces la respuesta es 200 y no hay ningún `POST` a `correo_eventos` ni `PATCH` a `leads`
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RN-20 · C15 · un email que no está en leads se acusa sin escribir»
- **C16** · Dado el evento `click` con etiqueta `se-e1` del lead de C2 · Cuando se mide · Entonces la búsqueda del lead
  es un `POST` a `<url>/rest/v1/rpc/lead_correo_por_email` con el cuerpo `{"p_email":"ana@empresa-prueba.cl"}`, la clave
  viaja solo en el encabezado `apikey` y ninguna URL llamada contiene `@` ni `ana`
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RN-20 · C16 · el email va en el cuerpo, nunca en la URL»
- **C17** · Dado el texto de `supabase/migrations/20261221120000_lead_correo_por_email.sql` · Cuando se lee el archivo ·
  Entonces contiene `create or replace function public.lead_correo_por_email(p_email text)`, `set search_path = ''`,
  `lower(`, `revoke execute on function public.lead_correo_por_email(text) from public, anon, authenticated` y
  `grant execute on function public.lead_correo_por_email(text) to service_role`; no contiene `security definer`,
  `create policy`, `insert into`, `update public.`, `delete from`, `drop ` ni `alter table`; y
  `docs/brain/migraciones-aplicadas.md` trae una fila con esa ruta y el estado `pendiente`
  · **Verifica:** `src/lib/migracion-lead-correo.test.ts` › «RN-20 · C17 · la función solo lee leads y queda en el registro»

## 6. Riesgos y supuestos

- **Riesgo de datos (irreversible):** cada evento inserta una fila en `correo_eventos` y puede cambiar `correo_clics`,
  `correo_ultimo_clic` e `interes` del lead en el Supabase de **producción**. Las pruebas nunca llaman al proyecto real
  (`fetch` simulado, innegociable 3 de `CLAUDE.md`). La migración se aplica a mano en producción: su fila entra al
  registro con estado `pendiente` (RO-02) y nadie la aplica desde la fábrica.
- **Riesgo de datos (repetición):** Brevo puede reenviar el mismo evento y `correo_eventos` no tiene clave única, así
  que un clic repetido sumaría otro `correo_clics`, igual que hoy en la S1 (`propiedadesEvento`,
  `src/lib/email/secuencia.ts:224`). No se cambia aquí (ver P3).
- **Riesgo de seguridad:** la clave de Supabase va solo en el encabezado `apikey` (`cabecerasSupabase`); los logs llevan
  `status` e `intentos`, nunca el email, el enlace ni la clave (C13, C14, C16); el webhook se sigue verificando con el
  Bearer antes de leer el cuerpo (RF-36).
- **Nivel de riesgo esperado: alto.** Lo fija `supabase/migrations/**` (alto por `riesgo.reglas_proyecto`); además
  `src/app/api/email/brevo/route.ts` es medio por `src/app/api/**` y cambiar lo que se escribe en el CRM/la base sube a
  medio por juicio (skill `plataforma-datos`). No baja de alto.
- **S1** · `src/lib/correos/secuencia-escritura.ts` y su test los crea el bloque 3 (RF-53), que va antes que este
  (`issue.md:16`); si al construir no existieran, este bloque los crea con las funciones de la medición.
- **S2** · Un clic que no cuenta (RN-12) no deja fila en `correo_eventos` ni cambia la medición, como en la S1, donde
  `clicNoCuenta` hace que `propiedadesEvento` devuelva `null` y no se escriba nada (`src/lib/email/secuencia.ts:217`).
- **S3** · La etiqueta de los correos SE es `se-e<n>` y la pone `embudo-salidas` desde `salida.etiqueta`
  (`n8n/codigo/salidas.mjs:28`, Spec RF-53): este bloque no toca el workflow.
- **S4** · El enlace del SaaS se reconoce comparando el origen con `SAAS_ESCRITURA_URL` (`src/lib/enlaces-saas.ts:19`),
  que ya existe; RF-54 (Tanda D) solo le agrega la ruta, el token y los UTM, y el origen no cambia.
- **S5** · La medición se escribe aunque el lead ya no siga activo en la secuencia: RN-20 mide y RN-19 (bloque 5) decide
  quién sigue. Por eso no se filtra por `correo_estado` ni por `correo_secuencia`.
- **S6** · La función `lead_correo_por_email` es nueva y no toca `lead_por_email`, que usa RF-47
  (`src/lib/calendly-webhook.ts:211`): cambiarle el tipo de retorno obligaría a un `drop function` y rompería ese
  camino.
- **S7** · Con código `se-e<n>` el evento se mide solo en Supabase y no se escribe en HubSpot: el estado de SE vive
  **solo** en Supabase (Spec RF-53) y HubSpot no tiene propiedades para esta oferta (decisión D3).

## 7. Preguntas abiertas

- P1 · ¿Un clic que no cuenta (filtro de seguridad, baja o política) debería quedar igual como fila de `correo_eventos`
  para poder auditar cuántos descarta el filtro? · **Bloquea:** no · **Se resuelve con:** Spec RN-12 y RN-20 (hoy se
  aplica S2, el mismo criterio que la S1).
- P2 · ¿El decaimiento lo aplica la pasada de la secuencia SE (RF-53, C10) o una pasada propia con su horario? ·
  **Bloquea:** no · **Se resuelve con:** Spec RN-20 y RF-53, que no nombran la pasada; se usa la de RF-53, igual que la
  S1 lo hace en `manejarPendientesEmail` (`src/lib/email/rutas.ts:192`).
- P3 · ¿Conviene una clave única en `correo_eventos` (lead + código + tipo + momento) para que un evento repetido de
  Brevo no sume otro clic? · **Bloquea:** no · **Se resuelve con:** Spec §6.3, que define la tabla sin esa clave;
  cambiarla es otra migración.

## 8. Fuera de la Spec

- Guardar la apertura en una columna de `leads` (como `iapro_email_ultima_apertura` en la S1): §6.3 no tiene esa
  columna, así que la apertura vive solo en `correo_eventos`.
- Un informe o una vista del interés por lead (la vista `embudo_metrica` de RF-50 no cuenta clics).
- Purgar `correo_eventos` pasado un plazo (la purga a 90 días que define la Tanda E es de redes, Spec §6.9).
- Medir los clics de los avisos de la demo (RF-48) o de los recordatorios (§2.4): no llevan etiqueta `se-e<n>`.

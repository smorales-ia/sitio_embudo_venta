# Spec · bloque 2/3 · webhook de conversión (tarea 125)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-55 · C1». -->

- **Bloque:** 2/3 · **RF:** RF-55, RN-21 · **Base:** no

---

<!-- 01-spec-RF-55.md -->
# Spec · tarea 125 · RF-55 · webhook de conversión del SaaS (`POST /api/conversion`)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #125 (tanda D, bloque 2 de 3, con RN-21)
- **Vuelta de specs:** reescrita con las «Respuestas» del issue (`issue.md:36-38`: RF-55 · P1, P2 y P3).

## 1. Objetivo

Que el SaaS «Escritura en un clic» avise al embudo cuando alguien crea su cuenta, contrata un plan o cancela, y que el
embudo lo registre en Supabase sin que nadie intervenga: encuentra o crea el lead, avanza su etapa de venta, crea o mueve
su negocio del CRM por la cola y lo saca de la secuencia de correos. Sergio ve así en el pipeline la venta cerrada en
línea, también la que nunca pasó por una demo; la persona que compra nunca espera por el embudo.

## 2. Contexto (fuentes)

- **RF-55** (Spec §6.7): `POST /api/conversion`, firma `X-Iapro-Firma` (HMAC-SHA256 de `<t>.<cuerpo>` con
  `CONVERSION_HMAC_SECRET`; 401 si no calza, 503 sin secreto, tolerancia de 5 minutos en `t`); cuerpo
  `{ saas, evento, idExterno, email, plan?, token?, privacidadAceptadaEn? }` validado con zod; busca el lead por token y,
  si no, por email; si no existe lo crea con `oferta = saas`, `consentimiento_marketing = false` y
  `privacidad_aceptada_en` la informada; `cuenta_creada` → `prueba`, `plan_contratado` → `cliente` (guarda `saas_plan`),
  `cuenta_cancelada` → `perdido`; fila en `conversiones` idempotente por `saas + evento + idExterno` (la repetición
  responde 200 sin efectos), `lead_eventos`, salida `crm` para mover el negocio y salida de la secuencia (RN-19).
- **Respuestas** de Sergio en el issue (`issue.md` §Respuestas), que mandan sobre la spec anterior:
  - **RF-55 · P1** (`issue.md:36`): `cuenta_cancelada` no saca de SE (queda C17).
  - **RF-55 · P2** (`issue.md:37`): sin `crm_negocio_id`, con `cuenta_creada` o `plan_contratado`, se encola la salida
    `negocio` (`destino: "crm"`, `tipo: "negocio"`, clave `negocio:<lead.id>`, carga `{ etapa }` con la etapa escrita);
    con `crm_negocio_id`, `encolarMoverNegocio`; con `cuenta_cancelada` y sin negocio, nada. Amplía RF-51 (S8).
  - **RF-55 · P3** (`issue.md:38`): `privacidadAceptadaEn` es obligatorio cuando el lead no existe (422 sin escribir).
  - **RN-21 · P2** (`issue.md:40`): primero se publica el párrafo de RF-60 y después se pone el secreto en Railway.
- **Spec §6.2**: la ruta vive en `src/app/api/conversion/route.ts`. **Spec §6.1** (decisión «El embudo no cobra ni crea
  cuentas»).
- **RF-54** (Spec §6.7): el token `l` es `<id del lead>.<firma>` derivado de `N8N_HMAC_SECRET` con propósito `saas`. Lo
  construye el bloque 1 de esta tanda (`01-spec-RF-54.md` §3 SÍ: `USOS_TOKEN` pasa a `["agendar", "baja", "saas"]`);
  esta spec solo lo **lee**.
- **RN-18** (Spec §6.5): las etapas solo avanzan; `perdido` lo pone el responsable o RF-55 con `cuenta_cancelada`.
  Construida: `src/lib/etapas.ts` (`etapaAAplicar` con origen `"conversion"`, `filtroEtapaAplicable`).
- **RF-51** (Spec §6.5): el negocio nace en «Demo agendada» por la salida `crm` tipo `negocio` y los cambios a `prueba`,
  `cliente` o `perdido` por RF-55 lo mueven (tipo `mover_negocio`); el id queda en `leads.crm_negocio_id`. Construido:
  `encolarSalida` y `encolarMoverNegocio` (`src/lib/salidas.ts:642` y `:675`), `entregarNegocio` (`:307`: con el id ya
  guardado no crea otro; crea en la etapa de la carga) y la columna
  (`supabase/migrations/20261221120000_crm_negocio_id.sql`). La clave `negocio:<lead.id>` es la que ya usa
  `src/lib/calendly-webhook.ts:293`.
- **RN-19** (Spec §6.6): sale de SE quien crea la cuenta o contrata en el SaaS (`convertido`). Construida en
  `src/lib/correos/secuencia-escritura.ts` (`salidaSe` `:273`, `aplicarSalidaSe` `:327`); su spec
  (`escritura-c/01-spec-RN-19.md` §3 NO) deja a esta tanda «disparar la salida `convertido` desde el SaaS».
- **RF-42** (Spec §6.3): tabla `conversiones` con `unique (saas, evento, id_externo)`; `service_role` solo tiene
  `select, insert` sobre ella; triggers `leads_evento_alta`, `leads_evento_cambio`, `leads_crm_alta` y `leads_crm_cambio`
  (incluyen `etapa_venta`) (`supabase/migrations/20261214120000_embudo_escritura.sql:95-146` y `:167-196`;
  `supabase/migrations/20261128200000_leads.sql:76-79`). Ya aplicada en producción (`issue.md:22`).
- **Función `lead_por_email`** (`supabase/migrations/20261216120000_lead_por_email.sql`): `POST /rest/v1/rpc/lead_por_email`
  con el email en el cuerpo; devuelve `id`, `oferta`, `etapa_venta` y datos de contacto, **no** `crm_negocio_id`
  (`issue.md:24`, skill `plataforma-datos`).
- **RNF-07** (Spec §4): `CONVERSION_HMAC_SECRET` solo en el servidor, nunca `NEXT_PUBLIC_`, ningún test ni log imprime
  su valor.
- **RN-05** (Spec §1.3) y `CLAUDE.md` innegociable 1: sin aceptar la política de privacidad no se guarda nada.
- **RN-16** (Spec §6.3): si Supabase o el CRM fallan, nadie se bloquea y nada se pierde.
- **RO-04** (`docs/brain/reglas/salidas.md`): una salida que crea algo que no se deshace se cierra igual y deja rastro.
  Ya la cumple `entregarNegocio`; esta spec solo encola.
- **Diseño** `docs/embudo-escritura/01-diseno-construccion.md` §9 (contrato `{ saas: "escritura", … }`, lead nuevo con
  `oferta = escritura`) y §15 («todo webhook entrante se verifica sobre el cuerpo crudo antes de leerlo y se valida con
  zod; un cuerpo desconocido responde 200 sin escribir (como RF-36)»).
- **Issue** #125: tolerancia parametrizada solo para esta ruta, sin cambiar `TOLERANCIA_FIRMA_S` (`issue.md:26`); secreto
  generado en el test (`issue.md:28`); sin migración nueva (`issue.md:22`).
- Precedente de forma: `src/lib/crm-etapas.ts` (lógica pura con fetch, reloj y logger inyectados) y su ruta delgada
  `src/app/api/crm/etapas/route.ts`.
- Sin adjuntos. Sin ⚠ del mapa en RF-55, RF-51, RN-18 ni RN-19.

## 3. Alcance

**SÍ**

- `manejarConversion(deps)` en `src/lib/conversion.ts` (lógica pura, sin Next.js) y la ruta delgada
  `POST /api/conversion` que le pasa el cuerpo crudo, el encabezado `x-iapro-firma`, `CONVERSION_HMAC_SECRET`
  (`secreto`), `N8N_HMAC_SECRET` (`secretoToken`) y la configuración de Supabase.
- Orden fijo: secreto (503) → firma sobre el cuerpo crudo con tolerancia de 300 s (401) → Supabase configurado (503) →
  JSON (400) → zod (200 sin escribir) → lo demás.
- Tolerancia parametrizable en `verificarFirma` (`src/lib/firma.ts`): la conversión usa 300 s; sin parámetro sigue en
  `TOLERANCIA_FIRMA_S = 180` para Calendly y n8n.
- Repetición: si `conversiones` ya tiene la fila de `saas + evento + idExterno`, 200 sin ninguna otra escritura.
- Búsqueda del lead: por el token (`saas`, verificado con `N8N_HMAC_SECRET`) y, si no hay token, no es válido o su lead
  no existe, por email con `lead_por_email`. La etapa y `crm_negocio_id` se leen con un `GET` a `leads` filtrado por id.
- Lead que no existe: se crea con `oferta` = valor de `saas`, `consentimiento_marketing = false`,
  `privacidad_aceptada_en` = `privacidadAceptadaEn` y la etapa del evento, pidiendo su `id` de vuelta; sin
  `privacidadAceptadaEn`, 422 sin escribir nada.
- Etapa: `cuenta_creada` → `prueba`, `plan_contratado` → `cliente` (y `saas_plan` cuando viene `plan`),
  `cuenta_cancelada` → `perdido`, aplicada solo si `etapaAAplicar(actual, nueva, "conversion")` lo permite y con
  `filtroEtapaAplicable` en el `PATCH`.
- Negocio del CRM, solo cuando la etapa se escribió (lead existente cuya etapa cambió, o lead recién creado):
  - con `crm_negocio_id`: `encolarMoverNegocio` con la etapa escrita;
  - sin `crm_negocio_id` y evento `cuenta_creada` o `plan_contratado`: salida `crm` tipo `negocio`, clave
    `negocio:<lead.id>`, carga `{ etapa }` con la etapa escrita (con `encolarSalida`);
  - sin `crm_negocio_id` y evento `cuenta_cancelada`: ninguna salida.
- Salida de la secuencia: con `cuenta_creada` o `plan_contratado`, `aplicarSalidaSe` con el tipo nuevo `convertido`
  (solo si el lead está `activo` en SE; no toca el consentimiento). Con `cuenta_cancelada`, nada.
- Fila en `conversiones` al final, con `on_conflict=saas,evento,id_externo` y `resolution=ignore-duplicates`.
- Fallo de Supabase: 502 sin detalles, con log que no lleva email, token ni secreto.

**NO**

- Agregar `"saas"` a `USOS_TOKEN` y armar el enlace con `l` (RF-54 · Spec §6.7 · bloque 1 de esta misma tanda #125,
  `01-spec-RF-54.md` §3 SÍ). Aquí solo se llama `leerToken(token, "saas", …)`.
- El `grep` de `mercadopago|tarjeta|password` y el resto de RN-21 (RN-21 · Spec §6.7 · `01-spec-RN-21.md`, bloque 2 de
  esta tanda). Esta spec no cobra, no crea cuentas ni guarda contraseñas.
- Escribir `lead_eventos` o encolar `upsert_contacto` a mano: lo hacen los triggers de `leads` (§2, RF-42).
- Cambiar `oferta`, `consentimiento_marketing` o `privacidad_aceptada_en` de un lead que ya existe.
- Tocar `src/lib/salidas.ts`: `encolarSalida`, `encolarMoverNegocio`, `entregarNegocio`, sus claves, `MAX_INTENTOS` y la
  clave `negocio:<lead.id>` de `src/lib/calendly-webhook.ts` quedan como están.
- Crear el negocio para un lead cuya etapa no cambió, o para `cuenta_cancelada` (`issue.md:37`: «no se estrena un
  negocio ya perdido»).
- Migraciones nuevas o cambios en `supabase/migrations/**`, incluida la función `lead_por_email` (`issue.md:22`).
- Cambiar `TOLERANCIA_FIRMA_S` o el comportamiento de las rutas que ya usan `verificarFirma` (`issue.md:26`).
- Cambiar el Estado de RF-55 (o de cualquier fila) en `docs/_md/**` o regenerar el mapa: lo hace una sesión de Sergio al
  publicar la tanda a `main` (`issue.md:39` y `:41`, Respuestas RN-21 · P1 e INT-1 · P1).
- `content/legal/privacidad.md` (el párrafo de RF-60 lo publica Sergio antes de poner el secreto: `issue.md:40`).
- El lado del SaaS (`smorales-ia/SASS`, su propio issue: `issue.md:30`), incluido que no reintente ante 4xx
  (`issue.md:38`), y la etiqueta de Google Ads (TBD-19).
- Poner `CONVERSION_HMAC_SECRET` en Railway: paso de Sergio (§6).

## 4. Archivos a tocar

| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/conversion.ts` | crear | `manejarConversion`, `RUTA_CONVERSION`, `TOLERANCIA_CONVERSION_S = 300` y el esquema zod del cuerpo |
| `src/lib/conversion.test.ts` | crear | C1 a C3 y C5 a C22 con `fetch`, reloj, `sleep` y logger simulados |
| `src/app/api/conversion/route.ts` | crear | Route Handler `POST` delgado, sin `export const runtime` |
| `src/lib/firma.ts` | modificar | parámetro opcional `toleranciaS` en `verificarFirma` (por defecto `TOLERANCIA_FIRMA_S`) |
| `src/lib/firma.test.ts` | crear | C4 |
| `src/lib/correos/secuencia-escritura.ts` | modificar | `salidaSe("convertido")` → `{ cuerpo: { correo_estado: "convertido" }, soloActivo: true }` |
| `src/lib/correos/secuencia-escritura.test.ts` | modificar | C23 |

## 5. Criterios de aceptación

**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 125`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/125/` · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de las pruebas** (inventados): `ahora = 2026-12-22T15:00:00.000Z`; `CONVERSION_HMAC_SECRET` y
`N8N_HMAC_SECRET` generados en el test con `randomBytes` (dos valores distintos, nunca escritos en el archivo); Supabase
`{ url: "https://abcdefghijklmnopqrst.supabase.co", key: <valor inventado> }` (abajo, `…` = esa URL); lead
`L = 00000000-0000-4000-8000-000000000055`; email `cliente.prueba@ejemplo.cl`; `idExterno: "cuenta-prueba-1"`; cuerpo base
`{ "saas": "escritura", "evento": "cuenta_creada", "idExterno": "cuenta-prueba-1", "email": "cliente.prueba@ejemplo.cl" }`
firmado como `t=<unix de ahora>,v1=<hex de HMAC-SHA256 de "<t>.<cuerpo>">`. «Fetch simulado» responde según URL y método;
salvo que el criterio diga otra cosa, el GET a `conversiones` responde `[]`, el GET a `…/rest/v1/leads?id=eq.<L>…`
responde `[{ "id": L, "etapa_venta": <la del criterio>, "crm_negocio_id": <el del criterio> }]` y las escrituras
responden 201 o 204.

**Del cambio** (solo lo propio de RF-55):

- **C1** · Dado `secreto` sin valor (`CONVERSION_HMAC_SECRET` ausente) y el cuerpo base bien firmado · Cuando se llama
  `manejarConversion` · Entonces responde `{ status: 503, body: { ok: false } }`, el fetch simulado no se llama y el log
  de error trae `{"evento":"conversion_sin_config",…,"falta":"CONVERSION_HMAC_SECRET"}`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C1 · 503 sin secreto»
- **C2** · Dado el cuerpo base y, en tres escenarios, la firma ausente, la firma calculada con otro secreto y la firma
  correcta pero con el cuerpo cambiado en un carácter · Cuando se llama `manejarConversion` · Entonces cada uno responde
  `{ status: 401, body: { ok: false } }` y el fetch simulado no se llama
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C2 · 401 sin firma»
- **C3** · Dado el cuerpo base firmado con `t` = ahora − 290 s y, en otro escenario, con `t` = ahora − 301 s, y el lead
  existente en `demo_hecha` con `crm_negocio_id: "9001"` · Cuando se llama `manejarConversion` · Entonces el de 290 s
  responde `{ status: 200, body: { ok: true } }` (más que los 180 s compartidos) y el de 301 s responde
  `{ status: 401, body: { ok: false } }` sin llamar al fetch; `TOLERANCIA_CONVERSION_S` vale `300`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C3 · tolerancia de 5 minutos solo en la conversión»
- **C4** · Dado un cuerpo `"{}"` firmado con un secreto de prueba · Cuando se llama `verificarFirma` sin `toleranciaS`
  con `t` = ahora − 179 s y con `t` = ahora − 181 s, y con `toleranciaS: 300` y `t` = ahora − 299 s · Entonces devuelve
  `true`, `false` y `true`, y `TOLERANCIA_FIRMA_S` sigue valiendo `180`
  · **Verifica:** `src/lib/firma.test.ts` › «RF-55 · C4 · la tolerancia compartida no cambia»
- **C5** · Dado el cuerpo base bien firmado y `supabase: null` · Cuando se llama `manejarConversion` · Entonces responde
  `{ status: 503, body: { ok: false } }`, el fetch no se llama y el log de error trae
  `{"evento":"conversion_sin_config",…,"falta":"supabase"}`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C5 · 503 sin Supabase»
- **C6** · Dado un cuerpo `no es json` bien firmado · Cuando se llama `manejarConversion` · Entonces responde
  `{ status: 400, body: { ok: false } }` y el fetch no se llama
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C6 · 400 con un cuerpo que no es JSON»
- **C7** · Dado, bien firmados, el cuerpo base con `evento: "cuenta_suspendida"`, otro con `saas: "diagnostico"`, otro
  con `saas: "otro"` y otro sin `email` · Cuando se llama `manejarConversion` con cada uno · Entonces cada uno responde
  `{ status: 200, body: { ok: true } }`, el fetch no se llama y el log trae `{"evento":"conversion_ignorada",…}` sin el
  valor de ningún campo del cuerpo
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C7 · un cuerpo desconocido se acusa con 200 sin escribir»
- **C8** · Dado que el GET a `…/rest/v1/conversiones?` con `saas=eq.escritura`, `evento=eq.cuenta_creada` e
  `id_externo=eq.cuenta-prueba-1` responde una fila · Cuando llega el cuerpo base bien firmado · Entonces responde
  `{ status: 200, body: { ok: true } }` y no hay ninguna llamada `POST` ni `PATCH` a Supabase (ni a `leads`, ni a
  `rpc/lead_por_email`, ni a `salidas`, ni a `conversiones`)
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C8 · repetido no duplica»
- **C9** · Dado `N8N_HMAC_SECRET` de prueba, el cuerpo base con `token` = `firmarToken(L, "saas", <ese secreto>)`,
  ninguna conversión previa y el GET a `…/rest/v1/leads?` con `id=eq.L` que responde
  `[{ "id": L, "etapa_venta": "demo_hecha", "crm_negocio_id": "9001" }]` · Cuando se llama `manejarConversion` ·
  Entonces no se llama a `rpc/lead_por_email`; la URL de ese GET contiene `crm_negocio_id`; hay un `PATCH` a
  `…/rest/v1/leads?id=eq.00000000-0000-4000-8000-000000000055&or=(etapa_venta.is.null,etapa_venta.in.(lead,calificado,demo_agendada,demo_hecha))`
  cuyo cuerpo lleva `"etapa_venta": "prueba"`; ningún `PATCH` lleva `oferta`, `consentimiento_marketing` ni
  `privacidad_aceptada_en`; responde `{ status: 200, body: { ok: true } }`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C9 · cuenta creada → prueba (lead por token)»
- **C10** · Dado el mismo lead (`demo_hecha`, `crm_negocio_id: "9001"`) y, en tres escenarios, un `token` firmado con el
  uso `agendar`, un `token` firmado con otro secreto, y `secretoToken` sin valor (`N8N_HMAC_SECRET` ausente) con el token
  válido · Cuando se llama `manejarConversion` · Entonces en los tres hay un `POST` a `…/rest/v1/rpc/lead_por_email` con
  cuerpo `{ "p_email": "cliente.prueba@ejemplo.cl" }` (que responde `[{ "id": L, "oferta": "escritura", "etapa_venta": "demo_hecha" }]`),
  después un GET a `…/rest/v1/leads?` con `id=eq.L` cuya URL contiene `crm_negocio_id`, la etapa se escribe como en C9 y
  ninguna URL pedida contiene `cliente.prueba` ni `%40`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C10 · token inválido o sin secreto busca por email»
- **C11** · Dado un cuerpo sin `token`, con `evento: "plan_contratado"`, `plan: "mensual"`, y el lead en `prueba` con
  `crm_negocio_id: "9001"` (encontrado por `lead_por_email`) · Cuando se llama `manejarConversion` · Entonces hay un
  `PATCH` a
  `…/leads?id=eq.00000000-0000-4000-8000-000000000055&or=(etapa_venta.is.null,etapa_venta.in.(lead,calificado,demo_agendada,demo_hecha,prueba))`
  con `"etapa_venta": "cliente"`, algún `PATCH` a una URL que empieza con
  `…/leads?id=eq.00000000-0000-4000-8000-000000000055` lleva `"saas_plan": "mensual"`, y responde 200 `{ ok: true }`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C11 · plan contratado → cliente»
- **C12** · Dado `evento: "plan_contratado"`, `idExterno: "pago-prueba-2"`, `plan: "anual"` y el lead ya en `cliente` con
  `crm_negocio_id: "9001"` · Cuando se llama `manejarConversion` · Entonces algún `PATCH` a
  `…/leads?id=eq.00000000-0000-4000-8000-000000000055` lleva `"saas_plan": "anual"`, ningún cuerpo de `PATCH` lleva
  `etapa_venta` y no hay ningún `POST` a `…/rest/v1/salidas?on_conflict=clave`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C12 · un plan nuevo de un cliente guarda el plan sin mover etapa»
- **C13** · Dado `evento: "cuenta_cancelada"` y el lead en `prueba` con `crm_negocio_id: "9001"` · Cuando se llama
  `manejarConversion` · Entonces hay un `PATCH` a
  `…/leads?id=eq.00000000-0000-4000-8000-000000000055&etapa_venta=not.eq.perdido` con `"etapa_venta": "perdido"`, ningún
  `PATCH` lleva `correo_estado`, y responde 200 `{ ok: true }`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C13 · cuenta cancelada → perdido»
- **C14** · Dado `evento: "cuenta_creada"`, `idExterno: "cuenta-prueba-9"` y el lead ya en `cliente` con
  `crm_negocio_id: null` · Cuando se llama `manejarConversion` · Entonces ningún cuerpo de `PATCH` lleva `etapa_venta`, no
  hay ningún `POST` a `…/rest/v1/salidas?on_conflict=clave` (ni `negocio` ni `mover_negocio`: la etapa no se escribió),
  sí hay el `POST` a `conversiones` de C18 y responde 200 `{ ok: true }` (RN-18: nunca retrocede)
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C14 · una cuenta creada no retrocede a un cliente»
- **C15** · Dado el escenario de C9 (lead con `crm_negocio_id: "9001"`) · Cuando se llama `manejarConversion` · Entonces
  hay exactamente un `POST` a `…/rest/v1/salidas?on_conflict=clave`, con un `Prefer` que contiene
  `resolution=ignore-duplicates` y cuerpo
  `{ "destino": "crm", "tipo": "mover_negocio", "clave": "mover_negocio:00000000-0000-4000-8000-000000000055:prueba", "carga": { "etapa": "prueba" }, "lead_id": "00000000-0000-4000-8000-000000000055" }`;
  y en el escenario de C13, el mismo con la etapa `perdido` en la clave y en la carga; en ninguno de los dos hay un `POST`
  a `salidas` con `"tipo": "negocio"`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C15 · con negocio, el cambio de etapa encola moverlo»
- **C16** · Dado el lead en `calificado` con `crm_negocio_id: null` y, en tres escenarios, `evento: "cuenta_creada"`,
  `evento: "plan_contratado"` y `evento: "cuenta_cancelada"` · Cuando se llama `manejarConversion` · Entonces en el
  primero hay exactamente un `POST` a `…/rest/v1/salidas?on_conflict=clave`, con un `Prefer` que contiene
  `resolution=ignore-duplicates` y cuerpo
  `{ "destino": "crm", "tipo": "negocio", "clave": "negocio:00000000-0000-4000-8000-000000000055", "carga": { "etapa": "prueba" }, "lead_id": "00000000-0000-4000-8000-000000000055" }`;
  en el segundo, el mismo con `"carga": { "etapa": "cliente" }`; en el tercero el `PATCH` escribe `"etapa_venta": "perdido"`
  y no hay ningún `POST` a `salidas`; en ninguno de los tres hay un `POST` a `salidas` con `"tipo": "mover_negocio"`; los
  tres responden 200 `{ ok: true }`
  · **Respuesta:** issue.md §Respuestas RF-55 · P2
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C16 · sin negocio, la cuenta o el plan lo crean en su etapa»
- **C17** · Dado el escenario de C9 (`cuenta_creada`) y el de C11 (`plan_contratado`) · Cuando se llama
  `manejarConversion` · Entonces en cada uno hay un `PATCH` a
  `…/leads?id=eq.00000000-0000-4000-8000-000000000055&correo_secuencia=eq.se&correo_estado=eq.activo` cuyo cuerpo es
  exactamente `{ "correo_estado": "convertido" }`; en el escenario de C13 (`cuenta_cancelada`) esa llamada no existe
  · **Respuesta:** issue.md §Respuestas RF-55 · P1
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C17 · detiene la secuencia»
- **C18** · Dado el escenario de C11 · Cuando se llama `manejarConversion` · Entonces la última llamada a Supabase es un
  `POST` a `…/rest/v1/conversiones?on_conflict=saas,evento,id_externo` con un `Prefer` que contiene
  `resolution=ignore-duplicates` (nunca `merge-duplicates`) y cuerpo
  `{ "saas": "escritura", "evento": "plan_contratado", "id_externo": "cuenta-prueba-1", "email": "cliente.prueba@ejemplo.cl", "plan": "mensual" }`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C18 · la conversión queda registrada al final»
- **C19** · Dado `lead_por_email` que responde `[]`, sin `token`, con `privacidadAceptadaEn: "2026-12-22T14:58:00.000Z"`,
  el `POST` a `…/rest/v1/leads` que responde 201 `[{ "id": L }]` y, en dos escenarios, `evento: "cuenta_creada"` y
  `evento: "cuenta_cancelada"` · Cuando se llama `manejarConversion` · Entonces en los dos hay un `POST` a
  `…/rest/v1/leads` con un `Prefer` que contiene `return=representation` y cuyo cuerpo lleva
  `"email": "cliente.prueba@ejemplo.cl"`, `"oferta": "escritura"`, `"consentimiento_marketing": false` y
  `"privacidad_aceptada_en": "2026-12-22T14:58:00.000Z"`, con `"etapa_venta": "prueba"` en el primero y `"perdido"` en el
  segundo; en el primero hay después exactamente un `POST` a `…/salidas?on_conflict=clave` con cuerpo
  `{ "destino": "crm", "tipo": "negocio", "clave": "negocio:00000000-0000-4000-8000-000000000055", "carga": { "etapa": "prueba" }, "lead_id": "00000000-0000-4000-8000-000000000055" }`;
  en el segundo no hay ningún `POST` a `salidas`; los dos terminan con el `POST` a `conversiones` y responden 200
  `{ ok: true }`
  · **Respuesta:** issue.md §Respuestas RF-55 · P2
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C19 · crea el lead si no existe»
- **C20** · Dado `lead_por_email` que responde `[]` y el cuerpo base sin `privacidadAceptadaEn` · Cuando se llama
  `manejarConversion` · Entonces responde `{ status: 422, body: { ok: false } }`, no hay ningún `POST` a `…/leads`, ni a
  `…/salidas`, ni a `…/conversiones`, ni ningún `PATCH`, y el log trae `{"evento":"conversion_sin_privacidad",…}` sin el
  email
  · **Respuesta:** issue.md §Respuestas RF-55 · P3
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C20 · sin privacidad aceptada no se guarda nada»
- **C21** · Dado, en un escenario, `lead_por_email` que responde 500 dos veces y, en otro, el escenario de C9 con el
  `POST` a `conversiones` respondiendo 500 dos veces · Cuando se llama `manejarConversion` (con `sleep` simulado) ·
  Entonces los dos responden `{ status: 502, body: { ok: false } }` y el log de error trae
  `{"evento":"conversion_supabase_fallido",…}`; en el primero no hay `POST` a `conversiones`; en ningún escenario de
  C1 a C21 un log contiene `cliente.prueba@ejemplo.cl`, el token ni el valor de ninguno de los dos secretos
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C21 · Supabase caído responde 502 sin datos en el log»
- **C22** · Dado los escenarios de C9, C13, C16 y C19 · Cuando se llama `manejarConversion` · Entonces ninguna URL pedida
  contiene `/rest/v1/lead_eventos` y ningún `POST` a `salidas` lleva `"tipo": "upsert_contacto"` (los dejan los triggers
  de `leads`); y el archivo `src/app/api/conversion/route.ts` contiene `request.text()`, `x-iapro-firma`,
  `CONVERSION_HMAC_SECRET`, `N8N_HMAC_SECRET` y `leerConfigSupabase`, y no contiene `export const runtime`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C22 · el historial y la copia al CRM quedan a los triggers y la
  ruta es delgada»; además `grep -rn "NEXT_PUBLIC_CONVERSION" src` no imprime nada (RNF-07)
- **C23** · Dado `salidaSe` de `src/lib/correos/secuencia-escritura.ts` · Cuando se llama con `"convertido"`, `"baja"` y
  `"apertura"` · Entonces devuelve `{ cuerpo: { correo_estado: "convertido" }, soloActivo: true }`,
  `{ cuerpo: { correo_estado: "baja", consentimiento_marketing: false }, soloActivo: false }` y `null`
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «RF-55 · C23 · convertido saca de SE solo a un activo»

## 6. Riesgos y supuestos

- **Riesgo de datos (irreversible, base):** la ruta inserta en `leads` y en `conversiones` del Supabase **iapro de
  PRODUCCIÓN** (proyecto `embudo-iapro`). `service_role` no puede borrar ni cambiar filas de `conversiones` (solo
  `select, insert`), así que una fila mala se queda. Lo contienen la firma (sin `CONVERSION_HMAC_SECRET` la ruta responde
  503 y no escribe nada) y el 422 sin privacidad (C20).
- **Riesgo de datos (irreversible, CRM):** ahora RF-55 también encola **crear** un negocio en el portal **52065410 de
  HubSpot** (no hay portal de pruebas), y un negocio creado no se borra solo. Lo contienen la clave única
  `negocio:<lead.id>` (una sola salida de creación por lead, la misma que usa Calendly) y `entregarNegocio`, que con
  `crm_negocio_id` ya guardado cierra sin crear y tras crear se cierra `hecha` aunque no pueda guardar el id (RO-04).
  Esta spec no toca esa lógica (§3 NO). Clave de `encolarMoverNegocio`: `mover_negocio:<lead>:<etapa>`, así que un lead
  que vuelve a `prueba` después de `perdido` no mueve el negocio otra vez (la salida repetida se ignora).
- **Riesgo de seguridad:** secreto nuevo de webhook. La firma se verifica sobre el cuerpo crudo antes de parsear, en
  tiempo constante (`verificarFirma`), y la ventana más larga (300 s) vale solo para esta ruta (C3, C4). El email solo
  viaja en el cuerpo de `rpc/lead_por_email` y de los `POST`, nunca en una URL ni en un log (C10, C21).
- **Riesgo legal (ley 21.719):** el embudo pasa a recibir del SaaS el email y el plan. Por la Respuesta RN-21 · P2
  (`issue.md:40`), Sergio **primero** publica el párrafo de `content/legal/privacidad.md` (RF-60) y **después** pone
  `CONVERSION_HMAC_SECRET` en Railway production; hasta entonces la ruta responde 503 y no guarda nada.
- **Nivel esperado: medio.** Lo sube `src/app/api/conversion/route.ts` (`src/app/api/**`, contrato) y el juicio de las
  skills: `plataforma-automatizacion` («un Route Handler nuevo que reciba webhooks → al menos medio») y
  `plataforma-datos` («cambiar qué se escribe en HubSpot … es al menos medio»: aquí se encola crear y mover negocios).
  Lo subiría a alto tocar `supabase/migrations/**`, `docs/_md/**`, `content/legal/**` o cualquier `CLAUDE.md`; tocar
  `src/lib/salidas.ts` lo dejaría en medio. En la tanda completa, el nivel lo fija el bloque de integración.
- **Paso de Sergio (después de RF-60):** en Railway → proyecto `embudo-iapro` → ambiente `production` → servicio de la
  app → «Variables» → «New Variable» `CONVERSION_HMAC_SECRET` con el mismo valor que en el gestor de secretos del SaaS
  (diseño §14).
- **S1** · `oferta = saas` significa el **valor** del campo `saas` del cuerpo (hoy `"escritura"`): diseño §9 («lo crea
  con `oferta = escritura`») y el issue del SaaS en `02-plan-construccion-tandas.md` («`saas: "escritura"`»).
- **S2** · `saas` solo acepta las ofertas que son un SaaS: hoy `escritura` (`OFERTAS` de `src/lib/lead.ts` sin
  `diagnostico`); otro valor es un cuerpo desconocido (C7). Fuente: diseño §9 («Para un SaaS futuro: una fila nueva de
  `oferta`»).
- **S3** · `lead_eventos` y la copia del contacto al CRM los dejan los triggers de `leads` al insertar y al cambiar
  `etapa_venta` (§2, RF-42); la app no los escribe (C22), como ya hace `src/lib/crm-etapas.ts:10-11`. El trigger
  `leads_crm_alta` encola la copia del contacto de un lead nuevo antes de que RF-55 encole su `negocio`.
- **S4** · El token se lee con `leerToken(token, "saas", N8N_HMAC_SECRET)`, que existe cuando el bloque 1 (RF-54) suma
  `"saas"` a `USOS_TOKEN`; sin `N8N_HMAC_SECRET` la búsqueda va por email (C10). Fuente: Spec RF-54 («derivado de
  `N8N_HMAC_SECRET` con propósito `saas`»). Por la Respuesta RF-54 · P1 (`issue.md:34`) el botón de `/escritura/gracias`
  y el del descarte van sin `l`: el camino principal de unión es el email.
- **S5** · La idempotencia se mira **antes** de escribir y la fila de `conversiones` se inserta **al final**: así un
  fallo a mitad de camino responde 502, el SaaS reintenta y los efectos se repiten sin duplicarse (la etapa no se
  repite por RN-18, las salidas por su clave, SE solo sale de `activo`). `ignore-duplicates` porque `service_role` no
  tiene `update` sobre `conversiones` (migración, línea 117).
- **S6** · `crm_negocio_id` se lee con un `GET` a `leads` por id porque `lead_por_email` no lo devuelve y esta tanda no
  cambia la función ni migra (`issue.md:22`; `supabase/migrations/20261216120000_lead_por_email.sql:8-23`).
- **S7** · JSON que zod rechaza → 200 sin escribir (diseño §15, «como RF-36»); texto que no es JSON → 400, como
  `src/lib/email/rutas.ts:395` en RF-36.
- **S8** · **Amplía RF-51** (Respuesta RF-55 · P2, `issue.md:37`, que pide anotarlo como supuesto): RF-51 describe el
  negocio que nace en «Demo agendada»; con esta tanda un lead que llega a `prueba` o `cliente` por el SaaS sin haber
  agendado también tiene su negocio, creado directamente en esa etapa. Motivo de Sergio: vender sin demo es el camino
  principal de la oferta y un cliente que paga tiene que aparecer en el pipeline. La fila de RF-51 en la Spec la
  actualiza la sesión de Sergio al publicar a `main` (`issue.md:41`).
- **S9** · «La etapa escrita» (`issue.md:37`) es la que `etapaAAplicar` aprobó y se mandó en el `PATCH`, o la del lead
  recién creado; si la etapa no cambia (C12, C14) no se encola ni `negocio` ni `mover_negocio`.
- **S10** · `saas_plan` se escribe cada vez que `plan_contratado` trae `plan`, aunque la etapa no cambie (C12): Spec
  RF-55 «`plan_contratado` → `cliente` (guarda `saas_plan`)».

## 7. Preguntas abiertas

- P1 · La clave `negocio:<lead.id>` es la misma que encola Calendly al agendar. Si un lead agenda y convierte antes de
  que la cola cree el negocio (pasada cada 10 min), o si la salida `negocio` de Calendly terminó `fallida`, la de RF-55 se
  ignora por clave repetida: en el primer caso el negocio nace en «Demo agendada» y queda ahí hasta la siguiente
  conversión; en el segundo no se crea. ¿Se acepta ese borde? La spec sigue la Respuesta al pie de la letra. ·
  **Bloquea:** no · **Se resuelve con:** `issue.md:37` (fija la clave) y `src/lib/calendly-webhook.ts:293`.

## 8. Fuera de la Spec

- Guardar `saas_cuenta_id` (el diseño §4.1 lo nombra como «lo que el SaaS informó», pero RF-55 solo pide `saas_plan`).
- Un aviso a Sergio cuando llega una conversión (correo o mensaje): la Spec no lo pide.
- Cambiar la `oferta` de un lead del Diagnóstico que compra el SaaS: RF-55 solo fija la oferta al crear el lead.
- Que el SaaS no reintente ante 4xx y siempre mande `privacidadAceptadaEn` para un lead nuevo: va en el issue del lado
  del SaaS (`issue.md:38`).

---

<!-- 01-spec-RN-21.md -->
# Spec · tarea 125 · bloque 2 · RN-21 · el embudo no cobra, no crea cuentas y no le pasa datos personales al SaaS

Estado: LISTA

- **Interfaz:** `APP` · **Tipo:** feat · **Scope:** `embudo-iapro` · **Issue:** #125 (tanda D, bloque 2 de 3, junto con RF-55)
- **Versión:** reescrita con las «Respuestas» del issue (`issue.md` §Respuestas, 23-dic-2026). Aplican a esta spec
  RN-21 · P1 (C7, §3 NO) y RN-21 · P2 (C6, §6); RF-54 · P1 y P2 y RF-55 · P2 ajustan los datos de C1 y C3.

## 1. Objetivo

Dejar comprobado, con pruebas que corren en el gate, que la relación del embudo con el SaaS «Escritura en un clic» es
solo el enlace de entrada (RF-54) y el webhook de conversión (RF-55): el embudo nunca cobra, nunca crea la cuenta, nunca
guarda contraseñas ni datos de pago y el SaaS no recibe del embudo ningún dato personal, solo el token y los UTM. Es
para Sergio (ley 21.719) y para quien conecte un SaaS futuro con el mismo contrato.

## 2. Contexto (fuentes)

- **Spec §6.7 · RN-21** (línea 338, por el mapa; sin ⚠): la regla y su criterio verificable:
  `grep -r "mercadopago\|tarjeta\|password" src/lib/enlaces-saas.ts src/lib/conversion.ts` no encuentra nada, y
  `src/lib/enlaces-saas.test.ts` («nunca el email»).
- **Spec §6.7 · RF-54** (línea 333): el enlace `<saasEscrituraUrl>/crear-cuenta?origen=embudo&l=<token>&utm_*`; el
  token es `<id del lead>.<firma>` con propósito `saas` y nunca lleva email ni nombre; sin lead va sin `l`. Lo construye
  el bloque 1 de esta tanda con `enlaceEntradaSaas({ utm, token }, base)` (`01-spec-RF-54.md` §3 SÍ).
- **Spec §6.7 · RF-55** (línea 334): `POST /api/conversion` firmado con `CONVERSION_HMAC_SECRET` (503 sin secreto),
  cuerpo `{ saas, evento, idExterno, email, plan?, token?, privacidadAceptadaEn? }` validado con zod, fila en
  `conversiones`, `lead_eventos`, salida `crm` y salida de la secuencia. Lo construye este mismo bloque con
  `manejarConversion(deps)` de `src/lib/conversion.ts` y la ruta delgada `src/app/api/conversion/route.ts`
  (`01-spec-RF-55.md` §3 SÍ).
- **Spec §6.7** (línea 329): el pago (Mercado Pago), la prueba sin tarjeta, `/precios` y la bienvenida viven en el
  SaaS; «el embudo solo entrega y recibe».
- **Spec §3 · RF-60** (línea 203, pendiente): la política de privacidad dirá que el embudo recibe del SaaS el estado de
  la cuenta (email y plan). **Spec §4 · RNF-07** (línea 215): `CONVERSION_HMAC_SECRET` solo en el servidor.
- `CLAUDE.md` línea 50 (innegociable 1): un proveedor nuevo de datos se agrega a `content/legal/privacidad.md` antes de
  usarlo.
- `docs/embudo-escritura/01-diseno-construccion.md` §9 (enlace y webhook son todo el contrato; el pago y la cuenta son
  del SaaS) y §15 («El SaaS no recibe datos del embudo (solo el token)»).
- `supabase/migrations/20261214120000_embudo_escritura.sql` líneas 95–104: columnas de `conversiones` (`id`, `saas`,
  `evento`, `id_externo`, `email`, `plan`, `recibido_en`); ninguna para contraseña ni pago.
- `supabase/migrations/20261216120000_lead_por_email.sql`: la búsqueda por email devuelve, entre otros, `nombre`,
  `empresa` y `telefono` del lead (por eso C5 vigila que no vuelvan al SaaS).
- `src/lib/salidas.ts:642-693`: `encolarSalida` y `encolarMoverNegocio` mandan a `salidas` solo `destino`, `tipo`,
  `clave`, `carga` y `lead_id`; la carga del negocio es `{ etapa }`.
- **Pedido:** `issue.md:14` (requisitos RF-54, RF-55, RN-21), `issue.md:16` (RN-21 va en el bloque 2 con RF-55),
  `issue.md:30` («El embudo nunca cobra ni crea cuentas: solo el enlace de entrada y el webhook de conversión»).
- **Respuestas** (`issue.md` §Respuestas): **RN-21 · P1** (`issue.md:39`: el cambio de «Estado» en `docs/_md/**` y
  `pnpm spec:mapa` no van en ningún bloque; INT-1 lo deja como paso del responsable) · **RN-21 · P2** (`issue.md:40`:
  primero se publica el párrafo de RF-60 y después se pone el secreto; mientras tanto la ruta responde 503 y no recibe
  nada) · **RF-54 · P1 y P2** (`issue.md:34-35`: los botones de `/escritura/gracias` y del descarte van sin `l`, a
  `crear-cuenta?origen=embudo&utm_*` con `utm_content` `escritura-gracias` y `escritura-descarte`) · **RF-55 · P2**
  (`issue.md:37`: sin `crm_negocio_id`, `cuenta_creada` y `plan_contratado` encolan la salida `negocio` con carga
  `{ etapa }`).
- **Skills de proyecto:** `stack-app` (cada Route Handler valida con zod e ignora campos desconocidos; tests co-ubicados
  en `src/lib/`), `plataforma-datos` y `plataforma-automatizacion` (`fetch` simulado siempre), `reglas-proyecto`
  (ley 21.719: ningún dato personal en una URL).
- **Premisa medida (FA-48, 23-dic-2026):** `src/lib/enlaces-saas.ts` hoy solo arma el enlace anónimo
  (`enlacePruebaEscritura`) y el de precios, y no contiene `mercadopago`, `tarjeta` ni `password` (Grep sin
  coincidencias, también sin distinguir mayúsculas). `src/lib/enlaces-saas.test.ts`, `src/lib/conversion.ts`,
  `src/lib/conversion.test.ts` y `src/app/api/conversion/route.ts` **no existen** (Glob): el primero lo crea RF-54
  (bloque 1) y los tres últimos RF-55 (este bloque). `src/content/escritura.ts` y `src/content/email-escritura.ts`
  dicen «sin tarjeta» (textos de interfaz): no son archivos de esta regla y no se tocan.

## 3. Alcance

**SÍ**

- El enlace al SaaS que arma `src/lib/enlaces-saas.ts` (con lead vía `enlaceEntradaSaas`, sin lead vía
  `enlaceEntradaSaas` con `token: null` —los botones de gracias y descarte— y anónimo vía `enlacePruebaEscritura`) solo
  lleva los parámetros `origen`, `l` (solo con lead) y `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`; ningún
  valor lleva el email, el nombre ni el teléfono.
- `src/lib/enlaces-saas.ts` y `src/lib/conversion.ts` no contienen `mercadopago`, `tarjeta` ni `password` (ni en el
  código ni en los comentarios).
- `POST /api/conversion` no guarda ni reenvía una contraseña o un dato de pago que el SaaS mande de más: esos campos se
  ignoran y no aparecen en ninguna llamada a Supabase ni en los logs.
- `POST /api/conversion` no llama al SaaS ni a un medio de pago: el embudo solo recibe.
- La respuesta de `POST /api/conversion` no devuelve al SaaS datos personales del lead que el embudo ya tenía (nombre,
  empresa, teléfono).
- Sin `CONVERSION_HMAC_SECRET` la conversión no recibe nada: 503, sin ninguna llamada a Supabase y sin dejar en los logs
  lo que el SaaS mandó (es el estado de producción hasta que se publique RF-60).

**NO**

- Agregar el token `l`, el propósito `saas` en `src/lib/email/token.ts`, los UTM de los botones de gracias y descarte o
  cambiar cómo se arma la URL (→ #125 bloque 1 · `01-spec-RF-54.md` §3 SÍ · Spec §6.7 RF-54). Este bloque solo prueba lo
  que el bloque 1 dejó; si C1 o C2 fallan por el enlace, el arreglo mínimo va en `src/lib/enlaces-saas.ts` (fila de §4).
- La firma, el esquema zod, las etapas, la idempotencia, `lead_eventos`, la creación del negocio y las salidas de la
  conversión (→ #125 este mismo bloque · `01-spec-RF-55.md` §3 SÍ · Spec §6.7 RF-55). RN-21 no agrega comportamiento:
  solo vigila lo que RF-55 construye.
- Tocar `src/lib/firma.ts`, `src/lib/email/token.ts`, `src/lib/salidas.ts`, `src/lib/correos/secuencia-escritura.ts`
  o cualquier migración: no hacen falta para esta regla.
- Cambiar los textos «sin tarjeta» de `src/content/escritura.ts` y `src/content/email-escritura.ts`: son textos de
  interfaz y RN-21 no los nombra.
- El párrafo de la política de privacidad sobre lo que el embudo recibe del SaaS (RF-60 · Spec §3, tanda E, que este
  pedido no trae, `issue.md:14`); no se toca `content/legal/`. Su orden frente al secreto es un paso del responsable
  (§6 · Respuesta RN-21 · P2).
- Cambiar la columna «Estado» de RN-21 (ni de ninguna fila) en `docs/_md/` y regenerar `docs/brain/spec-mapa.md`: no va
  en este bloque ni en ningún otro de la tanda; lo hace una sesión del responsable al publicar a `main` (C7 ·
  `issue.md` §Respuestas RN-21 · P1 e INT-1 · P1).
- La etiqueta de Google Ads (TBD-19, `issue.md:30`) y el lado del SaaS (`smorales-ia/SASS`, `issue.md:30`).
- Pantalla: no hay interfaz nueva ni acción de usuario, así que no aplica la Regla D ni hay texto nuevo en `src/content/`.

## 4. Archivos a tocar

| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/enlaces-saas.test.ts` | modificar | test de C1. El archivo lo crea el bloque 1 (RF-54); si al construir no existiera, se crea aquí |
| `src/lib/conversion.test.ts` | modificar | tests de C2 a C6. Lo crea RF-55 en este mismo bloque |
| `src/lib/conversion.ts` | modificar | lo crea RF-55 en este bloque; RN-21 solo exige que cumpla C2 a C6 (sin lógica propia) |
| `src/app/api/conversion/route.ts` | modificar | lo crea RF-55 en este bloque; RN-21 solo exige que no agregue nada que rompa C3 a C6 |
| `src/lib/enlaces-saas.ts` | modificar | sin cambio previsto: solo si C1 o C2 fallan con lo que dejó el bloque 1 |

## 5. Criterios de aceptación

**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 125`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no se toca ninguna plantilla copia de producción).

**Datos de las pruebas** (inventados): lead `11111111-1111-4111-8111-111111111111` con email `ana@empresa-prueba.cl`,
nombre «Ana Prueba», empresa «Notaría Prueba» y teléfono `+56 9 1111 1111`; `CONVERSION_HMAC_SECRET` y
`N8N_HMAC_SECRET` generados en el test con `randomBytes` (nunca escritos en el archivo); Supabase
`{ url: "https://supabase.ejemplo.cl", key: <valor inventado> }`; reloj, `sleep` y logger simulados. «Fetch simulado»
responde según URL y método: `POST …/rest/v1/rpc/lead_por_email` responde
`[{ "id": "11111111-1111-4111-8111-111111111111", "oferta": "escritura", "etapa_venta": "demo_hecha", "email": "ana@empresa-prueba.cl", "nombre": "Ana Prueba", "empresa": "Notaría Prueba", "telefono": "+56 9 1111 1111" }]`;
un GET a `…/rest/v1/leads?` responde ese mismo lead sin `crm_negocio_id`; el GET a `conversiones` responde `[]`; las
escrituras responden 201 o 204.

**Del cambio:**

- **C1** · Dado `token = firmarToken("11111111-1111-4111-8111-111111111111", "saas", N8N_HMAC_SECRET de prueba)`, la
  base `https://saas.ejemplo.cl` y la búsqueda de la visita
  `?utm_source=ig&utm_content=reel-1&email=ana%40empresa-prueba.cl&nombre=Ana%20Prueba&telefono=%2B56911111111` ·
  Cuando se arman tres enlaces: `enlaceEntradaSaas({ utm: { source: "email", medium: "se", campaign: "secuencia-se", content: "se-e3" }, token }, base)`,
  `enlaceEntradaSaas({ utm: { source: "sitio_web", medium: "referral", content: "escritura-gracias" }, token: null }, base)`
  y `enlacePruebaEscritura(<esa búsqueda>, base)` · Entonces en los tres las claves de la consulta son un subconjunto de
  `origen`, `l`, `utm_source`, `utm_medium`, `utm_campaign` y `utm_content`; ninguno contiene `@` ni `%40`; ningún
  parámetro salvo `l` contiene `ana`, `Ana`, `Prueba` ni `911111111`; el primero trae `l` con la forma
  `11111111-1111-4111-8111-111111111111.<firma base64url>` (un solo punto, nada más) y los otros dos no traen `l`
  · **Respuesta:** issue.md §Respuestas RF-54 · P1 y P2 (gracias y descarte sin `l`)
  · **Verifica:** `src/lib/enlaces-saas.test.ts` › «RN-21 · C1 · nunca el email»
- **C2** · Dado el texto de `src/lib/enlaces-saas.ts` y de `src/lib/conversion.ts` · Cuando se buscan las palabras
  `mercadopago`, `tarjeta` y `password` sin distinguir mayúsculas · Entonces no hay ninguna coincidencia en ninguno de
  los dos archivos (código ni comentarios)
  · **Verifica:** `src/lib/conversion.test.ts` › «RN-21 · C2 · sin cobro ni contraseñas en el código», y el comando de
  la Spec `grep -r "mercadopago\|tarjeta\|password" src/lib/enlaces-saas.ts src/lib/conversion.ts` no imprime nada y
  sale con código 1 (con código 2 falta uno de los archivos: también es FAIL)
- **C3** · Dado los datos de las pruebas · Cuando se llama `manejarConversion` con el cuerpo, firmado con
  `CONVERSION_HMAC_SECRET` y vigente,
  `{ "saas": "escritura", "evento": "cuenta_creada", "idExterno": "cuenta-prueba-1", "email": "ana@empresa-prueba.cl", "password": "Clave-Prueba-123", "tarjeta": "4111 1111 1111 1111", "cvv": "987" }`
  · Entonces el `status` es el mismo que con ese cuerpo sin `password`, `tarjeta` ni `cvv`; ninguna URL ni ningún cuerpo
  de las llamadas a `fetch` (tampoco los `POST` a `…/rest/v1/salidas?on_conflict=clave`) contiene `password`,
  `tarjeta`, `cvv`, `Clave-Prueba-123`, `4111 1111 1111 1111` ni `4111111111111111`; ninguna línea del logger contiene
  esos textos; y el `POST` a `https://supabase.ejemplo.cl/rest/v1/conversiones` no lleva ninguna clave fuera de `saas`,
  `evento`, `id_externo`, `email`, `plan` y `recibido_en`
  · **Verifica:** `src/lib/conversion.test.ts` › «RN-21 · C3 · no guarda contraseñas ni datos de pago»
- **C4** · Dado los datos de las pruebas · Cuando se llama `manejarConversion`, firmados, con los eventos
  `cuenta_creada`, `plan_contratado` (con `"plan": "plan-prueba"`) y `cuenta_cancelada` del mismo email, cada uno con su
  `idExterno` · Entonces todas las llamadas a `fetch` van a `https://supabase.ejemplo.cl/`; ninguna va a
  `juridico.iapro.cl` (la URL del SaaS de `src/config/publico.ts`) ni a un host que contenga `mercadopago`: el embudo no
  crea la cuenta ni cobra
  · **Verifica:** `src/lib/conversion.test.ts` › «RN-21 · C4 · el embudo solo recibe: no llama al SaaS ni a un medio de pago»
- **C5** · Dado los datos de las pruebas · Cuando se llama `manejarConversion`, firmado, con el evento `cuenta_creada`
  sin `password`, `tarjeta` ni `cvv` · Entonces `JSON.stringify(body)` de la respuesta no contiene `Ana Prueba`,
  `Notaría Prueba`, `+56 9 1111 1111`, `911111111` ni `ana@empresa-prueba.cl`
  · **Verifica:** `src/lib/conversion.test.ts` › «RN-21 · C5 · la respuesta no le devuelve al SaaS datos del lead»
- **C6** · Dado `secreto` sin valor (`CONVERSION_HMAC_SECRET` ausente) y el cuerpo de C3 firmado con un secreto de
  prueba · Cuando se llama `manejarConversion` · Entonces responde `{ status: 503, body: { ok: false } }`, el fetch
  simulado no se llama ni una vez y ninguna línea del logger contiene `ana@empresa-prueba.cl`, `Clave-Prueba-123`,
  `4111 1111 1111 1111` ni `cuenta-prueba-1`: hasta que el responsable ponga el secreto, el embudo no recibe ni guarda
  nada del SaaS
  · **Respuesta:** issue.md §Respuestas RN-21 · P2
  · **Verifica:** `src/lib/conversion.test.ts` › «RN-21 · C6 · sin secreto no recibe nada del SaaS»
- **C7** · Dado la rama de la tanda con este bloque construido · Cuando se corre
  `git diff --name-only origin/dev...HEAD -- 'docs/_md' 'docs/brain/spec-mapa.md' ':(exclude).fabrica'` · Entonces no
  imprime nada: ni la Spec ni su mapa cambian en la tanda (el «Estado» de RN-21 lo cambia el responsable al publicar)
  · **Respuesta:** issue.md §Respuestas RN-21 · P1
  · **Verifica:** el comando de arriba, salida vacía. Es un comando y no un test porque mide el diff de la rama, no el
  comportamiento del código

## 6. Riesgos y supuestos

- **Riesgo de datos (irreversible):** este bloque no escribe nada por sí mismo; las escrituras en `leads`,
  `conversiones`, `lead_eventos` y `salidas` del Supabase iapro de **PRODUCCIÓN** son de RF-55 y solo ocurren cuando el
  SaaS llame con el secreto real (`service_role` no puede borrar filas de `conversiones`). Las pruebas usan `fetch`
  simulado y secretos generados en el test (innegociable 3 de `CLAUDE.md`, `issue.md:28`); nunca llaman a
  `<ref>.supabase.co`, a HubSpot ni al SaaS. No hay escrituras al orquestador (n8n).
- **Riesgo de seguridad:** C3 cierra la puerta a que un campo de más del SaaS (contraseña, tarjeta) termine en la base,
  en la cola o en un log; C1, a que el enlace lleve un dato personal en la URL (ley 21.719); C6, a que el embudo reciba
  algo antes de tener el aviso legal. `CONVERSION_HMAC_SECRET` nunca en el repo ni en los tests (RNF-07).
- **Riesgo legal (ley 21.719) y paso del responsable, en este orden** (Respuesta RN-21 · P2, `CLAUDE.md` innegociable 1,
  Spec RF-60):
  1. Publicar en `content/legal/privacidad.md` el párrafo de RF-60 que dice que el embudo recibe del SaaS el email y el
     plan (tanda E, fuera de esta tanda).
  2. **Después**, Sergio entra a Railway → proyecto `embudo-iapro` → ambiente `production` → servicio de la app →
     «Variables» → «New Variable», nombre `CONVERSION_HMAC_SECRET`, con el mismo valor que el SaaS (diseño §14).
  Mientras no esté el secreto, la ruta responde 503 y no recibe nada (C6): es el comportamiento esperado en el
  intertanto, no una falla.
- **Nivel de riesgo esperado: medio** para este bloque, por `src/app/api/conversion/route.ts` (capa de servidor,
  `src/app/api/**`) y por el juicio de `plataforma-automatizacion` (un Route Handler nuevo que recibe webhooks, al menos
  medio). Lo subiría a **alto** tocar `docs/_md/**`, `content/legal/**`, una migración o un `CLAUDE.md`; ninguno está en
  §4 y C7 vigila que la Spec no cambie (Respuesta RN-21 · P1).
- **S1** · `enlaceEntradaSaas` y `src/lib/enlaces-saas.test.ts` los deja el bloque 1 (RF-54), que va antes
  (`issue.md:16`); la firma de la función es la de `01-spec-RF-54.md` §3. Si el bloque 1 la nombró distinto o quedó
  parcial, C1 se prueba con la función del enlace con lead que haya y el arreglo mínimo va en `src/lib/enlaces-saas.ts`.
- **S2** · La búsqueda de C2 en vitest no distingue mayúsculas (más estricta que el `grep` de la Spec, que sí distingue):
  RN-21 prohíbe contraseñas y datos de pago sin importar cómo se escriban. Un comentario como «sin tarjeta» en esos dos
  archivos también falla.
- **S3** · El esquema zod de RF-55 ignora los campos desconocidos (skill `stack-app` §Pantalla y servidor), así que un
  cuerpo con `password` o `tarjeta` de más recibe el mismo `status` que sin ellos (C3), sin que RN-21 fije cuál es.
- **S4** · `conversiones` guarda el email que manda el SaaS (columna `email`, línea 100 de la migración): es lo que el
  SaaS informa, no algo que el embudo le entregue, y RN-21 no lo prohíbe.
- **S5** · La salida `negocio` que RF-55 encola para un lead sin `crm_negocio_id` (Respuesta RF-55 · P2) lleva carga
  `{ etapa }` y va a la cola `salidas` de Supabase, no al SaaS: C3 y C4 la cubren igual que a `mover_negocio`. Lo que
  la cola mande después a HubSpot no es el SaaS y queda fuera de RN-21.

## 7. Preguntas abiertas

Ninguna. Las dos de la versión anterior (RN-21 · P1 y P2) las respondió el responsable y quedaron en C7 y C6.

## 8. Fuera de la Spec

- Una lista de palabras prohibidas más amplia («contraseña», «Mercado Pago» con espacio, «cvv», «webpay») en la
  búsqueda de C2: la Spec nombra solo `mercadopago`, `tarjeta` y `password`.
- Extender la búsqueda de C2 a `src/app/api/conversion/route.ts` u otros archivos: la Spec nombra solo
  `src/lib/enlaces-saas.ts` y `src/lib/conversion.ts`.

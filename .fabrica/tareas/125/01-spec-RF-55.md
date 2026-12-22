# Spec · tarea 125 · RF-55 · webhook de conversión del SaaS (`POST /api/conversion`)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #125 (tanda D, bloque 2 de 3, con RN-21)

## 1. Objetivo

Que el SaaS «Escritura en un clic» avise al embudo cuando alguien crea su cuenta, contrata un plan o cancela, y que el
embudo lo registre en Supabase sin intervención de nadie: encuentra o crea el lead, avanza su etapa de venta, mueve el
negocio del CRM por la cola y lo saca de la secuencia de correos. Lo usa Sergio para ver la venta cerrada en línea; la
persona que compra nunca se entera ni espera por el embudo.

## 2. Contexto (fuentes)

- **RF-55** (Spec §6.7): `POST /api/conversion`, firma `X-Iapro-Firma` (HMAC-SHA256 de `<t>.<cuerpo>` con
  `CONVERSION_HMAC_SECRET`; 401 si no calza, 503 sin secreto, tolerancia de 5 minutos en `t`); cuerpo
  `{ saas, evento, idExterno, email, plan?, token?, privacidadAceptadaEn? }` validado con zod; busca el lead por token y,
  si no, por email; si no existe lo crea con `oferta = saas`, `consentimiento_marketing = false` y
  `privacidad_aceptada_en` la informada; `cuenta_creada` → `prueba`, `plan_contratado` → `cliente` (guarda `saas_plan`),
  `cuenta_cancelada` → `perdido`; fila en `conversiones` idempotente por `saas + evento + idExterno` (la repetición
  responde 200 sin efectos), `lead_eventos`, salida `crm` para mover el negocio y salida de la secuencia (RN-19).
- **Spec §6.2** (línea 274): la ruta vive en `src/app/api/conversion/route.ts`. **Spec §6.1** (decisión «El embudo no
  cobra ni crea cuentas»).
- **RF-54** (Spec §6.7): el token `l` es `<id del lead>.<firma>` derivado de `N8N_HMAC_SECRET` con propósito `saas`. Lo
  construye el bloque 1 de esta tanda (recepción «Bloques de la tanda»); esta spec solo lo **lee**.
- **RN-18** (Spec §6.5): las etapas solo avanzan; `perdido` lo pone el responsable o RF-55 con `cuenta_cancelada`.
  Construida: `src/lib/etapas.ts` (`etapaAAplicar` con origen `"conversion"`, `filtroEtapaAplicable`).
- **RF-51** (Spec §6.5): los cambios de `etapa_venta` a `prueba`, `cliente` o `perdido` por RF-55 mueven el negocio
  (salida `crm`, tipo `mover_negocio`). Construida: `encolarMoverNegocio` de `src/lib/salidas.ts` (tanda C,
  `.fabrica/tareas/escritura-c/01-spec-RF-51.md` §3 NO: «quién llama a `encolarMoverNegocio`: el webhook de conversión»).
- **RN-19** (Spec §6.6): sale de SE quien crea la cuenta o contrata en el SaaS (`convertido`). Construida la regla en
  `src/lib/correos/secuencia-escritura.ts` (`aplicarSalidaSe`, `salidaSe`, `transicionSe`); su spec
  (`escritura-c/01-spec-RN-19.md` §3 NO) deja a esta tanda «disparar la salida `convertido` desde el SaaS».
- **RF-42** (Spec §6.3): tabla `conversiones` con `unique (saas, evento, id_externo)` y `evento in ('cuenta_creada',
  'plan_contratado', 'cuenta_cancelada')`; `service_role` solo tiene `select, insert` sobre ella; triggers
  `leads_evento_cambio` (incluye `etapa_venta`) y `leads_crm_alta` / `leads_crm_cambio` (incluye `etapa_venta`)
  (`supabase/migrations/20261214120000_embudo_escritura.sql:95-146` y `:167-196`); `leads_evento_alta` al insertar
  (`supabase/migrations/20261128200000_leads.sql:76-79`). Ya aplicada en producción (issue.md:22).
- **Función `lead_por_email`** (`supabase/migrations/20261216120000_lead_por_email.sql`): búsqueda por email en el cuerpo
  de `POST /rest/v1/rpc/lead_por_email`, nunca en la URL (issue.md:24, skill `plataforma-datos`).
- **RNF-07** (Spec §4): `CONVERSION_HMAC_SECRET` solo en el servidor, nunca `NEXT_PUBLIC_`, ningún test ni log imprime
  su valor.
- **RN-05** (Spec §1.3) y `CLAUDE.md` innegociable 1: sin aceptar la política de privacidad no se guarda nada.
- **RN-16** (Spec §6.3): si Supabase o el CRM fallan, nadie se bloquea y nada se pierde.
- **Diseño** `docs/embudo-escritura/01-diseno-construccion.md` §9 (contrato: `{ saas: "escritura", … }`, lead nuevo con
  `oferta = escritura`) y §15 («todo webhook entrante se verifica sobre el cuerpo crudo antes de leerlo y se valida con
  zod; un cuerpo desconocido responde 200 sin escribir (como RF-36)»).
- **Issue** #125: tolerancia parametrizada solo para esta ruta, sin cambiar `TOLERANCIA_FIRMA_S` (issue.md:26); secreto
  generado en el test (issue.md:28); sin migración nueva (issue.md:22).
- **RO-04** (`docs/brain/reglas/salidas.md`): aplica solo a lo que crea algo que no se deshace en una herramienta
  externa; aquí no se crea nada afuera (el negocio lo mueve la cola).
- Precedente de forma: `src/lib/crm-etapas.ts` (lógica pura con fetch, reloj y logger inyectados) y su ruta delgada
  `src/app/api/crm/etapas/route.ts`.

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
  no existe, por email con `lead_por_email`.
- Lead que no existe: se crea con `oferta` = valor de `saas`, `consentimiento_marketing = false`,
  `privacidad_aceptada_en` = `privacidadAceptadaEn` y la etapa del evento; sin `privacidadAceptadaEn`, 422 sin escribir.
- Etapa: `cuenta_creada` → `prueba`, `plan_contratado` → `cliente` (y `saas_plan` cuando viene `plan`),
  `cuenta_cancelada` → `perdido`, aplicada solo si `etapaAAplicar(actual, nueva, "conversion")` lo permite y con
  `filtroEtapaAplicable` en el `PATCH`.
- Movimiento del negocio: `encolarMoverNegocio` con la etapa escrita, solo para un lead que ya existía y cuya etapa
  cambió.
- Salida de la secuencia: con `cuenta_creada` o `plan_contratado`, `aplicarSalidaSe` con el tipo nuevo `convertido`
  (solo si el lead está `activo` en SE; no toca el consentimiento).
- Fila en `conversiones` al final, con `on_conflict=saas,evento,id_externo` y `resolution=ignore-duplicates`.
- Fallo de Supabase: 502 sin detalles, con log que no lleva email, token ni secreto.

**NO**

- Agregar `"saas"` a `USOS_TOKEN` y armar el enlace con `l` (RF-54 · Spec §6.7 · bloque 1 de esta misma tanda #125,
  recepción «Bloques de la tanda»). Aquí solo se llama `leerToken(token, "saas", …)`.
- El `grep` de `mercadopago|tarjeta|password` y el resto de RN-21 (RN-21 · Spec §6.7 · su propia spec del bloque 2 de
  esta tanda, tanda.md «Specs de la fase solo specs»). Esta spec no cobra, no crea cuentas ni guarda contraseñas.
- Escribir `lead_eventos` o encolar `upsert_contacto` a mano: lo hacen los triggers de `leads` (§2, RF-42).
- Cambiar `oferta`, `consentimiento_marketing` o `privacidad_aceptada_en` de un lead que ya existe.
- Crear el negocio del CRM para un lead que nunca agendó, o tocar `src/lib/salidas.ts`, `encolarMoverNegocio`, su clave
  o `MAX_INTENTOS`.
- Migraciones nuevas o cambios en `supabase/migrations/**` (issue.md:22).
- Cambiar `TOLERANCIA_FIRMA_S` o el comportamiento de las rutas que ya usan `verificarFirma` (issue.md:26).
- Cambiar el Estado de RF-55 en la Spec (`docs/_md/**`, riesgo alto) o regenerar el mapa: el issue solo pide corregir
  §6.8 (issue.md:18), que no es de este bloque; el cambio de Spec de la tanda va en un solo lugar, el bloque de
  integración (INT-1, aún sin spec), y si no lo toma queda como pendiente del PR. Precedente: tanda C
  (`escritura-c/01-spec-INT-1.md:264`).
- `content/legal/privacidad.md` (el párrafo del estado de la cuenta es RF-60 · Spec §3 · tanda E, sin número de issue:
  `docs/embudo-escritura/02-plan-construccion-tandas.md` §Tanda E).
- El lado del SaaS (`smorales-ia/SASS`, su propio issue: issue.md:30) y la etiqueta de Google Ads (TBD-19).
- Poner `CONVERSION_HMAC_SECRET` en Railway: paso de Sergio (§6).

## 4. Archivos a tocar

| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/conversion.ts` | crear | `manejarConversion`, `RUTA_CONVERSION`, `TOLERANCIA_CONVERSION_S = 300` y el esquema zod del cuerpo |
| `src/lib/conversion.test.ts` | crear | C1 a C3 y C5 a C21 con `fetch`, reloj, `sleep` y logger simulados |
| `src/app/api/conversion/route.ts` | crear | Route Handler `POST` delgado, sin `export const runtime` |
| `src/lib/firma.ts` | modificar | parámetro opcional `toleranciaS` en `verificarFirma` (por defecto `TOLERANCIA_FIRMA_S`) |
| `src/lib/firma.test.ts` | crear | C4 |
| `src/lib/correos/secuencia-escritura.ts` | modificar | `salidaSe("convertido")` → `{ cuerpo: { correo_estado: "convertido" }, soloActivo: true }` |
| `src/lib/correos/secuencia-escritura.test.ts` | modificar | C22 |

## 5. Criterios de aceptación

**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 125`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/125/` · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de las pruebas** (inventados): `ahora = 2026-12-22T15:00:00.000Z`; `CONVERSION_HMAC_SECRET` y
`N8N_HMAC_SECRET` generados en el test con `randomBytes` (dos valores distintos, nunca escritos en el archivo); Supabase
`{ url: "https://abcdefghijklmnopqrst.supabase.co", key: <valor inventado> }`; lead `00000000-0000-4000-8000-000000000055`;
email `cliente.prueba@ejemplo.cl`; `idExterno: "cuenta-prueba-1"`; cuerpo base
`{ "saas": "escritura", "evento": "cuenta_creada", "idExterno": "cuenta-prueba-1", "email": "cliente.prueba@ejemplo.cl" }`
firmado como `t=<unix de ahora>,v1=<hex de HMAC-SHA256 de "<t>.<cuerpo>">`. «Fetch simulado» responde según URL y método;
salvo que el criterio diga otra cosa, el GET a `conversiones` responde `[]` y las escrituras responden 201 o 204.

**Del cambio** (solo lo propio de RF-55):

- **C1** · Dado `secreto` sin valor (`CONVERSION_HMAC_SECRET` ausente) y el cuerpo base bien firmado · Cuando se llama
  `manejarConversion` · Entonces responde `{ status: 503, body: { ok: false } }`, el fetch simulado no se llama y el log
  de error trae `{"evento":"conversion_sin_config",…,"falta":"CONVERSION_HMAC_SECRET"}`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C1 · 503 sin secreto»
- **C2** · Dado el cuerpo base y, en tres escenarios, la firma ausente, la firma calculada con otro secreto y la firma
  correcta pero con el cuerpo cambiado en un carácter · Cuando se llama `manejarConversion` · Entonces cada uno responde
  `{ status: 401, body: { ok: false } }` y el fetch simulado no se llama
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C2 · 401 sin firma»
- **C3** · Dado el cuerpo base firmado con `t` = ahora − 290 s y, en otro escenario, con `t` = ahora − 301 s, y un lead
  existente en `demo_hecha` · Cuando se llama `manejarConversion` · Entonces el de 290 s responde
  `{ status: 200, body: { ok: true } }` (más que los 180 s compartidos) y el de 301 s responde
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
- **C8** · Dado que el GET a `https://abcdefghijklmnopqrst.supabase.co/rest/v1/conversiones?` con
  `saas=eq.escritura`, `evento=eq.cuenta_creada` e `id_externo=eq.cuenta-prueba-1` responde una fila · Cuando llega el
  cuerpo base bien firmado · Entonces responde `{ status: 200, body: { ok: true } }` y no hay ninguna llamada `POST` ni
  `PATCH` a Supabase (ni a `leads`, ni a `rpc/lead_por_email`, ni a `salidas`, ni a `conversiones`)
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C8 · repetido no duplica»
- **C9** · Dado `N8N_HMAC_SECRET` de prueba, el cuerpo base con `token` = `firmarToken(<id del lead>, "saas", <ese
  secreto>)`, ninguna conversión previa y el GET a `…/rest/v1/leads?` con `id=eq.00000000-0000-4000-8000-000000000055`
  que responde `[{ "id": "00000000-0000-4000-8000-000000000055", "etapa_venta": "demo_hecha" }]` · Cuando se llama
  `manejarConversion` · Entonces no se llama a `rpc/lead_por_email`; hay un `PATCH` a
  `…/rest/v1/leads?id=eq.00000000-0000-4000-8000-000000000055&or=(etapa_venta.is.null,etapa_venta.in.(lead,calificado,demo_agendada,demo_hecha))`
  cuyo cuerpo lleva `"etapa_venta": "prueba"`; ningún `PATCH` lleva `oferta`, `consentimiento_marketing` ni
  `privacidad_aceptada_en`; responde `{ status: 200, body: { ok: true } }`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C9 · cuenta creada → prueba (lead por token)»
- **C10** · Dado el mismo lead y, en tres escenarios, un `token` firmado con el uso `agendar`, un `token` firmado con
  otro secreto, y `secretoToken` sin valor (`N8N_HMAC_SECRET` ausente) con el token válido · Cuando se llama
  `manejarConversion` · Entonces en los tres hay un `POST` a `…/rest/v1/rpc/lead_por_email` con cuerpo
  `{ "p_email": "cliente.prueba@ejemplo.cl" }` (que responde el lead en `demo_hecha`), la etapa se escribe como en C9 y
  ninguna URL pedida contiene `cliente.prueba` ni `%40`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C10 · token inválido o sin secreto busca por email»
- **C11** · Dado un cuerpo sin `token`, con `evento: "plan_contratado"`, `plan: "mensual"`, y `lead_por_email` que
  responde el lead en `prueba` · Cuando se llama `manejarConversion` · Entonces hay un `PATCH` a
  `…/leads?id=eq.00000000-0000-4000-8000-000000000055&or=(etapa_venta.is.null,etapa_venta.in.(lead,calificado,demo_agendada,demo_hecha,prueba))`
  con `"etapa_venta": "cliente"`, algún `PATCH` a una URL que empieza con
  `…/leads?id=eq.00000000-0000-4000-8000-000000000055` lleva `"saas_plan": "mensual"`, y responde 200 `{ ok: true }`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C11 · plan contratado → cliente»
- **C12** · Dado `evento: "plan_contratado"`, `idExterno: "pago-prueba-2"`, `plan: "anual"` y el lead ya en `cliente`
  · Cuando se llama `manejarConversion` · Entonces algún `PATCH` a `…/leads?id=eq.00000000-0000-4000-8000-000000000055`
  lleva `"saas_plan": "anual"`, ningún cuerpo de `PATCH` lleva `etapa_venta` y no hay ningún `POST` a
  `…/rest/v1/salidas?on_conflict=clave`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C12 · un plan nuevo de un cliente guarda el plan sin mover etapa»
- **C13** · Dado `evento: "cuenta_cancelada"` y el lead en `prueba` · Cuando se llama `manejarConversion` · Entonces hay un
  `PATCH` a `…/leads?id=eq.00000000-0000-4000-8000-000000000055&etapa_venta=not.eq.perdido` con
  `"etapa_venta": "perdido"`, ningún `PATCH` lleva `correo_estado`, y responde 200 `{ ok: true }`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C13 · cuenta cancelada → perdido»
- **C14** · Dado `evento: "cuenta_creada"`, `idExterno: "cuenta-prueba-9"` y el lead ya en `cliente` · Cuando se llama
  `manejarConversion` · Entonces ningún cuerpo de `PATCH` lleva `etapa_venta`, no hay ningún `POST` a
  `…/rest/v1/salidas?on_conflict=clave`, sí hay el `POST` a `conversiones` de C17 y responde 200 `{ ok: true }` (RN-18:
  nunca retrocede)
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C14 · una cuenta creada no retrocede a un cliente»
- **C15** · Dado el escenario de C9 · Cuando se llama `manejarConversion` · Entonces hay un `POST` a
  `https://abcdefghijklmnopqrst.supabase.co/rest/v1/salidas?on_conflict=clave` con
  `Prefer: resolution=ignore-duplicates,return=minimal` y cuerpo
  `{ "destino": "crm", "tipo": "mover_negocio", "clave": "mover_negocio:00000000-0000-4000-8000-000000000055:prueba", "carga": { "etapa": "prueba" }, "lead_id": "00000000-0000-4000-8000-000000000055" }`;
  y en el escenario de C13, el mismo con la etapa `perdido` en la clave y en la carga
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C15 · el cambio de etapa encola mover el negocio»
- **C16** · Dado el escenario de C9 (`cuenta_creada`) y el de C11 (`plan_contratado`) · Cuando se llama
  `manejarConversion` · Entonces en cada uno hay un `PATCH` a
  `…/leads?id=eq.00000000-0000-4000-8000-000000000055&correo_secuencia=eq.se&correo_estado=eq.activo` cuyo cuerpo es
  exactamente `{ "correo_estado": "convertido" }`; en el escenario de C13 (`cuenta_cancelada`) esa llamada no existe
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C16 · detiene la secuencia»
- **C17** · Dado el escenario de C11 · Cuando se llama `manejarConversion` · Entonces la última llamada a Supabase es un
  `POST` a `…/rest/v1/conversiones?on_conflict=saas,evento,id_externo` con un `Prefer` que contiene
  `resolution=ignore-duplicates` (nunca `merge-duplicates`) y cuerpo
  `{ "saas": "escritura", "evento": "plan_contratado", "id_externo": "cuenta-prueba-1", "email": "cliente.prueba@ejemplo.cl", "plan": "mensual" }`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C17 · la conversión queda registrada al final»
- **C18** · Dado `lead_por_email` que responde `[]`, sin `token`, con `privacidadAceptadaEn: "2026-12-22T14:58:00.000Z"`
  y `evento: "cuenta_creada"` · Cuando se llama `manejarConversion` · Entonces hay un `POST` a `…/rest/v1/leads` cuyo
  cuerpo lleva `"email": "cliente.prueba@ejemplo.cl"`, `"oferta": "escritura"`, `"consentimiento_marketing": false`,
  `"privacidad_aceptada_en": "2026-12-22T14:58:00.000Z"` y `"etapa_venta": "prueba"`; no hay `POST` a
  `…/salidas?on_conflict=clave`; hay el `POST` a `conversiones`; responde 200 `{ ok: true }`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C18 · crea el lead si no existe»
- **C19** · Dado `lead_por_email` que responde `[]` y el cuerpo base sin `privacidadAceptadaEn` · Cuando se llama
  `manejarConversion` · Entonces responde `{ status: 422, body: { ok: false } }`, no hay ningún `POST` a `…/leads` ni a
  `…/conversiones` ni ningún `PATCH`, y el log trae `{"evento":"conversion_sin_privacidad",…}` sin el email
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C19 · sin privacidad aceptada no se guarda nada»
- **C20** · Dado, en un escenario, `lead_por_email` que responde 500 dos veces y, en otro, el escenario de C9 con el
  `POST` a `conversiones` respondiendo 500 dos veces · Cuando se llama `manejarConversion` (con `sleep` simulado) ·
  Entonces los dos responden `{ status: 502, body: { ok: false } }` y el log de error trae
  `{"evento":"conversion_supabase_fallido",…}`; en el primero no hay `POST` a `conversiones`; en ningún escenario de
  C1 a C20 un log contiene `cliente.prueba@ejemplo.cl`, el token ni el valor de ninguno de los dos secretos
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C20 · Supabase caído responde 502 sin datos en el log»
- **C21** · Dado los escenarios de C9, C13 y C18 · Cuando se llama `manejarConversion` · Entonces ninguna URL pedida
  contiene `/rest/v1/lead_eventos` y ningún `POST` a `salidas` lleva `"tipo": "upsert_contacto"` (los dejan los triggers
  de `leads`); y el archivo `src/app/api/conversion/route.ts` contiene `request.text()`, `x-iapro-firma`,
  `CONVERSION_HMAC_SECRET`, `N8N_HMAC_SECRET` y `leerConfigSupabase`, y no contiene `export const runtime`
  · **Verifica:** `src/lib/conversion.test.ts` › «RF-55 · C21 · el historial y la copia al CRM quedan a los triggers y la
  ruta es delgada»; además `grep -rn "NEXT_PUBLIC_CONVERSION" src` no imprime nada (RNF-07)
- **C22** · Dado `salidaSe` de `src/lib/correos/secuencia-escritura.ts` · Cuando se llama con `"convertido"`, `"baja"` y
  `"apertura"` · Entonces devuelve `{ cuerpo: { correo_estado: "convertido" }, soloActivo: true }`,
  `{ cuerpo: { correo_estado: "baja", consentimiento_marketing: false }, soloActivo: false }` y `null`
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «RF-55 · C22 · convertido saca de SE solo a un activo»

## 6. Riesgos y supuestos

- **Riesgo de datos (irreversible):** la ruta inserta en `leads` y en `conversiones` del Supabase **iapro de
  PRODUCCIÓN** (proyecto `embudo-iapro`). `service_role` no puede borrar ni cambiar filas de `conversiones` (solo
  `select, insert`), así que una fila mala se queda. Lo contienen la firma (sin `CONVERSION_HMAC_SECRET` la ruta responde
  503 y no escribe nada) y el 422 sin privacidad (C19).
- **Riesgo de datos (CRM):** el movimiento del negocio sale por la cola hacia el portal **52065410 de HubSpot** (no hay
  portal de pruebas). La clave de `encolarMoverNegocio` es `mover_negocio:<lead>:<etapa>`: un lead que vuelve a
  `prueba` después de `perdido` no mueve el negocio otra vez (la salida repetida se ignora). Esta spec no cambia esa
  clave (§3 NO).
- **Riesgo de seguridad:** secreto nuevo de webhook. La firma se verifica sobre el cuerpo crudo antes de parsear, en
  tiempo constante (`verificarFirma`), y la ventana más larga (300 s) vale solo para esta ruta (C3, C4). El email solo
  viaja en el cuerpo de `rpc/lead_por_email` y de los `POST`, nunca en una URL ni en un log (C10, C20).
- **Riesgo legal (ley 21.719):** el embudo pasa a recibir del SaaS el email y el plan. `CLAUDE.md` innegociable 1 y
  RF-60 piden que `content/legal/privacidad.md` lo diga antes de usarlo; ese párrafo es de la tanda E. Por eso
  **Sergio pone `CONVERSION_HMAC_SECRET` en Railway production (y en el Doppler del SaaS) solo después de publicar
  RF-60**; hasta entonces la ruta responde 503 y no guarda nada.
- **Nivel esperado: medio.** Lo sube `src/app/api/conversion/route.ts` (`src/app/api/**`, contrato) y el juicio de la
  skill `plataforma-automatizacion` («un Route Handler nuevo que reciba webhooks → al menos medio»). Lo subiría a alto
  tocar `supabase/migrations/**`, `docs/_md/**`, `content/legal/**` o cualquier `CLAUDE.md`; `src/lib/salidas.ts` lo
  dejaría en medio. En la tanda completa, el nivel lo fija el bloque de integración.
- **Paso de Sergio:** en Railway → proyecto `embudo-iapro` → ambiente `production` → servicio de la app → «Variables» →
  «New Variable» `CONVERSION_HMAC_SECRET` con el mismo valor que en Doppler `sass-juridico` (diseño §14), después de RF-60.
- **S1** · `oferta = saas` significa el **valor** del campo `saas` del cuerpo (hoy `"escritura"`): diseño §9 («lo crea
  con `oferta = escritura`») y el issue del SaaS en `02-plan-construccion-tandas.md` («`saas: "escritura"`»).
- **S2** · `saas` solo acepta las ofertas que son un SaaS: hoy `escritura` (`OFERTAS` de `src/lib/lead.ts` sin
  `diagnostico`); otro valor es un cuerpo desconocido (C7). Fuente: diseño §9 («Para un SaaS futuro: una fila nueva de
  `oferta`»).
- **S3** · `lead_eventos` y la copia del contacto al CRM los dejan los triggers de `leads` al insertar y al cambiar
  `etapa_venta` (§2, RF-42); la app no los escribe (C21), como ya hace `src/lib/crm-etapas.ts:10-11`.
- **S4** · El token se lee con `leerToken(token, "saas", N8N_HMAC_SECRET)`, que existe cuando el bloque 1 (RF-54) suma
  `"saas"` a `USOS_TOKEN`; sin `N8N_HMAC_SECRET` la búsqueda va por email (C10). Fuente: Spec RF-54 («derivado de
  `N8N_HMAC_SECRET` con propósito `saas`»).
- **S5** · La idempotencia se mira **antes** de escribir y la fila de `conversiones` se inserta **al final**: así un
  fallo a mitad de camino responde 502, el SaaS reintenta (issue del SaaS: «Reintento: 2 veces con espera») y los
  efectos se repiten sin duplicarse (la etapa no se repite por RN-18, la salida por su clave, SE solo sale de `activo`).
  `ignore-duplicates` porque `service_role` no tiene `update` sobre `conversiones` (migración, línea 117).
- **S6** · Lead nuevo sin `privacidadAceptadaEn` → 422 sin escribir nada, ni siquiera `conversiones` (que guarda el
  email): RN-05 y `CLAUDE.md` innegociable 1; recepción «Dudas» 2. Sergio lo corrige en la revisión si opina distinto.
- **S7** · JSON que zod rechaza → 200 sin escribir (diseño §15, «como RF-36»); texto que no es JSON → 400, como
  `src/lib/email/rutas.ts:395` en RF-36.
- **S8** · A un lead que la conversión acaba de crear no se le encola `mover_negocio`: no tiene negocio, porque RF-51
  solo lo crea al llegar a `demo_agendada`.
- **S9** · `saas_plan` se escribe cada vez que `plan_contratado` trae `plan`, aunque la etapa no cambie (C12): Spec
  RF-55 «`plan_contratado` → `cliente` (guarda `saas_plan`)».

## 7. Preguntas abiertas

- P1 · ¿`cuenta_cancelada` también saca al lead de la secuencia SE? RN-19 solo nombra a quien «crea la cuenta o
  contrata»; esta spec no lo saca (C16). · **Bloquea:** no · **Se resuelve con:** Spec RN-19 (§6.6).
- P2 · Un lead que ya existía pero nunca agendó demo no tiene negocio en el CRM: su `mover_negocio` gasta los 5
  intentos y queda `fallida` con el log «El lead no tiene negocio en el CRM». ¿Se acepta así o RF-55 debería crear el
  negocio en esa etapa? · **Bloquea:** no · **Se resuelve con:** Spec RF-51 (el negocio nace en «Demo agendada») ·
  queda como pendiente del PR.
- P3 · El 422 a un lead nuevo sin privacidad: si el SaaS reintenta ante cualquier respuesta que no sea 2xx, lo hará
  dos veces sin efecto. ¿El SaaS siempre manda `privacidadAceptadaEn`? El issue del SaaS lo pone sin `?`. · **Bloquea:**
  no · **Se resuelve con:** `02-plan-construccion-tandas.md` §Issue del lado del SaaS.

## 8. Fuera de la Spec

- Guardar `saas_cuenta_id` (el diseño §4.1 lo nombra como «lo que el SaaS informó», pero RF-55 solo pide `saas_plan`).
- Un aviso a Sergio cuando llega una conversión (correo o mensaje): la Spec no lo pide.
- Cambiar la `oferta` de un lead del Diagnóstico que compra el SaaS: RF-55 solo fija la oferta al crear el lead.

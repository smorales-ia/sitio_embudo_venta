# Spec · tarea 173 · Demo cancelada: el negocio vuelve a «Lead»

Estado: LISTA

- **Interfaz:** APP · **Tipo:** fix · **Scope:** embudo-iapro · **Issue:** #173

## 1. Objetivo
Cuando una persona cancela su demo de Escritura en un clic, su negocio en el CRM vuelve a la etapa «Lead», no se
queda en «Demo agendada». Si después vuelve a agendar, el negocio regresa solo a «Demo agendada». Así el pipeline que
mira Sergio deja de mostrar como agendadas demos que ya se cancelaron. La app decide y n8n no participa: el movimiento
lo entrega la propia app desde la cola de salida.

## 2. Contexto (fuentes)
- **Spec §6.1**, fila «Demo cancelada: el negocio vuelve a «Lead»» (30-dic-2026, issue #100). Si la persona cancela,
  el lead vuelve a `calificado` (RF-47) y el negocio **vuelve a «Lead»**. No va a «Perdido» ni a una etapa nueva. Si
  reagenda, vuelve solo a «Demo agendada».
- **Spec §6.1**, fila «Un solo CRM: HubSpot gratis, sin propiedades nuevas»: etapas Lead · Demo agendada · Demo hecha
  · Prueba · Cliente · Perdido.
- **RF-47** (Spec §6.4): la cancelación deja la cita `cancelada` y la etapa en `calificado`. La reserva pone
  `demo_agendada` y encola la salida `crm` de tipo `negocio`.
- **RF-51** (Spec §6.5): los cambios de `etapa_venta` que hace la app mueven el negocio con una salida `crm` de tipo
  `mover_negocio`. El id del negocio está en `leads.crm_negocio_id`.
- **RF-52** (Spec §6.5): las etapas que vuelven del CRM se aplican según RN-18.
- **RN-18** (Spec §6.5): la única vuelta atrás automática es la cancelación de la demo (`demo_agendada` →
  `calificado`). La app nunca retrocede una etapa que el responsable movió a mano.
- **RF-44**, **RN-16** (Spec §6.3): la cola es idempotente por `clave` y la persona nunca queda bloqueada.
- **RO-06** (`docs/brain/reglas/salidas.md`): lo que no se recalcula solo (encolar una salida) va **antes** de escribir
  el dato que lo condiciona, y lleva una `clave` que absorbe la repetición.
- **RO-04** (`docs/brain/reglas/salidas.md`): una salida que crea algo que no se deshace (el negocio) se crea una sola
  vez. Esta tarea no crea negocios nuevos: solo mueve el que ya existe.
- Skills `plataforma-datos` (HubSpot sin propiedades nuevas; el pipeline se busca por etiqueta) y
  `plataforma-automatizacion` (cola `salidas`; el destino `crm` lo entrega la app).
- El mapa no marca ⚠ en RF-47, RF-51, RF-52 ni RN-18.

## 3. Alcance
**SÍ**
- Al cancelarse una demo de la oferta `escritura` (no una reprogramación) de un lead que está en `demo_agendada`, se
  encola una salida `crm` de tipo `mover_negocio` con carga `{ etapa: "lead" }` (etiqueta del pipeline «Lead»). La
  salida se encola **antes** del `PATCH` que deja al lead en `calificado` (RO-06).
- Para saberlo, la cancelación lee la etapa actual del lead por su id. Si el lead no está en `demo_agendada`, no se
  encola el movimiento ni se cambia su etapa (RN-18).
- Si falla la lectura de la etapa o falla el encolado, la etapa del lead no se toca, Calendly recibe 202 y queda el log
  `cita_supabase_fallida` sin el email. HubSpot y el aviso al dueño (RF-48) se intentan igual (RN-16).
- Al reservar una demo de la oferta que deja al lead en `demo_agendada`, después de la salida `negocio` de hoy se encola
  una salida `mover_negocio` con carga `{ etapa: "demo_agendada" }`. Pasa tanto si el lead avanzó recién como si ya
  estaba en `demo_agendada`. Así el negocio vuelve a «Demo agendada» tras una cancelación (Spec §6.1, «vuelve solo a
  Demo agendada»).
- La clave de esas dos salidas lleva el id externo de la cita (`mover_negocio:<lead>:<etapa>:<id externo de la
  cita>`). Cada ciclo de cancelar y reagendar cuenta, y el mismo aviso repetido no encola dos veces. Para eso,
  `encolarMoverNegocio` acepta un `cita` opcional. Sin ese campo, la clave queda como hoy (`conversion.ts` no cambia).
- La entrega ya existente de `mover_negocio` mueve el negocio a «Lead» (etapa anterior) sin rechazarlo. Lo fija una
  prueba de regresión.
- Las dos pruebas de integración de tandas anteriores que fijan las salidas de antes de #173
  (`src/lib/integracion-escritura.test.ts` y `src/lib/integracion-seguimiento.test.ts`) se ajustan a S2 y a C6/C1:
  suman las salidas `mover_negocio` nuevas con su clave exacta y aceptan su entrega. Solo cambian las cuentas y las
  claves esperadas de esas salidas; el resto de cada prueba queda igual.

**NO**
- Ninguna etapa, pipeline ni propiedad nueva en HubSpot, y ningún cambio a `ETIQUETA_ETAPA` (`src/lib/proveedores/crm.ts`),
  `src/lib/proveedores/hubspot-crm.ts` ni `src/lib/hubspot.ts` (Spec §6.1; skill `plataforma-datos`, D3).
- No se mueve el negocio a «Perdido» al cancelar (Spec §6.1).
- Ninguna migración. Tampoco se cambia la función `lead_por_email` (no se le agrega `crm_negocio_id`).
- No se cambia la salida `negocio` de la reserva: misma clave `negocio:<lead>`, mismo orden `PATCH` de etapa → negocio
  y ninguna regla nueva en `entregarNegocio`.
- `src/lib/conversion.ts` (RF-55) y `src/lib/crm-etapas.ts` (RF-52) no se tocan.
- `src/app/api/calendly/route.ts` no se toca.
- Los avisos de la demo (RF-48, `src/lib/avisos.ts`) y sus claves no cambian.
- Ningún workflow de n8n ni archivo de `n8n/`: el destino `crm` lo entrega la app.
- La Spec y el mapa no se tocan: §6.1 ya trae la decisión.
- En las dos pruebas de integración no se tocan las aserciones de `negocio:<lead>` («una sola creación del negocio»,
  RO-04), las de los avisos (RF-48) ni las de los correos; tampoco los simuladores, salvo lo que haga falta para
  responder la lectura de la etapa del lead.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/calendly-webhook.ts` | modificar | `cancelacionEnSupabase`: lee la etapa del lead por id, encola `mover_negocio` a `lead` antes del `PATCH` de la etapa y no toca la etapa si algo falla. `reservaEnSupabase`: después de la salida `negocio`, encola `mover_negocio` a `demo_agendada`. Las dos claves llevan el id externo de la cita |
| `src/lib/calendly-webhook.test.ts` | modificar | pruebas #173 · C1–C7 y C12. Hay que ajustar las cuentas de las pruebas que ya existen y que este cambio contradice a propósito: «RF-47 · C5» (5 llamadas a Supabase, la última es el `mover_negocio`), «RF-47 · C8» y «RF-47 · C9» (cada reserva que deja `demo_agendada` encola 2 salidas) y «RF-47 · C10» (la cancelación ya no deja 0 salidas). El simulador `fetchSupabase` necesita una respuesta para el `GET` a `leads` |
| `src/lib/salidas.ts` | modificar | `encolarMoverNegocio` acepta `cita?: string`. Con él, la clave es `mover_negocio:<lead>:<etapa>:<cita>`; sin él, igual que hoy |
| `src/lib/salidas.test.ts` | modificar | pruebas #173 · C8 y C9 |
| `src/lib/proveedores/hubspot-crm.test.ts` | modificar | prueba #173 · C10 (solo la prueba, el adaptador no cambia) |
| `src/lib/integracion-escritura.test.ts` | modificar (solo ajustar cuentas a S2 y C6) | «C7», «C8», «C10» y «C11» (l. 489–643; «C12» cae en cascada): cada reserva de escritura suma `mover_negocio:<lead>:demo_agendada:<cita>` y la cancelación desde `demo_agendada` suma `mover_negocio:<lead>:lead:<cita>`. Se suman a `resumenSalidas()` y a las cuentas de `bd.salidas` y de `destino === "crm"` con la clave exacta de cada una (C13). Las aserciones de `negocio:<lead>` y de los avisos no cambian |
| `src/lib/integracion-seguimiento.test.ts` | modificar (solo ajustar cuentas a S2 y C6) | «INT-1 · C1» (l. 533–580): `clavesDeLaTanda()` suma `mover_negocio:<LEAD>:demo_agendada:<INV1>` en su posición y la prueba acepta la entrega `moverNegocio("9001", "demo_agendada")` en vez de afirmar que no hay `mover_negocio` (C14). «Una sola creación del negocio» (INT-1 · C4) se mantiene |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 173`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de esta tarea). Datos inventados de las pruebas: lead `L1 = 00000000-0000-4000-8000-000000000001`,
email `ana@empresa-prueba.cl`, citas `INV1 = https://api.calendly.com/scheduled_events/EV1/invitees/INV1` e
`INV2 = https://api.calendly.com/scheduled_events/EV2/invitees/INV2`, negocio `9001`. Supabase, HubSpot y el CRM van
siempre simulados (`fetchImpl` con `vi.fn`, o el `ProveedorCrm` simulado). Ninguna prueba llama a un servicio real
(`CLAUDE.md`, innegociable 3).

- **C1** · Dado un `invitee.canceled` firmado con `{ email, uri: INV1, rescheduled: false }`, Supabase configurado, el
  `PATCH` a `citas` que responde `[{ lead_id: L1, oferta: "escritura" }]` y el `GET` a `…/rest/v1/leads?id=eq.<L1>…`
  que responde `[{ etapa_venta: "demo_agendada" }]` · Cuando se llama a `manejarWebhookCalendly` · Entonces responde
  200 `{ ok: true }`. Las llamadas a Supabase son 4 y van en este orden:
  (1) `PATCH` a `citas` con `{ estado: "cancelada" }`;
  (2) `GET` cuya URL empieza con `…/rest/v1/leads?id=eq.<L1>` y contiene `select=` con `etapa_venta`;
  (3) `POST` a `…/rest/v1/salidas?on_conflict=clave` con `Prefer` `resolution=ignore-duplicates,return=minimal` y
  cuerpo igual a `{ destino: "crm", tipo: "mover_negocio", clave: "mover_negocio:<L1>:lead:<INV1>", carga: { etapa: "lead" }, lead_id: L1 }`;
  (4) `PATCH` a `leads` con `id=eq.<L1>` y `etapa_venta=eq.demo_agendada` en la URL, y cuerpo `{ etapa_venta: "calificado" }`.
  Después va 1 upsert a HubSpot con `{ email, iapro_cita_estado: "cancelada" }`. Ninguna URL de Supabase contiene el email.
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «#173 · C1 · la cancelación encola el negocio a Lead antes de la etapa»
- **C2** · Dado lo mismo que C1, pero con el `GET` del lead que responde `etapa_venta` igual a `demo_hecha`, `prueba`,
  `cliente`, `perdido` y `calificado` (un caso por valor) · Cuando se llama a `manejarWebhookCalendly` · Entonces
  responde 200, no hay ningún `POST` a `salidas` con `tipo: "mover_negocio"`, no hay ningún `PATCH` a `leads` y va 1
  upsert a HubSpot con `iapro_cita_estado: "cancelada"`.
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «#173 · C2 · fuera de demo agendada la cancelación no mueve el negocio»
- **C3** · Dado lo mismo que C1, pero con el `POST` a `salidas` que responde 500 en todos sus intentos · Cuando se
  llama a `manejarWebhookCalendly` · Entonces responde 202 `{ ok: true }` y no hay ningún `PATCH` a `leads`. El logger
  tiene una línea con `"evento":"cita_supabase_fallida"` y `"paso":"negocio"`, y ninguna línea del logger contiene el
  email. Va 1 upsert a HubSpot con `iapro_cita_estado: "cancelada"`.
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «#173 · C3 · si la cola falla la etapa no se toca y Calendly recibe 202»
- **C4** · Dado lo mismo que C1, pero con el `GET` del lead que responde 503 · Cuando se llama a
  `manejarWebhookCalendly` · Entonces responde 202 `{ ok: true }`, no hay ningún `POST` a `salidas` con
  `tipo: "mover_negocio"` ni ningún `PATCH` a `leads`, el logger tiene `"evento":"cita_supabase_fallida"` con
  `"paso":"lead"` y va 1 upsert a HubSpot.
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «#173 · C4 · sin la etapa del lead no se encola ni se cambia nada»
- **C5** · Dado un `invitee.canceled` de cada uno de estos tres casos: (a) `rescheduled: true` y la cita de
  `escritura`; (b) `rescheduled: false` y el `PATCH` a `citas` que responde `[{ lead_id: L1, oferta: "diagnostico" }]`;
  (c) `rescheduled: false` y el `PATCH` a `citas` que responde `[]` · Cuando se llama a `manejarWebhookCalendly` ·
  Entonces responde 200 y en ninguno de los tres hay un `GET` a `leads`, un `POST` a `salidas` con
  `tipo: "mover_negocio"` ni un `PATCH` a `leads`.
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «#173 · C5 · reprogramación, Diagnóstico o cita desconocida no mueven el negocio»
- **C6** · Dado un `invitee.created` firmado del evento «Demo Escritura en un clic» con `uri: INV2`, y la función
  `lead_por_email` que responde `[{ id: L1, oferta: "escritura", etapa_venta: E }]`, primero con `E = "calificado"` y
  después con `E = "demo_agendada"` · Cuando se llama a `manejarWebhookCalendly` · Entonces responde 200 y hay
  exactamente 2 `POST` a `salidas` con `destino: "crm"`, en este orden:
  - primero `{ tipo: "negocio", clave: "negocio:<L1>", carga: { etapa: "demo_agendada" }, lead_id: L1 }`;
  - después `{ destino: "crm", tipo: "mover_negocio", clave: "mover_negocio:<L1>:demo_agendada:<INV2>", carga: { etapa: "demo_agendada" }, lead_id: L1 }`.

  Con `E = "calificado"`, el `PATCH` a `leads` con `{ etapa_venta: "demo_agendada" }` va antes de los dos `POST`. Con
  `E` en `demo_hecha`, `prueba`, `cliente` o `perdido` no hay ningún `POST` a `salidas` de destino `crm` (lo de hoy,
  «RF-47 · C8»).
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «#173 · C6 · reagendar encola el negocio de vuelta a Demo agendada»
- **C7** · Dado lo mismo que C6 con `E = "calificado"`, pero con el `POST` a `salidas` que responde 201 para el
  `negocio` y 500 en todos los intentos del `mover_negocio` · Cuando se llama a `manejarWebhookCalendly` · Entonces
  responde 202 `{ ok: true }`, el logger tiene `"evento":"cita_supabase_fallida"` con `"paso":"negocio"`, ninguna línea
  del logger contiene el email y va 1 upsert a HubSpot con las propiedades de la reserva.
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «#173 · C7 · si falla encolar el movimiento de la reserva Calendly recibe 202»
- **C8** · Dado `fetchImpl` simulado que responde 201 · Cuando se llama a `encolarMoverNegocio` con
  `{ leadId: L, etapa: "lead", cita: INV1 }` dos veces, luego con `{ leadId: L, etapa: "lead", cita: INV2 }`, con
  `{ leadId: L, etapa: "demo_agendada", cita: INV2 }`, con `{ leadId: L, etapa: "prueba" }` (sin `cita`) y con
  `{ leadId: L, etapa: "calificado", cita: INV1 }` · Entonces:
  - las claves enviadas son, en orden, `mover_negocio:<L>:lead:<INV1>` dos veces (iguales entre sí),
    `mover_negocio:<L>:lead:<INV2>`, `mover_negocio:<L>:demo_agendada:<INV2>` y `mover_negocio:<L>:prueba`, igual a la de hoy;
  - la llamada con `calificado` no hace ninguna llamada a `fetch`, así que en total son 5 llamadas;
  - cada llamada es un `POST` a `…/rest/v1/salidas?on_conflict=clave` con `Prefer` `resolution=ignore-duplicates,return=minimal`.

  La prueba que ya existe «RF-51 · C7 · encolarMoverNegocio es idempotente por clave» sigue en verde sin cambios.
  · **Verifica:** `src/lib/salidas.test.ts` › «#173 · C8 · la clave del movimiento lleva la cita y cada ciclo cuenta»
- **C9** · Dada una pasada de `POST /api/salidas/pendientes` con una salida `crm` `mover_negocio` pendiente, carga
  `{ etapa: "lead" }`, 0 intentos y un lead con `crm_negocio_id = "9001"`, y un `ProveedorCrm` simulado · Cuando corre
  la pasada · Entonces `crm.moverNegocio` se llama 1 vez con `("9001", "lead")`, `crm.crearNegocio` no se llama y la
  salida se marca `{ estado: "hecha", hecha_en: <ahora>, id_externo: "9001" }`. Esto confirma que la entrega no
  rechaza volver a una etapa anterior.
  · **Verifica:** `src/lib/salidas.test.ts` › «#173 · C9 · mover_negocio a lead mueve el negocio guardado»
- **C10** · Dado el adaptador de HubSpot con el `fetch` simulado del archivo, cuyo pipeline «Escritura en un clic»
  trae la etapa `{ id: "s-lead", label: "Lead" }` · Cuando se llama a `moverNegocio("9001", "lead")` · Entonces hay
  exactamente 1 `PATCH` a `https://api.hubapi.com/crm/v3/objects/deals/9001` con cuerpo
  `{ properties: { dealstage: "s-lead" } }` y `Authorization: Bearer <token de prueba>`, y ninguna llamada crea una
  etapa o una propiedad (ningún `POST` a `/crm/v3/pipelines` ni a `/crm/v3/properties`).
  · **Verifica:** `src/lib/proveedores/hubspot-crm.test.ts` › «#173 · C10 · mueve el negocio a la etapa de etiqueta Lead»
- **C11** · Dada la rama de la tarea · Cuando se corre
  `git diff --stat origin/dev...HEAD -- src/lib/proveedores/crm.ts src/lib/proveedores/hubspot-crm.ts src/lib/hubspot.ts supabase/migrations ':(exclude).fabrica'`
  · Entonces la salida está vacía: no hay etapas, propiedades ni columnas nuevas, y `ETIQUETA_ETAPA.lead` sigue
  siendo `"Lead"`.
  · **Verifica:** ese comando, con salida vacía.
- **C12** · Dado un `fetchImpl` simulado que guarda cada `POST` a `salidas`, con el `GET` del lead que responde
  `demo_agendada` antes de cada cancelación y la función `lead_por_email` que responde `calificado` antes de la
  reserva · Cuando se procesan en orden una cancelación de `INV1` (`rescheduled: false`), una reserva de escritura de
  `INV2` y una cancelación de `INV2` (`rescheduled: false`) · Entonces las claves de los `POST` a `salidas` con
  `tipo: "mover_negocio"` son, en orden, `mover_negocio:<L1>:lead:<INV1>`, `mover_negocio:<L1>:demo_agendada:<INV2>` y
  `mover_negocio:<L1>:lead:<INV2>`. Las tres son distintas entre sí.
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «#173 · C12 · cancelar, reagendar y cancelar de nuevo mueven el negocio cada vez»
- **C13** · Dada la integración de la oferta escritura con la base y la cola simuladas del archivo · Cuando se corren
  sus pruebas «C7» a «C12» (reserva, aviso repetido, reprogramación y cancelación) · Entonces cada reserva de
  escritura deja en `bd.salidas` la salida `mover_negocio:<lead>:demo_agendada:<cita>` y la cancelación desde
  `demo_agendada` deja `mover_negocio:<lead>:lead:<cita>`, con su clave exacta en `resumenSalidas()` y en las cuentas
  de `destino === "crm"`. El aviso de Calendly repetido no suma ninguna salida, y las aserciones de
  `negocio:<lead>` y de los avisos siguen iguales.
  · **Verifica:** `pnpm exec vitest run src/lib/integracion-escritura.test.ts` con 0 fallos.
- **C14** · Dada la integración de la tanda de seguimiento con la base y el `ProveedorCrm` simulados del archivo ·
  Cuando se corre «INT-1 · C1» · Entonces `clavesDeLaTanda()` trae `mover_negocio:<LEAD>:demo_agendada:<INV1>` en el
  lugar en que se encola, `moverNegocio` se llama con `("9001", "demo_agendada")` y `crearNegocio` se llama 1 sola vez
  (como en «INT-1 · C4»).
  · **Verifica:** `pnpm exec vitest run src/lib/integracion-seguimiento.test.ts` con 0 fallos y, después, `pnpm test`
  completo en verde.

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** en producción, la cola `salidas` del proyecto `embudo-iapro` recibe filas
  nuevas (`mover_negocio`) y el negocio de HubSpot (portal 52065410) cambia de etapa. Cambiar la etapa no borra nada,
  HubSpot guarda el historial (Spec §6.1) y el responsable lo puede mover a mano. No se crean negocios nuevos: RO-04 no
  cambia, porque `entregarNegocio` no se toca. Nada de esto ocurre en las pruebas (`fetch` simulado).
- **Riesgo de orden (RO-06):** el webhook de Calendly responde 202, no 502, cuando Supabase falla, así que Calendly no
  reintenta. Por eso la salida se encola antes del `PATCH` de la etapa. Si falla el encolado, el lead y el negocio
  quedan los dos en `demo_agendada` (coherentes). Si falla el `PATCH` después de encolar, el negocio va a «Lead» y el
  lead queda en `demo_agendada`, con el log `cita_supabase_fallida` `paso: etapa`, que ya existe.
- **Riesgo de ventana, fuera de alcance:** si el negocio todavía no existe cuando se encolan los movimientos (la cola
  pasa cada 10 min, o el CRM está sin token), `entregarNegocio` responde «El lead no tiene negocio en el CRM» y suma un
  intento (`salidas.ts` l. 320–321). La pasada lee en orden `creado_en.asc` (l. 379), así que en la pasada siguiente
  el negocio ya creado se mueve en el orden en que pasó todo. Ahora, si el pipeline falta en el CRM (`CrmSinPipeline`)
  por más de 5 pasadas, los movimientos quedan `fallida` (`MAX_INTENTOS`) y el negocio nace después en «Demo
  agendada». Hoy el pipeline existe (skill `plataforma-datos`, 22-dic-2026).
- **Riesgo RN-18, fuera de alcance:** si el responsable mueve el negocio a mano a «Demo hecha» y, antes de que RF-52 lo
  traiga a Supabase (cada hora), llega una cancelación o una reprogramación, la app lee `demo_agendada` y mueve el
  negocio. Es el mismo margen que ya tiene la cancelación de RF-47 con la etapa del lead.
- **Riesgo de pruebas de otras tandas:** las dos pruebas de integración (`integracion-escritura`,
  `integracion-seguimiento`) fijaban las salidas de antes de #173 y el gate de la vuelta 1 quedó rojo por eso. Se
  ajustan solo las cuentas y las claves de las salidas `mover_negocio` (C13, C14). Si un ajuste necesitara cambiar una
  aserción de `negocio:<lead>`, de los avisos o de los correos, sería señal de que el código rompió otra cosa y no se
  ajusta la prueba.
- **Nivel esperado: `medio`.** Lo sube `src/lib/salidas.ts` (`riesgo.reglas_proyecto`) y el juicio de las skills
  `plataforma-datos` («cambiar qué se escribe en HubSpot») y `plataforma-automatizacion` («cambiar lo que se encola»).
  Subiría a `alto` si el diff tocara `supabase/migrations/**`, `src/lib/proveedores/crm.ts` (las etiquetas del
  pipeline), `n8n/**` o un archivo de configuración. Ninguno está en §4.
- **S1** · En Supabase la etapa tras cancelar es `calificado`, y en el CRM el negocio va a la etapa `lead`, de etiqueta
  «Lead»: `calificado` no es etapa del pipeline (`ETIQUETA_ETAPA.calificado = null`, `src/lib/proveedores/crm.ts`
  l. 29). Fuente: Spec §6.1, fila «Demo cancelada…» («la etapa donde estaría si nunca hubiera agendado»).
- **S2** · Se acepta un movimiento redundante: la primera reserva y cada reprogramación de Calendly también encolan
  `mover_negocio` a `demo_agendada`, aunque el negocio ya esté o vaya a nacer en esa etapa. Eso cuesta una llamada más
  a HubSpot y, a veces, un intento fallido en la primera pasada porque el negocio aún no existe. A cambio, el resultado
  final queda en la etapa que pide la Spec §6.1 aun si la persona cancela y reagenda antes de que el negocio exista. Si
  el movimiento se encolara solo cuando hay `crm_negocio_id`, habría que agregar esa columna a `lead_por_email`
  (migración, alto) y la carrera dejaría el negocio en «Lead» con una demo agendada. Fuente: `src/lib/salidas.ts`
  l. 320–331 y 379.
- **S3** · El eco del CRM no deshace nada. Cuando el negocio llega a «Lead», RF-52 trae `etapa: "lead"` y
  `etapaAAplicar("calificado", "lead", "crm")` devuelve `null` porque no es avance (`src/lib/etapas.ts` l. 56–67,
  RN-18). Así no hay bucle.
- **S4** · El id del lead en la URL del `GET` no es un dato personal, y el email nunca va en una URL. Es el mismo
  patrón de `src/lib/conversion.ts` l. 135 y de la skill `plataforma-datos`.
- **S5** · Premisa medida (FA-48). El criterio C2 del issue («vuelve a Demo agendada por el camino que ya existe») no
  se cumple con el código de hoy. La reserva encola `negocio` con la clave fija `negocio:<lead>`
  (`src/lib/calendly-webhook.ts` l. 292–296), que `ignore-duplicates` descarta en la segunda reserva. Además,
  `entregarNegocio` cierra sin mover un negocio que ya existe (`salidas.ts` l. 331). Por eso la reserva suma el
  `mover_negocio` (C6): lo pide la Spec §6.1 («vuelve solo a Demo agendada»), no es una regla nueva.

## 7. Preguntas abiertas
- Ninguna. La regla está en la Spec §6.1. Las dudas técnicas de la recepción (claves por ciclo, orden RO-06,
  cancelación fuera de `demo_agendada` y entrega hacia atrás) quedan resueltas en §3, C1–C9 y S1–S5.

## 8. Fuera de la Spec
- Nada: todo lo que pide el issue está en la Spec §6.1, RF-47, RF-51 y RN-18.

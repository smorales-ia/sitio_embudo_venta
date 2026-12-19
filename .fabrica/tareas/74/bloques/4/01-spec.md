# Spec · bloque 4/7 · agenda y citas (tarea 74)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-47 · C1». -->

- **Bloque:** 4/7 · **RF:** RF-47 · **Base:** no

---

<!-- 01-spec-RF-47.md -->
# Spec · tarea 74 · RF-47 · agenda de la oferta y cita en Supabase

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #74 · **Bloque:** 4/7 (agenda y citas)

## 1. Objetivo
Quien califica en `/escritura/empezar` agenda su demo en el evento de Calendly de la oferta (o ve «La agenda está en
configuración» mientras ese enlace esté vacío). Cuando Calendly avisa la reserva, la app guarda la cita en Supabase con
su oferta y, si es una demo de Escritura en un clic, deja al lead en `demo_agendada` y encola la creación del negocio en
el CRM; la cancelación lo devuelve a `calificado`. Así el cerebro (Supabase) sabe de cada demo sin depender de HubSpot.
El Diagnóstico no cambia: su agenda y lo que el webhook escribe en HubSpot siguen igual.

## 2. Contexto (fuentes)
- **Spec RF-47** (§6.4): agenda con `calendlyUrlEscritura` de `src/config/publico.ts`, con prioridad de
  `NEXT_PUBLIC_CALENDLY_URL_ESCRITURA`; vacío → «La agenda está en configuración» (RF-07). El webhook de Calendly
  (RF-25, sin cambios para el Diagnóstico) además guarda la cita en `citas` con la oferta según el evento, pone
  `etapa_venta = demo_agendada` y encola la salida `crm` de tipo `negocio`; la cancelación deja la cita `cancelada` y la
  etapa en `calificado`. Criterio de la Spec: `src/lib/calendly-webhook.test.ts` («guarda la cita en Supabase con oferta
  escritura y encola el negocio», «la cancelación vuelve a calificado»); con `calendlyUrlEscritura` vacío el paso de
  agenda no carga el widget. Sin ⚠ en el mapa.
- **Spec RF-25** (§2.4, construido): firma `Calendly-Webhook-Signature` con `CALENDLY_WEBHOOK_SECRET` (401), upsert del
  contacto con `iapro_cita_*`; «una reprogramación deja la cita nueva». **RF-29**: 503 sin secreto. **RF-07** y **RF-06**
  (§1.2): aviso «La agenda está en configuración» y widget con nombre, email y UTM precargados.
- **Spec RF-42** (§6.3, tanda A, ya en `dev`): tabla `citas` (`lead_id` not null, `oferta` default `diagnostico`,
  `proveedor`, `id_externo` unique, `inicio`, `estado` agendada · cancelada · hecha, `enlace`, `reprogramar`,
  `reservada_en`); `leads.etapa_venta`; el trigger `leads_evento_cambio` registra cada cambio de `etapa_venta` en
  `lead_eventos`. **RF-44**: `encolarSalida` idempotente por `clave`; las salidas `crm` de tipo `negocio` esperan
  `pendiente` hasta la tanda C (spec RF-44 de #66, C25; spec INT-1 de #66, S8: «la carga la fija RF-51»).
- **Spec RN-18** (§6.5): las etapas solo avanzan; «la única vuelta atrás automática es la cancelación de la demo (RF-47:
  `demo_agendada` → `calificado`)». **RF-51** (§6.5): un negocio por lead en el pipeline «Escritura en un clic», creado
  «una sola vez» por la salida `crm` de tipo `negocio`. **RN-16** (§6.3): si Supabase falla, la persona sigue y el dato
  queda en los logs. **RN-05** (§1): sin aceptar la privacidad no se guarda ningún dato de contacto. **§6.1**: el
  pipeline es solo de la oferta `escritura`; la oferta `diagnostico` no cambia de comportamiento.
- Diseño (fuente que el issue manda usar): `docs/embudo-escritura/01-diseno-construccion.md` §0 D10 (el evento de
  Calendly se llama «Demo Escritura en un clic», 30 min, y lo crea Sergio en la última tanda), §3 fila «Agenda»
  (`publico.ts` y `calendly-webhook.ts`, «cambia (compatible)»), §4.2 fila `citas` («la cita vigente y su historia; hoy
  solo estaba en HubSpot»), §7 último párrafo y §8 («La oferta de la cita se sabe por el evento»; «salida `crm` de tipo
  `negocio` (crear el negocio en "Demo agendada")»), §12.5 (agenda: título «Elige la hora de tu demo», texto «Son 30
  minutos por videollamada. Te llega la invitación a tu correo apenas reserves.», `sinConfigurar` = los de `landing.ts`),
  §14 (`NEXT_PUBLIC_CALENDLY_URL_ESCRITURA` opcional, su valor vive en `publico.ts`).
- Issue #74 §Notas (`issue.md:16`): «Con calendlyUrlEscritura vacío la agenda muestra «en configuración» (RF-07)»;
  «Funnel recibe textos, preguntas y calificación por oferta y por defecto usa los de hoy».
- Skills: `plataforma-datos` (Supabase primero y HubSpot después; PostgREST con `fetch`; **el email va en el cuerpo,
  nunca en la URL**; 1 reintento en 429, 5xx y red; migraciones = riesgo alto con sus `grant` a `service_role`; `fetch`
  simulado siempre), `stack-app` (valores públicos en `publico.ts`, una `NEXT_PUBLIC_*` con valor manda; Route Handler
  sin export `runtime`; tests co-ubicados en `src/lib/`), `reglas-proyecto` (textos solo desde `src/content/`; la
  persona nunca queda bloqueada).
- Medido (FA-48), 16-dic-2026: `src/config/publico.ts` no tiene `calendlyUrlEscritura`; `ScheduleStep.tsx` lee solo
  `NEXT_PUBLIC_CALENDLY_URL` / `publico.calendlyUrl` y los textos de `pasoAgenda` de `landing.ts`;
  `src/lib/calendly-webhook.ts` solo escribe en HubSpot (no lee `uri` ni `scheduled_event.name` del aviso, ni conoce
  Supabase); `src/app/api/calendly/route.ts` no pasa configuración de Supabase; no existe ninguna lectura de `leads` por
  email ni función RPC en `supabase/migrations/`; `encolarSalida` existe en `src/lib/salidas.ts` y su helper
  `pedirSupabase` (1 reintento) es privado. `src/content/escritura.ts` lo crea el bloque 1 (RF-45).

## 3. Alcance
**SÍ**
- `publico.calendlyUrlEscritura` (vacío hasta que Sergio cree el evento) y la variable opcional
  `NEXT_PUBLIC_CALENDLY_URL_ESCRITURA`, que manda si tiene valor.
- Una función pura `agendaDeOferta` en `src/lib/calendly.ts` que, para la oferta, entrega el enlace de Calendly válido
  (o `null`) y el título y el texto del paso de agenda: para `escritura` usa solo el enlace de la oferta (nunca cae al
  del Diagnóstico) y los textos de `src/content/escritura.ts` (diseño §12.5); sin oferta o con `diagnostico`, lo de hoy.
- El paso de agenda (`ScheduleStep`) usa `agendaDeOferta` con la oferta que le pasa `Funnel`: sin enlace válido muestra
  `AgendaSinConfigurar` con los textos de `landing.ts` y no carga el widget; con enlace, el widget precargado como hoy.
- El webhook de Calendly, con Supabase configurado, **antes** de escribir en HubSpot:
  - al reservar: busca el lead por email sin ponerlo en la URL (función `public.lead_por_email`), guarda la cita en
    `citas` (idempotente por `id_externo`) con la oferta del evento; si la oferta es `escritura`, avanza
    `etapa_venta` a `demo_agendada` solo desde vacío, `lead` o `calificado`, y encola la salida `crm` tipo `negocio`
    (clave `negocio:<lead_id>`) cuando la etapa queda en `demo_agendada`;
  - al cancelar: marca la cita `cancelada` y, si es de la oferta `escritura`, vuelve la etapa a `calificado` solo si
    estaba en `demo_agendada`; en una reprogramación solo marca `cancelada` la cita vieja.
- Si el email no está en `leads`, el webhook no crea el lead: registra `cita_sin_lead` y sigue con HubSpot (RN-05).
- Si Supabase falla, HubSpot igual se intenta, queda una línea `cita_supabase_fallida` en los logs y responde 202; sin
  configuración de Supabase, HubSpot y el código de respuesta quedan como hoy y se registra `cita_sin_supabase`.
- La migración nueva con la función `public.lead_por_email(p_email text)`, solo ejecutable por `service_role`.
- El Route Handler `POST /api/calendly` pasa `leerConfigSupabase(process.env)` al manejador.

**NO**
- Los avisos por correo al reservar y al cancelar, y los recordatorios de RF-28 con los textos de la oferta
  (→ #74 · RF-48, bloque 5 · Spec §6.4 RF-48).
- Pasar a `/escritura/gracias` al confirmar la reserva (→ #74 · RF-49, bloque 6 · Spec §6.4 RF-49): `onScheduled` no
  cambia aquí.
- Parametrizar `Funnel` por oferta, mandar `oferta: "escritura"` en cada `POST /api/lead` y los textos de contacto,
  preguntas y celular (→ #74 · RF-46, bloque 3 · Spec §6.4 RF-46; `issue.md:16`). Este bloque solo le pasa la oferta
  a `ScheduleStep`.
- Crear o mover el negocio en HubSpot, la columna `crm_negocio_id` y qué lleva la carga definitiva de la salida de
  negocio (Spec §6.5 RF-51; tanda C, aún sin issue: `docs/embudo-escritura/02-plan-construccion-tandas.md` líneas
  97 a 103). Aquí la salida solo se encola y queda `pendiente`.
- Cambiar lo que el webhook escribe en HubSpot (propiedades `iapro_cita_*`, sus valores, la llave) o los códigos 401,
  400 y 503 de RF-25 y RF-29.
- Cambiar `leads.oferta` desde el webhook, escribir `lead_eventos` desde la app (lo hace el trigger de RF-42) o crear un
  lead desde una reserva.
- El adaptador `src/lib/proveedores/calendly-agenda.ts` (`urlReserva`, `leerEvento`; diseño §3): RF-47 no lo pide y
  la interfaz de RF-43 queda como está; nada de `src/lib/proveedores/**` cambia.
- `/agendar` (`AgendaCorreo.tsx`, enlaces de la secuencia S1) sigue con el enlace del Diagnóstico.
- Modificar la migración `20261214120000_embudo_escritura.sql` de la tanda A.
- Crear el evento «Demo Escritura en un clic» en Calendly, cargar su enlace en `publico.ts` o en Railway, suscribir el
  webhook o aplicar las migraciones en producción: pasos de Sergio en la última tanda (diseño §0 D10 y §17).
- Dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/config/publico.ts` | modificar | clave `calendlyUrlEscritura: ""` con su comentario (C1) |
| `src/lib/calendly.ts` | modificar | `agendaDeOferta(oferta, { diagnostico, escritura })` (C2, C3) |
| `src/lib/calendly.test.ts` | modificar | casos «RF-47 · C1» a «RF-47 · C3»; los casos de hoy no cambian |
| `src/content/escritura.ts` | modificar | solo si el bloque 1 no dejó el título y el texto de la agenda de diseño §12.5; nada más |
| `src/components/funnel/ScheduleStep.tsx` | modificar | prop `oferta` opcional; lee `NEXT_PUBLIC_CALENDLY_URL_ESCRITURA` y `publico.calendlyUrlEscritura`; usa `agendaDeOferta` (C4) |
| `src/components/funnel/Funnel.tsx` | modificar | solo pasar la oferta a `<ScheduleStep>` (C4) |
| `src/lib/calendly-webhook.ts` | modificar | dep `supabase?: SupabaseConfig \| null`; lee `uri` y `scheduled_event.name` (opcionales); constante `EVENTO_DEMO_ESCRITURA = "Demo Escritura en un clic"`; escrituras de C5 a C17 |
| `src/lib/calendly-webhook.test.ts` | modificar | casos «RF-47 · C5» a «RF-47 · C17»; los casos C1 a C8 de RF-25 no se tocan |
| `src/lib/salidas.ts` | modificar | solo exportar `pedirSupabase` (y su tipo de resultado) para reutilizarlo; sin cambiar su comportamiento |
| `src/app/api/calendly/route.ts` | modificar | pasa `supabase: leerConfigSupabase(process.env)` (C18) |
| `supabase/migrations/20261216120000_lead_por_email.sql` | crear | función `public.lead_por_email(p_email text)` y sus permisos (C19) |
| `src/lib/migracion-lead-por-email.test.ts` | crear | prueba de texto de la migración (C19) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 74`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/74/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio.** Valores comunes de las pruebas del webhook (inventados): los de hoy en `calendly-webhook.test.ts`
(secreto, `TOKEN`, `AHORA`, firma con `firmar`, email `ana@empresa-prueba.cl`); Supabase
`{ url: "https://abcdefghijklmnopqrst.supabase.co", key: "sb_secret_x" }`; lead `L1 =
"00000000-0000-4000-8000-000000000001"`; invitado `INV1 = "https://api.calendly.com/scheduled_events/EV1/invitees/INV1"`;
reserva = la de hoy (`reserva()`) más `uri: INV1` y `scheduled_event.name`; `fetch` simulado que responde por URL:
`…/rest/v1/rpc/lead_por_email` → 200 con un arreglo JSON, `…/rest/v1/citas…` → 201 (o 200 con arreglo si el método es
`PATCH`), `…/rest/v1/leads…` → 204, `…/rest/v1/salidas…` → 201, HubSpot → 200; `sleep` y `logger` simulados.
«Llamadas a Supabase» = las que empiezan con `https://abcdefghijklmnopqrst.supabase.co/rest/v1/`.

- **C1** · Dado `src/config/publico.ts` · Cuando la prueba lee `publico.calendlyUrlEscritura` · Entonces existe y es
  `""`, y `publico.calendlyUrl` sigue siendo `"https://calendly.com/sergio-morales-iapro/30min"`
  · **Verifica:** `src/lib/calendly.test.ts` › «RF-47 · C1 · la clave calendlyUrlEscritura existe y viene vacía»
- **C2** · Dado `{ diagnostico: "https://calendly.com/ejemplo/30min" }` con `escritura` ausente, `""` o
  `"https://ejemplo.cl/agenda"` · Cuando se llama `agendaDeOferta("escritura", urls)` · Entonces `url` es `null` en los
  tres casos (nunca la del Diagnóstico), `titulo` es «Elige la hora de tu demo» y `texto` es «Son 30 minutos por
  videollamada. Te llega la invitación a tu correo apenas reserves.»
  · **Verifica:** `src/lib/calendly.test.ts` › «RF-47 · C2 · escritura sin enlace válido no tiene agenda»
- **C3** · Dado `{ diagnostico: "https://calendly.com/ejemplo/30min", escritura: "https://calendly.com/ejemplo/demo-escritura" }`
  · Cuando se llama `agendaDeOferta` con `"escritura"`, con `"diagnostico"` y sin oferta · Entonces con `"escritura"`
  `url` es `"https://calendly.com/ejemplo/demo-escritura"`; en los otros dos `url` es
  `"https://calendly.com/ejemplo/30min"` y `titulo` y `texto` son `pasoAgenda.titulo` y `pasoAgenda.texto` de
  `src/content/landing.ts` («Elige la hora de tu diagnóstico»)
  · **Verifica:** `src/lib/calendly.test.ts` › «RF-47 · C3 · cada oferta usa su enlace y el Diagnóstico no cambia»
- **C4** · Dado el código del paso de agenda · Cuando se corre `grep -c "process.env.NEXT_PUBLIC_CALENDLY_URL_ESCRITURA" src/components/funnel/ScheduleStep.tsx`,
  `grep -c "agendaDeOferta" src/components/funnel/ScheduleStep.tsx`, `grep -c "AgendaSinConfigurar" src/components/funnel/ScheduleStep.tsx`
  y `grep -A8 "<ScheduleStep" src/components/funnel/Funnel.tsx` · Entonces los tres conteos son ≥ 1 y el último muestra
  una línea con `oferta=` (el widget solo se monta con la `url` que devuelve `agendaDeOferta`; con `null` se muestra
  `AgendaSinConfigurar`, RF-07). Grep porque vitest corre en node y no monta componentes (skill `stack-app` §Tests)
  · **Verifica:** los cuatro comandos y su salida
- **C5** · Dado `lead_por_email` que responde `[{ "id": L1, "oferta": "escritura", "etapa_venta": "calificado" }]` y
  una reserva con `uri: INV1` y `scheduled_event.name: "Demo Escritura en un clic"` · Cuando se llama
  `manejarWebhookCalendly` con `supabase` configurado · Entonces, en este orden: (a) `POST …/rest/v1/rpc/lead_por_email`
  con cuerpo `{ "p_email": "ana@empresa-prueba.cl" }`; (b) `POST` a una URL que empieza con
  `…/rest/v1/citas?on_conflict=id_externo`, con `Prefer` que contiene `resolution=merge-duplicates` y cuerpo
  `{ lead_id: L1, oferta: "escritura", proveedor: "calendly", id_externo: INV1, inicio: "2026-12-02T12:00:00.000Z",
  estado: "agendada", enlace: "https://meet.google.com/aaa-bbbb-ccc", reprogramar: "https://calendly.com/reschedulings/AAAA",
  reservada_en: "2026-11-30T15:00:00.000Z" }`; (c) `PATCH` a `…/rest/v1/leads?` con `id=eq.<L1>` en la URL y cuerpo
  `{ "etapa_venta": "demo_agendada" }`; (d) `POST …/rest/v1/salidas?on_conflict=clave` con cuerpo
  `{ destino: "crm", tipo: "negocio", clave: "negocio:<L1>", lead_id: L1, carga: { etapa: "demo_agendada" } }`; (e) el
  upsert de HubSpot con las mismas propiedades que el caso C1 de RF-25; cada llamada a Supabase lleva el header
  `apikey: "sb_secret_x"`; la respuesta es 200 `{ ok: true }`
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «RF-47 · C5 · guarda la cita en Supabase con oferta escritura y encola el negocio»
- **C6** · Dado los escenarios de C5, C10, C13 y C14 · Cuando se recorren todas las llamadas de `fetch` y las líneas de
  `logger` · Entonces ninguna URL contiene `ana@empresa-prueba.cl` ni `ana%40empresa-prueba.cl`, y ninguna línea de log
  con evento `cita_sin_lead`, `cita_supabase_fallida` o `cita_sin_supabase` contiene el email
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «RF-47 · C6 · el email nunca va en una URL de Supabase ni en esos logs»
- **C7** · Dado `lead_por_email` con `[{ "id": L1, "oferta": "diagnostico", "etapa_venta": null }]` y una reserva con
  `uri: INV1` y `scheduled_event.name` igual a `"Diagnóstico Gratuito iapro"` (y, en un segundo caso, sin `name`) ·
  Cuando se llama el manejador · Entonces el `POST` a `citas` lleva `oferta: "diagnostico"`, no hay ningún `PATCH` a
  `leads` ni `POST` a `salidas`, el upsert de HubSpot es igual al de C1 de RF-25 y responde 200. Con `name` igual a
  `"  Demo Escritura en un clic  "` (espacios alrededor) la cita lleva `oferta: "escritura"`
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «RF-47 · C7 · una reserva del Diagnóstico solo guarda la cita»
- **C8** · Dado una reserva de escritura (C5) y `lead_por_email` con `etapa_venta` igual a `demo_hecha`, `prueba`,
  `cliente` o `perdido` (cuatro casos) y, en un quinto caso, `demo_agendada` · Cuando se llama el manejador · Entonces
  en los cinco la cita se guarda (C5 b) y no hay ningún `PATCH` a `leads` (RN-18: no retrocede); en los cuatro primeros
  no hay `POST` a `salidas`; con `demo_agendada` sí hay el `POST` a `salidas` de C5 (d), con la misma clave
  `negocio:<L1>`. Con `etapa_venta` `null` o `lead`, el `PATCH` de C5 (c) y el `POST` de C5 (d) sí ocurren
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «RF-47 · C8 · la etapa solo avanza hasta demo agendada»
- **C9** · Dado el escenario de C5 · Cuando el mismo cuerpo firmado llega dos veces · Entonces las dos respuestas son
  200, los dos `POST` a `citas` llevan `on_conflict=id_externo` y el mismo `id_externo: INV1`, y los dos `POST` a
  `salidas` llevan la misma `clave: "negocio:<L1>"` (la base no crea una segunda fila)
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «RF-47 · C9 · el mismo aviso dos veces no duplica la cita ni el negocio»
- **C10** · Dado un aviso `invitee.canceled` con `{ email, uri: INV1, rescheduled: false }` y el `PATCH` a `citas` que
  responde 200 `[{ "lead_id": L1, "oferta": "escritura" }]` · Cuando se llama el manejador · Entonces hay un `PATCH` a
  `…/rest/v1/citas?` con `id_externo=eq.` seguido de `encodeURIComponent(INV1)` en la URL, `Prefer` con
  `return=representation` y cuerpo `{ "estado": "cancelada" }`; después un `PATCH` a `…/rest/v1/leads?` con `id=eq.<L1>`
  y `etapa_venta=eq.demo_agendada` en la URL y cuerpo `{ "etapa_venta": "calificado" }`; no hay `POST` a `salidas`; el
  upsert de HubSpot es `{ email, iapro_cita_estado: "cancelada" }` como hoy; responde 200
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «RF-47 · C10 · la cancelación vuelve a calificado»
- **C11** · Dado el aviso de C10 y el `PATCH` a `citas` que responde `[{ "lead_id": L1, "oferta": "diagnostico" }]` (y,
  en un segundo caso, `[]`: la cita no estaba en Supabase) · Cuando se llama el manejador · Entonces hay el `PATCH` a
  `citas` de C10 y ningún `PATCH` a `leads`; HubSpot recibe la cancelación como hoy; responde 200
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «RF-47 · C11 · cancelar una cita del Diagnóstico o desconocida no toca la etapa»
- **C12** · Dado un aviso `invitee.canceled` con `{ email, uri: INV1, rescheduled: true }` y el `PATCH` a `citas` que
  responde `[{ "lead_id": L1, "oferta": "escritura" }]` · Cuando se llama el manejador · Entonces hay el `PATCH` a
  `citas` de C10 (la cita vieja queda `cancelada`), ningún `PATCH` a `leads`, ninguna llamada a HubSpot (como hoy en
  una reprogramación) y responde 200
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «RF-47 · C12 · la reprogramación cancela solo la cita vieja»
- **C13** · Dado `lead_por_email` que responde `[]` y la reserva de C5 · Cuando se llama el manejador · Entonces no hay
  `POST` a `citas`, `PATCH` a `leads`, `POST` a `salidas` ni ningún `POST` a `…/rest/v1/leads`; queda una línea de log
  con `"evento":"cita_sin_lead"`; HubSpot recibe la reserva como hoy y responde 200
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «RF-47 · C13 · sin lead en Supabase no se crea nada»
- **C14** · Dado `lead_por_email` que responde 503 las dos veces · Cuando se llama el manejador con la reserva de C5 ·
  Entonces hay exactamente 2 llamadas a `rpc/lead_por_email` (1 reintento) y ninguna otra a Supabase; el upsert de
  HubSpot igual se hace; queda una línea de log con `"evento":"cita_supabase_fallida"` y `"status":503`; responde 202
  `{ ok: true }`. Lo mismo si el `POST` a `citas` responde 500 dos veces: no siguen el `PATCH` a `leads` ni el `POST` a
  `salidas`, hay HubSpot, la misma línea de log (con `"status":500`) y 202
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «RF-47 · C14 · si Supabase falla HubSpot igual se intenta»
- **C15** · Dado el manejador sin `supabase` (ausente o `null`) · Cuando llega la reserva de C5 · Entonces no hay
  ninguna llamada a Supabase, el upsert de HubSpot es el de hoy, queda una línea con `"evento":"cita_sin_supabase"` y
  responde 200; y los casos «C1 · reserva» a «C8 · sin secreto responde 503» de RF-25 que ya existen en el archivo
  siguen en verde sin cambios
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «RF-47 · C15 · sin Supabase el webhook es el de hoy» y
  `pnpm vitest run src/lib/calendly-webhook.test.ts` sin fallos
- **C16** · Dado `supabase` configurado · Cuando llega la reserva de C5 con firma inválida, sin secreto, o un cuerpo que
  no es JSON · Entonces responde 401, 503 y 400 como hoy y no hay ninguna llamada a Supabase
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «RF-47 · C16 · sin firma válida no se toca Supabase»
- **C17** · Dado `supabase` configurado y una reserva sin `uri` · Cuando se llama el manejador · Entonces no hay
  ninguna llamada a Supabase, queda una línea de log con `"evento":"cita_supabase_fallida"`, HubSpot recibe la reserva
  como hoy y responde 202
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «RF-47 · C17 · una reserva sin id no se guarda a medias»
- **C18** · Dado el Route Handler · Cuando se corre `grep -c "leerConfigSupabase(process.env)" src/app/api/calendly/route.ts`
  y `grep -c "export const runtime" src/app/api/calendly/route.ts` · Entonces el primero es 1 y el segundo 0
  · **Verifica:** los dos comandos y su salida
- **C19** · Dado `supabase/migrations/20261216120000_lead_por_email.sql` · Cuando la prueba lee su texto · Entonces
  contiene `create or replace function public.lead_por_email(p_email text)`, `public.leads`, `lower(`,
  `set search_path = ''`, `revoke execute on function public.lead_por_email(text) from public, anon, authenticated` y
  `grant execute on function public.lead_por_email(text) to service_role`; y, sin distinguir mayúsculas, no contiene
  `security definer`, `create policy`, `insert into`, `update public.`, `delete from`, `drop ` ni `alter table`
  · **Verifica:** `src/lib/migracion-lead-por-email.test.ts` › «RF-47 · C19 · la función solo lee leads y solo la usa el servidor»

## 6. Riesgos y supuestos
- **Riesgo de datos:** en producción, cada reserva escribe en `citas`, `leads.etapa_venta` (y por trigger en
  `lead_eventos` y una salida `crm` `upsert_contacto`) y `salidas`. Las escrituras son idempotentes (`id_externo` y
  `clave`) y condicionadas (la etapa solo avanza; la vuelta a `calificado` exige `demo_agendada`). La fábrica nunca
  habla con Supabase ni con HubSpot: todo `fetch` simulado.
- **Riesgo de seguridad:** el email no va en ninguna URL (C6); la función RPC solo lee y solo la ejecuta `service_role`
  (C19); el webhook sigue verificando la firma antes de leer el cuerpo (C16).
- **Nivel esperado: alto** por la migración nueva (`supabase/migrations/`, skill `plataforma-datos`: «riesgo alto: se
  aplican en el proyecto de producción»); sin ella sería **medio** por `src/app/api/calendly/route.ts`
  (`src/app/api/**`) y `src/config/publico.ts` (`riesgo.reglas_proyecto`). La tanda entera sale alta: Sergio revisa el PR.
- **Paso de Sergio (última tanda):** aplicar `20261216120000_lead_por_email.sql` junto con la de la tanda A; crear el
  evento con el nombre exacto «Demo Escritura en un clic» (si se llama distinto, sus citas quedan como `diagnostico` y
  no avanzan la etapa) y pegar su enlace en `publico.calendlyUrlEscritura`.
- **S1** · La oferta de la cita sale del nombre del evento del aviso (`scheduled_event.name`, sin espacios alrededor,
  igual a «Demo Escritura en un clic» → `escritura`; otro o ausente → `diagnostico`). Fuente: Spec RF-47 «según el
  evento»; diseño §8 y §0 D10. La recepción proponía tomarla de la fila de `leads`; la Spec manda.
- **S2** · La cita se guarda en `citas` para las dos ofertas; etapa y negocio solo para `escritura`. Fuente: RF-47 «con
  la oferta según el evento»; migración RF-42 (`citas.oferta` default `diagnostico`); diseño §4.2; RF-51 y §6.1 (el
  pipeline es solo de la oferta).
- **S3** · El lead se busca con una función RPC porque PostgREST solo filtra por la URL y el email no puede ir ahí
  (skill `plataforma-datos`), y un upsert por email crearía un lead sin privacidad aceptada (RN-05). Fuente: medición
  FA-48 (no existe otra lectura de `leads` por email) y las dos reglas citadas.
- **S4** · `id_externo` = `payload.uri` de Calendly (el URI del invitado; una reprogramación trae uno nuevo). Fuente:
  RF-25 «una reprogramación deja la cita nueva»; `citas.id_externo` unique (RF-42).
- **S5** · La salida de negocio va con clave `negocio:<lead_id>` y carga `{ etapa: "demo_agendada" }`: un negocio por
  lead (RF-51 «una sola vez»); la carga definitiva la fija la tanda C (spec INT-1 de #66, S8).
- **S6** · Supabase va antes que HubSpot y un fallo de uno no impide el otro (skill `plataforma-datos`, orden de
  `registrarLead`); un fallo de Supabase responde 202 como `registrarLead` y no frena a nadie (RN-16; el aviso es de
  Calendly, la persona ya reservó).
- **S7** · El historial del cambio de etapa (`lead_eventos`) lo escribe el trigger de RF-42; la app no lo escribe.
- **Choque reportado:** ninguno con las skills. La recepción sugería la oferta desde `leads` (su sección «Dudas»); se
  siguió la Spec (S1).

## 7. Preguntas abiertas
- P1 · Si alguien reserva en Calendly sin haber dejado sus datos en el formulario (su email no está en Supabase), ¿su
  cita queda solo en HubSpot, como hoy, o también se guarda en Supabase creando el lead? · **Bloquea:** no · **Se
  resuelve con:** Spec RN-05 («sin aceptar la política de privacidad no se guarda ningún dato de contacto»); supuesto
  de C13 (solo HubSpot y una línea en los logs).

## 8. Fuera de la Spec
- Mover el negocio del CRM cuando se cancela la demo: RF-47 solo vuelve la etapa a `calificado` y RF-51 mueve el
  negocio solo por `prueba`, `cliente` y `perdido`. No entra.
- Avisar en pantalla o por otro medio cuando la cita no se pudo guardar en Supabase: la Spec solo pide la línea en los
  logs (RN-16).

**Embudo iapro · Especificación**

**v0.3.0** · Embudo de captación del Diagnóstico de automatización con IA de iapro (Peldaño 1). Única y normativa para la fábrica: si el código, un documento o un issue chocan con ella, manda la Spec (y se corrige el otro o se sube la versión de la Spec).

**Agregado a 0.3.0** · 28-nov-2026 · Entra la secuencia S1 de email marketing (§2.6: RF-34 a RF-39, RN-09 a RN-14), con Brevo y n8n, y Brevo pasa a la política de privacidad (cierra TBD-12). Los segmentos S2 a S4 siguen en TBD-11. Fuente: `docs/email/secuencia-s1.md`.
**Agregado a 0.3.0** · 29-nov-2026 · Los recordatorios de la cita (RF-28) se envían con la API transaccional de Brevo, la misma del email marketing (§2.6), en vez de Gmail: una sola cuenta y una sola clave (`BREVO_API_KEY`). RF-25 a RF-29 quedan construidos y el webhook de Calendly, suscrito en el plan gratis.
**Agregado a 0.3.0** · 3-dic-2026 · El sitio viejo de `iapro.cl` se rehace dentro de la app (decisión de Sergio): `/` deja de redirigir y pasa a ser la Home (RF-01), entra `/documentos` (RF-40) y las URL del WordPress viejo redirigen (RF-41). Todo botón de agendar lleva a `/empezar`; el boletín y el video demo quedan en TBD-16 y TBD-17. Fuente: `docs/contenido/sitio-iapro-v3.md`.
**Agregado a 0.3.0** · 5-dic-2026 · Los recordatorios de la cita (RF-28) salen desde el mismo remitente autenticado de la secuencia S1 (`EMAIL_REMITENTE_MARKETING`, subdominio `correo.iapro.cl`) y las respuestas llegan a `EMAIL_REMITENTE` (decisión de Sergio): así Gmail deja de mostrarlos «a través de brevosend.com».
**Versión** 0.3.0 · 28-nov-2026 · Supabase entra como fuente principal de leads (decisión de Sergio): `POST /api/lead` guarda primero en Supabase y después en HubSpot, que queda como copia de trabajo del CRM (§2.5, RF-30 a RF-33). Se suma `GET /api/salud` y la política de privacidad lista a Supabase.
**Versión** 0.2.0 · 26-nov-2026 · El celular pasa a una pantalla propia después de calificar (RF-23, RF-24; se retira RF-02) y entran los recordatorios de la cita por email con n8n (§2.4). El email marketing queda como TBD-11, en una tanda independiente. Fuente: `docs/decisiones-celular-recordatorios-email.md`.
**Versión** 0.1.0 · 25-nov-2026 · Primera versión. Describe el Peldaño 1 ya construido (landing `/empezar`, `POST /api/lead` a HubSpot, agenda con Calendly, Meta Pixel con consentimiento, legales de la ley 21.719) y marca lo pendiente en §5.

# Nota metodológica

- **Fuentes.** Las decisiones de producto y los textos salen de `docs/decisiones-equipo.md` (25-nov-2026); el diseño por peldaños, de `docs/arquitectura-peldanos.md`; el orden de lo que viene, de `docs/roadmap-80-20.md`. Los textos literales de la interfaz viven en `src/content/landing.ts`: la Spec no los copia, los nombra.
- **Estado de cada requisito.** «construido» = está en `main` con su prueba o su criterio comprobable en el código; «pendiente» = aún no existe. Un pendiente no se construye sin su issue.
- **Criterios verificables.** Cada requisito dice cómo se comprueba: una prueba de vitest (co-ubicada en `src/lib/*.test.ts`), un comando, o una observación concreta en la app desplegada. Las pruebas nunca llaman a Supabase, HubSpot, Calendly ni Meta reales: usan un `fetch` simulado.
- **IDs.** RF = requisito funcional, RN = regla de negocio, RNF = requisito no funcional, TBD = pendiente. Un ID nunca se reutiliza: lo que se retira queda marcado «retirada».

# 1. App · landing de captación

Interfaz única del proyecto (`APP` en `factory.config.json`). Pública, sin sesión: la visita llega desde Instagram o Facebook, casi siempre en el teléfono.

## 1.1 Rutas

| Ruta | Qué hace | Archivo |
|---|---|---|
| `/` | Home de `iapro.cl` con menú y footer del sitio; sus botones de agendar llevan a `/empezar` con los UTM (RF-01) | `src/app/page.tsx`, `src/components/sitio/` |
| `/documentos` | Landing de iapro Documentos; agendar la demo lleva a `/empezar` con los UTM (RF-40) | `src/app/documentos/page.tsx` |
| `/ig` | Redirige a `/empezar?utm_source=ig_bio&utm_medium=social` (enlace de la bio) | `next.config.ts` |
| `/about`, `/services`, `/contact`, `/blog`, `/abogados` | URL del WordPress viejo: redirigen a `/` (o a `/documentos`, la última) (RF-41) | `next.config.ts` |
| `/empezar` | Encabezado, paso de contacto, 4 preguntas, agenda o pantalla de descarte | `src/app/empezar/page.tsx`, `src/components/funnel/` |
| `POST /api/lead` | Recibe el lead, lo guarda en Supabase (§2.5) y hace upsert del contacto en HubSpot (§2.1) | `src/app/api/lead/route.ts`, `src/lib/registroLead.ts` |
| `GET /api/salud` | Dice si la app y Supabase responden, sin devolver datos (RF-33) | `src/app/api/salud/route.ts` |
| `/gracias` | Próximos pasos, video y logos opcionales | `src/app/gracias/page.tsx` |
| `/legal/privacidad`, `/legal/cookies` | Textos legales (§3) | `src/app/legal/` |
| `/agendar?t=<token>` | Calendario para quien llega desde un correo de la secuencia S1 (RF-38) | `src/app/agendar/page.tsx` |
| `/email/baja?t=<token>` | Confirmar la baja del email marketing con un botón (RF-37) | `src/app/email/baja/page.tsx` |
| `POST /api/email/*` | Pendientes, enviado, eventos de Brevo y baja (§2.6) | `src/app/api/email/` |

## 1.2 Requisitos funcionales

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-01 | La portada `/` lleva a `/empezar` sin perder los UTM: es la Home de `docs/contenido/sitio-iapro-v3.md` §2 (sin widget de Calendly ni boletín) y cada botón de agendar abre `/empezar` con los `utm_*` de la visita o, si no trae, con `utm_source=sitio_web&utm_medium=referral&utm_content=home`. WhatsApp va como enlace normal | construido | `src/lib/sitio.test.ts`; `GET /?utm_source=x` responde 200 con la Home (sin redirección) y sus botones de agendar apuntan a `/empezar?utm_source=x` |
| RF-40 | `/documentos` es la landing de iapro Documentos de `docs/contenido/sitio-iapro-v3.md` §3: 8 industrias, cómo funciona, confidencialidad y preguntas frecuentes. Agendar la demo abre `/empezar` con los UTM de la visita o con `utm_content=documentos`; la sección del video aparece solo si hay ID de YouTube | construido | `src/lib/sitio.test.ts` («cada texto de src/content/sitio.ts está tal cual…»); con `videoDocumentosYoutubeId` vacío no aparece el video |
| RF-41 | Las URL del WordPress viejo no dan error: `/about`, `/services`, `/contact` y `/blog` (con lo que venga después) redirigen a `/`, y `/abogados` a `/documentos`. `/ig` no cambia | construido | `src/lib/sitio.test.ts` («las URL viejas del WordPress llevan a la Home o a /documentos») |
| RF-02 | ~~Paso de contacto con WhatsApp~~ | retirada (26-nov-2026) | Reemplazada por RF-23 y RF-24 |
| RF-03 | Al enviar el contacto se crea el contacto en HubSpot con `paso = contacto` y `calificacion = pendiente` | construido | `src/lib/hubspot.test.ts` («mapea el paso 1 a propiedades estándar e iapro_*») |
| RF-04 | Cuatro preguntas, una por pantalla (rol, tamaño, proceso principal, plazo), con botón para volver; las opciones son exactamente los valores internos de las propiedades de HubSpot (§2.1.1) | construido | `src/lib/lead.test.ts` («cada pregunta usa exactamente los valores de la tabla de propiedades») |
| RF-05 | Al responder la última pregunta se califica en el navegador (RN-01 a RN-03) y se actualiza el contacto con respuestas, calificación y paso | construido | `src/lib/calificacion.test.ts` y `src/lib/hubspot.test.ts` («mapea las respuestas y la calificación sin reenviar datos de contacto») |
| RF-06 | Quien califica ve la agenda: widget de Calendly con nombre, email y UTM precargados | construido | `src/lib/calendly.test.ts` («arma la URL de Calendly con nombre, email y UTM») |
| RF-07 | Sin enlace de Calendly válido, el paso de agenda muestra «La agenda está en configuración» en vez del widget | construido | Con `calendlyUrl` vacío en `src/config/publico.ts` y sin `NEXT_PUBLIC_CALENDLY_URL`, el paso de agenda no carga el widget |
| RF-08 | Al confirmar la reserva (mensaje `calendly.event_scheduled` cuyo origen es calendly.com) se marca `paso = agendado`, se envía el evento `Schedule` y se pasa a `/gracias` | construido | `src/lib/calendly.test.ts` («solo acepta mensajes de calendly.com»); en producción, TBD-01 |
| RF-09 | Pantallas de descarte «no es para ti» y «todavía no es el momento» con su botón a Instagram | construido | Respondiendo «Estudiante» se ve la primera; «Solo yo» o «Solo estoy explorando», la segunda |
| RF-10 | `/gracias`: tres pasos; la sección del video aparece solo si hay ID de YouTube; la de logos, solo si hay logos | construido | Con `videoGraciasYoutubeId` vacío no aparece el video; con logos vacíos no aparece la prueba social |
| RF-11 | Los UTM de la URL se guardan 30 días en el navegador; si la persona vuelve con UTM nuevos, reemplazan a los guardados (último contacto) | construido | `src/lib/utm.test.ts` |
| RF-12 | Campo trampa (honeypot): si viene lleno, el servidor responde éxito sin guardar y el navegador no envía eventos al Pixel | construido | `src/lib/lead.test.ts` («honeypotLleno») |
| RF-13 | Al cambiar de pantalla, la vista sube al inicio y el foco va al título del paso | construido | Navegando con teclado, el foco queda en el título de cada paso |
| RF-23 | Paso de contacto: nombre, email de trabajo y empresa; casilla de privacidad obligatoria y casilla de marketing opcional sin marcar. No pide teléfono | pendiente | `src/lib/lead.test.ts` («contactoSchema»): acepta un contacto sin teléfono, normaliza el email y da mensajes en español por campo |
| RF-24 | Quien califica ve, antes de la agenda, una pantalla propia para su celular (WhatsApp, +56 por defecto, misma validación de hoy) con los textos literales de `docs/decisiones-celular-recordatorios-email.md` §1. Es obligatorio para ver los horarios, y el número se envía a HubSpot (`phone`) en una llamada propia, la 4.ª de RF-15, con `paso = agenda`; la llamada de RF-05 no espera al celular. Quien es descartado nunca ve esta pantalla | pendiente | `src/lib/lead.test.ts` («telefonoSchema») y `src/lib/hubspot.test.ts` («envía phone con paso agenda»); respondiendo como calificado se ve la pantalla del celular antes del calendario; como descartado, no |

## 1.3 Reglas de negocio

| ID | Regla | Estado | Criterio verificable |
|---|---|---|---|
| RN-01 | Rol «Estudiante o quiero aprender IA para mí» → «no es para ti». Tiene prioridad sobre RN-02 | construido | `src/lib/calificacion.test.ts` |
| RN-02 | Tamaño «Solo yo» o plazo «Solo estoy explorando» → «todavía no es el momento» | construido | `src/lib/calificacion.test.ts` |
| RN-03 | Quien es descartado igual queda en HubSpot, con `paso = preguntas` y el motivo en `iapro_calificacion`; el proceso principal nunca descarta | construido | `src/lib/calificacion.test.ts` («quien es descartado queda en 'preguntas'») |
| RN-04 | `lifecyclestage = lead` se envía solo al crear el contacto (paso de contacto), nunca en los pasos siguientes | construido | `src/lib/hubspot.test.ts` |
| RN-05 | Sin aceptar la política de privacidad no se guarda ningún dato de contacto | construido | `src/lib/lead.test.ts` («exige aceptar la privacidad en el paso de contacto») |

# 2. Integraciones

## 2.1 POST /api/lead y HubSpot

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-14 | El cuerpo se valida con zod: JSON ilegible o datos inválidos → 400 con los errores por campo; los campos desconocidos se descartan | construido | `src/lib/lead.test.ts` («leadSchema») |
| RF-15 | Upsert del contacto por email en el endpoint batch de contactos de HubSpot, con el token como Bearer; se llama hasta 4 veces por lead (contacto, preguntas, agenda con el celular de RF-24, agendado) y solo se envían las propiedades que vienen. Decisión del 26-nov-2026 (opción A del bloqueo de la tarea #8): las respuestas y la calificación se envían al terminar la última pregunta, como en RF-05, y el celular va aparte; quien abandona en la pantalla del celular queda «califica / agenda» con sus respuestas y sin teléfono | construido | `src/lib/hubspot.test.ts` («buildUpsertBody», «solo envía las propiedades que vienen») |
| RF-16 | Reintenta en 429, 5xx y errores de red: 2 reintentos con espera de 500 y 1000 ms, respetando `Retry-After` (máximo 10 s); no reintenta otros 4xx; el 207 multiestado cuenta como fallo | construido | `src/lib/hubspot.test.ts` («upsertContact») |
| RF-17 | Sin `HUBSPOT_TOKEN` o tras el fallo definitivo, el lead completo queda en los logs (eventos `lead_sin_hubspot` o `lead_hubspot_fallido`) y se responde 202: el usuario nunca queda bloqueado | construido | `src/lib/hubspot.test.ts` («processLead») |

### 2.1.1 Propiedades de HubSpot

Creadas el 25-nov-2026 en el grupo «Información del contacto»; sus etiquetas empiezan con «Embudo iapro:». Los valores de selección son los de `src/lib/lead.ts`.

| Propiedad | Tipo | Valores |
|---|---|---|
| `iapro_rol` | Selección | dueno · gerente · empleado · estudiante |
| `iapro_tamano_empresa` | Selección | 1 · 2-10 · 11-50 · 51-200 · 200+ |
| `iapro_proceso_principal` | Selección | atencion · documentos · datos · ventas · contenido · otro |
| `iapro_plazo` | Selección | este_mes · 1-3_meses · 3-6_meses · explorando |
| `iapro_calificacion` | Selección | pendiente · califica · no_es_para_ti · no_es_momento |
| `iapro_paso_embudo` | Selección | contacto · preguntas · agenda · agendado |
| `iapro_consentimiento_marketing` | Casilla | true / false |
| `iapro_fecha_consentimiento` | Fecha y hora | ISO 8601 con zona |
| `iapro_utm_source`, `iapro_utm_medium`, `iapro_utm_campaign`, `iapro_utm_content` | Texto | hasta 200 caracteres |
| `iapro_cita_inicio` | Fecha y hora | ISO 8601 con zona; inicio de la cita vigente (§2.4) |
| `iapro_cita_estado` | Selección | agendada · cancelada |
| `iapro_cita_reservada` | Fecha y hora | cuándo se hizo la reserva vigente |
| `iapro_cita_enlace` | Texto | enlace de la videollamada |
| `iapro_cita_reprogramar` | Texto | enlace de Calendly para reprogramar o cancelar |
| `iapro_recordatorio_24h`, `iapro_recordatorio_1h` | Fecha y hora | cuándo se envió cada recordatorio de la cita vigente; vacíos al reprogramar |
| `iapro_email_secuencia` | Selección | s1 · s2 · s3 · s4 · ninguna; secuencia de email marketing (§2.6) |
| `iapro_email_paso` | Número | 0 a 7; último correo enviado |
| `iapro_email_estado` | Selección | activo · terminado · agendo · baja · rebote · queja · pausado |
| `iapro_email_ultimo_envio` | Fecha y hora | cuándo se envió el último correo |
| `iapro_email_ultima_apertura` | Fecha y hora | solo referencia (RN-12) |
| `iapro_email_ultimo_clic` | Fecha y hora | último clic válido |
| `iapro_email_clics` | Número | clics válidos acumulados |
| `iapro_email_agendo_desde` | Texto | s1-e1 a s1-e7; el último correo que recibió antes de agendar |
| `iapro_interes` | Selección | frio · tibio · caliente (RN-12) |

Las 9 propiedades de §2.6 se crearon en el portal el 28-nov-2026, en el grupo «Información del contacto», con el OK de Sergio. El plan gratis de HubSpot permite 10 propiedades personalizadas y con estas van 9: queda 1, reservada para `iapro_asistio` (S2, TBD-11). Una propiedad más exige un plan pago.

Campos estándar: `firstname`, `email` (llave del upsert), `phone`, `company`, `lifecyclestage`.

## 2.5 Supabase (fuente principal de leads)

Decisión de Sergio del 28-nov-2026: la copia completa y propia de cada lead vive en Supabase (proyecto de producción, región São Paulo, plan gratis); HubSpot sigue recibiendo todo como copia de trabajo del CRM. La tabla se crea con `supabase/migrations/20261128200000_leads.sql`. Solo el servidor escribe, con `SUPABASE_URL` y `SUPABASE_SECRET_KEY` (variables de Railway, solo production); RLS activo y sin políticas.

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-30 | Orden de cada llamada a `POST /api/lead`: primero el upsert en Supabase, después HubSpot (RF-15 a RF-17 sin cambios) y, si Supabase guardó, se anota ahí `hubspot_sincronizado` y `hubspot_intento_en`. Responde 200 solo si quedó en los dos; si no, 202. La respuesta trae `guardadoEnSupabase` y `guardadoEnHubSpot` | construido | `src/lib/registroLead.test.ts` («guarda primero en Supabase, después en HubSpot…») |
| RF-31 | Upsert en `leads` por email (`on_conflict=email`, `resolution=merge-duplicates`): solo se envían las columnas que vienen; en el paso de contacto se guarda `privacidad_aceptada_en` con la hora del servidor; el email nunca va en la URL. Cada cambio de paso o calificación deja una fila en `lead_eventos` (trigger) | construido | `src/lib/supabase.test.ts` («toLeadRow», «upsertLeadRow») y la migración |
| RF-32 | Sin `SUPABASE_URL`/`SUPABASE_SECRET_KEY` (evento `lead_sin_supabase`) o tras el fallo (1 reintento en 429, 5xx y errores de red; evento `lead_supabase_fallido`), la fila completa queda en los logs y HubSpot igual se intenta: la persona nunca queda bloqueada | construido | `src/lib/registroLead.test.ts` («si Supabase falla…», «sin configuración…») |
| RF-33 | `GET /api/salud` hace una consulta mínima a `leads` y responde `ok`/`error`/`sin_configurar` sin datos; el servicio cron `supabase-despierto` de Railway (production) lo llama una vez al día para que el plan gratis no se pause | construido | `src/lib/supabase.test.ts` («supabaseResponde»); en Railway, «Cron Runs» del servicio muestra `ok: true, supabase: ok` |

## 2.2 Calendly

Evento «Diagnóstico Gratuito iapro» (30 minutos, videollamada), incrustado con el script oficial de Calendly; sirve el plan gratis. El enlace está en `src/config/publico.ts`. Requisitos: RF-06 a RF-08.

## 2.3 Meta Pixel y medición

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-18 | El Pixel «iapro-embudo» se carga solo si hay ID y la persona aceptó las cookies de medición; si después las rechaza, deja de enviar (`consent revoke`) | construido | Sin aceptar el banner, la página no pide `connect.facebook.net`; tras aceptar, sí |
| RF-19 | Eventos: `PageView` una vez por ruta, `Lead` al terminar el paso de contacto y `Schedule` al confirmar la reserva | construido | Con el Pixel cargado, la herramienta de eventos de Meta muestra los tres eventos en ese orden |

Métrica de la semana: diagnósticos agendados por cada 100 visitas a `/empezar`, separada por `utm_content`.

## 2.4 Recordatorios de la cita (n8n)

La app decide qué recordatorio toca y lo guarda en HubSpot; n8n solo pregunta, envía con la API transaccional de Brevo y confirma (regla de la ficha n8n: «n8n nunca decide»). Diseño y frecuencia: `docs/decisiones-celular-recordatorios-email.md` §2.

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-25 | `POST /api/calendly` recibe los webhooks `invitee.created` e `invitee.canceled` de Calendly, verifica la firma `Calendly-Webhook-Signature` con `CALENDLY_WEBHOOK_SECRET` (401 si no calza) y hace upsert del contacto por email con `iapro_cita_*` (§2.1.1). Una reprogramación deja la cita nueva y vacía `iapro_recordatorio_24h` e `iapro_recordatorio_1h`; una cancelación deja `iapro_cita_estado = cancelada` | construido | `src/lib/calendly-webhook.test.ts`: firma válida, firma inválida (401), reserva, reprogramación y cancelación, con `fetch` simulado |
| RF-26 | `GET /api/recordatorios/pendientes`, firmado con HMAC-SHA256 (`N8N_HMAC_SECRET`; 401 si no calza), devuelve los recordatorios que tocan según RN-06 y RN-07: email, nombre, tipo (`24h` o `1h`), inicio en hora de Chile, enlace de la videollamada y enlace para reprogramar | construido | `src/lib/recordatorios.test.ts` («ventanas de RN-06 y RN-07», «no repite lo ya enviado», «ignora canceladas»), con reloj y `fetch` simulados |
| RF-27 | `POST /api/recordatorios/enviado`, firmado igual, marca en HubSpot `iapro_recordatorio_24h` o `iapro_recordatorio_1h` con la hora del envío; la marca es idempotente | construido | `src/lib/recordatorios.test.ts` («marca el envío una sola vez») |
| RF-28 | Workflow de n8n `embudo-recordatorios`: cada 10 minutos llama a RF-26, envía cada recordatorio con la API transaccional de Brevo (`BREVO_API_KEY`; remitente «iapro» desde `EMAIL_REMITENTE_MARKETING`, del subdominio `correo.iapro.cl`; respuestas a `EMAIL_REMITENTE`; texto de §2.4.1 tal como lo arma RF-26) y confirma con RF-27. No tiene ningún `IF` de negocio | construido | `n8n/workflows/pruebas/embudo-recordatorios.json` con su prueba de copia idéntica (`src/lib/recordatorios-n8n.test.ts`, ficha n8n); en n8n, una cita de prueba recibe los dos correos |
| RF-29 | Sin `CALENDLY_WEBHOOK_SECRET` o `N8N_HMAC_SECRET`, los endpoints de §2.4 responden 503 y lo registran (`recordatorios_sin_config`), sin exponer el detalle | construido | `src/lib/recordatorios.test.ts` («sin secretos responde 503») |

| ID | Regla | Estado | Criterio verificable |
|---|---|---|---|
| RN-06 | Recordatorio de 24 h: toca entre 24 h y 3 h antes del inicio, solo si la reserva se hizo 26 h o más antes del inicio y la cita está `agendada` y sin `iapro_recordatorio_24h` | pendiente | `src/lib/recordatorios.test.ts` |
| RN-07 | Recordatorio de 1 h: toca dentro de los 60 minutos previos al inicio, si la cita está `agendada` y sin `iapro_recordatorio_1h`; pasado el inicio, ya no se envía | pendiente | `src/lib/recordatorios.test.ts` |
| RN-08 | Los recordatorios son mensajes de servicio: no dependen del consentimiento de marketing ni agregan a nadie a una lista | pendiente | Revisión de `src/lib/recordatorios.ts`: no lee `iapro_consentimiento_marketing` |

### 2.4.1 Plantillas de los recordatorios

Asunto y cuerpo en español de Chile, tuteo y texto plano con enlaces. Viven en `src/content/recordatorios.ts` y n8n los recibe ya armados desde RF-26, para que n8n no decida nada.

- **24 h** · Asunto: «Mañana es tu diagnóstico con iapro (<hora> hrs)». Cuerpo: saludo con el nombre; día y hora en hora de Chile; enlace de la videollamada; «Para aprovechar los 30 minutos, piensa en 1 o 2 tareas repetitivas que hoy te quitan tiempo»; «¿No puedes? Elige otra hora aquí» con el enlace para reprogramar.
- **1 h** · Asunto: «En 1 hora: tu diagnóstico con iapro». Cuerpo: saludo con el nombre; «Te esperamos a las <hora> hrs»; enlace de la videollamada destacado; enlace para reprogramar.

## 2.6 Email marketing · secuencia S1 (Brevo y n8n)

Siete correos para quien calificó, aceptó recibir correos y no agendó. La app decide quién recibe qué y lo arma; n8n solo pregunta, envía con la API transaccional de Brevo y confirma; Brevo avisa los eventos directo a la app. Diseño, textos y medición: `docs/email/secuencia-s1.md`. Los segmentos S2 a S4 siguen en TBD-11.

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-34 | `POST /api/email/pendientes`, firmado con HMAC-SHA256 (`N8N_HMAC_SECRET`, cuerpo vacío; 401 si no calza), guarda las transiciones de RN-14 y, en horario hábil (RN-11), devuelve hasta 50 correos que tocan según RN-09 y RN-10, ya armados (§2.6.1): email, nombre, código `s1-e<n>`, asunto, HTML, texto y las cabeceras `List-Unsubscribe` y `List-Unsubscribe-Post` | pendiente | `src/lib/email/rutas.test.ts` («RF-34»), con reloj y `fetch` simulados |
| RF-35 | `POST /api/email/enviado`, firmado igual, con `{ email, correo }`: guarda en HubSpot el paso, la hora del envío y el estado (`activo`, o `terminado` tras el correo 7); el correo 1 deja `iapro_interes = frio` y 0 clics. Es idempotente y solo avanza a quien sigue `activo` (o recién entra con el correo 1): nunca revive a quien agendó, terminó, se dio de baja, rebotó o se quejó | pendiente | `src/lib/email/rutas.test.ts` («RF-35») y `src/lib/email/secuencia.test.ts` |
| RF-36 | `POST /api/email/brevo` recibe los webhooks de Brevo con `Authorization: Bearer <BREVO_WEBHOOK_TOKEN>` (401 si no calza): apertura, clic, rebote duro, spam y baja. Solo cambia a contactos de la secuencia; lo demás se acusa con 200 sin escribir | pendiente | `src/lib/email/rutas.test.ts` («RF-36») |
| RF-37 | Baja: `/email/baja?t=<token>` muestra un botón que hace `POST /api/email/baja`, y la misma ruta atiende la baja en un clic del lector (RFC 8058). Deja `iapro_email_estado = baja` e `iapro_consentimiento_marketing = false`. Nunca da de baja con un GET | pendiente | `src/lib/email/rutas.test.ts` («RF-37»); en la app, el enlace del pie muestra el botón y al apretarlo dice «Listo, ya no te escribiremos» |
| RF-38 | `/agendar?t=<token>` muestra el calendario precargado con el nombre y el email del contacto del token y con las UTM del correo; al reservar pasa a `/gracias`. No escribe en HubSpot: la cita la guarda RF-25 y las `iapro_utm_*` del lead no cambian. Con un token inválido muestra «Este enlace ya no sirve» y un botón a `/empezar` | pendiente | `src/lib/email/rutas.test.ts` («RF-38») |
| RF-39 | Workflow de n8n `embudo-email-envios`: cada 10 minutos llama a RF-34, envía cada correo con la API transaccional de Brevo (remitente «iapro» desde `EMAIL_REMITENTE_MARKETING`, del subdominio `correo.iapro.cl`; respuestas a `EMAIL_REMITENTE`; etiqueta `s1-e<n>`) y confirma con RF-35. Si Brevo falla, no confirma: la pasada siguiente lo vuelve a pedir. No tiene ningún `IF` de negocio | pendiente | JSON en `n8n/workflows/pruebas/` con su prueba de copia idéntica (`src/lib/email/n8n.test.ts`); en la instancia, un contacto de prueba recibe el correo 1 |

| ID | Regla | Estado | Criterio verificable |
|---|---|---|---|
| RN-09 | Entra a S1 quien tiene `iapro_calificacion = califica`, `iapro_consentimiento_marketing = true`, sin cita `agendada`, sin `iapro_email_estado` y fue creado entre 7 días y 2 horas antes. Nunca entra el celular | pendiente | `src/lib/email/secuencia.test.ts` («RN-09 y RN-10») |
| RN-10 | Cada correo espera un mínimo de días corridos desde el anterior enviado: 2, 2, 3, 3, 4 y 7 para los correos 2 a 7. Nunca llegan dos con menos de 2 días entre ellos | pendiente | `src/lib/email/secuencia.test.ts` |
| RN-11 | Los correos salen de lunes a viernes, de 9:00 a 18:00, hora de Chile | pendiente | `src/lib/email/secuencia.test.ts` («RN-11») |
| RN-12 | Se mide por el clic. Un clic no cuenta si llega menos de 2 minutos después del envío (filtros de seguridad) o si es en el enlace de baja o de la política. Clic en `/agendar`, o 2 clics o más → `caliente`; otro clic → `tibio`; `caliente` baja a `tibio` a los 7 días sin clic, y `tibio` a `frio` a los 30. Las aperturas solo se guardan; las aperturas por proxy no se registran | pendiente | `src/lib/email/secuencia.test.ts` («RF-36 y RN-12») |
| RN-13 | Los enlaces de los correos llevan un token `<id de HubSpot>.<firma>`, firmado con una clave derivada de `N8N_HMAC_SECRET` y distinto para agendar y para la baja. Ninguna URL lleva el email ni el nombre | pendiente | `src/lib/email/token.test.ts` |
| RN-14 | Quien agenda sale de la secuencia (`agendo`, con el último correo en `iapro_email_agendo_desde`); quien retira el consentimiento queda `baja`; spam y baja ponen el consentimiento en `false` | pendiente | `src/lib/email/secuencia.test.ts` («RN-13 y RN-14») |

### 2.6.1 Textos de la secuencia S1

Viven en `src/content/email-s1.ts`, con los textos literales de `docs/email/secuencia-s1.md` §3: saludo con el primer nombre, una idea o un caso en cada correo y el botón de agenda al final, variantes por proceso (correos 2 y 3) y por tamaño (correo 4), y el pie legal con la baja, la política de privacidad y los datos de `src/config/empresa.ts`. Un caso del correo 2 solo se envía con `confirmado: true`; mientras tanto va el bloque genérico. Lo que viene del lead se escapa en el HTML.

# 3. Privacidad y consentimiento (ley 21.719)

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-20 | Banner de cookies con aceptar y rechazar; la elección se guarda 6 meses en la cookie propia `iapro_consent` (SameSite=Lax, Secure en https) y se puede reabrir desde el pie de página | construido | `src/lib/consent.test.ts` |
| RF-21 | `/legal/privacidad` y `/legal/cookies` muestran `content/legal/*.md` con los datos de `src/config/empresa.ts`; un token sin valor queda a la vista para detectarlo; el RUT no se publica (decisión del dueño, 25-nov-2026) | construido | `src/lib/tokens.test.ts` |
| RF-22 | El consentimiento de marketing se guarda con su fecha y hora (`iapro_fecha_consentimiento`) | construido | `src/lib/hubspot.test.ts` («marca el consentimiento de marketing como 'true'») |

# 4. Requisitos no funcionales

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RNF-01 | Los valores públicos (Pixel, enlace de Calendly, video) viven en `src/config/publico.ts`; una variable `NEXT_PUBLIC_*` con valor tiene prioridad y queda fija al compilar | construido | `valorPublico` de `src/config/publico.ts` |
| RNF-02 | Secretos solo en el servidor y en las variables de Railway (production), nunca en el repo ni con prefijo `NEXT_PUBLIC_`: `HUBSPOT_TOKEN`, `SUPABASE_SECRET_KEY` (§2.5), desde §2.4 `CALENDLY_TOKEN`, `CALENDLY_WEBHOOK_SECRET` y `N8N_HMAC_SECRET` (este último también en n8n), y desde §2.6 `BREVO_WEBHOOK_TOKEN` (en la app y en el webhook de Brevo) y `BREVO_API_KEY` (solo en n8n) | construido para `HUBSPOT_TOKEN` y `SUPABASE_SECRET_KEY`; pendiente para los de §2.4 y §2.6 | El job `secretos` del gate (`.github/gitleaks.toml`) no encuentra tokens |
| RNF-03 | Node 22 (`.nvmrc`), pnpm 9.15.9; Railway compila con `pnpm build` y arranca con `pnpm start` usando `PORT` | construido | El gate (`.github/workflows/gate.yml`) corre lint, tipos, pruebas y build en verde |
| RNF-04 | Las pruebas nunca llaman a servicios reales: Supabase, HubSpot, Calendly y Meta van simulados | construido | `src/lib/hubspot.test.ts` y `src/lib/supabase.test.ts` usan un `fetch` simulado |
| RNF-05 | Español de Chile neutro, tuteo, sin jerga técnica en la interfaz | construido | Textos de `src/content/landing.ts` |
| RNF-06 | Pensada primero para el teléfono (375 px de ancho) | construido | `/empezar` y `/gracias` se usan completas a 375 px sin desplazamiento horizontal |

# 5. Pendientes

Lo que falta para que el embudo traiga y siga leads solo. Ninguno se construye sin su issue.

| ID | Pendiente | Estado | Criterio de cierre |
|---|---|---|---|
| TBD-01 | Prueba real de punta a punta en producción: reserva en Calendly desde un celular | pendiente | El contacto de prueba queda en HubSpot con las propiedades de §2.1.1, `paso = agendado`, y la invitación llega al correo |
| TBD-02 | Servicio de producción en Railway con `HUBSPOT_TOKEN` y dominio público | cerrado (26-nov-2026) | `POST /api/lead` respondió 200 con `guardadoEnHubSpot: true` en https://sitioembudoventa-production.up.railway.app |
| TBD-03 | Dominio `iapro.cl` (requiere sacar el DNS de HostGator; reemplaza a `go.iapro.cl` desde el 28-nov-2026) | pendiente | `https://iapro.cl/ig` abre `/empezar` con los UTM de la bio y certificado válido |
| TBD-04 | Perfil de Instagram: bio con un solo enlace con UTM, 3 posts fijados y destacadas (tanda 3) | pendiente | La bio enlaza a `/empezar?utm_source=ig_bio` y los 3 posts están fijados |
| TBD-05 | Comentario con palabra clave → DM automático con el enlace, con ManyChat (tanda 3) | pendiente | Comentar la palabra clave en un Reel trae el DM con el enlace y su `utm_content` |
| TBD-06 | Motor de contenido sin cara: 30 guiones, plantillas y calendario de publicación (tanda 4) | pendiente | Hay 30 guiones revisados y publicaciones programadas por un mes |
| TBD-07 | ~~Seguimiento con HubSpot o n8n~~ | retirada (26-nov-2026) | Los recordatorios pasan a §2.4 (RF-25 a RF-29) y la secuencia para quien no agendó, a TBD-11 |
| TBD-08 | Video de 2 minutos para `/gracias` (guion en `docs/guion-video-gracias.md`) | pendiente | `videoGraciasYoutubeId` tiene valor y la sección se ve en `/gracias` |
| TBD-09 | Logos de clientes con permiso para la prueba social de `/gracias` | pendiente | Los logos aparecen en `/gracias` |
| TBD-10 | Zona horaria y moneda del portal de HubSpot | cerrado (26-nov-2026) | Zona horaria UTC -03:00 Santiago; la moneda queda en USD (cambiarla es difícil de revertir y el embudo no la usa) |
| TBD-11 | Email marketing por segmento con Brevo (plan gratis) y n8n, personalizado por proceso; **tanda independiente** | en curso (28-nov-2026) | S1 quedó en §2.6. Faltan S2 (agendó: según asistencia, con `iapro_asistio`), S3 (cada 15 días, con la pausa a los 90 días sin clic) y S4 (boletín). Diseño en `docs/decisiones-celular-recordatorios-email.md` §3 |
| TBD-12 | Agregar Brevo a la tabla de proveedores de `content/legal/privacidad.md` (va con TBD-11) | cerrado (28-nov-2026) | La política lista Brevo con su finalidad y país, y el registro de aperturas y clics |
| TBD-13 | Proyecto de Supabase de producción con la migración aplicada y `SUPABASE_URL`/`SUPABASE_SECRET_KEY` en Railway (production) | pendiente | `GET /api/salud` en producción responde `{"ok":true,"supabase":"ok"}` y un lead de prueba responde `guardadoEnSupabase: true` |
| TBD-14 | Reenvío automático a HubSpot de los leads con `hubspot_sincronizado = false` (n8n o un endpoint firmado) | pendiente | Un lead que falló en HubSpot queda sincronizado sin intervención |
| TBD-15 | Llamada diaria a `GET /api/salud` de producción para que Supabase no se pause | cerrado (28-nov-2026) | Servicio cron `supabase-despierto` en Railway (production): imagen `curlimages/curl`, todos los días a las 00:00 UTC (21:00 en Chile), sin secretos. No va en `.github/workflows` (es de la fábrica) ni en n8n (el n8n de iapro aún no existe; se puede mover ahí cuando exista). Primera ejecución: `ok: true, supabase: ok` |
| TBD-16 | Boletín mensual del footer del sitio («Un caso real de IA aplicada a PyMEs, cada mes en tu correo», `docs/contenido/sitio-iapro-v3.md` §2.10) | pendiente | Hay proveedor de envío en la política de privacidad y el formulario pide el consentimiento de marketing; recién entonces se construye |
| TBD-17 | Video demo de `/documentos` (`docs/contenido/sitio-iapro-v3.md` §3.4) | pendiente | `videoDocumentosYoutubeId` tiene valor y la sección del video se ve en `/documentos` |

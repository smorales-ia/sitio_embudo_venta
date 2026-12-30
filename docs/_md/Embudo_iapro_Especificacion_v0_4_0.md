**Embudo iapro · Especificación**

**v0.4.0** · Embudo de captación del Diagnóstico de automatización con IA de iapro (Peldaño 1) y, desde la 0.4.0, embudo de venta del SaaS «Escritura en un clic» (§6). Única y normativa para la fábrica: si el código, un documento o un issue chocan con ella, manda la Spec (y se corrige el otro o se sube la versión de la Spec).

**Versión** 0.4.0 · 14-dic-2026 · Entra la segunda oferta del embudo, `escritura` (§6: RF-42 a RF-59, RN-15 a RN-23), decidida por el equipo de expertos a partir de la orden RF1–RF11 de Sergio: Supabase pasa a ser el cerebro del embudo con adaptadores y una cola de salida que n8n transporta (RF-42 a RF-44), landing de venta `/escritura` con su flujo, demo y avisos (RF-45 a RF-50), negocio y etapas en el CRM (RF-51, RF-52), secuencia de correo SE (RF-53), contrato genérico embudo → SaaS para contratar en línea (RF-54, RF-55), página de videos (RF-56) y redes con respuesta automática por n8n + Meta (RF-57 a RF-59). Se suman RF-60 (§3), RNF-07 y RNF-08 (§4); TBD-05 (ManyChat) y TBD-14 cierran en RF-59 y RF-44; entran TBD-18 a TBD-21. La oferta `diagnostico` no cambia. Fuente: `docs/embudo-escritura/01-diseno-construccion.md`.

**Agregado a 0.4.0** · 30-dic-2026 · Cierra TBD-11: la campaña de email marketing queda completa en la §2.7 (RF-61 a RF-66, RN-24 a RN-27), decidida por el equipo de expertos a partir de `docs/_pedidos/Pedidos_Nuevos_20261230/RF_CampMarketing_EmbudoVta_V1.docx` y del diseño del 26-nov-2026. Los cuatro segmentos corren sobre un solo motor: el de RF-53 (estado en Supabase, cola de salida, `embudo-salidas`), así que S1 se muda de las 9 propiedades de HubSpot a Supabase (cierra TBD-20) y se retiran RF-34, RF-35 y el workflow `embudo-email-envios`. Sin propiedades nuevas en el CRM, sin workflows nuevos y sin secretos nuevos. El boletín mensual del pie del sitio entra en RF-66 (cierra TBD-16). Fuente: `docs/campana-marketing/01-diseno-construccion.md`.
**Agregado a 0.3.0** · 28-nov-2026 · Entra la secuencia S1 de email marketing (§2.6: RF-34 a RF-39, RN-09 a RN-14), con Brevo y n8n, y Brevo pasa a la política de privacidad (cierra TBD-12). Los segmentos S2 a S4 siguen en TBD-11. Fuente: `docs/email/secuencia-s1.md`.
**Agregado a 0.3.0** · 29-nov-2026 · Los recordatorios de la cita (RF-28) se envían con la API transaccional de Brevo, la misma del email marketing (§2.6), en vez de Gmail: una sola cuenta y una sola clave (`BREVO_API_KEY`). RF-25 a RF-29 quedan construidos y el webhook de Calendly, suscrito en el plan gratis.
**Agregado a 0.3.0** · 3-dic-2026 · El sitio viejo de `iapro.cl` se rehace dentro de la app (decisión de Sergio): `/` deja de redirigir y pasa a ser la Home (RF-01), entra `/documentos` (RF-40) y las URL del WordPress viejo redirigen (RF-41). Todo botón de agendar lleva a `/empezar`; el boletín y el video demo quedan en TBD-16 y TBD-17. Fuente: `docs/contenido/sitio-iapro-v3.md`.
**Agregado a 0.3.0** · 5-dic-2026 · Los recordatorios de la cita (RF-28) salen desde el mismo remitente autenticado de la secuencia S1 (`EMAIL_REMITENTE_MARKETING`, subdominio `correo.iapro.cl`) y las respuestas llegan a `EMAIL_REMITENTE` (decisión de Sergio): así Gmail deja de mostrarlos «a través de brevosend.com».
**Versión** 0.3.0 · 28-nov-2026 · Supabase entra como fuente principal de leads (decisión de Sergio): `POST /api/lead` guarda primero en Supabase y después en HubSpot, que queda como copia de trabajo del CRM (§2.5, RF-30 a RF-33). Se suma `GET /api/salud` y la política de privacidad lista a Supabase.
**Versión** 0.2.0 · 26-nov-2026 · El celular pasa a una pantalla propia después de calificar (RF-23, RF-24; se retira RF-02) y entran los recordatorios de la cita por email con n8n (§2.4). El email marketing queda como TBD-11, en una tanda independiente. Fuente: `docs/decisiones-celular-recordatorios-email.md`.
**Versión** 0.1.0 · 25-nov-2026 · Primera versión. Describe el Peldaño 1 ya construido (landing `/empezar`, `POST /api/lead` a HubSpot, agenda con Calendly, Meta Pixel con consentimiento, legales de la ley 21.719) y marca lo pendiente en §5.

# Nota metodológica

- **Fuentes.** Las decisiones de producto y los textos salen de `docs/decisiones-equipo.md` (25-nov-2026); el diseño por peldaños, de `docs/arquitectura-peldanos.md`; el orden de lo que viene, de `docs/roadmap-80-20.md`. Los textos literales de la interfaz viven en `src/content/landing.ts`: la Spec no los copia, los nombra. Las decisiones y los textos de la oferta `escritura` (§6) salen de `docs/embudo-escritura/01-diseno-construccion.md` y viven en `src/content/escritura.ts`, `src/content/email-escritura.ts` y `src/content/social.ts`. Las de la campaña de email marketing (§2.7), de `docs/campana-marketing/01-diseno-construccion.md`, y viven en `src/content/email-campana.ts`.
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
| `/cita/asistencia` | Marca en un clic si la persona asistió a la reunión; solo para el dueño, con token firmado (RF-63) | `src/app/cita/asistencia/`, `src/app/api/cita/asistencia/route.ts` |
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

Las 9 propiedades de §2.6 se crearon en el portal el 28-nov-2026, en el grupo «Información del contacto», con el OK de Sergio. El plan gratis de HubSpot permite 10 propiedades personalizadas y con estas van 9: queda 1 libre. Desde la §2.7 (30-dic-2026) esa propiedad **no** se usa: la asistencia a la reunión se marca en un clic y se guarda en Supabase (RF-63), y el segmento vive en `leads.correo_secuencia` (RF-62). La propiedad libre queda de reserva y una más exige un plan pago. Las 9 propiedades `iapro_email_*` pasan a ser copia de trabajo: las escribe la cola y ninguna decisión las lee (RF-61).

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

Siete correos para quien calificó, aceptó recibir correos y no agendó. La app decide quién recibe qué y lo arma; n8n solo pregunta, envía con la API transaccional de Brevo y confirma; Brevo avisa los eventos directo a la app. Diseño, textos y medición: `docs/email/secuencia-s1.md`. **Desde la §2.7 (30-dic-2026)** el estado de S1 se muda a Supabase y sus envíos pasan a la cola de salida (RF-61): RF-34 y RF-35 dejan de existir al cerrar esa tanda, y RF-36 a RF-38 (webhook de Brevo, baja y `/agendar`) siguen valiendo para los cuatro segmentos.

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
| RN-13 | Los enlaces de los correos llevan un token `<id del lead>.<firma>` (el de HubSpot hasta RF-61; el de Supabase desde RF-61, como en RF-53), firmado con una clave derivada de `N8N_HMAC_SECRET` y distinto para agendar y para la baja. Ninguna URL lleva el email ni el nombre | pendiente | `src/lib/email/token.test.ts` |
| RN-14 | Quien agenda sale de la secuencia (`agendo`, con el último correo en `iapro_email_agendo_desde`); quien retira el consentimiento queda `baja`; spam y baja ponen el consentimiento en `false` | pendiente | `src/lib/email/secuencia.test.ts` («RN-13 y RN-14») |

### 2.6.1 Textos de la secuencia S1

Viven en `src/content/email-s1.ts`, con los textos literales de `docs/email/secuencia-s1.md` §3: saludo con el primer nombre, una idea o un caso en cada correo y el botón de agenda al final, variantes por proceso (correos 2 y 3) y por tamaño (correo 4), y el pie legal con la baja, la política de privacidad y los datos de `src/config/empresa.ts`. Un caso del correo 2 solo se envía con `confirmado: true`; mientras tanto va el bloque genérico. Lo que viene del lead se escapa en el HTML.

## 2.7 Email marketing · un solo motor y los segmentos S2, S3 y S4

Cierra TBD-11. Los cuatro segmentos del diseño del 26-nov-2026 (`docs/decisiones-celular-recordatorios-email.md` §3) quedan sobre **el mismo motor** que ya usa la oferta `escritura` (RF-53): el estado vive en Supabase (RN-15), la app decide qué correo toca y la cola de salida (RF-44) lo entrega con el workflow `embudo-salidas`; Brevo solo envía y avisa los eventos (RF-36). **No se crea ninguna propiedad de HubSpot** (el plan gratis va en 9 de 10, §2.1.1) **ni ningún workflow nuevo de n8n**, y el motor viejo de S1 (`embudo-email-envios`, RF-34 y RF-35) se retira cuando RF-61 esté en producción. Diseño, textos y medición: `docs/campana-marketing/01-diseno-construccion.md`.

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-61 | Un solo motor de correo (cierra TBD-20): la secuencia S1 (§2.6) pasa a `leads.correo_*` y `correo_eventos` de Supabase con el modelo de RF-53 —`correo_secuencia = 's1'`, los mismos pasos, mínimos, horario hábil, tokens y reglas de interés— y sale por la cola (salida `correo`, tipo `secuencia`, etiqueta `s1-e<n>`). Las 9 propiedades `iapro_email_*` e `iapro_interes` quedan como copia de trabajo: cada cambio de estado encola una salida `crm` que las escribe, y ninguna decisión las lee. `POST /api/email/pendientes` y `POST /api/email/enviado` (RF-34, RF-35) dejan de existir con sus pruebas; migración `supabase/migrations/20261230120000_campana_segmentos.sql` | pendiente | `src/lib/correos/secuencia-diagnostico.test.ts` («S1 con el estado en Supabase», «encola la copia al CRM»); `src/lib/email/rutas.test.ts` sigue en verde para RF-36 a RF-38; `grep -r "iapro_email_" src/lib --include=*.ts` solo aparece en el adaptador del CRM |
| RF-62 | `src/lib/correos/segmentos.ts` calcula el segmento de cada lead de la oferta `diagnostico` con las condiciones de RN-24 y lo guarda en `leads.correo_secuencia`; un lead sin `consentimiento_marketing` queda en `ninguna`. Cada cambio de segmento deja su fila en `lead_eventos` y encola la copia al CRM. Lo recalcula la misma pasada de la cola, sin ruta nueva ni `IF` en n8n | pendiente | `src/lib/correos/segmentos.test.ts` («cada combinación de calificación, cita y asistencia da el segmento esperado», «sin consentimiento queda en ninguna», «nunca devuelve dos segmentos»), con reloj simulado |
| RF-63 | Asistencia a la reunión en un clic, sin tocar el CRM: 30 minutos después del fin de cada cita `agendada`, la cola manda a `EMAIL_AVISOS_DUENO` un aviso con el nombre, el email y dos botones firmados con el token de RN-13 («Sí, asistió» y «No llegó»); `POST /api/cita/asistencia` con ese token escribe `leads.asistio` y `asistio_en`, es idempotente y nunca da de baja a nadie. `GET` solo muestra la pantalla de confirmación, con los textos de §2.7.1 | pendiente | `src/lib/correos/asistencia.test.ts` («el aviso sale una sola vez por cita», «dos clics dejan una sola marca», «un token de baja no sirve para marcar asistencia», «401 con token inválido») |
| RF-64 | Segmento S2 (agendó): ningún correo antes de la cita (RN-26). Con `asistio = true`, un correo de resumen y próximos pasos a las 2 horas del fin; con `asistio = false`, dos correos para reagendar (a las 2 horas y a los 3 días) con el enlace de `/agendar`; sin respuesta a `asistio` después de 72 horas, no sale ninguno y el lead espera. Al terminar, pasa a S3 | pendiente | `src/lib/correos/secuencia-diagnostico.test.ts` («S2 calla antes de la cita», «asistió: un solo correo», «no asistió: dos correos», «sin marca de asistencia no manda nada») |
| RF-65 | Segmento S3 (todavía no es el momento, o terminó S1 sin agendar): un correo cada 15 días con un caso y una idea según el proceso principal, y cada 2 meses una invitación al diagnóstico con el enlace de `/agendar`. Se pausa solo (`correo_estado = pausado`) a los 90 días corridos sin ningún clic válido y no vuelve a escribir hasta que la persona haga clic o vuelva a entrar por el formulario | pendiente | `src/lib/correos/secuencia-diagnostico.test.ts` («S3 cada 15 días», «la invitación cada 2 meses», «se pausa a los 90 días sin clic», «un clic la reactiva»), con reloj simulado |
| RF-66 | Segmento S4 (no es para ti) y boletín mensual (cierra TBD-16): un solo correo al mes con un caso real y una idea, sin venta ni llamado a agendar, igual para S4 y para quien se suscribe desde el pie del sitio. El formulario del pie pide el email y la casilla de marketing, y guarda el lead con `calificacion = no_es_para_ti` y `correo_secuencia = 's4'` por `POST /api/lead`, sin preguntas ni teléfono | pendiente | `src/lib/correos/secuencia-diagnostico.test.ts` («S4 recibe solo el boletín», «el boletín no lleva llamado a agendar»); `src/lib/lead.test.ts` («el alta del boletín no pide teléfono ni preguntas») |

| ID | Regla | Estado | Criterio verificable |
|---|---|---|---|
| RN-24 | Una persona está en un solo segmento a la vez y lo decide la app: `s1` quien cumple RN-09; `s2` quien tiene cita `agendada` o `hecha`; `s3` quien tiene `calificacion = no_es_momento` o terminó S1 o S2 sin agendar; `s4` quien tiene `calificacion = no_es_para_ti` o se suscribió al boletín; `ninguna` sin `consentimiento_marketing`. Quien agenda pasa a `s2` en la pasada siguiente y sale de S1 con `correo_agendo_desde` (RN-14); quien cancela la cita y no reagenda vuelve a `s1` si le quedan correos, y si no, a `s3`. Extiende RN-19 a la oferta `diagnostico` | pendiente | `src/lib/correos/segmentos.test.ts` («RN-24») |
| RN-25 | Frecuencia máxima de un correo de marketing cada 2 días por persona, sumando **todos** los segmentos y las dos ofertas; los recordatorios de la cita (§2.4) no cuentan y nunca se posponen por esta regla (RN-08). El horario hábil de RN-11 y los mínimos entre correos de RN-10 siguen valiendo | pendiente | `src/lib/correos/secuencia-diagnostico.test.ts` («nunca dos correos de marketing con menos de 2 días», «un recordatorio no desplaza un correo») |
| RN-26 | S2 no manda ningún correo entre la reserva y el fin de la cita: esa ventana es de los recordatorios (RN-06, RN-07). Un correo de marketing nunca reemplaza a un recordatorio ni al revés | pendiente | `src/lib/correos/secuencia-diagnostico.test.ts` («RN-26») |
| RN-27 | La baja manda: con `correo_estado = baja` la persona no vuelve a entrar a ningún segmento aunque llene el formulario de nuevo sin marcar la casilla, y solo vuelve si marca la casilla otra vez (eso deja `consentimiento_marketing = true` con su fecha, RF-22, y la saca de `baja`). El celular nunca se envía a Brevo ni entra a ninguna campaña (RN-09) | pendiente | `src/lib/correos/secuencia-diagnostico.test.ts` («RN-27»), con `fetch` simulado |

### 2.7.1 Textos de S2, S3, S4 y del aviso de asistencia

Viven en `src/content/email-campana.ts`, con los textos literales de `docs/campana-marketing/01-diseno-construccion.md` §6: el mismo saludo, pie legal, baja y escape de HTML de §2.6.1, las variantes por proceso principal (6) y por tamaño de empresa, y las pantallas de `/cita/asistencia`. Cada enlace lleva `utm_source=email`, `utm_medium=<segmento>` y `utm_content=<código del correo>`. Un caso real solo se usa con `confirmado: true`; mientras tanto va el bloque genérico.

# 3. Privacidad y consentimiento (ley 21.719)

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-20 | Banner de cookies con aceptar y rechazar; la elección se guarda 6 meses en la cookie propia `iapro_consent` (SameSite=Lax, Secure en https) y se puede reabrir desde el pie de página | construido | `src/lib/consent.test.ts` |
| RF-21 | `/legal/privacidad` y `/legal/cookies` muestran `content/legal/*.md` con los datos de `src/config/empresa.ts`; un token sin valor queda a la vista para detectarlo; el RUT no se publica (decisión del dueño, 25-nov-2026) | construido | `src/lib/tokens.test.ts` |
| RF-22 | El consentimiento de marketing se guarda con su fecha y hora (`iapro_fecha_consentimiento`) | construido | `src/lib/hubspot.test.ts` («marca el consentimiento de marketing como 'true'») |
| RF-60 | `content/legal/privacidad.md` lista a Meta también como proveedor de «comentarios y mensajes en Instagram y Facebook» (qué se guarda: id de la plataforma, nombre mostrado, texto y enlace; retención 90 días; finalidad: responder con el enlace), y dice que el embudo recibe del SaaS contratado el estado de la cuenta (email y plan). Se publica antes de activar el webhook de RF-59 | pendiente | `src/lib/tokens.test.ts` sigue en verde; la tabla de proveedores de la política muestra la fila de Meta con esa finalidad y el párrafo del estado de la cuenta |

# 4. Requisitos no funcionales

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RNF-01 | Los valores públicos (Pixel, enlace de Calendly, video) viven en `src/config/publico.ts`; una variable `NEXT_PUBLIC_*` con valor tiene prioridad y queda fija al compilar | construido | `valorPublico` de `src/config/publico.ts` |
| RNF-02 | Secretos solo en el servidor y en las variables de Railway (production), nunca en el repo ni con prefijo `NEXT_PUBLIC_`: `HUBSPOT_TOKEN`, `SUPABASE_SECRET_KEY` (§2.5), desde §2.4 `CALENDLY_TOKEN`, `CALENDLY_WEBHOOK_SECRET` y `N8N_HMAC_SECRET` (este último también en n8n), y desde §2.6 `BREVO_WEBHOOK_TOKEN` (en la app y en el webhook de Brevo) y `BREVO_API_KEY` (solo en n8n); los de §6 están en RNF-07 | construido para `HUBSPOT_TOKEN` y `SUPABASE_SECRET_KEY`; pendiente para los de §2.4 y §2.6 | El job `secretos` del gate (`.github/gitleaks.toml`) no encuentra tokens |
| RNF-03 | Node 22 (`.nvmrc`), pnpm 9.15.9; Railway compila con `pnpm build` y arranca con `pnpm start` usando `PORT` | construido | El gate (`.github/workflows/gate.yml`) corre lint, tipos, pruebas y build en verde |
| RNF-04 | Las pruebas nunca llaman a servicios reales: Supabase, HubSpot, Calendly y Meta van simulados | construido | `src/lib/hubspot.test.ts` y `src/lib/supabase.test.ts` usan un `fetch` simulado |
| RNF-05 | Español de Chile neutro, tuteo, sin jerga técnica en la interfaz | construido | Textos de `src/content/landing.ts` |
| RNF-06 | Pensada primero para el teléfono (375 px de ancho) | construido | `/empezar` y `/gracias` se usan completas a 375 px sin desplazamiento horizontal |
| RNF-07 | Secretos de §6, con la misma regla de RNF-02: `CONVERSION_HMAC_SECRET` (en el servidor del embudo y en el gestor de secretos del SaaS; firma RF-55), `META_APP_SECRET` y `META_VERIFY_TOKEN` (en el servidor; webhook RF-59) y `META_PAGE_TOKEN` (solo en la credencial de n8n: responder, enviar mensajes y publicar). `EMAIL_AVISOS_DUENO` y `CRM_PROVEEDOR`, `CORREO_PROVEEDOR`, `SOCIAL_PROVEEDOR`, `AGENDA_PROVEEDOR` son variables del servidor pero no secretas | pendiente | El job `secretos` del gate no encuentra tokens; ningún test ni log imprime un valor de estas variables; `grep NEXT_PUBLIC_META\|NEXT_PUBLIC_CONVERSION` no encuentra nada |
| RNF-08 | Toda herramienta externa del embudo (CRM, agenda, correo, redes) se usa solo a través de su adaptador (`src/lib/proveedores/`), elegido por variable; un adaptador nuevo debe pasar la batería de contrato `src/lib/proveedores/contrato.test-kit.ts` con `fetch` simulado. Cambiar de herramienta no toca `src/lib/embudo*`, `salidas.ts`, `correos/` ni `social.ts` | pendiente | `src/lib/proveedores/*.test.ts` corre la batería contra cada adaptador; `grep -r "api.hubapi.com" src --include=*.ts -l` devuelve solo `hubspot.ts` y `hubspot-crm.ts` |

# 5. Pendientes

Lo que falta para que el embudo traiga y siga leads solo. Ninguno se construye sin su issue.

| ID | Pendiente | Estado | Criterio de cierre |
|---|---|---|---|
| TBD-01 | Prueba real de punta a punta en producción: reserva en Calendly desde un celular | pendiente | El contacto de prueba queda en HubSpot con las propiedades de §2.1.1, `paso = agendado`, y la invitación llega al correo |
| TBD-02 | Servicio de producción en Railway con `HUBSPOT_TOKEN` y dominio público | cerrado (26-nov-2026) | `POST /api/lead` respondió 200 con `guardadoEnHubSpot: true` en https://sitioembudoventa-production.up.railway.app |
| TBD-03 | Dominio `iapro.cl` (requiere sacar el DNS de HostGator; reemplaza a `go.iapro.cl` desde el 28-nov-2026) | pendiente | `https://iapro.cl/ig` abre `/empezar` con los UTM de la bio y certificado válido |
| TBD-04 | Perfil de Instagram: bio con un solo enlace con UTM, 3 posts fijados y destacadas (tanda 3) | pendiente | La bio enlaza a `/empezar?utm_source=ig_bio` y los 3 posts están fijados |
| TBD-05 | ~~Comentario con palabra clave → DM automático con el enlace, con ManyChat (tanda 3)~~ | cerrado (14-dic-2026) | Pasa a RF-59 con n8n + API de Meta (decisión D4 de `docs/embudo-escritura/01-diseno-construccion.md`, tras el spike del 5-dic-2026). ManyChat deja de ser plataforma del proyecto |
| TBD-06 | Motor de contenido sin cara: 30 guiones, plantillas y calendario de publicación (tanda 4) | pendiente | Hay 30 guiones revisados y publicaciones programadas por un mes |
| TBD-07 | ~~Seguimiento con HubSpot o n8n~~ | retirada (26-nov-2026) | Los recordatorios pasan a §2.4 (RF-25 a RF-29) y la secuencia para quien no agendó, a TBD-11 |
| TBD-08 | Video de 2 minutos para `/gracias` (guion en `docs/guion-video-gracias.md`) | pendiente | `videoGraciasYoutubeId` tiene valor y la sección se ve en `/gracias` |
| TBD-09 | Logos de clientes con permiso para la prueba social de `/gracias` | pendiente | Los logos aparecen en `/gracias` |
| TBD-10 | Zona horaria y moneda del portal de HubSpot | cerrado (26-nov-2026) | Zona horaria UTC -03:00 Santiago; la moneda queda en USD (cambiarla es difícil de revertir y el embudo no la usa) |
| TBD-11 | ~~Email marketing por segmento con Brevo (plan gratis) y n8n, personalizado por proceso~~ | cerrado (30-dic-2026) | Pasa a la §2.7 (RF-61 a RF-66, RN-24 a RN-27): S1 ya está en §2.6 y los segmentos S2, S3 y S4 quedan especificados con un solo motor. Plan de tandas en `docs/campana-marketing/02-plan-construccion-tandas.md` |
| TBD-12 | Agregar Brevo a la tabla de proveedores de `content/legal/privacidad.md` (va con TBD-11) | cerrado (28-nov-2026) | La política lista Brevo con su finalidad y país, y el registro de aperturas y clics |
| TBD-13 | Proyecto de Supabase de producción con la migración aplicada y `SUPABASE_URL`/`SUPABASE_SECRET_KEY` en Railway (production) | pendiente | `GET /api/salud` en producción responde `{"ok":true,"supabase":"ok"}` y un lead de prueba responde `guardadoEnSupabase: true` |
| TBD-14 | ~~Reenvío automático a HubSpot de los leads con `hubspot_sincronizado = false` (n8n o un endpoint firmado)~~ | cerrado (14-dic-2026) | Pasa a RF-44: la cola de salida reintenta lo que quedó en `false` |
| TBD-15 | Llamada diaria a `GET /api/salud` de producción para que Supabase no se pause | cerrado (28-nov-2026) | Servicio cron `supabase-despierto` en Railway (production): imagen `curlimages/curl`, todos los días a las 00:00 UTC (21:00 en Chile), sin secretos. No va en `.github/workflows` (es de la fábrica) ni en n8n (el n8n de iapro aún no existe; se puede mover ahí cuando exista). Primera ejecución: `ok: true, supabase: ok` |
| TBD-16 | ~~Boletín mensual del footer del sitio («Un caso real de IA aplicada a PyMEs, cada mes en tu correo», `docs/contenido/sitio-iapro-v3.md` §2.10)~~ | cerrado (30-dic-2026) | Pasa a RF-66: es el mismo boletín del segmento S4. Brevo ya está en la política de privacidad (TBD-12) y el formulario pide la casilla de marketing |
| TBD-17 | Video demo de `/documentos` (`docs/contenido/sitio-iapro-v3.md` §3.4) | pendiente | `videoDocumentosYoutubeId` tiene valor y la sección del video se ve en `/documentos` |
| TBD-18 | Publicar en LinkedIn por API (RF-58) exige una app de LinkedIn aprobada para publicar en nombre del perfil o de la página; mientras no exista, la publicación es asistida (la fila queda `asistida` y Sergio recibe el texto y el enlace listos para pegar) | pendiente | Una fila `programada` de red `linkedin` termina `publicada` con `id_externo` sin que nadie pegue nada |
| TBD-19 | Etiqueta de conversión de Google Ads en `/escritura/videos` y en `/escritura/gracias`, cargada solo con el consentimiento de medición (RN-22) | pendiente | Con cookies rechazadas no se carga ningún script de Google; con aceptadas, la conversión se ve en Google Ads |
| TBD-20 | ~~Migrar el estado de la secuencia S1 (§2.6) de las 9 propiedades `iapro_email_*` de HubSpot a Supabase, con el mismo modelo de RF-53, para que todo el embudo tenga un solo cerebro (RN-15)~~ | cerrado (30-dic-2026) | Pasa a RF-61, el primer bloque de la campaña: sin un solo motor, S2 a S4 serían un segundo cerebro |
| TBD-21 | Prueba social del cliente fundador en `/escritura` y `/escritura/gracias`: la cifra medida en su piloto y su testimonio, con permiso escrito; el logo solo con permiso | pendiente | La sección `pruebaSocial` de `escritura.ts` tiene contenido aprobado por el cliente y se ve en la landing; sin dato validado, la sección sigue oculta |

# 6. Embudo de venta · Escritura en un clic (oferta `escritura`)

Segunda oferta del embudo (decisión del equipo de expertos del 14-dic-2026 a partir de la orden RF1–RF11 de Sergio): vender el SaaS jurídico **Escritura en un clic** (`juridico.iapro.cl`, repo `smorales-ia/SASS`) casi solo. Vive en la misma app que el Diagnóstico, con `oferta = escritura`; la oferta `diagnostico` (§1 a §5) no cambia de comportamiento. Diseño, decisiones y textos literales: `docs/embudo-escritura/01-diseno-construccion.md`; plan de tandas: `docs/embudo-escritura/02-plan-construccion-tandas.md`. Todo requisito de esta sección nace `pendiente` y se construye solo con su issue (una tanda por issue).

## 6.1 Decisiones de partida y orden del embudo

| Decisión | Qué manda |
|---|---|
| El cerebro es Supabase (RF8 de la orden) | Toda decisión (quién califica, qué correo toca, qué respuesta se manda, en qué etapa está la venta) se calcula en la app leyendo Supabase. HubSpot, Calendly, Brevo, Meta, LinkedIn y n8n se usan a través de adaptadores (RNF-08) y de una cola de salida (RF-44). n8n nunca decide: transporta |
| Un solo CRM: HubSpot gratis, sin propiedades nuevas | El único pipeline de negocios del plan gratis se llama «Escritura en un clic» (etapas Lead · Demo agendada · Demo hecha · Prueba · Cliente · Perdido). No se crea `iapro_oferta`: la oferta está en Supabase y en el negocio |
| Respuesta automática con n8n + API de Meta, no ManyChat | Cierra TBD-05 con RF-59, tras el spike del 5-dic-2026. ManyChat sale de `factory.config.json` |
| Dos puertas de decisión | Agendar una demo de 30 min (primaria) o probar gratis 14 días sin tarjeta en el SaaS (secundaria). Se miden por separado |
| El embudo no cobra ni crea cuentas | Pago, prueba, precios y bienvenida son del SaaS; el embudo entrega el lead con un enlace con token (RF-54) y recibe la conversión por webhook (RF-55). Es el contrato genérico de todo SaaS futuro |
| Posicionamiento fijo | «El software del estudio escriturador»: la IA solo lee, la plantilla es del estudio, nada sale sin la firma del abogado. Nunca «IA que redacta», nunca proveedores de IA, nunca cifras sin validar |

Orden del embudo como experiencia de compra (RF de la orden → IDs): 1 atención, video de publicidad (RF1 → RF-57) · 2 interés, publicación y respuesta automática (RF2, RF9 → RF-58, RF-59) · 3 consideración, landing de venta (RF3 → RF-45, RF-46) · 4 decisión, demo agendada con avisos (RF4 → RF-47 a RF-49) o prueba gratis sin humano (RF11 → RF-54, RF-55) · 5 registro en el cerebro y el CRM (RF8, RF5 → RF-42 a RF-44) · 6 seguimiento en el CRM y por correo (RF6, RF7 → RF-51 a RF-53) · 7 segunda visita y Google Ads, página de videos (RF10 → RF-56). El orden de construcción está en el plan de tandas.

## 6.2 Rutas de la oferta

| Ruta | Qué hace | Archivo |
|---|---|---|
| `/escritura` | Landing de venta de la oferta (RF-45) | `src/app/escritura/page.tsx`, `src/components/escritura/` |
| `/escritura/empezar` | Flujo por pasos de la oferta: contacto, 4 preguntas, celular, agenda (RF-46) | `src/app/escritura/empezar/page.tsx`, `src/components/funnel/` |
| `/escritura/gracias` | Demo agendada: qué traer, video, prueba gratis (RF-49) | `src/app/escritura/gracias/page.tsx` |
| `/escritura/videos` | Los dos videos de YouTube embebidos con fachada (RF-56) | `src/app/escritura/videos/page.tsx` |
| `POST /api/salidas/pendientes`, `POST /api/salidas/hecha` | Cola de salida para n8n (RF-44) | `src/app/api/salidas/` |
| `POST /api/crm/etapas` | Etapas del CRM de vuelta al cerebro (RF-52) | `src/app/api/crm/etapas/route.ts` |
| `POST /api/publicaciones/pendientes`, `POST /api/publicaciones/hecha` | Publicaciones programadas para n8n (RF-58) | `src/app/api/publicaciones/` |
| `POST /api/conversion` | Webhook de conversión de cada SaaS (RF-55) | `src/app/api/conversion/route.ts` |
| `GET /api/social/meta`, `POST /api/social/meta` | Verificación y webhook de Meta (RF-59) | `src/app/api/social/meta/route.ts` |

## 6.3 Cerebro: Supabase, adaptadores y cola de salida

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-42 | Migración `supabase/migrations/20261214120000_embudo_escritura.sql`: en `leads`, `oferta` (text, not null, default `diagnostico`), `etapa_venta` (`lead` · `calificado` · `demo_agendada` · `demo_hecha` · `prueba` · `cliente` · `perdido`), `operaciones_mes`, `mutuarias`, las columnas `correo_*`, `interes` y `saas_*` del diseño §4.1; tablas nuevas `citas`, `salidas`, `correo_eventos`, `publicaciones`, `interacciones` y `conversiones` (diseño §4.2), todas con RLS activo y sin políticas; el trigger de `lead_eventos` registra también `etapa_venta`; un trigger de `leads` encola en `salidas(destino='crm')` cada cambio que el CRM debe saber. `POST /api/lead` acepta `oferta` (opcional) y las respuestas de la oferta; `toLeadRow` las escribe solo si vienen | construido (17-dic-2026) | `src/lib/supabase.test.ts` («toLeadRow con oferta escritura», «sin oferta sigue siendo diagnostico»); `src/lib/lead.test.ts` («leadSchema acepta oferta y respuestas de escritura, y sin oferta no cambia»); la migración contiene cada tabla, columna y trigger nombrados (prueba de texto como la de `20261128200000_leads.sql`) |
| RF-43 | Adaptadores `src/lib/proveedores/`: interfaces `ProveedorCrm` (`upsertContacto`, `crearNegocio`, `moverNegocio`, `negociosModificadosDesde`), `ProveedorCorreo` (`enviar`), `ProveedorSocial` (`responderComentario`, `enviarMensaje`, `publicarVideo`) y `ProveedorAgenda` (`urlReserva`, `leerEvento`); elección por `CRM_PROVEEDOR`, `CORREO_PROVEEDOR`, `SOCIAL_PROVEEDOR`, `AGENDA_PROVEEDOR` (por defecto `hubspot`, `brevo`, `meta`, `calendly`; `ninguno` desactiva). El adaptador de HubSpot envuelve `src/lib/hubspot.ts` sin cambiarlo y suma negocios: busca el pipeline por su etiqueta «Escritura en un clic» y sus etapas por etiqueta una vez y las guarda en memoria; no crea ninguna propiedad | construido (17-dic-2026) | `src/lib/proveedores/contrato.test-kit.ts` y `hubspot-crm.test.ts` («crea el negocio en la etapa pedida», «mueve el negocio», «no crea propiedades»), todo con `fetch` simulado; `elegirProveedor('crm', env)` devuelve `ninguno` cuando la variable lo dice |
| RF-44 | Cola de salida: `POST /api/salidas/pendientes` (firma `X-Iapro-Firma` HMAC-SHA256 con `N8N_HMAC_SECRET`, como §2.4; 401 si no calza; 503 sin secreto) devuelve hasta 50 salidas `pendiente` con menos de 5 intentos, armadas por destino (`crm`: cuerpo listo para la API; `correo`: destinatario, asunto, HTML, texto y cabeceras de baja; `social`: red, id y texto); `POST /api/salidas/hecha` `{ id, idExterno?, error? }` marca `hecha` o suma un intento, idempotente. Workflow `embudo-salidas` de n8n cada 10 minutos, sin ningún `IF` de negocio, con las credenciales solo en n8n (`BREVO_API_KEY`, `META_PAGE_TOKEN`). La llamada directa a HubSpot de RF-15 se mantiene: una salida `crm` de un lead con `hubspot_sincronizado = true` nace `hecha`, y la de uno en `false` se reintenta (cierra TBD-14) | construido (17-dic-2026) | `src/lib/salidas.test.ts` («arma cada destino», «idempotente por clave», «no entrega más de 5 intentos», «nace hecha si HubSpot ya sincronizó»); `src/lib/salidas-rutas.test.ts` («401 sin firma», «503 sin secreto»); `src/lib/salidas-n8n.test.ts` (copia idéntica del JSON) |

| ID | Regla | Estado | Criterio verificable |
|---|---|---|---|
| RN-15 | Toda decisión del embudo se calcula en la app a partir de Supabase; HubSpot, Calendly, Brevo, Meta, LinkedIn y n8n son reemplazables: cambiar uno toca solo su adaptador y su variable. Ningún workflow de n8n contiene una condición de negocio | construido (17-dic-2026) | Revisión del diff por el revisor de código; los JSON de `n8n/workflows/pruebas/` no tienen nodos `IF` ni `Switch` salvo el de «hay filas o no» |
| RN-16 | Si Supabase, el CRM, la agenda, el correo o la red fallan, la persona sigue avanzando y el dato queda en `salidas` como `pendiente` (o en los logs si Supabase no respondió): nunca se bloquea a nadie ni se pierde un lead (extiende RF-17 y RF-32) | construido (17-dic-2026) | `src/lib/registroLead.test.ts` («con oferta escritura y HubSpot caído responde 202 y la salida queda pendiente») |

## 6.4 Landing de venta, flujo por pasos, demo y avisos

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-45 | `/escritura` es la landing de venta del diseño §7 con los textos literales de `src/content/escritura.ts` (diseño §12.1): titular, dos botones (demo → `/escritura/empezar` con los `utm_*` de la visita o `utm_source=sitio_web&utm_medium=referral&utm_content=escritura`; prueba gratis → enlace del SaaS de RF-54), tres entregables, cómo funciona, para quién es y no es, resguardos, precio desde y prueba gratis (botón a `/precios` del SaaS), preguntas frecuentes y cierre; la prueba social queda oculta hasta TBD-21. Metadatos propios. El menú del sitio suma «Escritura en un clic». Nunca «IA que redacta» ni nombres de proveedores de IA | construido (17-dic-2026) | `src/lib/escritura.test.ts` («cada texto de src/content/escritura.ts está tal cual en 01-diseno-construccion.md §12», «el botón de la demo conserva los UTM»); `GET /escritura` responde 200; a 375 px el primer botón se ve sin desplazarse |
| RF-46 | `/escritura/empezar` reutiliza `Funnel` con la oferta: mismo contacto (etiqueta «Estudio o empresa»), casillas, campo trampa, UTM y celular (RF-24); 4 preguntas propias (`rol`, `operaciones`, `mutuarias`, `plazo` con los valores del diseño §12.3); cada `POST /api/lead` lleva `oferta: "escritura"`. `Funnel` recibe textos, preguntas y calificación por oferta y, sin oferta, usa los de `landing.ts`: `/empezar` no cambia lo que ve la persona y cada `POST /api/lead` suyo lleva `oferta: "diagnostico"` | construido (17-dic-2026) | `src/lib/ofertas/escritura.test.ts` («cada pregunta usa exactamente los valores de la tabla»); `src/lib/embudo.test.ts` sigue en verde; `src/lib/lead.test.ts` («el flujo de escritura manda oferta en las 4 llamadas», «el Diagnóstico manda oferta diagnostico en las 4 llamadas») |
| RF-47 | Agenda de la oferta con `calendlyUrlEscritura` de `src/config/publico.ts` (`NEXT_PUBLIC_CALENDLY_URL_ESCRITURA` tiene prioridad; vacío → «La agenda está en configuración», RF-07). El webhook de Calendly (RF-25, sin cambios para el Diagnóstico) además guarda la cita en `citas` con la oferta según el evento, pone `etapa_venta = demo_agendada` y encola la salida `crm` de tipo `negocio`; la cancelación deja la cita `cancelada` y la etapa en `calificado` | construido (17-dic-2026) | `src/lib/calendly-webhook.test.ts` («guarda la cita en Supabase con oferta escritura y encola el negocio», «la cancelación vuelve a calificado»); con `calendlyUrlEscritura` vacío el paso de agenda no carga el widget |
| RF-48 | Al reservar se encolan dos correos transaccionales (`salidas`, destino `correo`, tipo `aviso_cita`): al prospecto («Tu demo de Escritura en un clic quedó agendada», con qué traer, enlace y reprogramar) y a `EMAIL_AVISOS_DUENO` («Demo agendada · {estudio} · {fecha} {hora}», con nombre, estudio, email, celular, respuestas, origen, enlace y contacto en el CRM). La cancelación avisa a `EMAIL_AVISOS_DUENO`. Textos de `src/content/email-escritura.ts` (diseño §12.6); horas en hora de Chile; sin `EMAIL_AVISOS_DUENO` el aviso al dueño no se encola y queda en los logs. Los recordatorios de RF-28 salen igual, con los textos de la oferta | construido (17-dic-2026) | `src/lib/avisos.test.ts` («arma los dos avisos con la hora de Chile», «sin EMAIL_AVISOS_DUENO solo encola el del prospecto», «la cancelación avisa al dueño») |
| RF-49 | `/escritura/gracias`: tres pasos, la sección del video («Cómo funciona», `videoComoFuncionaYoutubeId`) solo si hay ID, y el botón a la prueba gratis del SaaS (RF-54). Al confirmar la reserva en `/escritura/empezar` (RF-08) se pasa a esta ruta, no a `/gracias` | construido (17-dic-2026) | `src/lib/escritura.test.ts` («gracias sin ID de video no muestra la sección»); `src/lib/calendly.test.ts` («con oferta escritura la ruta de gracias es /escritura/gracias») |
| RF-50 | Vista `embudo_metrica` en la migración de RF-42: por mes (`America/Santiago`), `oferta`, `utm_source` y `utm_content`: leads, calificados, demos agendadas, demos hechas, pruebas y clientes. Consulta fija documentada en `docs/embudo-escritura/metrica.md` | construido (17-dic-2026) | La migración define la vista con esas columnas (prueba de texto); en el panel de Supabase la consulta de `metrica.md` responde sin error |

| ID | Regla | Estado | Criterio verificable |
|---|---|---|---|
| RN-17 | Calificación de la oferta `escritura` (`src/lib/ofertas/escritura.ts`): `rol = otro` → «no es para ti» (gana); `mutuarias = no` → «no es para ti»; `operaciones = ninguna` o `plazo = explorando` → «todavía no es el momento»; lo demás califica. Quien es descartado igual queda en Supabase y en el CRM con `paso = preguntas` y el motivo; sus pantallas de descarte ofrecen los videos y la prueba gratis, no Instagram (textos del diseño §12.4) | construido (17-dic-2026) | `src/lib/ofertas/escritura.test.ts` («otro gana», «no hago escrituras descarta», «ninguna o mirando es no es momento», «lo demás califica») |

## 6.5 CRM: seguimiento del negocio

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-51 | Cada lead de la oferta con `etapa_venta = demo_agendada` tiene un negocio en el pipeline «Escritura en un clic» del CRM, asociado a su contacto, creado por la cola (salida `crm`, tipo `negocio`) en la etapa «Demo agendada»; los cambios posteriores de `etapa_venta` que hace la app (`prueba`, `cliente`, `perdido` por RF-55) mueven el negocio (salida `crm`, tipo `mover_negocio`). El id del negocio queda en `leads` (`crm_negocio_id`) | construido (21-dic-2026) | `src/lib/salidas.test.ts` («demo agendada encola crear el negocio una sola vez», «prueba y cliente encolan mover»); `hubspot-crm.test.ts` («asocia el negocio al contacto por email») |
| RF-52 | `POST /api/crm/etapas` (firma `X-Iapro-Firma`, `N8N_HMAC_SECRET`) recibe `[{ idExterno, etapa, email }]` desde el workflow `embudo-crm-etapas` (cada hora: negocios del pipeline modificados desde la última pasada); la app mapea la etiqueta de la etapa a `etapa_venta` y la aplica según RN-18, con su `lead_eventos`. Sin `IF` de negocio en n8n | construido (21-dic-2026) | `src/lib/crm-etapas.test.ts` («mapea las seis etiquetas», «401 sin firma», «aplica solo avances»); copia idéntica del JSON del workflow |

| ID | Regla | Estado | Criterio verificable |
|---|---|---|---|
| RN-18 | Las etapas solo avanzan en el orden `lead` → `calificado` → `demo_agendada` → `demo_hecha` → `prueba` → `cliente`; la app nunca retrocede una etapa que el responsable movió a mano en el CRM, y `perdido` lo pone el responsable (o RF-55 con `cuenta_cancelada`). La única vuelta atrás automática es la cancelación de la demo (RF-47: `demo_agendada` → `calificado`) | construido (21-dic-2026) | `src/lib/etapas.test.ts` («no retrocede», «perdido solo desde el CRM o la conversión», «cancelación vuelve a calificado») |

## 6.6 Secuencia de correo de la oferta (SE)

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-53 | Secuencia SE de 5 correos con el estado solo en Supabase (`leads.correo_*`, `correo_eventos`): entra quien tiene `oferta = escritura`, `calificacion = califica`, `consentimiento_marketing = true`, sin cita `agendada` ni `hecha`, sin `correo_estado`, creado hace más de 2 horas y menos de 7 días; `se-e1` de inmediato, `se-e2` a los 3 días, `se-e3` a los 7 y cierra la rama; quien llega a `demo_hecha` sin `prueba` recibe `se-e4` a los 2 días y `se-e5` a los 7. Mínimo 2 días entre correos; lunes a viernes de 9:00 a 18:00 hora de Chile (RN-11); textos de `src/content/email-escritura.ts` (diseño §12.7) con el pie legal de S1; enlaces con token (RN-13) a `/agendar`, `/email/baja` y al SaaS (RF-54). Los correos salen por la cola (salida `correo`, tipo `secuencia`) y `embudo-salidas` los envía con Brevo y etiqueta `se-e<n>`; `/api/email/brevo` (RF-36) escribe en `correo_eventos` los eventos de esas etiquetas. El caso de `se-e2` solo con `confirmado: true`; mientras, el bloque genérico | construido (21-dic-2026) | `src/lib/correos/secuencia-escritura.test.ts` («quién entra», «días y mínimos», «horario hábil», «rama demo hecha», «caso solo confirmado»), con reloj y `fetch` simulados; `src/lib/email/rutas.test.ts` («un clic con etiqueta se-e1 queda en Supabase») |

| ID | Regla | Estado | Criterio verificable |
|---|---|---|---|
| RN-19 | Un lead está en una sola secuencia a la vez. Sale de SE quien agenda (`agendo`, con el último correo en `correo_agendo_desde`), quien crea la cuenta o contrata en el SaaS (`convertido`, RF-55), quien se da de baja (`baja`, con `consentimiento_marketing = false` en Supabase y en el CRM por la cola), y quien rebota o marca spam. Nadie revive | construido (21-dic-2026) | `src/lib/correos/secuencia-escritura.test.ts` («RN-19») |
| RN-20 | Se mide por el clic con las reglas de RN-12, pero el estado vive en Supabase: `interes` en `leads` y los eventos en `correo_eventos`; un clic en `/agendar` o en el enlace del SaaS, o 2 clics, → `caliente`; otro clic → `tibio`; decaimiento a 7 y 30 días. Las aperturas solo se guardan | construido (21-dic-2026) | `src/lib/correos/secuencia-escritura.test.ts` («RN-20») |

## 6.7 Contratación, pago y bienvenida en línea: contrato embudo → SaaS

El pago (Mercado Pago), la prueba gratis de 14 días sin tarjeta, `/precios` y la bienvenida ya existen en el SaaS (Spec del SaaS §1.4, §1.6, §1.8, §1.9). El embudo solo entrega y recibe. El mismo contrato sirve para todo SaaS futuro: una `oferta` nueva, su URL, sus textos y este webhook.

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-54 | `src/lib/enlaces-saas.ts` arma el enlace de entrada al SaaS: `<saasEscrituraUrl>/crear-cuenta?origen=embudo&l=<token>&utm_source=…&utm_medium=…&utm_campaign=…&utm_content=…`, donde el token es `<id del lead>.<firma>` derivado de `N8N_HMAC_SECRET` con propósito `saas` (como RN-13) y nunca lleva email ni nombre; sin lead (visita anónima) va sin `l`. `saasEscrituraUrl` vive en `src/config/publico.ts` (`https://juridico.iapro.cl`; `NEXT_PUBLIC_SAAS_ESCRITURA_URL` tiene prioridad). Lo usan la landing, el descarte, `/escritura/gracias`, los correos SE y las respuestas automáticas | construido (29-dic-2026) | `src/lib/enlaces-saas.test.ts` («lleva token y UTM, nunca el email», «sin lead no lleva l», «el token se verifica con el propósito saas y no con el de agendar») |
| RF-55 | `POST /api/conversion`, firmado con `X-Iapro-Firma` (HMAC-SHA256 de `<t>.<cuerpo>` con `CONVERSION_HMAC_SECRET`; 401 si no calza, 503 sin secreto, tolerancia de 5 minutos en `t`), recibe `{ saas, evento, idExterno, email, plan?, token?, privacidadAceptadaEn? }` validado con zod: busca el lead por token y, si no, por email; si no existe lo crea con `oferta = saas`, `consentimiento_marketing = false` y `privacidad_aceptada_en` la informada; `cuenta_creada` → `etapa_venta = prueba`, `plan_contratado` → `cliente` (guarda `saas_plan`), `cuenta_cancelada` → `perdido`; fila en `conversiones` (idempotente por `saas + evento + idExterno`: la repetición responde 200 sin efectos), `lead_eventos`, salida `crm` para mover el negocio y salida de la secuencia (RN-19). El lado del SaaS se construye en su repo con su propio issue | construido (29-dic-2026) | `src/lib/conversion.test.ts` («401 sin firma», «crea el lead si no existe», «cuenta creada → prueba», «plan contratado → cliente», «repetido no duplica», «detiene la secuencia») |

| ID | Regla | Estado | Criterio verificable |
|---|---|---|---|
| RN-21 | El embudo nunca cobra, nunca crea cuentas ni guarda contraseñas ni datos de pago: la relación con el SaaS es solo el enlace de entrada (RF-54) y el webhook de conversión (RF-55). El SaaS no recibe datos personales del embudo: solo el token y los UTM | construido (29-dic-2026) | `grep -r "mercadopago\|tarjeta\|password" src/lib/enlaces-saas.ts src/lib/conversion.ts` no encuentra nada; `src/lib/enlaces-saas.test.ts` («nunca el email») |

## 6.8 Página de videos

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-56 | `/escritura/videos` muestra los dos videos de YouTube con fachada: miniatura de `i.ytimg.com` y botón «Ver el video»; el iframe de `youtube-nocookie.com` se carga solo al apretar. IDs `videoComoFuncionaYoutubeId` y `videoComoHacerEscrituraYoutubeId` en `src/config/publico.ts` (sus `NEXT_PUBLIC_*` tienen prioridad); con un ID vacío su tarjeta no aparece; con los dos vacíos quedan el texto y los botones. Textos del diseño (§12 y `04-prompts-v0.md` §5) en `escritura.ts`; al final los dos botones de decisión con `utm_content=videos`; metadatos y `og:image` propios; a 375 px sin desborde | construido (22-dic-2026) | `src/lib/escritura.test.ts` («sin IDs no hay iframes ni miniaturas», «con un ID aparece una tarjeta»); en la app, antes de apretar no hay ninguna petición a dominios de Google |

| ID | Regla | Estado | Criterio verificable |
|---|---|---|---|
| RN-22 | Ningún script de Google (YouTube, Ads) se carga sin una acción de la persona o sin su consentimiento de medición: la fachada cubre YouTube; la etiqueta de Google Ads (TBD-19), cuando entre, se carga solo con `iapro_consent` aceptado, igual que el Pixel (RF-18) | construido (22-dic-2026) | Con cookies rechazadas, `/escritura/videos` no hace peticiones a `google*` ni `youtube*` antes de apretar un video |

## 6.9 Contenido y redes: video, publicación y respuesta automática

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-57 | Video de publicidad: guion de 45 a 60 s (dolor en 3 s, prueba de valor con la pantalla real, un solo CTA) en tres variantes (`e01`, `e02`, `e03`) en `docs/embudo-escritura/01-diseno-construccion.md` §12.9, y la tabla de publicaciones del primer mes en `docs/embudo-escritura/publicaciones.md` (red, video, texto, `utm_content` único por publicación, enlace, fecha). Los archivos de video los entrega Sergio en la última tanda (`06-videos-y-sesiones.md` §1) | pendiente | `publicaciones.md` existe con las 8 filas y ningún `utm_content` repetido por red; cada enlace de la tabla lleva `utm_source`, `utm_medium`, `utm_campaign` y `utm_content` |
| RF-58 | Publicar: `publicaciones` guarda cada publicación con su enlace y su `utm_content`; `POST /api/publicaciones/pendientes` y `POST /api/publicaciones/hecha` (firma `X-Iapro-Firma`) sirven al workflow `embudo-publicaciones` (cada hora), que sube el video como Reel de Instagram y como video de la página de Facebook con la API Graph (contenedor → publicar) usando `META_PAGE_TOKEN` solo en n8n, y confirma con `id_externo`. Para `linkedin` sin app aprobada (TBD-18) la fila queda `asistida` y se encola un correo a `EMAIL_AVISOS_DUENO` con el texto y el enlace listos para pegar | pendiente | `src/lib/publicaciones.test.ts` («entrega solo las programadas vencidas», «linkedin sin app queda asistida y avisa», «hecha guarda id_externo»); copia idéntica del JSON del workflow |
| RF-59 | Respuesta automática: `GET /api/social/meta` responde `hub.challenge` solo si `hub.verify_token` es `META_VERIFY_TOKEN`; `POST /api/social/meta` verifica `X-Hub-Signature-256` con `META_APP_SECRET` sobre el cuerpo crudo (401 si no calza), valida con zod y decide en la app: un comentario en una publicación de `publicaciones` → salida `social` con la respuesta pública corta y otra con el mensaje directo con el enlace (`utm_source=ig_dm` o `fb_dm`, `utm_content` de la publicación); un mensaje directo → respuesta con el enlace y las tres respuestas rápidas; comentarios de la cuenta propia, de publicaciones ajenas o con `id_externo` ya visto → nada, con 200. Textos en `src/content/social.ts` (diseño §12.8); cada decisión queda en `interacciones`. Un comentario en LinkedIn no se responde: se avisa a `EMAIL_AVISOS_DUENO` con la respuesta sugerida. Más de 60 eventos por minuto se acusan con 200 y se descartan | pendiente | `src/lib/social.test.ts` («reto de verificación», «401 con firma inválida», «comentario en publicación nuestra encola respuesta y DM con sus UTM», «mensaje directo responde con el enlace», «cuenta propia, publicación ajena y repetido no hacen nada», «cada texto de social.ts está tal cual en el documento») |

| ID | Regla | Estado | Criterio verificable |
|---|---|---|---|
| RN-23 | De comentarios y mensajes se guardan solo el id de la plataforma, el nombre mostrado, el texto, el enlace y la respuesta dada; nunca se piden datos personales por mensaje; nunca se escribe a quien no escribió primero; `interacciones` se purga a los 90 días (`interacciones_purgar()`); Meta figura en `privacidad.md` como proveedor de comentarios y mensajes (RF-60) antes de activar el webhook | pendiente | `src/lib/social.test.ts` («no guarda más campos que los permitidos»); la migración define `interacciones_purgar()`; el webhook de Meta se activa en la última tanda después de publicar la política |

## 6.10 Textos de la oferta

Viven en `src/content/escritura.ts` (landing, flujo, descarte, agenda, gracias y página de videos), `src/content/email-escritura.ts` (avisos de la cita y secuencia SE) y `src/content/social.ts` (respuestas automáticas), con los textos literales de `docs/embudo-escritura/01-diseno-construccion.md` §12: la Spec no los copia, los nombra. El celular, la agenda sin configurar y el pie legal reutilizan los de `landing.ts`, `recordatorios.ts` y `email-s1.ts`. Lo que viene del lead se escapa en el HTML. Ningún texto nombra un proveedor de IA ni dice «IA que redacta».

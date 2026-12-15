---
name: plataforma-automatizacion
description: La automatización de este proyecto — n8n transporta lo que decide la app (Spec §2.4 recordatorios de la cita, §2.6 secuencia S1 y, desde la 0.4.0, §6 la cola de salida al CRM, al correo y a las redes, las etapas del CRM y las publicaciones), con rutas firmadas con HMAC y webhooks firmados de Calendly, Brevo y Meta; la respuesta automática a comentarios y mensajes se hace con n8n + API de Meta (RF-59; ManyChat se descartó el 14-dic-2026); Calendly y HubSpot hacen lo suyo con sus funciones nativas; qué nunca hace una tarea de la fábrica con estas plataformas; qué revisa seguridad y qué sube el riesgo. La cargan todos los agentes de la fábrica (skill de proyecto de nombre fijo); si choca con la spec de una tarea, gana esta skill.
---

# Plataforma de automatización · n8n (transporta) y Meta (comentarios, mensajes y publicaciones)

Skill de proyecto de nombre fijo. Si choca con la spec de la tarea, **gana esta skill** y lo reportas. Lectura de fondo:
Spec §2.4, §2.6 y §6 (por el mapa), `docs/embudo-escritura/01-diseno-construccion.md` (§5, §6, §11, §15) y
`docs/decisiones-celular-recordatorios-email.md` §2 (la instancia de n8n).

## Estado de hoy
- **La app decide, Supabase recuerda, n8n transporta.** Ninguna regla de negocio vive en n8n: ningún workflow tiene
  un `IF` o `Switch` de negocio (solo «hay filas o no»). La calificación vive en `src/lib/calificacion.ts` y
  en `src/lib/ofertas/` (aún no existe: la crea la tanda B); el estado del lead, en Supabase (y HubSpot como copia, skill `plataforma-datos`).
- **Recordatorios de la cita (Spec §2.4):** Calendly avisa cada reserva con un webhook firmado a `POST /api/calendly`.
  El workflow `embudo-recordatorios` pregunta a `GET /api/recordatorios/pendientes` y confirma con
  `POST /api/recordatorios/enviado`, firmando con `X-Iapro-Firma: t=<unix>,v1=<hex>` (HMAC-SHA256 de `<t>.<cuerpo>`
  con `N8N_HMAC_SECRET`). Los recordatorios nativos de Calendly piden plan pago.
- **Secuencia S1 (Spec §2.6):** `embudo-email-envios` cada 10 minutos pide a `POST /api/email/pendientes`, envía con
  la API transaccional de Brevo (`BREVO_API_KEY` solo en n8n) y confirma; Brevo avisa los eventos a
  `POST /api/email/brevo` con `BREVO_WEBHOOK_TOKEN`.
- **Oferta `escritura` (Spec 0.4.0 §6, pendiente):** todo lo que sale hacia una herramienta pasa por la **cola de
  salida** `salidas` de Supabase (RF-44): `embudo-salidas` (cada 10 min) pide `POST /api/salidas/pendientes`, ejecuta
  por destino (`crm` HubSpot, `correo` Brevo, `social` API Graph de Meta) y confirma con `POST /api/salidas/hecha`.
  `embudo-crm-etapas` (cada hora) lleva las etapas del CRM a `POST /api/crm/etapas`; `embudo-publicaciones` (cada hora)
  publica los videos en Instagram y Facebook. **Comentarios y mensajes** llegan de Meta directo a la app
  (`GET|POST /api/social/meta`, RF-59): la app decide la respuesta y la encola; n8n la envía. ManyChat **ya no es
  plataforma del proyecto** (decisión D4 del 14-dic-2026; TBD-05 cerrado). LinkedIn no tiene API de respuesta abierta:
  publicación asistida hasta TBD-18.
- **Secretos** (Spec RNF-02 y RNF-07), solo en el servidor o solo en n8n: `CALENDLY_WEBHOOK_SECRET`, `N8N_HMAC_SECRET`
  (app y n8n), `CALENDLY_TOKEN` (solo para suscribir el webhook una vez), `BREVO_WEBHOOK_TOKEN` (app y webhook de
  Brevo), `BREVO_API_KEY` (solo n8n), `META_APP_SECRET` y `META_VERIFY_TOKEN` (app), `META_PAGE_TOKEN` (solo n8n),
  `CONVERSION_HMAC_SECRET` (app y el SaaS).
- `plataformas.automatizacion` de `factory.config.json` dice n8n y los hosts de la API Graph de Meta: la guardia
  bloquea que una sesión de la fábrica les escriba directo.
- La instancia es el **n8n propio de iapro en producción** (`docs/decisiones-celular-recordatorios-email.md` §2); hay
  otros n8n de otros proyectos: una sesión dice siempre cuál usa y si es producción o pruebas.

## Reglas
- El orquestador **transporta**, no decide. Un flujo que necesite «decidir» algo lo pide a una ruta firmada de la app.
- Toda URL que se mande por DM, comentario o correo lleva sus UTM (`utm_source`, `utm_content` por publicación o
  correo), porque la métrica se separa por `utm_content`. Nunca lleva un dato personal (RN-13).
- Un webhook que entre a la app (n8n, Calendly, Brevo, Meta, el SaaS) se verifica con firma o secreto compartido sobre el
  cuerpo crudo, antes de leerlo, y se valida con zod; nunca confía en el cuerpo. Su secreto vive solo en las variables
  del servidor.
- Cada workflow vive en `n8n/workflows/pruebas/<nombre>.json` con su prueba de copia idéntica
  (`src/lib/*n8n*.test.ts`) y sin credenciales; su código de nodos, en `n8n/codigo/`.
- Un flujo nuevo en n8n o una suscripción nueva en Meta se activan en la última tanda, en el PC de Sergio
  (`docs/embudo-escritura/06-videos-y-sesiones.md`); la fábrica solo deja el JSON y el paso con su botón exacto.

## Nunca en tests ni en la fábrica
- Nunca se llama una API real de n8n, Calendly, Brevo, Meta o LinkedIn desde un test: simulados siempre.
- Una sesión de la fábrica no configura n8n, Calendly, Brevo ni Meta: lo deja como paso del responsable con su botón exacto.

## Qué mira cada agente aquí
- **revisor-seguridad:** un secreto de webhook o una clave de API en el código, un test o un log; un webhook entrante sin
  verificar sobre el cuerpo crudo; datos personales en la URL de un DM o de un correo; un token de Meta en la app.
- **revisor-codigo:** el orquestador no decide; los enlaces llevan UTM; la salida es idempotente por clave.
- **revisor-riesgo (juicio):** un cambio que el gate no puede verificar en n8n, Meta, Brevo o Calendly → `alto`; un Route
  Handler nuevo que reciba webhooks → al menos `medio` (ya sube por `src/app/api/**`).

---
name: plataforma-automatizacion
description: La automatización de este proyecto — n8n envía los recordatorios de la cita que decide la app (Spec 0.2.0 §2.4, rutas firmadas con HMAC y webhook firmado de Calendly); ManyChat es la herramienta decidida para comentario → DM en Instagram (tanda 3); la secuencia para quien no agendó viene después; Calendly y HubSpot hacen lo suyo con sus funciones nativas; qué nunca hace una tarea de la fábrica con estas plataformas; qué revisa seguridad y qué sube el riesgo. La cargan todos los agentes de la fábrica (skill de proyecto de nombre fijo); si choca con la spec de una tarea, gana esta skill.
---

# Plataforma de automatización · n8n (recordatorios) y ManyChat (comentario → DM)

Skill de proyecto de nombre fijo. Si choca con la spec de la tarea, **gana esta skill** y lo reportas. Lectura de fondo:
`docs/roadmap-80-20.md` (fases 2 y 4), `docs/decisiones-equipo.md` («Cómo seguimos: tandas») y Spec §5 (TBD-05, TBD-11; TBD-07 se retiró el 26-nov-2026).

## Estado de hoy
- **El Peldaño 1 no usa orquestador:** la app guarda el lead directo, primero en Supabase y después en HubSpot (Spec
  §2.5, skill `plataforma-datos`), y Calendly manda su propia invitación.
- **Recordatorios de la cita (Spec 0.2.0 §2.4):** los decide la app y los envía **n8n**. Calendly avisa cada reserva
  con un webhook firmado a `POST /api/calendly`. El workflow `embudo-recordatorios` de n8n (RF-28) pregunta a
  `GET /api/recordatorios/pendientes` y confirma con `POST /api/recordatorios/enviado`, firmando con
  `X-Iapro-Firma: t=<unix>,v1=<hex>` (HMAC-SHA256 de `<t>.<cuerpo>` con `N8N_HMAC_SECRET`). La instancia y las
  credenciales de n8n están en `docs/decisiones-celular-recordatorios-email.md` §2. Los recordatorios nativos de
  Calendly piden plan pago.
  - Secretos de §2.4, solo en Railway: `CALENDLY_WEBHOOK_SECRET`, `N8N_HMAC_SECRET` (también en la credencial de n8n)
    y `CALENDLY_TOKEN`. Este último solo sirve para suscribir el webhook, una vez (README, «Despliegue en Railway»).
  - Secretos de §2.6 (Spec RNF-02): `BREVO_WEBHOOK_TOKEN` (en la app y en el webhook de Brevo) y `BREVO_API_KEY` (solo
    en n8n).
- Lo que viene:
  - **Comentario → DM** en Instagram con **ManyChat** (tanda 3, TBD-05): la persona comenta la palabra clave y recibe el
    enlace a `/empezar` con su `utm_content`. Lo conecta Sergio a su Instagram; se configura en ManyChat, no en este repo.
  - **Secuencia para quien no agendó:** la S1 ya está en la Spec §2.6 (n8n y Brevo); las siguientes, según TBD-11.
- `plataformas.automatizacion` de `factory.config.json` dice ManyChat y su host de API: la guardia bloquea que una
  sesión de la fábrica le escriba directo.

## Reglas
- El orquestador **transporta**, no decide: la calificación vive en `src/lib/calificacion.ts` y el estado del lead en
  HubSpot. Ningún flujo cambia quién califica.
- Toda URL que se mande por DM o correo lleva sus UTM (`utm_source`, `utm_content` por video), porque la métrica de la
  semana se separa por `utm_content`.
- Un webhook que entre a la app (de ManyChat, n8n o Calendly) se verifica con firma o secreto compartido en el servidor
  y se valida con zod; nunca confía en el cuerpo. Su secreto vive solo en las variables de Railway.
- Un flujo nuevo en ManyChat o n8n necesita el OK de Sergio antes de crearse; lo exportado al repo (si se guarda) va sin
  credenciales.

## Nunca en tests ni en la fábrica
- Nunca se llama una API real de ManyChat, n8n, Calendly o Meta desde un test: simulados siempre.
- Una sesión de la fábrica no configura ManyChat, n8n ni Calendly: lo deja como paso del responsable con su botón exacto.

## Qué mira cada agente aquí
- **revisor-seguridad:** un secreto de webhook o una clave de API en el código, un test o un log; un webhook entrante sin
  verificar; datos personales en la URL de un DM.
- **revisor-codigo:** el orquestador no decide; los enlaces llevan UTM.
- **revisor-riesgo (juicio):** un cambio que el gate no puede verificar en ManyChat, n8n o Calendly → `alto`; un Route
  Handler nuevo que reciba webhooks → al menos `medio` (ya sube por `src/app/api/**`).

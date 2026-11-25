---
name: plataforma-automatizacion
description: La automatización de este proyecto — hoy no hay ningún orquestador conectado; ManyChat es la herramienta decidida para comentario → DM en Instagram (tanda 3) y n8n queda para los avisos y secuencias propias más adelante; Calendly y HubSpot hacen lo suyo con sus funciones nativas; qué nunca hace una tarea de la fábrica con estas plataformas; qué revisa seguridad y qué sube el riesgo. La cargan todos los agentes de la fábrica (skill de proyecto de nombre fijo); si choca con la spec de una tarea, gana esta skill.
---

# Plataforma de automatización · ManyChat (decidida) y n8n (después)

Skill de proyecto de nombre fijo. Si choca con la spec de la tarea, **gana esta skill** y lo reportas. Lectura de fondo:
`docs/roadmap-80-20.md` (fases 2 y 4), `docs/decisiones-equipo.md` («Cómo seguimos: tandas») y Spec §5 (TBD-05, TBD-07).

## Estado de hoy
- **No hay orquestador conectado.** El Peldaño 1 no lo necesita: la app escribe directo en HubSpot (skill
  `plataforma-datos`) y Calendly manda su propia invitación.
- Lo que viene, en orden:
  - **Comentario → DM** en Instagram con **ManyChat** (tanda 3, TBD-05): la persona comenta la palabra clave y recibe el
    enlace a `/empezar` con su `utm_content`. Lo conecta Sergio a su Instagram; se configura en ManyChat, no en este repo.
  - **Seguimiento** (tanda 5, TBD-07): recordatorios de la cita y secuencia para quien no agendó, con HubSpot o con
    **n8n** (Elestio). Los recordatorios nativos de Calendly piden plan pago.
- `plataformas.automatizacion` de `factory.config.json` dice ManyChat y su host de API: la guardia bloquea que una
  sesión de la fábrica le escriba directo.

## Reglas para cuando llegue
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

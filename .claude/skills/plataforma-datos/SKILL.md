---
name: plataforma-datos
description: La plataforma de datos de este proyecto (HubSpot, portal 52065410) — es el registro de leads; upsert de contactos por email desde POST /api/lead con src/lib/hubspot.ts; las 12 propiedades iapro_* y sus valores; reintentos y respaldo en los logs; un solo token (HUBSPOT_TOKEN) en el servidor; sin portal de pruebas, así que nunca red real en tests; qué revisa seguridad y qué sube el riesgo. La cargan todos los agentes de la fábrica (skill de proyecto de nombre fijo); si choca con la spec de una tarea, gana esta skill.
---

# Plataforma de datos · HubSpot

Skill de proyecto de nombre fijo. Si choca con la spec de la tarea, **gana esta skill** y lo reportas. Lectura de fondo:
Spec §2.1 (requisitos y tabla de propiedades), `docs/decisiones-equipo.md` («Propiedades de HubSpot») y `src/lib/hubspot.ts`.

## HubSpot es el registro de leads
- No hay base propia en el MVP: cada lead es un **contacto** de HubSpot (portal `52065410`, cuenta de iapro). Si
  HubSpot falla, el lead queda completo en los logs de Railway y se carga a mano después.
- La única puerta es `POST /api/lead` (`src/app/api/lead/route.ts`), que llama a `processLead` de `src/lib/hubspot.ts`.
  El navegador nunca habla con HubSpot.

## Cómo se escribe
- **Upsert por email** en el endpoint batch de contactos (`buildUpsertBody`): el email es la llave; se llama 3 veces
  por lead (contacto, preguntas, agendado) y solo se envían las propiedades que vienen.
- `lifecyclestage = lead` solo en el paso de contacto (Spec RN-04): nunca pisar una etapa más avanzada.
- Reintentos solo en 429, 5xx y errores de red (2, con espera creciente y `Retry-After`); el 207 es fallo; otro 4xx no
  se reintenta. Sin token o tras el fallo definitivo: log JSON `lead_sin_hubspot` o `lead_hubspot_fallido` con el
  payload y respuesta 202. `processLead` nunca lanza.
- Los valores de selección son los de `src/lib/lead.ts` (`ROLES`, `TAMANOS`, `PROCESOS`, `PLAZOS`, `CALIFICACIONES`,
  `PASOS`) y deben calzar **exactos** con las opciones de la propiedad en HubSpot: un valor que no existe allá hace
  fallar el upsert entero. Hay una prueba que lo vigila («cada pregunta usa exactamente los valores…»).

## Las 12 propiedades (grupo «Información del contacto», etiquetas «Embudo iapro: …»)
`iapro_rol` · `iapro_tamano_empresa` · `iapro_proceso_principal` · `iapro_plazo` · `iapro_calificacion` ·
`iapro_paso_embudo` · `iapro_consentimiento_marketing` · `iapro_fecha_consentimiento` · `iapro_utm_source` ·
`iapro_utm_medium` · `iapro_utm_campaign` · `iapro_utm_content`. Valores en la Spec §2.1.1. Campos estándar:
`firstname`, `email`, `phone`, `company`, `lifecyclestage`.
- Una propiedad nueva o una opción nueva se crea **antes** en HubSpot (con el conector, con el OK de Sergio) y después
  en el código; nunca al revés. Una tarea de la fábrica no crea propiedades: lo deja como paso del responsable.

## Token y ambientes
- Un solo secreto: `HUBSPOT_TOKEN` (app privada con `crm.objects.contacts.read` y `.write`), solo en las variables de
  Railway y solo en el servidor. Nunca `NEXT_PUBLIC_HUBSPOT_*`, nunca en el repo, un test o un informe.
- **No hay portal de pruebas** (`base_pruebas` de la config es un marcador): dev y producción escriben en el mismo
  portal si tienen token. Por eso el ambiente dev de Railway va **sin** `HUBSPOT_TOKEN` (sus leads quedan en los logs)
  salvo que Sergio decida otra cosa.

## Nunca en tests ni en la fábrica
- Nunca una llamada real a HubSpot: los tests inyectan `fetchImpl` y `sleep` simulados (ver `src/lib/hubspot.test.ts`).
- La fábrica no usa el conector de HubSpot ni el host de su API (la guardia lo bloquea): leer o cambiar el portal es
  trabajo de Sergio o de una sesión suya con el conector.

## Qué mira cada agente aquí
- **revisor-codigo:** escritura solo por `processLead`; propiedades y valores iguales a la Spec §2.1.1; el usuario nunca
  queda bloqueado por HubSpot.
- **revisor-seguridad:** token fuera del servidor, en el código o en un log; un componente `"use client"` que importe
  `src/lib/hubspot.ts`; datos personales en una URL o en un log que no sea el respaldo del lead. Token expuesto = bloqueante.
- **revisor-riesgo (juicio):** cambiar qué se escribe en HubSpot (otra propiedad, otro valor, otra llave) es al menos
  `medio` aunque el archivo sea «bajo»; `src/lib/*hubspot*` y `src/app/api/**` ya suben solos por `herramientas[]` de
  `factory.config.json`.
- **probador · constructor:** `fetch` simulado siempre; afirmar la URL, el método, el Bearer y las propiedades enviadas.

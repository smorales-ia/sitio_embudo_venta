# Contexto · tarea 9 (solo punteros)

## Filas del INDICE y del mapa
- `docs/brain/INDICE.md`: «Spec (única y normativa)», «Decisiones del equipo», «HubSpot y sus 12 propiedades» (skill `plataforma-datos`), «Automatización» (skill `plataforma-automatizacion`), «Next.js 16, Railway, Calendly» (skill `stack-app`).
- `docs/brain/spec-mapa.md`: RF-25 (l.77), RF-26 (l.78), RF-27 (l.79), RF-28 (l.80, fuera), RF-29 (l.81), RN-06 (l.92), RN-07 (l.93), RN-08 (l.94).

## Tramos de la Spec (`docs/_md/Embudo_iapro_Especificacion_v0_2_0.md`)
- §2.4 Recordatorios de la cita: línea 107, 25 líneas (RF-25 a RF-29, RN-06 a RN-08).
- §2.4.1 Plantillas: línea 125, 7 líneas.
- §2.1.1 propiedades de HubSpot `iapro_cita_*` y `iapro_recordatorio_*`: líneas 85 a 90.
- RNF-02 (secretos): línea 145.

## Documento de decisiones
- `docs/decisiones-celular-recordatorios-email.md` §2 (frecuencia, flujo, pasos de Sergio).

## Skills de proyecto que aplican
- `reglas-proyecto` (una RF por tarea; textos en `src/content/landing.ts`; descarte no se toca).
- `plataforma-datos` (upsert por email, token único, valores exactos de propiedades).
- `plataforma-automatizacion` (webhooks con firma y zod; secretos en Railway).
- `stack-app` (Route Handlers en `src/app/api/**`; tests co-ubicados; `fetch` simulado).
- Choque con la Spec sobre secretos y sobre `src/content/recordatorios.ts`: ver `00-recepcion.md` §Dudas.

## Archivos existentes que se reutilizan
- `src/lib/hubspot.ts` y `src/lib/hubspot.test.ts`.
- `src/lib/calendly.ts` y `src/lib/calendly.test.ts`.

## Config
- `factory.config.json`: interfaz `APP` (scope `embudo-iapro`), `commits.tipos` incluye `feat`, `repo.rama_integracion` = `dev`, `riesgo.limite_lineas_riesgo` = 400.
- `.claude/skills/fabrica/referencia.md` §Contrato de riesgo (`src/app/api/**` medio).

# Contexto · tarea #152 (solo punteros)

## Filas del INDICE (`docs/brain/INDICE.md`)
- Campaña de email marketing (S1 a S4, asistencia en un clic, boletín): `docs/campana-marketing/README.md`
- Email marketing S1: `docs/email/secuencia-s1.md`
- Producto, tono, descarte, ley 21.719: skill `reglas-proyecto`
- Automatización (n8n transporta, correos §2.6, cola de salida §6): skill `plataforma-automatizacion`
- Supabase y HubSpot: skill `plataforma-datos`
- Next.js 16 y servidor: skill `stack-app`
- Al agregar textos a `src/content/` con su prueba «tal cual» (RO-03): `docs/brain/reglas/tests.md`
- Cola de salida (RF-44): `src/lib/salidas.ts`

## Reglas (RO) que aplican
- RO-03 · prueba «tal cual» compara cada texto con el documento del que sale · `docs/brain/reglas/tests.md`
- RO-06 · webhook que responde 502 debe poder repetirse · `docs/brain/reglas/salidas.md` (no aplica salvo que el `POST` lo haga)

## Decisiones (ADR)
- Ninguno propio de la campaña en `docs/brain/decisiones/` (solo `README.md`). Fuente de decisiones: `docs/campana-marketing/01-diseno-construccion.md` §0 (D4, D5).

## Tramos de la Spec (`docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`, por el mapa)
- §2.6 (línea 193): RN-13
- §2.7 (línea 200, 24 líneas): RF-61 (206), RF-62 (207), RF-63 (208), RF-64 (209), RN-26 (217)
- §2.7.1 (línea 220, 4 líneas): textos de S2, S3, S4 y aviso

## Diseño de la campaña (fuente de los textos)
- `docs/campana-marketing/01-diseno-construccion.md` §3 (línea 122), §5 (154), §6.1 a §6.3 (179, 203, 225), §6.7 (314), §6.8 (322)
- `docs/campana-marketing/02-plan-construccion-tandas.md` §Tanda B (línea 94)

## Código existente que se toca o se reutiliza
- `src/lib/email/token.ts` y `token.test.ts` (propósitos del token, RN-13)
- `src/lib/correos/motor.ts`, `segmentos.ts` (tanda A)
- `src/lib/salidas.ts` (aviso al dueño por la cola)
- `src/content/email-s1.ts`, `src/content/email-escritura.ts` (patrón de textos)

## CLAUDE.md de carpeta que se cargarán
- Ninguno detectado en `src/` para estas rutas (no se encontró `CLAUDE.md` de carpeta en la búsqueda).

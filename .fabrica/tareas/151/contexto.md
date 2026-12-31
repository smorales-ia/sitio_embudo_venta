# Contexto · #151 (solo punteros)

## Filas del INDICE (`docs/brain/INDICE.md`)
- Línea 30: email marketing S1 → `docs/email/secuencia-s1.md`
- Línea 31: campaña de email marketing (S1 a S4) → `docs/campana-marketing/README.md`
- Línea 46: adaptadores y cola de salida (RF-44) → `src/lib/proveedores/`, `src/lib/salidas.ts`
- Líneas 18 y 19: `docs/brain/reglas/salidas.md` (RO-04, RO-06)

## Reglas y decisiones
- RO-04 · Una salida que crea algo que no se deshace se cierra igual y deja rastro (`docs/brain/reglas/salidas.md`, línea 3).
- RO-06 · Un webhook que responde 502 para que el emisor reintente debe poder repetirse paso por paso (`docs/brain/reglas/salidas.md`, línea 14).
- ADR: ninguno en `docs/brain/decisiones/` menciona correo, email, salidas ni campaña (Grep sin resultados).

## Spec (`docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`, por el mapa)
- §2.6 (líneas 172-197): RF-34 l.178, RF-35 l.179, RF-36 a RF-38 l.180-182, RN-09 a RN-14 l.187-192, RN-13 l.191.
- §2.7 (línea 198, 24 líneas): RF-61 l.204, RF-62 l.205, RN-24 l.213, RN-25 l.214. Hermanos: RF-63 l.206, RF-64 l.207, RF-65 l.208, RF-66 l.209, RN-26 l.215, RN-27 l.216.
- §6.3 (línea 303, 13 líneas): RF-44 en l.309.
- §6.6 (línea 342, 11 líneas): RF-53 en l.346.

## Diseño
- `docs/campana-marketing/01-diseno-construccion.md` §0 (decisiones D1 a D8), §1 (lo que no se toca), §2 (arquitectura), §3 (segmentos y transiciones), §4 (datos nuevos).

## Código existente (rutas comprobadas)
- `src/lib/correos/secuencia-escritura.ts` y `.test.ts` (motor RF-53)
- `src/lib/email/rutas.ts`, `secuencia.ts`, `token.ts`, `n8n.test.ts` y sus `.test.ts`
- `src/app/api/email/{pendientes,enviado,brevo,baja}/route.ts`
- `supabase/migrations/20261214120000_embudo_escritura.sql`
- `src/content/email-s1.ts`

## A crear (según la spec)
- `supabase/migrations/20261230120000_campana_segmentos.sql`, `src/lib/correos/segmentos.ts`, `src/lib/correos/secuencia-diagnostico.ts` (y sus pruebas), `src/lib/correos/motor.ts` (solo si hace falta extraer)

## CLAUDE.md de carpeta
- Ninguno en `src/lib/**`, `src/app/api/**`, `supabase/**` ni `n8n/**` (Glob sin resultados).

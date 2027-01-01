# Contexto · #161 (tanda A) · solo punteros

## Filas del INDICE (docs/brain/INDICE.md)
- «Supabase (fuente principal de leads…) y HubSpot» → skill `plataforma-datos`
- «Automatización…» → skill `plataforma-automatizacion`
- «Next.js 16, Railway, Calendly, Meta Pixel y consentimiento» → skill `stack-app`
- «Chequeo de salud `GET /api/salud` (RF-33 …)» → `src/app/api/salud/route.ts`, `estadoSalud` en `src/lib/supabase.ts`
- «Adaptadores de las herramientas (RNF-08) y cola de salida» → `src/lib/proveedores/` (elige `elegir.ts`)
- «Firma HMAC compartida (Calendly…)» → `src/lib/firma.ts`
- «Migraciones de Supabase (registro)» → `docs/brain/migraciones-aplicadas.md`

## RO que aplican (docs/brain/reglas/)
- RO-02 · migraciones · `docs/brain/reglas/migraciones.md` (fila `pendiente` en el mismo PR)
- RO-05 · HubSpot, alcances del token · `docs/brain/reglas/hubspot.md` (para `crm_propiedades`)

## ADR
- Ninguno en `docs/brain/decisiones/` nombra la réplica ni el espejo.

## Tramos de la Spec (docs/_md/Embudo_iapro_Especificacion_v0_4_0.md)
- RF-92 a RF-95: líneas 498 a 501 (§7.8, 491 a 502)
- RN-28: línea 507 (§7.9, 503 a 518)
- RNF-08: línea 246 (§4)
- RF-33: línea 134 (§2.5)

## Diseño (no normativo)
- `docs/replica-autonoma/01-diseno-construccion.md` §0, §2, §14
- `docs/replica-autonoma/02-plan-construccion-tandas.md` §4, tanda A

## CLAUDE.md que se cargarán
- `CLAUDE.md` raíz (ya leído). No hay `CLAUDE.md` de carpeta en `src/lib/proveedores/` ni en `supabase/`.

## Skills de proyecto que se cargan
- `reglas-proyecto`, `plataforma-datos`, `plataforma-automatizacion`, `stack-app`, `leer-spec`.

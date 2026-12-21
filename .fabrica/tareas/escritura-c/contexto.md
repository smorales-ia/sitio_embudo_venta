# Contexto · tanda escritura-c (solo punteros)

## Brain
- INDICE: fila «Oferta `escritura` (Spec §6)» → `docs/embudo-escritura/README.md`
- INDICE: fila «Automatización» → skill `plataforma-automatizacion`
- INDICE: fila «Adaptadores y cola de salida (RF-44)» → `src/lib/proveedores/` y `src/lib/salidas.ts`
- INDICE: fila «Email marketing» → `docs/email/secuencia-s1.md` (solo como referencia de la S1, no se toca)
- ADR: no hay ADR propio citado en el issue. Las decisiones que aplican están en el diseño (`docs/embudo-escritura/01-diseno-construccion.md` §5, §6, §12.7) y en la skill `plataforma-datos` (D3, sin propiedades nuevas).
- RO: no se citan RO en el issue. El índice remite a `docs/brain/reglas/spec.md` (al cambiar la Spec) y `docs/brain/reglas/migraciones.md` (si hay migración).

## Skills de proyecto que aplican
- `reglas-proyecto` (producto, textos, Ley 21.719, una RF por tarea)
- `plataforma-datos` (Supabase primero, HubSpot copia, sin propiedades nuevas)
- `plataforma-automatizacion` (n8n transporta, C5 a C10, cola `salidas`)
- `stack-app` (rutas `src/app/api/**`, tests con `fetch` simulado)

## Spec (por el mapa, `docs/brain/spec-mapa.md`)
- §6.5 CRM: desde línea 305 · RF-51 l.309 · RF-52 l.310 · RN-18 l.314
- §6.6 SE: desde línea 316 · RF-53 l.320 · RN-19 l.324 · RN-20 l.325
- §6.7 (solo punteros de Tanda D): RF-54 l.333 · RF-55 l.334
- §12.7 del diseño: `docs/embudo-escritura/01-diseno-construccion.md` línea 342 (textos de los 5 correos)

## Código (existe)
- `src/lib/salidas.ts`, `src/lib/proveedores/crm.ts`, `src/lib/proveedores/hubspot-crm.ts`
- `src/lib/email/rutas.ts`, `src/lib/email/token.ts`, `src/lib/email/n8n.test.ts`
- `src/app/api/email/brevo/route.ts`, `src/app/api/email/baja/route.ts`
- `src/content/email-escritura.ts`
- `src/lib/n8n-sin-negocio.test.ts` (guardia)
- `supabase/migrations/20261214120000_embudo_escritura.sql`

## CLAUDE.md de carpeta
- Ninguno aparte: `CLAUDE.md` raíz y `.fabrica/metodologia.md` (importado).

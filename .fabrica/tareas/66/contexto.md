# Contexto · tarea 66 (solo punteros)

## Filas del INDICE
- Oferta `escritura` (Spec §6): `docs/embudo-escritura/README.md`
- Supabase (fuente principal de leads) y HubSpot: skill `plataforma-datos`
- Automatización (n8n transporta; cola de salida §6): skill `plataforma-automatizacion`
- Next.js 16, Railway y consentimiento: skill `stack-app`
- Producto, tono, descarte: skill `reglas-proyecto`
- Spec y mapa: `docs/brain/spec-mapa.md` → `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`

## ADR y RO
- ADR y RO del brain que aplican: `docs/brain/decisiones/README.md` y `docs/brain/reglas/spec.md` (RO-01: cambio de Spec, mapa en el mismo PR). No se leyeron ADR concretos por número: no hay fila del INDICE que los nombre para esta tanda.
- Diseño de la oferta: `docs/embudo-escritura/01-diseno-construccion.md` (§2 a §6, §13 a §15; D3, D4, D10).

## Tramos de la Spec (líneas según el mapa)
- §2.1 POST /api/lead y HubSpot: línea 77, 44 líneas.
- §2.1.1 Propiedades de HubSpot: línea 86, 35 líneas.
- §2.5 Supabase: línea 121, 11 líneas.
- §6 intro: línea 246, 2 líneas; §6.1: línea 250, 13 líneas.
- §6.2 Rutas: línea 263, 14 líneas.
- §6.3 Cerebro (RF-42 a RF-44, RN-15 a RN-16): línea 277, 13 líneas.
- §6.4 RF-50: línea 290, 15 líneas.

## Archivos existentes que se leerán
- `supabase/migrations/20261128200000_leads.sql`
- `src/lib/supabase.ts`, `src/lib/registroLead.ts`, `src/lib/hubspot.ts`, `src/lib/lead.ts`, `src/app/api/lead/route.ts`
- `src/lib/firma.ts` (verificador HMAC, a confirmar)
- `n8n/workflows/pruebas/embudo-recordatorios.json` (patrón de workflow y prueba de copia)

## CLAUDE.md de carpeta
- No hay `CLAUDE.md` de carpeta que se cargue para estas rutas (solo el raíz, ya leído).

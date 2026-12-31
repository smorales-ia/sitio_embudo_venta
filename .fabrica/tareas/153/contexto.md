# Contexto · #153 (solo punteros)

## Filas del INDICE (docs/brain/INDICE.md)
- «Email marketing: secuencia S1 de 7 correos…» → `docs/email/secuencia-s1.md` (referencia del correo 2 de S1, bloque genérico)
- «Campaña de email marketing (S1 a S4, asistencia en un clic, boletín)» → `docs/campana-marketing/README.md`
- «Textos legales (`content/legal/`)» → skill `reglas-proyecto` §Ley 21.719 (no se toca `content/legal/privacidad.md`)
- «Supabase … y HubSpot» → skill `plataforma-datos`
- «Automatización (n8n transporta …, RF-44)» → skill `plataforma-automatizacion`
- «Capa de servidor» → skill `stack-app` §Pantalla y servidor
- «Flujo de cada oferta … qué lleva cada `POST /api/lead`» → `src/lib/embudo.ts`, `src/lib/ofertas/escritura.ts`
- «Encabezado y pie del sitio» → `src/components/SiteFooter.tsx`, `src/lib/sitio.ts`
- «Adaptadores … y cola de salida (RF-44)» → `src/lib/salidas.ts`
- «Workflows de n8n» → `n8n/workflows/pruebas/embudo-salidas.json` (solo si se toca la entrega; no se prevé)

## ADR y RO que aplican
- ADR: ninguno de campaña en `docs/brain/decisiones/` (búsqueda sin resultados). La decisión del 31-dic-2026 de RF-97 está en la Spec §2.7 línea 213.
- RO-03 · `docs/brain/reglas/tests.md` · prueba «tal cual» contra el documento de origen (aplica a `src/content/email-campana.ts`).
- RO-02 · `docs/brain/reglas/migraciones.md` · solo si una migración entra (la tanda no crea ninguna; la de A ya existe en `supabase/migrations/20261230120000_campana_segmentos.sql`).
- RO-04 y RO-06 · `docs/brain/reglas/salidas.md` · solo si la cola cambia (no se prevé).

## Tramos de la Spec (`docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`)
- §2.7 · línea 200 · 26 líneas (RF-65 línea 210, RF-66 211, RF-97 213, RN-27 220)
- §2.7.1 · línea 222 · 3 líneas (textos de S2, S3, S4)
- §2.6 · línea 174 · 26 líneas (S1; correo 2 como referencia de genérico)
- §2.1.1 · línea 90 · 35 líneas (`iapro_proceso_principal`, propiedades)
- §1.3 · RN-05 línea 77 (sin casilla no se guarda nada)
- §5 · línea 252 · 32 líneas (TBD-16 cerrado)

## CLAUDE.md de carpeta que se cargarán
- `CLAUDE.md` (raíz) y `.claude/hooks/CLAUDE.md` (no aplica a `src/`). No hay `CLAUDE.md` en `src/`.

## Diseño y plan (sin copiar)
- `docs/campana-marketing/01-diseno-construccion.md` · §3, §6.4 a §6.6, §7, §8 (según el issue)
- `docs/campana-marketing/02-plan-construccion-tandas.md` · §4 Tanda C
- `docs/campana-marketing/03-requisitos-para-la-spec.md`
- `docs/contenido/guiones.md` (casos e ideas que rota S3)

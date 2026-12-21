# Contexto · tarea 106 · RF-56 y RN-22 (solo punteros)

## Filas del INDICE
- `docs/brain/INDICE.md` fila «Oferta escritura (Spec §6)» → `docs/embudo-escritura/README.md`.
- `docs/brain/INDICE.md` fila «Flujo de cada oferta…» → `src/lib/embudo.ts` y `src/lib/ofertas/escritura.ts` (no se tocan).
- Skill `stack-app` (§Dónde vive cada cosa y §Pantalla y servidor): textos en `src/content/`, pantallas en `src/app/**`.
- Skill `reglas-proyecto` (oferta escritura, tono, `src/content/`).

## ADR y RO que aplican
- ADR: ninguno propio de esta página (`docs/brain/decisiones/README.md` solo tiene la decisión del 25-nov-2026).
- RO: ninguna RO de `docs/brain/reglas/` aplica a la página. Relevantes solo por la Spec: `docs/brain/reglas/spec.md` (al cambiar la Spec, `pnpm spec:mapa` y revisar lo demás en el mismo PR).

## Tramos de la Spec (`docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`)
- §6.8 «Página de videos»: línea 340, 10 líneas (RF-56 en la 344, RN-22 en la 348).

## Diseño y textos (solo punteros)
- `docs/embudo-escritura/01-diseno-construccion.md` §10 (línea 238, 36 líneas) y §12 (línea 274).
- `docs/embudo-escritura/04-prompts-v0.md` §5 (línea 162, 50 líneas): textos del objeto `videos`.
- `docs/embudo-escritura/02-plan-construccion-tandas.md` tanda D (línea 114).
- `docs/embudo-escritura/v0/videos/` (referencia visual, solo lectura).

## Código que existe (ruta comprobada)
- `src/components/escritura/VideoYoutube.tsx` (fachada; «Sin miniatura hasta RF-56»).
- `src/content/escritura.ts` (sin objeto `videos` todavía).
- `src/config/publico.ts` (`videoComoFuncionaYoutubeId` existe; falta `videoComoHacerEscrituraYoutubeId`).
- `next.config.ts` líneas 25 a 28: desvío provisorio de `/escritura/videos`.
- `src/lib/escritura.test.ts` (C8 en la línea 230).
- `src/lib/sitio.test.ts` (C5/C6 en la línea 87).
- `src/lib/enlaces-saas.ts` (`enlacePruebaEscritura`, línea 22).
- `src/lib/escritura-gracias.ts` (`urlEmbedYoutube`).
- `src/components/funnel/ui.tsx`, `public/iapro-logo.png`, `src/app/escritura/gracias/page.tsx` (patrón de página).

## CLAUDE.md que se cargan
- `CLAUDE.md` raíz (ya cargado en esta sesión).
- Ningún `CLAUDE.md` de carpeta aplica a `src/app/escritura/videos/`.

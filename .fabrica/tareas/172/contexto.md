# Contexto · tarea #172 (solo punteros)

## Filas del INDICE
- Spec y su mapa: `docs/brain/INDICE.md` fila 1 (`docs/brain/spec-mapa.md`).
- Flujo de cada oferta en el navegador y rutas: `src/lib/embudo.ts` y `src/lib/ofertas/escritura.ts` (fila «Flujo de cada oferta»).
- Rutas, variables y despliegue de la app: `README.md` (fila «Rutas…»).
- Textos del producto y tono: skill `reglas-proyecto`; stack y pantalla: skill `stack-app`.

## Reglas de Spec
- Spec §6.1, fila «El logo lleva a la oferta en que estás», línea 295 de `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` (§6.1: línea 286, 16 líneas). Mapa: `docs/brain/spec-mapa.md`.

## Reglas del brain (RO)
- Ninguna RO aplica: `docs/brain/reglas/` tiene RO-01 a RO-06 (spec, migraciones, tests, salidas, hubspot); ninguna trata encabezados ni enlaces.

## Archivos de código (existen)
- `src/components/SiteHeader.tsx` (rama del embudo: `href="/empezar"`, líneas 54-58).
- `src/lib/sitio.ts` (`RUTAS_SITIO`, `esRutaDelSitio`).
- `src/lib/sitio.test.ts` (prueba co-ubicada existente).
- `vitest.config.mts` (`include: src/**/*.test.ts`).

## Rutas `/escritura`
- `src/app/escritura/empezar/page.tsx`, `src/app/escritura/gracias/page.tsx`, `src/app/escritura/videos/page.tsx`, `src/app/escritura/page.tsx`.

## CLAUDE.md que se cargan
- `CLAUDE.md` raíz y `@.fabrica/metodologia.md`. No hay `CLAUDE.md` de carpeta en `src/components/`.

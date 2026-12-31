# Contexto · tanda #142 (solo punteros)

## Filas de docs/brain/INDICE.md
- Spec y mapa: `docs/brain/spec-mapa.md` → `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`
- Oferta `escritura`: `docs/embudo-escritura/README.md`
- Migraciones: `docs/brain/reglas/migraciones.md` (RO-02) y `docs/brain/migraciones-aplicadas.md`
- Salidas: `docs/brain/reglas/salidas.md` (RO-04, RO-06); `src/lib/salidas.ts`, `src/lib/proveedores/`
- Textos de `src/content/`: `docs/brain/reglas/tests.md` (RO-03)
- Textos legales: skill `reglas-proyecto` §Ley 21.719; `content/legal/privacidad.md`
- Firma HMAC: `src/lib/firma.ts`
- Automatización (n8n, Meta): skill `plataforma-automatizacion`

## Reglas y ADR que aplican
- RO-02 · `docs/brain/reglas/migraciones.md` (migración nueva → fila `pendiente`)
- RO-03 · `docs/brain/reglas/tests.md` (textos de `src/content/social.ts` tal cual de `docs/embudo-escritura/01-diseno-construccion.md` §12.8)
- RO-04 · `docs/brain/reglas/salidas.md` (salidas que no se deshacen)
- RO-06 · `docs/brain/reglas/salidas.md` (orden de escrituras y reintentos)
- D4, D10 · `docs/decisiones-equipo.md` (Meta por n8n y API; última tanda con el PC de Sergio)

## Tramos de la Spec (`docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`)
- §6.9 · línea 350, 12 líneas (RF-57 l.354, RF-58 l.355, RF-59 l.356, RN-23 l.360)
- §3 · RF-60 en línea 203
- §6.3 · RN-15 y RN-16 (líneas 287-288), para la regla de n8n sin negocio

## CLAUDE.md de carpeta que se cargarán
- `.claude/hooks/CLAUDE.md` (si se toca un hook: no aplica a esta tanda salvo que la llave lo pida)
- `content/legal/` y `src/lib/` no tienen CLAUDE.md propio en la lista de lectura de la recepción

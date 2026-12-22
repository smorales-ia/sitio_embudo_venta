# Contexto · tarea 112 (solo punteros)

## Filas de `docs/brain/INDICE.md`
- «Producto, tono, descarte, ley 21.719» → skill `reglas-proyecto` (innegociable 1 de `CLAUDE.md`: proveedor nuevo en `content/legal/privacidad.md` antes de usarlo).
- «Next.js 16, Railway, Calendly, Meta Pixel y consentimiento» → skill `stack-app`.
- No hay fila de INDICE para `content/legal/*.md` (ver `00-recepcion` en `aprendizajes/`).

## ADR y RO que aplican
- Ningún ADR de `docs/brain/decisiones/` nombra `content/legal`.
- `docs/brain/reglas/` tiene `comandos.md`, `spec.md` y `migraciones.md`: ninguna RO aplica a textos legales.

## Tramos de la Spec v0.4.0 (`docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`)
- §3, línea 196 (9 líneas): RF-21 en línea 201; RF-60 en línea 203 (fuera de alcance).
- §6.8, línea 340 (10 líneas): RF-56 en línea 344.
- §6.8, RN-22 en línea 348.

## Archivos que se tocan y se leen
- `content/legal/privacidad.md`: tabla de proveedores §4 (líneas 41–49).
- `content/legal/cookies.md`: tabla de cookies (líneas 9–13).
- `src/lib/tokens.test.ts`: solo verificar que siga en verde.
- `src/lib/escritura-videos.ts`: referencia de qué pide la página (miniatura al cargar, iframe al apretar).

## CLAUDE.md de carpeta que se cargarán
- Ninguno en `content/legal/`: se verificó con Glob que no hay `CLAUDE.md` de carpeta en esa ruta.

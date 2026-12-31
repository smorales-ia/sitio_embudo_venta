# Contexto · tarea #148 (solo punteros)

## Filas del INDICE
- Fila «Al agregar textos a `src/content/` con su prueba «tal cual»…» (`docs/brain/reglas/tests.md`, RO-03): la prueba compara textos con el documento de origen.
- Fila «Capa de servidor…» no aplica; la lección es de pruebas.
- Fila «Oferta `escritura` (Spec §6)…» (`docs/embudo-escritura/README.md`): origen del test de videos.

## ADR y RO que aplican
- RO-03 · `docs/brain/reglas/tests.md` · Pruebas «tal cual» (texto contra su documento).
- `docs/brain/reglas/comandos.md` · trampa de CRLF en Windows y generación del mapa en LF (lo cita el pedido; sin cambio en este PR).

## Tramos de la Spec
- RF-56: mapa línea 344 (§6.8). RN-22: mapa línea 348 (§6.8). Lectura por el mapa, no entera.

## Archivos a leer al construir
- `src/lib/escritura.test.ts` (helper `leer` línea 16; aserción línea 416).
- `src/components/escritura/VideoYoutube.tsx` (solo lectura).
- Helpers ya normalizados en otros tests (patrón a copiar): `src/lib/conversion.test.ts:13`, `src/lib/social.test.ts:16`, `src/lib/n8n-sin-negocio.test.ts:9`.

## CLAUDE.md de carpeta que se cargarán
Ninguno en `src/lib/` ni `src/components/`.

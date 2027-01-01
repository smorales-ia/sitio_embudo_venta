# Contexto · tarea 181 (solo punteros)

## Índice y reglas
- `docs/brain/INDICE.md`: fila «Al cambiar qué se encola en `salidas` o qué escribe un webhook: las pruebas de integración… (#151, #152, #173)» → `src/lib/integracion-*.test.ts`.
- `docs/brain/INDICE.md`: fila de la cola de salida (RF-44) → `src/lib/proveedores/` y `src/lib/salidas.ts`.
- `docs/brain/reglas/salidas.md`:
  - RO-04 · salida que crea algo que no se deshace (no aplica directo: el aviso no crea nada irreversible).
  - RO-06 · webhook 502 repetible (no aplica: no hay webhook nuevo).
  - RO-08 · la `clave` de una salida cambia con cada evento que debe llegar (aplica si la guarda usa una clave nueva por salida).

## Spec (por el mapa `docs/brain/spec-mapa.md`)
- RF-96 · línea 212 · 1 línea (§2.7)
- RF-61 · línea 206 · 1 línea (§2.7), contexto
- RF-63 · línea 208 · 1 línea (§2.7), contexto
- RF-44 · línea 324 · 2 líneas (§6.3), contexto

## Plan
- `docs/campana-marketing/02-plan-construccion-tandas.md` §4 «Tanda D» (líneas 115–126), y la condición de secuencia (B o C mezclada).

## Código de partida (existe)
- `src/lib/avisos.ts` (cañería de avisos; su encabezado es RF-48).
- `src/lib/avisos.test.ts` (criterio RF-96).
- `src/lib/salidas.ts` (estado `fallida`, `MAX_INTENTOS`, logs `salida_fallida`, `importar_estado_s1` en ~72–73 y ~383–437).
- `src/lib/salidas.test.ts` (`importar_estado_s1`, ~616–630).
- `src/lib/correos/asistencia.ts` (guarda «una vez» con `asistio_aviso_en`, RF-63).
- `src/lib/proveedores/crm.ts` (`importar_estado_s1` espera `pendiente`, ~58–79).
- `supabase/migrations/20261230120000_campana_segmentos.sql` (columnas de la tanda A).

## CLAUDE.md de carpeta
- Solo `CLAUDE.md` raíz (no se encontró otro `CLAUDE.md` de carpeta en la ruta de la tarea).

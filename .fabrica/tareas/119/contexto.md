# Contexto · tarea 119 (solo punteros)

## Filas del INDICE
- `docs/brain/INDICE.md` línea 10: infraestructura y cuentas → `docs/brain/infra-y-cuentas.md`.
- `docs/brain/INDICE.md` línea 31: automatización (n8n transporta) → skill `plataforma-automatizacion`.
- Sin fila para `GET /api/salud` ni para `n8n/workflows/pruebas/supabase-despierto.json` (no encontrado en el INDICE).

## ADR y RO
- Sin ADR en la fila de infraestructura. Las RO de `docs/brain/reglas/` que se cruzan: ninguna sobre n8n ni salud
  (`RO-01` spec, `RO-02` migraciones).

## Tramos de la Spec (`docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`, mapa `docs/brain/spec-mapa.md`)
- §2.5 Supabase, línea 121, 11 líneas. RF-33 en línea 130 (`GET /api/salud`, cron de Railway).
- §5 pendientes, TBD-15 en línea 238 (cron `supabase-despierto`).
- RN-15 (n8n sin negocio) y su prueba: `src/lib/n8n-sin-negocio.test.ts`.

## Archivos leídos
- `CLAUDE.md` (innegociables 1, 2, 5; horas en hora de Chile; idioma).
- `.claude/skills/fabrica/referencia.md`, `reglas-proyecto`, `plataforma-datos`, `plataforma-automatizacion`, `stack-app`, `leer-spec`.
- `src/app/api/salud/route.ts`, `n8n/workflows/pruebas/supabase-despierto.json`, `src/lib/supabase.ts` (existen).
- `docs/brain/infra-y-cuentas.md` §3 (línea 32) y §4.1 (línea 75).

## Carpeta de la tarea
- `.fabrica/tareas/119/issue.md` · `00-recepcion.md` · este `contexto.md`.

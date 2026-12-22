# Contexto · tarea 119 (solo punteros)

## Filas del INDICE
- `docs/brain/INDICE.md` → «Infraestructura y cuentas» → `docs/brain/infra-y-cuentas.md` (§3 hosting y Supabase; §4 n8n, §4.1 flujos publicados).
- «Automatización» → skill `plataforma-automatizacion` (secretos, los workflows de hoy, reglas: n8n no decide).
- «Supabase» → skill `plataforma-datos` (`supabase-despierto`, plan gratis).

## ADR y RO que aplican
- Ningún ADR del proyecto cubre el chequeo de salud (`docs/brain/decisiones/README.md` no tiene fila para él).
- `docs/brain/reglas/comandos.md` (antes de proponer comandos; leído solo para su existencia).
- `docs/brain/reglas/migraciones.md` no aplica (sin migración).

## Tramos de la Spec
- Ninguno: el issue dice que no hay RF ni RNF que lo cubra. El mapa no se consultó para ningún ID.

## Archivos (existen)
- `n8n/workflows/pruebas/supabase-despierto.json`
- `src/lib/n8n-sin-negocio.test.ts` (guardia C2 y C4 sobre `n8n/workflows/pruebas/`)
- `src/lib/salidas-n8n.test.ts` y `src/lib/crm-etapas-n8n.test.ts` (patrón de la prueba de copia)
- `src/app/api/salud/route.ts` (no se toca)

## CLAUDE.md que se carga
- `CLAUDE.md` raíz (innegociable 5: n8n nunca decide).
- `.fabrica/metodologia.md` (importado por `CLAUDE.md`).

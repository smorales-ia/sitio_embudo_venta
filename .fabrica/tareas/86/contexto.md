# Contexto · tarea #86 (solo punteros)

## Filas del INDICE (`docs/brain/INDICE.md`)
- «Supabase (fuente principal de leads, tabla `leads`) y HubSpot» → skill `plataforma-datos`.
- «Tabla y migración» de la fila «Infraestructura y cuentas» → `docs/brain/infra-y-cuentas.md` §3 (línea 40).
- «Comandos del proyecto» → `docs/brain/reglas/comandos.md` (no se toca).
- «Al cambiar la Spec» → `docs/brain/reglas/spec.md` (RO-01, modelo de formato de reglas).
- «Puesta en marcha» (paso de promoción `dev` → `main`) → `docs/brain/puesta-en-marcha.md` §A.

## ADR y RO que aplican
- ADR: ninguno de `docs/brain/decisiones/` cubre migraciones (el índice de decisiones no nombra Supabase).
- RO: `docs/brain/reglas/spec.md` RO-01 (único RO del directorio `reglas/`; el nuevo archivo toma RO-02 para no repetir el ID).

## Tramos de la Spec
- RF-51 · `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` línea 309 (mapa §6.1 · 1 línea de cabecera en el mapa; leer solo si hace falta).
- RN-23 · línea 360 (§6.9).
- Spec §2.5 (Supabase fuente principal): ver el mapa `docs/brain/spec-mapa.md`.

## Archivos de la tarea a leer
- `supabase/migrations/20261128200000_leads.sql`, `20261214120000_embudo_escritura.sql`, `20261216120000_lead_por_email.sql` (solo nombres).

## CLAUDE.md de carpeta que se cargarán
- Ninguno: el cambio está en `docs/brain/`, `supabase/` y `.fabrica/tareas/86/`. Sin `CLAUDE.md` de subcarpeta (el raíz ya se cargó).

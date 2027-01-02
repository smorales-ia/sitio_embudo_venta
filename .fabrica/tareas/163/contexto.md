# Contexto · tarea 163 (solo punteros)

## Brain (INDICE)
- `docs/brain/INDICE.md`, fila «Réplica autónoma del embudo (Spec §7)» → `docs/replica-autonoma/README.md`
- Fila «Código de la réplica» → `replica/` (pruebas `replica/*.test.mjs`, `pnpm replica:check`)
- Fila «Espejo del CRM» → `src/lib/proveedores/espejo.ts`, `supabase/replica/`
- Fila «Salud y configuración» (RF-92 a RF-94) → `src/lib/salud.ts`
- Fila «Textos» → skill `reglas-proyecto` y `CLAUDE.md` innegociable 4

## ADR y RO
- ADR de la réplica en `docs/brain/decisiones/`: ninguno (grep de «réplica|replica» sin coincidencias).
- RO-03 · `docs/brain/reglas/tests.md` (texto «tal cual» contra su documento de origen): aplica a la comparación con `src/content`.
- RO-07 · `docs/brain/reglas/datos.md`: no aplica, la tanda solo lee columnas de `leads`.

## Spec v0.4.0 (mapa en `docs/brain/spec-mapa.md`; lectura por líneas)
- §7 · línea 407 · 113 líneas (cabecera de la herramienta)
- §7.1 decisiones de partida · 424 · 13
- §7.2 runner · 437 · 13 (RF-70 en 444, RF-71 en 445, RF-72 en 446)
- §7.3 etapas del recorrido · 450 · 12 (RF-75 en 454, RF-76 en 455, RF-77 en 456, RF-81 en 460)
- §7.9 reglas de negocio · 504 · 16 (RN-28 en 508, RN-30 en 510, RN-31 en 511, RN-34 en 514)

## Diseño (`docs/replica-autonoma/01-diseno-construccion.md`, por encabezado)
- §5.2 estados del lead y reanudación · línea 208
- §5.3 resultados de una corrida · línea 222
- §6 etapas del recorrido · línea 249
- §7 kit del caso · línea 285
- §9 comparación · línea 353
- §11 seguridad (barreras, red) · línea 479
- Plan: `docs/replica-autonoma/02-plan-construccion-tandas.md`, Tanda C (línea 121) y Tanda D (línea 132)

## Código que se toca o se lee
- `replica/etapas.mjs` (registro, `ETAPAS`, `cargarEtapa`), `replica/runner.mjs`, `replica/navegador.mjs`, `replica/evidencia.mjs`, `replica/resultado.mjs`, `replica/kit.mjs`
- `replica/casos/diagnostico-califica-agenda/kit/recorrido.json` (falta `oferta`)
- `replica/Dockerfile` (solo copia `replica/`): ver `00-recepcion.md` §Riesgo
- `src/content/landing.ts`, `src/content/escritura.ts` (solo lectura)
- `supabase/replica/20270101120000_replica.sql` (tabla `replica_corridas`)

## CLAUDE.md de carpeta
- Ninguno encontrado en `replica/`.

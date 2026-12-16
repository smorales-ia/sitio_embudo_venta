# Contexto · tarea #82 (solo punteros)

## Filas del INDICE
- Spec (única y normativa) y su mapa → `docs/brain/spec-mapa.md` → `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`
- Oferta `escritura` (Spec §6) → `docs/embudo-escritura/README.md`
- Producto, tono, descarte, ley 21.719 → skill `reglas-proyecto`
- Capa de servidor y `src/lib/` sin `"use client"` → skill `stack-app` §Pantalla y servidor
- Reglas de la Spec → `docs/brain/reglas/spec.md` (RO-01: si cambia la Spec, el mapa va en el mismo PR)

## ADR y RO que aplican
- Ninguna RO de `docs/brain/reglas/` toca el flujo de `/empezar` (`comandos.md`, `spec.md` no aplican al código). Grep `**RO-` en `docs/brain/reglas/`: solo RO-01 en `spec.md`.
- `docs/brain/decisiones/`: no se identificó un ADR que nombre `oferta` ni `flujoDiagnostico`; el redactor lo confirma con Grep antes de citar.

## Tramos de la Spec (por el mapa)
- RF-46 · línea 295 · §6.4 · «`/empezar` no cambia» (1 línea)
- RF-42 · línea 281 · §6.3 · `POST /api/lead` acepta `oferta` opcional (1 línea)
- §6.4 · línea 290 · 15 líneas (contexto de la landing de venta y el flujo por pasos)

## Código (punteros, existen)
- `src/lib/embudo.ts` (`flujoDiagnostico`, línea 54; `conOferta`, línea 78)
- `src/components/funnel/Funnel.tsx` (llamadas en líneas 79, 95, 104, 111)
- `src/lib/embudo-oferta.test.ts` (línea 25)
- `src/lib/lead.test.ts` (línea 390)
- `src/lib/embudo.test.ts`
- `src/lib/lead.ts` (`OFERTAS`, `oferta` en el schema, línea 128)

## CLAUDE.md de carpeta que se cargarán
- Ninguno identificado en `src/lib/` ni `src/components/funnel/` para esta tarea (la búsqueda de `CLAUDE.md` por carpeta la hace el redactor y el constructor).

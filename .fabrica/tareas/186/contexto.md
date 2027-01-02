# Contexto · tarea 186 (solo punteros)

## Filas del INDICE (docs/brain/INDICE.md)
- Fila «Spec (única y normativa) y su mapa por líneas» → `docs/brain/spec-mapa.md` → `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`
- Fila «Oferta escritura (Spec §6)» → `docs/embudo-escritura/README.md`
- Fila «Supabase … y HubSpot» → skill `plataforma-datos`
- Fila «Automatización (n8n transporta …)» → skill `plataforma-automatizacion`
- Fila «Cola de salida (RF-44)» → `src/lib/proveedores/` y `src/lib/salidas.ts`
- Fila «Cuándo la app mueve el negocio del CRM (RF-51)» → Spec §6.5, `src/lib/calendly-webhook.ts`, `src/lib/salidas.ts`

## ADR y RO que aplican
- RO-05 (hubspot: alcances del token) → `docs/brain/reglas/hubspot.md`. No aplica: la tarea no cambia lo que se escribe en HubSpot.
- RO-04 (salida de negocio que no se deshace) → `docs/brain/reglas/salidas.md`. No aplica: no cambia la letra de RF-43 ni RF-51.
- RO-01 (al cambiar la Spec, qué más se revisa) → `docs/brain/reglas/spec.md`. No aplica: la Spec no cambia en esta tarea.
- ADR: `docs/brain/decisiones/` (no se abrió ninguno: la tarea no cambia una decisión).

## Tramos de la Spec (verificados, por el mapa)
- Línea 9 (cabecera, «Precisado en 0.4.0 · 1-ene-2027») → registro de la decisión de #186
- RF-42 → línea 323, 1 línea (supuesto 1)
- RF-43 → línea 324, 1 línea (supuesto 3, rol solo en Supabase)
- RF-44 → línea 325, 1 línea (salidas crm por la app; supuesto 5)
- RN-15 → línea 329, 1 línea («en la app»)
- RF-50 → línea 341, 1 línea (supuesto 4)
- RF-51 → línea 351 (§6.5), 1 línea (supuesto 2)

## CLAUDE.md de carpeta que se cargarán
- Ninguno distinto de `CLAUDE.md` raíz (leído).

# Contexto · tarea 173 (solo punteros)

## Filas del INDICE (docs/brain/INDICE.md)
- Spec (única y normativa) y su mapa → `docs/brain/spec-mapa.md` → `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`
- Oferta `escritura` (Spec §6) → `docs/embudo-escritura/README.md`
- Al tocar una salida de la cola que crea algo que no se deshace (negocio del CRM): RO-04 → `docs/brain/reglas/salidas.md`
- Al escribir un webhook que responde 502 y reintenta (qué va antes de qué): RO-06 → `docs/brain/reglas/salidas.md`
- Al usar un objeto de HubSpot nuevo (negocios): RO-05 → `docs/brain/reglas/hubspot.md` (no aplica aquí)
- Capa de servidor y `src/lib/` sin RO propia → skill `stack-app` §Pantalla y servidor y skill `plataforma-datos`
- Cola de salida (RF-44) y adaptadores → `src/lib/proveedores/` y `src/lib/salidas.ts`

## Decisiones y reglas que aplican
- Decisión de la Spec §6.1, línea 296: «Demo cancelada: el negocio vuelve a «Lead»» (fila de la tabla de §6.1)
- RO-04, RO-06 → `docs/brain/reglas/salidas.md`
- RO-05 → `docs/brain/reglas/hubspot.md` (no aplica)
- ADR: no hay ADR específico citado en el issue ni en la fila de INDICE

## Tramos de la Spec (por el mapa)
- §6.1 · línea 286, 16 líneas (fila de la decisión en la 296)
- RF-47 · línea 335, 1 línea (§6.4)
- RF-51 · línea 348, 1 línea (§6.5)
- RF-52 · línea 349, 1 línea (§6.5)
- RN-18 · línea 353, 1 línea (§6.5)

## Código de referencia (ruta comprobada)
- `src/lib/calendly-webhook.ts` (cancelación l. 300–341; reserva l. 292–297)
- `src/lib/salidas.ts` (`encolarMoverNegocio` l. 670–693)
- `src/lib/etapas.ts` (`etapaTrasCancelarDemo` l. 70–76)
- `src/lib/proveedores/crm.ts` (`ETIQUETA_ETAPA` l. 27–35)
- `src/lib/conversion.ts` (`encolarNegocio` l. 159–170, patrón de `mover_negocio`)

## CLAUDE.md de carpeta que se cargarán
- Ninguno detectado en `src/lib/` ni en `src/app/api/calendly/` (solo el raíz `CLAUDE.md`)

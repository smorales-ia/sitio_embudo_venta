# Contexto · tarea 125 (punteros, no copias)

## Filas del INDICE
- Oferta `escritura` (Spec §6): `docs/embudo-escritura/README.md`
- Firma HMAC compartida: `src/lib/firma.ts`
- Adaptadores y cola de salida: `src/lib/proveedores/` y `src/lib/salidas.ts` (regla: `docs/brain/reglas/salidas.md`, RO-04)
- Flujo de la oferta `escritura`: `src/lib/embudo.ts` y `src/lib/ofertas/escritura.ts`

## ADR y RO que aplican
- RO-04 · `docs/brain/reglas/salidas.md` · «Una salida que crea algo que no se deshace se cierra igual y deja rastro» (aplica si la conversión crea negocio o lead)
- Decisiones de la oferta: `docs/embudo-escritura/01-diseno-construccion.md` §9 y §10 (los cita el pedido)

## Tramos de la Spec (v0.4.0, `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`)
- §6.7 · línea 327 · 13 líneas (RF-54 en 333, RF-55 en 334, RN-21 en 338)
- §4 · RNF-07 en 215
- §6.8 · línea 340 · 10 líneas (Estado de RF-56 y RN-22: se corrige solo si se confirma)

## Piezas ya existentes que se reutilizan
- `src/lib/enlaces-saas.ts` (URL anónima) · `src/lib/email/token.ts` (`USOS_TOKEN`)
- `supabase/migrations/20261216120000_lead_por_email.sql` (función `lead_por_email`)
- `supabase/migrations/20261214120000_embudo_escritura.sql` (tabla `conversiones`)

## CLAUDE.md de carpeta que se cargarán
- Ninguno encontrado en `src/lib/` ni en `src/app/api/` (solo el raíz, ya leído)

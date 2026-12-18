# Construcción · tarea 79 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/proveedores/elegir.ts | M | `crearProveedorCrm` devuelve `null` si la herramienta es `hubspot` y `HUBSPOT_TOKEN` falta, está vacío o es solo espacios; JSDoc al día |
| src/lib/salidas.ts | M | Solo comentarios: documentar que `crm` también llega `null` cuando falta el token del CRM |

## Criterios → test que lo cubre
- C1 → src/lib/proveedores/elegir.test.ts › «C1 · con hubspot y sin token (falta, vacío o solo espacios) no hay adaptador y no se llama a fetch»
- C2 → src/lib/proveedores/elegir.test.ts › «C2 · con token presente sigue devolviendo el adaptador completo»
- C3 → src/lib/salidas.test.ts › «C3 · con el CRM sin token (adaptador null) la salida espera pendiente: ni un PATCH ni intentos de más»

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno en el comportamiento. Un matiz de documentación: el comentario que el prompt ubicaba en `OpcionesSalidas`
  está en realidad en `PendientesSalidasDeps` (línea 348 de `src/lib/salidas.ts`); se actualizó ahí, que es donde
  vive `crm: ProveedorCrm | null`. De yapa se ajustó el comentario de la rama `else if (!crm) continue;` (línea 305),
  que decía solo «CRM en `ninguno`».
- `src/lib/proveedores/hubspot-crm.ts` no se tocó: `crearProveedorCrmHubspot({ token: "" })` sigue existiendo y
  rechazando sin llamar a HubSpot (RF-43 · C8 de la tarea 66). Su test sigue en verde.

## Verificación
- `pnpm exec vitest run src/lib/proveedores src/lib/salidas.test.ts` → 4 archivos, 38 tests, todo verde.
- `pnpm typecheck` → salida 0.
- `pnpm exec vitest run src/lib/integracion-cerebro.test.ts src/lib/n8n-sin-negocio.test.ts` → 2 archivos, 25 tests,
  verde (el de integración hace `vi.stubEnv("HUBSPOT_TOKEN", "pat-123")`, así que el adaptador se sigue creando).
- `pnpm test` (suite completa) → 36 archivos, 405 tests, verde. `pnpm lint` → 0 errores (20 avisos previos, ninguno
  en los archivos tocados).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

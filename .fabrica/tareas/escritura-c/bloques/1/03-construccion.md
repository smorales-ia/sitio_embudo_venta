# Construcción · tarea escritura-c · bloque 1/6 (RF-51) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/salidas.ts` | M | Pendiente de rev-seguridad: `entregarNegocio` recibe también el `id` de la salida y, si el PATCH que guarda `crm_negocio_id` falla, además de `salidas_supabase_fallido` deja el log `{"evento":"crm_negocio_sin_guardar","id":…,"id_externo":…}` (solo ids: ni email, ni token, ni ningún valor de la carga). Así el negocio recién creado en el CRM se puede conciliar a mano aunque el lead haya quedado sin su id |

Lo construido en la vuelta 1 queda igual: `supabase/migrations/20261221120000_crm_negocio_id.sql` (A),
`docs/brain/migraciones-aplicadas.md` (M), `src/lib/proveedores/crm.ts` (M) y `src/lib/proveedores/hubspot-crm.ts` (M).
No se tocó ningún test del candado de `02-pruebas.md` (`src/lib/migracion-crm-negocio.test.ts`, `src/lib/salidas.test.ts`,
`src/lib/proveedores/hubspot-crm.test.ts`, `src/lib/integracion-cerebro.test.ts`), ni `src/lib/hubspot.ts`,
`src/lib/registroLead.ts`, `src/lib/calendly-webhook.ts`, `n8n/**` ni los límites de la cola.

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run src/lib/migracion-crm-negocio.test.ts src/lib/salidas.test.ts src/lib/proveedores/hubspot-crm.test.ts src/lib/integracion-cerebro.test.ts`
→ **4 archivos, 57 casos, todos verdes**. `pnpm test` completo: 37 archivos, 419 casos, verde.
`pnpm typecheck` sin errores · `pnpm lint` 0 errores (19 avisos previos, ninguno en el archivo tocado) ·
`node scripts/fabrica/alcance.mjs verificar escritura-c`: CE1, CE2 y CE3 CUMPLE (carril `sin-ui`) ·
`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/escritura-c/01-spec.md` sale 0 («sin plantillas»).

- C1 → `src/lib/migracion-crm-negocio.test.ts` › «RF-51 · C1 · la migración solo agrega crm_negocio_id y no cambia las anteriores»
- C2 → `src/lib/migracion-crm-negocio.test.ts` › «RF-51 · C2 · la migración entra al registro como pendiente»
- C3 → `src/lib/salidas.test.ts` › «RF-51 · C3 · la salida de negocio crea el negocio y guarda crm_negocio_id»
- C4 → `src/lib/salidas.test.ts` › «RF-51 · C4 · con el negocio ya creado la salida se cierra sin llamar al CRM»
- C5 → `src/lib/salidas.test.ts` › «RF-51 · C5 · la salida de mover_negocio mueve el negocio guardado»
- C6 → `src/lib/salidas.test.ts` › «RF-51 · C6 · mover sin negocio suma un intento y no bloquea la pasada»
- C7 → `src/lib/salidas.test.ts` › «RF-51 · C7 · encolarMoverNegocio es idempotente por clave»
- C8 → `src/lib/salidas.test.ts` › «RF-51 · C8 · calificado no encola un movimiento»
- C9 → `src/lib/proveedores/hubspot-crm.test.ts` › «RF-51 · C9 · asocia el negocio al contacto por email»
- C10 → `src/lib/proveedores/hubspot-crm.test.ts` › «RF-51 · C10 · sin el pipeline lanza CrmSinPipeline» y «… sin la etapa pedida …»; `src/lib/salidas.test.ts` › «RF-51 · C10 · sin el pipeline la salida espera pendiente sin gastar intentos»
- C11 → `src/lib/integracion-cerebro.test.ts` › «C13 · una salida de negocio con el CRM sin pipeline espera pendiente»

Guardias que siguen verdes sin excepciones nuevas: `src/lib/n8n-sin-negocio.test.ts` (C7 a C10). `src/lib/salidas.ts`
importa solo la **interfaz** `@/lib/proveedores/crm` (`CrmSinPipeline`, `ETAPAS_VENTA`, `ETIQUETA_ETAPA`), nunca un
adaptador ni `api.hubapi.com`.

## Pendientes del aprobador (vuelta 2)
- **[rev-seguridad] `src/lib/salidas.ts:346` — rastro del id del negocio cuando Supabase no lo guardó:** atendido tal
  cual se pidió. `entregarNegocio` recibe ahora `id` (el de la salida) en su objeto y la llamada de `pasadaCrm` se lo
  pasa; en la rama `if (!guardado.ok)` se mantiene `supabaseFallido(...)` y se agrega
  `logger.error(JSON.stringify({ evento: "crm_negocio_sin_guardar", id: salida.id, id_externo: idExterno }))`.
  Verificación pedida: `grep -n crm_negocio_sin_guardar src/lib/salidas.ts` → línea 349; `pnpm test` verde
  (37 archivos, 419 casos); ningún test tocado.

## Desvíos
- **Ninguno.** El único cambio de la vuelta es el log pedido. Los tres desvíos de implementación anotados en la vuelta 1
  siguen vigentes y sin cambios (la salida se cierra `hecha` con el `id_externo` aunque el PATCH falle, para no crear un
  segundo negocio en el portal de producción; `crearNegocio` exige email; `encolarMoverNegocio` con `calificado`
  devuelve `attempts: 0` sin llamar a Supabase).
- Notas para el PR (fuera del alcance SÍ, ya descartadas por el aprobador): el respaldo que lee `salidas.id_externo`
  para recuperar el id del negocio, el `refine` que cerraría `calificado` en `cargaEtapaSchema`, el gasto de intentos de
  `mover_negocio` sin negocio (criterio C6) y P1/P2 de la spec.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

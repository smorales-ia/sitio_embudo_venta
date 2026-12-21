# Construcción · tarea escritura-c · bloque 1/6 (RF-51) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `supabase/migrations/20261221120000_crm_negocio_id.sql` | A | C1: `alter table public.leads add column if not exists crm_negocio_id text` y su `comment`. Solo agrega; no toca datos ni ninguna columna anterior. La columna no está en la condición del trigger `leads_crm_cambio`, así que guardar el id **no** encola otra salida al CRM (se dice en el encabezado del archivo) |
| `docs/brain/migraciones-aplicadas.md` | M | C2: fila `\| \`supabase/migrations/20261221120000_crm_negocio_id.sql\` \| pendiente \| — \|` (RO-02). La aplica el responsable en el Supabase iapro de PRODUCCIÓN |
| `src/lib/proveedores/crm.ts` | M | C10: clase `CrmSinPipeline extends Error` (con `name`), para que la cola distinga «el responsable todavía no creó el pipeline o la etapa» de «la entrega falló». No cambia la interfaz `ProveedorCrm` ni `ETIQUETA_ETAPA` |
| `src/lib/proveedores/hubspot-crm.ts` | M | C9: `crearNegocio` lee el id del contacto por el email del lead (`idContactoPorEmail`, extraído de `upsertContacto`, que lo reutiliza sin cambiar su comportamiento) y manda `associations` con `associationTypeId: 3` en la misma llamada que crea el negocio. C10: el pipeline ausente y la etapa ausente lanzan `CrmSinPipeline` en vez de `Error` (una etapa sin etiqueta, `calificado`, sigue siendo `Error` normal) |
| `src/lib/salidas.ts` | M | C3 a C8: la lectura de la pasada `crm` pasa a `tipo=in.(upsert_contacto,negocio,mover_negocio)` y suma `lead_id`, `carga` y la columna `crm_negocio_id` del lead; `entregarNegocio` crea o mueve el negocio con el `ProveedorCrm` inyectado; `encolarMoverNegocio` encola el movimiento con clave recalculable y nada con `calificado` |

No se tocó ningún test (candado de `02-pruebas.md`): `src/lib/migracion-crm-negocio.test.ts`, `src/lib/salidas.test.ts`,
`src/lib/proveedores/hubspot-crm.test.ts` ni `src/lib/integracion-cerebro.test.ts`.
Tampoco `src/lib/hubspot.ts`, `src/lib/registroLead.ts`, `src/lib/calendly-webhook.ts`, `n8n/**` ni los límites de la cola.

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run src/lib/migracion-crm-negocio.test.ts src/lib/salidas.test.ts src/lib/proveedores/hubspot-crm.test.ts src/lib/integracion-cerebro.test.ts`
→ **4 archivos, 57 casos, todos verdes** (antes: 13 rojos). `pnpm test` completo: 37 archivos, 419 casos, verde.
`pnpm typecheck` sin errores · `pnpm lint` 0 errores (19 avisos previos, ninguno en los archivos tocados) ·
`pnpm spec:check` 0 errores · `node scripts/fabrica/alcance.mjs verificar escritura-c`: CE1, CE2 y CE3 CUMPLE ·
`node scripts/fabrica/base-vigente.mjs revisar --spec …` sale 0 («sin plantillas»).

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

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: vuelta 1.

## Desvíos
- **Ninguno de alcance.** Tres decisiones de implementación que la spec no fija y conviene mirar:
  1. **Si el PATCH que guarda `crm_negocio_id` falla** (Supabase no responde) la salida igual se cierra `hecha` con el
     `id_externo` del negocio y queda el log `salidas_supabase_fallido`. Se eligió así porque la alternativa —dejarla
     pendiente— haría que la pasada siguiente creara un **segundo** negocio en el portal de producción, que no se borra
     solo (§6 de la spec). El id no se pierde: queda en `salidas.id_externo`.
  2. **`crearNegocio` exige email** en la fila del lead («El lead no trae email: no se crea el negocio»), porque el
     contacto se busca por email (C9). Es la misma regla que ya tenía `upsertContacto`.
  3. **`encolarMoverNegocio` con `calificado`** devuelve `{ ok: true, status: 200, attempts: 0 }`: `attempts: 0` dice
     que no se llamó a Supabase. No lanza y no encola nada (C8).
- Una carga de `negocio`/`mover_negocio` sin etapa válida suma un intento con «La salida no trae una etapa de venta»
  (la spec no nombra ese caso; sin eso la fila quedaría girando sin cierre). El log nunca trae el valor, solo el evento.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. Los 13 casos nuevos describen exactamente lo que piden C1..C11 y pasaron sin tocar una línea de test.

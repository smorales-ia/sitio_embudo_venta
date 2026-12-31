# Construcción · tarea 173 · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno de código en esta vuelta) | — | Los pendientes de la vuelta 1 eran de spec (§4) y de pruebas (las dos de integración), y ya los atendieron el redactor (94a155c) y el probador (7a83724). El código de add6341 cumple §3 SÍ, C1 y C6 sin cambios, como dijo el aprobador. No toqué ningún test del candado |

Lo de la vuelta 1 sigue igual: `src/lib/calendly-webhook.ts` (M) y `src/lib/salidas.ts` (M), descritos en el commit add6341.
No se tocó `src/lib/proveedores/crm.ts`, `hubspot-crm.ts`, `hubspot.ts`, `conversion.ts`, `crm-etapas.ts`, `avisos.ts`,
`src/app/api/calendly/route.ts`, `n8n/` ni `supabase/migrations/` (§3 NO).

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run src/lib/calendly-webhook.test.ts src/lib/salidas.test.ts src/lib/proveedores/hubspot-crm.test.ts src/lib/integracion-escritura.test.ts src/lib/integracion-seguimiento.test.ts` → **5 archivos, 110 pasados, 0 fallidos**.
- C1 a C7 y C12 → `calendly-webhook.test.ts` › «#173 · C1» … «#173 · C7», «#173 · C12» (verdes)
- C8, C9 → `salidas.test.ts` › «#173 · C8», «#173 · C9» (verdes; «RF-51 · C7» sigue verde)
- C10 → `proveedores/hubspot-crm.test.ts` › «#173 · C10» (verde)
- C11 → `git diff --stat origin/dev...HEAD -- src/lib/proveedores/crm.ts src/lib/proveedores/hubspot-crm.ts src/lib/hubspot.ts supabase/migrations ':(exclude).fabrica'` → salida vacía
- C13 → `integracion-escritura.test.ts` «C7», «C8», «C10», «C11», «C12» (verdes)
- C14 → `integracion-seguimiento.test.ts` › «INT-1 · C1» (verde; «INT-1 · C4», una sola creación del negocio, verde)

Además: `pnpm exec vitest run` (suite completa) → **62 archivos, 765 pasados, 0 fallidos** · `pnpm typecheck` sin
errores · `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/173/01-spec.md` → «SIN PLANTILLAS»,
salida 0 · `node scripts/fabrica/alcance.mjs verificar 173` → CE1, CE2 y CE3 OK, carril `sin-ui`, «Criterios estándar: CUMPLE».

## Pendientes del aprobador (vuelta 1)
1. **[gate] sumar las dos pruebas de integración a §4:** las dos rutas ya están en §4 de `01-spec.md` con la acción
   «modificar (solo ajustar cuentas a S2 y C6)» (94a155c). `alcance.mjs verificar 173` → «CE1 OK · 23 archivos».
2. **[probador-rojo] `integracion-escritura.test.ts` C7, C8, C10, C11 (C12):** ajustado por el probador (7a83724), con
   las claves exactas `mover_negocio:<lead>:demo_agendada:<INV1|INV2>` y `mover_negocio:<lead>:lead:<INV2>`. Revisé el
   diff: las aserciones de `negocio:<lead>`, avisos y correos no cambian. Archivo en verde con el código de add6341.
3. **[probador-rojo] `integracion-seguimiento.test.ts` INT-1 · C1:** ajustado por el probador (7a83724): la clave en su
   posición de `clavesDeLaTanda()` y `moverNegocio.mock.calls` igual a `[["9001", "demo_agendada"]]`. Verde, y `pnpm test`
   completo en verde.
4. **[gate] vuelta 2 con revisores:** no es del constructor; con la suite en verde, el gate de la etapa 4 puede salir
   verde y entonces corren `revisor-seguridad` y `revisor-codigo` (carril `sin-ui`).

## Desvíos
- Ninguno. En esta vuelta no hizo falta cambiar código: el gate rojo de la vuelta 1 venía de pruebas que fijaban el
  comportamiento de antes de #173, no del código.

## Tests que creo mal
- Ninguno.

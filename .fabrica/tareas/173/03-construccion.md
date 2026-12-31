# Construcción · tarea 173 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/calendly-webhook.ts` | M | `cancelacionEnSupabase`: tras hallar la demo de `escritura` (no reprogramada) lee la etapa del lead con `GET leads?id=eq.<id>&select=etapa_venta` (sin email en la URL, S4); si falla o no se puede leer → `cita_supabase_fallida` `paso: lead` y no toca nada (C4). Con `etapaTrasCancelarDemo(actual)` (RN-18) decide; fuera de `demo_agendada` no encola ni parchea (C2). En `demo_agendada` encola `mover_negocio` a `lead` con la cita **antes** del `PATCH` (RO-06, C1); si la cola falla → `paso: negocio` y la etapa no se toca (C3). `reservaEnSupabase`: después de la salida `negocio` (sin cambios) encola `mover_negocio` a `demo_agendada` con la cita (C6); si falla → `paso: negocio` y 202 (C7). Import de `encolarMoverNegocio` y un schema zod para la lectura de la etapa |
| `src/lib/salidas.ts` | M | `encolarMoverNegocio` acepta `cita?: string`; con ella la clave es `mover_negocio:<lead>:<etapa>:<cita>`, sin ella la de siempre (C8; `conversion.ts` no cambia) |

No se tocó `src/lib/proveedores/crm.ts`, `hubspot-crm.ts`, `hubspot.ts`, `conversion.ts`, `crm-etapas.ts`, `avisos.ts`,
`src/app/api/calendly/route.ts`, `n8n/` ni `supabase/migrations/` (§3 NO).

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run src/lib/calendly-webhook.test.ts src/lib/salidas.test.ts src/lib/proveedores/hubspot-crm.test.ts` → **88 pasados, 0 fallidos**.
- C1 → `calendly-webhook.test.ts` › «#173 · C1 · la cancelación encola el negocio a Lead antes de la etapa» (verde)
- C2 → «#173 · C2 · fuera de demo agendada la cancelación no mueve el negocio» (verde)
- C3 → «#173 · C3 · si la cola falla la etapa no se toca y Calendly recibe 202» (verde)
- C4 → «#173 · C4 · sin la etapa del lead no se encola ni se cambia nada» (verde)
- C5 → «#173 · C5 · reprogramación, Diagnóstico o cita desconocida no mueven el negocio» (verde)
- C6 → «#173 · C6 · reagendar encola el negocio de vuelta a Demo agendada» (verde)
- C7 → «#173 · C7 · si falla encolar el movimiento de la reserva Calendly recibe 202» (verde)
- C8 → `salidas.test.ts` › «#173 · C8 · la clave del movimiento lleva la cita y cada ciclo cuenta» (verde; «RF-51 · C7» sigue verde)
- C9 → `salidas.test.ts` › «#173 · C9 · mover_negocio a lead mueve el negocio guardado» (verde, regresión)
- C10 → `proveedores/hubspot-crm.test.ts` › «#173 · C10 · mueve el negocio a la etapa de etiqueta Lead» (verde, regresión)
- C11 → `git diff --stat origin/dev...HEAD -- src/lib/proveedores/crm.ts src/lib/proveedores/hubspot-crm.ts src/lib/hubspot.ts supabase/migrations ':(exclude).fabrica'` → salida vacía (también vacía en el árbol de trabajo)
- C12 → «#173 · C12 · cancelar, reagendar y cancelar de nuevo mueven el negocio cada vez» (verde)
- Las cuatro ajustadas por el probador («RF-47 · C5, C8, C9, C10») quedan en verde.

Además: `pnpm typecheck` 0 errores · `eslint` de los dos archivos limpio · `base-vigente.mjs revisar` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno en el código: lo construido es exactamente §3 SÍ.
- **Aviso FA-128 (el gate de la etapa 4 va a salir rojo por esto):** la suite completa (`pnpm exec vitest run`) da
  **6 fallos en 2 archivos que no están en §4**, ambos por el comportamiento que la spec pide a propósito (S2: cada
  reserva encola además un `mover_negocio` a `demo_agendada`; la cancelación encola uno a `lead`):
  - `src/lib/integracion-escritura.test.ts` (INT-1 de la tanda B): C7 l. 513 (espera 3 salidas tras la reserva, hay 4
    con `mover_negocio:<L>:demo_agendada:<INV1>`), C8 (3 → 4), C10 l. 608 (5 → 7), C11 l. 629 (6 → 9; la etapa sí
    queda `calificado`, l. 627 pasa) y C12 l. 647, que falla en cascada porque `finC11` queda en 0 al caer C11.
  - `src/lib/integracion-seguimiento.test.ts` (INT-1 · C1) l. 570–572: espera las claves `[se-e1, negocio, se-e4]`,
    ninguna salida `mover_negocio` y `moverNegocio` sin llamar; ahora aparece `mover_negocio:<L>:demo_agendada:<INV1>`
    y la pasada lo entrega (rama `tipo !== "upsert_contacto"` de `salidas.ts` l. 513–525).
  No los toqué: están fuera de §4 (CE1) y fuera del candado de esta tarea. Propuesta: que la spec sume esas dos rutas
  a §4 y la etapa 2 (o la vuelta 2) ajuste esas cuentas, igual que se hizo con «RF-47 · C5/C8/C9/C10».

## Tests que creo mal (no los toqué: decide el aprobador)
- `src/lib/integracion-escritura.test.ts` › C7, C8, C10, C11 (y C12 en cascada) · fijan el número exacto de salidas
  de antes de #173 · sumar la salida `mover_negocio` de cada reserva (con la cita) y la de la cancelación a `lead`.
- `src/lib/integracion-seguimiento.test.ts` › «INT-1 · C1» l. 570–572 · afirma que la reserva no encola ni entrega
  ningún `mover_negocio`, lo que contradice S2 y C6 · agregar `mover_negocio:<LEAD>:demo_agendada:<INV1>` a las claves
  esperadas y aceptar la llamada redundante a `moverNegocio("9001", "demo_agendada")` (S2).

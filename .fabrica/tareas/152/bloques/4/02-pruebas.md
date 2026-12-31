# Pruebas · tarea 152 · bloque 4/4 · INT-1 (integración de la tanda B)

## Criterio → test
Los casos C1 a C11 están en `src/lib/integracion-asistencia.test.ts`. La integración une piezas ya construidas, así que
**solo C7 está en rojo** (es la única unión que falta). Los otros diez ya pasan con el código de los bloques 1 a 3.

| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C1 | integracion-asistencia | `INT-1 · C1 · desde la reserva hasta el fin de la cita no sale nada` | pasa |
| C2 | integracion-asistencia | `INT-1 · C2 · el aviso sale una vez por cita, armado para Brevo y sin baja` | pasa |
| C3 | integracion-asistencia | `INT-1 · C3 · del botón del aviso a la pantalla de resultado` | pasa |
| C4 | integracion-asistencia | `INT-1 · C4 · asistió: un resumen y pasa a s3` | pasa |
| C5 | integracion-asistencia | `INT-1 · C5 · no llegó: dos correos y pasa a s3` | pasa |
| C6 | integracion-asistencia | `INT-1 · C6 · sin clic no sale nada y a los 15 días pasa a s3` | pasa |
| C7 | integracion-asistencia | `INT-1 · C7 · quien reagenda se marca de nuevo y recibe S2 de su cita nueva` | `expected '/cita/asistencia?resultado=ya_marcada' to be '/cita/asistencia?resultado=asistio'` |
| C8 | integracion-asistencia | `INT-1 · C8 · los correos de S2 salen armados para Brevo, con baja y UTM` | pasa |
| C9 | integracion-asistencia | `INT-1 · C9 · el botón de reagendar lleva a la agenda de quien no llegó` | pasa |
| C10 | integracion-asistencia | `INT-1 · C10 · cada token abre solo su puerta y el GET no escribe` | pasa |
| C11 | integracion-asistencia | `INT-1 · C11 · con Supabase caído nada se marca ni se duplica y Sergio puede reintentar` | pasa |
| C12 | integracion-campana | `INT-1 · C5 · seis semanas de pasadas…` | pasa (ver «Desvío») |

## Comando y resumen
`pnpm exec vitest run src/lib/integracion-asistencia.test.ts src/lib/integracion-campana.test.ts` → **1 fallido, 21
pasados** (22). El fallido es C7. `pnpm typecheck` → sin errores. `pnpm exec eslint` de los dos archivos → sin avisos.

C7 puede quedar en verde: con un prototipo de la marca por reunión aplicado solo en memoria (configuración de vitest en
el directorio temporal, sin tocar el repo) pasaron los 11 casos.

## Desvío de la spec (C12 y §3 NO) · requiere decisión del aprobador
C12 dice que en `integracion-campana.test.ts` solo cambian líneas que contienen `FELIPE`. **Así no se puede cumplir.**
El Supabase en memoria de ese archivo trataba los filtros de un incrustado (`citas.estado=in.(…)`,
`correo_eventos.tipo=eq.enviado`, que S2 sí manda) como columnas de `leads`: la lectura de S2 volvía vacía y Felipe
quedaba `s2`/`agendo` para siempre. Medido: con solo la aserción nueva, `Received: correo_estado "agendo",
correo_secuencia "s2"`.

Se cambió **una línea más**, la de `cumple()` (se saltan las columnas con punto; la app vuelve a filtrar igual). No
relaja ninguna aserción y los 11 casos de ese archivo pasan. El `git diff` de C12 muestra por eso un par `-`/`+` sin
`FELIPE`. El auditor solo lee la spec: conviene que `redactor-spec` corrija C12 en `01-spec-INT-1.md` (admitir esa
línea del modelo) antes de la auditoría. No se disfrazó la línea para que pasara la búsqueda.

## Para el constructor
- Solo falta la condición de «ya marcada» en `manejarAsistencia` (`src/lib/correos/asistencia.ts`), como dice §3 SÍ.
- El modelo compara `eq.` de fechas por instante, y `asistio_en=eq.<valor>` acepta el valor codificado o no.
- `src/lib/correos/asistencia.test.ts` (bloque 2) · C11 lee un lead sin `asistio_aviso_en`: debe seguir en
  `ya_marcada` con un solo `PATCH`.

## Cn sin test
- C13 · son dos comandos (`pnpm vitest run …` y `git diff --name-only …`), los de la spec: miden la suite y el diff de
  la rama, no un comportamiento.

## Candado (el constructor no puede editarlos)
- src/lib/integracion-asistencia.test.ts (nuevo)
- src/lib/integracion-campana.test.ts (aserción de Felipe en C5 y una línea de `cumple()`)

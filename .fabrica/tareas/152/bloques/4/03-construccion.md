# Construcción · tarea 152 · bloque 4/4 (INT-1) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/correos/asistencia.ts | M | Solo la condición de «ya marcada» de `manejarAsistencia` (INT-1 §3 SÍ): la marca es por reunión. Cuando el `PATCH` condicionado a `asistio=is.null` no cambia ninguna fila, la lectura del lead pide ahora `id,asistio_en,asistio_aviso_en`. Si `asistio_aviso_en` es posterior a `asistio_en`, la marca leída es de una reunión anterior, así que se hace un segundo `PATCH` condicionado a `asistio_en=eq.<valor leído>` (codificado) con `return=representation`. Si cambia una fila → `marcada`; si no cambia ninguna (otro clic se adelantó) → `ya_marcada`; si falla → 502, igual que el primero. En cualquier otro caso → `ya_marcada`, como antes. La regla quedó en la función pura exportada `marcaDeReunionAnterior(fila)`. |

Los tests de la tanda no se tocaron: `src/lib/integracion-asistencia.test.ts` y `src/lib/integracion-campana.test.ts`, que están en el candado.

## Criterios → test que lo cubre
Todos en verde en local con `pnpm exec vitest run src/lib/integracion-asistencia.test.ts src/lib/integracion-campana.test.ts src/lib/correos` → 8 archivos, 138 tests pasados.
- C1 → `src/lib/integracion-asistencia.test.ts` › «INT-1 · C1 · desde la reserva hasta el fin de la cita no sale nada»
- C2 → › «INT-1 · C2 · el aviso sale una vez por cita, armado para Brevo y sin baja»
- C3 → › «INT-1 · C3 · del botón del aviso a la pantalla de resultado» (el segundo clic de Ana sigue `ya_marcada`: su `asistio_aviso_en` 14:00Z no es posterior a su `asistio_en` 14:20Z)
- C4 → › «INT-1 · C4 · asistió: un resumen y pasa a s3»
- C5 → › «INT-1 · C5 · no llegó: dos correos y pasa a s3»
- C6 → › «INT-1 · C6 · sin clic no sale nada y a los 15 días pasa a s3»
- C7 → › «INT-1 · C7 · quien reagenda se marca de nuevo y recibe S2 de su cita nueva». Era el único en rojo y quedó en verde con este cambio. El clic de T7 sigue `ya_marcada`, porque el aviso de D1 salió antes de la marca. El del 4 de enero marca, porque el aviso de D2 es posterior. Cada `PATCH` lleva `asistio=is.null` o `asistio_en=eq.`.
- C8 → › «INT-1 · C8 · los correos de S2 salen armados para Brevo, con baja y UTM»
- C9 → › «INT-1 · C9 · el botón de reagendar lleva a la agenda de quien no llegó»
- C10 → › «INT-1 · C10 · cada token abre solo su puerta y el GET no escribe»
- C11 → › «INT-1 · C11 · con Supabase caído nada se marca ni se duplica y Sergio puede reintentar»
- C12 → `src/lib/integracion-campana.test.ts` › «INT-1 · C5 · seis semanas de pasadas…» en verde. El `git diff` trae un par `-`/`+` sin `FELIPE`, la línea de `cumple()`: es el desvío que ya declaró el probador (ver «Desvíos»).
- C13 → los dos comandos exactos de la spec:
  - el `pnpm vitest run …` dio 27 archivos y 367 tests pasados, sin ningún `failed`;
  - el `git diff --name-only origin/dev...HEAD -- 'n8n' … ':(exclude).fabrica'` no imprimió nada.
- Bloque 2 sin cambios de comportamiento: `src/lib/correos/asistencia.test.ts` › «C11 · dos clics dejan una sola marca» sigue en `ya_marcada` con un solo `PATCH`, porque su lectura no trae `asistio_aviso_en`. «C12 · 401…» sigue en 404 sin lead.

Otros resultados:
- `pnpm typecheck` sin errores.
- `pnpm exec eslint src/lib/correos/asistencia.ts` sin avisos.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/152/01-spec.md` salió 0 («SIN PLANTILLAS»).
- `node scripts/fabrica/alcance.mjs verificar 152` dio CE1, CE2 y CE3 OK.

## Pendientes del aprobador (vuelta 2 o 3)
- Ninguno: es la vuelta 1 del bloque 4.

## Desvíos
- Ninguno en el código: el cambio es exactamente el de §3 SÍ y no toca el `calendly-webhook`, la pasada del aviso ni S2.
- C12: el desvío viene de la etapa 2, no de esta. El probador cambió en `src/lib/integracion-campana.test.ts` una línea del modelo en memoria sin `FELIPE`, la de `cumple()`, que ahora salta los filtros de un incrustado. Sin ese cambio la aserción nueva de Felipe no puede pasar. Como el auditor solo lee la spec, conviene que `redactor-spec` ajuste C12 para admitir esa línea (`02-pruebas.md` §Desvío). Esto lo decide el aprobador.

## Notas fuera del alcance (FA-128)
- No agregué un test unitario propio para `marcaDeReunionAnterior` ni para el caso de dos clics simultáneos sobre una marca vieja (el segundo `PATCH` no cambia ninguna fila y responde `ya_marcada`). Habría sido un archivo nuevo fuera de §4 y rompería CE1. Hoy lo cubren C7, que hace la reunión nueva de punta a punta y revisa la condición de cada `PATCH`, y C11 del bloque 2. Si el aprobador lo quiere, va en `src/lib/correos/asistencia.test.ts`, que es del candado del bloque 2, o en un archivo nuevo sumado a §4.
- Reparación pendiente del bloque 3 (FA-187, `tanda.md`): el webhook de Brevo no reconoce `s2-e<n>` (`secuencia-escritura.ts`). Este bloque no la toca: C13 prohíbe cambiar ese archivo.
- INT-1 · P1 sigue abierta: un clic tardío en el aviso de una reunión anterior, hecho después de que salió el aviso de la nueva, marca la nueva. Es el supuesto S2 de la spec.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

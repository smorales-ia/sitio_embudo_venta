# Construcción · tarea 151 · bloque 2/4 (RF-62 · RN-24) · vuelta 3
Estado: LISTA

## Archivos (esta vuelta)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/correos/secuencia-escritura.ts | M | Cuarta rama de `leQuedaSe` en `urlLeads`: suma `correo_paso.gte.${TOTAL_CORREOS_SE + 1}` dentro del `or` (queda `and(correo_secuencia.neq.se,or(correo_secuencia.neq.s3,correo_estado.is.null,correo_estado.neq.terminado,correo_paso.gte.6))`). Quien terminó la S1 (paso 7) y pasó a `s3`/`terminado` vuelve a entrar a la página de SE; solo queda fuera el paso exacto con que SE termina (5). Comentarios del JSDoc de `urlLeads` y de la línea de `leQuedaSe` ajustados a lo que hace el filtro |

Los demás archivos del bloque (vueltas 1 y 2: `segmentos.ts`, `salidas.ts`, la migración) siguen igual.

## Pendientes del aprobador → cómo se atendieron
1. **[rev-codigo] la lectura de SE deja fuera a quien terminó la S1 y pasó a `s3`.** Arreglo literal del pendiente:
   la cuarta rama excluye solo `s3`/`terminado` con paso < 6, es decir, con el paso con que SE termina. La S1 termina
   siempre en paso 7 (`TOTAL_CORREOS_S1`), así que su fila `s3`/`terminado`/7 calza con `correo_paso.gte.6`.
   Comprobado: el caso nuevo de la etapa 2 en verde; «RF-62 · C6 · quien terminó SE completa y volvió a s3 no recibe
   otra vez se-e4» sigue en verde (la lectura no admite `s3`/`terminado`/5); RF-61 · C26/C27 y RF-62 · C7 en verde;
   suite completa en verde, incluidas `integracion-seguimiento.test.ts` e `integracion-conversion.test.ts`.
2. **[probador-rojo] caso nuevo.** Lo escribió la etapa 2 (`secuencia-escritura.test.ts:371`). Ahora pasa.

## Criterios → test
- RF-61 · C27 (caso nuevo «quien terminó la S1 y pasó a s3 sigue recibiendo se-e4 al llegar a demo_hecha»), RF-62 · C6
  (vuelta 2) y C7, RF-61 · C26 → `src/lib/correos/secuencia-escritura.test.ts`, en verde.
- RF-62 · C1 a C6 y C8 a C19, RN-24 · C1 a C19 → `src/lib/correos/segmentos.test.ts`, en verde.
- `pnpm exec vitest run src/lib/correos/secuencia-escritura.test.ts src/lib/correos/segmentos.test.ts` → 2 archivos, 69 pruebas en verde.
- Suite completa: `pnpm exec vitest run` → 57 archivos, 682 pruebas en verde.
- `pnpm typecheck` sin errores. `eslint` del archivo: 0 errores y 1 aviso que ya existía (`_ahora` de `transicionSe`).
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/151/01-spec.md` → 0 (SIN PLANTILLAS).
  `alcance.mjs verificar 151` → CE1 a CE3 CUMPLE.

## Desvíos
- Ninguno en esta vuelta.

## Deuda que no atendí (queda en «Pendientes» del PR)
- **Hueco de la lectura con paso 5 de S1** (aprobador · baja): un lead `s3`/`terminado` con paso exactamente 5 que
  viene de la S1 (no de SE) sigue sin entrar a la página de SE. Cerrarlo pide un filtro sobre `lead_eventos` que los
  Supabase en memoria congelados no entienden, o una columna nueva en `leads`; las dos cambian el alcance (FA-128).
- **`terminoSeCompleta` exige `terminado`** (rev-codigo · baja): no lo cambié. Quitar la condición cerraría el camino
  SE → s3 → s2/agendo → escritura, pero abriría otro igual de raro: quien estuvo en SE al principio, pasó a la S1 y
  llegó a paso 5 o más se quedaría sin se-e4 y se-e5. Es una decisión de comportamiento sin criterio en la spec.
- Siguen sin atender las bajas de `segmentos.ts` (PATCH condicionado al estado leído, que cambia la URL fijada por
  `segmentos.test.ts`; log del tope de páginas; `z.uuid()`).

## Notas para quien aplique la migración (RO-02 · sigue `pendiente` en `docs/brain/migraciones-aplicadas.md`)
- Sin cambios respecto de la vuelta 2: `20261230120000_campana_segmentos.sql` va **antes** de desplegar este código,
  también por SE (la lectura pide `lead_eventos.correo_secuencia`; sin la migración, la pasada de SE termina en
  `secuencia_supabase_fallido`).

## Notas fuera de alcance (FA-128)
- Siguen las de las vueltas 1 y 2: el texto de RN-24 en la Spec lo ajusta la sesión local al cerrar la tanda (Respuesta INT-1 · P2).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

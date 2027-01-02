# Construcción · tarea 162 · bloque 1/6 (RF-67, RF-68) · vuelta 3
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| replica/etapas.mjs | M | pendiente 1 · la condición que nombra el paso fallido pasa a `(pasoFallido && pasoFallido.error === lanzado ? pasoFallido.paso : undefined) ?? enCurso ?? "correr"`: sin paso fallido ya no se lee `pasoFallido.paso`, así una etapa que lanza `undefined` no rompe `correrCadena` |

Los demás archivos del bloque (`runner.mjs`, `package.json`, `Dockerfile`, `topes.mjs`, `resultado.mjs`, `evidencia.mjs`) no cambian respecto de la vuelta 2.

## Criterios → test que lo cubre
Verde en local con `node --test replica/runner.test.mjs replica/etapas.test.mjs` (36 de 36).

- RF-67 · C1..C18 → `replica/runner.test.mjs` › «C1 · …» a «C18 · …» (los 18 en verde)
- RF-67 · C19 → `pnpm exec eslint replica/runner.mjs replica/etapas.mjs`: código 0 (el `pnpm lint` completo es del gate)
- RF-67 · C20 → `replica/runner.test.mjs` no cambió (sigue sin `railway.app`, `supabase.co` ni `iapro.cl`)
- RF-68 · C1..C18 → `replica/etapas.test.mjs` › «C1 · …» a «C18 · …» (los 18 en verde)
- `pnpm typecheck`: código 0.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/162/01-spec.md`: 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2 o 3)
- [rev-codigo] `replica/etapas.mjs:173` (TypeError con `throw undefined` sin paso fallido) → atendido con el cambio
  exacto del pendiente. Verificado con un script desechable en el scratchpad (fuera del repo), que llama a
  `correrCadena` y no lanza:
  - módulo `{ pasos: ["a"], correr: async () => { throw undefined; } }` → `resultado === "NO CORRIÓ"`, `paso === "correr"`,
    causa «la etapa uno se detuvo en el paso correr: undefined»;
  - lo mismo con `correr: () => Promise.reject()` sin motivo;
  - caso de la vuelta 2 (pasos `["a","b"]`, «a» se atrapa, «b» lanza) → `paso === "b"`, causa «… paso b: falla b», igual que antes;
  - caso extra: un paso que lanza `undefined` y la etapa lo deja salir → se nombra ese paso («a»), porque ahí sí hubo paso fallido.

## Desvíos
- Ninguno.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas para los bloques siguientes (FA-128)
- Los hallazgos `baja` de los revisores (comentario de `cargadorConCota` más amplio de lo que cierra, respaldo de `salir`
  en `terminar()`, `realpathSync` en `comoPrograma`, patrón `NOMBRE` y `mensaje()` repetidos, pestaña viva tras el corte,
  `production` en `AMBIENTES`, URL de Supabase sin barrera, causa cruda sin limpiar) no estaban en los pendientes y
  quedan sin tocar; la spec los difiere a RF-73, RF-74 e INT-1.
- Sigue en pie: `pnpm test` no corre `replica/*.test.mjs` hasta que el bloque 5 agregue `replica:check`, y el
  `Dockerfile` no se construye en el gate.

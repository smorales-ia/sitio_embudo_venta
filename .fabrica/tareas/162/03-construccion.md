# Construcción · tarea 162 · bloque 1/6 (RF-67, RF-68) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| replica/runner.mjs | M | pendiente 1 · `cargadorConCota` pasa a la etapa un contexto envuelto con la bandera `cortada`, que se enciende cuando `conTope` rechaza; desde ahí `paso` y `antesDeEscribir` lanzan «la etapa <nombre> ya se cortó» sin ejecutar `fn` ni encender la marca. Las demás claves del contexto (y la pestaña) son las mismas |
| replica/etapas.mjs | M | pendiente 2 · `pasoFallido` guarda el último paso que falló (`=` en vez de `??=`) y solo se nombra si su error es el mismo que salió de la etapa; si no, `enCurso` y después `correr` |

Los demás archivos del bloque (`package.json`, `Dockerfile`, `topes.mjs`, `resultado.mjs`, `evidencia.mjs`) no cambian respecto de la vuelta 1.

## Criterios → test que lo cubre
Verde en local con `node --test replica/runner.test.mjs replica/etapas.test.mjs` (36 de 36, Node 22.24.0).

- RF-67 · C1..C18 → `replica/runner.test.mjs` › «C1 · …» a «C18 · …» (los 18 en verde; C12 sigue cortando a los 60 000 ms con el contexto envuelto)
- RF-67 · C19 → `pnpm exec eslint replica/runner.mjs replica/etapas.mjs`: código 0 (el `pnpm lint` completo es del gate)
- RF-67 · C20 → `replica/runner.test.mjs` no cambió (sigue sin `railway.app`, `supabase.co` ni `iapro.cl`)
- RF-68 · C1..C18 → `replica/etapas.test.mjs` › «C1 · …» a «C18 · …» (los 18 en verde)
- `pnpm typecheck`: código 0.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/162/01-spec.md`: 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2 o 3)
- [rev-codigo] `replica/runner.mjs:70-75` (la etapa cortada seguía viva) → atendido como lo pide el pendiente. Verificado
  con un script desechable en el scratchpad (fuera del repo, `node:test` con `mock.timers`): una etapa de cota 1 que
  espera más de 60 000 ms y después llama a `contexto.antesDeEscribir()` y a `contexto.paso("uno", fn)` recibe dos
  rechazos «la etapa lenta ya se cortó», `fn` no corre, `marca.encendida === false` y el resumen es `NO CORRIÓ`. Una
  etapa que termina a tiempo sigue pudiendo dar pasos y avisar la escritura (ETAPA LISTA con la marca encendida).
- [rev-codigo] `replica/etapas.mjs:145 y :172` (se nombraba el primer paso fallido) → atendido con el cambio exacto del
  pendiente. Verificado en el mismo script: con pasos `["a","b"]`, «a» lanza y la etapa lo atrapa, «b» lanza →
  `paso === "b"` y la causa dice «paso b» con el mensaje de «b». Caso extra: si tras atrapar «a» la etapa lanza un error
  propio, se nombra `correr`, no «a».

## Desvíos
- Ninguno. La bandera `cortada` también se enciende si la etapa rechaza por su cuenta (es el mismo `catch` de `conTope`):
  la etapa ya terminó, así que no cambia ningún resultado y cierra cualquier trabajo que haya dejado suelto.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas para los bloques siguientes (FA-128)
- Los tres hallazgos `baja` del revisor de código (respaldo de `salir` en `terminar()`, `realpathSync` en `comoPrograma`,
  patrón `NOMBRE` y `mensaje()` repetidos) no estaban en los pendientes y quedan sin tocar en esta vuelta.
- Tras el corte, un paso que estaba en curso termina por su cuenta y su `finally` todavía toma la imagen (no es una
  escritura del lead, la marca no se enciende). Si INT-1 quiere que tampoco suba imágenes, el mismo contexto envuelto
  puede cerrar `pestana.foto`.
- Siguen en pie las notas de la vuelta 1: `pnpm test` no corre `replica/*.test.mjs` hasta que el bloque 5 agregue
  `replica:check`, y el `Dockerfile` no se construye en el gate.

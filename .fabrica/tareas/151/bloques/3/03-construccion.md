# Construcción · tarea 151 · bloque 3/4 · RN-25 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/correos/frecuencia.ts | A | La regla única de RN-25: `MINIMO_ENTRE_MARKETING_MS = 172_800_000` (48 h corridas) y `puedeRecibirMarketing(envios, ahora)`, pura. Toma la fecha más reciente de la lista, ignora nulas e ilegibles (reutiliza `aMs` de `motor.ts`) y deja pasar el borde exacto (`>=`, S3). Recibe una lista para que el boletín de #153 sume `boletin_ultimo_envio` sin cambiar la firma (S5) |
| src/lib/correos/secuencia-diagnostico.ts | M | `siguienteCorreoS1` devuelve null, antes de elegir rama, si `puedeRecibirMarketing([correo_ultimo_envio], ahora)` es false: vale para la entrada `s1-e1` y para `s1-e2`…`s1-e7`. Como la pasada solo encola, marca y registra el evento cuando hay número, quien espera no recibe `POST` a `salidas`, `PATCH` ni `correo_eventos`. Los mínimos de RN-10 y el horario hábil de RN-11 quedan igual (siguen debajo y en la pasada). Cabecera actualizada con RN-25 |
| src/lib/correos/secuencia-escritura.ts | M | Se borra `MINIMO_ENTRE_CORREOS_MS` y la variable `esperoElMinimo`; `siguienteCorreoSe` llama a `puedeRecibirMarketing` una sola vez, antes de las tres ramas (entrada `se-e1`, `se-e2`/`se-e3` y `se-e4`/`se-e5`). En las ramas que ya miraban los 2 días el resultado no cambia (sus esperas propias son de 2 días o más); lo único nuevo es que la entrada también espera, venga de `null`, `s3`, `s4` o `ninguna` |

No se tocó `src/lib/correos/motor.ts`: cada secuencia elige su siguiente correo en su propio archivo (`siguienteCorreoS1`, `siguienteCorreoSe`), así que la condición de §4 («solo si es ahí donde se elige») no se cumple. Tampoco `recordatorios.ts`, `avisos.ts`, `salidas.ts`, la migración, n8n ni ninguna lectura de `leads` (la regla usa `correo_ultimo_envio`, que ambas pasadas ya leían).

## Criterios → test que lo cubre
Verde en local con `pnpm exec vitest run src/lib/correos/ src/lib/recordatorios.test.ts src/lib/avisos.test.ts` (7 archivos, 120 casos) y la suite completa `pnpm exec vitest run` (58 archivos, 688 casos). `pnpm typecheck` sin errores; `pnpm exec eslint src/lib/correos` 0 errores (los 2 avisos ya existían: `ENLACE_AGENDA` del test y `_ahora` de `transicionSe`).
- RN-25 · C1 → `src/lib/correos/frecuencia.test.ts` › «RN-25 · C1 · 2 días corridos desde el último correo de marketing»
- RN-25 · C2 → `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-25 · C2 · nunca dos correos de marketing con menos de 2 días»
- RN-25 · C3 → `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-25 · C3 · un recordatorio no desplaza un correo»
- RN-25 · C4 → `src/lib/correos/secuencia-escritura.test.ts` › «RN-25 · C4 · la entrada a SE también espera 2 días desde el último correo»
- RN-25 · C5 → `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-25 · C5 · los mínimos de RN-10 siguen valiendo»
- RN-25 · C6 → `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-25 · C6 · el horario hábil de RN-11 sigue valiendo»
- RN-25 · C7 → los tres `grep` de la spec, desde la raíz:
  - (a) `grep -rl "puedeRecibirMarketing" src/lib/correos --include=*.ts` → `secuencia-escritura.ts`, `frecuencia.ts`, `frecuencia.test.ts`, `secuencia-diagnostico.ts`
  - (b) `grep -n "MINIMO_ENTRE_CORREOS_MS" src/lib/correos/secuencia-escritura.ts` → sin salida
  - (c) `grep -nE "correos/frecuencia|puedeRecibirMarketing" src/lib/recordatorios.ts src/lib/avisos.ts` → sin salida
  - y `recordatorios.test.ts`, `avisos.test.ts` y `secuencia-escritura.test.ts` en verde sin cambiar sus expectativas.
- Estándar: `node scripts/fabrica/alcance.mjs verificar 151` → «Criterios estándar: CUMPLE» (carril `sin-ui`). `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/151/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno. Nombre de la constante elegido por el constructor (la spec y la prueba no lo fijan): `MINIMO_ENTRE_MARKETING_MS`.
- Nota (FA-128, sin cambio): el aviso de `brain:check` sobre `.claude/agents/revisor-ux.md` (61 líneas, máximo 60) no es de esta tarea ni se puede tocar desde aquí.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

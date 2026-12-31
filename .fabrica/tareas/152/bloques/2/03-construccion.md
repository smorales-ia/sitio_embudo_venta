# Construcción · tarea 152 · bloque 2/4 (RF-63) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/app/cita/asistencia/page.tsx | M | pendiente rev-ui: se borra la constante local `botonSecundario` y su comentario; el botón `name="r" value="no"` usa `botonContorno` de `@/components/sitio/ui` con `cursor-pointer`. Textos, inputs ocultos y `value="si|no"` literales sin cambios |
| src/lib/salidas.ts | M | pendiente rev-codigo: se devuelve el espacio de `const fallo = (status…`; la línea ya no aparece en el diff frente a `origin/dev` |
| src/lib/correos/asistencia.ts | M | pendiente rev-seguridad: el `replace` del `<title>` recibe una función, así `$&`, `$'` y `` $` `` del nombre o la empresa no se interpretan · pendiente rev-codigo: el PATCH de la marca lleva `&select=id`, así PostgREST no devuelve la fila completa del lead |

## Criterios → test que lo cubre
Sin cambios de la vuelta 1: todos en `src/lib/correos/asistencia.test.ts` (C1 también en `src/lib/enlaces-saas.test.ts`).
`pnpm exec vitest run src/lib/correos/asistencia.test.ts src/lib/enlaces-saas.test.ts` → 2 archivos, 24 de 24 en verde
(entre ellos C5, C10, C11, C15 y C16, los que nombran los pendientes).
Suite completa `pnpm exec vitest run`: 61 archivos, 733 pruebas en verde. `pnpm typecheck` sin errores. `eslint` sin
errores en los tres archivos. `base-vigente.mjs revisar --spec` sale 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2)
- [rev-ui] page.tsx · `botonContorno` → hecho. `grep -n botonSecundario` sin resultados; `grep -n botonContorno`
  muestra el import (línea 4) y el uso (línea 39). C16 en verde.
- [rev-codigo] salidas.ts:578 · espacio → hecho. `git diff origin/dev -- src/lib/salidas.ts` ya no tiene `const fallo`
  como línea cambiada (solo como contexto).
- [rev-seguridad] asistencia.ts:151 · `replace` con función → hecho (línea 152, `() => \`<title>…\``). C5 en verde.
- [rev-codigo] asistencia.ts:318 · `&select=id` → hecho (línea 320, `leads?id=eq.<id>&asistio=is.null&select=id`).
  C10, C11 y C15 en verde.

## Desvíos
- Ninguno.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas para el PR (fuera de alcance, FA-128)
- Siguen las de la vuelta 1: al encender, la primera pasada encola un aviso por cada cita `agendada` del Diagnóstico
  terminada en las últimas 72 horas; RF-63 · P1 (reagendar tras una reunión marcada deja `asistio` sin volver a nulo)
  queda para el bloque 3 o INT-1, como también señaló rev-ux.
- Hallazgos `baja` de rev-codigo y rev-ux que el aprobador no pidió (duplicado de `procesoDe`/`tamanoDe`, `RespuestaAsistencia`
  sin uso, límite de 50 citas, texto para «no se guardó») no se tocaron.

# Pruebas en rojo · tarea 152 · bloque 3/4 · RN-26 (rama de S2 y silencio hasta el fin de la cita)

## Cn → test

Todos en `src/lib/correos/secuencia-diagnostico.test.ts`, en `describe("RN-26 · S2: …")`.

| Cn | Caso | Falla con |
|---|---|---|
| C1 | RN-26 · C1 · S2 calla antes de la cita | `s2-e1: expected [] to have a length of 1` (gemelo de presencia) |
| C2 | RN-26 · C2 · asistió: un solo correo | `correo_estado agendo: expected [] to have a length of 1` |
| C3 | RN-26 · C3 · no asistió: dos correos | `s2-e2: expected [] to have a length of 1` |
| C4 | RN-26 · C4 · sin marca de asistencia no manda nada | `s2-e1: expected [] to have a length of 1` (gemelo) |
| C5 | RN-26 · C5 · a los 15 días sin marca S2 termina | `sin marca: expected [] to have a length of 1` (el PATCH) |
| C6 | RN-26 · C6 · enlaces de S2 con token y UTM | `s2-e1: expected [] to have a length of 1` |
| C7 | RN-26 · C7 · quién no recibe S2 | `s2-e1: expected [] to have a length of 1` (gemelo) |
| C8 | RN-26 · C8 · RN-11 y RN-25 también en S2 | `s2-e1: expected [] to have a length of 1` |
| C9 | RN-26 · C9 · reagendar vuelve a S2 desde cero | `…c1 · …c2: expected [] to have a length of 1` |
| C10 | RN-26 · C10 · un fallo al encolar no marca ni duplica | `expected false to be true` (no intenta encolar el correo de Ana) |

## Comando y resumen

`pnpm exec vitest run src/lib/correos/secuencia-diagnostico.test.ts` → 1 archivo, **10 fallidos, 13 pasados** (23).
Los 13 que pasan son los de S1 (RF-61 y RN-25). `pnpm typecheck` → sin errores.

Comprobación de que se pueden poner en verde: contra un prototipo desechable en el directorio temporal (ya borrado),
con un alias de vitest, pasaron los 23.

## Cambio en tests de S1 que ya existían (para revisores y constructor)

La spec pide que S2 lea `leads` con sus propios embebidos y los tests de S1 exigían **una sola** lectura. Para no
obligar a juntar las dos consultas:

- Nuevo helper `lecturasS1` (la lectura cuya URL trae `correo_secuencia.eq.s1`); lo usan C9, C11, C14 y «la página de S1».
- C9 sigue exigiendo que todo `GET` sea a `leads` (sin pedir `citas` ni `correo_eventos` aparte) y admite a lo más dos.

El resto de lo que afirman los casos de S1 no cambió.

## Lo que los tests fijan además de la letra de cada Cn

- La lectura de S2 es un `GET /rest/v1/leads?` con `citas(id,estado,inicio)`, `correo_eventos(codigo,tipo,en)`,
  `asistio` y `asistio_en` en el `select`, y nombra `s2` (spec §3 y §4).
- El filtrado (consentimiento, estado, segmento, cita) se decide en la app: el `fetch` simulado no filtra.
- `asunto`, `html` y `texto` son los de `armarCorreoS2` con nombre `Ana`, empresa, proceso, tamaño, los enlaces de §3
  y `/legal/privacidad`, igual que S1.
- El `PATCH` de S2 lleva `id=eq.<lead>` y el cuerpo exacto; el orden es salidas → lead → `correo_eventos`.

## Cn sin test

- **C11:** no es de vitest. Se mide con
  `git diff origin/dev...HEAD --stat -- src/lib/recordatorios.ts src/content/recordatorios.ts src/lib/correos/segmentos.ts src/lib/correos/frecuencia.ts ':(exclude).fabrica'`
  (salida vacía).

## Candado

El constructor no puede editar:

- `src/lib/correos/secuencia-diagnostico.test.ts`

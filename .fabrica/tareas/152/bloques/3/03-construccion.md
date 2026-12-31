# Construcción · tarea 152 · bloque 3/4 · vuelta 1
Estado: LISTA

Bloque 3/4 «rama de S2 y silencio hasta el fin de la cita» · RN-26 (con el comportamiento de RF-64).

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/correos/secuencia-diagnostico.ts | M | Rama S2 dentro de `pasadaSecuenciaDiagnostico` (spec §3 SÍ y §4). Lectura propia de `leads` (`correo_secuencia=eq.s2`, consentimiento, `correo_estado` nulo o `agendo`) con `asistio`, `asistio_en`, `citas(id,estado,inicio)` y `correo_eventos(codigo,tipo,en)` filtrados en el embebido (solo citas que ocupan y solo `enviado` de `s2-e1..3`). Decisión pura `decisionS2`: cita actual = la `agendada`/`hecha` de inicio más tardío; fin = inicio + 30 min; silencio hasta fin + 2 h; marca válida entre el inicio y fin + 72 h; enviados = eventos desde el fin; asistió → `s2-e1` y termina; no llegó → `s2-e2`, luego `s2-e3` desde fin + 3 días y termina; sin marca → a los 15 días `PATCH { correo_estado: "terminado" }` sin correo (con filtro `correo_secuencia=eq.s2` y estado en curso); RN-25 con `puedeRecibirMarketing`. Armado `armarSalidaS2` con los textos de `email-campana.ts` (bloque 1) y UTM `utm_source=email&utm_medium=s2&utm_content=<código>`. Clave `secuencia:<lead>:<código>:<cita>`. Para no duplicar (FA-125), el encolar → marcar → evento de S1 pasó a `entregarCorreo` (genérico) y el armado a `armarSalidaCorreo`; S1 los usa sin cambiar lo que manda. La pasada quedó en `pasadaS1` y `pasadaS2`, con la misma guarda de importación y horario hábil. |

## Criterios → test que lo cubre
Todos en `src/lib/correos/secuencia-diagnostico.test.ts`, en verde con `pnpm exec vitest run src/lib/correos/` (6 archivos, 116 pruebas). Suite completa `pnpm exec vitest run`: 61 archivos, 743 pruebas en verde. `pnpm typecheck` y `eslint` del archivo, sin errores.
- RN-26 · C1 → «RN-26 · C1 · S2 calla antes de la cita»
- RN-26 · C2 → «RN-26 · C2 · asistió: un solo correo»
- RN-26 · C3 → «RN-26 · C3 · no asistió: dos correos»
- RN-26 · C4 → «RN-26 · C4 · sin marca de asistencia no manda nada»
- RN-26 · C5 → «RN-26 · C5 · a los 15 días sin marca S2 termina»
- RN-26 · C6 → «RN-26 · C6 · enlaces de S2 con token y UTM»
- RN-26 · C7 → «RN-26 · C7 · quién no recibe S2»
- RN-26 · C8 → «RN-26 · C8 · RN-11 y RN-25 también en S2»
- RN-26 · C9 → «RN-26 · C9 · reagendar vuelve a S2 desde cero»
- RN-26 · C10 → «RN-26 · C10 · un fallo al encolar no marca ni duplica»
- RN-26 · C11 → `git diff origin/dev...HEAD --stat -- src/lib/recordatorios.ts src/content/recordatorios.ts src/lib/correos/segmentos.ts src/lib/correos/frecuencia.ts ':(exclude).fabrica'`: salida vacía (también sin cambios sin commitear en esos archivos).
- Los 13 casos de S1 (RF-61 y RN-25) siguen en verde.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/152/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **Tope propio de S2:** S2 encola a lo más `MAX_LEADS_POR_PASADA` (50) correos por pasada, contados aparte de los de S1. La spec no pide un tope para S2 y su «NO» prohíbe contarlos en el de S1; el tope aparte sigue el límite de RF-44 y no cambia el de S1. El cierre a los 15 días no se topa (como las transiciones de S1).
- **Cita sin id o sin inicio legible:** si alguna cita `agendada`/`hecha` del lead no trae id o inicio, no hay cita actual y S2 calla (no se puede saber cuál es la última). La spec dice «con `inicio` nulo, S2 calla»; se aplicó a cualquiera de las citas que ocupan, no solo a la última.
- **Filtros embebidos en la lectura de S2** (`citas.estado=in.(agendada,hecha)`, `correo_eventos.tipo=eq.enviado`, `correo_eventos.codigo=in.(s2-e1,s2-e2,s2-e3)`): solo achican la respuesta; la app vuelve a decidir todo (RN-15). Si el revisor prefiere la lectura sin ellos, sale sin tocar la decisión.
- **S2 corre aunque la lectura de S1 falle** (antes, un fallo de la lectura cortaba la pasada entera; para S1 no cambia nada).

## Notas para el aprobador e INT-1 (FA-128, no se cambiaron)
- Si el `PATCH` sale bien y falla el `POST` a `correo_eventos` de `s2-e2`, la pasada siguiente apta vuelve a pedir `s2-e2` con la misma clave (la cola la ignora, no sale otro correo), marca otra vez `correo_ultimo_envio` y registra el evento; `s2-e3` se atrasa hasta 2 días por RN-25. No duplica correos; solo atrasa.
- RF-63 · P1 y RN-26 · P2 siguen para INT-1: S2 de una cita nueva necesita una marca con `asistio_en` ≥ inicio de esa cita; si el bloque 2 no deja volver a marcar, quien reagenda pasa a `s3` a los 15 días sin correos de S2.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

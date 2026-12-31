# Tanda #152 · Tanda: campaña de correo B · S2, asistencia en un clic y correos de la cita

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** cerrada · **Etapa:** cerrada
- **Bloques:** 4 · listos 2 · parciales 2 · bloqueados 0 · por hacer 0
- **Reparación pendiente (FA-187):** bloque 3 (aprobacion: el webhook de Brevo no reconoce s2-e<n> (secuencia-escritura.ts:734) y la spec deja ese archivo fuera (§4 del bloque 3; INT-1 C13 lo prohíbe)) · bloque 4 (aprobacion: INT-1 · C12 no se puede cumplir a la letra: la línea de cumple() en integracion-campana.test.ts es necesaria y no nombra a FELIPE; la spec debe admitirla) · auditoría (la auditoría quedó en FALLA (veredicto e integración)) — la tanda siguiente no parte hasta resolverlos.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | textos de S2 y del aviso de asistencia | RF-64 | sí | cerrada | listo | 1 | — |
| 2 | asistencia en un clic: token, aviso y pantalla | RF-63 | no | cerrada | listo | 2 | — |
| 3 | rama de S2 y silencio hasta el fin de la cita | RN-26 | no | bloqueada | PARCIAL | 1 | aprobacion: el webhook de Brevo no reconoce s2-e<n> (secuencia-escritura.ts:734) y la spec deja ese archivo fuera (§4 del bloque 3; INT-1 C13 lo prohíbe) |
| 4 | integración | INT-1 | no | bloqueada | PARCIAL | 1 | aprobacion: INT-1 · C12 no se puede cumplir a la letra: la línea de cumple() en integracion-campana.test.ts es necesaria y no nombra a FELIPE; la spec debe admitirla |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-64 | 1 | lista | — |
| RF-63 | 2 | lista | — |
| RN-26 | 3 | lista | — |
| INT-1 | 4 | lista | — |

## Preguntas para Sergio
- **RF-64** · P1 · ¿Qué frase con «el primer paso concreto de su proceso» lleva `s2-e1` para `atencion`, `datos`, `ventas`, `contenido` y `otro`? El diseño solo escribe la de `documentos` · **Bloquea:** no (S1: mientras no estén, el correo sale sin esa frase) · **Se resuelve con:** Sergio las escribe en `docs/campana-marketing/01-diseno-construccion.md` §6.1, o responde en el issue que quedan así.
- **RF-64** · P2 · ¿`s2-e3` reutiliza el error del correo 3 de S1 (puede repetir lo que la persona ya leyó si pasó por S1 antes de agendar) o lleva otro, más corto («en dos líneas», §6.3)? · **Bloquea:** no (S2) · **Se resuelve con:** respuesta de Sergio en el issue o el texto en el diseño §6.3.
- **RF-64** · P3 · Sin empresa: ¿«tu empresa» en `s2-e1` y `s2-e2`, y el asunto del aviso «¿Asistió Ana?»? · **Bloquea:** no (S3) · **Se resuelve con:** `email-s1.ts:183` a 187 (precedente aprobado).
- **RF-64** · P4 · ¿Rótulos del aviso como en S4? · **Bloquea:** no · **Se resuelve con:** diseño §6.7 y `email-escritura.ts:42` a 56.
- **RF-64** · P5 · Reparto de RF-64 en la tanda: este bloque lleva solo sus textos; el comportamiento que la Spec pone en RF-64 (un correo si asistió, dos si no, nada sin marca después de 72 horas, el paso a S3 y sus cuatro casos de `src/lib/correos/secuencia-diagnostico.test.ts`) tiene que estar en el SÍ de la spec de RN-26 (bloque 3), junto con el paso de `s2` a `s3` que dejan a #152 las specs de #151 (RF-62 y RN-24) · **Bloquea:** no · **Se resuelve con:** la tabla de bloques de la tanda (bloque 3, «rama de S2 y silencio hasta el fin de la cita») y el cuerpo del issue (`docs/campana-marketing/02-plan-construccion-tandas.md:158`).
- **RF-63** · P1 · Cuando la persona reagenda después de una reunión ya marcada, ¿quién vuelve `asistio` a nulo para que el aviso de la cita nueva se pueda marcar? Hoy, en ese caso, el clic de la cita nueva muestra «Ya estaba marcada». · **Bloquea:** no · **Se resuelve con:** diseño §3 («Reagenda → vuelve a S2 desde cero») y la spec del bloque 3 (RN-26) o la de integración; RF-63 no lo dice.
- **RF-63** · P2 · ¿El aviso de una reunión que terminó hace más de 72 horas debe salir igual? Supuesto S1: no. · **Bloquea:** no · **Se resuelve con:** Spec RF-64 (72 horas) y diseño §3.
- **RF-63** · P3 · ¿Qué texto ve Sergio si el clic no se pudo guardar porque Supabase no respondió? Supuesto S8: vuelve a la pantalla con los botones, sin texto nuevo. · **Bloquea:** no · **Se resuelve con:** diseño §6.8 (no trae ese caso).
- **RF-63** · P4 · Si el lead no tiene empresa, el asunto «¿Asistió {nombre} de {empresa}?» queda cojo. ¿Se omite «de {empresa}»? · **Bloquea:** no · **Se resuelve con:** diseño §6.7; lo decide el texto del bloque 1 (las pruebas de este bloque usan un lead con empresa).
- **RN-26** · P1 · Si Sergio marca la asistencia después de las 72 horas del fin, ¿no sale ningún correo (como se escribió, C4 b) o sale igual apenas marca? · **Bloquea:** no · **Se resuelve con:** Spec RF-64 («sin respuesta a `asistio` después de 72 horas, no sale ninguno y el lead espera»).
- **RN-26** · P2 · Para el bloque de integración: si el bloque 2 no deja marcar la asistencia de una cita nueva del mismo lead (por ejemplo, responde «Ya estaba marcada»), quien reagenda nunca recibe S2 de su segunda cita y pasa a `s3` a los 15 días. INT-1 tiene que unir RF-63 con C9 de esta spec. · **Bloquea:** no · **Se resuelve con:** Spec RF-63 («el aviso sale una sola vez por cita») y diseño §3, línea 102.
- **INT-1** · P1 · Si Sergio aprieta tarde el botón del aviso de una reunión anterior, después de que ya salió el aviso de la reunión nueva del mismo lead, ese clic marca la reunión nueva (S2). ¿Basta así, o el enlace del aviso tiene que nombrar su reunión? · **Bloquea:** no · **Se resuelve con:** diseño §6.8 («Puede que … sea de otra reunión») y Spec RN-13 (el token firma el lead). Hoy el token no lleva la cita.
- **INT-1** · P2 · El aviso usa en el asunto el primer nombre («¿Asistió Ana de …?», diseño §6) y en el cuerpo el nombre completo («Ana Prueba», RF-63 · C5), y `armarAvisoAsistencia` recibe un solo `nombre` (RF-64 · C10). C2 exige las dos cosas a la vez. Quién corta la primera palabra lo decide el constructor del bloque 1 o 2. · **Bloquea:** no · **Se resuelve con:** diseño §6 («`{nombre}` es la primera palabra») y §6.7.

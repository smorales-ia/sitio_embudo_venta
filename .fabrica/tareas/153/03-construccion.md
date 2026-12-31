# Construcción · tarea 153 · bloque 2/5 (RF-65) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/correos/secuencia-diagnostico.ts | M | S3 (RF-65): constantes (`S3_CADENCIA_MS` 15 d, `S3_PAUSA_MS` 90 d, `S3_REACTIVA_VENTANA_MS` 30 d), `codigoCorreoS3`, `esInvitacionS3` (n = 5, 9, 13…), `quincenalDeS3` (q = n − ⌊(n − 1)/4⌋); lectura propia `urlLeadsS3` con `citas(estado,inicio)` y `correo_eventos(codigo,tipo,en)` embebidos; decisión pura `decisionS3` (correo · pausar · reactivar · nada); armado `armarSalidaS3` que reutiliza `armarSalidaCorreo` y llama a `contenidoS3`, `armarQuincenalS3` y `armarInvitacionS3` del bloque 1; `pasadaS3` que reutiliza `entregarCorreo` (encola y solo después marca, RO-06), con tope propio de 50, y corre después de S2 dentro de la misma compuerta (importación y horario hábil). `utmCorreoS2` pasa a `utmSegmento(segmento, codigo)`, que S2 y S3 usan igual (S2 arma la misma cadena que antes) |

No se tocaron `motor.ts`, `email-campana.ts` ni su test: lo del bloque 1 alcanzó para el armado (ya lo midió el probador). Tampoco los tests del candado.

## Criterios → test que lo cubre
Todos en verde con `pnpm exec vitest run src/lib/correos/secuencia-diagnostico.test.ts src/lib/integracion-campana.test.ts src/lib/integracion-asistencia.test.ts` (67/67).
- RF-65 · C1 → `secuencia-diagnostico.test.ts` › «RF-65 · C1 · S3 cada 15 días: el primero sale al entrar»
- RF-65 · C2 → › «RF-65 · C2 · S3 cada 15 días: ni un día antes»
- RF-65 · C3 → › «RF-65 · C3 · la invitación cada 2 meses»
- RF-65 · C4 → › «RF-65 · C4 · el quincenal no lleva botón de agenda»
- RF-65 · C5 → › «RF-65 · C5 · rota los contenidos del proceso sin repetir»
- RF-65 · C6 → › «RF-65 · C6 · sin proceso le toca la rotación general»
- RF-65 · C7 → › «RF-65 · C7 · se pausa a los 90 días sin clic»
- RF-65 · C8 → › «RF-65 · C8 · pausado no recibe nada»
- RF-65 · C9 → › «RF-65 · C9 · un clic la reactiva»
- RF-65 · C10 → › «RF-65 · C10 · volver a dejar la casilla la reactiva y sigue en S3»
- RF-65 · C11 → › «RF-65 · C11 · quién recibe S3 y quién no»
- RF-65 · C12 → › «RF-65 · C12 · RN-25, RN-11 y la importación también en S3»
- RF-65 · C13 → › «RF-65 · C13 · si Supabase falla S3 no frena a nadie»
- RF-65 · C14 → › «RF-65 · C14 · un fallo al encolar no marca ni duplica»
- RF-65 · C15 → › «RF-65 · C15 · tope de 50 y sin celular ni email en la URL»
- RF-65 · C16 → `pnpm exec vitest run src/lib/integracion-campana.test.ts src/lib/integracion-asistencia.test.ts` sale 0, y el `git diff origin/dev...HEAD … | grep -E '^-.*it\("INT-1'` no imprime nada (salida 1).

Además: `pnpm exec vitest run` completo → 795 de 796 (la que falla es la de abajo, «Tests que creo mal»); `pnpm typecheck` en verde; `pnpm exec eslint src/lib/correos/secuencia-diagnostico.ts` sin avisos; `node scripts/fabrica/base-vigente.mjs revisar --spec …/01-spec.md` → 0; `alcance.mjs verificar 153` → CE1, CE2 y CE3 OK.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: vuelta 1.

## Desvíos
- **Cita por delante:** la spec deja fuera a quien tiene una cita `agendada` «con inicio futuro o sin inicio». El código usa el fin de la cita (inicio + 30 min, `DURACION_CITA_MS` de S2) en vez del inicio, para que S3 tampoco escriba mientras la reunión está en curso (Spec RN-26: la ventana entre la reserva y el fin de la cita es de los recordatorios). Es un superconjunto de lo que pide la spec; C11 lo cubre igual.
- **La lectura acota los pausados:** un `pausado` se lee solo si su último clic o su casilla son de los últimos 30 días (`S3_REACTIVA_VENTANA_MS`). Sin eso, los pausados (que crecen sin parar: todo el que no hace clic se pausa a los 90 días) llenarían la página de 1000 filas y dejarían fuera a quien sigue en curso. La decisión de reactivar la sigue tomando la app (`decisionS3`, comparando con `correo_pausado_en`). Orden de la página: `correo_ultimo_envio.asc.nullsfirst` (primero a quien más le toca).
- **Sin filtro por código en el embebido:** `correo_eventos.codigo` no se filtra en la URL (no hay un `in.(…)` posible para `s3-e<n>` sin tope y el emulador de `integracion-asistencia.test.ts` no modela `like`); se filtra `tipo=eq.enviado` en el servidor y el código `s3-e<n>` en la app.
- **Las dos escrituras de estado llevan condición:** la pausa filtra `correo_secuencia=eq.s3` y `or=(correo_estado.is.null,correo_estado.in.(terminado,agendo,activo))`; la reactivación, `correo_secuencia=eq.s3&correo_estado=eq.pausado`. Así no pisan una baja ni un cambio de segmento llegados entre la lectura y el `PATCH`. Las pruebas solo miran los parámetros que nombra la spec.
- La log de 42703 va por `logger.log` (como `segmentos_sin_migracion`) y la de otro fallo por `logger.error`; los dos con `secuencia: "s3"` y sin datos de la persona.

## Notas para el director (fuera de alcance, FA-128)
- Riesgo: el diff de código suma 269 líneas en un archivo (límite 400); con el resto de la tanda puede pasar el límite y subir a medio. La spec ya espera medio por juicio y alto por el plan de la campaña.
- Escala: con más de 1000 leads en curso en `s3`, la página no los lee todos en una pasada (mismo tope que S1 y S2); el orden por último envío hace que el que queda fuera sea el que todavía no le toca. Si eso llega a pasar, conviene paginar como `segmentos.ts`.

## Tests que creo mal (no los toqué: decide el aprobador)
- `src/lib/fin-de-linea.test.ts` › «C1 · toda lectura de texto de un test normaliza el fin de línea» falla en esta rama por `src/lib/correos/secuencia-diagnostico.test.ts:1024` (`readFileSync(…, "utf8")` sin `.replace(/\r\n/g, "\n")`). Esa línea es del bloque 1 (RN-27, commit 1b56196) y el guardián entró con la mezcla de `dev` (#148, commit 2630129): ya fallaba antes de este bloque y no es de RF-65. El archivo está en el candado, así que no lo toco. Propongo agregar `.replace(/\r\n/g, "\n")` a esa lectura (no cambia lo que se afirma: la búsqueda de `/telefono|celular/` da lo mismo con cualquier fin de línea). Sin eso, el gate de la etapa 4 sale rojo en `pnpm test`.

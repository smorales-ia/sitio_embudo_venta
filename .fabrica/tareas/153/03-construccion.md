# Construcción · tarea 153 · bloque 5/5 · INT-1 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno) | — | `01-spec.md` §3 NO: este bloque no cambia código de la app. El probador dejó `src/lib/integracion-campana-c.test.ts` (candado) y los 13 casos ya pasan, así que no hubo nada que construir. Tampoco hizo falta el ajuste de C14 en `integracion-campana.test.ts` ni en `integracion-asistencia.test.ts`: los dos ya están en verde con los bloques 2 y 3 juntos |

No se tocó `src/lib/integracion-campana-c.test.ts` (candado).

## Criterios → test que lo cubre
C1 a C13 en `src/lib/integracion-campana-c.test.ts`, con los nombres exactos que pide cada «Verifica»:
- INT-1 · C1 → «INT-1 · C1 · S3 cada 15 días y la invitación en el quinto, medidos por el webhook»
- INT-1 · C2 → «INT-1 · C2 · quien termina S2 entra a S3 por el quincenal»
- INT-1 · C3 → «INT-1 · C3 · la pausa a los 90 días y el clic de Brevo que la reactiva»
- INT-1 · C4 → «INT-1 · C4 · la baja de Brevo manda y solo la casilla marcada otra vez la levanta»
- INT-1 · C5 → «INT-1 · C5 · el rebote duro de un correo de S3 saca a quien no está activo»
- INT-1 · C6 → «INT-1 · C6 · el alta del pie entra a s4 y recibe un boletín al mes»
- INT-1 · C7 → «INT-1 · C7 · S4 recibe el boletín y la queja de Brevo lo apaga»
- INT-1 · C8 → «INT-1 · C8 · quien ya está en S3 y se suscribe desde el pie sigue en S3»
- INT-1 · C9 → «INT-1 · C9 · quien está en baja vuelve desde el pie solo con la casilla y a su segmento»
- INT-1 · C10 → «INT-1 · C10 · S3 y el boletín salen armados para Brevo con la etiqueta que el webhook reconoce»
- INT-1 · C11 → «INT-1 · C11 · el botón de la invitación lleva a la agenda y la baja del correo saca de S3 y de S4»
- INT-1 · C12 → «INT-1 · C12 · cada token, cada firma y el campo trampa abren solo su puerta»
- INT-1 · C13 → «INT-1 · C13 · con Supabase caído no se marca, no se duplica y nadie se queda esperando»
- INT-1 · C14 → `integracion-campana.test.ts` e `integracion-asistencia.test.ts` en verde dentro de la corrida de C15;
  `git diff origin/dev...HEAD -- <los dos> ':(exclude).fabrica' | grep -cE '^-.*it\('` → `0`. Los `s3-e<n>` se miden
  aparte (`esS3`, `integracion-campana.test.ts:530`) y los boletines de Dani cumplen `/^boletin-\d{4}-\d{2}$/` (línea 841)
- INT-1 · C15 → primer comando (los 22 caminos de la spec): **29 archivos, 478 pruebas, 0 fallidas**; segundo comando
  (`git diff --name-only origin/dev...HEAD -- 'n8n' 'supabase/migrations' … ':(exclude).fabrica'`): no imprime nada

Verificación propia: `pnpm typecheck` sin errores ·
`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/153/01-spec.md` → «SIN PLANTILLAS», salida 0 ·
`node scripts/fabrica/alcance.mjs verificar 153` → CE1, CE2 y CE3 OK, «Criterios estándar: CUMPLE».

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno. La diferencia de recuento con `02-pruebas.md` (30 archivos y 480 pruebas allá, 29 y 478 aquí) es porque el
  probador sumó `src/lib/fin-de-linea.test.ts`, que no está en el comando de C15.

## Notas fuera del alcance (FA-128)
- `alcance.mjs verificar` avisa en CE3 que `.claude/agents/revisor-ux.md` tiene 61 líneas (máximo 60). Es un aviso, no
  un error, y `.claude/` no lo puede tocar la tarea: queda para el responsable.
- Al cerrar la tanda queda el paso de la sesión local que dice la spec §6 (columna «Estado» de RF-65, RF-66, RF-97 y
  RN-27 en la Spec y `pnpm spec:mapa`).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

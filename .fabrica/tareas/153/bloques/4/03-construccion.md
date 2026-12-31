# Construcción · tarea 153 · bloque 4/5 · RF-97 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/correos/secuencia-escritura.ts | M | `CODIGO_S2` (`s2-e1` a `s2-e3`), `CODIGO_S3` (`s3-e<n>`, `s3-c<n>`, `s3-invita`) y `CODIGO_S4` (`s4-e<n>`, `boletin-<aaaa-mm>` con mes 01 a 12) en una tabla `CODIGOS_MEDIDOS` (patrón → secuencia), que usan `codigoCorreoDelEvento` (SE primero, como antes) y `secuenciaDelCodigo`; `SecuenciaMedida` suma `s2`, `s3` y `s4`; `condicionDeSalida` deja el filtro `correo_estado=eq.activo` para S1, SE y la conversión y, para el rebote de S2 a S4, `correo_secuencia=eq.<seg>&or=(correo_estado.is.null,correo_estado.not.in.(<ESTADOS_FUERA>))`; la apertura escribe `correo_ultima_apertura` para toda secuencia que no es SE; `codigoDeLaBaja` devuelve el nombre del segmento para `s2` a `s4`. `codigoSeDelEvento` no cambia |
| src/lib/email/rutas.ts | M | solo los dos comentarios que nombran las secuencias medidas (esquema del evento y `manejarEventoBrevo`); sin cambio de lógica |

No se tocó `src/lib/email/rutas.test.ts` (candado).

## Criterios → test que lo cubre
Todos en `src/lib/email/rutas.test.ts` › «RF-97 · medición de S2, S3 y S4 en el webhook de Brevo», verdes con
`pnpm exec vitest run src/lib/email/rutas.test.ts` (35 de 35).
- RF-97 · C1 → «RF-97 · C1 · un evento de `s2-e1` deja su fila en `correo_eventos`»
- RF-97 · C2 → «RF-97 · C2 · la baja de un correo de S3 retira el consentimiento de marketing»
- RF-97 · C3 → «RF-97 · C3 · una queja de S2 o del boletín retira el consentimiento»
- RF-97 · C4 → «RF-97 · C4 · el rebote duro saca a quien sigue en su segmento sin estado de salida»
- RF-97 · C5 → «RF-97 · C5 · la apertura de S2, S3 y S4 queda como la de S1»
- RF-97 · C6 → «RF-97 · C6 · un clic de S3 a menos de 2 minutos no cuenta»
- RF-97 · C7 → «RF-97 · C7 · los códigos `s3-e<n>` y `s4-e<n>` de la Spec también se miden»
- RF-97 · C8 → «RF-97 · C8 · todo código que sale por la cola se reconoce en el webhook»
- RF-97 · C9 → «RF-97 · C9 · una etiqueta desconocida se sigue acusando sin escribir»
- RF-97 · C10 → «RF-97 · C10 · Supabase caído con un evento de S3 responde 502»
- RF-97 · C11 → «RF-97 · C11 · la baja del pie de S2, S3 y S4 queda con el código de su segmento»

Verificación propia: suite completa `pnpm exec vitest run` (64 archivos, 831 pruebas en verde, incluidas
`n8n-sin-negocio`, `salidas` y las integraciones de la campaña) · `pnpm typecheck` sin errores · eslint de los dos
archivos sin errores (1 aviso que ya existía: `_ahora` en `transicionSe`) ·
`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/153/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno. El conjunto excluido del rebote de S2 a S4 sale de `ESTADOS_FUERA` (supuesto S6), no de una lista escrita
  aparte.

## Notas (FA-128)
- La conversión del SaaS (`convertido`) sigue con `correo_estado=eq.activo` aunque llegara con `secuencia` de S2 a S4:
  la spec la deja fuera y hoy solo la llama SE.
- La pregunta P1 de la spec (qué familia de códigos de S3 y S4 queda) sigue abierta para Sergio; el webhook mide las
  dos.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

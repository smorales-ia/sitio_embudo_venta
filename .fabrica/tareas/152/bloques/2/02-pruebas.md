# Pruebas · tarea 152 · bloque 2/4 · RF-63

Archivo de casos: `src/lib/correos/asistencia.test.ts` (salvo donde se dice otro). Todo con `fetch`, reloj y logger simulados.

| Cn | Caso | Falla con |
|---|---|---|
| C1 | `C1 · un token de baja no sirve para marcar asistencia, ni al revés` | `expected [ 'agendar', 'baja', 'saas' ] to include 'asistencia'` |
| C1 (previa) | `src/lib/enlaces-saas.test.ts` · `C4 · el token se verifica con el propósito saas…` | `USOS_TOKEN` sin `"asistencia"` |
| C2 | `C2 · el aviso sale a los 30 minutos del fin de la cita` | `expected [] to have a length of 1` (ningún POST) |
| C2 | `C2 · la ruta de la cola le pasa EMAIL_AVISOS_DUENO a la pasada` | `expected [] to deeply equal [ 'dueno@ejemplo.cl' ]` |
| C3 | `C3 · antes de los 30 minutos del fin no sale` | gemelo de presencia: ningún POST a los 30 min |
| C4 | `C4 · el aviso sale una sola vez por cita` | no se lee `citas` |
| C5 | `C5 · el aviso lleva los datos y los botones, sin baja ni teléfono` | no se encola nada |
| C6 | `C6 · los dos botones llevan el token de asistencia` | no se encola nada |
| C7 | `C7 · ni escritura, ni canceladas, ni citas viejas` | no se lee `citas` |
| C8 | `C8 · sin EMAIL_AVISOS_DUENO no se lee ni se encola nada` | falta `aviso_asistencia_sin_destinatario` |
| C9 | `C9 · si Supabase falla, la cola sigue y nada queda marcado` | falta `aviso_asistencia_supabase_fallido` |
| C10 a C14 | los nombres de la spec | `Cannot find package '@/lib/correos/asistencia'` (módulo que la spec crea) |
| C15 | `C15 · la ruta responde 303 a la pantalla y no tiene GET` | `Cannot find package '@/app/api/cita/asistencia/route'` |
| C16 | `C16 · la pantalla muestra cada caso y el GET no escribe` | `Cannot find package '@/lib/correos/asistencia'` |

## Comando
`pnpm exec vitest run src/lib/correos/asistencia.test.ts src/lib/enlaces-saas.test.ts`
Resultado: 2 archivos en rojo; 18 fallidos, 6 pasados (24). Los que pasan son los otros casos de `enlaces-saas.test.ts`.

`pnpm typecheck`: un solo error, `TS2307 Cannot find module '@/lib/correos/asistencia'` (desaparece al crearlo).
`pnpm exec eslint` sobre los dos archivos: sin errores.

Los mocks no se ensayaron en verde: el candado no permite copiar `src/` fuera del repo.

## Cn sin test
Ninguno.

## Contrato que fijan los tests (la spec no da las firmas)
- `manejarAsistencia({ tokenEnlace, respuesta, secreto, supabase, ahora, fetchImpl, sleep, logger })` devuelve
  `{ status, body }`; `body.estado` es `"marcada"` o `"ya_marcada"`. `respuesta` es el `r` crudo.
- `armarPantallaAsistencia({ tokenEnlace, resultado, secreto })` devuelve `{ titulo, texto, botones? }`; `botones` son
  los dos rótulos solo en «Antes de marcar» (vacío o ausente en los demás).
- La pasada lee `/rest/v1/citas` con el lead embebido bajo la clave `leads` (`select=…,leads(…)`, sin alias), y
  encola con `tipo = "aviso_asistencia"`.
- En C5, `texto` y `html` traen el nombre completo («Ana Prueba») y el asunto solo el primero («Ana»).
  `armarAvisoAsistencia` (bloque 1) usa un mismo `nombre` para los dos: hay que resolverlo al armar el aviso en
  `asistencia.ts` (p. ej. tomar el asunto de una llamada con el primer nombre y el cuerpo de otra con el completo).
- En `page.tsx`, los `<input type="hidden">` y los `<button name="r" value="si|no">` se escriben literales (C16 los
  busca en el archivo; un `value={…}` generado por un `map` no calza), y el archivo no contiene la palabra `supabase`.

## Candado
- `src/lib/correos/asistencia.test.ts` (nuevo)
- `src/lib/enlaces-saas.test.ts` (línea 73: `USOS_TOKEN` con `"asistencia"` al final)

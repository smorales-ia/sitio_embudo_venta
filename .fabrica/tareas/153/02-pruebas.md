# Pruebas en rojo · #153 · bloque 2/5 · RF-65

## Cn → test → falla con

Archivo de C1 a C15: **S** = `src/lib/correos/secuencia-diagnostico.test.ts`, `describe("RF-65 · …")`.

| Cn | Test | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | S | S3 cada 15 días: el primero sale al entrar | `s3-e1: expected [] to have a length of 1` |
| C2 | S | S3 cada 15 días: ni un día antes | `14 días: expected [] to have a length of 1` (la lectura de S3) |
| C3 | S | la invitación cada 2 meses | `s3-e5: expected [] to have a length of 1` |
| C4 | S | el quincenal no lleva botón de agenda | `s3-e1: expected [] to have a length of 1` |
| C5 | S | rota los contenidos del proceso sin repetir | `s3-e1: expected [] to have a length of 1` |
| C6 | S | sin proceso le toca la rotación general | `s3-e2: expected [] to have a length of 1` |
| C7 | S | se pausa a los 90 días sin clic | `2026-10-13…: expected [] to have a length of 1` (no hay PATCH) |
| C8 | S | pausado no recibe nada | `expected [] to have a length of 1` (no hay lectura de S3) |
| C9 | S | un clic la reactiva | `expected [] to have a length of 1` (no hay PATCH) |
| C10 | S | volver a dejar la casilla la reactiva y sigue en S3 | `expected [] to have a length of 1` (no hay PATCH) |
| C11 | S | quién recibe S3 y quién no | `{}: expected [] to deeply equal ['s3-e2']` |
| C12 | S | RN-25, RN-11 y la importación también en S3 | `RN-25: expected [] to have a length of 1` (la lectura de S3) |
| C13 | S | si Supabase falla S3 no frena a nadie | `expected [] to deeply equal ['secuencia_sin_migracion']` |
| C14 | S | un fallo al encolar no marca ni duplica | `expected 0 to be greater than 0` |
| C15 | S | tope de 50 y sin celular ni email en la URL | `expected [] to deeply equal ['s3-e1', …(50)]` |
| C16 | `src/lib/integracion-campana.test.ts` | INT-1 · C2, C5 y C6 (ajustados) | `expected [] to deeply equal ['s3-e1']` · `…0001: expected 0 to be greater than 0` · falta `s3-e1` antes de `se-e1` |

## Comandos y resumen

`pnpm exec vitest run src/lib/correos/secuencia-diagnostico.test.ts src/lib/integracion-campana.test.ts src/lib/integracion-asistencia.test.ts`
→ 67 pruebas: **49 pasadas, 18 fallidas** (RF-65 · C1 a C15 e INT-1 · C2, C5 y C6 de la tanda A).

`pnpm typecheck` en verde. `pnpm exec eslint` de los dos archivos tocados: sin avisos.
`git diff -- src/lib/integracion-campana.test.ts | grep -cE '^-.*it\("INT-1'` → `0`.

Comprobación de que las pruebas se pueden cumplir: en una copia del repo en el directorio temporal, con una
implementación desechable de la pasada S3 (ya borrada), `pnpm exec vitest run src/lib/correos src/lib/integracion-
src/content` dio **237 pasadas, 0 fallidas**.

## Interfaz que fijan las pruebas

- La lectura de S3 es un `GET leads?…` propio con `correo_secuencia=eq.s3`, con `correo_eventos(…)` **embebido** (un
  `GET` aparte de `correo_eventos` recibe `[]`) y `citas(…)`. El `select` nombra `correo_estado`, `correo_ultimo_clic`,
  `correo_ultimo_envio`, `correo_pausado_en`, `fecha_consentimiento`, `consentimiento_marketing` y `proceso_principal`.
  Si filtra por `correo_estado`, incluye `pausado`.
- La app decide igual sobre las filas leídas (secuencia, estado, consentimiento, citas), como en S2.
- El contenido del quincenal se elige llamando a `contenidoS3` importado de `@/content/email-campana` desde la pasada:
  las pruebas le cambian solo el catálogo con `vi.mock`. No usan una dependencia opcional de la pasada.
- Error de la lectura: una sola línea JSON con `secuencia: "s3"`.

## Aserciones anteriores ajustadas (S3 las vuelve falsas)

- `secuencia-diagnostico.test.ts`: RF-61 · C9 admite 3 lecturas de `leads` (antes 2); RN-26 · C2 busca la lectura de S2
  por `correo_secuencia=eq.s2`; en RN-26 · C7 el lead en `s3` se mide como «ningún correo de S2».
- `integracion-campana.test.ts`: los `s3-e<n>` se miden aparte en C2, C5 y C6; en C6 la primera pasada de SE de Carla
  se corre a `AHORA + 2 días + 1 h` y su `cadaDia` parte el 2027-01-01. Ningún `it(` borrado ni renombrado.
- `integracion-asistencia.test.ts`: sin cambios (sigue en verde con S3 enviando).

## Diferencias con la spec

- El lead «L» no puede ser `id: "lead-s3"`: `firmarToken` solo admite número o uuid (RN-13). Se usa
  `00000000-0000-4000-8000-000000000065`; la clave es `secuencia:<ese uuid>:s3-e<n>`.
- C6 pide «el mismo catálogo de C5», pero con un solo proceso la rotación general coincide con la de `atencion`. Se usa
  un banco con `atencion`, `documentos` y `ventas`.
- `email-campana.ts` y su test no cambian: lo del bloque 1 alcanza para el armado.

## Cn sin test

Ninguno. C16 se mide con sus dos comandos (el primero hoy en rojo por INT-1 · C2, C5 y C6).

## Vuelta 2 · pendiente `[probador-rojo]` de `06-aprobacion.json`

El gate quedó en rojo por `fin de línea (#148) · C1` (`src/lib/fin-de-linea.test.ts`, que llegó con la mezcla de `dev`):
la lectura de `RN-27 · C6` en `secuencia-diagnostico.test.ts:1024` no normalizaba `\r\n`. Se agregó
`.replace(/\r\n/g, "\n")`; lo que afirma la prueba no cambia. No hay caso nuevo.

- `pnpm exec vitest run src/lib/fin-de-linea.test.ts src/lib/correos/secuencia-diagnostico.test.ts`
  → **47 pasadas, 0 fallidas** (salida 0).
- `pnpm typecheck` en verde y `pnpm exec eslint` del archivo tocado sin avisos.
- Ninguna otra lectura de texto de un test queda sin normalizar (lo afirma C1, que barre `src/**/*.test.ts`).

## Candado

- `src/lib/correos/secuencia-diagnostico.test.ts`
- `src/lib/integracion-campana.test.ts`

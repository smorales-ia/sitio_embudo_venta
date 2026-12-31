# Pruebas en rojo · tarea 153 · bloque 4/5 · RF-97

## Cn → test

Todos en `src/lib/email/rutas.test.ts`, `describe` «RF-97 · medición de S2, S3 y S4 en el webhook de Brevo».

| Cn | Caso | Falla con |
|---|---|---|
| C1 | RF-97 · C1 · un evento de `s2-e1` deja su fila en `correo_eventos` | `expected [] to have a length of 1` (no hay búsqueda del lead) |
| C2 | RF-97 · C2 · la baja de un correo de S3 retira el consentimiento de marketing | `s3-e1: expected [] to have a length of 1` |
| C3 | RF-97 · C3 · una queja de S2 o del boletín retira el consentimiento | `s2-e2: expected [] to have a length of 1` |
| C4 | RF-97 · C4 · el rebote duro saca a quien sigue en su segmento sin estado de salida | `s2-e2: expected [] to have a length of 1` |
| C5 | RF-97 · C5 · la apertura de S2, S3 y S4 queda como la de S1 | `s3-e2: expected [] to have a length of 1` |
| C6 | RF-97 · C6 · un clic de S3 a menos de 2 minutos no cuenta | `expected [] to have a length of 1` (no hay búsqueda por RPC) |
| C7 | RF-97 · C7 · los códigos `s3-e<n>` y `s4-e<n>` de la Spec también se miden | `expected [] to have a length of 1` |
| C8 | RF-97 · C8 · todo código que sale por la cola se reconoce en el webhook | `s2-e1: expected null to be 's2-e1'` |
| C9 | RF-97 · C9 · una etiqueta desconocida se sigue acusando sin escribir | el gemelo de presencia (`s3-e1` escribe): `expected [] to have a length of 1` |
| C10 | RF-97 · C10 · Supabase caído con un evento de S3 responde 502 | `expected 200 to be 502` |
| C11 | RF-97 · C11 · la baja del pie de S2, S3 y S4 queda con el código de su segmento | `"codigo": "se-e2"` en vez de `"s3"` |

## Comando y resumen
```
pnpm exec vitest run src/lib/email/rutas.test.ts
```
Test Files 1 failed (1) · Tests 11 failed | 24 passed (35). Los 24 que pasan son los que ya existían.

`pnpm typecheck`: sin errores.

No se probó con una implementación desechable que los 11 casos se puedan poner en verde: el candado negó el comando que
copiaba el proyecto a una carpeta temporal (nombraba `node_modules`) y no se rodeó.

## Notas para el constructor
- C8 toma los códigos que arman S3 y S4 de `codigoCorreoS3` (`secuencia-diagnostico.ts`) y `codigoBoletin`
  (`email-campana.ts`): `email-campana.ts` no exporta un código de S3.
- C4 compara la URL del `PATCH` ya decodificada: `or=(correo_estado.is.null,correo_estado.not.in.(baja,rebote,queja,convertido))`.
- C5 exige un solo `PATCH` en la apertura; C4 y C2 exigen además la fila de `correo_eventos`.

## Cn sin test
Ninguno.

## Candado
- `src/lib/email/rutas.test.ts`

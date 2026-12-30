# Pruebas · tarea 142 · bloque 6/6 «integración» (INT-1)

Supabase en memoria (la tabla `publicaciones` sembrada desde la migración de RF-57), API Graph, `fetch`, reloj y logger
simulados; las seis rutas reales; datos y secretos inventados. Nunca red real.

**No hay rojo:** la spec no agrega comportamiento (§1, §3) y los bloques 1 a 5 ya están construidos, así que los 8
casos pasan de entrada. Para medir que sí pueden fallar, se rompió a propósito una copia del repo en el scratchpad
(el código de la app del repo no se tocó); la columna «falla con» dice con qué cambio se puso rojo cada uno.

## Cn → test

Archivo: `src/lib/integracion-redes.test.ts`. Los nombres son los de la spec (`INT-1 · Cn · …`).

| Cn | Caso | Falla con (ensayo sobre la copia) |
|---|---|---|
| C1 | `la publicación cargada por la migración sale una sola vez y LinkedIn queda asistida` | la confirmación deja la fila `programada` en vez de `publicada` |
| C2 | `un comentario con ESCRITURA en la publicación recién publicada sale por la cola hasta Meta una sola vez` | la app no reconoce el aviso repetido y la clave cambia en cada vez |
| C3 | `el enlace del mensaje directo es el de la tabla y lleva a /escritura con su imagen` | `enlaceDm` con otro `utm_medium` |
| C4 | `cada puerta acepta solo su firma y el token de página no entra a la app` | publicaciones sin verificar la firma |
| C5 | `el correo de LinkedIn sale armado para Brevo con el texto y el enlace de la tabla` | sin ensayo de rotura |
| C6 | `la purga, la migración y la política dicen lo mismo: 90 días` | la purga llama a otra función RPC |
| C7 | `la palabra que piden las publicaciones es la que la app reconoce` | sin ensayo de rotura |
| C8 | `con Supabase caído todo responde 502 sin datos de la persona ni secretos` | sin ensayo de rotura |

## Comandos y resumen

- `pnpm exec vitest run src/lib/integracion-redes.test.ts` → 1 archivo · **8 pasados, 0 fallidos**.
- `pnpm typecheck` en verde; `eslint` del archivo sin avisos.
- C9, primer comando (los 17 archivos de la spec) → 17 archivos · **181 pasados, 0 fallidos**.

## Cn sin test

- **C9:** son tres comandos sobre la suite y el diff, no un caso de vitest. Corridos en esta etapa: el primero en verde
  (arriba) y los dos `git diff --name-only origin/dev...HEAD -- …` de la spec no imprimen nada. El auditor los repite.

## Para el constructor

No hay nada que construir: §4 de la spec solo trae el test.

## Candado

- `src/lib/integracion-redes.test.ts` (nuevo)

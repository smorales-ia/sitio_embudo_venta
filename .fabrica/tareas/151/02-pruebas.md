# Pruebas en rojo · tarea 151 · bloque 2/4 (RF-62 · RN-24) · vuelta 3

## Criterio → test
`S` = `src/lib/correos/segmentos.test.ts`. `E` = `src/lib/correos/secuencia-escritura.test.ts`.

### Vuelta 3 (pendiente `[probador-rojo]` de `06-aprobacion.json`)
| Cn | Test | Nombre del caso | Falla con |
|---|---|---|---|
| RF-61 C27 · RF-62 C6 | E | «RF-61 · C27 · quien terminó la S1 y pasó a s3 sigue recibiendo se-e4 al llegar a demo_hecha» | `expected false to be true` en `admiteLaLectura` (código de e12be0b) |

El lead del caso: `escritura`, `s3` / `terminado` / paso 7, `demo_hecha`, sin fila `se` en `lead_eventos`. Afirma que
`siguienteCorreoSe` da 4 (ya pasa), que la lectura de SE lo admite (falla), y que la pasada encola `se-e4` una vez con
un solo `PATCH` a su `id` (`se` · paso 4 · `activo`).

### Vueltas anteriores (ya en verde)
- RF-62 · C1 a C6 y C8 a C19: `S`, con los nombres de la spec. RF-62 · C7: `E`.
- RN-24 · C1 a C19: `S`, con los nombres de la spec.
- Vuelta 2: «RF-62 · C6 · quien terminó SE completa y volvió a s3 no recibe otra vez se-e4» (`E`).

## Comando corrido
`pnpm exec vitest run src/lib/correos/secuencia-escritura.test.ts`
→ 31 pasados · 1 fallido (el caso nuevo).

`pnpm typecheck` en verde. `eslint` del archivo: 0 errores y 1 aviso que ya existía (`ENLACE_AGENDA`).

El verde con el arreglo pedido no se ejecutó (el probador no toca código). `admiteLaLectura` ya entiende `gte` numérico.

## Criterios sin test
- Ninguno. La segunda verificación de RF-62 C19 (`git diff … --diff-filter=A -- src/app/api n8n` vacío) es una
  ausencia de cambio y la mide el comando de la spec.

## Candado (el constructor no puede editarlos)
- `src/lib/correos/segmentos.test.ts`
- `src/lib/correos/secuencia-escritura.test.ts`

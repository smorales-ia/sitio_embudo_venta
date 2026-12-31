# Pruebas en rojo · tarea 172

## Criterio → test
| Cn | Archivo de test | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1 | src/lib/sitio.test.ts | «C1 · en /escritura/empezar el wordmark lleva a /escritura» | `TypeError: inicioDeLaOferta is not a function` |
| C2 | src/lib/sitio.test.ts | «C2 · en /escritura/gracias el wordmark lleva a /escritura» | `TypeError: inicioDeLaOferta is not a function` |
| C3 | src/lib/sitio.test.ts | «C3 · en /empezar y /gracias el wordmark sigue llevando a /empezar» | `TypeError: inicioDeLaOferta is not a function` |
| C4 | src/lib/sitio.test.ts | «C4 · cualquier ruta bajo /escritura lleva a /escritura» | `TypeError: inicioDeLaOferta is not a function` |
| C5 | src/lib/sitio.test.ts | «C5 · el resto del sitio lleva a /empezar» | `TypeError: inicioDeLaOferta is not a function` |
| C6 | src/lib/sitio.test.ts | «C6 · el encabezado del embudo usa inicioDeLaOferta» | `AssertionError: expected '"use client"; … SiteHeader' to match /import … inicioDeLaOferta … "@/lib/sitio"/` |

La función `inicioDeLaOferta` la crea la spec (§3): el «is not a function» es el comportamiento que falta, no un import roto.

## Comando corrido
`pnpm exec vitest run src/lib/sitio.test.ts` → 16 pasados · 6 fallidos (C1 a C6); los casos anteriores siguen en verde.

`pnpm typecheck` → 1 error, esperado: `src/lib/sitio.test.ts(5,41): error TS2305: Module '"@/lib/sitio"' has no exported member 'inicioDeLaOferta'.` Se va cuando el constructor exporte la función.

`grep -cE "fetch|https?://" src/lib/sitio.test.ts` → 0.

## Criterios sin test
- C7 · `pnpm vitest run src/lib/sitio.test.ts` (debe dar `Test Files  1 passed`) y `grep -cE "fetch|https?://" src/lib/sitio.test.ts` → `0` · es la propia corrida del archivo y una búsqueda sobre él; no va como caso dentro de sí mismo. Hoy falla el comando (rojo) y la búsqueda ya da 0.

## Candado (el constructor no puede editarlos)
- src/lib/sitio.test.ts

# Construcción · tarea 172 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/sitio.ts | M | agrega y exporta `inicioDeLaOferta(pathname)`: quita la barra final igual que `esRutaDelSitio` y devuelve `/escritura` si la ruta es `/escritura` o empieza por `/escritura/`; si no (incluidos `null`, `undefined`, `/escrituras`, `/escritura-otra`), `/empezar` (Spec §6.1) |
| src/components/SiteHeader.tsx | M | importa `inicioDeLaOferta` desde `@/lib/sitio` y el `Link` del wordmark de la rama del embudo pasa de `href="/empezar"` a `href={inicioDeLaOferta(pathname)}`. La rama del sitio (logo a `/`, menú), los textos, el `aria-label` y las clases no cambian |

`src/lib/sitio.test.ts` (fila 3 de §4) es del candado: lo escribió el probador-rojo y no lo toqué.

## Criterios → test que lo cubre
- C1 → src/lib/sitio.test.ts › «C1 · en /escritura/empezar el wordmark lleva a /escritura» (verde)
- C2 → src/lib/sitio.test.ts › «C2 · en /escritura/gracias el wordmark lleva a /escritura» (verde)
- C3 → src/lib/sitio.test.ts › «C3 · en /empezar y /gracias el wordmark sigue llevando a /empezar» (verde)
- C4 → src/lib/sitio.test.ts › «C4 · cualquier ruta bajo /escritura lleva a /escritura» (verde)
- C5 → src/lib/sitio.test.ts › «C5 · el resto del sitio lleva a /empezar» (verde)
- C6 → src/lib/sitio.test.ts › «C6 · el encabezado del embudo usa inicioDeLaOferta» (verde)
- C7 → `pnpm exec vitest run src/lib/sitio.test.ts` → `Test Files  1 passed (1)` · `Tests  22 passed (22)`; `grep -cE "fetch|https?://" src/lib/sitio.test.ts` → `0`

Además: `pnpm typecheck` sin errores (se fue el TS2305 esperado del rojo); `eslint` sobre los dos archivos, sin avisos;
`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/172/01-spec.md` → `SIN PLANTILLAS`, código 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: vuelta 1.

## Desvíos
- Ninguno. Nota (FA-128, sin cambiarlo): el comentario de `SiteHeader` sigue diciendo «En el sitio (Home y /documentos)»
  aunque `RUTAS_SITIO` ya incluye `/escritura`; venía así de antes y está fuera del alcance SÍ.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

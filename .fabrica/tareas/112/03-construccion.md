# Construcción · tarea 112 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| content/legal/privacidad.md | M | Una fila «Google (YouTube)» en la tabla de §4, debajo de «Google (Calendar y Meet)» (C1 a C3) |
| content/legal/cookies.md | M | Una fila «Video» en la tabla de cookies, debajo de «Agenda» (C4 a C6) |

## Criterios → test que lo cubre
Carril `sin-codigo`: no hay `02-pruebas.md`; cada Cn se verificó con el comando de la spec.
- C1 → `grep -cxF` de la fila de YouTube en `privacidad.md` → `1`
- C2 → `grep -A1 -xF` de la fila de Calendar y Meet → 2 líneas, la segunda es la de C1
- C3 → `git diff --numstat origin/dev -- content/legal/privacidad.md` → `1 0` (contra el árbol de trabajo: aún sin commit, ver Desvíos)
- C4 → `grep -cxF` de la fila «Video» en `cookies.md` → `1`
- C5 → `grep -A2 -F` de la fila «Agenda» → Agenda, «Video», «Medición»
- C6 → `git diff --numstat origin/dev -- content/legal/cookies.md` → `1 0` (mismo caso que C3)
- C7 → `grep -c '{{'` → `privacidad.md:6` y `cookies.md:3`; `pnpm exec vitest run src/lib/tokens.test.ts` → `1 passed`

Además: `pnpm typecheck` sin errores · `pnpm brain:check` sale 0 (solo avisos de tamaño en archivos de la fábrica que
esta rama no toca) · `base-vigente.mjs revisar --spec` → `SIN PLANTILLAS`, sale 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno en el contenido. C3 y C6 piden `origin/dev...HEAD`, que solo ve lo commiteado: como no hay commit (lo hace el
  director), se midieron contra el árbol de trabajo. Hay que repetirlos tal cual después del commit.

## Para quien revisa el PR (no se cambió nada: FA-128)
- La sección §4 de `privacidad.md` empieza con «Usamos proveedores que tratan los datos por encargo nuestro». Es
  posible que YouTube no actúe por encargo de iapro, sino con sus propias reglas (inferencia sin verificar).
- La fila de cookies dice «usamos la versión sin cookies de YouTube». Según conocimiento general, no verificado aquí,
  `youtube-nocookie.com` no guarda cookies al cargar el reproductor, pero puede guardar datos en el navegador cuando la
  persona reproduce el video. El texto es literal del issue; si Sergio quiere precisarlo, decide él.
- Siguen abiertas P1 (fecha de actualización) y P2 (`/gracias` y `/documentos` sin fachada) de la spec.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

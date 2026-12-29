# Construcción · tarea 142 · vuelta 1 · bloque 1/6
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `content/legal/privacidad.md` | M | RF-60: una fila «Meta (Instagram y Facebook)» en la tabla de §4, entre la fila «Meta» de medición y la de «Escritura en un clic», y una viñeta de retención de 90 días al final de la lista de §5. 2 líneas agregadas, 0 borradas; textos literales de C1 y C3 |

## Criterios → cómo se verificó (carril sin código: sin `02-pruebas.md`)
Comandos de la spec corridos sobre el árbol de trabajo (sin commit).

- C1 → `grep -cxF` de la fila nueva → `1`
- C2 → `grep -A2 -xF` de la fila de medición → 3 líneas: medición, fila nueva y «Escritura en un clic»
- C3 → `grep -A1 -xF` de la viñeta de emails → 2 líneas: emails y, debajo, comentarios y mensajes
- C4 → fila del plan y estado de la cuenta → `1`; frase del párrafo del SaaS → `1`
- C5 → `git diff --numstat origin/dev -- content/legal/privacidad.md` → `2	0` (ver Desvíos)
- C6 → `grep -c '{{'` → `6`; `pnpm exec vitest run src/lib/tokens.test.ts` → 1 passed

Además: `pnpm typecheck` en verde; `base-vigente.mjs revisar` → sale 0 (`SIN PLANTILLAS`).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- C5 pide `git diff … origin/dev...HEAD`, que solo mira lo commiteado; como no hago commit, lo medí contra el árbol de
  trabajo (`git diff --numstat origin/dev -- content/legal/privacidad.md`). Tras el commit del director, el comando
  literal de la spec debe dar lo mismo.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

# Pruebas en rojo · reparación de la auditoría ciega de la tanda B (#74)

> Informe de `probador-rojo`, vuelta 1. El agente no pudo escribirlo él mismo: su candado solo admite
> `.fabrica/tareas/<id>/02-…` y esta reparación vive en la subcarpeta `reparacion/`. No rodeó el candado ni
> sobrescribió el informe de la tanda; lo entregó en su mensaje y lo guardó el director tal cual.

## Resultado
- `pnpm vitest run src/lib/escritura.test.ts src/lib/sitio.test.ts` → 3 fallidos y 32 pasados (35).
- `pnpm typecheck` → sin errores.

## Cn → archivo → caso → falla con
| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C1 | `src/lib/escritura.test.ts` | «C1 · el tramo §12 del diseño trae «Ver el video» …» (caso nuevo) | `expected '## 12. Textos literales de la oferta …' to contain 'Ver el video'` |
| C2 | `src/lib/escritura.test.ts` | «RF-45 · C1 · cada texto de src/content/escritura.ts está tal cual en 01-diseno-construccion.md §12» (ahora compara contra `tramo12`) | `expected [ Array(1) ] to deeply equal []`: falta «Ver el video» en §12 |
| C5 y C6 | `src/lib/sitio.test.ts` | «C5/C6 · el desvío existe mientras no haya página y se retira cuando la hay», dentro de `describe("sitio · desvío provisorio de /escritura/videos (RF-56, tanda D)")`. Usa el mismo patrón `await nextConfig.redirects?.()` que RF-41 | `expected [] to deeply equal [ { source: '/escritura/videos', destination: '/escritura', permanent: false } ]` |
| C3 | `src/lib/sitio.test.ts` | C11 y C12 movidos tal cual a `describe("sitio · textos literales del copy v3"`. Ya no existe el `describe` «sitio · menú con Escritura en un clic» | No falla: es una reubicación de casos que ya pasaban |
| C4 | `src/lib/sitio.test.ts` | El cotejo «tal cual» ahora deja fuera el ítem de `menuSitio.items` por `href !== "/escritura"` | No falla: el resultado es el mismo que con el filtro por `label` |
| C7 | `src/lib/sitio.test.ts` | Casos de RF-41 sin tocar | Siguen en verde |

- La rama C6 (con `src/app/escritura/videos/page.tsx` presente, sin desvío) está en el mismo caso que C5: pasa a
  exigir `[]` cuando la tanda D cree la página.
- C3 y C4 no dejan nada en rojo por sí solos, como se esperaba. Se verifican con el diff y el `grep` de la spec.

## Cn sin test de vitest
C8, C9 y C10 los comprueban el gate y el auditor con comandos (diff, gate completo, `pnpm start` más `curl`).

## Candado (el constructor no puede editar estos archivos)
- `src/lib/escritura.test.ts`
- `src/lib/sitio.test.ts`

No se tocó `src/lib/ofertas/escritura.ts`, `src/lib/embudo.ts`, `src/lib/embudo-oferta.test.ts` ni
`src/lib/lead.test.ts` (los tres últimos los trabaja el issue #82 en otra sesión).

## Para el constructor
- El test de C1 espera que el tramo §12 de `docs/embudo-escritura/01-diseno-construccion.md` contenga
  `Ver el video`. Va en la viñeta de `gracias` de §12.5.
- Para pasar C5, `redirects()` de `next.config.ts` debe devolver exactamente
  `{ source: "/escritura/videos", destination: "/escritura", permanent: false }`.

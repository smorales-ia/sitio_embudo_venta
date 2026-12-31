# Construcción · tarea 153 · bloque 3/5 (RF-66) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/components/BoletinPie.tsx` | M | Solo los dos pendientes del aprobador. (1) La fila de la casilla de marketing lleva siempre `-mx-2 rounded-brand px-2` (no cambia de lugar) y, solo con `errores.consentimientoMarketing`, `ring-2 ring-error-soft` (constante `filaInvalida`): un contorno claro que se ve sobre el azul marino del pie, sin texto nuevo (supuesto S6). Se mantiene `aria-invalid`. (2) Las dos etiquetas de casilla llevan `min-h-11 py-2.5` (blanco de toque de 44 px a 375 px) y la casilla pasa de `mt-0.5` a `mt-3`, para seguir alineada con la primera línea del texto |

Ningún otro archivo cambió en esta vuelta. Los archivos de la vuelta 1 siguen como están (ver el commit `68b1f80`).

## Criterios → test que lo cubre
- RF-66 · C1 y C3 → `src/lib/lead.test.ts` › «RF-66 · C1 …», «RF-66 · C3 …»
- RF-66 · C2 → `src/lib/supabase.test.ts` › «RF-66 · C2 · la fila del alta del boletín»
- RF-66 · C4, C5, C6 → `src/lib/registroLead.test.ts` › «RF-66 · C4 …», «RF-66 · C5 …», «RF-66 · C6 …»
- RF-66 · C7 a C10 → `src/lib/boletin.test.ts` › «RF-66 · C7 …» a «RF-66 · C10 …»
- RF-66 · C11 y C12 → `src/lib/sitio.test.ts` › «RF-66 · C11 …», «RF-66 · C12 …»
- RF-66 · C13 a C16 → `src/content/email-campana.test.ts` › «RF-66 · C13 …» a «RF-66 · C16 …»
- RF-66 · C17 a C24 → `src/lib/correos/secuencia-diagnostico.test.ts` › `describe("RF-66 · S4: el boletín mensual")`
- RF-66 · C25 → `src/lib/integracion-campana.test.ts` › «INT-1 · C2 …» e «INT-1 · C5 …»

Medido en esta vuelta:
- `pnpm exec vitest run` con los 8 archivos de `02-pruebas.md` → 8 archivos en verde (C9 y C10 incluidos).
- `pnpm exec vitest run` completo → 64 archivos, **820/820**.
- `pnpm typecheck` en verde; `eslint src/components/BoletinPie.tsx` sin avisos.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/153/01-spec.md` → salida 0 («SIN PLANTILLAS»).
- `node scripts/fabrica/alcance.mjs verificar 153` → CE1, CE2 y CE3 OK; «Criterios estándar: CUMPLE».

## Pendientes del aprobador (vuelta 2)
- **[rev-ux] estado inválido de la casilla de marketing (y rev-ui, línea 148)** → la fila suma `ring-2 ring-error-soft`
  solo cuando falta esa casilla. Elegí `error-soft` (`#fef3f2`) y no `error` (`#b42318`): el rojo sobre el azul
  marino `#0b2447` no llega a 3:1, y el contorno claro sí, con mucho margen. `aria-invalid` sigue igual. Verificado con
  una prueba temporal (borrada después, para no salir de la tabla §4): `renderToStaticMarkup(BoletinPieVista)` con
  `errores.consentimientoMarketing` trae `ring-error-soft` en la fila de marketing, y sin errores no lo trae; C10 en verde.
- **[rev-ui] blanco de toque de 44 px** → `min-h-11 py-2.5` en las dos etiquetas y la casilla con `mt-3`.
  `grep -n "min-h-11" src/components/BoletinPie.tsx` muestra las líneas 135 (privacidad) y 163 (marketing), además del
  comentario de la línea 30. C9 y C10 en verde.

## Desvíos
- El `min-h-11` va en la etiqueta (la que se toca), no en el contenedor de la fila: tocar el contenedor fuera de la
  etiqueta no marca la casilla. El aprobador aceptaba «fila o etiqueta».
- La prueba que pedía el «verifica» del primer pendiente no quedó en el repo: un archivo de test nuevo sale de la §4 y
  rompe CE1, y `boletin.test.ts` está en el candado. Si el aprobador la quiere fija, es un caso más en
  `boletin.test.ts` del probador.

## Notas para el director (fuera de alcance, FA-128)
- Siguen las de la vuelta 1: la carrera entre `lead_por_email` y el upsert, y las preguntas P1 a P6 abiertas para Sergio.
- Los hallazgos bajos de rev-ux y rev-ui no se tocaron (no son pendientes): el foco y el anuncio al pasar a «listo», el
  enlace «Contacto» que aterriza en el boletín y el anillo de foco de los `input` del pie oscuro (pide tocar
  `globals.css`, fuera de la tabla).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

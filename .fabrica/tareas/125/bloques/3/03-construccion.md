# Construcción · tarea 125 · bloque 3/3 (INT-1) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno) | — | §4 de la spec solo trae `src/lib/integracion-conversion.test.ts`, que la etapa 2 ya escribió (commit `11a0fa0`) y que está en el candado. INT-1 no agrega comportamiento (spec §1 y §3 NO): los bloques 1 y 2 ya construyeron lo que el test mide, así que no hay código que tocar. Solo se verificó |

## Criterios → test que lo cubre
Archivo de todos: `src/lib/integracion-conversion.test.ts` (verde con `pnpm exec vitest run src/lib/integracion-conversion.test.ts`: 7 pasados, 0 fallidos; también con `TZ=America/Santiago`).
- INT-1 · C1 → «INT-1 · C1 · del botón del correo al SaaS y de vuelta por el token»
- INT-1 · C2 → «INT-1 · C2 · la venta recorre prueba, cliente y perdido, y el negocio se mueve una vez por etapa»
- INT-1 · C3 → «INT-1 · C3 · la visita sin lead se une por email o crea el lead con su negocio, y sin privacidad no guarda nada»
- INT-1 · C4 → «INT-1 · C4 · cada puerta exige su secreto y el token saas solo sirve para la conversión»
- INT-1 · C5 → «INT-1 · C5 · el correo con el botón al SaaS sale armado para Brevo y la conversión no dispara correos»
- INT-1 · C6 → «INT-1 · C6 · con Supabase o el CRM caídos la conversión se completa sin duplicar»
- INT-1 · C7 → «INT-1 · C7 · quien convierte tras se-e3 sigue terminado y su negocio nace en prueba»
- INT-1 · C8 → los tres comandos de la spec, corridos en esta etapa:
  - `pnpm exec vitest run` con la lista exacta de C8: 20 archivos, 310 pasados, 0 fallidos.
  - `git diff origin/dev...HEAD -- <las cuatro redes> ':(exclude).fabrica'`: sin salida.
  - `git diff --name-only origin/dev...HEAD -- 'docs/_md' 'docs/brain/spec-mapa.md' 'content/legal' ':(exclude).fabrica'`: sin salida.

Además: `pnpm typecheck` sin errores; `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/125/01-spec.md` sale 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno.

## Notas fuera de alcance
- El probador-rojo dejó anotado que no comprobó por mutación que los 7 casos se pongan rojos al romper el código. Tampoco
  se hizo aquí: mutar `src/` saldría del alcance SÍ (§3 NO prohíbe tocar los archivos de los bloques 1 y 2). Lo decide el
  aprobador.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

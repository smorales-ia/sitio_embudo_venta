# Construcción · tarea 142 · bloque 6/6 (INT-1) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno de código) | — | §4 de la spec solo trae `src/lib/integracion-redes.test.ts`, que escribió la etapa 2 y está bajo candado. La spec no agrega comportamiento (§1, §3 NO: «rehacer o corregir un bloque» va en su bloque) y los 8 casos ya pasan con lo que construyeron los bloques 1 a 5, así que no hubo nada que escribir fuera de este informe y su captura |

## Criterios → test que lo cubre
Todos verdes en local con `pnpm exec vitest run src/lib/integracion-redes.test.ts` (y dentro de la suite de C9).
- INT-1 · C1 → `src/lib/integracion-redes.test.ts` › «INT-1 · C1 · la publicación cargada por la migración sale una sola vez y LinkedIn queda asistida»
- INT-1 · C2 → › «INT-1 · C2 · un comentario con ESCRITURA en la publicación recién publicada sale por la cola hasta Meta una sola vez»
- INT-1 · C3 → › «INT-1 · C3 · el enlace del mensaje directo es el de la tabla y lleva a /escritura con su imagen»
- INT-1 · C4 → › «INT-1 · C4 · cada puerta acepta solo su firma y el token de página no entra a la app»
- INT-1 · C5 → › «INT-1 · C5 · el correo de LinkedIn sale armado para Brevo con el texto y el enlace de la tabla»
- INT-1 · C6 → › «INT-1 · C6 · la purga, la migración y la política dicen lo mismo: 90 días»
- INT-1 · C7 → › «INT-1 · C7 · la palabra que piden las publicaciones es la que la app reconoce»
- INT-1 · C8 → › «INT-1 · C8 · con Supabase caído todo responde 502 sin datos de la persona ni secretos»
- INT-1 · C9 → los tres comandos de la spec, corridos en esta etapa:
  1. `pnpm vitest run` de los 17 archivos → **17 archivos · 181 pasados, 0 fallidos**.
  2. `git diff --name-only origin/dev...HEAD -- 'src/lib/salidas.ts' 'n8n/codigo/salidas.mjs' 'src/lib/proveedores' 'supabase/migrations/20261214120000_embudo_escritura.sql' 'src/lib/integracion-*.test.ts (las 4)' ':(exclude).fabrica'` → no imprime nada.
  3. `git diff --name-only origin/dev...HEAD -- 'docs/_md' 'docs/brain/spec-mapa.md' ':(exclude).fabrica'` → no imprime nada.

Otras verificaciones: `pnpm typecheck` en verde (salida 0); `pnpm exec eslint src/lib/integracion-redes.test.ts` sin avisos;
`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/142/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: vuelta 1.

## Desvíos
- Ninguno.

## Notas para el aprobador y para Sergio (FA-128, no aplicadas)
- Las tres preguntas de la spec (§7) siguen abiertas para Sergio y no frenan este bloque: P1 (el aviso por un comentario
  de LinkedIn no tiene canal, TBD-18), P2 (si el `id` de `/me/videos` de Facebook calza con el `post_id` del comentario;
  se confirma con la primera publicación real) y P3 (marcar RF-57, RF-58, RF-59, RN-23 y RF-60 en la Spec y regenerar el
  mapa: `docs/_md/**` está bajo candado, queda como paso 3 de Sergio en §6).
- C3 lee los mensajes directos que guardó C2 en una variable del archivo («Dado el estado de C2», como pide la spec): si
  alguien corre C3 solo (`-t "C3"`), falla con `dms` vacío. No es un error del test, pero conviene saberlo al depurar.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

# Construcción · tarea 161 · bloque 5/5 (INT-1) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno) | — | INT-1 no agrega comportamiento (spec §1 y §3 NO: un criterio que falle por un bloque se arregla en ese bloque). El único archivo de §4, `src/lib/integracion-replica-a.test.ts`, lo creó el probador, es del candado y ya nace en verde (`02-pruebas.md`). No toqué nada fuera de este informe y de mi captura |

## Criterios → test que lo cubre
Verde en local: `pnpm exec vitest run src/lib/integracion-replica-a.test.ts src/lib/n8n-sin-negocio.test.ts` → 2 archivos, 19 de 19.
- INT-1 · C1 → `src/lib/integracion-replica-a.test.ts` › «C1 · salud trae commit y configuracion juntos y conserva su 200 y su 503»
- INT-1 · C2 → › «C2 · quien llama sin sesión no ve ningún valor de variable, solo el commit»
- INT-1 · C3 → › «C3 · lo que el arranque suscribe, la salud lo ve suscrito»
- INT-1 · C4 → › «C4 · el arranque no toca la caché de la salud y se ve a las 24 horas»
- INT-1 · C5 → › «C5 · una suscripción desactivada no se toca y la salud dice no_suscrito»
- INT-1 · C6 → › «C6 · con token y sin secreto no se crea y la salud lo muestra»
- INT-1 · C7 → › «C7 · en dev el lead llega al espejo y nada toca HubSpot ni Calendly»
- INT-1 · C8 → › «C8 · con el espejo elegido la salud no lee las propiedades del portal»
- INT-1 · C9 → `src/lib/n8n-sin-negocio.test.ts` en verde sin editarla (11 de 11); `grep -rl "api.hubapi.com" src --include=*.ts --exclude=*.test.ts` imprime exactamente `src/lib/proveedores/hubspot-crm.ts` y `src/lib/hubspot.ts`.
- INT-1 · C10 → `pnpm build` con las variables del proyecto quitadas del entorno del comando (`env -u` de las once que nombra la spec) → código 0; `grep -c "calendly_webhook_"` sobre su salida → `0`.
- INT-1 · C11 → el `git diff origin/dev...HEAD --name-only -- …` de la spec (tras `git fetch origin dev`) → salida vacía.
- INT-1 · C12 → los cinco `grep -c` sobre `README.md` → `1`, `1`, `1`, `2`, `0` (lo esperado: 1, 1, 1, ≥ 1, 0).

Además: `pnpm typecheck` código 0; `pnpm exec eslint src/lib/integracion-replica-a.test.ts` código 0;
`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/161/01-spec.md` → 0 (SIN PLANTILLAS);
`node scripts/fabrica/alcance.mjs verificar 161` → CE1, CE2 y CE3 OK, carril `sin-ui`, «Criterios estándar: CUMPLE».

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno.

## Notas fuera de alcance (FA-128)
- `alcance.mjs` avisa dentro de CE3 `[tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)`: es un aviso, no un error, y el archivo es de `.claude/` (ruta fija del candado), fuera de esta tarea. Viene de la rama de integración, no de esta tanda.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

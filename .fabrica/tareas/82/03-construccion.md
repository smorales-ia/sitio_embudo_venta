# Construcción · tarea 82 · vuelta 1
Estado: LISTA

<!-- Reintento de la vuelta 1: el primer intento quedó BLOQUEADO por C7 (la Spec está bajo candado del constructor).
     El PR #93 aplicó la línea de la Spec y su mapa en `dev`, y `dev` se mezcló en la rama (663ceba). -->

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/embudo.ts | M | `flujoDiagnostico` declara `oferta: "diagnostico"` (con eso `flujoDe(undefined)` y `flujoDe("diagnostico")` la llevan y `Funnel` la manda en sus 4 llamadas, también la del descartado); comentarios de `FlujoOferta.oferta`, `flujoDiagnostico` y `conOferta` al día. `conOferta` y las funciones `leadDel*` no cambian (Alcance NO, S2) |
| docs/_md/Embudo_iapro_Especificacion_v0_4_0.md | — | **sin tocar en esta rama**: la fila de RF-46 la aplicó el PR #93 en `dev` (ruta fija del candado del constructor); llega a la rama por la mezcla de `dev` |
| docs/brain/spec-mapa.md | — | **sin tocar en esta rama**: regenerado por el PR #93; `pnpm spec:check` lo da al día |

No se tocaron `Funnel.tsx`, `src/app/empezar/page.tsx`, `src/lib/lead.ts`, `src/lib/supabase.ts`, `src/lib/registroLead.ts`, `src/lib/hubspot.ts`, `src/app/api/**` ni `src/content/**`.

## Criterios → test que lo cubre
- C1 → `src/lib/embudo-oferta.test.ts` › «RF-46 · P1 · C1 · el flujo del Diagnóstico declara oferta diagnostico» y la línea 25 de «RF-46 · C5» (verdes)
- C2 → `src/lib/lead.test.ts` › «RF-46 · P1 · C2 · el Diagnóstico manda oferta diagnostico en las 4 llamadas» (verde)
- C3 → `src/lib/lead.test.ts` › «RF-46 · P1 · C3 · el descartado del Diagnóstico también declara la oferta» (verde)
- C4 → `src/lib/lead.test.ts` › «RF-46 · P1 · C4 · declarar la oferta no cambia lo que va a HubSpot» (verde)
- C5 → `src/lib/embudo-oferta.test.ts` › «RF-46 · P1 · C5 · /empezar ve la misma agenda y la misma página de gracias» (verde)
- C6 → `src/lib/embudo-oferta.test.ts` › «RF-46 · P1 · C6 · las 4 llamadas de Funnel llevan la oferta del flujo» (verde); `Funnel.tsx` y `page.tsx` sin cambios en el diff
- C7 → sin vitest (texto de la Spec), comandos de la spec corridos en la rama:
  - `grep -cF '`/empezar` no cambia lo que ve la persona y cada `POST /api/lead` suyo lleva `oferta: "diagnostico"`' …` → `1`
  - `grep -cF '«el Diagnóstico manda oferta diagnostico en las 4 llamadas»' …` → `1`
  - `pnpm spec:check` → mapa al día (sha a1b6220e65a4803e), 114 archivos, 0 errores, salida 0
  - `git diff --numstat origin/dev...HEAD -- docs/_md ':(exclude).fabrica'` → **vacío**, no la fila `1 1` que pedía la spec (ver «Desvíos»)

Verificación en local (reintento):
- `pnpm exec vitest run src/lib/embudo-oferta.test.ts src/lib/lead.test.ts src/lib/embudo.test.ts` → 3 archivos, 51 tests en verde.
- `pnpm exec vitest run` (suite entera) → 36 archivos, 408 tests en verde.
- `pnpm typecheck` → salida 0.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/82/01-spec.md` → «SIN PLANTILLAS», salida 0.
- `node scripts/fabrica/alcance.mjs verificar 82` → CE1, CE2 y CE3 OK; carril según el diff: `sin-ui`.

## Pendientes del aprobador (vuelta 2 o 3)
- ninguno (vuelta 1)

## Desvíos
- **C7 lo aplicó el PR #93 en `dev`, no esta rama.** La Spec (`docs/_md/**`) y su mapa son ruta fija del candado del constructor; el primer intento quedó BLOQUEADO y el desbloqueo fue aplicar la línea fuera de la rama y mezclar `dev`. Consecuencias:
  - el tercer comando de C7 (`git diff --numstat origin/dev...HEAD -- docs/_md`) da vacío en vez de `1 1`: el cambio ya está en la base. Los dos `grep` y `spec:check` sí cumplen lo que C7 mide (el texto exacto, una sola vez, y el mapa al día);
  - en la fila de RF-46 el PR #93 cambió además la columna «Estado» (`pendiente` → `construido en dev (17-dic-2026)`), que C7 no pedía («nada más de la Spec cambia»). No es de esta rama ni la toco: lo anoto para el aprobador.
- `alcance.mjs` muestra un aviso de tamaño ajeno a la tarea (`.claude/agents/revisor-ux.md`, 61 líneas de 60 máximo); CE3 igual sale OK. Ruta fija del candado: no la toco.

## Tests que creo mal (no los toqué: decide el aprobador)
- ninguno

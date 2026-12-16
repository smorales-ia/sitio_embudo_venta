# Construcción · tarea 82 · vuelta 1
Estado: BLOQUEADO — C7: la Spec (`docs/_md/**`) y su mapa están bajo candado del constructor (tabla FIJAS de `.claude/hooks/candado.mjs`, «la Spec y las fuentes canónicas»); el código (C1–C6) está listo y en verde

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/embudo.ts | M | `flujoDiagnostico` declara `oferta: "diagnostico"` (con eso `flujoDe(undefined)` y `flujoDe("diagnostico")` la llevan y `Funnel` la manda en sus 4 llamadas, también la del descartado); comentarios de `FlujoOferta.oferta`, `flujoDiagnostico` y `conOferta` al día. `conOferta` y las funciones `leadDel*` no cambian (Alcance NO, S2) |
| docs/_md/Embudo_iapro_Especificacion_v0_4_0.md | — | **sin tocar**: ruta fija del candado (ver «Desvíos») |
| docs/brain/spec-mapa.md | — | **sin tocar**: sin cambio de la Spec no hay nada que regenerar |

No se tocaron `Funnel.tsx`, `src/app/empezar/page.tsx`, `src/lib/lead.ts`, `src/lib/supabase.ts`, `src/lib/registroLead.ts`, `src/lib/hubspot.ts`, `src/app/api/**` ni `src/content/**`.

## Criterios → test que lo cubre
- C1 → `src/lib/embudo-oferta.test.ts` › «RF-46 · P1 · C1 · el flujo del Diagnóstico declara oferta diagnostico» y la línea 25 de «RF-46 · C5» (verdes)
- C2 → `src/lib/lead.test.ts` › «RF-46 · P1 · C2 · el Diagnóstico manda oferta diagnostico en las 4 llamadas» (verde)
- C3 → `src/lib/lead.test.ts` › «RF-46 · P1 · C3 · el descartado del Diagnóstico también declara la oferta» (verde)
- C4 → `src/lib/lead.test.ts` › «RF-46 · P1 · C4 · declarar la oferta no cambia lo que va a HubSpot» (verde)
- C5 → `src/lib/embudo-oferta.test.ts` › «RF-46 · P1 · C5 · /empezar ve la misma agenda y la misma página de gracias» (verde)
- C6 → `src/lib/embudo-oferta.test.ts` › «RF-46 · P1 · C6 · las 4 llamadas de Funnel llevan la oferta del flujo» (verde); `Funnel.tsx` y `page.tsx` sin cambios en el diff
- C7 → **no hecho** (BLOQUEADO, abajo). Los `grep -cF` de la spec dan hoy `0`.

Verificación en local:
- `pnpm exec vitest run src/lib/embudo-oferta.test.ts src/lib/lead.test.ts src/lib/embudo.test.ts src/lib/integracion-escritura.test.ts src/lib/supabase.test.ts src/lib/calendly.test.ts` → 6 archivos, 84 tests en verde.
- `pnpm exec vitest run` (suite entera) → 36 archivos, 408 tests en verde.
- `pnpm typecheck` → sin errores · `pnpm exec eslint src/lib/embudo.ts` → sin avisos.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/82/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- ninguno (vuelta 1)

## Desvíos
- **C7 no aplicado.** La spec pone en §4 la fila de RF-46 de `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` y `docs/brain/spec-mapa.md`, pero `docs/_md/**` está en la tabla `FIJAS` del candado del constructor: el constructor no puede escribirla y la regla es `BLOQUEADO`, no rodearlo. Choque entre la spec de la tarea y el candado: gana el candado. Para cerrarlo, quien pueda escribir la Spec (el director o Sergio) aplica en la línea 295, en un solo cambio:
  - columna «Requisito»: `` usa los de `landing.ts`: `/empezar` no cambia | `` → `` usa los de `landing.ts`: `/empezar` no cambia lo que ve la persona y cada `POST /api/lead` suyo lleva `oferta: "diagnostico"` | `` (el ancla con ` |` final aparece una sola vez en la Spec);
  - columna «Criterio verificable»: `` («el flujo de escritura manda oferta en las 4 llamadas») `` → `` («el flujo de escritura manda oferta en las 4 llamadas», «el Diagnóstico manda oferta diagnostico en las 4 llamadas») `` (aparece una sola vez);
  - después `pnpm spec:mapa` y `pnpm spec:check` (salida 0), y los dos `grep -cF` de C7 deben dar `1`.
- Lo de la app (C1–C6) no depende de C7: puede seguir al gate apenas se aplique la línea de la Spec.

## Tests que creo mal (no los toqué: decide el aprobador)
- ninguno

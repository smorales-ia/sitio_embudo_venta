# Construcción · tarea 4 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| docs/arquitectura-peldanos.md | M | línea 253: dueño `smorales-ia/sitio_embudo_venta`, Railway en la cuenta de la fábrica (sin workspace `iapro`), sin Supabase ni la aclaración del nombre ocupado |
| docs/decisiones-equipo.md | M | línea 24: `iapro-cl/sitio_embudo_venta` → `smorales-ia/sitio_embudo_venta` |
| docs/plan-peldano-1.md | M | línea 15 («Repo en `smorales-ia/sitio_embudo_venta`») y línea 32 («cuentas de GitHub (`smorales-ia`)») |

## Criterios → cómo se verificó (carril sin código, sin vitest)
- C1 → `grep -rn "iapro-cl" docs`: sin salida, código 1.
- C2 → grep exacto de la spec: una línea, la 24.
- C3 → los dos `grep -c` de la spec: `1` y `1`.
- C4 → grep exacto de la spec: una línea, la 253.
- C5 → `git diff --numstat -- docs src content` (cambios aún sin commitear): `1 1 arquitectura-peldanos`, `1 1 decisiones-equipo`, `2 2 plan-peldano-1`; nada en `src/` ni `content/`. Contra `origin/dev...HEAD` saldrá igual cuando el director haga el commit.
- C6 → `pnpm brain:check`: código 0, sin errores (solo avisos `[tamano]` de agentes, preexistentes y ajenos a la tarea).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno. Las demás menciones de Supabase y «workspace `iapro`» quedan como están (spec §3 NO y §8). P1 (nombre de la cuenta de Railway) sigue abierta para `<responsable>`; no bloquea.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno (no hay tests: carril sin código).

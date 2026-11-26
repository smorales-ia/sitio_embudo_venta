VEREDICTO: PASA

# Auditoría ciega · tarea 4 · vuelta 1

Rama `fabrica/4-actualiza-dueno-repo-documentos` contra `origin/dev` (HEAD `6110942`). Leí solo `01-spec.md`, las skills de proyecto y la referencia de la fábrica; todo lo de abajo lo medí yo en este turno (26-nov-2026).

## Criterios

| Criterio | Resultado | Evidencia |
|---|---|---|
| C1 · sin `iapro-cl` en `docs` | OK | `grep -rn "iapro-cl" docs` → sin salida, código 1. También sin coincidencias en todo el repo fuera de `.fabrica`, `.git` y `node_modules` (código 1). |
| C2 · fila del repo en `docs/decisiones-equipo.md` | OK | `grep -n "^| Repo .smorales-ia/sitio_embudo_venta. (privado) y .gh. con sesión iniciada | El código vive aquí; no hace falta otro repo |$" docs/decisiones-equipo.md` → una sola línea: `24:`. |
| C3 · fila 3 y punto 2 de `docs/plan-peldano-1.md` | OK | `grep -c "Repo en .smorales-ia/sitio_embudo_venta., proyectos en Railway y Supabase (workspace .iapro.), Doppler y Sentry listos" docs/plan-peldano-1.md` → `1`; `grep -c "^2\. \*\*Etapa 3:\*\* cuentas de GitHub (.smorales-ia.), Railway, Supabase, Doppler y Sentry, con sesión iniciada en las CLI\.$" docs/plan-peldano-1.md` → `1`. |
| C4 · párrafo de la línea 253 de `docs/arquitectura-peldanos.md` | OK | `grep -n "^Este embudo es de iapro: repo .smorales-ia/sitio_embudo_venta. en GitHub y proyecto en la cuenta de Railway donde corren los proyectos de la fábrica\.$" docs/arquitectura-peldanos.md` → una sola línea: `253:`. `grep -c "Este embudo es de iapro:"` → `1` (no quedó otro párrafo con ese arranque). No nombra Supabase, «workspace `iapro`» ni `iapro-cl` (C1). |
| C5 · solo las líneas de C2–C4 cambian en `docs`, nada en `src/` ni `content/` | OK | `git diff --numstat origin/dev...HEAD -- docs src content ':(exclude).fabrica'` → exactamente `1 1 docs/arquitectura-peldanos.md`, `1 1 docs/decisiones-equipo.md`, `2 2 docs/plan-peldano-1.md`. |
| C6 · gate en verde, `brain:check` incluido | OK | `pnpm brain:check` → código 0 (solo avisos `[tamano]` y `[excepcion-nucleo]` sobre `.claude/**`, que el diff no toca: preexistentes en `dev`). Resto del gate liviano abajo. |
| CE1–CE4 (`alcance.mjs verificar 4`) | OK | Salida literal: `CE1 OK · 22 archivos, todos en la spec o en .fabrica/tareas/4/` · `CE2 OK · ninguna línea agregada calza con un patrón de secreto` · `CE3 OK · brain:check sin errores` · `Carril según el diff: sin-codigo (revisores: seguridad, codigo)` · `Criterios estándar: CUMPLE` (código 0). CE4 no aplica: sin plantillas copia de producción. |

## Alcance

`git diff --name-status origin/dev...HEAD -- . ':(exclude).fabrica'`:

| Archivo del diff | Dentro / fuera |
|---|---|
| `docs/arquitectura-peldanos.md` (M, 1/1) | dentro (§4; solo la línea 253) |
| `docs/decisiones-equipo.md` (M, 1/1) | dentro (§4; solo la línea 24) |
| `docs/plan-peldano-1.md` (M, 2/2) | dentro (§4; solo las líneas 15 y 32) |

Ningún archivo fuera de §4. Las otras menciones de Supabase y «workspace `iapro`» (líneas 244–251 de la arquitectura, 15 y 32 del plan) siguen tal cual, como manda el alcance NO.

## Reglas duras

- `reglas-proyecto` (auditor): `docs/decisiones-equipo.md` «sin cambios salvo que el alcance lo pida». El alcance SÍ lo pide (línea 24, solo el dueño del repo); el diff cambia esa única línea y no toca ninguna decisión de producto. `content/legal/` intacto.
- Carpeta de la Spec (`docs/_md/**`), `docs/brain/**`, `factory.config.json`, `README.md`, `CLAUDE.md`, `.claude/`, `.github/`, `package.json`, lockfile, `src/`, `content/`: `git diff --stat origin/dev...HEAD -- <esas rutas>` → vacío, intactos (R4).
- `plataforma-datos` / `plataforma-automatizacion` / `stack-app`: sin código, sin secretos, sin variables públicas; nada que mirar. CE2 en OK.
- Dueño del repo coherente con `repo.github` de `factory.config.json` (`smorales-ia/sitio_embudo_venta`).
- Sin textos de interfaz, sin datos personales (solo nombres públicos de cuenta).

## Comandos que corrí (carril `sin-codigo` → `gate.liviano` de la config: `test:hooks`, `brain:check`, `spec:check`)

| Comando | Resultado |
|---|---|
| `git fetch origin dev` · `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` | 3 archivos, 4 hunks (los de arriba) |
| `node scripts/fabrica/alcance.mjs verificar 4` | `Criterios estándar: CUMPLE`, código 0 |
| `pnpm brain:check` | código 0; avisos de tamaño en agentes de `.claude/agents/` y citas exceptuadas, preexistentes |
| `pnpm spec:check` | `✔ docs/brain/spec-mapa.md al día (sha a7dd60c618912432)` · `100 archivos revisados · 0 errores · 0 avisos`, código 0 |
| `node --test ".claude/hooks/*.check.mjs" "scripts/fabrica/*.check.mjs"` (= `pnpm test:hooks`) | `# tests 948 · # pass 922 · # fail 0 · # cancelled 0 · # skipped 26`, código 0, 1 137 s (~19 min; `gate.yml:59` ya lo documenta como ~21 min) |

`pnpm typecheck`, `pnpm test`, `pnpm lint` y `pnpm build` no los repetí: el carril es `sin-codigo` (solo `.md`, DF-023) y el diff no toca código, páginas, configuración ni dependencias.

## FAIL

Ninguno.

## Nota operativa (no afecta el veredicto)

`test:hooks` supera el tope de 10 min de una llamada de Bash: en mi primer intento se cortó a los 5 min y en el segundo maté por error mi propia corrida al limpiar procesos colgados. Lo correcto es lanzarlo con `nohup` a un log y sondear el resumen (`# pass` / `# fail`) cada pocos minutos. Queda en la captura.

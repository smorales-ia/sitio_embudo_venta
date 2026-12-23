VEREDICTO: PASA

# Auditoría ciega · tarea 86 · vuelta 1

Rama `fabrica/86-registro-migraciones-supabase-produccion` · HEAD `d2d299d` · base `origin/dev` `47cc848` · merge-base `7f74bfe`.

## Hallazgo principal (no es FAIL, pero hay que saberlo)
`git diff origin/dev...HEAD -- . ':(exclude).fabrica'` está **vacío**: los tres archivos de §4 (`docs/brain/migraciones-aplicadas.md`,
`docs/brain/reglas/migraciones.md` y la fila del `docs/brain/INDICE.md`) ya están en `dev` por el PR #101 (commits `70ffdd7`
«aplica lo que el candado le niega a la fábrica (#82, #86, #87)» y `686f7e6`), anteriores al merge-base. `git diff origin/dev HEAD --stat`
sobre esos tres archivos da 0 líneas: HEAD y `dev` son idénticos en ellos. Este PR aporta solo `.fabrica/tareas/86/**` (21 archivos).
Los Cn los medí sobre el árbol de HEAD, que es el mismo contenido que tiene `dev`.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 86`, salida literal)
```
CE1 OK · 21 archivos, todos en la spec o en .fabrica/tareas/86/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: CUMPLE
```
CE4 no aplica (no toca `plantillas/produccion/**`). El carril «completo» sale de `scripts/fabrica/alcance.mjs:108`
(«no hay archivos que clasificar»: el diff de producto está vacío), no de código tocado; por eso corrí igual el gate completo
menos `build` (no hay páginas, config ni dependencias en el diff).

## Criterios del cambio
| Cn | Veredicto | Evidencia (comando → salida, desde la raíz) |
|---|---|---|
| C1 | OK | `for f in supabase/migrations/*.sql; do grep -c "^\| .$f. \|" docs/brain/migraciones-aplicadas.md; done` → `1` `1` `1` · `grep -cE '^\| .supabase/migrations/' …` → `3` · `ls supabase/migrations/*.sql \| wc -l` → `3`. Filas en `docs/brain/migraciones-aplicadas.md:13-15` |
| C2 | OK | `grep -cE '^\| .supabase/migrations/[0-9]{14}_[a-z_]+\.sql. \| aplicada \| 16-dic-2026 \|' docs/brain/migraciones-aplicadas.md` → `3` |
| C3 | OK | `` grep -cF '`pendiente`' `` → `1` · `` grep -cF '`aplicada`' `` → `1` · `grep -c 'RO-02'` → `1` · `grep -cF '](reglas/migraciones.md)'` → `1` · `grep -cF 'embudo-iapro'` → `1` (`docs/brain/migraciones-aplicadas.md:4-9`) |
| C4 | OK | `grep -ciE 'supabase\.co\|postgres(ql)?://\|sb_secret_\|sb_publishable_\|password\|contraseña\|ymoppdobhtffxoojkskt\|eyJ' …` → `docs/brain/migraciones-aplicadas.md:0` · `docs/brain/reglas/migraciones.md:0` |
| C5 | OK | `grep -c '^- \*\*RO-02\*\* · ' docs/brain/reglas/migraciones.md` → `1` · `grep -cE '^\s*-\s+(\S+\s+)?\*\*RO-[0-9]+'` → `1` · `Síntoma:` → `1` · `Causa:` → `1` · `Regla:` → `1` · `Desde 2026-12-16, #86` → `1` (`docs/brain/reglas/migraciones.md:3-11`) |
| C6 | OK | `en el mismo PR` → `1` · `` `pendiente` `` → `2` · `` `aplicada` `` → `1` · `` de `dev` a `main` `` → `1` · `](../migraciones-aplicadas.md)` → `1` (`docs/brain/reglas/migraciones.md:7-11`) |
| C7 | OK | `grep -cF '](migraciones-aplicadas.md)' docs/brain/INDICE.md` → `1` · `grep -cF '](reglas/migraciones.md)' docs/brain/INDICE.md` → `1` (`docs/brain/INDICE.md:14-15`) · `git diff origin/dev...HEAD -- docs/brain/INDICE.md ':(exclude).fabrica' \| grep -c '^-[^-]'` → `0` |
| C8 | OK | `pnpm brain:check \| grep -cE 'RO: 2 vigentes .*máxima RO-2 ·'` → `1` · `pnpm brain:check \| grep -cE '\[ro-(salto\|duplicada)\]'` → `0` |

Observación sobre C7: el criterio da 0 de forma trivial porque esta rama no cambia el INDICE. Miré el commit que sí lo trajo a `dev`
(`git show 70ffdd7 -- docs/brain/INDICE.md`): agrega las dos filas de #86 y además reescribe la fila «Automatización» (una línea `-`,
una `+`); ese cambio es del issue #87 dentro del mismo PR #101, ya mergeado en `dev`, y no pertenece al diff de esta tarea. No es FAIL
de #86; queda dicho para quien revise el PR.

## Alcance (archivo del diff → dentro / fuera)
`git diff origin/dev...HEAD --name-only`: los 21 archivos son `.fabrica/tareas/86/**` (informes, capturas, `estado.json`, `issue.md`,
`bibliotecario.md`) → todos dentro (carpeta de la tarea). Fuera de `.fabrica`: ningún archivo. Nada fuera de alcance.
Alcance NO comprobado: `supabase/migrations/` idéntico en `origin/dev` y HEAD (`git ls-tree origin/dev supabase/migrations/` → los
mismos 3 archivos); sin scripts, workflows ni pruebas nuevas; `.claude/`, `plataformas/`, `scripts/fabrica/riesgo.mjs`,
`factory.config.json`, `docs/_md/`, `docs/brain/spec-mapa.md`, `docs/aprendizajes.md`: ausentes del diff.

## Reglas duras
- `docs/decisiones-equipo.md`, `content/legal/**`, `docs/_md/**`, `docs/brain/spec-mapa.md`: `git diff origin/dev...HEAD --name-only -- …` → 0 archivos. Intactos (R4).
- Sin secretos ni ref del proyecto en el registro ni en la regla (C4, CE2). El proyecto se nombra `embudo-iapro` con enlace a `infra-y-cuentas.md` §3, sin URL (skill `plataforma-datos`: la fábrica nunca habla con producción).
- Sin citas FA/DF en los dos archivos del brain: `grep -nE '\b(FA|DF)-[0-9]+' …` → ninguno.
- RO-02 es la única RO nueva y la numeración sigue a RO-01 sin salto (`grep -rnE '\*\*RO-[0-9]+\*\*' docs/brain/reglas/` → `spec.md:3` RO-01, `migraciones.md:3` RO-02).
- Nada de la app cambia: Supabase sigue siendo la fuente principal, HubSpot la copia, n8n solo transporta.

## Comandos corridos por mí (nube, `node_modules` presente)
| Comando | Resultado |
|---|---|
| `TZ=UTC pnpm test` | `Test Files 36 passed (36)` · `Tests 408 passed (408)` · exit 0 |
| `pnpm typecheck` | `✓ Types generated successfully` · tsc sin errores · exit 0 |
| `pnpm test:hooks` | `pass 1021 · fail 0 · skipped 28` · exit 0 |
| `pnpm brain:check` | sin ERROR; solo avisos `[excepcion-nucleo]` y `[tamano]` de `.claude/**` que ya estaban en `dev` · `RO: 2 vigentes` |
| `pnpm spec:check` | `✔ docs/brain/spec-mapa.md al día` · `114 archivos revisados · 0 errores · 0 avisos` · exit 0 |
| `node scripts/fabrica/alcance.mjs verificar 86` | `Criterios estándar: CUMPLE` |
| `pnpm build` | no corrido: el diff no toca páginas, `next.config.ts` ni dependencias |

## FAIL
Ninguno.

VEREDICTO: PASA

# Auditoría ciega · tarea #172 · vuelta 1

- Commit auditado: `f9cbbba` · base: `origin/dev` (`c948094`) · fecha: 2026-12-31
- Diff medido: `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` → 3 archivos, +49 / −3
- Leído: `01-spec.md`, Spec §6.1 (líneas 286–301 por el mapa), `src/components/SiteHeader.tsx`, `src/lib/sitio.ts`,
  `src/lib/sitio.test.ts`, `src/app/layout.tsx` (monta `SiteHeader` una vez), `next.config.ts` (sin `trailingSlash`).

## Criterios del cambio

| Criterio | Resultado | Evidencia |
|---|---|---|
| C1 `/escritura/empezar` → `/escritura` | OK | `src/lib/sitio.ts:38-39` (`ruta === "/escritura" \|\| ruta.startsWith("/escritura/")`); test `src/lib/sitio.test.ts:50-52` pasa |
| C2 `/escritura/gracias` → `/escritura` | OK | `src/lib/sitio.test.ts:54-56` pasa (22/22 en el archivo) |
| C3 `/empezar` y `/gracias` → `/empezar` | OK | `src/lib/sitio.test.ts:58-62` pasa; la función devuelve `/empezar` en el `else` |
| C4 `/escritura/videos`, `/escritura/empezar/`, `/escritura` → `/escritura` | OK | `src/lib/sitio.ts:37` quita la barra final con `replace(/(.)\/+$/, "$1")` (misma regex que `esRutaDelSitio`); test `src/lib/sitio.test.ts:64-68` pasa |
| C5 `/agendar`, `/legal/privacidad`, `/`, `/escrituras`, `/escritura-otra`, `null`, `undefined` → `/empezar` | OK | `startsWith("/escritura/")` exige la barra, así `/escrituras` y `/escritura-otra` no califican; `pathname ?? ""` cubre `null`/`undefined`; test `src/lib/sitio.test.ts:70-75` pasa |
| C6 `SiteHeader.tsx` importa `inicioDeLaOferta` desde `@/lib/sitio`, usa `href={inicioDeLaOferta(pathname)}`, sin `href="/empezar"`, conserva `href="/"` | OK | `src/components/SiteHeader.tsx:8` (import), `:55` (`href={inicioDeLaOferta(pathname)}`), `:21` (`href="/"` en la rama del sitio); `grep -rn 'href="/empezar"' src/components` → ninguno; test `src/lib/sitio.test.ts:77-83` pasa |
| C7 `pnpm vitest run src/lib/sitio.test.ts` código 0 y `grep -cE "fetch\|https?://" src/lib/sitio.test.ts` = 0 | OK | Salida: `Test Files  1 passed (1)` · `Tests  22 passed (22)` · rc=0; grep → `0` |

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 172`, salida literal)

```
CE1 OK · 28 archivos, todos en la spec o en .fabrica/tareas/172/
CE2 OK · ninguna línea agregada con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: CUMPLE
```

CE4 no aplica (el diff no toca `plantillas/produccion/**`). Los avisos `[tamano]` de `.claude/agents/*.md` vienen de la
rama base (el diff no toca `.claude/`); `pnpm brain:check` termina con rc=0.

## Alcance

| Archivo del diff | Dentro / fuera | Nota |
|---|---|---|
| `src/lib/sitio.ts` | dentro (§4) | solo agrega y exporta `inicioDeLaOferta`; `RUTAS_SITIO`, `esRutaDelSitio`, `enlaceAgendar`, `utmSitio` sin cambios |
| `src/components/SiteHeader.tsx` | dentro (§4) | cambia solo el import y el `href` del wordmark de la rama del embudo; clases, `aria-label`, texto «iapro» y la rama del sitio intactos |
| `src/lib/sitio.test.ts` | dentro (§4) | un `describe` nuevo con C1–C6; los tests previos no cambian |

Alcance NO respetado: ningún texto de `src/content/`, ningún estilo, ningún UTM en el enlace, ni `next.config.ts`, footer u
otras pantallas tocadas.

## Reglas duras

- Spec (`docs/_md/**`), `docs/decisiones-equipo.md`, `content/legal/`, `src/content/`: sin cambios
  (`git diff --quiet origin/dev...HEAD -- docs/_md docs/decisiones-equipo.md content/legal src/content` → limpio).
- Sin secretos ni `NEXT_PUBLIC_*` nuevos; sin dependencias nuevas (`package.json` fuera del diff).
- `stack-app`: lógica pura en `src/lib/` con su prueba co-ubicada `src/**/*.test.ts`; sin servicios reales (grep de C7 = 0).
- `plataforma-datos` / `plataforma-automatizacion`: no aplican (no toca API, Supabase, HubSpot ni n8n).
- `reglas-proyecto`: el componente no agrega texto nuevo; el enlace es una ruta interna sin datos personales. El cambio cumple
  la Spec §6.1 («En `/escritura/*` el wordmark «iapro» lleva a `/escritura`; en el resto del sitio, a `/empezar`»).
- Observación menor, fuera de alcance y preexistente: el `aria-label` «iapro, ir al inicio» vive literal en
  `src/components/SiteHeader.tsx:21` y `:57`, no en `src/content/`. Ya estaba así en `origin/dev`; la spec lo excluye
  (§3 NO «ningún texto»). No es FAIL de esta tarea.

## Comandos que corrí (medidos por mí, no leí `04-gate.json`)

| Comando | Resultado |
|---|---|
| `pnpm typecheck` | rc=0 (`next typegen` + `tsc --noEmit` sin errores) |
| `pnpm lint` | rc=0 · 0 errores, 25 warnings preexistentes (`_ms` sin usar en otros archivos); `eslint` sobre los 3 archivos del diff → rc=0 sin avisos |
| `TZ=UTC pnpm test` | rc=0 · `Test Files 54 passed (54)` · `Tests 655 passed (655)` |
| `pnpm vitest run src/lib/sitio.test.ts` | rc=0 · 1 archivo, 22 tests |
| `pnpm test:hooks` | rc=0 |
| `pnpm brain:check` | rc=0 (avisos `[tamano]` de la rama base) |
| `pnpm spec:check` | rc=0 · `117 archivos revisados · 0 errores · 0 avisos` |
| `pnpm build` | rc=0 · `/escritura/gracias`, `/escritura/videos`, `/gracias`, `/legal/*` compilan |
| `grep -cE "fetch\|https?://" src/lib/sitio.test.ts` | `0` |

## FAIL

Ninguno.

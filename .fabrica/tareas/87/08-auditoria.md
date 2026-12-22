VEREDICTO: FALLA

# Auditoría ciega · tarea 87 · vuelta 1

Rama auditada: `fabrica/87-spec-marca-pendiente-construido` (HEAD `1033aed`), contra `origin/dev` (merge-base `7f74bfe`,
que es el merge del PR #101). Medido el 2026-12-21 en la nube.

## Lo central, en una frase
La rama **no cambia nada fuera de `.fabrica/`**: `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` está vacío. El
estado que la spec pide para la Spec ya vive en `origin/dev` (commits `70ffdd7` del 18-dic, `5798966` del 21-dic y el PR
#101 `claude/spec-87-construido`, mezclado a `dev` el 21-dic a las 18:58 UTC, autor smorales-ia), y el commit de
construcción `8f70f8d` tocó solo archivos de `.fabrica/`. Por eso el estado final de la Spec cumple C1–C4 y C6(a), pero
C5 y C6(b) —que miden el cambio que la rama aporta— no se cumplen como están escritos: miden 0 líneas donde la spec
exige 12 y 1. No se arregla con otra vuelta (no hay nada que cambiar en la Spec): es una decisión del director o de Sergio.

| Criterio | OK / FAIL | Evidencia (ruta:línea o comando) |
|---|---|---|
| C1 | OK | `git ls-tree -r --name-only origin/main -- src/lib/integracion-cerebro.test.ts` → imprime la ruta (tanda A está en `main`) · `grep -cE '^\| (RF-42\|RF-43\|RF-44\|RF-50\|RN-15\|RN-16) \|.*\| construido \(17-dic-2026\) \|' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `6` (líneas 281–283, 287–288, 299) |
| C2 | OK | `git ls-tree -r --name-only origin/main -- src/lib/integracion-escritura.test.ts` → imprime la ruta (tanda B está en `main`) · `grep -cE '^\| (RF-45\|RF-46\|RF-47\|RF-48\|RF-49\|RN-17) \|.*\| construido \(17-dic-2026\) \|' …` → `6` (líneas 294–298, 303) |
| C3 | OK | `grep -cE '^\| (RF-4[2-9]\|RF-50\|RN-1[5-7]) \|.*\| pendiente \|' …` → `0` |
| C4 | OK | `grep -cE '^\| (RF-5[1-9]\|RN-1[89]\|RN-2[0-3]) \|.*\| pendiente \|' …` → `15` |
| C5 | FAIL | `git diff --numstat origin/dev...HEAD -- docs/_md/Embudo_iapro_Especificacion_v0_4_0.md ':(exclude).fabrica'` → **(vacío)**; la spec exige `12	12	docs/_md/…`. El word-diff (`-U0 --word-diff=porcelain … \| sort \| uniq -c`) también sale vacío: ni `-pendiente` ni `+construido (17-dic-2026)`. Dicho de otro modo: la rama no quita ni agrega una palabra en la Spec |
| C6 (a) `spec:check` | OK | `pnpm spec:check; echo $?` → `✔ docs/brain/spec-mapa.md al día (sha ad9d65a48bdde43f)` · `114 archivos revisados · 0 errores · 0 avisos` · `rc=0` |
| C6 (b) mapa regenerado en la rama | FAIL | `git diff --numstat origin/dev...HEAD -- docs/brain/spec-mapa.md ':(exclude).fabrica'` → **(vacío)**; la spec exige `1	1	docs/brain/spec-mapa.md`. El mapa de la rama es el mismo que el de `origin/dev` |
| CE1–CE4 (`node scripts/fabrica/alcance.mjs verificar 87`) | OK | `CE1 OK · 22 archivos, todos en la spec o en .fabrica/tareas/87/` · `CE2 OK · ninguna línea agregada calza con un patrón de secreto` · `CE3 OK · brain:check sin errores` · `Criterios estándar: CUMPLE` · (CE4 no aplica: no toca plantillas de producción). Nota: dice `Carril según el diff: completo`, aunque fuera de `.fabrica` el diff es vacío |
| Alcance (solo archivos de 01-spec.md) | OK | `git diff --name-only origin/dev...HEAD -- . ':(exclude).fabrica'` → vacío: ningún archivo fuera de alcance. Los 22 archivos de CE1 son todos de `.fabrica/tareas/87/` |
| Reglas duras (sección «auditor» de las skills) | OK | `git diff --stat origin/dev...HEAD -- docs/decisiones-equipo.md content/legal ':(exclude).fabrica'` → vacío (intactos). Carpeta de la Spec (`docs/_md/`) sin cambios respecto de `dev`. Sin secretos (CE2), sin código, sin componentes, sin mensajes nuevos |

## Comandos que corrí y su resultado
- `git fetch origin dev main` → OK.
- `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` → vacío (sin un solo archivo).
- `git merge-base origin/dev HEAD` → `7f74bfe` = «Merge pull request #101 from smorales-ia/claude/spec-87-construido».
- `git diff --numstat 7f74bfe^1 7f74bfe -- . ':(exclude).fabrica'` → `6 6 docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` ·
  `3 3 docs/brain/reglas/migraciones.md` · `1 1 docs/brain/spec-mapa.md`; su word-diff de la Spec: solo `6 -en dev` (pasó
  `construido en dev (17-dic-2026)` → `construido (17-dic-2026)` en 6 filas). Las otras 6 filas y la fecha ya venían de
  `70ffdd7` («aplica lo que el candado le niega a la fábrica (#82, #86, #87)») y `5798966` («la tanda B pasa a “construido”
  en la Spec (#87)»), ambos en `origin/dev`.
- `git show --stat 8f70f8d -- docs src supabase n8n content` → vacío: el commit de construcción solo tocó `.fabrica/`.
- `git diff --numstat origin/main HEAD -- docs/_md docs/brain/spec-mapa.md ':(exclude).fabrica'` → `6 6 Spec` · `1 1 mapa`
  (lo que `main` todavía no tiene es solo lo del PR #101, que ya está en `dev`; esta rama no suma nada a eso).
- `node scripts/fabrica/alcance.mjs verificar 87` → `Criterios estándar: CUMPLE` (salida arriba).
- `pnpm spec:check` → verde, `rc=0`.
- `pnpm brain:check` → `rc=0` (solo avisos de tamaño y de excepción de núcleo, ninguno es error).
- `pnpm test:hooks` → `1049 tests · 1021 pass · 0 fail · 28 skipped`, `rc=0`.
- `pnpm typecheck` → `✓ Types generated successfully`, `rc=0`.
- `TZ=UTC pnpm test` → `36 archivos · 408 tests · todos verdes`, `rc=0`.
- `pnpm build` no corrido: el diff no toca páginas, configuración ni dependencias (no toca nada).
- Metadata por REST: PR #90 (esta rama) está `open`, `draft: true`, título `[BLOQUEADO] docs: …`; PR #101 `closed`,
  `merged_at 2026-12-21T18:58:04Z`, base `dev`.

## FAIL
- **C5 · causa:** la rama no cambia la Spec respecto de `origin/dev` (numstat vacío; la spec exige `12 12`). El cambio
  que la tarea debía hacer ya está en `dev` por otra vía (commits `70ffdd7`, `5798966` y PR #101 de smorales-ia). Archivo:
  `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`. No es un defecto de la Spec (su estado final es el correcto, C1–C4
  OK): es que esta rama no entrega lo que su spec dice que entrega.
- **C6 (b) · causa:** misma raíz; `docs/brain/spec-mapa.md` de la rama es idéntico al de `dev` (numstat vacío; la spec
  exige `1 1`). `spec:check` sí está verde (C6 a).

## Qué sigue (para el director y Sergio; no lo decide el auditor)
- La premisa de la tarea ya se cumplió en `dev` antes de construir (FA-48). Una vuelta de construcción no puede producir
  un diff de 12 líneas sin deshacer primero lo que `dev` ya tiene, así que no tiene sentido pedirla.
- Opciones que veo: (1) cerrar la tarea 87 como «ya aplicado en dev por #101» y el PR #90 sin mezclar o mezclando solo
  los informes de `.fabrica/tareas/87/`; (2) reescribir C5/C6(b) para que midan el estado final (lo que hoy miden C1–C4 y
  C6 a) en vez del diff de la rama. Cualquiera de las dos es decisión fuera del alcance del auditor.
- Las preguntas P1–P5 de la spec siguen vigentes para Sergio; P1 quedó de hecho respondida en `dev`: las 12 filas dicen
  `construido (17-dic-2026)` y los archivos de integración de las dos tandas están en `origin/main`, así que el texto
  calza con la nota metodológica (línea 18).

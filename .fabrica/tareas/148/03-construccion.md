# Construcción · tarea 148 · vuelta 1
BLOQUEADO: el candado del constructor cierra todos los tests del repo porque `.fabrica/tareas/79/` está en `dev` sin `estado.json` ni `02-pruebas.md` (la toma por activa y sin lista legible); esta tarea solo cambia tests, así que no se puede construir nada hasta que el director arregle esa carpeta

Estado: BLOQUEADO — candado: `.fabrica/tareas/79/` sin `estado.json` deja bajo candado todo `*.test.ts`

## Qué pasó
- Las 15 ediciones (una por lectura sin normalizar) salieron negadas por `.claude/hooks/candado.mjs` con el mismo
  motivo: «`src/lib/<x>.test.ts` es un test de la etapa 2 (bajo candado: la tarea 79 no tiene una lista de tests
  legible en 02-pruebas.md)». No reintenté ni rodeé el permiso (FA-141).
- Causa medida: `testsDeEtapa2` (`.claude/hooks/candado.mjs:177-195`) recorre cada carpeta de `.fabrica/tareas/`; si
  no tiene `estado.json` la cuenta como activa (`etapa = null`), y si además no tiene `02-pruebas.md` pone
  `todos = true`: todos los tests quedan bajo candado. `.fabrica/tareas/79/` está en git (commit `2bb7eb8`, en
  `origin/dev`) con solo `03-construccion.md`, `05-rev-seguridad.json` y 3 capturas: sin `estado.json` ni
  `02-pruebas.md`. Todas las demás carpetas de tareas están en `cerrada`, salvo la 148.
- Árbol de trabajo sin cambios en `src/` (`git status --short` solo muestra este informe).

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| — | — | ninguno: el candado negó todas las ediciones |

Los que iba a tocar (el mismo cambio en cada uno: agregar `.replace(/\r\n/g, "\n")` después del `readFileSync(…, "utf8")`):
`src/lib/escritura.test.ts:16`, `src/lib/avisos.test.ts:89`, `src/lib/email/rutas.test.ts:655` y `:659`,
`src/lib/embudo-oferta.test.ts:71`, `:81` y `:121`, `src/lib/migracion-crm-negocio.test.ts:13`,
`src/lib/migracion-escritura.test.ts:10`, `src/lib/migracion-lead-correo.test.ts:10`,
`src/lib/migracion-lead-por-email.test.ts:9`, `src/lib/ofertas/escritura.test.ts:120` y, fuera de §4,
`src/lib/correos/segmentos.test.ts:422`, `src/lib/migracion-campana-segmentos.test.ts:10`, `src/lib/sitio.test.ts:78`.

## Criterios → test que lo cubre
- C1 → `src/lib/fin-de-linea.test.ts` › «C1 · toda lectura de texto de un test normaliza el fin de línea»: sigue en
  rojo, con 15 incumplimientos (medido: `pnpm exec vitest run src/lib/fin-de-linea.test.ts` → 1 fallido, 1 pasado).
- C2 → `src/lib/fin-de-linea.test.ts` › «C2 · el barrido encuentra las lecturas y el detector distingue»: verde.
- C3 y C4: sin cambios que medir.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno aplicado. Previsto, y lo dejo dicho para la próxima pasada: la spec quedó vieja tras la mezcla de `dev`
  (aviso del probador en `02-pruebas.md`). Hoy son 15 lecturas, no 12, y C1 (`[]`) no se cumple sin tocar 3 tests
  que no están en §4 (`src/lib/correos/segmentos.test.ts`, `src/lib/migracion-campana-segmentos.test.ts`,
  `src/lib/sitio.test.ts`). Eso choca con CE1 y con C4 («exactamente 12»), y las líneas de C1, C2 y C4 cambiaron
  (`email/rutas.test.ts` 704/708 → 655/659; `sitio.test.ts` 102/106 → 139/143).

## Qué hace falta para seguir (todo junto, FA-189)
1. **Destrabar el candado** (director o responsable; no es decisión de producto): darle a `.fabrica/tareas/79/` un
   `estado.json` con `etapa: "cerrada"` (con `scripts/fabrica/estado.mjs`, que es quien lo escribe) o quitar esa
   carpeta huérfana de `dev`. Propuesta para la fábrica: que `testsDeEtapa2` trate una carpeta sin `estado.json` como
   inactiva (o la ignore), no como activa: una carpeta de capturas sola hoy cierra todos los tests de cualquier tarea.
2. **Rehacer la spec** (redactor-spec) con la medición de hoy: §4 con los 12 archivos, C1 con las 15 lecturas y sus
   líneas, C2 con `sitio.test.ts:139` y `:143`, C4 con «exactamente 15».
3. Relanzar la construcción: el cambio es el mismo de una línea en las 15 lecturas.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. `src/lib/fin-de-linea.test.ts` está bien: su C1 refleja el árbol de hoy (15).

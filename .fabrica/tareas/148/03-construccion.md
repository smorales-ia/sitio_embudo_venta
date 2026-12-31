# Construcción · tarea 148 · vuelta 1
BLOQUEADO: el candado del constructor cierra los 12 tests a modificar porque el propio 02-pruebas.md de esta tarea los nombra (tabla del aviso y lista de C1), y el candado toma como bloqueada toda ruta de test que aparezca en cualquier parte de ese archivo, no solo en su sección «Candado»

Estado: BLOQUEADO — candado: `02-pruebas.md` de la 148 nombra los 12 tests de §4 y el candado los cierra todos

## Qué pasó
- Esta vez la spec ya estaba al día (15 lecturas, 12 archivos en §4) y el bloqueo de la carpeta 79 ya no está:
  `testsDeEtapa2` devuelve `todos: false`.
- Las 15 ediciones (una por lectura, la misma línea con `.replace(/\r\n/g, "\n")` agregado) salieron negadas por
  `.claude/hooks/candado.mjs` con «`src/lib/<x>.test.ts` es un test de la etapa 2 (bajo candado)», esta vez sin el
  motivo de «todos». No reintenté ni rodeé el permiso (FA-141).
- Causa medida (FA-04): la única tarea activa es la 148, y `rutasDeTests` sobre su `02-pruebas.md` devuelve 18 rutas
  (comando: `node -e` que importa `testsDeEtapa2`/`rutasDeTests` de `.claude/hooks/candado.mjs` y los aplica a cada
  carpeta activa):
  `src/lib/correos/segmentos.test.ts`, `src/lib/migracion-campana-segmentos.test.ts`, `src/lib/sitio.test.ts`,
  `email/rutas.test.ts`, `correos/segmentos.test.ts`, `migracion-campana-segmentos.test.ts`, `sitio.test.ts`,
  `conversion.test.ts`, `src/lib/fin-de-linea.test.ts`, `src/lib/avisos.test.ts`, `avisos.test.ts`,
  `embudo-oferta.test.ts`, `escritura.test.ts`, `migracion-crm-negocio.test.ts`, `migracion-escritura.test.ts`,
  `migracion-lead-correo.test.ts`, `migracion-lead-por-email.test.ts`, `ofertas/escritura.test.ts`.
  `rutasDeTests` (`.claude/hooks/candado.mjs:170-174`) busca con una regex **en todo el texto** del informe; el aviso
  del probador (líneas 3-17) y la lista de C1 (líneas 25-28) nombran justo los archivos que la construcción tiene que
  editar. El candado solo debería traer `src/lib/fin-de-linea.test.ts` (líneas 42-43).
- El supuesto S1 de la spec («el candado bloquea solo los tests de la lista Candado») es falso: el hook no mira la
  sección, mira el archivo entero.
- Árbol de trabajo sin cambios en `src/` (`git status --short` solo muestra este informe).

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| — | — | ninguno: el candado negó todas las ediciones |

Los que iba a tocar (el mismo cambio de una línea en cada uno, para que C4 vea exactamente 15 líneas quitadas):
`src/lib/escritura.test.ts:16`, `src/lib/avisos.test.ts:89`, `src/lib/correos/segmentos.test.ts:422`,
`src/lib/email/rutas.test.ts:655` y `:659`, `src/lib/embudo-oferta.test.ts:71`, `:81` y `:121`,
`src/lib/migracion-campana-segmentos.test.ts:10`, `src/lib/migracion-crm-negocio.test.ts:13`,
`src/lib/migracion-escritura.test.ts:10`, `src/lib/migracion-lead-correo.test.ts:10`,
`src/lib/migracion-lead-por-email.test.ts:9`, `src/lib/ofertas/escritura.test.ts:120`, `src/lib/sitio.test.ts:78`.
Las 15 coinciden con la lista de C1 (medido con Grep de `readFileSync(` en `src/**/*.test.ts`).

## Criterios → test que lo cubre
- C1 → `src/lib/fin-de-linea.test.ts` › «C1 · toda lectura de texto de un test normaliza el fin de línea»: sigue en
  rojo con las 15 (`pnpm exec vitest run src/lib/fin-de-linea.test.ts` → `Tests  1 failed | 1 passed (2)`,
  `expected [ 'src/lib/avisos.test.ts:89', …(14) ] to deeply equal []`).
- C2 → mismo archivo › «C2 · el barrido encuentra las lecturas y el detector distingue»: verde.
- C3 y C4: sin cambios que medir.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno aplicado.

## Qué hace falta para seguir (todo junto, FA-189; no es decisión de producto)
1. **Rehacer `02-pruebas.md`** (probador-rojo, o el director relanzándolo): que no escriba el nombre de ningún test
   salvo `src/lib/fin-de-linea.test.ts`. El aviso de la spec vieja ya no hace falta (la spec está al día) y la lista
   de las 15 se puede citar como «las 15 de `01-spec.md` C1» o sin la extensión `.test.ts` (por ejemplo
   `avisos:89`), porque la regex del candado calza con `<nombre>.test.ts` aunque vaya seguido de `:<línea>`.
   Comprobación antes de relanzarme: `rutasDeTests` del nuevo `02-pruebas.md` debe devolver solo
   `src/lib/fin-de-linea.test.ts`.
2. Corregir S1 de la spec (o dejarlo como está y que lo note el aprobador): el candado lee todo `02-pruebas.md`.
3. Relanzar la construcción: el cambio es una línea en cada una de las 15 lecturas.
4. **Propuesta para la fábrica** (FA-03, espera el OK de Sergio): que `testsDeEtapa2` lea solo la sección
   «## Candado» de `02-pruebas.md` cuando existe, y que la plantilla del probador lo diga. Hoy un probador que
   menciona en su informe los tests que el constructor debe editar los deja cerrados.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. `src/lib/fin-de-linea.test.ts` está bien: su C1 refleja el árbol de hoy (15).

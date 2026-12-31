# Construcción · tarea 153 · bloque 2/5 (RF-65) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno) | — | El único pendiente de `06-aprobacion.json` (vuelta 1) es del probador-rojo y ya está aplicado en `cff78f5` (`src/lib/correos/secuencia-diagnostico.test.ts:1024`, archivo del candado). El código de RF-65 de la vuelta 1 (`src/lib/correos/secuencia-diagnostico.ts`, commit `a0e8f7a`) no cambia |

## Criterios → test que lo cubre
Sin cambios respecto de la vuelta 1: RF-65 · C1 a C15 → `src/lib/correos/secuencia-diagnostico.test.ts` › `describe("RF-65 · …")`, un caso por criterio («RF-65 · Cn · …»); C16 → `src/lib/integracion-campana.test.ts` e `src/lib/integracion-asistencia.test.ts` en verde y ningún `it("INT-1` borrado.

Medido en esta vuelta:
- `pnpm exec vitest run src/lib/fin-de-linea.test.ts src/lib/correos/secuencia-diagnostico.test.ts src/lib/integracion-campana.test.ts src/lib/integracion-asistencia.test.ts` → 4 archivos, **69/69** pasadas.
- `pnpm exec vitest run` completo → 63 archivos, **796/796** pasadas (en la vuelta 1 fallaba 1: `fin-de-linea.test.ts` C1).
- `pnpm typecheck` en verde.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/153/01-spec.md` → 0 («SIN PLANTILLAS»).
- `node scripts/fabrica/alcance.mjs verificar 153` → CE1, CE2 y CE3 OK; «Criterios estándar: CUMPLE».

## Pendientes del aprobador (vuelta 2 o 3)
- `[probador-rojo] secuencia-diagnostico.test.ts:1024 — agregar .replace(/\r\n/g, "\n")…` → lo atendió el probador-rojo en `cff78f5` (la lectura ahora normaliza el fin de línea; lo que se afirma no cambia). El constructor no toca ese archivo (candado); lo verificó: `fin-de-linea.test.ts` y `secuencia-diagnostico.test.ts` en verde y la suite completa sale 0.

## Desvíos
- Ninguno nuevo. Siguen vigentes los de la vuelta 1 (fin de la cita en vez de su inicio, lectura que acota los pausados a 30 días, filtro de `s3-e<n>` en la app y condición en las dos escrituras de estado), descritos en el commit `a0e8f7a` y en la vuelta 1 de este informe.

## Notas para el director (fuera de alcance, FA-128)
- Las de la vuelta 1 siguen: el diff de código de la tanda puede pasar el límite de líneas y subir a medio; con más de 1000 leads en curso en `s3`, convendría paginar como `segmentos.ts`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. El de la vuelta 1 (`fin-de-linea.test.ts` C1 por la línea 1024) quedó resuelto con el pendiente.

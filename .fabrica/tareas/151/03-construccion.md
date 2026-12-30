# Construcción · tarea 151 · bloque 1/4 (RF-61) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| — | — | Vuelta 2 sin cambios de código: ninguno de los 4 pendientes de `06-aprobacion.json` es del constructor (2 de probador-rojo, 1 del director, 1 de los revisores). El código es el de la vuelta 1 (commit `fcee0c9`); desde ahí la rama solo cambió `src/lib/integracion-cerebro.test.ts` (probador-rojo, commit `6d18520`) |

La tabla de archivos de la vuelta 1 sigue valiendo tal cual (está en el commit `fcee0c9`, `git show fcee0c9 -- .fabrica/tareas/151/03-construccion.md`).

## Criterios → test que lo cubre
Igual que en la vuelta 1. Lo que corrí ahora:
- `pnpm exec vitest run src/lib/integracion-cerebro.test.ts src/lib/migracion-campana-segmentos.test.ts src/lib/correos/ src/lib/salidas.test.ts src/lib/proveedores/ src/lib/email/` → 12 archivos, 152 pruebas, 0 fallos.
- `pnpm exec vitest run` (suite completa) → 56 archivos, 640/640 pruebas pasadas (en la vuelta 1 eran 638/640).
- `pnpm typecheck` → sin errores.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/151/01-spec.md` → «SIN PLANTILLAS», salida 0.
- C1 a C4 → `migracion-campana-segmentos.test.ts` · C5, C17, C18 → `proveedores/hubspot-crm.test.ts` · C6, C7, C8 (b), C19 → `salidas.test.ts` · C8 (a), C9 a C15 → `correos/secuencia-diagnostico.test.ts` · RN-11 y RN-12 → `correos/motor.test.ts` · C20 a C23 → `email/rutas.test.ts` · C16, C24 a C27 como en la vuelta 1 (verificación por comando). Todo en verde.

## Pendientes del aprobador (vuelta 2)
- 1 · [probador-rojo] C13 de `integracion-cerebro.test.ts:673` → lo hizo probador-rojo (commit `6d18520`). Comprobado: «C13 · una salida de negocio con el CRM sin pipeline espera pendiente» en verde.
- 2 · [probador-rojo] C9 del mismo archivo lee la migración `20261230120000_campana_segmentos.sql` → lo hizo probador-rojo (commit `6d18520`). Comprobado: «C9 · cada columna que la cola usa existe en las migraciones» en verde y la suite en 640/640.
- 3 · [director] fila de `src/lib/integracion-cerebro.test.ts` en la §4 de `01-spec-RF-61.md` (y la excepción en el §3 NO de `01-spec-INT-1.md`) → **sin hacer todavía**, y no es mío (las specs no son del constructor). Medido ahora: `node scripts/fabrica/alcance.mjs verificar 151` da `CE1 FALLA · archivos fuera de la tabla «Archivos a tocar» (de las 6 specs de la tanda): src/lib/integracion-cerebro.test.ts`. Hasta que el director sume esa fila, la auditoría va a fallar en CE1.
- 4 · [gate] revisor-seguridad y revisor-codigo sobre el diff completo → es de la etapa de revisión, no de construcción.

## Desvíos
- Ninguno en esta vuelta. Los de la vuelta 1 siguen igual (están en `fcee0c9`).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. Los dos de la vuelta 1 (`integracion-cerebro.test.ts` › C13 y C9) ya los corrigió probador-rojo.

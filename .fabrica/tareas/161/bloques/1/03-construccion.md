# Construcción · tarea 161 · bloque 1/5 (RF-93) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno de código) | — | Los pendientes de `06-aprobacion.json` (vuelta 1) no piden cambios al código: dos son del probador-rojo (ya atendidos en `9cb9699`), uno del gate y uno de los revisores. El código de la vuelta 1 (`08f758f`) queda igual: `git diff 08f758f..HEAD -- ':(exclude).fabrica'` muestra solo los dos tests del candado, con una línea cada uno |

El detalle de lo construido en la vuelta 1 sigue vigente: `src/lib/proveedores/elegir.ts` (M), `src/lib/proveedores/espejo.ts` (A), `supabase/functions/hubspot-espejo/index.ts` (A), `supabase/replica/20270101120000_replica.sql` (A), `README.md` (M) y `docs/replica-autonoma/01-diseno-construccion.md` (M).

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run src/lib/fin-de-linea.test.ts src/lib/proveedores/ src/lib/replica-migracion.test.ts src/lib/n8n-sin-negocio.test.ts` → 8 archivos, **67/67 en verde** (incluye el guardián de fin de línea, el rojo de la vuelta 1). `pnpm typecheck`: sin errores.
- C1 a C8 → `src/lib/proveedores/espejo.test.ts` › «C1 · …» a «C8 · …» y «contrato CRM · espejo» (verdes)
- C9 → `grep -rl "api.hubapi.com" src --include=*.ts --exclude=*.test.ts` da exactamente `src/lib/proveedores/hubspot-crm.ts` y `src/lib/hubspot.ts`; `git diff origin/dev...HEAD --stat` de `hubspot.ts`, `hubspot-crm.ts` y `registroLead.ts` sale vacío; `n8n-sin-negocio.test.ts` en verde
- C10 a C16 → `src/lib/proveedores/espejo-funcion.test.ts` › «C10 · …» a «C16 · …» (verdes)
- C17 · C18 · C19 → `src/lib/replica-migracion.test.ts` › «C17 · …», «C18 · …», «C19 · …» (verdes)
- C20 · C21 → comandos `grep` de la spec sobre `README.md` y el diseño (sin cambios desde la vuelta 1, ver su informe en el commit `08f758f`)
- CE1 a CE3 → `node scripts/fabrica/alcance.mjs verificar 161`: «Criterios estándar: CUMPLE» (carril `sin-ui`, revisores seguridad y código). CE4 → `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/161/01-spec.md` sale 0 («SIN PLANTILLAS»)

## Pendientes del aprobador (vuelta 2 o 3)
- `[probador-rojo] espejo-funcion.test.ts:226` → atendido por el probador-rojo en `9cb9699`; verificado: `fin-de-linea.test.ts` y `espejo-funcion.test.ts` en verde
- `[probador-rojo] replica-migracion.test.ts:10` → atendido por el probador-rojo en `9cb9699`; verificado: `fin-de-linea.test.ts` y `replica-migracion.test.ts` en verde
- `[gate] repetir el gate completo` → no es del constructor: queda para la etapa 4 de esta vuelta
- `[rev-seguridad] correr revisor-seguridad y revisor-codigo` → no es del constructor: queda para la etapa 5 de esta vuelta

## Desvíos
- Ninguno.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- `pnpm brain:check` sigue avisando `[tamano]` en agentes de `.claude/agents/` (61 líneas, máximo 60): ya estaba en la rama y no es de esta tarea.

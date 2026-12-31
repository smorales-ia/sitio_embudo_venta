# Construcción · tarea 153 · bloque 1/5 (RN-27) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno de código en esta vuelta) | — | El único pendiente con cambio era un test del candado (`src/lib/correos/segmentos.test.ts`), que el probador-rojo ya ajustó en el commit 35c3455 y que la spec de RN-27 ya suma a su §4. El código de la vuelta 1 (`src/lib/correos/segmentos.ts` y `src/content/email-campana.ts`, ambos M) queda igual: el aprobador dijo que no necesita cambio y la suite lo confirma |

## Criterios → test que lo cubre
Sin cambios respecto de la vuelta 1 (las pruebas son las mismas):
- C1 a C6 → `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-27 · C1 … C6»; C6 además con
  `grep -nE "telefono|celular" src/content/email-campana.ts src/lib/correos/segmentos.ts src/lib/correos/secuencia-diagnostico.ts` (sin salida)
- C7 a C13 → `src/content/email-campana.test.ts` › «RN-27 · C7 … C13»
- RN-24 · C15 ajustado (sin `baja`) → `src/lib/correos/segmentos.test.ts` › «RN-24 · C15 · nadie revive y la regla no usa la red»

Verificado en esta vuelta:
- `pnpm exec vitest run src/lib/correos/segmentos.test.ts src/lib/correos/secuencia-diagnostico.test.ts src/content/email-campana.test.ts` → 3 archivos, **84 pasadas, 0 fallidas**.
- `TZ=UTC pnpm exec vitest run` (suite completa) → 62 archivos, **778/778**.
- `pnpm typecheck` en verde · `pnpm lint` 0 errores (25 avisos, ninguno de los archivos del bloque).
- `node scripts/fabrica/alcance.mjs verificar 153` → CE1, CE2, CE3 OK, «Criterios estándar: CUMPLE», salida 0.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/153/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 1 → 2)
1. **[probador-rojo] `segmentos.test.ts:620` sin `baja` en la lista** · lo atendió el probador-rojo (es un test del
   candado: el constructor no lo toca). El redactor sumó el archivo a §4 de `01-spec-RN-27.md` (línea 141). Verificado:
   el archivo queda en verde y `alcance.mjs verificar 153` da CE1 OK.
2. **[gate] repetir el gate completo y correr los cuatro revisores** · le toca a la etapa 4 y a los revisores; el
   adelanto local de la suite da 778/778 (la cifra que pide el pendiente).

## Desvíos
- Ninguno.
- Aviso FA-128: el `01-spec.md` compuesto del bloque (17:18) es anterior al ajuste de `01-spec-RN-27.md` (17:33) y su §4
  todavía no lista `src/lib/correos/segmentos.test.ts`. `alcance.mjs` igual da CE1 OK hoy; si el director recompone la
  spec del bloque con el estado, la línea entra sola. No lo edito (es del redactor y del estado).

## Tests que creo mal
- Ninguno.

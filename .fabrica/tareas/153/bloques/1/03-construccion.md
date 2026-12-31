# Construcción · tarea 153 · bloque 1/5 (RN-27) · vuelta 3
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/correos/secuencia-diagnostico.ts` | M | Solo la rama sin estado de `siguienteCorreoS1`, después de las guardas de secuencia y oferta: con `correo_paso` ≥ 1 devuelve `null` si ya llegó a `TOTAL_CORREOS_S1` (o si `correo_ultimo_envio` no es una fecha) y, si no, `correo_paso + 1` cuando pasaron `ESPERA_DIAS_S1[correo_paso + 1]` días desde `correo_ultimo_envio` (la misma regla de la rama `activo`). Con paso vacío sigue la ventana de entrada de RN-09 de hoy (C6 igual). Reutiliza `paso`, `aMs`, `ESPERA_DIAS_S1` y `DIA` (FA-125) |
| `src/lib/correos/segmentos.ts` | M | Solo el comentario de `ESTADOS_FUERA`: «de ahí nadie vuelve, salvo la baja del Diagnóstico con la casilla marcada otra vez (RN-27, saleDeLaBaja)» |

El código de las vueltas 1 y 2 (`segmentos.ts` con `saleDeLaBaja` y `src/content/email-campana.ts`) no cambia.

## Criterios → test que lo cubre
- C1 a C6 → `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-27 · C1 … C6»; C6 además con
  `grep -nE "telefono|celular" src/content/email-campana.ts src/lib/correos/segmentos.ts src/lib/correos/secuencia-diagnostico.ts` (sin salida, código 1)
- C7 a C13 → `src/content/email-campana.test.ts` › «RN-27 · C7 … C13»
- C14 → `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-27 · C14 · quien vuelve dentro de los 7 días retoma S1 donde iba» (rojo antes, verde ahora)
- RN-24 · C15 ajustado (sin `baja`) → `src/lib/correos/segmentos.test.ts` › «RN-24 · C15 · nadie revive y la regla no usa la red»

Verificado en esta vuelta:
- `pnpm exec vitest run src/lib/correos/secuencia-diagnostico.test.ts src/lib/correos/segmentos.test.ts src/content/email-campana.test.ts` → 3 archivos, **85 pasadas, 0 fallidas**.
- `TZ=UTC pnpm exec vitest run` (suite completa) → 62 archivos, **779/779**.
- `pnpm typecheck` en verde · `pnpm exec eslint` de los dos archivos tocados sin avisos.
- `node scripts/fabrica/alcance.mjs verificar 153` → CE1, CE2, CE3 OK, «Criterios estándar: CUMPLE», salida 0 (en una tanda CE1 usa la unión de las §4 de todas las specs: `secuencia-diagnostico.ts` está en la §4 de `01-spec-RN-27.md` y de `01-spec-RF-65.md`).
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/153/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 → 3)
1. **[rev-codigo] relanzar a redactor-spec para RN-27** · lo hizo el redactor: `01-spec-RN-27.md` ya trae
   `secuencia-diagnostico.ts` en §4 (línea 158), S1 reescrito, P3 cerrada y C14. Falta la segunda mitad del pendiente:
   **el `01-spec.md` compuesto del bloque no se recompuso** (sigue de las 17:18, sin C14 y con
   `secuencia-diagnostico.ts` solo en su «Alcance NO», línea 143). No lo edito (es del estado); `alcance.mjs` igual da
   CE1 OK por la unión de §4. Aviso al director (FA-128): recomponer `01-spec.md` antes de los revisores.
2. **[rev-codigo] el caso C14 en `secuencia-diagnostico.test.ts`** · lo escribió el probador-rojo (commit 03e104a,
   archivo del candado). Verificado: rojo antes del cambio (pedía `s1-e1`), verde ahora.
3. **[rev-codigo] `secuencia-diagnostico.ts:163`, la rama sin estado** · hecho como pide el pendiente (tabla de arriba).
   Verificado con los dos archivos de test que nombra y la suite completa.
4. **[rev-codigo] comentario de `ESTADOS_FUERA`** · hecho; `grep -n "saleDeLaBaja" src/lib/correos/segmentos.ts`
   muestra la línea 29 del comentario.

## Desvíos
- Ninguno en el código. La guarda `Number.isNaN(correo_ultimo_envio)` → `null` en la retoma es la misma de la rama
  `activo` (sin fecha del último correo no se puede medir la espera de RN-10).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

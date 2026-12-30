# Pruebas en rojo · tarea 151 · bloque 2/4 (RF-62 · RN-24) · vuelta 2

## Criterio → test
`S` = `src/lib/correos/segmentos.test.ts`. `E` = `src/lib/correos/secuencia-escritura.test.ts`.

### Vuelta 2 (pendiente `[probador-rojo]` de `06-aprobacion.json`)
| Cn | Test | Nombre del caso | Falla con |
|---|---|---|---|
| RF-62 C6 · RF-53 · RN-19 | E | «RF-62 · C6 · quien terminó SE completa y volvió a s3 no recibe otra vez se-e4» | `expected 4 to be null` (`siguienteCorreoSe`, código de 0160be4) |

El caso lleva su gemelo de presencia: quien cerró la rama corta (se-e3, paso 3), volvió a `s3` y tuvo su demo sigue
recibiendo se-e4. De quien terminó SE completa afirma además que la lectura de SE no lo admite, que no se encola nada,
que no hay `PATCH` ni fila en `correo_eventos`.

### Vuelta 1 (ya en verde con 0160be4)
- RF-62 · C1 a C6 y C8 a C19: `S`, con los nombres de la spec. RF-62 · C7: `E`.
- RN-24 · C1 a C19: `S`, con los nombres de la spec.

## Comando corrido
`pnpm exec vitest run src/lib/correos/segmentos.test.ts src/lib/correos/secuencia-escritura.test.ts`
→ 67 pasados · 1 fallido (el caso nuevo).

`pnpm typecheck` en verde. `eslint` de los dos archivos: 0 errores y 1 aviso que ya existía (`ENLACE_AGENDA`).

No se comprobó el verde con un arreglo descartable: el candado negó la copia de `src/` fuera del árbol.

## Para el constructor
- La señal «ya estuvo en SE» de `lead_eventos` pide sumar `correo_secuencia` a `lead_eventos(…)` en `urlLeads` y a
  `eventoSchema`. `S` se ajustó para que eso no haga pasar la lectura de SE por la de segmentos.
- `admiteLaLectura` (en `E`) lee el `or=(…)` con `and`, `or`, `eq`, `neq`, `lt`, `gte`, `is.null` y `not.is.null` sobre
  columnas de `leads`, y también un embebido con alias: `se:lead_eventos(correo_secuencia)` +
  `se.correo_secuencia=eq.se` + `se.is.null` dentro del `or`. No entiende un filtro puesto fuera del `or`.
- En el caso de RF-61 · C27, `completoSe` no tiene fila `se` en `lead_eventos` y la lectura debe seguir sin admitirlo:
  la exclusión por `correo_secuencia = 'se'` y paso 5 no se puede reemplazar por la del historial; se suma.

## Criterios sin test
- Ninguno. La segunda verificación de RF-62 C19 (`git diff … --diff-filter=A -- src/app/api n8n` vacío) es una
  ausencia de cambio y la mide el comando de la spec.

## Candado (el constructor no puede editarlos)
- `src/lib/correos/segmentos.test.ts`
- `src/lib/correos/secuencia-escritura.test.ts`

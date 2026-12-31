# Construcción · tarea 151 · bloque 1/4 (RF-61) · vuelta 3
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/correos/motor.ts` | M | exporta `paso`, `CITA_OCUPA` y `yaAgendo` (citas: `ReadonlyArray<{ estado?: string \| null }> \| null \| undefined`), que estaban copiados en las dos secuencias (pendiente 5) |
| `src/lib/correos/secuencia-escritura.ts` | M | C27: `enCurso` solo lee `correo_paso` si `correo_secuencia === "se"`; la rama `demo_hecha` de `urlLeads` admite `correo_secuencia.is.null` o `neq.se` además del tope de pasos de SE (pendiente 2). Importa `aMs`, `paso` y `yaAgendo` de `motor.ts` y borra sus copias (pendiente 5) |
| `src/lib/correos/secuencia-diagnostico.ts` | M | `MAX_LEADS_LEIDOS = 1000` en el `limit` de la lectura; `entregar` dice si el correo quedó en la cola y la pasada deja de llamarlo al llegar a `MAX_LEADS_POR_PASADA` (50) sin cortar el `for`, así las transiciones corren sobre todas las filas (pendiente 4). Importa `paso` y `yaAgendo` de `motor.ts` y borra sus copias (pendiente 5) |

## Criterios → test que lo cubre
- C27 (SE no cambia) → `src/lib/correos/secuencia-escritura.test.ts` › «RF-61 · C27: SE en demo_hecha no lee el paso de S1» (verde).
- RF-61 (la página de S1) → `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-61: la página de S1 no deja fuera a quien va a mitad» (verde).
- Los demás Cn, como en las vueltas 1 y 2 (tabla de `02-pruebas.md`); todo en verde.
- Corrido ahora:
  - `pnpm exec vitest run src/lib/correos src/lib/salidas.test.ts src/lib/integracion-escritura.test.ts` → 5 archivos, 84/84.
  - `pnpm exec vitest run` → 56 archivos, 642/642 (los 2 casos nuevos de probador-rojo, en verde).
  - `pnpm typecheck` → sin errores.
  - `eslint` de los 3 archivos → 0 errores; 1 aviso que ya existía (`_ahora` de `transicionSe`, sin tocar).
  - `grep -nE "^const (CITA_OCUPA|aMs|paso|yaAgendo)" src/lib/correos/secuencia-*.ts` → sin salida.
  - `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/151/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2)
- 1 · [probador-rojo] caso C27 en `secuencia-escritura.test.ts` → lo hizo probador-rojo (commit `ab4f8e4`); ahora en verde.
- 2 · [C27 · rev-codigo] `siguienteCorreoSe` y la rama `demo_hecha` de `urlLeads` → hecho tal cual lo pide el pendiente. Un lead que viene de S1 (paso 7 o 4) en `demo_hecha` recibe `se-e4` y después `se-e5`, como en dev; quien ya tiene los 5 de SE sigue fuera de la página.
- 3 · [probador-rojo] caso de la página de S1 en `secuencia-diagnostico.test.ts` → lo hizo probador-rojo (commit `ab4f8e4`); ahora en verde.
- 4 · [rev-codigo] `MAX_LEADS_LEIDOS` y el tope solo de correos → hecho. El tope cuenta los correos que quedaron en la cola (`encolarSalida` ok), aunque después falle la marca del lead: esa salida ya existe y la pasada siguiente la repite con la misma clave.
- 5 · [rev-codigo] `CITA_OCUPA`, `yaAgendo` y `paso` a `motor.ts`, y la copia de `aMs` de SE fuera → hecho. Ningún comportamiento cambia (la suite entera en verde).

## Desvíos
- Ninguno.

## Notas fuera de alcance (FA-128, no aplicadas)
- `secuencia-escritura.ts` sigue leyendo 50 filas (`MAX_LEADS_POR_PASADA` en su `limit`) y topa por filas, no por correos. Es el comportamiento de dev para SE (C27) y nadie lo pidió; si se quiere el mismo trato que S1, va como tarea aparte.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

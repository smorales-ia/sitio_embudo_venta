# Pruebas · tarea 125 · bloque 2/3 «webhook de conversión» (RF-55 · RN-21) · vuelta 2

## Contrato que las pruebas fijan
`manejarConversion({ cuerpo, firma, secreto, secretoToken, supabase, ahora, fetchImpl, sleep, logger })` devuelve
`{ status, body }`. Se exportan además desde `src/lib/conversion.ts` las constantes de spec §4 (`TOLERANCIA_CONVERSION_S`).
`verificarFirma` recibe el opcional `toleranciaS`. Los logs son una línea JSON con `evento`; `conversion_sin_config` y
`conversion_supabase_fallido` van por `logger.error`. El `POST` a `conversiones` es la última llamada.
Nuevo en esta vuelta (pendiente `[probador-rojo]` de `06-aprobacion.json`): si la cola `salidas` falla, la etapa de un
lead existente no se escribe; el reintento de un lead que ya quedó en la etapa del evento y sin negocio encola `negocio`.

## Cn → test (lo agregado en esta vuelta)
| Cn | Archivo de test | Caso | Falla con (hoy) |
|---|---|---|---|
| RF-55 · S5 (RN-16), caso (a) | `src/lib/conversion.test.ts` | `RF-55 · S5 · si la cola falla, la etapa no se escribe y el reintento encola mover el negocio` | `expected [ { …(5) } ] to have a length of +0 but got 1` (hoy hay un `PATCH` de etapa antes de la cola) |
| RF-55 · S5 (RN-16), caso (b) | `src/lib/conversion.test.ts` | `RF-55 · S5 · el reintento de un lead recién creado, ya en su etapa y sin negocio, lo encola` | `expected [] to have a length of 1 but got +0` (hoy el reintento no encola nada) |

## Cn → test (vueltas anteriores, ya en verde)
| Cn | Archivo de test | Caso |
|---|---|---|
| RF-55 · C1 a C3, C5 a C22 | `src/lib/conversion.test.ts` | `RF-55 · Cn · …` (un caso por Cn) |
| RF-55 · C4 | `src/lib/firma.test.ts` | `RF-55 · C4 · la tolerancia compartida no cambia` |
| RF-55 · C23 | `src/lib/correos/secuencia-escritura.test.ts` | `RF-55 · C23 · convertido saca de SE solo a un activo` |
| RN-21 · C1 | `src/lib/enlaces-saas.test.ts` | `RN-21 · C1 · nunca el email` |
| RN-21 · C2 a C6 | `src/lib/conversion.test.ts` | `RN-21 · Cn · …` |

## Corrida
```
pnpm exec vitest run src/lib/conversion.test.ts
```
Resumen: 28 casos, **26 pasados y 2 fallidos** (los dos casos nuevos, cada uno en la aserción del comportamiento que
falta). `pnpm typecheck` sin errores; `eslint` de `conversion.test.ts` sin avisos.

## Cn sin test
- **RN-21 · C7:** mide el diff de la rama, no el código. Comando:
  `git diff --name-only origin/dev...HEAD -- 'docs/_md' 'docs/brain/spec-mapa.md' ':(exclude).fabrica'` (debe salir vacío).
- Comandos complementarios: `grep -rn "NEXT_PUBLIC_CONVERSION" src` (RF-55 · C22, sin salida) y
  `grep -r "mercadopago\|tarjeta\|password" src/lib/enlaces-saas.ts src/lib/conversion.ts` (RN-21 · C2, sin salida y
  código 1).

## Candado (el constructor no puede editarlos)
- `src/lib/conversion.test.ts` (en esta vuelta: solo se agregaron los dos casos `RF-55 · S5` y su ayudante `fallaLaCola`)
- `src/lib/firma.test.ts`
- `src/lib/correos/secuencia-escritura.test.ts`
- `src/lib/enlaces-saas.test.ts`

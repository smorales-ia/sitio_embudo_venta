# Construcción · tarea 151 · bloque 2/4 (RF-62 · RN-24) · vuelta 2
Estado: LISTA

## Archivos (esta vuelta)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/correos/secuencia-escritura.ts | M | (1) `terminoSeCompleta` + `estuvoEnSe`: en la rama `demo_hecha`, quien está fuera de SE, `terminado`, con paso ≥ `TOTAL_CORREOS_SE` y una fila `se` en `lead_eventos` recibe `null` (RN-19: nadie revive). (2) `eventoSchema` y la selección `lead_eventos(etapa_venta,correo_secuencia,creado_en)` traen `correo_secuencia`. (3) La lectura de SE ya no le da cupo a quien volvió de SE a `s3` (ver Desvíos). (4) `momentoDemoHecha` usa `Math.min` y su comentario explica por qué (RN-18). (5) `ESTADOS_FUERA` y `ETAPAS_CONVERTIDAS` se exportan |
| src/lib/correos/segmentos.ts | M | Importa `ESTADOS_FUERA` y `ETAPAS_CONVERTIDAS` de `secuencia-escritura.ts` y `TOTAL_CORREOS_SE` de `@/content/email-escritura`; se borran las copias y `ULTIMO_CORREO_SE` (FA-125) |
| supabase/migrations/20261230120000_campana_segmentos.sql | M | Al final, `create or replace view public.embudo_metrica` con `security_invoker = true`, las mismas columnas, el mismo orden y los mismos `revoke`/`grant` de la original. Único cambio: la rama `demo_hecha` es `select e.lead_id, min(e.creado_en), 'demo_hecha' … group by e.lead_id`. La cabecera suma el punto 6) |

Los archivos de la vuelta 1 (`salidas.ts` y el resto de `segmentos.ts`) siguen igual.

## Pendientes del aprobador → cómo se atendieron
1. **[rev-codigo] quien terminó SE completa y volvió a `s3` recibe otra vez se-e4.** `siguienteCorreoSe` devuelve `null` si se cumple `terminoSeCompleta` (`correo_secuencia ≠ se`, `correo_estado = terminado`, paso ≥ 5 y SE en el historial). Usa la señal del historial que pidió el aprobador: no frena a quien viene de S1 (RF-61 · C27, sin fila `se`) ni a quien cerró la rama corta (paso 3). La lectura no le da cupo: ver Desvíos, porque ahí no se pudo usar el historial.
2. **[probador-rojo] caso nuevo.** Lo escribió la etapa 2. Ahora pasa: «RF-62 · C6 · quien terminó SE completa y volvió a s3 no recibe otra vez se-e4».
3. **[rev-codigo] la vista y `momentoDemoHecha`.** La migración redefine `embudo_metrica` (`grep` encuentra `min(e.creado_en)` en la línea 175 y `security_invoker = true` en la 161). `momentoDemoHecha` usa `Math.min` (línea 192) y ya no queda ningún `Math.max` en el archivo.
4. **[rev-codigo] constantes duplicadas.** `grep 'new Set(["baja", "rebote"'` y `grep 'new Set(["prueba", "cliente"])'` en `src/lib/correos/` dan una coincidencia cada uno (`secuencia-escritura.ts:63` y `:69`). `grep ULTIMO_CORREO_SE src/` no da nada. Las constantes quedaron en `secuencia-escritura.ts` y no en `motor.ts`, porque `motor.ts` no está en la §4 de este bloque (CE1).

## Criterios → test
- RF-62 · C6 (caso nuevo) y C7, RF-61 · C26/C27 → `src/lib/correos/secuencia-escritura.test.ts`, en verde.
- RF-62 · C1 a C6 y C8 a C19, RN-24 · C1 a C19 → `src/lib/correos/segmentos.test.ts`, en verde (igual que en la vuelta 1).
- `pnpm exec vitest run src/lib/correos/segmentos.test.ts src/lib/correos/secuencia-escritura.test.ts` → 2 archivos, 68 pruebas en verde.
- Suite completa: `pnpm exec vitest run` → 57 archivos y 681 pruebas en verde, entre ellas `migracion-escritura.test.ts`, `migracion-campana-segmentos.test.ts`, `integracion-cerebro.test.ts`, `integracion-seguimiento.test.ts` e `integracion-conversion.test.ts`.
- `pnpm typecheck` sin errores. `eslint` de los dos `.ts`: 0 errores y 1 aviso que ya existía (`_ahora` de `transicionSe`).
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/151/01-spec.md` → 0 (SIN PLANTILLAS). `alcance.mjs verificar 151` → CE1 a CE3 CUMPLE.

## Desvíos
- **La lectura de SE no usa el historial.** La primera versión excluía según el historial: un embebido con alias, `se:lead_eventos(correo_secuencia)`, con `se.correo_secuencia=eq.se` y `se.is.null` dentro del `or`. Es la forma que admite `admiteLaLectura` y es PostgREST válido, pero rompía 12 pruebas de `integracion-seguimiento.test.ts` e `integracion-conversion.test.ts`. Su Supabase en memoria toma `se.correo_secuencia` como una columna de `leads` y no devuelve ningún lead, y el «Alcance NO» de `01-spec-INT-1.md:119-120` prohíbe tocar esos archivos («se corren tal cual», C12). Por eso la lectura excluye solo por columnas de `leads`: con paso ≥ 5 deja fuera a quien está en `se` y a quien está en `s3` y `terminado`. Conserva a `s1` (C27), a `s4`, a `ninguna` y a cualquier otro estado.
- **Caso que queda fuera (pregunta para el aprobador).** Un lead que nunca estuvo en SE, en `s3`, `terminado`, con paso ≥ 5 de S1 y que después llega a `demo_hecha` en `escritura`. Pasa, por ejemplo, con quien hizo S1, S2 y S3 en el Diagnóstico y después se inscribe en `escritura`, porque `oferta` es la más reciente. La lectura no lo trae, así que no recibe se-e4, aunque `siguienteCorreoSe` se lo daría. Es el riesgo que el aprobador ya vio en la regla sin historial. Para cerrarlo hay que hacer una de dos cosas, y ninguna está en este bloque: que los Supabase en memoria de esas dos pruebas de integración entiendan un filtro sobre un embebido con alias, o sumar una columna en `leads` que diga «terminó SE». Cualquiera de las dos cambia el alcance (FA-128).
- **Orden de despliegue.** La lectura de SE ahora pide `lead_eventos.correo_secuencia`, igual que la pasada de segmentos. Si el código llega a producción antes que la migración, PostgREST responde 400 (`42703`), la pasada de SE se detiene con `secuencia_supabase_fallido` y no sale ningún correo de SE hasta aplicarla. La migración ya era requisito: la pasada `crm` del bloque 1 lee `correo_ultima_apertura`.

## Notas para quien aplique la migración (RO-02 · sigue `pendiente` en `docs/brain/migraciones-aplicadas.md`)
- Además de lo del bloque 1, `20261230120000_campana_segmentos.sql` ahora redefine `leads_registrar_evento()`, el trigger `leads_evento_cambio` y la vista `public.embudo_metrica`. La vista conserva sus columnas y permisos; solo cuenta la demo hecha de cada lead en su primer momento. La consulta de `docs/embudo-escritura/metrica.md` no cambia.
- Va **antes** de desplegar este código (Desvíos, orden de despliegue).

## Notas fuera de alcance (FA-128)
- Siguen las de la vuelta 1: el texto de RN-24 en la Spec lo ajusta la sesión local al cerrar la tanda (Respuesta INT-1 · P2).
- No atendí la deuda baja de `06-aprobacion.json` (condicionar el `PATCH` al estado leído, el log del tope de páginas y `z.uuid()`). La primera cambia la URL que fija `segmentos.test.ts` (candado).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. Los dos que piden el embebido con alias (`admiteLaLectura` de `secuencia-escritura.test.ts`) están bien: también aceptan la lectura sin alias. El choque está entre la lectura con alias y los Supabase en memoria de las pruebas de integración congeladas (ver Desvíos).

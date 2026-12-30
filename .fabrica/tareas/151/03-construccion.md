# Construcción · tarea 151 · bloque 2/4 (RF-62 · RN-24) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/correos/segmentos.ts | A | `SEGMENTOS`, el tipo de la fila (`FilaSegmento`, con `asistio`, `etapa_venta`, `correo_paso`, `citas(estado,inicio)` y `lead_eventos(correo_secuencia)`), `segmentoDe` (excepción de SE de RF-62 y después las 15 reglas de RN-24), `transicionSegmento` (solo los campos que cambian: `correo_secuencia`, `correo_estado`, `correo_agendo_desde`) y `pasadaSegmentos`. Reutiliza `aMs`, `paso`, `yaAgendo` y `codigoCorreoS1` de `motor.ts`, la ventana `ENTRADA_*_MS` de `secuencia-diagnostico.ts` (donde la dejó RF-61) y `TOTAL_CORREOS_S1` (FA-125) |
| src/lib/correos/secuencia-escritura.ts | M | `siguienteCorreoSe`: un `correo_secuencia` `s3`, `s4` o `ninguna` ya no cierra la entrada a SE (`SEGMENTOS_ABIERTOS_A_SE`); `s1` y `s2` la siguen cerrando. El resto de RF-53 igual |
| src/lib/salidas.ts | M | (1) `pedirSupabase` devuelve en el fallo 4xx el `code` de PostgREST como `codigo` (para distinguir `42703`, Respuesta INT-1 · P1); (2) `importacionS1Hecha` se exporta, sin duplicarla; (3) `manejarPendientesSalidas` la consulta una vez tras `pasadaCrm`, llama a `pasadaSegmentos` (también sin `sitio`) y comparte el resultado con la S1 |
| supabase/migrations/20261230120000_campana_segmentos.sql | M | `lead_eventos.correo_secuencia`, `leads_registrar_evento()` que la copia (con su `revoke` repetido) y `leads_evento_cambio` con sus 4 condiciones + `correo_secuencia`. `leads_crm_cambio` ya traía `correo_secuencia` desde el bloque 1: no se tocó |

## La pasada `pasadaSegmentos`
1. Importación: usa el dato que le pasa `manejarPendientesSalidas` o, sola, `importacionS1Hecha`. Si no está `hecha`: log `segmentos_esperando_importacion` y nada más.
2. Lectura: `GET /rest/v1/leads?select=id,oferta,calificacion,consentimiento_marketing,etapa_venta,correo_secuencia,correo_estado,correo_paso,correo_agendo_desde,creado_en,citas(estado,inicio),lead_eventos(correo_secuencia)&or=(oferta.eq.diagnostico,and(correo_secuencia.eq.se,correo_estado.eq.terminado))&order=creado_en.desc,id.asc&limit=1000&offset=…`, página tras página hasta una corta (tope de resguardo 20 páginas). Sin email ni nombre.
3. Un `PATCH` por lead a `/rest/v1/leads?id=eq.<uuid>` con exactamente lo que devuelve `transicionSegmento`; tope de 200 por pasada (un lead guardado deja de cambiar, así que la pasada siguiente sigue con los que faltan: nadie queda fuera para siempre, riesgo de volumen de la spec).
4. Errores: `42703` → `segmentos_sin_migracion` (log); otro fallo de lectura → `segmentos_supabase_fallido` con `status` (error); `PATCH` fallido → `segmento_no_marcado` con `lead_id` y `status`, y sigue. Nunca lanza.

## Criterios → test que lo cubre
Todos en verde con `pnpm exec vitest run src/lib/correos/segmentos.test.ts src/lib/correos/secuencia-escritura.test.ts` (2 archivos, 67 pruebas).
- RF-62 · C1 a C6 → `segmentos.test.ts` › «RF-62 · C1 …» a «RF-62 · C6 …»
- RF-62 · C7 → `secuencia-escritura.test.ts` › «RF-62 · C7 · quien viene de s3 o s4 entra a SE»
- RF-62 · C8 a C10, C13 a C19 → `segmentos.test.ts` › «RF-62 · C8 …» … «RF-62 · C19 …». C19, segunda verificación: `git diff --name-only --diff-filter=A origin/dev...HEAD -- 'src/app/api' 'n8n' ':(exclude).fabrica'` no imprime nada
- RF-62 · C11, C12 → `segmentos.test.ts` › «RF-62 · C11 …», «RF-62 · C12 …» (texto de la migración)
- RN-24 · C1 a C19 → `segmentos.test.ts` › «RN-24 · C1 …» a «RN-24 · C19 …»
- Suite completa: `pnpm exec vitest run` → 57 archivos, 680 pruebas en verde (incluida `n8n-sin-negocio.test.ts` sin cambios). `pnpm typecheck` sin errores. `eslint` de los 3 archivos de código: 0 errores (1 aviso que ya existía, `_ahora` de `transicionSe`). `base-vigente.mjs revisar` → 0 (SIN PLANTILLAS).

## Pendientes del aprobador
- No aplica (vuelta 1).

## Desvíos
- `pasadaSegmentos` acepta además `importacionS1Hecha?: boolean` en sus `deps` (como `pasadaSecuenciaDiagnostico`): así la cola consulta la importación una sola vez por pasada y la comparte con la S1, en vez de dos lecturas (S7 de RF-62: «sin copiarla»). Sin ese dato, la pasada la consulta sola (lo que prueban C13 y RN-24 · C19).
- Consecuencia: con `sitio` vacío, `manejarPendientesSalidas` ahora hace también la lectura de la importación (antes solo la hacía con `sitio`). Ninguna prueba existente cambió.
- `salidas.test.ts` y `salidas-rutas.test.ts` (en §4 «solo si…») no hizo falta tocarlos.
- Una fila sin `creado_en` legible y sin estado de correo queda en `null` (no se toca), en vez de caer en la regla 15: la spec no lo dice y no mover a nadie es lo conservador.

## Notas fuera de alcance (FA-128)
- `docs/brain/migraciones-aplicadas.md` sigue diciendo `pendiente` para esta migración (es correcto). Quien la aplique debe saber que ahora también redefine `leads_registrar_evento()` y `leads_evento_cambio`.
- El texto de RN-24 en la Spec (excepción de SE y regla 15) lo ajusta la sesión local al cerrar la tanda (Respuesta INT-1 · P2), como dice la spec.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

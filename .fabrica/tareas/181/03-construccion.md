# Construcción · tarea 181 · bloque 1 (RF-96) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/content/email-campana.ts` | M | `avisoImportacionS1` (los 10 textos literales de la tabla «Textos del aviso», en un objeto con `pasos` como lista) y `armarAvisoImportacionS1(motivo)` → `{ asunto, texto, html }`: mismo marco HTML del aviso de asistencia (`ABRE_HTML` + `CUERPO_HTML` + `<p style="${ESTILO_P}">`), motivo escapado con `escapar`, sin pie ni baja. Encabezado del archivo: una línea más por RF-96 |
| `docs/campana-marketing/01-diseno-construccion.md` | M | §6.9 nueva entre §6.8 y `## 7.`, con el mismo formato de §6.7 y §6.8 (una línea de contexto + tabla «Elemento / Texto») y los 10 textos literales |
| `src/lib/avisos.ts` | M | `pasadaAvisoImportacionS1(deps: AvisosDeps)`, `TIPO_AVISO_IMPORTACION_S1` y `claveAvisoImportacionS1`; `encolar` adaptada (ver Desvíos); encabezado reescrito: ahora el archivo declara los dos avisos (RF-48 y RF-96) |
| `src/lib/salidas.ts` | M | llamada a `pasadaAvisoImportacionS1` dentro de `manejarPendientesSalidas`, justo después de `pasadaCrm` y fuera del bloque que exige `sitio`; `TIPO_IMPORTAR_S1` pasa a exportarse (ver Desvíos) |

No se tocó ningún test (los 3 del candado quedaron tal cual), ni `supabase/migrations/**`, ni `n8n/**`, ni
`src/app/api/salidas/pendientes/route.ts`, ni `importacionS1Hecha`, `pasadaCrm`, `cuerpoIntentoFallido`,
`encolarSalida`, `MAX_INTENTOS` ni los avisos de RF-48 y RF-63.

## Criterios → test que lo cubre
- C1 → `src/content/email-campana.test.ts` › «RF-96 · C1 · los textos del aviso de la importación están tal cual en el diseño §6.9» (verde)
- C2 → `src/content/email-campana.test.ts` › «RF-96 · C2 · arma el aviso con el motivo escapado y sin baja» (verde)
- C3 → `src/lib/avisos.test.ts` › «RF-96 · C3 · avisa cuando la importación de S1 queda fallida» (verde)
- C4 → `src/lib/avisos.test.ts` › «RF-96 · C4 · no avisa dos veces por la misma salida» (verde)
- C5 → `src/lib/avisos.test.ts` › «RF-96 · C5 · sin EMAIL_AVISOS_DUENO queda solo en los logs» (verde)
- C6 → `src/lib/avisos.test.ts` › «RF-96 · C6 · sin salida fallida no avisa nada» (verde)
- C7 → `src/lib/avisos.test.ts` › «RF-96 · C7 · si Supabase o la cola fallan queda en los logs y se reintenta» (verde)
- C8 → `src/lib/avisos.test.ts` › «RF-96 · C8 · el aviso no lleva secretos y su clave no depende del reloj» (verde)
- C9 → `src/lib/salidas.test.ts` › «RF-96 · C9 · la pasada que deja la importación fallida encola el aviso» (verde)
- C10 → `src/lib/salidas.test.ts` › «RF-96 · C10 · si el aviso falla la cola responde igual» (verde)
- C11 → `pnpm vitest run src/lib/n8n-sin-negocio.test.ts src/lib/integracion-campana.test.ts src/lib/integracion-campana-c.test.ts src/lib/integracion-asistencia.test.ts` → 4 archivos, 46 pruebas, todo verde; y
  `git diff origin/dev...HEAD -- 'src/lib/integracion-*.test.ts' 'src/lib/n8n-sin-negocio.test.ts' ':(exclude).fabrica'` → vacío

Comandos corridos: `pnpm exec vitest run src/content/email-campana.test.ts src/lib/avisos.test.ts src/lib/salidas.test.ts`
→ 3 archivos, 74 pruebas, todo verde · `pnpm typecheck` → verde · la suite completa `pnpm exec vitest run` → 65
archivos, 855 pruebas, todo verde · `pnpm lint` → 0 errores (28 avisos, todos de tests y previos a esta tarea) ·
`pnpm brain:check` y `pnpm spec:check` → sin errores · `node scripts/fabrica/alcance.mjs verificar 181` → CUMPLE.

## Pendientes del aprobador (vuelta 2 o 3)
- no aplica (vuelta 1)

## Desvíos
- **`encolar` de `avisos.ts` adaptada en vez de llamar a `encolarSalida` directo** (lo pedía resolver el informe de
  pruebas). `Aviso` ganó dos campos opcionales, `tipo?` y `leadId?`, y `encolar` usa `tipo: aviso.tipo ?? TIPO_AVISO_CITA`
  y pasa `leadId` tal cual (`encolarSalida` ya omite `lead_id` cuando viene `undefined`). Así el aviso nuevo reusa el
  armado de la carga (las 4 claves), el log de `aLosLogs` y la rama «sin Supabase», sin duplicar nada; los avisos de
  RF-48 siguen con el mismo tipo y su `lead_id`, y sus pruebas (y las de RF-63) quedaron verdes.
- **`TIPO_IMPORTAR_S1` pasa de `const` a `export const` en `src/lib/salidas.ts`** (una palabra, línea 72) para que la
  lectura de fallidas no repita el literal `"importar_estado_s1"` (FA-125). No cambia el comportamiento de nadie. Es lo
  único que toqué en `salidas.ts` fuera de la llamada que nombra §4.
- La marca «ya se avisó» es, como pide §3, la propia fila `aviso_importacion_s1:<id>` en `salidas`: ninguna migración,
  ninguna columna nueva.
- El orden dentro de la pasada: sin destinatario se registra la línea de log **antes** de mirar la clave (ahorra una
  lectura y es lo que pide C5: una línea por salida fallida, en cada pasada, mientras falte `EMAIL_AVISOS_DUENO`).

## Tests que creo mal (no los toqué: decide el aprobador)
- ninguno.

## Notas fuera de alcance (no aplicadas · FA-128)
- El encabezado de `src/lib/salidas.ts` sigue sin nombrar RF-96 (solo la pasada lleva su comentario): la spec pide el
  encabezado de `avisos.ts`, no el de `salidas.ts`.
- Mientras la importación siga `fallida` y falte `EMAIL_AVISOS_DUENO`, la línea de log se repite cada 10 minutos (lo
  acepta §6 de la spec). Si molesta, lo que corresponde es otro pedido, no un cambio aquí.

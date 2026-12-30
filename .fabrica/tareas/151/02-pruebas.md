# Pruebas en rojo · tarea 151 · bloque 2/4 (RF-62 · RN-24)

## Criterio → test
`S` = `src/lib/correos/segmentos.test.ts` (nuevo). `E` = `src/lib/correos/secuencia-escritura.test.ts`.
`M` = el archivo `S` no carga: `Cannot find package '@/lib/correos/segmentos'` (el módulo lo crea la spec).

| Cn | Test | Nombre del caso | Falla con |
|---|---|---|---|
| RF-62 C1 | S | «cada combinación de calificación, cita y asistencia da el segmento esperado» | M |
| RF-62 C2 | S | «fuera de la ventana de S1 entra a s3» | M |
| RF-62 C3 | S | «sin consentimiento queda en ninguna» | M |
| RF-62 C4 | S | «nunca devuelve dos segmentos» | M |
| RF-62 C5 | S | «la oferta escritura sin SE no se toca» | M |
| RF-62 C6 | S | «mientras dura SE no se toca y al terminar vuelve a s3» | M |
| RF-62 C7 | E | «quien viene de s3 o s4 entra a SE» | `s3: expected null to be 1` |
| RF-62 C8 | S | «guarda el segmento que cambió» | M |
| RF-62 C9 | S | «sin cambio no escribe» | M |
| RF-62 C10 | S | «la app no escribe el historial ni la cola a mano» | M |
| RF-62 C11 | S | «cada cambio de segmento deja su fila en lead_eventos» | M; con el módulo, la migración no tiene `alter table public.lead_eventos … correo_secuencia` |
| RF-62 C12 | S | «cada cambio de segmento encola la copia al CRM» | M; con el módulo pasa (el bloque 1 ya dejó la condición) |
| RF-62 C13 | S | «el segmento espera la copia del estado de S1» | M |
| RF-62 C14 | S | «sin la migración no escribe y lo deja en el log» | M |
| RF-62 C15 | S | «si Supabase no lee, la pasada sigue sin escribir» | M |
| RF-62 C16 | S | «un PATCH fallido no detiene a los demás» | M |
| RF-62 C17 | S | «la misma pasada de la cola recalcula el segmento» | M |
| RF-62 C18 | S | «el segmento se decide antes que el correo» | M |
| RF-62 C19 | S | «el segmento no habla con el CRM» | M |
| RN-24 C1 a C19 | S | «RN-24 · C1 …» a «RN-24 · C19 …», con los nombres de la spec | M |

## Comando corrido
`pnpm exec vitest run src/lib/correos/segmentos.test.ts src/lib/correos/secuencia-escritura.test.ts`
→ 29 pasados · 1 fallido (RF-62 C7) · `segmentos.test.ts` no carga.

`pnpm typecheck` → un solo error, esperado: TS2307 del módulo `@/lib/correos/segmentos`. `eslint` de los dos archivos:
0 errores y 1 aviso que ya existía (`ENLACE_AGENDA`).

**Comprobación de que se puede poner en verde** (copia del repo fuera del árbol, con una implementación descartable,
ya borrada): la suite completa dio 679 pasados y 1 fallido, RF-62 C11 (la migración). No hizo falta cambiar
`salidas.test.ts` ni `salidas-rutas.test.ts`.

## Para el constructor
- `segmentos.ts` exporta `SEGMENTOS`, `segmentoDe(fila, ahora)`, `transicionSegmento(fila, ahora)` y
  `pasadaSegmentos({ supabase, fetchImpl, sleep, ahora, logger })`.
- **C14:** `pedirSupabase` no entrega el cuerpo de una respuesta de error; para distinguir `code: "42703"` hay que
  leerlo (en `salidas.ts`, que está en §4). Otro 400 no puede loguear `segmentos_sin_migracion` y sí deja un
  `logger.error`.
- La lectura de segmentos es **un solo** `GET` a `/rest/v1/leads?`; los tests la reconocen porque pide
  `correo_secuencia` dentro de `lead_eventos(…)` (la de SE pide `etapa_venta,creado_en`). Su `citas(…)` incluye
  `inicio` y la URL no lleva `email`, `nombre` ni `oferta=eq.escritura`.
- El `PATCH` de cada lead va exactamente a `/rest/v1/leads?id=eq.<uuid>`, sin más filtros.
- Los eventos de espera y de migración van por `logger.log`; los de fallo, por `logger.error`.

## Criterios sin test
- Ninguno. La segunda verificación de RF-62 C19 (`git diff … --diff-filter=A -- src/app/api n8n` vacío) es una
  ausencia de cambio y la mide el comando de la spec; `n8n-sin-negocio.test.ts` sigue sin cambios.

## Candado (el constructor no puede editarlos)
- `src/lib/correos/segmentos.test.ts` (nuevo)
- `src/lib/correos/secuencia-escritura.test.ts` (caso «RF-62 · C7» y el import de `marcaDelEnvio`)

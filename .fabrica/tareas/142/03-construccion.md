# Construcción · tarea 142 · bloque 5/6 (RN-23) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/interacciones.ts | A | `CAMPOS_INTERACCION` (los 9 campos de RN-23 en el orden de la spec), `filaInteraccion` (copia solo los campos permitidos que trae el objeto; descarta el resto, también `id` y `creado_en`), `RUTA_PURGA_INTERACCIONES` y `manejarPurgaInteracciones`: secreto (503 `interacciones_sin_config`, `falta: N8N_HMAC_SECRET`) → firma sobre el cuerpo crudo con `verificarFirma` (401, sin tocar Supabase) → Supabase (503, `falta: supabase`) → `POST /rest/v1/rpc/interacciones_purgar` con cuerpo `{}`. Reutiliza `pedirSupabase` de `salidas.ts` (1 reintento en 429/5xx/red, ninguno en 404). Respuesta no entera o negativa → 502 `motivo: respuesta ilegible`. Logs solo con evento, ruta, estado, intentos y conteo |
| src/app/api/interacciones/purgar/route.ts | A | `POST` que lee `request.text()`, `x-iapro-firma`, `process.env.N8N_HMAC_SECRET` y `leerConfigSupabase(process.env)` y delega en `manejarPurgaInteracciones`; `Cache-Control: no-store`; sin `GET` ni `export const runtime`. Mismo patrón que `src/app/api/salidas/hecha/route.ts` |
| src/lib/social.ts | M | La fila que se inserta en `interacciones` ahora pasa por `filaInteraccion` (C2 pedía `filaInteraccion` en el archivo). Ninguna otra línea cambia |
| n8n/workflows/pruebas/embudo-salidas.json | M | Dos nodos **después** de los de hoy: disparo «Cada día a las 4:00» (`days`, `daysInterval: 1`, `triggerAtHour: 4`, `triggerAtMinute: 0`; el workflow ya trae `America/Santiago`) y nodo Code «Purga de interacciones», unidos en `connections`. El nodo copia el bloque puro `salidas` tal cual, firma el cuerpo vacío con `firmar`, hace `POST $env.APP_URL + /api/interacciones/purgar` y lanza error si la app no responde `ok: true` (o si `httpRequest` falla). No nombra `90`, `days`, `rpc/` ni `supabase`, ni ningún campo de negocio de la guardia RN-15 |
| docs/embudo-escritura/01-diseno-construccion.md | M | §15, punto de la purga: la llama `embudo-salidas` una vez al día por `POST /api/interacciones/purgar`, n8n no habla con Supabase, y «El día que `pg_cron` esté habilitado … debe colgar de `pg_cron` y no de n8n» (R2). Se quitó «programada en Supabase con `pg_cron` o» |
| docs/embudo-escritura/06-videos-y-sesiones.md | M | §2, fila de Meta for Developers: antes de suscribir el webhook, abrir `/legal/privacidad` publicada y comprobar la fila «Meta (Instagram y Facebook)»; si no está, no se suscribe |

## Criterios → test que lo cubre
Verdes con `pnpm exec vitest run src/lib/interacciones.test.ts src/lib/social.test.ts src/lib/salidas-n8n.test.ts src/lib/n8n-sin-negocio.test.ts src/lib/integracion-cerebro.test.ts` → 5 archivos, 67 casos.
- RN-23 · C1 → `src/lib/interacciones.test.ts` › «RN-23 · C1 · la fila de interacciones solo lleva los campos permitidos»
- RN-23 · C2 → `src/lib/social.test.ts` › «RN-23 · C2 · no guarda más campos que los permitidos»; `grep -c filaInteraccion src/lib/social.ts` → 2
- RN-23 · C3 → `src/lib/social.test.ts` › «RN-23 · C3 · solo se escribe a quien escribió primero» (ya verde desde el bloque 4)
- RN-23 · C4 → `src/lib/social.test.ts` › «RN-23 · C4 · una reacción no es escribir primero…» (ya verde)
- RN-23 · C5 → `src/lib/social.test.ts` › «RN-23 · C5 · ningún texto de social.ts pide un dato personal» (ya verde)
- RN-23 · C6 → `src/lib/interacciones.test.ts` › «RN-23 · C6 · la purga llama a interacciones_purgar y responde cuántas borró»
- RN-23 · C7 → «RN-23 · C7 · 401 con firma inválida y sin tocar Supabase»
- RN-23 · C8 → «RN-23 · C8 · 503 sin secreto o sin Supabase»
- RN-23 · C9 → «RN-23 · C9 · 502 si Supabase falla, sin reintentar un 404»
- RN-23 · C10 → «RN-23 · C10 · la ruta firmada delega en manejarPurgaInteracciones»
- RN-23 · C11 → `src/lib/salidas-n8n.test.ts` › «RN-23 · C11 · embudo-salidas llama a la purga una vez al día sin decidir nada»
- RN-23 · C12 → `src/lib/salidas-n8n.test.ts` › «RN-23 · C12 · el nodo de purga firma, llama y falla si la app no responde ok»
- RN-23 · C13 → las pruebas de hoy en verde sin tocarlas: `salidas-n8n.test.ts` (RF-44 C20–C24), `n8n-sin-negocio.test.ts` (RN-15 C1–C11) e `integracion-cerebro.test.ts` (C2 sigue viendo solo las rutas de la cola en el primer nodo Code)
- RN-23 · C14 → `src/lib/interacciones.test.ts` › «RN-23 · C14 · el diseño dice quién llama la purga y que pasa a pg_cron cuando exista»
- RN-23 · C15 → `src/lib/interacciones.test.ts` › «RN-23 · C15 · el paso de Meta pide la política publicada antes del webhook»

Además: `pnpm typecheck` sin errores; `eslint` de los tres archivos de código sin avisos; `pnpm exec vitest run src/lib` →
52 archivos, 633 casos en verde; `pnpm brain:check` 0 errores (los avisos de tamaño de `.claude/agents/` ya estaban);
`pnpm spec:check` 0 errores; `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/142/01-spec.md` →
salida 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno de alcance. Decisiones menores que la spec no fija: el log de la purga lleva además `ruta`, como los de la
  cola; una respuesta de Supabase que es número pero no entero ≥ 0 también cuenta como «respuesta ilegible»; el nodo
  nuevo manda `Content-Type: application/json` con cuerpo vacío, igual que la pasada de salidas al pedir pendientes.

## Notas fuera de alcance (FA-128)
- P2 de la spec sigue abierta: la skill `plataforma-automatizacion` («Los workflows de hoy») dice que `embudo-salidas`
  corre cada 10 minutos y nada más; ahora además pide la purga cada día a las 4:00 de Chile. Ningún agente toca
  `.claude/`: lo actualiza Sergio o el bibliotecario al cerrar la tanda.
- Para Sergio en la última tanda (ya en §6 de la spec): aplicar la migración del bloque 2 antes de reimportar
  `embudo-salidas` (sin ella la ruta responde 502 cada día sin dañar nada), reimportar el workflow en el n8n **iapro ·
  PRODUCCIÓN** sobre un flujo nuevo y vacío, y suscribir el webhook de Meta solo con la política publicada.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

# Construcción · tarea 119 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/supabase.ts` | M | agrega `estadoSalud(env, fetchImpl?)` y su tipo `EstadoSalud`. Reutiliza `leerConfigSupabase` y `supabaseResponde` sin tocarlas: sin configuración → 503 `{ ok: true, supabase: "sin_configurar" }`; responde → 200 `ok`; no responde o sin red → 503 `error` (C1–C3) |
| `src/app/api/salud/route.ts` | M | mantiene `await connection()` y responde con un solo `Response.json(cuerpo, { status, headers: { "Cache-Control": "no-store" } })` de `estadoSalud(process.env)`. El comentario de cabecera ya no nombra el cron del hosting: dice que lo llama el flujo `supabase-despierto` del n8n de iapro (C4) |
| `n8n/workflows/pruebas/supabase-despierto.json` | M | tres nodos (disparo 8:00 · ping · correo), sin `iapro-dev`/`iapro-qa` ni sus `connections`; sigue `"active": false`. Texto del correo: qué pasó (estado HTTP), hora de Chile, qué hacer (panel de Supabase con la cuenta @iapro.cl → «Resume project»; si está activo, revisar las variables de Supabase de la app). Sin «Restore project» ni la frase de la clave por proyecto. Asunto, remitente/destinatario (`EMAIL_REMITENTE`), reintentos y `timeout` sin cambios. El ping pasa de la posición `[260, 0]` a `[260, 200]` (solo dibujo, para que quede en línea con los otros dos) (C5–C8) |
| `infra/n8n/README.md` | M | §«Workflow `supabase-despierto`»: tabla de tres nodos, sin variables ni pasos de `iapro-dev`/`iapro-qa` ni «segunda línea»; pasos de Sergio en orden: flujo nuevo y vacío en el n8n iapro · PRODUCCIÓN (`8d8d4569`) → Import from File → Execute → Active → recién después apagar el cron del hosting → qué hacer si llega el aviso («Resume project» con la cuenta @iapro.cl) (C10) |
| `docs/brain/infra-y-cuentas.md` | M | §3: fila `dev` con el 503; fila «Que no se pause» con el flujo de n8n a las 8:00 de Chile (sin horas UTC); párrafo del pendiente del 15-dic-2026 dado por cerrado en el repo. §4.1: fila `supabase-despierto` «Sin publicar» y fuera la frase «no es un flujo: vive como servicio cron» (C11) |

## Criterios → test que lo cubre
- C1 → `src/lib/supabase.test.ts` › «C1 · sin configuración responde 503 sin llamar a Supabase» (verde)
- C2 → `src/lib/supabase.test.ts` › «C2 · Supabase responde: 200 ok» (verde)
- C3 → `src/lib/supabase.test.ts` › «C3 · Supabase no responde o sin red: 503 error» (verde)
- C4 → los cinco `grep -c` sobre `src/app/api/salud/route.ts`: `1 · 1 · 1 · 1 · 0` (medido)
- C5 → `src/lib/supabase-despierto.test.ts` › «C5 · tres nodos, cada día a las 8:00 de Chile, inactivo» (verde)
- C6 → `src/lib/supabase-despierto.test.ts` › «C6 · el ping a /api/salud avisa solo por su salida de error» (verde)
- C7 → `src/lib/supabase-despierto.test.ts` › «C7 · solo el embudo, sin decisiones ni secretos» (verde)
- C8 → `src/lib/supabase-despierto.test.ts` › «C8 · el correo dice qué pasó, la hora de Chile y qué hacer» (verde)
- C9 → `git diff origin/dev...HEAD --stat -- src/lib/n8n-sin-negocio.test.ts ':(exclude).fabrica'` sin salida y
  `pnpm exec vitest run src/lib/n8n-sin-negocio.test.ts` en verde (medido)
- C10 → greps sobre `infra/n8n/README.md`: `0 · 1 · 1 · 2`; «Import from File … supabase-despierto.json» en la línea 90,
  primera «apaga … cron» en la línea 94 (medido)
- C11 → greps sobre `docs/brain/infra-y-cuentas.md`: el primero `0`; una sola fila `supabase-despierto` con `8:00` y sin
  `Publicado`; «Que no se pause» con `n8n` y `8:00`; `dev` con `503` (medido)

Comandos corridos: `pnpm exec vitest run src/lib/supabase.test.ts src/lib/supabase-despierto.test.ts src/lib/n8n-sin-negocio.test.ts`
→ 31 pasados · `pnpm exec vitest run src/lib` → 42 archivos, 515 pasados · `pnpm typecheck` → sin errores ·
`pnpm exec eslint` sobre los dos `.ts` → sin hallazgos · `pnpm brain:check` → 0 errores (42 avisos, ya existentes, de
`.claude/agents/*`) · `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/119/01-spec.md` → «SIN
PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno de alcance. Solo el cambio de posición del nodo ping en el lienzo de n8n (`[260, 0]` → `[260, 200]`), que no
  cambia el comportamiento.

## Notas fuera de alcance (FA-128)
- Al publicar el flujo, la Spec (RF-33 «Cron Runs» y TBD-15 «00:00 UTC»), la skill `plataforma-datos` (§Supabase, «el
  servicio cron `supabase-despierto` de Railway»), la skill `plataforma-automatizacion` (tabla de workflows) y
  `docs/decisiones-equipo.md:67` quedan desactualizadas: spec §7 P1 y P2.
- S4 de la spec: si el servicio `dev` tuviera en el panel un healthcheck a `/api/salud`, sus despliegues fallarían
  con el nuevo 503. Lo revisa Sergio al aprobar el PR.
- Los nombres del panel de Railway del paso 5 del README («Settings» → «Delete Service» o quitar el «Cron Schedule»)
  no se pudieron comprobar desde la fábrica.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

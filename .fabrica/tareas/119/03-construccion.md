# Construcción · tarea 119 · vuelta 2
Estado: LISTA

## Archivos (esta vuelta)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `n8n/workflows/pruebas/supabase-despierto.json` | M | En el `jsonBody` de «Avisar por correo», las 6 apariciones de `\n` (las únicas del archivo, todas en la línea 65) pasan a `\\n`: la expresión recibe la secuencia de escape y no un salto de línea real dentro de un string entre comillas dobles. Texto, asunto, remitente y el resto del nodo, iguales (pendiente 1) |
| `infra/n8n/README.md` | M | Paso 4 nuevo entre «Execute workflow» y «Active»: cambiar `/api/salud` por `/api/salud-prueba` en el nodo `embudo-iapro (app)`, ejecutar, confirmar que llega el correo «Supabase sin respuesta» a `EMAIL_REMITENTE`, devolver la URL a `/api/salud` y guardar; si no llega, no seguir. Pasos 4–6 pasan a 5–7 (pendiente 2) |

Sin cambios en esta vuelta (vienen de la vuelta 1): `src/lib/supabase.ts`, `src/app/api/salud/route.ts`,
`docs/brain/infra-y-cuentas.md`.

## Criterios → test que lo cubre
- C1 → `src/lib/supabase.test.ts` › «C1 · sin configuración responde 503 sin llamar a Supabase» (verde)
- C2 → `src/lib/supabase.test.ts` › «C2 · Supabase responde: 200 ok» (verde)
- C3 → `src/lib/supabase.test.ts` › «C3 · Supabase no responde o sin red: 503 error» (verde)
- C4 → los cinco `grep -c` sobre `src/app/api/salud/route.ts`: `1 · 1 · 1 · 1 · 0` (sin cambios desde la vuelta 1)
- C5 → `src/lib/supabase-despierto.test.ts` › «C5 · tres nodos, cada día a las 8:00 de Chile, inactivo» (verde)
- C6 → `src/lib/supabase-despierto.test.ts` › «C6 · el ping a /api/salud avisa solo por su salida de error» (verde)
- C7 → `src/lib/supabase-despierto.test.ts` › «C7 · solo el embudo, sin decisiones ni secretos» (verde)
- C8 → `src/lib/supabase-despierto.test.ts` › «C8 · el correo dice qué pasó, la hora de Chile y qué hacer» (verde),
  más la evaluación de la expresión (abajo)
- C9 → `git diff origin/dev...HEAD --stat -- src/lib/n8n-sin-negocio.test.ts ':(exclude).fabrica'` sin salida y
  `src/lib/n8n-sin-negocio.test.ts` en verde (medido)
- C10 → greps sobre `infra/n8n/README.md`: `0 · 1 · 1 · 2`; «Import from File … supabase-despierto.json» en la línea 90,
  `salud-prueba` en la 92 y la primera «apaga … cron» en la 98 (medido)
- C11 → sin cambios desde la vuelta 1

## Pendientes del aprobador (vuelta 1)
1. **[rev-codigo] `jsonBody` no compila** → atendido. Medido con un script del scratchpad (fuera del repo): `JSON.parse`
   del archivo, `jsonBody` de «Avisar por correo» sin `={{` y `}}`, `new Function('$env','$prevNode','$now','$json',
   'return (' + expr + ')')`, llamada con `$env.EMAIL_REMITENTE`, `$prevNode.name = "embudo-iapro (app)"`, un `$now`
   simulado con `setZone().toFormat()` y tres `$json` (`{ error: { httpCode: "503" } }`, `{ error: { status: 0 } }`,
   `{}`). No lanza; `JSON.parse` del resultado da `subject` «Supabase sin respuesta: embudo-iapro (app)» y un
   `textContent` de 4 párrafos separados por `\n\n` («… estado HTTP 503).» y, sin código, «… estado HTTP sin
   respuesta).»). `pnpm exec vitest run src/lib/supabase-despierto.test.ts src/lib/n8n-sin-negocio.test.ts
   src/lib/supabase.test.ts` → 3 archivos, 31 pasados.
2. **[rev-codigo] probar el aviso antes de publicar** → atendido con el paso 4 nuevo del README. Medido:
   `grep -n "Import from File.*supabase-despierto.json"` → 90 · `grep -n "salud-prueba"` → 92 ·
   `grep -n -i "apaga.*cron"` → 98. Los cuatro `grep -c` de C10 siguen en `0 · 1 · 1 · 2`.

Comandos corridos: los de arriba · `pnpm typecheck` → sin errores · `pnpm brain:check` → `ERRORES (0)` ·
`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/119/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Desvíos
- Ninguno.

## Notas fuera de alcance (FA-128)
- Siguen las de la vuelta 1: la Spec (RF-33, TBD-15), la skill `plataforma-datos` (§Supabase, «el servicio cron
  `supabase-despierto` de Railway»), la skill `plataforma-automatizacion` (tabla de workflows) y
  `docs/decisiones-equipo.md:67` quedan desactualizadas cuando Sergio apague el cron (spec §7 P1 y P2; hallazgo baja 4
  de rev-codigo, para «Pendientes» del PR).
- S4 de la spec: si el servicio `dev` tuviera un healthcheck del panel a `/api/salud`, sus despliegues fallarían con el
  nuevo 503. Lo revisa Sergio al aprobar el PR.
- Los nombres del panel de Railway del paso 6 del README no se pudieron comprobar desde la fábrica.

## Tests que creo mal (no los toqué: decide el aprobador)
- `src/lib/supabase-despierto.test.ts` › C8 (hallazgo baja 3 de rev-codigo): solo busca subcadenas en `jsonBody`, por
  eso pasó en verde con una expresión que no compilaba. Propuesta: si se relanza el probador, un caso que evalúe el
  contenido de `={{ … }}` con `new Function` y `$env`, `$prevNode`, `$now` y `$json` simulados y haga `JSON.parse` del
  resultado (lo mismo que medí arriba a mano).

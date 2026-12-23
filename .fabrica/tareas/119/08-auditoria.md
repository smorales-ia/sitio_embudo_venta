VEREDICTO: PASA

# Auditoría ciega · tarea 119 · vuelta 2

Rama `fabrica/119-chequeo-salud-supabase-n8n` (HEAD `1e3b115`) contra `origin/dev`. Leí solo `01-spec.md`, el diff
(`git diff origin/dev...HEAD -- . ':(exclude).fabrica'`), los archivos del repo y las skills; nada de los informes 02–07.

## Criterios del cambio

| Cn | Veredicto | Evidencia (medida por mí) |
|---|---|---|
| C1 | OK | `src/lib/supabase.ts:169-170`: sin config → `{ status: 503, cuerpo: { ok: true, supabase: "sin_configurar" } }` antes de tocar `fetchImpl`. `src/lib/supabase.test.ts:159-166` «C1 · sin configuración responde 503 sin llamar a Supabase» en verde (`toStrictEqual` + `not.toHaveBeenCalled`) |
| C2 | OK | `src/lib/supabase.ts:172-174` reutiliza `supabaseResponde` (GET a `/rest/v1/leads?select=id&limit=1`, `supabase.ts:143-151`). Test «C2 · Supabase responde: 200 ok» (`supabase.test.ts:168-175`) afirma URL exacta, método `GET` y una sola llamada; en verde |
| C3 | OK | Test «C3 · Supabase no responde o sin red: 503 error» (`supabase.test.ts:177-186`) con `respuesta(503)` y `new Error("sin red")`, `toStrictEqual` (sin otra clave); en verde |
| C4 | OK | `grep -c` sobre `src/app/api/salud/route.ts`: `estadoSalud(process.env)` → 1 · `Response.json(` → 1 · `no-store` → 1 · `await connection()` → 1 · `Railway` → 0. Un solo `Response.json` (`route.ts:15`) |
| C5 | OK | JSON leído con script propio: `name` `supabase-despierto`, `active` `false`, `settings.timezone` `America/Santiago`, tres nodos en orden (`Cada día a las 8:00` scheduleTrigger · `embudo-iapro (app)` httpRequest · `Avisar por correo` httpRequest), regla `[{ field: "days", daysInterval: 1, triggerAtHour: 8, triggerAtMinute: 0 }]`, claves de `connections` exactamente las dos, el disparo conecta solo al ping. Test «C5 · …» en verde |
| C6 | OK | Nodo `embudo-iapro (app)`: `url` = `={{ String($env.APP_URL \|\| '').replace(/[/]+$/, '') + '/api/salud' }}`, sin `method` (GET por defecto), `options` = `{"timeout":20000}` exacto, `onError: continueErrorOutput`, `retryOnFail: true`, `maxTries: 3`, `waitBetweenTries: 5000`; `connections` → `[[], [Avisar por correo]]`. Test «C6 · …» en verde |
| C7 | OK | Ninguno de los 16 textos prohibidos aparece en el JSON (test «C7 · …» en verde, uno a uno con `not.toContain`). Yo revisé el archivo completo: sin `supabase.co`, sin `credentials`, sin host de Railway, sin `iapro-dev`/`iapro-qa`, sin IF/Switch/Filter/Code |
| C8 | OK | Nodo `Avisar por correo`: `method` `POST`, `url` `https://api.brevo.com/v3/smtp/email`, cabecera `api-key` = `={{ $env.BREVO_API_KEY }}`; `jsonBody` contiene `$env.EMAIL_REMITENTE`, `$prevNode.name`, `httpCode`, `setZone("America/Santiago")`, `@iapro.cl`, `Resume project`; no contiene `Restore project`, `para ese proyecto tenga su clave`, `!` (verificado con script), `description`, `$json.body`, `$json.data`. Asunto intacto: `"Supabase sin respuesta: " + $prevNode.name`. Test «C8 · …» en verde |
| C9 | OK | `git diff origin/dev...HEAD --stat -- src/lib/n8n-sin-negocio.test.ts ':(exclude).fabrica'` → sin salida. `TZ=UTC pnpm vitest run src/lib/n8n-sin-negocio.test.ts` → 11 passed (11) |
| C10 | OK | `grep -c -E "SUPABASE_IAPRO\|iapro-dev\|iapro-qa\|Restore project\|segunda línea"` → 0 · `Resume project` → 1 · `nuevo y vacío` → 1 · `8d8d4569` → 2 · `Import from File.*supabase-despierto.json` en línea 90 < `apaga.*cron` en línea 98 |
| C11 | OK | `grep -c -E "00:00 UTC\|no es un flujo…\|Pendiente que Sergio dejó…\|el que falla es el cron"` → 0 · fila `supabase-despierto` (una línea, `docs/brain/infra-y-cuentas.md:87`) contiene `8:00` y no `Publicado` · fila `Que no se pause` (línea 41) contiene `n8n` y `8:00` · fila `dev` (línea 38) contiene `503` |

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 119`)

```
CE1 OK · 35 archivos, todos en la spec o en .fabrica/tareas/119/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```
CE4 no aplica (el diff no toca `plantillas/produccion/**`). El aviso `[tamano]` de CE3 es de `.claude/agents/*`, que
esta rama no toca (diff contra `.claude` vacío): viene de `dev`.

## Alcance

| Archivo del diff | Spec §4 | Dentro / fuera |
|---|---|---|
| `src/lib/supabase.ts` | sí (+22, solo agrega `EstadoSalud` y `estadoSalud`; `supabaseResponde` y `leerConfigSupabase` intactas) | dentro |
| `src/lib/supabase.test.ts` | sí | dentro |
| `src/app/api/salud/route.ts` | sí | dentro |
| `n8n/workflows/pruebas/supabase-despierto.json` | sí (salen `iapro-dev`, `iapro-qa` y sus conexiones; mismo asunto, remitente, reintentos y timeout) | dentro |
| `src/lib/supabase-despierto.test.ts` | sí | dentro |
| `infra/n8n/README.md` | sí | dentro |
| `docs/brain/infra-y-cuentas.md` | sí | dentro |

Alcance NO respetado: `docs/_md/**`, `src/lib/n8n-sin-negocio.test.ts`, `.claude/**`, `.github/**`,
`docs/decisiones-equipo.md`, `content/legal/**` sin cambios (diff-stat vacío sobre esas rutas). Sin variable ni secreto
nuevo; `EMAIL_AVISOS_DUENO` no aparece en el flujo. Ningún nodo IF/Switch/Filter/Code.

## Reglas duras

- `reglas-proyecto` (auditor): `docs/decisiones-equipo.md` y `content/legal/` intactos. La Spec intacta (R4).
- `plataforma-datos`: `estadoSalud` solo lee (`select=id&limit=1`) con `fetch` inyectado; tests con `fetch` simulado;
  sin `NEXT_PUBLIC_SUPABASE_*`; ninguna referencia a `ymoppdobhtffxoojkskt` en el JSON.
- `plataforma-automatizacion`: el flujo no decide (guardia RN-15 verde, sin excepciones nuevas); `BREVO_API_KEY` solo
  en n8n vía `$env`; JSON sin credenciales ni ids de credencial; la app sigue sin llamar a Brevo (el host aparece en
  `src/lib/supabase-despierto.test.ts` solo como afirmación del test; la guardia C9 excluye `*.test.ts` a propósito y
  la spec C8 lo exige). El n8n se nombra como «iapro · PRODUCCIÓN» en README y brain. Publicar el flujo y apagar el
  cron quedan como pasos de Sergio, en el orden correcto.
- `stack-app`: Route Handler sin `runtime`, con `await connection()`; sin pantalla tocada; sin dependencias nuevas.
- Choque reportado por la spec (S·Choque de fuentes): la skill `stack-app` dice que `vitest.config.mts` incluye solo
  `src/lib/*.test.ts` y el archivo real incluye `src/**/*.test.ts`. No afecta esta tarea; gana la skill y lo reporto.
- Dato que queda viejo (P2 de la spec, fuera del alcance): la skill `plataforma-datos` §Supabase todavía dice que el
  ping es el «servicio cron `supabase-despierto` de Railway». Para el bibliotecario.

## Comandos que corrí (todos en esta sesión, sobre HEAD `1e3b115`)

| Comando | Resultado |
|---|---|
| `pnpm typecheck` | exit 0 (`next typegen && tsc --noEmit`) |
| `TZ=UTC pnpm test` | 43 archivos, 523 pruebas, todas en verde |
| `TZ=UTC pnpm vitest run src/lib/n8n-sin-negocio.test.ts` | 11/11 en verde (C9) |
| `TZ=UTC pnpm vitest run src/lib/supabase.test.ts src/lib/supabase-despierto.test.ts` | 2 archivos, 20 pruebas en verde |
| `pnpm lint` | 0 errores, 23 avisos; ninguno en archivos del diff |
| `pnpm test:hooks` | pass 1021 · fail 0 |
| `pnpm brain:check` | exit 0 (avisos `[tamano]` en 6 agentes de `.claude/agents/`, no tocados por esta rama) |
| `pnpm spec:check` | mapa al día · 116 archivos · 0 errores |
| `pnpm build` | exit 0; `/api/salud` como ruta dinámica (ƒ) |
| `node scripts/fabrica/alcance.mjs verificar 119` | CUMPLE (arriba) |

## FAIL

Ninguno.

## Observaciones (no bloquean)

- README paso 4 propone probar el aviso cambiando la URL a `/api/salud-prueba`: no está en la spec, pero es un paso del
  responsable, no cambia el JSON y encaja con «probar» antes de publicar.
- `S4` de la spec sigue siendo un pendiente para Sergio: si el servicio `dev` del hosting tuviera un healthcheck a
  `/api/salud`, sus despliegues fallarían con el 503 de `sin_configurar`.

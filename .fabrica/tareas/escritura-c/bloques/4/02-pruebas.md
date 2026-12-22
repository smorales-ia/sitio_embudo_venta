# Pruebas en rojo · bloque 4/6 · RN-20 · medición por clic de la secuencia SE

## Contrato de nombres que fijan los tests (la spec no los nombra; el constructor los respeta)

En `src/lib/correos/secuencia-escritura.ts` (exports nuevos):

- `codigoSeDelEvento(evento: { tags?: unknown; tag?: unknown }): string | null`: recibe el evento **ya parseado**;
  `tags` lista o `tag` texto (`'["se-e3"]'` o `"se-e3"`); solo `se-e1` a `se-e5`, otro código o ninguno da `null`.
- `interesDecaidoSe(lead: { interes, correo_ultimo_clic }, ahora: Date): "tibio" | "frio" | undefined`.
- `medirEventoSe(deps)` con `deps = { supabase: SupabaseConfig, evento: string (nombre del evento de Brevo: click,
  unique_opened, hard_bounce, spam, unsubscribed), codigo: string, email: string, fecha: Date, enlace?: string,
  fetchImpl?, sleep?, logger? }`. Devuelve `{ ok: true }` (también cuando el email no está en `leads` o el clic no cuenta)
  o `{ ok: false, status?: number, intentos: number }` si Supabase falla. Orden: `POST rpc/lead_correo_por_email`
  (cuerpo `{ p_email }`, leyendo el JSON), luego `POST correo_eventos` y, si el clic cuenta, `PATCH leads?id=eq.<id>`
  con `{ correo_clics, correo_ultimo_clic, interes }`. `rebote`/`queja`/`baja` solo insertan el evento.
- La pasada (`pasadaSecuenciaEscritura`) lee también `interes` y `correo_ultimo_clic` de `leads` y hace `PATCH
  leads?id=eq.<id>` con `{ interes }` solo si el interés decae.

En `src/lib/email/rutas.ts`: `EventoBrevoDeps` gana `supabase?: SupabaseConfig | null`; con código SE sin
`supabase` responde 503 con `{"evento":"email_sin_config","ruta":"/api/email/brevo","falta":"supabase"}`; con Supabase
caído, 502 con `{"evento":"email_supabase_fallido","ruta":...,"status":..,"intentos":..}`. `HUBSPOT_TOKEN` solo se
exige para eventos sin código SE.

## Tabla

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `src/lib/correos/secuencia-escritura.test.ts` | `RN-20 · C1 · el código sale de tags o de tag` | `TypeError: codigoSeDelEvento is not a function` (función nueva que crea la spec) |
| C2 | `src/lib/email/rutas.test.ts` | `RN-20 · C2 · un clic en la agenda con etiqueta se-e1 queda en Supabase` | `AssertionError: expected 502 to be 200` (hoy exige HUBSPOT_TOKEN y lee HubSpot) |
| C3 | secuencia-escritura.test.ts | `RN-20 · C3 · el primer clic en otro enlace deja tibio` | `TypeError: medirEventoSe is not a function` |
| C4 | secuencia-escritura.test.ts | `RN-20 · C4 · dos clics dejan caliente` | `TypeError: medirEventoSe is not a function` |
| C5 | secuencia-escritura.test.ts | `RN-20 · C5 · un clic en el enlace del SaaS deja caliente` | `TypeError: medirEventoSe is not a function` |
| C6 | secuencia-escritura.test.ts | `RN-20 · C6 · el clic que no cuenta no escribe nada` (con gemelo de presencia) | `TypeError: medirEventoSe is not a function` |
| C7 | secuencia-escritura.test.ts | `RN-20 · C7 · la apertura solo se guarda` | `TypeError: medirEventoSe is not a function` |
| C8 | secuencia-escritura.test.ts | `RN-20 · C8 · rebote y queja quedan como evento` (suma `baja`) | `TypeError: medirEventoSe is not a function` |
| C9 | secuencia-escritura.test.ts | `RN-20 · C9 · el decaimiento es a 7 y 30 días` | `TypeError: interesDecaidoSe is not a function` |
| C10 | secuencia-escritura.test.ts | `RN-20 · C10 · la pasada guarda el interés decaído` (con gemelo a 6 días) | `AssertionError: expected [] to deeply equal [ { interes: 'tibio' } ]` |
| C11 | `src/lib/email/rutas.test.ts` | `RN-20 · C11 · un evento de la S1 sigue midiéndose en HubSpot` | **pasa hoy**: es guardia de regresión (el comportamiento S1 ya existe y no debe cambiar) |
| C12 | rutas.test.ts | `RN-20 · C12 · la medición de SE no necesita HUBSPOT_TOKEN` | `AssertionError` (502 en vez de 200) |
| C13 | rutas.test.ts | `RN-20 · C13 · sin configuración de Supabase responde 503` | `AssertionError: expected 502 to be 503` |
| C14 | rutas.test.ts | `RN-20 · C14 · Supabase caído responde 502 sin datos personales` | `AssertionError` (no hay log `email_supabase_fallido`) |
| C15 | rutas.test.ts | `RN-20 · C15 · un email que no está en leads se acusa sin escribir` | `AssertionError: expected 502 to be 200` |
| C16 | rutas.test.ts | `RN-20 · C16 · el email va en el cuerpo, nunca en la URL` | `AssertionError` (no hay POST a la función RPC) |
| C17 | `src/lib/migracion-lead-correo.test.ts` | `RN-20 · C17 · la función solo lee leads y queda en el registro` | `AssertionError: create or replace function public.lead_correo_por_email(p_email text): expected '' to contain ...` |

## Comando y resumen

`pnpm exec vitest run src/lib/correos/secuencia-escritura.test.ts src/lib/email/rutas.test.ts src/lib/migracion-lead-correo.test.ts`

Resultado: 16 fallidos (C1-C10, C12-C17), el resto pasa, incluido C11 (guardia). Los 5 tests previos de RF-36 y los de
RF-53 siguen verdes.

`pnpm typecheck`: los únicos errores son de mis archivos y son los tres imports que aún no existen
(`codigoSeDelEvento`, `interesDecaidoSe`, `medirEventoSe`, TS2305); los crea la spec, así que se resuelven al construir.

## Cn sin test

Ninguno. Aviso: C1, C3-C9 fallan con `is not a function` porque las funciones son nuevas (la spec §4 las crea); no hay
otra forma de rojo para un export que no existe.

## Hallazgo para el responsable

La migración que manda crear la spec, `20261221120000_lead_correo_por_email.sql`, tiene el **mismo prefijo de versión**
(`20261221120000`) que `20261221120000_crm_negocio_id.sql`, ya en el repo. Supabase exige versiones únicas por archivo
al aplicar con su CLI. Los tests siguen la spec (nombre exacto); conviene que el responsable decida si se renombra
(p. ej. `20261221130000_…`) y se ajusta C17.

## Candado (archivos de test creados o tocados; el constructor no puede editarlos)

- `src/lib/correos/secuencia-escritura.test.ts`
- `src/lib/email/rutas.test.ts`
- `src/lib/migracion-lead-correo.test.ts`

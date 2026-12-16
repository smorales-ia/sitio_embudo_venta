# Pruebas en rojo · tarea 74 · bloque 4/7 · RF-47

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | src/lib/calendly.test.ts | RF-47 · C1 · la clave calendlyUrlEscritura existe y viene vacía | expected undefined to be '' |
| C2 | src/lib/calendly.test.ts | RF-47 · C2 · escritura sin enlace válido no tiene agenda | TypeError: agendaDeOferta is not a function (la spec la crea) |
| C3 | src/lib/calendly.test.ts | RF-47 · C3 · cada oferta usa su enlace y el Diagnóstico no cambia | TypeError: agendaDeOferta is not a function |
| C5 | src/lib/calendly-webhook.test.ts | RF-47 · C5 · guarda la cita en Supabase con oferta escritura y encola el negocio | expected [] to have a length of 4 but got +0 |
| C6 | src/lib/calendly-webhook.test.ts | RF-47 · C6 · el email nunca va en una URL de Supabase ni en esos logs | expected 0 to be >= 4 (sin llamadas a Supabase) |
| C7 | src/lib/calendly-webhook.test.ts | RF-47 · C7 · una reserva del Diagnóstico solo guarda la cita | expected [] to have a length of 1 but got +0 |
| C8 | src/lib/calendly-webhook.test.ts | RF-47 · C8 · la etapa solo avanza hasta demo agendada | expected [] to have a length of 1 but got +0 |
| C9 | src/lib/calendly-webhook.test.ts | RF-47 · C9 · el mismo aviso dos veces no duplica la cita ni el negocio | expected [] to have a length of 2 but got +0 |
| C10 | src/lib/calendly-webhook.test.ts | RF-47 · C10 · la cancelación vuelve a calificado | expected [] to have a length of 2 but got +0 |
| C11 | src/lib/calendly-webhook.test.ts | RF-47 · C11 · cancelar una cita del Diagnóstico o desconocida no toca la etapa | expected [] to have a length of 1 but got +0 |
| C12 | src/lib/calendly-webhook.test.ts | RF-47 · C12 · la reprogramación cancela solo la cita vieja | expected [] to have a length of 1 but got +0 |
| C13 | src/lib/calendly-webhook.test.ts | RF-47 · C13 · sin lead en Supabase no se crea nada | expected [] to have a length of 1 but got +0 (rpc) |
| C14 | src/lib/calendly-webhook.test.ts | RF-47 · C14 · si Supabase falla HubSpot igual se intenta | expected 200 to be 202 |
| C15 | src/lib/calendly-webhook.test.ts | RF-47 · C15 · sin Supabase el webhook es el de hoy | expected false to be true (falta log cita_sin_supabase) |
| C16 | src/lib/calendly-webhook.test.ts | RF-47 · C16 · sin firma válida no se toca Supabase | pasa hoy (guardia de no regresión: 401/503/400 sin Supabase) |
| C17 | src/lib/calendly-webhook.test.ts | RF-47 · C17 · una reserva sin id no se guarda a medias | expected 200 to be 202 |
| C19 | src/lib/migracion-lead-por-email.test.ts | RF-47 · C19 · la función solo lee leads y solo la usa el servidor | expected '' to contain 'create or replace function public.lead_por_email(p_email text)' |

## Comando y resumen
`pnpm exec vitest run src/lib/calendly.test.ts src/lib/calendly-webhook.test.ts src/lib/migracion-lead-por-email.test.ts`
→ 3 archivos fallidos · 16 fallidos · 11 pasados (los 8 de RF-25, los 2 de Calendly previos y C16, que es guardia).

`pnpm typecheck`: el único error de mis archivos es TS2305 (`agendaDeOferta` aún no exportada; la spec la crea).

## Cn sin test vitest
- C4 (paso de agenda, componente): se verifica con grep, vitest no monta componentes:
  `grep -c "process.env.NEXT_PUBLIC_CALENDLY_URL_ESCRITURA" src/components/funnel/ScheduleStep.tsx`, `grep -c "agendaDeOferta" …`, `grep -c "AgendaSinConfigurar" …` y `grep -A8 "<ScheduleStep" src/components/funnel/Funnel.tsx`.
- C18 (Route Handler): `grep -c "leerConfigSupabase(process.env)" src/app/api/calendly/route.ts` = 1 y `grep -c "export const runtime" src/app/api/calendly/route.ts` = 0.

## Candado
- src/lib/calendly.test.ts
- src/lib/calendly-webhook.test.ts
- src/lib/migracion-lead-por-email.test.ts

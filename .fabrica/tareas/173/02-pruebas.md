# Pruebas · tarea 173 · vuelta 0

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `src/lib/calendly-webhook.test.ts` | `#173 · C1 · la cancelación encola el negocio a Lead antes de la etapa` | `expected [ … ] to have a length of 4 but got 2` |
| C2 | `src/lib/calendly-webhook.test.ts` | `#173 · C2 · fuera de demo agendada la cancelación no mueve el negocio` | `demo_hecha: expected [] to have a length of 1` (no hay `GET` a `leads`) |
| C3 | `src/lib/calendly-webhook.test.ts` | `#173 · C3 · si la cola falla la etapa no se toca y Calendly recibe 202` | `expected { status: 200 } to deeply equal { status: 202 }` |
| C4 | `src/lib/calendly-webhook.test.ts` | `#173 · C4 · sin la etapa del lead no se encola ni se cambia nada` | `expected { status: 200 } to deeply equal { status: 202 }` |
| C5 | `src/lib/calendly-webhook.test.ts` | `#173 · C5 · reprogramación, Diagnóstico o cita desconocida no mueven el negocio` | `expected [] to have a length of 1` (el gemelo de presencia; los tres casos de ausencia ya se cumplen) |
| C6 | `src/lib/calendly-webhook.test.ts` | `#173 · C6 · reagendar encola el negocio de vuelta a Demo agendada` | `calificado: expected [ negocio ] to deeply equal [ negocio, mover_negocio ]` |
| C7 | `src/lib/calendly-webhook.test.ts` | `#173 · C7 · si falla encolar el movimiento de la reserva Calendly recibe 202` | `expected { status: 200 } to deeply equal { status: 202 }` |
| C8 | `src/lib/salidas.test.ts` | `#173 · C8 · la clave del movimiento lleva la cita y cada ciclo cuenta` | las claves salen sin la cita |
| C9 | `src/lib/salidas.test.ts` | `#173 · C9 · mover_negocio a lead mueve el negocio guardado` | **pasa hoy** (regresión, spec §3) |
| C10 | `src/lib/proveedores/hubspot-crm.test.ts` | `#173 · C10 · mueve el negocio a la etapa de etiqueta Lead` | **pasa hoy** (regresión, spec §3) |
| C12 | `src/lib/calendly-webhook.test.ts` | `#173 · C12 · cancelar, reagendar y cancelar de nuevo mueven el negocio cada vez` | `expected [] to deeply equal [ …(3) ]` |

## Pruebas ya existentes ajustadas (spec §4)
- `RF-47 · C5` (5 llamadas a Supabase; la última es el `mover_negocio`), `C8`, `C9` (2 salidas por reserva) y `C10`
  (4 llamadas y 1 salida al cancelar). Las cuatro fallan hoy.
- El simulador `fetchSupabase` responde el `GET` a `leads` (por defecto `demo_agendada`) y deja fijar la respuesta de
  cada `POST` a `salidas`. En `fetchAvisos` (RF-48) el `GET` a `leads` trae `etapa_venta: "demo_agendada"`.
- `cancelacionConUri` acepta el id de la cita.

## Comando y resumen
`pnpm exec vitest run src/lib/calendly-webhook.test.ts src/lib/salidas.test.ts src/lib/proveedores/hubspot-crm.test.ts`
→ 75 pasados, **13 fallidos** (88): 8 casos #173 y las 4 de RF-47 en `calendly-webhook.test.ts`, y `#173 · C8` en
`salidas.test.ts`. Todos por aserciones del comportamiento que falta.

`pnpm typecheck` → 5 errores, todos `TS2353 … 'cita' does not exist` en `src/lib/salidas.test.ts` (l. 514–519). Es el
parámetro `cita?` que la spec manda crear; desaparecen al agregarlo.

## Sin test
- **C11:** no es de vitest (es el diff de la rama). Se verifica con
  `git diff --stat origin/dev...HEAD -- src/lib/proveedores/crm.ts src/lib/proveedores/hubspot-crm.ts src/lib/hubspot.ts supabase/migrations ':(exclude).fabrica'`
  → salida vacía.

## Nota sobre C3 (choque de la spec con el código de hoy)
C3 pide que ninguna línea del logger contenga el email. Sin `EMAIL_AVISOS_DUENO`, RF-48 ya deja la línea
`aviso_dueno_sin_destinatario` con el texto del aviso, que trae el email (`src/lib/avisos.ts` l. 147–150), y
`avisos.ts` está fuera del alcance. El test excluye solo ese evento y revisa todas las demás líneas, en línea con
spec §3 («queda el log `cita_supabase_fallida` sin el email»).

## Candado
- `src/lib/calendly-webhook.test.ts`
- `src/lib/salidas.test.ts`
- `src/lib/proveedores/hubspot-crm.test.ts`

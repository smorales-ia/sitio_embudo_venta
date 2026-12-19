# Pruebas en rojo · tarea 74 · bloque 5/7 · RF-48 (avisos de la demo)

## Tabla Cn → test → falla con
| Cn | Archivo de test | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | `src/lib/avisos.test.ts` | RF-48 · C1 · los textos de email-escritura.ts están tal cual en el diseño §12.6 | no carga: `Cannot find package '@/lib/avisos'` (módulo que la spec crea) |
| C2 | `src/lib/avisos.test.ts` | RF-48 · C2 · arma los dos avisos con la hora de Chile: prospecto | idem (módulo `avisos` aún no existe) |
| C3 | `src/lib/avisos.test.ts` | RF-48 · C3 · arma los dos avisos con la hora de Chile: dueño (y «un valor fuera de la tabla se muestra tal cual») | idem |
| C4 | `src/lib/avisos.test.ts` | RF-48 · C4 · la hora de Chile cambia con el horario de invierno | idem |
| C5 | `src/lib/avisos.test.ts` | RF-48 · C5 · sin EMAIL_AVISOS_DUENO solo encola el del prospecto | idem |
| C6 | `src/lib/avisos.test.ts` | RF-48 · C6 · la cancelación avisa al dueño | idem |
| C7 | `src/lib/avisos.test.ts` | RF-48 · C7 · los avisos no dependen del consentimiento de marketing | idem |
| C8 | `src/lib/avisos.test.ts` | RF-48 · C8 · el HTML escapa los datos de la persona | idem |
| C9 | `src/lib/avisos.test.ts` | RF-48 · C9 · sin Supabase el aviso queda en los logs y no lanza | idem |
| C10 | `src/lib/avisos.test.ts` | RF-48 · C10 · la misma cita no crea avisos nuevos | idem |
| C11 | `src/lib/avisos.test.ts` | RF-48 · C11 · sin enlaces ni UTM omite esas líneas | idem |
| C12 | `src/lib/calendly-webhook.test.ts` | RF-48 · C12 · la reserva de escritura encola los dos avisos (+ variante sin `hs_object_id` / HubSpot caído / sin token) | `expected [] to deeply equal [ aviso_cita:dueno…, aviso_cita:prospecto… ]` |
| C13 | `src/lib/calendly-webhook.test.ts` | RF-48 · C13 · el Diagnóstico no encola avisos | pasa hoy (guarda de no regresión; el Diagnóstico ya no encola avisos) |
| C14 | `src/lib/calendly-webhook.test.ts` | RF-48 · C14 · la cancelación avisa y la reprogramación no | `expected [] to have a length of 1 but got +0` |
| C15 | `src/lib/calendly-webhook.test.ts` | RF-48 · C15 · si la cola falla Calendly recibe 2xx | `expected 0 to be greater than or equal to 1` (sin línea `aviso_no_encolado`) |
| C17 | `src/lib/recordatorios.test.ts` | RF-48 · C17 · el recordatorio de 24 h de escritura usa sus textos (+ variante sin enlace de reprogramar) | `expected 'Mañana es tu diagnóstico…' to be 'Mañana es tu demo con iapro (09:00 hrs)'` |
| C18 | `src/lib/recordatorios.test.ts` | RF-48 · C18 · el recordatorio de 1 h de escritura usa sus textos | `expected 'En 1 hora: tu diagnóstico con iapro' to be 'En 1 hora: tu demo con iapro'` |
| C19 | `src/lib/recordatorios.test.ts` | RF-48 · C19 · sin cita de escritura salen los textos de hoy | pasa hoy (guarda de no regresión; protege el Diagnóstico al construir) |
| C20 | `src/lib/recordatorios.test.ts` | RF-48 · C20 · la oferta se lee de citas sin el email en la URL | `expected 0 to be greater than or equal to 1` (ningún GET a Supabase) |

## Comando y resumen
`pnpm exec vitest run src/lib/avisos.test.ts src/lib/calendly-webhook.test.ts src/lib/recordatorios.test.ts`
→ 3 archivos fallidos · 8 casos nuevos fallidos · 37 pasados (los de hoy siguen en verde, más C13 y C19 como guardas) ·
`avisos.test.ts` no carga porque `@/lib/avisos` lo crea la spec.
`pnpm typecheck` → único error en mis archivos: `src/lib/avisos.test.ts(4,63): Cannot find module '@/lib/avisos'`
(desaparece cuando el constructor cree `src/lib/avisos.ts`). Los demás tests tipan bien (las entradas de las funciones
nuevas y `manejarPendientes` con `supabase` van con `as`, para no depender de la forma exacta de los tipos).

## Supuestos de los tests (para el constructor)
- S1 de la spec: el lead completo (nombre, empresa, telefono, rol, operaciones_mes, mutuarias, plazo, utm_*) llega a los
  avisos. El simulador de `calendly-webhook.test.ts` lo entrega por la función `rpc/lead_por_email` (con esas columnas)
  y también por un `GET /rest/v1/leads…`; el constructor puede usar cualquiera de las dos lecturas.
- Cancelación: `PATCH citas` con `return=representation` devuelve `[{ lead_id, oferta, id_externo, inicio }]`.
- Recordatorios: el `GET` a `citas` devuelve `[{ "leads": { "email": … } }]` (C17 de la spec); la URL lleva
  `oferta=eq.escritura` y `estado=eq.agendada`, sin el email.
- C1: los nombres de las exportaciones de `email-escritura.ts` no están fijados por la spec; el test verifica las frases
  literales contra el diseño y los textos armados que salen por la cola (sin `!`, `¡`, `{`, `}`).

## Cn sin test de vitest
- **C16** (cableado de Route Handlers): verificación con `Grep "EMAIL_AVISOS_DUENO" src/app/api/calendly/route.ts` (1 línea),
  `Grep "leerConfigSupabase" src/app/api/recordatorios/pendientes/route.ts` (1 línea) y
  `Grep "process\.env" src/lib/avisos.ts src/content/email-escritura.ts` (0 líneas): no hay lógica que probar.
- **C21** (el Diagnóstico no cambia): `git diff origin/dev...HEAD -- src/content/recordatorios.ts src/content/landing.ts ':(exclude).fabrica'` con salida vacía.

## Candado (el constructor no puede editar estos archivos)
- `src/lib/avisos.test.ts` (creado)
- `src/lib/calendly-webhook.test.ts` (tocado: casos RF-48 al final)
- `src/lib/recordatorios.test.ts` (tocado: casos RF-48 al final)

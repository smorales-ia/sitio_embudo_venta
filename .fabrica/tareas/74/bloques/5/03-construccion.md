# Construcción · tarea 74 · bloque 5/7 · RF-48 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/content/email-escritura.ts` | A | textos literales de §12.6 (`avisoProspecto`, `avisoDueno` con los rótulos de la fuente v0, `avisoCancelacion`, `recordatorioOperacion`) y las funciones que arman asunto, texto y HTML (`avisoReservaProspecto`, `avisoReservaDueno`, `avisoCancelacionDueno`, `recordatorio24hEscritura`, `recordatorio1hEscritura`). HTML de párrafos y enlaces, con todos los valores escapados; solo un `http(s)://` se muestra como enlace. Los recordatorios de la demo se arman desde los de `recordatorios.ts` («diagnóstico» → «demo» y el párrafo «Ten a mano una operación tuya.» antes del de reprogramar o de la firma), sin copiar sus textos |
| `src/lib/avisos.ts` | A | `encolarAvisosReserva` y `encolarAvisoCancelacion` (forma del preámbulo de §5). Encolan con `encolarSalida` (destino `correo`, tipo `aviso_cita`, clave `aviso_cita:<prospecto\|dueno\|cancelada>:<id_externo>`); fecha y hora con `diaChile`/`horaChile`; etiquetas de las respuestas desde `preguntas` de `src/content/escritura.ts` (valor fuera de la tabla, tal cual). Sin `emailDueno` → log `aviso_dueno_sin_destinatario`; sin Supabase o con la cola caída → log `aviso_no_encolado` con clave, asunto y texto (nunca el correo del dueño); nunca lanzan |
| `src/lib/calendly-webhook.ts` | M | dep `emailDueno`; la lectura del lead (RPC de RF-47) trae los datos del aviso; una demo de `escritura` guardada en `citas` deja sus avisos para después de HubSpot: la reserva lee `hs_object_id` con `leerContactoPorEmail` (solo con token y con `emailDueno`) y encola los dos; la cancelación (no la reprogramación) avisa al dueño, leyendo los datos del lead solo si hay `emailDueno`. Los avisos nunca cambian la respuesta a Calendly |
| `src/app/api/calendly/route.ts` | M | pasa `emailDueno: process.env.EMAIL_AVISOS_DUENO` |
| `src/lib/recordatorios.ts` | M | exporta `diaChile` y la nueva `horaChile` (las usa `avisos.ts`); `armarRecordatorio` recibe la oferta; `manejarPendientes` con `supabase` opcional: si hay recordatorios que tocan, un GET a `citas?select=leads(email)&oferta=eq.escritura&estado=eq.agendada&inicio=gte…&inicio=lte…` (sin email en la URL; se compara en la app). Si Supabase falla → `recordatorios_supabase_fallido` y 502 (S6) |
| `src/app/api/recordatorios/pendientes/route.ts` | M | pasa `supabase: baseDeDatos.leerConfigSupabase(process.env)` (import de espacio de nombres para que el Grep de C16 dé 1 línea) |
| `supabase/migrations/20261216120000_lead_por_email.sql` | M | (S1 de la spec) la función `lead_por_email` de RF-47 devuelve además `email`, `nombre`, `empresa`, `telefono`, `rol`, `operaciones_mes`, `mutuarias`, `plazo`, `utm_source` y `utm_content`. Ver «Desvíos» |

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run src/lib/avisos.test.ts src/lib/calendly-webhook.test.ts src/lib/recordatorios.test.ts src/lib/migracion-lead-por-email.test.ts` → 4 archivos, 58 pasados. Suite completa `pnpm exec vitest run` → 35 archivos, 379 pasados. `pnpm typecheck` sin errores; eslint de los 6 archivos de código sin problemas; `pnpm spec:check` 0 errores; `node scripts/fabrica/alcance.mjs verificar 74` CUMPLE (CE1, CE2, CE3); `base-vigente.mjs revisar` sale 0 (sin plantillas).
- RF-48 · C1 → `src/lib/avisos.test.ts` › «RF-48 · C1 · los textos de email-escritura.ts están tal cual en el diseño §12.6» (verde)
- RF-48 · C2 → `src/lib/avisos.test.ts` › «RF-48 · C2 · arma los dos avisos con la hora de Chile: prospecto» (verde)
- RF-48 · C3 → `src/lib/avisos.test.ts` › «RF-48 · C3 · arma los dos avisos con la hora de Chile: dueño» y «… un valor fuera de la tabla de preguntas se muestra tal cual» (verdes)
- RF-48 · C4 → `src/lib/avisos.test.ts` › «RF-48 · C4 · la hora de Chile cambia con el horario de invierno» (verde)
- RF-48 · C5 → `src/lib/avisos.test.ts` › «RF-48 · C5 · sin EMAIL_AVISOS_DUENO solo encola el del prospecto» (verde)
- RF-48 · C6 → `src/lib/avisos.test.ts` › «RF-48 · C6 · la cancelación avisa al dueño» (verde)
- RF-48 · C7 → `src/lib/avisos.test.ts` › «RF-48 · C7 · los avisos no dependen del consentimiento de marketing» (verde)
- RF-48 · C8 → `src/lib/avisos.test.ts` › «RF-48 · C8 · el HTML escapa los datos de la persona» (verde)
- RF-48 · C9 → `src/lib/avisos.test.ts` › «RF-48 · C9 · sin Supabase el aviso queda en los logs y no lanza» (verde)
- RF-48 · C10 → `src/lib/avisos.test.ts` › «RF-48 · C10 · la misma cita no crea avisos nuevos» (verde)
- RF-48 · C11 → `src/lib/avisos.test.ts` › «RF-48 · C11 · sin enlaces ni UTM omite esas líneas» (verde)
- RF-48 · C12 → `src/lib/calendly-webhook.test.ts` › «RF-48 · C12 · la reserva de escritura encola los dos avisos» y «… sin hs_object_id, con HubSpot caído o sin token igual encola sin la línea del CRM» (verdes)
- RF-48 · C13 → `src/lib/calendly-webhook.test.ts` › «RF-48 · C13 · el Diagnóstico no encola avisos» (verde; los C1 a C8 y RF-47 · C5 a C17 del archivo siguen verdes)
- RF-48 · C14 → `src/lib/calendly-webhook.test.ts` › «RF-48 · C14 · la cancelación avisa y la reprogramación no» (verde)
- RF-48 · C15 → `src/lib/calendly-webhook.test.ts` › «RF-48 · C15 · si la cola falla Calendly recibe 2xx» (verde)
- RF-48 · C16 → `grep -c "EMAIL_AVISOS_DUENO" src/app/api/calendly/route.ts` = 1 · `grep -c "leerConfigSupabase" src/app/api/recordatorios/pendientes/route.ts` = 1 · `grep -c "process\.env" src/lib/avisos.ts src/content/email-escritura.ts` = 0 y 0
- RF-48 · C17 → `src/lib/recordatorios.test.ts` › «RF-48 · C17 · el recordatorio de 24 h de escritura usa sus textos» y «… sin enlace para reprogramar la línea nueva va antes de Equipo iapro» (verdes)
- RF-48 · C18 → `src/lib/recordatorios.test.ts` › «RF-48 · C18 · el recordatorio de 1 h de escritura usa sus textos» (verde)
- RF-48 · C19 → `src/lib/recordatorios.test.ts` › «RF-48 · C19 · sin cita de escritura salen los textos de hoy» (verde; los C9 a C22 del archivo siguen verdes)
- RF-48 · C20 → `src/lib/recordatorios.test.ts` › «RF-48 · C20 · la oferta se lee de citas sin el email en la URL» (verde)
- RF-48 · C21 → `git diff origin/dev...HEAD -- src/content/recordatorios.ts src/content/landing.ts ':(exclude).fabrica'` y `git diff` de esos dos archivos: salida vacía

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **La lectura del lead de RF-47 se amplió en su migración** (`supabase/migrations/20261216120000_lead_por_email.sql`, fuera de la §4 de este bloque pero en la §4 de RF-47, así que CE1 sigue OK por la unión de la tanda). Causa: S1 de la spec («si su lectura del lead no trae alguna de esas columnas, este bloque la suma a esa misma lectura»). La función devolvía solo `id, oferta, etapa_venta` y los avisos necesitan contacto, respuestas y origen. Leerlos con un GET aparte a `leads` rompería RF-47 · C5 del bloque 4 (exige exactamente 4 llamadas a Supabase) y RF-47 · C8 y C9. La migración nació en este mismo PR (bloque 4) y todavía no se aplica en ninguna base, así que se cambia en el lugar, sin `drop` (la prueba RF-47 · C19 lo prohíbe y sigue verde). Interpreto que el «NO: tocar la migración» de la §3 habla de la migración de la tanda A (`20261214120000_embudo_escritura.sql`), que no se tocó. Así la función devuelve datos personales: solo la ejecuta `service_role` (sin cambios en `revoke`/`grant`).
- **Reserva sin los datos del lead → sin avisos** (log `aviso_sin_datos_del_lead`, sin datos personales). Con la función nueva no pasa en producción: `leads.email` es `not null`. Causa: los simuladores de RF-47 (bloque 4) devuelven la fila corta y esos casos no esperan ninguna salida de más.
- **Cancelación:** los datos del lead se leen (misma RPC, el email en el cuerpo) solo si hay `EMAIL_AVISOS_DUENO`. Sin esa variable, el aviso queda en los logs con lo que ya se sabe (id del lead y email), sin otra llamada: así RF-47 · C10 sigue con sus 2 llamadas. Si la lectura falla, el aviso igual sale al dueño con el email de la persona como `{estudio}`.
- **`{estudio}` vacío:** si el lead no dejó empresa, el asunto usa su nombre o, si tampoco hay, su email, para que nunca quede «Demo agendada ·  · …». Si el nombre viene vacío, el saludo es «Hola.». La spec no lo fija.
- `escapar` está copiado de `src/content/email-s1.ts` (no se exporta y ese archivo está fuera de la §4).
- El import de espacio de nombres en `pendientes/route.ts` es solo para que el Grep de C16 dé 1 línea, como dice la spec (con un import con nombre da 2: el import y el uso).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- Paso de Sergio (ya en la spec §6): crear `EMAIL_AVISOS_DUENO` en Railway production (Variables → New Variable). Si la migración `20261216120000_lead_por_email.sql` llegara a aplicarse en su versión del bloque 4 antes de este cambio, para pasar a la versión nueva habría que borrar la función a mano y volver a crearla, porque `create or replace` no cambia las columnas que devuelve. Hoy no está aplicada.
- P1 y P2 de la spec siguen abiertas para Sergio (texto de los recordatorios de la demo y cuerpo del aviso de cancelación). Se construyó con S2 y S3.

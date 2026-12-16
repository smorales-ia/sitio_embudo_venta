# Construcción · tarea 74 · bloque 4/7 (RF-47) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/config/publico.ts | M | clave `calendlyUrlEscritura: ""` con su comentario; `NEXT_PUBLIC_CALENDLY_URL_ESCRITURA` manda si tiene valor (C1) |
| src/lib/calendly.ts | M | `agendaDeOferta(oferta, { diagnostico, escritura })` → `{ url \| null, titulo, texto }`. Para `escritura` usa solo su enlace (nunca el del Diagnóstico); los textos salen de `flujoDe(oferta).agenda`, que ya existía (bloque 3), así no se duplican (C2, C3) |
| src/components/funnel/ScheduleStep.tsx | M | prop `oferta` opcional en vez de `titulo`/`texto`; lee `NEXT_PUBLIC_CALENDLY_URL_ESCRITURA` y `publico.calendlyUrlEscritura`; con `url` nula muestra `AgendaSinConfigurar` (textos de `landing.ts`) y no monta el widget (C4) |
| src/components/funnel/Funnel.tsx | M | pasa `oferta={oferta}` a `<ScheduleStep>` (reemplaza `titulo`/`texto`, que ahora resuelve `agendaDeOferta`) (C4) |
| src/lib/calendly-webhook.ts | M | dep `supabase?: SupabaseConfig \| null`; lee `uri` y `scheduled_event.name` (opcionales, nunca invalidan el aviso); `EVENTO_DEMO_ESCRITURA`; Supabase antes de HubSpot: RPC `lead_por_email` (email en el cuerpo), upsert de `citas` por `id_externo`, avance condicionado de `etapa_venta`, `encolarSalida` del negocio, cancelación con vuelta a `calificado`; logs `cita_sin_lead`, `cita_supabase_fallida`, `cita_sin_supabase` sin email; 202 si Supabase falla (C5 a C17) |
| src/lib/salidas.ts | M | exporta `pedirSupabase` y `ResultadoSupabase`; suma el parámetro opcional `leerDatos` (por defecto `metodo === "GET"`, igual que antes) para leer la respuesta de la RPC y del PATCH con `return=representation` |
| src/app/api/calendly/route.ts | M | pasa `supabase: leerConfigSupabase(process.env)` (C18) |
| supabase/migrations/20261216120000_lead_por_email.sql | A | función `public.lead_por_email(p_email text)` en `language sql stable`, `set search_path = ''`, sin privilegios propios; `revoke` a public/anon/authenticated y `grant execute` a `service_role` (C19) |

`src/content/escritura.ts` no se tocó: el bloque 1/3 ya dejó `flujo.agenda` con los textos de diseño §12.5.

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run src/lib/calendly.test.ts src/lib/calendly-webhook.test.ts src/lib/migracion-lead-por-email.test.ts` → 3 archivos, 27 pasados. Suite completa `pnpm exec vitest run` → 34 archivos, 357 pasados. `pnpm typecheck` sin errores; eslint de los archivos tocados sin problemas.
- RF-47 · C1 → `src/lib/calendly.test.ts` › «RF-47 · C1 · la clave calendlyUrlEscritura existe y viene vacía» (verde)
- RF-47 · C2 → `src/lib/calendly.test.ts` › «RF-47 · C2 · escritura sin enlace válido no tiene agenda» (verde)
- RF-47 · C3 → `src/lib/calendly.test.ts` › «RF-47 · C3 · cada oferta usa su enlace y el Diagnóstico no cambia» (verde)
- RF-47 · C4 → grep: `NEXT_PUBLIC_CALENDLY_URL_ESCRITURA` = 1, `agendaDeOferta` = 2, `AgendaSinConfigurar` = 2 en `ScheduleStep.tsx`; `grep -A8 "<ScheduleStep" Funnel.tsx` muestra `oferta={oferta}`
- RF-47 · C5 a C17 → `src/lib/calendly-webhook.test.ts` › los casos «RF-47 · C5» a «RF-47 · C17» (verdes); los 8 casos de RF-25 siguen verdes sin cambios
- RF-47 · C18 → `grep -c "leerConfigSupabase(process.env)"` = 1 y `grep -c "export const runtime"` = 0 en `src/app/api/calendly/route.ts`
- RF-47 · C19 → `src/lib/migracion-lead-por-email.test.ts` › «RF-47 · C19 · la función solo lee leads y solo la usa el servidor» (verde)
- CE1 a CE3 → `node scripts/fabrica/alcance.mjs verificar 74`: CUMPLE. `base-vigente.mjs revisar`: SIN PLANTILLAS, salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- `src/lib/salidas.ts`: la spec dice «solo exportar `pedirSupabase` … sin cambiar su comportamiento». Además de exportarla le sumé un parámetro opcional `leerDatos` cuyo valor por defecto (`metodo === "GET"`) deja idénticas todas las llamadas que ya existían. Causa: `pedirSupabase` solo leía el cuerpo en GET, y C5 (respuesta de la RPC, que es POST) y C10/C11 (filas devueltas por el PATCH con `return=representation`) necesitan leerlo. La otra opción era copiar el helper con su reintento en `calendly-webhook.ts` (duplicar, FA-125).
- `ScheduleStep` deja las props `titulo`/`texto` del bloque 3 y recibe `oferta`; `Funnel` le pasa la oferta en su lugar. Así hay una sola fuente de título y texto (`agendaDeOferta` → `flujoDe(oferta).agenda`). Lo que ve la persona no cambia: los mismos textos en las dos ofertas.
- Filtros extra en la base, compatibles con los tests: el avance de etapa lleva `or=(etapa_venta.is.null,etapa_venta.in.(lead,calificado))` en la URL (no retrocede una etapa que cambió entre la lectura y la escritura, RN-18) y la cancelación de la cita lleva `estado=eq.agendada` (un aviso de cancelación repetido no vuelve a tocar la etapa).
- Una cancelación o reprogramación sin `uri` con Supabase configurado registra `cita_supabase_fallida` y responde 202, igual que la reserva sin `uri` de C17 (la spec solo fija la reserva).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- `flujoDiagnostico.agenda` / `flujoEscritura.agenda` siguen existiendo (sus pruebas del bloque 3 las usan); ahora solo las lee `agendaDeOferta`.
- Paso de Sergio (última tanda, ya en la spec §6): aplicar `20261216120000_lead_por_email.sql`, crear el evento con el nombre exacto «Demo Escritura en un clic» y pegar su enlace en `publico.calendlyUrlEscritura`.

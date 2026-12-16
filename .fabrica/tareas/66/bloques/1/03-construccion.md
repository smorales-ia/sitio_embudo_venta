# Construcción · tarea 66 · bloque 1/4 (RF-42, RF-50) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `supabase/migrations/20261214120000_embudo_escritura.sql` | A | RF-42: 14 columnas nuevas en `leads` (con `check` de `etapa_venta`), las seis tablas del cerebro (`citas`, `salidas`, `correo_eventos`, `publicaciones`, `interacciones` sin `enlace`, `conversiones`) con RLS sin políticas, `revoke` a `anon`/`authenticated` y `grant` a `service_role`; `lead_eventos.etapa_venta` y `.oferta`, `leads_registrar_evento()` y el trigger `leads_evento_cambio` rehechos para registrarlas; función `leads_encolar_crm()` (`security definer`, `search_path` vacío, `on conflict (clave) do nothing`) con los triggers `leads_crm_alta` y `leads_crm_cambio`. RF-50: vista `embudo_metrica` (`security_invoker = true`) con sus `revoke` y `grant select`. Patrón de `20261128200000_leads.sql`; solo agrega |
| `src/lib/lead.ts` | M | `OFERTAS` y las constantes de §12.3 (`ROLES_ESCRITURA`, `OPERACIONES_ESCRITURA`, `MUTUARIAS_ESCRITURA`, `PLAZOS_ESCRITURA`, con sus tipos) para que la tanda B las reutilice; `respuestasEscrituraSchema`; `leadSchema` acepta `oferta` (opcional, sin default) y `respuestasEscritura`, y un `transform` final las quita si `oferta` no es `escritura` (S3) |
| `src/lib/supabase.ts` | M | `toLeadRow` escribe `oferta`, `rol`, `operaciones_mes`, `mutuarias` y `plazo` de la oferta solo si vienen |

`src/lib/hubspot.ts`, `src/lib/registroLead.ts` y `src/app/api/lead/route.ts` no se tocan: `toHubSpotProperties` solo lee
`lead.respuestas`, así que las respuestas de la oferta nunca llegan a HubSpot (C7) sin cambiarlo.

## Criterios → test que lo cubre
Todo en verde con `pnpm exec vitest run src/lib/migracion-escritura.test.ts src/lib/lead.test.ts src/lib/supabase.test.ts src/lib/registroLead.test.ts` (4 archivos, 70 pruebas).
- RF-42 · C1 → `src/lib/lead.test.ts` › «C1 · leadSchema acepta oferta y respuestas de escritura»
- RF-42 · C2 → `src/lib/lead.test.ts` › «C2 · cada respuesta de escritura acepta solo los valores de la tabla»
- RF-42 · C3 → `src/lib/lead.test.ts` › «C3 · sin oferta leadSchema no cambia» (y las pruebas previas de `leadSchema` sin cambios)
- RF-42 · C4 → `src/lib/lead.test.ts` › «C4 · oferta acepta solo diagnostico y escritura»
- RF-42 · C5 → `src/lib/supabase.test.ts` › «C5 · toLeadRow con oferta escritura»
- RF-42 · C6 → `src/lib/supabase.test.ts` › «C6 · sin oferta sigue siendo diagnostico»
- RF-42 · C7 → `src/lib/registroLead.test.ts` › «C7 · con oferta escritura las respuestas van a Supabase y no a HubSpot»
- RF-42 · C8 a C14 y C16 → `src/lib/migracion-escritura.test.ts` › casos «C8» … «C16» (C14 también por `git diff --name-only origin/dev...HEAD -- supabase/migrations/20261128200000_leads.sql`: vacío)
- RF-42 · C15 → `src/lib/registroLead.test.ts` › «C15 · el mismo email con dos ofertas es una fila y la última oferta manda»
- RF-50 · C1 a C7 → `src/lib/migracion-escritura.test.ts` › «RF-50 · C1» … «RF-50 · C7»

Además: `pnpm typecheck` sin errores; `eslint` de los dos `.ts` sin avisos; `pnpm exec vitest run` completo: 22 archivos,
230 pruebas en verde; `node scripts/fabrica/alcance.mjs verificar 66` → CE1, CE2 y CE3 OK; `base-vigente.mjs revisar`
→ 0 (sin plantillas).

**Prueba extra de la migración (fuera del gate, sin tocar el proyecto real):** se aplicó en un Postgres 16 local y
desechable (roles `anon`, `authenticated` y `service_role` creados a mano, este último con `bypassrls` como en
Supabase): primero `20261128200000_leads.sql`, después la nueva **dos veces** (sin errores: es re-ejecutable). Con
upserts como los de PostgREST: el alta encola 1 salida `crm`/`upsert_contacto`/`pendiente`; la marca
`hubspot_sincronizado` no encola; el cambio a oferta `escritura` encola otra y deja en `lead_eventos` la fila con
`oferta = escritura`; `etapa_venta = 'otra'` lo rechaza el `check`; la vista devolvió `escritura · instagram · video-1`
con 1 lead, 1 calificado, 1 demo agendada, 1 demo hecha, 1 prueba; `anon` recibe «permission denied» en la vista y no
puede ejecutar `leads_encolar_crm()`. El clúster se borró al terminar.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno frente a la spec. Decisiones dentro de lo que la spec deja abierto:
  - Las seis tablas usan `id uuid primary key default gen_random_uuid()` (como `leads.id`); RF-44 trata los `id` de
    `salidas` como texto (`"…01"`) y rechaza `{ "id": 7 }`, así que calza.
  - `salidas.carga` es `jsonb not null default '{}'::jsonb` y el trigger no la llena: armar el cuerpo para la API es de
    RF-44 (spec RF-42 S6). La `clave` es `crm:<id del lead>:<actualizado_en en microsegundos>`.
  - Las llaves a `leads` llevan `on delete cascade` (como `lead_eventos`); `interacciones.publicacion_id`, `on delete set null`.
  - `citas.oferta` es `text not null default 'diagnostico'`, como `leads.oferta`.
  - Los `grant` a `service_role` no incluyen `delete` (la purga de `interacciones` es de RN-23, tanda E).
  - Se repite `revoke execute on function public.leads_registrar_evento()` tras rehacerla (inofensivo; `create or replace` ya conserva los permisos).
  - En la vista, cada conteo cuenta leads distintos (también `pruebas` y `clientes`); la conversión se une a `leads` por `lower(email)`.

## Notas fuera de alcance (FA-128, no aplicadas)
- Un cuerpo **sin** `oferta` pero con `respuestasEscritura` mal formado (p. ej. `rol: "x"`) hoy falla la validación,
  aunque uno bien formado se ignora (S3, C3). Ningún flujo de hoy lo manda; si se quisiera ignorarlo siempre haría falta
  un `preprocess` que cambia el tipo de entrada de `leadSchema`. Lo dejo para la tanda B si lo pide.
- La pregunta abierta P1 (¿debe `/empezar` mandar `oferta: "diagnostico"`?) sigue para la tanda B: con lo construido,
  `oferta` solo cambia cuando el cuerpo la trae.
- La migración necesita Postgres 15 o más por `security_invoker` (Supabase ya lo cumple). La aplica Sergio en la última tanda.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

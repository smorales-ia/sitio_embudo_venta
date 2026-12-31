VEREDICTO: PASA
Auditoría ciega · tarea 66 · modo tanda (bloques 1–4) · commit auditado `baab6f8` · base `origin/dev` = `fd9dcfd` · 15-dic-2026
INTEGRACIÓN: PASA

Medido por mí sobre la cabeza de la tanda, sin leer informes de otros agentes (solo las siete `01-spec-*.md`). Diff: `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` = 28 archivos, 4223 líneas agregadas, 0 borradas.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 66`, salida literal)

```
CE1 OK · 108 archivos, todos en la spec o en .fabrica/tareas/66/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```

El aviso `[tamano]` de `.claude/agents/revisor-ux.md` es de `dev` (el diff no toca `.claude/`): no es de esta tanda. CE4 no aplica (sin plantillas de producción).

## Comandos del gate que corrí (todos en verde)

| Comando | Resultado |
|---|---|
| `TZ=UTC pnpm test` | 30 archivos, 307 pruebas, 0 fallos |
| `pnpm typecheck` (`next typegen && tsc --noEmit`) | salida 0 |
| `pnpm lint` | 0 errores, 17 avisos (todos en `scripts/fabrica/*.mjs` y `src/lib/calendly-suscribir.test.ts`, archivos que el diff no toca) |
| `pnpm build` | salida 0; aparecen `ƒ /api/salidas/hecha` y `ƒ /api/salidas/pendientes` |
| `pnpm test:hooks` | 1049 tests, 1021 pass, 0 fail, 28 skipped |
| `pnpm spec:check` | mapa al día · 111 archivos · 0 errores · 0 avisos |
| `pnpm vitest run src/lib/proveedores/hubspot-crm.test.ts --reporter=verbose` | 18 pruebas, los 5 casos de «contrato CRM · hubspot» pasados |

## Criterios de cada RF (`<RF> · Cn → OK/FAIL → evidencia`)

### RF-42 · migración del cerebro y campo `oferta`
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/lead.test.ts` › «C1 · leadSchema acepta oferta y respuestas de escritura» ✓; `src/lib/lead.ts:128-129` (`oferta`, `respuestasEscritura` opcionales) |
| C2 | OK | «C2 · cada respuesta de escritura acepta solo los valores de la tabla» ✓; constantes `src/lib/lead.ts:31-34` |
| C3 | OK | «C3 · sin oferta leadSchema no cambia» ✓; transform que borra `respuestasEscritura` sin `oferta: "escritura"` en `src/lib/lead.ts:137-143`; los 7 casos previos de `leadSchema (POST /api/lead)` siguen pasando |
| C4 | OK | «C4 · oferta acepta solo diagnostico y escritura» ✓ |
| C5 | OK | `src/lib/supabase.test.ts` › «C5 · toLeadRow con oferta escritura» ✓; `src/lib/supabase.ts:49-54` |
| C6 | OK | «C6 · sin oferta sigue siendo diagnostico» ✓; las 2 pruebas previas de `toLeadRow` pasan |
| C7 | OK | `src/lib/registroLead.test.ts` › «C7 · con oferta escritura las respuestas van a Supabase y no a HubSpot» ✓ (orden supabase→hubspot→supabase, sin `iapro_rol`/`iapro_oferta`) |
| C8 | OK | `src/lib/migracion-escritura.test.ts` › «C8 …» ✓; `supabase/migrations/20261214120000_embudo_escritura.sql:6-21` |
| C9 | OK | «C9 · etapa_venta solo admite sus siete valores» ✓; migración línea 8-9 |
| C10 | OK | «C10 · las seis tablas …» ✓; migración líneas 24-104; `interacciones` sin `enlace` |
| C11 | OK | «C11 · RLS activo sin políticas y solo service_role» ✓; migración líneas 106-117 |
| C12 | OK | «C12 · lead_eventos registra también etapa_venta y oferta» ✓; migración líneas 119-146 |
| C13 | OK | «C13 · cada cambio que el CRM debe saber encola una salida crm» ✓; `leads_encolar_crm` líneas 148-196 (`security definer`, `on conflict (clave) do nothing`, `when` con las 18 columnas, sin `hubspot_*`) |
| C14 | OK | «C14 · la migración solo agrega» ✓ y `git diff --name-only origin/dev...HEAD -- supabase/migrations/20261128200000_leads.sql ':(exclude).fabrica'` → vacío |
| C15 | OK | «C15 · el mismo email con dos ofertas es una fila y la última oferta manda» ✓ |
| C16 | OK | «C16 · leads sigue con una fila por email» ✓ |

### RF-50 · vista `embudo_metrica`
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C7 | OK | `src/lib/migracion-escritura.test.ts` › «RF-50 · C1» … «RF-50 · C7» ✓ (7/7); vista en migración líneas 203-243: `security_invoker = true`, `date_trunc('month', … at time zone 'America/Santiago')`, `l.oferta` desde `leads`, `revoke … from anon, authenticated`, `grant select … to service_role`; devuelve solo las 10 columnas de conteo (sin email/nombre/telefono) |

### RF-43 · adaptadores y HubSpot con negocios
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C3 | OK | `src/lib/proveedores/elegir.test.ts` ✓ (3/3); `src/lib/proveedores/elegir.ts` |
| C4 | OK | `src/lib/proveedores/interfaces.test.ts` ✓ + `pnpm typecheck` salida 0 |
| C5–C15, C19 | OK | `src/lib/proveedores/hubspot-crm.test.ts` ✓ (12/12 con esos nombres); `hubspot-crm.ts:184-199` envuelve `upsertContact` + `leerContactoPorEmail`; `calificado` → `ETIQUETA_ETAPA` null → rechaza sin `fetch` (`crm.ts:29`, `hubspot-crm.ts:102-106`) |
| C16 | OK | salida verbose: «contrato CRM · hubspot» con los 5 casos pasados (ver tabla de comandos) |
| C17 | OK | `grep -rl "api.hubapi.com" src --include='*.ts' \| grep -v '\.test\.ts$' \| sort` → exactamente `src/lib/hubspot.ts` y `src/lib/proveedores/hubspot-crm.ts` |
| C18 | OK | `git diff origin/dev...HEAD -- src/lib/hubspot.ts src/lib/hubspot.test.ts ':(exclude).fabrica'` → 0 líneas |
| C20 | OK | `grep -rlE "api\.brevo\.com\|graph\.facebook\.com\|BREVO_API_KEY\|META_PAGE_TOKEN" src/lib/proveedores` → vacío; `grep -c "n8n"` → `correo.ts:2`, `social.ts:1` |

### RF-44 · cola de salida, rutas firmadas y workflow `embudo-salidas`
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C3 | OK | `src/lib/salidas-rutas.test.ts` ✓; `salidas.ts:355-360` (secreto → firma sobre cuerpo crudo → Supabase) |
| C4–C13, C25 | OK | `src/lib/salidas.test.ts` ✓ (11/11); lectura correo/social `salidas.ts:375-385`; pasada `crm` solo `tipo=eq.upsert_contacto` (`:280-282`), `naceHecha` con `hubspot_intento_en >= creado_en` (`:262-267`); negocio/mover_negocio nunca se leen |
| C14–C17 | OK | `src/lib/salidas-rutas.test.ts` ✓; `hechaSchema` con `z.uuid()` (`salidas.ts:423-430`); PATCH condicionado a `estado=eq.pendiente` (`:134`) |
| C18 | OK | «C18 · idempotente por clave» ✓; `POST …/salidas?on_conflict=clave` + `resolution=ignore-duplicates` (`salidas.ts:523-530`) |
| C19 | OK | «C19 · la tabla salidas guarda el id externo» ✓; migración línea 49 |
| C20–C24 | OK | `src/lib/salidas-n8n.test.ts` ✓ (5/5); JSON sin `credentials`, sin IF/Switch, sin `hubapi`/`HUBSPOT_TOKEN`; bloque puro idéntico a `n8n/codigo/salidas.mjs` |

### RN-15 · la app decide, n8n transporta
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C11 | OK | `src/lib/n8n-sin-negocio.test.ts` ✓ (11/11); recorre los 4 workflows reales, los `n8n/codigo/*.mjs` y todo `src/` no-test; cada verificación tiene su caso inventado que la viola |

### RN-16 · si un servicio falla, la persona sigue
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C5 | OK | `src/lib/registroLead.test.ts` › «registrarLead · RN-16 con oferta escritura» ✓ (5/5) |
| C6 | OK | los 5 casos previos de `registrarLead` pasan con su nombre; `git diff origin/dev...HEAD -- src/lib/registroLead.test.ts ':(exclude).fabrica'` → 0 líneas con `-` (solo agrega); `src/lib/registroLead.ts` sin cambios (0 líneas de diff) |

### INT-1 · integración
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1–C14 | OK | `src/lib/integracion-cerebro.test.ts` ✓ (14/14): Route Handlers reales de `/api/lead`, `/api/salidas/pendientes` y `/api/salidas/hecha`, `encolarSalida`, adaptador real de HubSpot vía `crearProveedorCrm(process.env)`, `fetch` global simulado (Supabase y HubSpot en memoria) |

## Integración: las cuatro clases (`clase → Cn → OK/FAIL → evidencia`)

| Clase | Cn de INT-1 | Veredicto | Mi medición sobre el diff completo |
|---|---|---|---|
| navegación | «No aplica: navegación — …» (línea 261 de la spec) | OK | El diff no trae ningún archivo de pantalla (`alcance.mjs` lo confirma: carril `sin-ui`); ninguna ruta `/escritura/*` ni enlace nuevo. Las únicas «rutas» son Route Handlers, y C2 prueba que las dos que nombra el workflow existen y exportan `POST`. |
| permisos | C1, C2, C3 | OK | `pendientes/route.ts` y `hecha/route.ts`: `request.text()` → `verificarFirma` sobre el cuerpo crudo antes de `JSON.parse`; 503 sin `N8N_HMAC_SECRET` o sin Supabase; 401 sin firma; zod en `hecha`; respuesta sin detalles internos; sin `export const runtime` (stack-app, `cacheComponents`). Sin sesión de usuario (la landing es pública, `reglas-proyecto`). Migración: RLS en las 6 tablas, sin `create policy`, `revoke … from anon, authenticated`, `grant` solo a `service_role`; vista con `security_invoker = true`. |
| estados | C4–C9, C11–C13 | OK | `salidas.estado` ∈ {pendiente, hecha, fallida} por `check` (migración línea 46) y toda transición la decide `src/lib/salidas.ts` en el servidor con PATCH condicionado a `estado=eq.pendiente` (idempotente); `leads.etapa_venta` con `check` de 7 valores; recorrido punta a punta paso 1 → nace `hecha` → paso 2 con HubSpot caído → `pendiente` → reintento `hecha` con `id_externo` probado en `integracion-cerebro.test.ts` C4–C7; `ninguno` espera (C8); negocio espera (C13). |
| documentos | C10, C14 | OK | El correo se arma con datos inventados; Brevo nunca se llama desde la app (INT-1 C10: toda llamada va a Supabase); `mensajeBrevoSalida` y `peticionMeta` probados en puro (RF-44 C23, C24); el teléfono no sale en la respuesta; logs de la cola sin email, teléfono ni claves (C14). Ningún test llama a un servicio real: `fetch` inyectado o `vi.stubGlobal("fetch")` en todos los archivos del diff. |

## Alcance (archivo del diff → dentro / fuera)

Los 28 archivos están en la unión de las tablas §4 de las siete specs (CE1 OK · 108 archivos contando `.fabrica/tareas/66/`):

- RF-42: `supabase/migrations/20261214120000_embudo_escritura.sql`, `src/lib/migracion-escritura.test.ts`, `src/lib/lead.ts`, `src/lib/lead.test.ts`, `src/lib/supabase.ts`, `src/lib/supabase.test.ts`, `src/lib/registroLead.test.ts` → dentro
- RF-43: `src/lib/proveedores/{crm,correo,social,agenda,elegir,hubspot-crm}.ts`, `{interfaces,elegir,hubspot-crm}.test.ts`, `contrato.test-kit.ts` → dentro
- RF-44: `src/lib/salidas.ts`, `salidas.test.ts`, `salidas-rutas.test.ts`, `salidas-n8n.test.ts`, `src/app/api/salidas/{pendientes,hecha}/route.ts`, `n8n/codigo/salidas.mjs`, `n8n/codigo/salidas.d.mts`, `n8n/workflows/pruebas/embudo-salidas.json` → dentro
- RN-15: `src/lib/n8n-sin-negocio.test.ts` → dentro
- INT-1: `src/lib/integracion-cerebro.test.ts` → dentro
- Filas condicionales no usadas (bien): `src/lib/registroLead.ts` (RN-16) sin cambios.
- Fuera de alcance: ninguno.

## Reglas duras

- `docs/decisiones-equipo.md`, `content/legal/**`, `docs/_md/**` (Spec), `docs/embudo-escritura/metrica.md`, `src/app/api/lead/route.ts`, `src/lib/firma.ts`, `src/lib/calificacion.ts`, `CLAUDE.md`, `.claude/`, `.github/`: 0 archivos en el diff (`git diff --name-only … ':(exclude).fabrica'` vacío).
- Secretos: CE2 OK; ningún `NEXT_PUBLIC_` ni `"use client"` en las líneas agregadas (la única coincidencia de `xkeysib-` es la lista de prohibidos del test C22). Ningún componente `"use client"` importa `lib/salidas`, `lib/proveedores`, `lib/hubspot`, `lib/supabase` ni `lib/registroLead` (grep vacío). Valores de prueba (`pat-123`, `sb_secret_x`, `prueba-prueba-prueba`) inventados y ya usados en `dev`.
- Textos literales: sin cambios en `src/content/` ni en pantallas.
- plataforma-datos: Supabase por PostgREST con `fetch` (sin SDK), email nunca en la URL, 1 reintento en 429/5xx/red (`salidas.ts:82-101`); `HUBSPOT_TOKEN` solo en el servidor (no aparece en `n8n/`: RN-15 C10, RF-44 C22); sin propiedades nuevas en HubSpot (RF-43 C15); `upsertContacto` pasa por `upsertContact` de `hubspot.ts`.
- plataforma-automatizacion: `embudo-salidas.json` sin IF/Switch/Filter, copia idéntica probada, sin credenciales; el reparto por destino es una tabla dentro del nodo Code.
- stack-app: `pnpm build` en verde; Route Handlers sin `runtime`.
- Innegociable 3 (`CLAUDE.md`): ninguna prueba llama un servicio real.

## Choques skill ↔ spec que reporto (no cambian el veredicto; los decide Sergio fuera de esta tarea)

1. La skill `plataforma-automatizacion` §Estado de hoy dice que `embudo-salidas` «ejecuta por destino (`crm` HubSpot, `correo` Brevo, `social` Meta)». Lo construido sigue la Respuesta RF-44 · P1 / INT-1 · P1 citada en las specs: la salida `crm` la manda la app con `HUBSPOT_TOKEN`; n8n solo transporta `correo` y `social`. Eso coincide con la skill `plataforma-datos` §Token, `CLAUDE.md` Innegociable 2 y RNF-02 (el token no sale del servidor). Falta alinear el texto de esa skill y la letra de la Spec RF-44 («`crm`: cuerpo listo para la API»). Las specs RF-44 §6 e INT-1 §6 ya lo declaran.
2. La skill `plataforma-datos` §HubSpot dice «todas [las puertas a HubSpot] pasan por `src/lib/hubspot.ts`», pero la misma skill y la Spec (RF-43, RNF-08) nombran el adaptador `src/lib/proveedores/hubspot-crm.ts`, que llama directo a `api.hubapi.com/crm/v3/pipelines` y `/objects/deals` para los negocios (los contactos sí pasan por `hubspot.ts`). En esta tanda nada de producción llama `crearNegocio`/`moverNegocio` (llegan con la tanda C). Conviene actualizar esa línea de la skill a «`hubspot.ts` y `proveedores/hubspot-crm.ts`» como ya dice RNF-08.

## Observaciones para «Pendientes» del PR (sin FAIL)

- **Ambiente dev de Railway sin `HUBSPOT_TOKEN`** (decisión de la skill `plataforma-datos`): `crearProveedorCrm` devuelve el adaptador de HubSpot con token vacío y cada método rechaza sin llamar (RF-43 · C8), así que en dev toda salida `crm` de un lead sumaría un intento por pasada y quedaría `fallida` a los 50 minutos. Es ruido, no pérdida (el lead está en Supabase y en los logs). Si no se quiere, en dev basta `CRM_PROVEEDOR=ninguno` (la salida espera `pendiente`, RF-44 · C11). Decisión de configuración del responsable, no de esta tarea.
- `armarSalida` solo acepta `red` `instagram` o `facebook` para `social` (`salidas.ts:168`): una salida `linkedin` contaría como carga incompleta y terminaría `fallida`. Coherente con que LinkedIn no tiene API de respuesta (publicación asistida, TBD-18); lo anoto para la tanda E.
- El aviso de `brain:check` sobre `.claude/agents/revisor-ux.md` (61 líneas) viene de `dev`; no lo arregla esta tanda ni debe hacerlo (archivo de la fábrica).
- Nada de lo construido corre contra producción: la migración la aplica Sergio en la última tanda y el workflow se activa ahí (RF-42 §3 NO, RF-44 §3 NO).

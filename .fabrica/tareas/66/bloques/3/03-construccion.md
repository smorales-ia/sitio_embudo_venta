# Construcción · tarea 66 · bloque 3/4 · vuelta 2
Estado: LISTA

Bloque 3/4 «cola de salida, rutas firmadas y workflow embudo-salidas» (RF-44, RN-15, RN-16). La vuelta 2 atiende el
único pendiente del aprobador; lo construido en la vuelta 1 (commit `40f5409`) no cambia.

## Archivos (vuelta 2)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/salidas.ts` | M | `cargaSocialSchema.id`: de `textoNoVacio` a `z.string().regex(/^[0-9_]+$/)`. Ese valor sale como `objetivo` y n8n lo pone en la ruta de la API Graph (`n8n/codigo/salidas.mjs`, `peticionMeta`); un id con `/`, `?` o `#` ahora es carga incompleta (camino de C7: no se entrega y suma un intento). Mismo criterio que `hubspot-crm.ts` con sus ids (`/^\d+$/`). No se tocó `salidas.mjs` ni `embudo-salidas.json` (C20 exige copia idéntica) ni ningún test |

## Archivos (vuelta 1, sin cambios en esta vuelta)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/salidas.ts` | A | `manejarPendientesSalidas`, `manejarHechaSalida`, `armarSalida`, `encolarSalida`, `naceHecha` y la pasada `crm`. Reutiliza `verificarFirma` y `RespuestaRuta` (`firma.ts`), `cabecerasSupabase`, `LeadRow` y `SupabaseConfig` (`supabase.ts`) y `emailSchema` (`lead.ts`). Recibe el `ProveedorCrm` inyectado: no importa `hubspot.ts` ni un adaptador concreto (RN-15 C8). PostgREST con `fetch`, 1 reintento en 429, 5xx y red; todo cambio de estado va condicionado a `estado=eq.pendiente` (y `intentos=eq.<n>` al sumar un intento) |
| `src/app/api/salidas/pendientes/route.ts` | A | `POST`: cuerpo crudo, `x-iapro-firma`, `N8N_HMAC_SECRET`, `leerConfigSupabase(process.env)` y `crearProveedorCrm(process.env)`; `Cache-Control: no-store`; sin export `runtime` |
| `src/app/api/salidas/hecha/route.ts` | A | `POST`: cuerpo crudo, firma, secreto y Supabase → `manejarHechaSalida` |
| `n8n/codigo/salidas.mjs` | A | bloque puro: `firmar`, `mensajeBrevoSalida`, `peticionMeta` |
| `n8n/codigo/salidas.d.mts` | A | tipos del bloque puro |
| `n8n/workflows/pruebas/embudo-salidas.json` | A | disparo cada 10 min + nodo Code «Pasada de salidas»; sin credenciales, sin HubSpot, `active: false` |
| `supabase/migrations/20261214120000_embudo_escritura.sql` | M | solo `id_externo text,` en `salidas` (C19) |

## Criterios → test que lo cubre
Verde en local (vuelta 2): `grep -n "regex(/^\[0-9_\]+\$/)" src/lib/salidas.ts` → línea 170 (schema social).
`pnpm exec vitest run src/lib/salidas.test.ts src/lib/salidas-rutas.test.ts src/lib/salidas-n8n.test.ts src/lib/n8n-sin-negocio.test.ts src/lib/registroLead.test.ts`
→ 5 archivos, 48 pruebas pasadas. `pnpm typecheck` sin errores. `pnpm exec eslint src/lib/salidas.ts` sin errores.
`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/66/01-spec.md` → «SIN PLANTILLAS», salida 0.

- RF-44 · C1 → `src/lib/salidas-rutas.test.ts` › «C1 · 503 sin secreto»
- RF-44 · C2 → `src/lib/salidas-rutas.test.ts` › «C2 · 401 sin firma o con firma que no calza»
- RF-44 · C3 → `src/lib/salidas-rutas.test.ts` › «C3 · 503 sin Supabase»
- RF-44 · C4 → `src/lib/salidas.test.ts` › «C4 · pide hasta 50 pendientes con menos de 5 intentos»
- RF-44 · C5 → `src/lib/salidas.test.ts` › «C5 · arma cada destino: correo»
- RF-44 · C6 → `src/lib/salidas.test.ts` › «C6 · arma cada destino: social» (id `17900000000000001`, sigue pasando con la regex)
- RF-44 · C7 → `src/lib/salidas.test.ts` › «C7 · una carga incompleta no se entrega y suma un intento»
- RF-44 · C8 → `src/lib/salidas.test.ts` › «C8 · nace hecha si HubSpot ya sincronizó»
- RF-44 · C9 → `src/lib/salidas.test.ts` › «C9 · reintenta lo que HubSpot no recibió, también el paso 2 de un lead ya sincronizado»
- RF-44 · C10 → `src/lib/salidas.test.ts` › «C10 · un fallo del CRM suma un intento y no bloquea la pasada»
- RF-44 · C11 → `src/lib/salidas.test.ts` › «C11 · con el CRM en ninguno no se manda nada al CRM»
- RF-44 · C12 → `src/lib/salidas.test.ts` › «C12 · no entrega más de 5 intentos: el quinto la deja fallida»
- RF-44 · C13 → `src/lib/salidas.test.ts` › «C13 · Supabase caído responde 502 tras un reintento»
- RF-44 · C14 → `src/lib/salidas-rutas.test.ts` › «C14 · cuerpo inválido responde 400»
- RF-44 · C15 → `src/lib/salidas-rutas.test.ts` › «C15 · marca hecha con su id externo»
- RF-44 · C16 → `src/lib/salidas-rutas.test.ts` › «C16 · un error suma un intento»
- RF-44 · C17 → `src/lib/salidas-rutas.test.ts` › «C17 · idempotente: una salida ya resuelta no cambia, y un id inexistente es 404»
- RF-44 · C18 → `src/lib/salidas.test.ts` › «C18 · idempotente por clave»
- RF-44 · C19 → `src/lib/salidas.test.ts` › «C19 · la tabla salidas guarda el id externo»
- RF-44 · C20 a C24 → `src/lib/salidas-n8n.test.ts` › «C20 · copia idéntica del JSON, cada 10 minutos» · «C21 · pide y confirma en la app firmando» · «C22 · sin secretos, sin HubSpot y sin ningún IF de negocio» · «C23 · arma el mensaje de Brevo tal como lo mandó la app» · «C24 · arma la petición a la API Graph sin decidir nada»
- RF-44 · C25 → `src/lib/salidas.test.ts` › «C25 · las salidas de negocio esperan pendientes sin sumar intentos»
- RN-15 · C1 a C11 → `src/lib/n8n-sin-negocio.test.ts`
- RN-16 · C1 a C5 → `src/lib/registroLead.test.ts` (`registroLead.ts` no se tocó)
- RN-16 · C6 → los 5 casos de hoy pasan con su nombre; el diff del test solo agrega
- CE1 a CE4 → `node scripts/fabrica/alcance.mjs verificar 66` (el único archivo de código tocado en la vuelta 2 ya estaba en §4 de RF-44)

## Pendientes del aprobador (vuelta 2)
- [rev-seguridad] `src/lib/salidas.ts:169` — `cargaSocialSchema.id` con `z.string().regex(/^[0-9_]+$/)` → hecho
  (ahora línea 170, con un comentario de una línea que dice por qué). Un id con `/`, `?` o `#` falla el schema y la
  salida va por el camino de C7. Sin tocar `salidas.mjs`, `embudo-salidas.json` ni tests. Grep y los 5 archivos de
  test en verde (ver arriba).

## Desvíos
- Ninguno. La sugerencia opcional del revisor (`encodeURIComponent` en `peticionMeta`) no se aplicó: el aprobador
  pidió no tocar `salidas.mjs` ni el JSON (C20, copia idéntica). El hallazgo `baja` de `cabeceras` (lista cerrada de
  cabeceras de baja) tampoco: no está en los pendientes; queda para la tanda que encole correos.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas para el director (FA-128, fuera del alcance SÍ; no las cambié)
- **Dev sin `HUBSPOT_TOKEN`:** con `CRM_PROVEEDOR` vacío el adaptador es HubSpot y, sin token, lanza en cada `upsertContacto`. En el ambiente dev cada salida `crm` sumaría intentos hasta quedar `fallida`. Lo evita `CRM_PROVEEDOR=ninguno` en dev al activar el workflow (paso de Sergio) o que `crearProveedorCrm` devuelva `null` sin token (RF-43). Para la spec INT-1 o el paso de activación.
- **Pasada larga:** hasta 50 salidas `crm` por pasada, cada una con los reintentos del adaptador; si n8n corta la espera, quedan `pendiente` y se reintentan.
- **Envío sin confirmar:** si Brevo o Meta entregan y la confirmación a `hecha` falla, la pasada siguiente puede repetir esa salida (igual que `embudo-email-envios`).
- **Skill desalineada:** `plataforma-automatizacion` §Estado de hoy dice que `embudo-salidas` ejecuta `crm` con HubSpot; el código sigue la Respuesta RF-44 · P1 (el CRM lo manda la app). Alinear la skill es trabajo del responsable.

# Construcción · tarea 66 · bloque 3/4 · vuelta 1
Estado: LISTA

Bloque 3/4 «cola de salida, rutas firmadas y workflow embudo-salidas» (RF-44, RN-15, RN-16).

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/salidas.ts` | A | `manejarPendientesSalidas`, `manejarHechaSalida`, `armarSalida`, `encolarSalida`, `naceHecha` y la pasada `crm`. Reutiliza `verificarFirma` y `RespuestaRuta` (`firma.ts`), `cabecerasSupabase`, `LeadRow` y `SupabaseConfig` (`supabase.ts`) y `emailSchema` (`lead.ts`). Recibe el `ProveedorCrm` inyectado: no importa `hubspot.ts` ni un adaptador concreto (RN-15 C8). PostgREST con `fetch`, 1 reintento en 429, 5xx y red; todo cambio de estado va condicionado a `estado=eq.pendiente` (y `intentos=eq.<n>` al sumar un intento), así es idempotente. Los logs solo llevan evento, ruta, id, intentos y estado HTTP: nunca la carga ni el email |
| `src/app/api/salidas/pendientes/route.ts` | A | `POST`: cuerpo crudo, `x-iapro-firma`, `N8N_HMAC_SECRET`, `leerConfigSupabase(process.env)` y `crearProveedorCrm(process.env)` (RF-43; `null` = `ninguno`); `Cache-Control: no-store`; sin export `runtime` |
| `src/app/api/salidas/hecha/route.ts` | A | `POST`: cuerpo crudo, firma, secreto y Supabase → `manejarHechaSalida` |
| `n8n/codigo/salidas.mjs` | A | bloque puro `// <bloque-puro salidas>`: `firmar`, `mensajeBrevoSalida`, `peticionMeta` (tabla `red → borde`, `null` sin transporte) |
| `n8n/codigo/salidas.d.mts` | A | tipos del bloque puro (como `email-envios.d.mts`), con el retorno tipado de `mensajeBrevoSalida` y `peticionMeta` |
| `n8n/workflows/pruebas/embudo-salidas.json` | A | disparo cada 10 min + nodo Code «Pasada de salidas»: pide pendientes firmando, entrega `correo` (Brevo) y `social` (API Graph, token en cabecera `Authorization`, nunca en la URL) con una tabla `destino → transporte` (sin nodo IF ni Switch), confirma cada una en `hecha` firmando (con `idExterno` o con `error` = solo herramienta y estado HTTP). Sin credenciales, sin HubSpot, `active: false` |
| `supabase/migrations/20261214120000_embudo_escritura.sql` | M | solo la línea `id_externo text,` en `create table … salidas` (C19) |

## Criterios → test que lo cubre
Verde en local: `pnpm exec vitest run src/lib/salidas.test.ts src/lib/salidas-rutas.test.ts src/lib/salidas-n8n.test.ts src/lib/n8n-sin-negocio.test.ts src/lib/registroLead.test.ts` → 5 archivos, 48 pruebas pasadas. Suite completa `pnpm exec vitest run`: 29 archivos, 293 pruebas pasadas. `pnpm typecheck` sin errores; `pnpm lint` 0 errores (las 17 advertencias son de archivos que este bloque no toca). `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/66/01-spec.md` → «SIN PLANTILLAS», salida 0.

- RF-44 · C1 → `src/lib/salidas-rutas.test.ts` › «C1 · 503 sin secreto»
- RF-44 · C2 → `src/lib/salidas-rutas.test.ts` › «C2 · 401 sin firma o con firma que no calza»
- RF-44 · C3 → `src/lib/salidas-rutas.test.ts` › «C3 · 503 sin Supabase»
- RF-44 · C4 → `src/lib/salidas.test.ts` › «C4 · pide hasta 50 pendientes con menos de 5 intentos»
- RF-44 · C5 → `src/lib/salidas.test.ts` › «C5 · arma cada destino: correo»
- RF-44 · C6 → `src/lib/salidas.test.ts` › «C6 · arma cada destino: social»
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
- RN-15 · C1 a C11 → `src/lib/n8n-sin-negocio.test.ts` (C1 y C8 pasaron de rojo a verde con los archivos nuevos; los demás siguen verdes: el JSON y `salidas.mjs` no nombran ningún campo de negocio ni HubSpot, y `salidas.ts` y las rutas no importan `hubspot.ts` ni un adaptador concreto)
- RN-16 · C1 a C5 → `src/lib/registroLead.test.ts` (verdes de entrada; `registroLead.ts` no se tocó, como pide la spec)
- RN-16 · C6 → los 5 casos de hoy pasan con su nombre; `git diff origin/dev...HEAD --stat -- src/lib/registroLead.test.ts` → «177 insertions(+)», sin borrados
- CE1 a CE4 → los mide `node scripts/fabrica/alcance.mjs verificar 66` (los archivos tocados son exactamente los de §4 de RF-44)

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno de fondo. Detalles que la spec no fija y cómo los resolví:
  - Si falla la lectura de la pasada `crm`, la ruta igual responde 200 con las salidas `correo` y `social` (y registra `salidas_supabase_fallido`): el CRM se reintenta en la pasada siguiente y n8n no deja de entregar correo y redes. Solo la lectura de `correo`/`social` (C13) responde 502.
  - Una salida `crm` sin lead embebido suma un intento con el error «La salida no tiene lead» (no debería pasar: la llave borra en cascada).
  - En `hecha`, un `error` de más de 1000 caracteres se recorta (no se rechaza con 400, para no perder la confirmación) y `idExterno` admite hasta 500.
  - `social` solo acepta `red` `instagram` o `facebook` (LinkedIn no tiene API de respuesta, TBD-18): otra red cuenta como carga incompleta.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas para el director (FA-128, fuera del alcance SÍ; no las cambié)
- **Dev sin `HUBSPOT_TOKEN`:** con `CRM_PROVEEDOR` vacío el adaptador es HubSpot y, sin token, lanza en cada `upsertContacto`. En el ambiente dev (que va sin token por decisión de la skill `plataforma-datos`) cada salida `crm` sumaría intentos hasta quedar `fallida`. Lo evita poner `CRM_PROVEEDOR=ninguno` en dev cuando se active el workflow (paso de Sergio en la última tanda) o que `crearProveedorCrm` devuelva `null` sin token (cambio de RF-43, otro bloque). Lo dejo para la spec INT-1 o el paso de activación.
- **Pasada larga:** hasta 50 salidas `crm` por pasada, cada una con los reintentos del adaptador (upsert + lectura del id). Si n8n corta la espera, las salidas quedan `pendiente` y se reintentan (spec §6, riesgo operativo).
- **Envío sin confirmar:** si Brevo o Meta entregan y la confirmación a `hecha` falla, la pasada siguiente puede repetir esa salida (mismo comportamiento que hoy `embudo-email-envios`).
- **Choque ya reportado en la spec (§6):** la skill `plataforma-automatizacion` §Estado de hoy dice que `embudo-salidas` ejecuta `crm` con HubSpot; el código sigue la Respuesta RF-44 · P1 (el CRM lo manda la app). Alinear la skill es trabajo del responsable.

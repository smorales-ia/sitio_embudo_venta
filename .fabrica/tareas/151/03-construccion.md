# Construcción · tarea 151 · bloque 1/4 (RF-61) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `supabase/migrations/20261230120000_campana_segmentos.sql` | A | 6 columnas en `leads` (`correo_ultima_apertura` + las 5 del diseño §4); `leads_crm_cambio` rehecho con sus 18 condiciones y las 9 de correo; `importar_estado_s1(p_filas jsonb)` (security invoker, `search_path = ''`, une por `lower(email)`, solo filas sin `correo_secuencia` ni `correo_estado`, `baja`/`queja` dejan `consentimiento_marketing = false`, devuelve `{recibidas, actualizados, sin_lead}`); revoke/grant de la función; la fila `crm:importar_estado_s1` con `on conflict (clave) do nothing`. No borra nada |
| `docs/brain/migraciones-aplicadas.md` | M | fila `pendiente` · `—` (RO-02) |
| `src/lib/correos/motor.ts` | A | lo común de S1 y SE con columnas de Supabase: `enHorarioHabil`, `interesDecaido`, `interesTrasClic`, `clicNoCuenta`, `tipoEventoBrevo`, `codigoCorreoS1`, `aMs` y las constantes de RN-12 |
| `src/lib/correos/secuencia-diagnostico.ts` | A | `pasadaSecuenciaDiagnostico(deps)` (deps de SE + `importacionS1Hecha`): sin la copia, log `s1_esperando_importacion` y ninguna llamada; fuera de horario, nada; un solo `GET` a `leads` con `citas(estado)`; salida RN-14 (con filtro `correo_secuencia=eq.s1&correo_estado=eq.activo`) e interés decaído antes de decidir; `siguienteCorreoS1` (RN-09, RN-10); arma con `armarCorreoS1` sin cambios y tokens del uuid (RN-13); encola → marca → evento (RO-06) |
| `src/lib/correos/secuencia-escritura.ts` | M | importa de `motor.ts`; `codigoCorreoDelEvento` (se-e o s1-e; `codigoSeDelEvento` igual); `medirEventoSe` acepta `s1-e<n>`: la salida por rebote filtra por su secuencia y la apertura de `s1-e<n>` deja `correo_ultima_apertura` (la de `se-e<n>` sigue sin escribir); la baja nombra su evento por la `correo_secuencia` de la fila del `PATCH` (sin secuencia = SE); exporta `RUTA_BAJA_API` para S1 |
| `src/lib/salidas.ts` | M | 9 columnas de correo en `leads(...)`; `leadCrmSchema` admite números; tipo `importar_estado_s1` en la pasada `crm` (sin CRM o sin `estadoCorreoS1` espera; un fallo suma intento); log `s1_importado` con cantidades; tras la pasada `crm`, lee `salidas?select=estado&clave=eq.crm:importar_estado_s1` y llama `pasadaSecuenciaDiagnostico` con `importacionS1Hecha` solo si está `hecha` |
| `src/lib/supabase.ts` | M | `LeadRow` admite `number` (`correo_paso`, `correo_clics`) |
| `src/lib/proveedores/crm.ts` | M | `EstadoCorreoS1` y el método opcional `estadoCorreoS1?()` |
| `src/lib/proveedores/hubspot-crm.ts` | M | `estadoCorreoS1()` con `buscarContactos` (filtro `HAS_PROPERTY`, email + 9 propiedades, paginado) que descarta estados que no son opción; `upsertContacto` suma las 9 propiedades de correo solo si `correo_secuencia` es opción del portal (`se` no se copia, S6) y omite cada valor que no es opción o dato válido |
| `src/lib/email/rutas.ts` | M | fuera RF-34 y RF-35 (y sus imports de HubSpot de S1); RF-36: todo evento con `se-e*` o `s1-e*` se mide en Supabase y el resto se acusa con 200 sin llamar a nada; RF-37: uuid → Supabase; id numérico → lee solo `email` en HubSpot, busca el lead por `rpc/lead_correo_por_email` y da de baja ahí, o sin lead hace upsert de `{ email, iapro_consentimiento_marketing: "false" }` |
| `src/lib/email/secuencia.ts` | D | pasó a `motor.ts` y `secuencia-diagnostico.ts` |
| `src/app/api/email/pendientes/route.ts` | D | RF-34 retirada |
| `src/app/api/email/enviado/route.ts` | D | RF-35 retirada |
| `README.md` | M | fuera las filas de `/api/email/pendientes` y `/api/email/enviado`; la fila de `SITIO_URL` dice qué pasa ahora sin ella |

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run src/lib/migracion-campana-segmentos.test.ts src/lib/correos/ src/lib/salidas.test.ts src/lib/proveedores/ src/lib/email/ src/lib/n8n-sin-negocio.test.ts src/lib/recordatorios.test.ts src/lib/salidas-rutas.test.ts` → 14 archivos, 175 pruebas, 0 fallos. `pnpm typecheck` sin errores; `pnpm lint` 0 errores (los avisos ya estaban).
- C1 a C4 → `src/lib/migracion-campana-segmentos.test.ts` › «C1…», «C2…», «C3…», «C4…» (verde)
- C5, C17, C18 → `src/lib/proveedores/hubspot-crm.test.ts` (verde)
- C6, C7, C8 (b), C19 → `src/lib/salidas.test.ts` (verde)
- C8 (a), C9 a C15 → `src/lib/correos/secuencia-diagnostico.test.ts` (verde)
- RN-11 y RN-12 comunes → `src/lib/correos/motor.test.ts` (verde)
- C20 a C23 → `src/lib/email/rutas.test.ts` (verde; RF-38 igual)
- C16 → `git diff origin/dev...HEAD -- src/content/email-s1.ts ':(exclude).fabrica'` y `git diff -- src/content/email-s1.ts`: salida vacía
- C24 → imprime `retiradas`
- C25 → salida vacía
- C26 → exactamente `src/lib/proveedores/hubspot-crm.test.ts` y `src/lib/proveedores/hubspot-crm.ts`
- C27 → `pnpm vitest run src/lib/email/rutas.test.ts src/lib/email/n8n.test.ts src/lib/n8n-sin-negocio.test.ts src/lib/correos/secuencia-escritura.test.ts src/lib/recordatorios.test.ts src/lib/salidas-rutas.test.ts` → 6 archivos, 95 pruebas, 0 fallos
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/151/01-spec.md` → «SIN PLANTILLAS», salida 0

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- `codigoCorreoS1` vive en `motor.ts` y no en `src/content/email-s1.ts`: ese archivo no se toca (§3 NO).
- En la baja con token numérico, sin Supabase configurado responde 503 (`email_sin_config`), igual que la del uuid: el estado de S1 ya no está en HubSpot.
- La lectura de S1 trae también a quien terminó S1 con interés `caliente` o `tibio` vencido (ramas acotadas por fecha), para que RN-12 siga bajando el interés como hacía `transicion` de `secuencia.ts`.
- `pasadaSecuenciaDiagnostico` corre después de la de SE en la misma pasada; la lectura del estado de la importación va después de la pasada `crm`.

## Tests que creo mal (no los toqué: decide el aprobador)
- `src/lib/integracion-cerebro.test.ts` › «C13 · una salida de negocio con el CRM sin pipeline espera pendiente» (línea 673) exige el texto literal `tipo=in.(upsert_contacto,negocio,mover_negocio)`. Con RF-61 la lista suma `importar_estado_s1` (lo pide la spec; el probador ya aflojó la misma aserción en `salidas.test.ts` › RF-51 C3). Propongo: la misma forma de RF-51 C3, que la lista **contenga** esos tres tipos.
- El mismo archivo › «C9 · cada columna que la cola usa existe en las migraciones» (líneas 681-729) solo lee tres migraciones fijas, así que `leads.correo_ultima_apertura` (que exige C19 y crea la migración nueva) no aparece. Propongo: sumar `supabase/migrations/20261230120000_campana_segmentos.sql` a las migraciones donde busca `add column if not exists <col>`.
- Con esos dos casos, `pnpm exec vitest run` completo da 638 pasadas y 2 fallidas (solo esas). Ese archivo no está en la §4 de la spec ni en el candado; no lo edité para no salir de CE1 (FA-128). Hace falta que alguien con alcance lo ajuste antes del gate.

VEREDICTO: FALLA

INTEGRACIÓN: PASA

# Auditoría ciega · tarea 161 · tanda A (réplica) · RF-92, RF-93, RF-94, RF-95 + INT-1 · vuelta 1

- **Cabeza auditada:** `18472e3` (rama `fabrica/161-replica-app-espejo-crm`) contra `origin/dev`.
- **Leí solo:** las cinco specs (`01-spec-RF-92/93/94/95.md`, `01-spec-INT-1.md`), el brain por `docs/brain/INDICE.md`,
  `docs/brain/reglas/hubspot.md` (RO-05), la Spec por el mapa (§7.8 líneas 491–502, RNF-08 l. 246, RNF-11 l. 249, RN-28 l. 507),
  las skills de proyecto y el diff completo. Ningún informe 00–07, `estado.json`, `contexto.md` ni captura ajena.
- **Resumen:** los 4 bloques y la integración hacen lo que sus specs piden y el gate está verde medido por mí. Hay **un solo
  FAIL, literal**: RF-93 · C9 exige que `src/lib/proveedores/hubspot-crm.ts` no cambie y RF-94 §4 (misma tanda) ordena
  modificarlo para `propiedadesFaltantes`. El código cumple RF-94; la spec RF-93 no previó ese cruce. No es un defecto del
  código: es una contradicción entre specs que debe zanjar `<responsable>` (DF-003). Las cuatro clases de integración pasan.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 161`, salida copiada)

```
CE1 OK · 111 archivos, todos en la spec o en .fabrica/tareas/161/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```
(El aviso `[tamano]` es de un archivo que el diff no toca; CE4 no aplica: sin plantillas de producción.)

## Comandos que corrí (cabeza `18472e3`, nube, `node_modules` ya instalado)

| Comando | Resultado |
|---|---|
| `pnpm typecheck` | código 0 (`next typegen` + `tsc --noEmit`) |
| `pnpm lint` | código 0 · 0 errores · 28 avisos, **ninguno en un archivo del diff** (todos `_ms` sin usar en archivos previos) |
| `TZ=UTC pnpm test` | código 0 · **73 archivos, 928 pruebas, todas en verde** |
| `pnpm build` | código 0 · `pnpm build 2>&1 \| grep -c "calendly_webhook_"` → `0` (INT-1 · C10) |
| `pnpm test:hooks` | `# tests 1055 · # pass 1027 · # fail 0` (28 saltadas) |
| `pnpm spec:check` | `118 archivos revisados · 0 errores · 0 avisos` |
| `pnpm vitest run src/lib/n8n-sin-negocio.test.ts src/lib/calendly-suscribir.test.ts` | 2 archivos, 13 pruebas en verde (la guardia no se editó: no está en el diff) |

## Tabla `<RF> · Cn → OK/FAIL → evidencia`

### RF-92 · `commit` en `GET /api/salud`
| Cn | Estado | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/supabase.test.ts:197` «C1 · salud trae el commit cuando la variable está»: `toStrictEqual` con `commit: sha`, fetch 1 vez. Código: `src/lib/supabase.ts:239-243` `commitDesplegado` |
| C2 | OK | `src/lib/supabase.test.ts:206-223`: tres estados con `commit: "desconocido"`; (a) sin llamar a fetch |
| C3 | OK | `src/lib/supabase.test.ts:225-239`: `sin_configurar` 503 y `error` 503 con el sha |
| C4 | OK | `src/lib/supabase.test.ts:241-249`: `""` y `"   "` → `desconocido` (`sha.trim() !== ""`, `supabase.ts:241`) |
| C5 | OK | `src/lib/supabase.test.ts:251-267`: claves exactas `["commit","ok","supabase"]`, sin `sb_secret_x`, ref ni valores ficticios |
| C6 | OK | `pnpm typecheck` código 0; `EstadoSalud.cuerpo` declara `commit: string` (`supabase.ts:235`) |

### RF-93 · adaptador `espejo`, función de borde y SQL de la réplica
| Cn | Estado | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/proveedores/espejo.test.ts:93-109`: con y sin `/` final, toda URL empieza por `…/hubspot-espejo/crm/v3/`, ninguna por `api.hubapi.com`, sin `//crm` (`espejo.ts:29` `sinBarraFinal`) |
| C2 | OK | `espejo.test.ts:212-217` `probarContratoCrm("espejo", …)` con `arriba`/`caido`; en verde dentro de `pnpm test` |
| C3 | OK | `espejo.test.ts:111-128`: cuerpo del upsert `toEqual` al de HubSpot, `idProperty: "email"`, `id` = email |
| C4 | OK | `espejo.test.ts:130-145`: lista (método, ruta, cuerpo) igual para `crearNegocio` y `moverNegocio` |
| C5 | OK | `espejo.test.ts:147-157`: sin `CRM_PROVEEDOR` → `hubspot`, upsert a `api.hubapi.com`, nada a `espejo.ejemplo.test` |
| C6 | OK | `espejo.test.ts:159-184`: `http://`, sin esquema, `""` y ausente → `null`, sin fetch, log exacto `{"evento":"crm_espejo_invalido","proveedor":"espejo"}` (`elegir.ts:66-70`) |
| C7 | OK | `espejo.test.ts:186-201`: cuatro métodos, ningún URL/cabecera/cuerpo con el token (`espejo.ts:16` `BEARER_ESPEJO` fijo) |
| C8 | OK | `espejo.test.ts:203-208`: `estadoCorreoS1` `undefined` (`espejo.ts:46-51` solo 4 métodos) |
| **C9** | **FAIL** | 1.º `grep -rl "api.hubapi.com" src --include=*.ts --exclude=*.test.ts` → `src/lib/proveedores/hubspot-crm.ts` y `src/lib/hubspot.ts` (OK). 3.º guardia `n8n-sin-negocio.test.ts` en verde sin editarla (OK). **2.º** `git diff origin/dev...HEAD --stat -- src/lib/hubspot.ts src/lib/proveedores/hubspot-crm.ts src/lib/registroLead.ts ':(exclude).fabrica'` **no sale vacío**: `src/lib/proveedores/hubspot-crm.ts | 37 ++…--` (35+, 2−). Causa abajo |
| C10 | OK | `src/lib/proveedores/espejo-funcion.test.ts:73-96`: 1 `POST …/rest/v1/hubspot_espejo` con `apikey`, `metodo/ruta/cuerpo` iguales, 200 con `results[0].id` y `email`; con la ruta del runtime igual |
| C11 | OK | `espejo-funcion.test.ts:98-120`: mismo id que el upsert, otro email otro id, sin llamar a Supabase (`index.ts:54-63` FNV-1a) |
| C12 | OK | `espejo-funcion.test.ts:122-142`: pipeline `PIPELINE_ESCRITURA` con las 6 etiquetas de `ETIQUETA_ETAPA`, ids no vacíos |
| C13 | OK | `espejo-funcion.test.ts:144-172`: POST y PATCH guardados, id solo dígitos, búsqueda `{results: []}` sin Supabase |
| C14 | OK | `espejo-funcion.test.ts:174-199`: 503 sin `clave-ficticia` ni `detalle-interno`; 400 JSON inválido; 404 ruta ajena; sin Supabase en esos dos |
| C15 | OK | `espejo-funcion.test.ts:201-219`: adaptador contra la función: dos `idExterno` no vacíos y dos filas (upsert, deals) |
| C16 | OK | `grep -c "^import" supabase/functions/hubspot-espejo/index.ts` → `0`; `espejo-funcion.test.ts:221-235` importa sin `Deno` y con `Deno` simulado `serve` 1 vez; typecheck y lint en 0 |
| C17 | OK | `src/lib/replica-migracion.test.ts:28-43` sobre `supabase/replica/20270101120000_replica.sql:13-19,40,45` |
| C18 | OK | `replica-migracion.test.ts:45-76`; SQL l. 21-37, 41-42, 46 |
| C19 | OK | `replica-migracion.test.ts:78-89`: bucket privado, sin `create policy`, sin grant a `anon`/`authenticated`; `ls supabase/migrations \| grep -c replica` → `0` |
| C20 | OK | `grep -c '^\| .CRM_PROVEEDOR. \|' README.md` → 1 · `…CRM_ESPEJO_URL…` → 1 · líneas 65 y 66, entre el encabezado (l. 55) y «Las variables `NEXT_PUBLIC_*`» (l. 72); contienen `hubspot`/`espejo`/`ninguno` y `https://`/`dev`/`crm_espejo_invalido`; sin `supabase.co` |
| C21 | OK | `grep -c "guardadoEnHubSpot: true" docs/replica-autonoma/01-diseno-construccion.md` → `0`; filas de §9.4 → `8`; la fila `guardadoEnHubSpot: false` contiene `RF-44` y `HUBSPOT_TOKEN` (l. 387) |

### RF-94 · objeto `configuracion` en `GET /api/salud`
| Cn | Estado | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/salud.test.ts:176-181`: seis booleanos `true`, claves exactas |
| C2 | OK | `salud.test.ts:183-197`: `{}` y valores en blanco + URL `http://` → todo `false`, `sin_token` ×2, sin fetch (`salud.ts:158-159,191-192`) |
| C3 | OK | `salud.test.ts:199-260`: tramos de 6 por secreto, descartados exactamente `alendl, calend, ebhook, hubspo, lendly, secret, ubspot, webhoo`; tres escenarios; falla nombrando la variable |
| C4 | OK | `salud.test.ts:262-273`: `completas`, 1 GET a `/crm/v3/properties/contacts` con Bearer y `signal` (`hubspot-crm.ts:33-38,431-445`) |
| C5 | OK | `salud.test.ts:275-280`: `["iapro_cita_enlace","iapro_interes"]`, sin `iapro_otra` (`salud.ts:176-178` filtra por `PROPIEDADES_CRM`) |
| C6 | OK | `salud.test.ts:282-298`: 500/403/red → `no_verificable`, resto `toStrictEqual` al base, status 200 |
| C7 | OK | `salud.test.ts:300-310`: `CRM_PROVEEDOR=ninguno` → `no_verificable`, 0 llamadas a `api.hubapi.com` |
| C8 | OK | `salud.test.ts:312-329`: `suscrito`, 2 GET con Bearer y `signal`, `organization`/`user`/`scope=user` |
| C9 | OK | `salud.test.ts:331-347`: vacía, otro dominio, `disabled`, sin `state` → `no_suscrito`, solo GET (`salud.ts:148-152`) |
| C10 | OK | `salud.test.ts:349-357` |
| C11 | OK | `salud.test.ts:359-379`: 401 / 500 / red → `no_verificable`, status 200, resto igual |
| C12 | OK | `salud.test.ts:381-388`: sin `SITIO_URL` ni `RAILWAY_PUBLIC_DOMAIN` → `no_verificable` sin llamar (`publico.sitioUrl` es `""`, `publico.ts:44`) |
| C13 | OK | `salud.test.ts:390-429`: 12:00 → 11:59 del día siguiente sin fetch, 12:00 vuelve a leer; también con `no_verificable` guardado (`salud.ts:90,106` ventana `< 24 h`) |
| C14 | OK | `salud.test.ts:431-446`: tokens vacíos → `sin_token` sin fetch nuevo |
| C15 | OK | `salud.test.ts:448-475`: `respuestaSalud` y `GET()` de la ruta: mismo status, cuerpo = `estadoSalud` + `configuracion`, `Cache-Control: no-store` (`route.ts:8-16`) |
| C16 | OK | `src/lib/proveedores/hubspot-crm.test.ts:632-659`: `["iapro_plazo"]`, 1 GET con Bearer; 403 y red rechazan sin el token en el mensaje (`pedir` solo nombra el status, `hubspot-crm.ts:240`) |
| C17 | OK | `salud.test.ts:477-482`: 28 nombres iguales y en orden a `PROPIEDADES_CRM` (`salud.ts:16-45`) |
| C18 | OK | `pnpm vitest run src/lib/n8n-sin-negocio.test.ts` en verde; `salud.ts` importa `crearProveedorCrm` de `elegir.ts`, no nombra `CRM_PROVEEDOR` ni `api.hubapi.com` (grep de C9 lo confirma) |
| C19 | OK | `docs/guias/tus-pasos.md:25,27,28` nombran `crm.schemas.contacts.read`; `### 2b.` está en la l. 33 |

### RF-95 · suscripción del webhook de Calendly al arrancar
| Cn | Estado | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/calendly-suscripcion.test.ts:131-148`: `"ok"`, sin POST/DELETE/PATCH, Bearer en todo, parámetros del listado, log `calendly_webhook_ok` con `estado: "active"` |
| C2 | OK | `calendly-suscripcion.test.ts:150-174`: `"creado"`, 1 POST con el cuerpo del script (`calendly-suscripcion.ts:151-158`), ≥2 GET antes, `calendly_webhook_creado` con `uri` |
| C3 | OK | `calendly-suscripcion.test.ts:176-185` (`calendly-suscripcion.ts:142` doble `buscar`) |
| C4 | OK | `calendly-suscripcion.test.ts:187-225`: dos a la vez + tercera, 1 suscripción, 409 no es error (`calendly-suscripcion.ts:160-164`) |
| C5 | OK | `calendly-suscripcion.test.ts:227-239`: `disabled` → `"ok"`, nada se toca |
| C6 | OK | `calendly-suscripcion.test.ts:241-259`: `falta` por nombre en los tres casos, sin fetch, sin el secreto en el log |
| C7 | OK | `calendly-suscripcion.test.ts:261-286`: sin dominio y `http://` → `sin_dominio`; `RAILWAY_PUBLIC_DOMAIN` → `"ok"` |
| C8 | OK | `calendly-suscripcion.test.ts:288-333`: 401/500/red → `"error"` con `status`, sin token ni secreto, sin reintento (`FalloCalendly` solo guarda paso y status, `calendly-suscripcion.ts:37-45`) |
| C9 | OK | `calendly-suscripcion.test.ts:335-350` |
| C10 | OK | `calendly-suscripcion.test.ts:352-374`: único origen `https://api.calendly.com`, sin DELETE/PATCH |
| C11 | OK | `src/instrumentation.test.ts:34-49`: `register()` resuelve con fetch colgado; `users/me` llega; único host `api.calendly.com` (`instrumentation.ts:9` `void`) |
| C12 | OK | `instrumentation.test.ts:51-69`: build y edge no llaman (`instrumentation.ts:7`) |
| C13 | OK | `grep -c "no la app" README.md` → `0`; `grep -c "calendly_webhook_sin_token" README.md` → `2`; fila `CALENDLY_TOKEN` (l. 64) dice «La app lo usa al arrancar … Va solo en production»; paso 5 (l. 80) nombra el script como camino manual y «la vieja se borra a mano en Calendly» |
| C14 | OK | `git diff origin/dev...HEAD --stat -- src/lib/calendly-suscribir.test.ts ':(exclude).fabrica'` vacío; `pnpm vitest run src/lib/calendly-suscribir.test.ts` en verde |
| C15 | OK | `grep -nE "crearCacheSalud\|estadoConfiguracion\|respuestaSalud\|RAILWAY_ENVIRONMENT\|NODE_ENV\|DELETE\|PATCH" src/lib/calendly-suscripcion.ts src/instrumentation.ts` → sin salida, código 1 |

### INT-1 · integración
| Cn | Estado | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/integracion-replica-a.test.ts:222-259`: `GET()` con caché vacía (`vi.resetModules`), claves `commit, configuracion, ok, supabase`, 200/503/503 |
| C2 | OK | `integracion-replica-a.test.ts:261-291`: ningún valor prohibido, `COMMIT` solo una vez y no en `configuracion`, ambos `no_verificable`, 200 |
| C3 | OK | `integracion-replica-a.test.ts:293-334`: `no_suscrito` → `register()` → `calendly_webhook_creado` → `suscrito`; 1 solo POST; sin token ni secreto en consola ni logger |
| C4 | OK | `integracion-replica-a.test.ts:336-362`: la lectura de las 12:05 sigue `no_suscrito` sin pedidos; a las 24 h relee y da `suscrito` |
| C5 | OK | `integracion-replica-a.test.ts:364-381` |
| C6 | OK | `integracion-replica-a.test.ts:383-404` |
| C7 | OK | `integracion-replica-a.test.ts:406-449`: 1 POST a `…/rest/v1/hubspot_espejo` con la fila del lead; salud `sin_token` ×2; arranque `sin_token`; 0 pedidos a `api.hubapi.com` y `api.calendly.com` |
| C8 | OK | `integracion-replica-a.test.ts:451-474` |
| C9 | OK | guardia en verde + `grep -rl "api.hubapi.com" …` → exactamente `src/lib/proveedores/hubspot-crm.ts`, `src/lib/hubspot.ts` |
| C10 | OK | `pnpm build` código 0 y `grep -c "calendly_webhook_"` sobre su salida → `0` |
| C11 | OK | `git diff origin/dev...HEAD --name-only -- supabase/migrations docs/brain/migraciones-aplicadas.md src/lib/hubspot.ts src/lib/registroLead.ts src/lib/salidas.ts src/lib/calendly-suscribir.test.ts src/lib/calendly-webhook.ts src/app/api/calendly/route.ts src/config/publico.ts next.config.ts package.json pnpm-lock.yaml ':(exclude).fabrica'` → sin salida |
| C12 | OK | los cinco `grep -c` → `1`, `1`, `1`, `2`, `0` |

## Tabla `clase → Cn → OK/FAIL → evidencia` (las cuatro clases, medidas en el diff completo)

| Clase | Cn de INT-1 | Estado | Evidencia |
|---|---|---|---|
| navegación | `No aplica` declarado (§5) | OK | El diff no trae ningún `.tsx`, página ni ruta de pantalla (lista de 23 archivos abajo: todo `src/lib/`, `src/app/api/`, `src/instrumentation.ts`, `supabase/`, docs). Ninguna pantalla nueva que enlazar |
| permisos | C2 | OK | La app no tiene sesión ni roles (skill `stack-app`); el único Route Handler tocado, `GET /api/salud`, es público por diseño (RF-33) y lo que suma son booleanos, estados cerrados y el hash público de RF-92: `integracion-replica-a.test.ts:261-291` y `salud.test.ts:199-260` buscan cada secreto ficticio y sus tramos. Ningún `"use client"` ni `NEXT_PUBLIC_` en las líneas agregadas (grep del diff: sin salida). `register()` no recibe entrada de usuario |
| estados | C1, C3, C4, C5, C6, C7, C8 | OK | La transición `no_suscrito → creada al arrancar → suscrito` la decide el servidor (`calendly-suscripcion.ts`, `salud.ts`) y tiene su recorrido de punta a punta por `register()` y `GET()` reales (`integracion-replica-a.test.ts:293-334`). El lead de `dev` llega a `hubspot_espejo` sin tocar el portal ni Calendly (C7, RN-28). Nada cambia los estados de `leads`/`salidas` de `plataforma-datos` (C11: `registroLead.ts`, `salidas.ts`, `hubspot.ts` intactos) |
| documentos | `No aplica` declarado (§5) | OK | Ningún correo ni PDF: `src/content/`, `src/lib/correos/`, `n8n/` y `plantillas/` no están en el diff. Toda red de los tests es `fetch` simulado (`vi.fn`/`vi.stubGlobal`) con datos inventados; ninguna prueba nombra `ymoppdobhtffxoojkskt`, `52065410` ni un host real distinto de los literales de la API |

## Alcance (archivo del diff → dentro / fuera de la unión de §4)

`git diff origin/dev...HEAD --name-only -- . ':(exclude).fabrica'` → 23 archivos, **todos dentro**:

| Archivo | Spec que lo nombra |
|---|---|
| `src/lib/supabase.ts`, `src/lib/supabase.test.ts` | RF-92 §4 |
| `src/lib/proveedores/elegir.ts`, `espejo.ts`, `espejo.test.ts`, `espejo-funcion.test.ts`, `supabase/functions/hubspot-espejo/index.ts`, `supabase/replica/20270101120000_replica.sql`, `src/lib/replica-migracion.test.ts`, `README.md`, `docs/replica-autonoma/01-diseno-construccion.md` | RF-93 §4 |
| `src/lib/salud.ts`, `src/lib/salud.test.ts`, `src/app/api/salud/route.ts`, `src/lib/proveedores/crm.ts`, `hubspot-crm.ts`, `hubspot-crm.test.ts`, `docs/guias/tus-pasos.md` | RF-94 §4 |
| `src/lib/calendly-suscripcion.ts`, `calendly-suscripcion.test.ts`, `src/instrumentation.ts`, `src/instrumentation.test.ts`, `README.md` | RF-95 §4 (`scripts/calendly-suscribir.mjs` era opcional y no se tocó) |
| `src/lib/integracion-replica-a.test.ts` | INT-1 §4 |

## Reglas duras

| Regla | Estado | Evidencia |
|---|---|---|
| Intocables (`docs/decisiones-equipo.md`, `content/legal/`, `docs/_md/**`, `src/content/`, `.claude/`, `.github/`) | OK | `git diff … --name-only -- docs/decisiones-equipo.md content/legal docs/_md src/content .claude .github` → 0 archivos |
| Secretos: ninguno en código, log, test ni `NEXT_PUBLIC_*` | OK | CE2 OK; líneas agregadas sin `NEXT_PUBLIC_` ni `"use client"`; los logs nuevos (`crm_espejo_invalido`, `calendly_webhook_*`) llevan solo evento, proveedor, paso, status, `falta` por nombre, `estado`, `uri` (`elegir.ts:67`, `calendly-suscripcion.ts:62-64,136,162,171,175`); `FalloCalendly` descarta el cuerpo de Calendly |
| `api.hubapi.com` solo en `hubspot.ts` y `proveedores/` (RNF-08, guardia C9) | OK | grep arriba; guardia en verde |
| El navegador nunca habla con HubSpot; escritura al CRM solo por `hubspot.ts` y su adaptador | OK | El espejo envuelve `crearProveedorCrmHubspot` sin cambiarlo (`espejo.ts:41`); `hubspot.ts`, `registroLead.ts`, `salidas.ts` intactos (C11) |
| RN-28: nada de prueba toca el portal ni `embudo-iapro` | OK | Con `espejo` y dirección inválida el CRM queda `null` y **no** vuelve a HubSpot (`elegir.ts:66-70`; RF-93 C6, INT-1 C8); `processLead` sigue igual |
| RO-05 (alcance nuevo de HubSpot) | OK | `GET /crm/v3/properties/contacts` es objeto nuevo; `docs/guias/tus-pasos.md:25-28` nombra `crm.schemas.contacts.read` con el paso de Sergio. La skill `plataforma-datos` §Token no lo nombra aún: vive en `.claude/` (candado), paso del responsable |
| Migraciones (RO-02) | OK | Nada en `supabase/migrations/` (C19, C11): el SQL va en `supabase/replica/` por la Respuesta RF-93 · P1 |
| Next.js 16: sin `runtime` exportado en el Route Handler; `connection()` se mantiene | OK | `src/app/api/salud/route.ts:7-16` |

## FAIL · causa y archivo

**RF-93 · C9 (segundo comando).** La spec exige `git diff origin/dev...HEAD --stat -- src/lib/hubspot.ts src/lib/proveedores/hubspot-crm.ts src/lib/registroLead.ts` vacío y su §3 NO dice «Tocar `src/lib/hubspot.ts` … ni `src/lib/proveedores/hubspot-crm.ts`». El diff trae `src/lib/proveedores/hubspot-crm.ts` (35+/2−). **Ese cambio no es del espejo**: es `propiedadesFaltantes` (`hubspot-crm.ts:33-38, 221-235, 425-445`), que `01-spec-RF-94.md` §4 ordena en ese mismo archivo («implementa `propiedadesFaltantes` con `GET /crm/v3/properties/contacts`»). Las dos specs de la tanda se contradicen y `01-spec-RF-93.md` §2 no lo vio («Ninguna spec deja nada a esta»); `01-spec-INT-1.md` C11 sí lo previó y excluyó `hubspot-crm.ts` de su lista. `hubspot.ts` y `registroLead.ts` están intactos, que es lo que C9 protege («`hubspot.ts` no cambia»). Lo que hay que decidir es de `<responsable>`: aceptar que RF-94 §4 manda sobre RF-93 §3 NO (la intención de C9 se cumple) o corregir la spec RF-93. No pide cambio de código.

## Observaciones (no son FAIL; para `<responsable>`)

1. **Skill `plataforma-automatizacion` vs Spec RF-94/RF-95.** La skill dice «`CALENDLY_TOKEN` se usa una sola vez, para suscribir el webhook» y «toda herramienta externa se usa por su adaptador de `src/lib/proveedores/`». Desde esta tanda `src/lib/salud.ts` y `src/lib/calendly-suscripcion.ts` llaman a `api.calendly.com` directo (antes ningún archivo de `src/` sin test lo nombraba: `git grep` en `origin/dev` vacío). Lo fija la Spec normativa (RF-95 nombra el módulo y la lógica del script; RF-94 «por lectura») y las specs lo declaran (RF-95 §3 NO, S6; RF-94 S9); la guardia RNF-08 solo vigila `api.hubapi.com` y los hosts de correo y redes. La skill queda desactualizada y la edita Sergio (`.claude/` bajo candado): conviene que diga que la app lee y crea la suscripción al arrancar y que la lectura de Calendly de la salud no pasa por `ProveedorAgenda`.
2. **Skill `plataforma-datos` §Token** debe sumar `crm.schemas.contacts.read` (RO-05); sin ese permiso en la clave `Embudo iapro`, `crm_propiedades` dirá `no_verificable` en `production` (HubSpot 403) y nada se rompe.
3. **Función `hubspot-espejo`** acepta cualquier `Bearer` y se despliega sin verificar JWT (RF-93 S7): quien conozca su dirección puede insertar filas en `hubspot_espejo` del Supabase de **pruebas**. No lee ni devuelve datos guardados. Es lo que la spec acepta; vale para la última tanda.
4. **Riesgo real en `production`:** al arrancar `main` con `CALENDLY_TOKEN` y `CALENDLY_WEBHOOK_SECRET`, la app crea una suscripción si no hay una hacia exactamente `urlSitio() + "/api/calendly"`. Si la que existe hoy apunta a otra dirección (otro dominio o con `/` final), habrá dos y cada aviso llegará dos veces hasta que Sergio borre la vieja (la app nunca borra). El gate no puede verlo; lo mira Sergio en Calendly tras el primer despliegue.
5. `docs/brain/INDICE.md` (fila «Chequeo de salud») y `docs/brain/infra-y-cuentas.md` §3 describen el cuerpo viejo de `GET /api/salud`: lo actualiza el bibliotecario.
6. Los 28 avisos de `pnpm lint` (`_ms` sin usar) son de archivos que el diff no toca: deuda previa.

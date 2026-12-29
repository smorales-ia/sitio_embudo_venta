VEREDICTO: PASA

INTEGRACIÓN: PASA

# Auditoría ciega · tarea 125 · tanda D (RF-54 · RF-55 · RN-21 · INT-1) · 23-dic-2026

Medido sobre `HEAD = 2e7fe4050e7188774a62f9facdba14a04487cb3e` (rama `fabrica/125-escritura-cierre-en-linea`) contra `origin/dev`.
De la carpeta de la tarea leí solo `01-spec-RF-54.md`, `01-spec-RF-55.md`, `01-spec-RN-21.md` y `01-spec-INT-1.md`.

## Criterios por RF

| RF · Cn | Veredicto | Evidencia |
|---|---|---|
| RF-54 · C1 | OK | `src/lib/enlaces-saas.test.ts:19` «C1 · lleva token y UTM, nunca el email»: URL exacta con `origen`, `l`, 4 UTM en ese orden; sin `email`/`nombre`/`telefono`. Implementación `src/lib/enlaces-saas.ts:548-557`. En verde en `pnpm test` |
| RF-54 · C2 | OK | `enlaces-saas.test.ts:32`: los 5 valores sin forma de token salen sin `l` y sin `@`, `%40`, `ana.prueba`, `Ana`. `FORMA_TOKEN` en `enlaces-saas.ts:541-542` (id numérico 1–20 dígitos o uuid · punto · 16–32 base64url), igual a la de `leerToken` (`src/lib/email/token.ts`) |
| RF-54 · C3 | OK | `enlaces-saas.test.ts:57`: `undefined`/`null`/`""` → sin `l`, con y sin UTM; `enlacePruebaEscritura("?…&l=x")` sigue sin `l` (`enlaces-saas.ts:560-565` delega sin token) |
| RF-54 · C4 | OK | `enlaces-saas.test.ts:72`: `USOS_TOKEN` = `["agendar","baja","saas"]` (`token.ts:11`); el token `saas` no vale para `agendar`/`baja`, ni al revés, ni con otro secreto |
| RF-54 · C5 | OK | `src/lib/correos/secuencia-escritura.test.ts:375` «RF-54 · C5 · el botón al SaaS de SE lleva el token saas»: correos 3 y 4 con la URL exacta en texto y html, `leerToken(l,"saas")===UUID`, `leerToken(l,"agendar")===null`, sin datos personales. Código `secuencia-escritura.ts:482-488` (`firmarToken(lead.id,"saas",secreto)` en el servidor) |
| RF-54 · C6 | OK | `grep -nE "node:crypto|@/lib/email/token|N8N_HMAC_SECRET|process\.env\.N8N" src/lib/enlaces-saas.ts src/lib/ofertas/escritura.ts src/lib/escritura-gracias.ts` → sin salida, exit 1. `integracion-escritura.test.ts:412` «C5 · ninguna pieza del navegador…» en verde y sin cambios en el diff |
| RF-54 · C7 | OK | `integracion-escritura.test.ts:783` «C15 · los tres botones de prueba gratis…» existe, sin cambios (`git diff origin/dev...HEAD -- src/lib/integracion-escritura.test.ts` vacío) y en verde |
| RF-54 · C8 | OK | `enlaces-saas.test.ts:82`: `descarteEscritura("no_es_momento", …)` → `…/crear-cuenta?origen=embudo&utm_source=sitio_web&utm_medium=referral&utm_content=escritura-descarte` con y sin `/` final, sin `l`; textos de `descarte.noEsMomento`; `no_es_para_ti` → `/escritura/videos`; `flujoDe("escritura")` sin variable → `https://juridico.iapro.cl/…`. Código `src/lib/ofertas/escritura.ts:50-51` |
| RF-54 · C9 | OK | `enlaces-saas.test.ts:98`: `armarGracias` → `{ texto: "Probar gratis 14 días mientras esperas", href: …utm_content=escritura-gracias }` sin `l`; `saasUrl` vacío → `null`. Código `src/lib/escritura-gracias.ts:11-12,46` (sin `process.env`) |
| RF-55 · C1 | OK | `src/lib/conversion.test.ts:162`: 503, fetch no llamado, log `conversion_sin_config` con `falta: "CONVERSION_HMAC_SECRET"`. Código `conversion.ts:219-222` |
| RF-55 · C2 | OK | `conversion.test.ts:173`: sin firma, con otro secreto y cuerpo alterado → 401, fetch no llamado. `verificarFirma` sobre el cuerpo crudo antes de parsear (`conversion.ts:223-230`) |
| RF-55 · C3 | OK | `conversion.test.ts:187`: 290 s → 200, 301 s → 401 sin fetch; `TOLERANCIA_CONVERSION_S === 300` (`conversion.ts:73`) |
| RF-55 · C4 | OK | `src/lib/firma.test.ts:16`: 179 s true, 181 s false, 299 s con `toleranciaS: 300` true; `TOLERANCIA_FIRMA_S === 180`. Código `src/lib/firma.ts:35-45` |
| RF-55 · C5 | OK | `conversion.test.ts:201`: `supabase: null` → 503, sin fetch, log `falta: "supabase"` |
| RF-55 · C6 | OK | `conversion.test.ts:210`: `"no es json"` → 400 sin fetch |
| RF-55 · C7 | OK | `conversion.test.ts:218`: evento desconocido, `saas: diagnostico`, `saas: otro`, sin email → 200 sin fetch, log `conversion_ignorada` sin ningún valor del cuerpo (`conversion.ts:246-251` solo nombres de campos) |
| RF-55 · C8 | OK | `conversion.test.ts:238`: fila previa en `conversiones` → 200 y cero escrituras; la búsqueda lleva `saas=eq.escritura`, `evento=eq.cuenta_creada`, `id_externo=eq.cuenta-prueba-1` |
| RF-55 · C9 | OK | `conversion.test.ts:251`: sin `rpc/lead_por_email`, GET a `leads?id=eq.L` con `crm_negocio_id`, PATCH a `…&or=(etapa_venta.is.null,etapa_venta.in.(lead,calificado,demo_agendada,demo_hecha))` con `etapa_venta: "prueba"`; ningún PATCH con `oferta`, `consentimiento_marketing` ni `privacidad_aceptada_en` |
| RF-55 · C10 | OK | `conversion.test.ts:274`: token `agendar`, token con otro secreto y `secretoToken` ausente → POST `rpc/lead_por_email` `{ p_email }`, luego GET por id con `crm_negocio_id`; ninguna URL con `cliente.prueba` ni `%40` |
| RF-55 · C11 | OK | `conversion.test.ts:306`: PATCH `…in.(…,prueba))` con `cliente`; PATCH con `saas_plan: "mensual"` |
| RF-55 · C12 | OK | `conversion.test.ts:322`: `saas_plan: "anual"`, sin PATCH de etapa, sin POST a `salidas` |
| RF-55 · C13 | OK | `conversion.test.ts:336`: PATCH `…&etapa_venta=not.eq.perdido` con `perdido`; ningún PATCH con `correo_estado` |
| RF-55 · C14 | OK | `conversion.test.ts:347`: lead `cliente` + `cuenta_creada` → sin PATCH de etapa, sin salidas, sí POST a `conversiones` |
| RF-55 · C15 | OK | `conversion.test.ts:358`: exactamente un POST a `salidas?on_conflict=clave` con `ignore-duplicates` y cuerpo `{ destino: crm, tipo: mover_negocio, clave: mover_negocio:<L>:<etapa>, carga: { etapa }, lead_id }` para `prueba` y `perdido`; ninguno `negocio` |
| RF-55 · C16 | OK | `conversion.test.ts:380`: sin negocio, `cuenta_creada`/`plan_contratado` → salida `negocio:<L>` con carga `{ etapa }`; `cuenta_cancelada` → PATCH `perdido` y cero salidas (`conversion.ts:193-207`). **Respuesta RF-55 · P2** cumplida |
| RF-55 · C17 | OK | `conversion.test.ts:408`: PATCH a `…&correo_secuencia=eq.se&correo_estado=eq.activo` con cuerpo exacto `{ correo_estado: "convertido" }` en C9 y C11; ausente en C13 (`conversion.ts:374-377`). **Respuesta RF-55 · P1** cumplida |
| RF-55 · C18 | OK | `conversion.test.ts:424`: última llamada = POST `conversiones?on_conflict=saas,evento,id_externo`, Prefer con `ignore-duplicates` y sin `merge-duplicates`, cuerpo exacto |
| RF-55 · C19 | OK | `conversion.test.ts:443`: POST `leads` con `return=representation` y `email`, `oferta: escritura`, `consentimiento_marketing: false`, `privacidad_aceptada_en`, `etapa_venta` (`prueba` / `perdido`); salida `negocio:<L>` solo en el primero; termina con `conversiones`. **Respuesta RF-55 · P2** cumplida |
| RF-55 · C20 | OK | `conversion.test.ts:480`: 422, única escritura la búsqueda por email, log `conversion_sin_privacidad` sin el email. **Respuesta RF-55 · P3** cumplida |
| RF-55 · C21 | OK | `conversion.test.ts:491` + barrido `afterEach` (líneas 139-144) sobre todos los loggers: ningún log con el email, los tokens, los secretos ni la clave de Supabase |
| RF-55 · C22 | OK | `conversion.test.ts:561`: sin `/rest/v1/lead_eventos`, sin `upsert_contacto`; `route.ts` contiene `request.text()`, `x-iapro-firma`, `CONVERSION_HMAC_SECRET`, `N8N_HMAC_SECRET`, `leerConfigSupabase` y no `export const runtime` (`src/app/api/conversion/route.ts:18-27`). Además `grep -rn "NEXT_PUBLIC_CONVERSION" src` → vacío, exit 1 |
| RF-55 · C23 | OK | `secuencia-escritura.test.ts:613` «RF-55 · C23»: `salidaSe("convertido")` → `{ cuerpo: { correo_estado: "convertido" }, soloActivo: true }`; `baja` y `apertura` como la spec (`secuencia-escritura.ts:433`) |
| RN-21 · C1 | OK | `enlaces-saas.test.ts:117` «RN-21 · C1 · nunca el email»: claves ⊆ {origen, l, utm_*}; sin `@`/`%40`; ningún valor salvo `l` con `ana|Ana|Prueba|911111111`; `l` con forma `<uuid>.<base64url>`; gracias y anónimo sin `l` |
| RN-21 · C2 | OK | `grep -r "mercadopago\|tarjeta\|password" src/lib/enlaces-saas.ts src/lib/conversion.ts` → vacío, exit 1 (también con `-i`); `conversion.test.ts:607` lo repite sin distinguir mayúsculas y exige que los dos archivos existan |
| RN-21 · C3 | OK | `conversion.test.ts:615`: mismo `status` con y sin `password`/`tarjeta`/`cvv`; nada de eso en URL, cuerpos ni logs; el POST a `conversiones` solo con `saas`, `evento`, `id_externo`, `email`, `plan` (`conversion.ts:385`) |
| RN-21 · C4 | OK | `conversion.test.ts:643`: todas las llamadas a `https://supabase.ejemplo.cl/`; ningún host `mercadopago`; `publico.saasEscrituraUrl` es `juridico.iapro.cl` |
| RN-21 · C5 | OK | `conversion.test.ts:663`: la respuesta es `{ ok: true }`; sin nombre, empresa, teléfono ni email del lead (`conversion.ts:144`) |
| RN-21 · C6 | OK | `conversion.test.ts:673`: sin secreto → 503, fetch no llamado, logs sin email, contraseña, tarjeta ni `idExterno`. **Respuesta RN-21 · P2** cumplida |
| RN-21 · C7 | OK | `git diff --name-only origin/dev...HEAD -- 'docs/_md' 'docs/brain/spec-mapa.md' ':(exclude).fabrica'` → vacío. **Respuesta RN-21 · P1** cumplida |
| INT-1 · C1 | OK | `src/lib/integracion-conversion.test.ts:577`: URL exacta del correo `se-e4`, clic → `interes: caliente`, `correo_clics: 1`; conversión 200 sin `rpc/lead_por_email`; lead en `prueba` y `convertido` |
| INT-1 · C2 | OK | `integracion-conversion.test.ts:596`: `demo_hecha → prueba → cliente → perdido`, `saas_plan: mensual`, `convertido`, `correo_paso: 4`; 4 `lead_eventos`, 3 `conversiones`, claves exactas, `moverNegocio` 3 veces en orden, `crearNegocio` nunca; repetido sin POST/PATCH; pasada del 30 sin correo; hosts prohibidos nunca pedidos |
| INT-1 · C3 | OK | `integracion-conversion.test.ts:652`: tres botones exactos sin `l`; (i) por email → `prueba` + `mover_negocio`; (ii) alta con `oferta`, `consentimiento_marketing: false`, `privacidad_aceptada_en`, `prueba`, salida `negocio:<NUEVO>` → `hecha`, `crm_negocio_id: 9001`; (iii) 422 y tablas vacías |
| INT-1 · C4 | OK | `integracion-conversion.test.ts:717`: (a)(b) 401 sin Supabase; (c) 200 s vale solo en `/api/conversion`; (d) 503 sin secreto; (e) `leadDelToken(l)` → `{ ok: false }`; (f) baja con token `saas` no deja PATCH |
| INT-1 · C5 | OK | `integracion-conversion.test.ts:763`: `mensajeBrevoSalida` con `subject`, `tags`, `List-Unsubscribe(-Post)`, URL en texto y html, `t` de baja ≠ `l`, sin datos personales; los 4 avisos solo encolan `crm` |
| INT-1 · C6 | OK | `integracion-conversion.test.ts:804`: 500×2 en `conversiones` → 502 y reintento 200 con una sola fila, un `lead_eventos` `prueba` y una salida; CRM caído → `pendiente`/`intentos: 1` y luego `hecha`; logs sin email, nombre, `l` ni secretos |
| INT-1 · C7 | OK | `integracion-conversion.test.ts:844`: `se-e3` → `terminado`/paso 3; conversión por token sin `rpc`; sigue `terminado`; salida `negocio:<LEAD7>` → `crearNegocio` una vez con etapa `prueba`, `hecha`, `id_externo: 9001`; pasada del 30 sin correo |
| INT-1 · C8 | OK | (1) `TZ=UTC pnpm vitest run <los 19 archivos/carpetas de la spec>` → `Test Files 20 passed (20) · Tests 310 passed (310)`; (2) `git diff origin/dev...HEAD -- <4 redes> ':(exclude).fabrica'` → vacío; (3) `git diff --name-only origin/dev...HEAD -- 'docs/_md' 'docs/brain/spec-mapa.md' 'content/legal' ':(exclude).fabrica'` → vacío |

## Clases de integración (medidas en el diff completo)

| Clase | Cn | Veredicto | Evidencia |
|---|---|---|---|
| navegación | INT-1 · C1 (S1: sin pantallas nuevas) | OK | La tanda no crea pantallas: `pnpm build` lista `ƒ /api/conversion` y las `○ /escritura*` ya existentes. Los dos botones que cambian destino (gracias, descarte) van al SaaS externo; `no_es_para_ti` sigue a `/escritura/videos`, que existe en el build. El salto correo → SaaS → webhook está probado en C1 |
| permisos | INT-1 · C4 (S2: sin sesión ni roles) | OK | `route.ts` verifica la firma sobre `request.text()` antes de leer el cuerpo (`conversion.ts:218-230`), 503 sin secreto, 401 sin firma; la tolerancia de 300 s no se filtra a `/api/salidas/pendientes` (C4 c); el token `saas` no abre agenda ni baja (C4 e, f) |
| estados | INT-1 · C2, C3, C7 | OK | Cada transición pasa por `etapaAAplicar(actual, nueva, "conversion")` y `filtroEtapaAplicable` en el servidor (`conversion.ts:336-356`, `src/lib/etapas.ts`); recorrido punta a punta `demo_hecha → prueba → cliente → perdido` con `lead_eventos` y `conversiones` exactos |
| documentos | INT-1 · C5 | OK | El correo `se-e4` se arma en la app y se pasa por `mensajeBrevoSalida` de `n8n/codigo/salidas.mjs` con datos inventados; `fetch` simulado y `HOSTS_PROHIBIDOS` (`juridico.iapro.cl`, `mercadopago`, `api.hubapi.com`, `api.brevo.com`, `graph.facebook.com`) nunca pedidos (`integracion-conversion.test.ts:352,361`) |

## Alcance

`node scripts/fabrica/alcance.mjs verificar 125` (salida copiada):

```
CE1 OK · 77 archivos, todos en la spec o en .fabrica/tareas/125/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```

`git diff --stat origin/dev...HEAD -- . ':(exclude).fabrica'` → 15 archivos, 2232 inserciones, 37 borrados. Cada uno frente a la unión de las tablas §4:

| Archivo | Spec que lo nombra | Dentro |
|---|---|---|
| `src/app/api/conversion/route.ts` | RF-55 (crear) · RN-21 | sí |
| `src/lib/conversion.ts` · `src/lib/conversion.test.ts` | RF-55 · RN-21 | sí |
| `src/lib/firma.ts` · `src/lib/firma.test.ts` | RF-55 | sí |
| `src/lib/correos/secuencia-escritura.ts` · `.test.ts` | RF-54 · RF-55 | sí |
| `src/lib/email/token.ts` | RF-54 | sí |
| `src/lib/enlaces-saas.ts` · `src/lib/enlaces-saas.test.ts` | RF-54 · RN-21 | sí |
| `src/lib/escritura-gracias.ts` · `src/lib/escritura.test.ts` | RF-54 | sí |
| `src/lib/ofertas/escritura.ts` · `src/lib/ofertas/escritura.test.ts` | RF-54 | sí |
| `src/lib/integracion-conversion.test.ts` | INT-1 (crear) | sí |

Nada fuera de alcance. El aviso de CE3 (`revisor-ux.md`, 61 líneas) es de `.claude/`, que el diff no toca: preexistente en `dev`.

## Reglas duras

- Intocables (R4): `docs/_md/**`, `docs/brain/spec-mapa.md`, `content/legal/**`, `docs/decisiones-equipo.md`, `CLAUDE.md`, `supabase/migrations/**`, `n8n/**`, `.github/**`, `.claude/**`, `package.json`, `pnpm-lock.yaml`, `next.config.ts`, `factory.config.json` → `git diff --name-only` vacío para todos.
- Secretos: `CONVERSION_HMAC_SECRET` y `N8N_HMAC_SECRET` solo en `route.ts` (servidor); `grep -rn NEXT_PUBLIC_CONVERSION src` vacío; en los tests los secretos salen de `randomBytes` (`conversion.test.ts:19-21`, `firma.test.ts:6`, `enlaces-saas.test.ts:11`, `integracion-conversion.test.ts:24-26`). CE2 OK.
- Navegador vs servidor: `enlaces-saas.ts`, `ofertas/escritura.ts`, `escritura-gracias.ts` sin `node:crypto`, sin `@/lib/email/token`, sin `N8N_HMAC_SECRET` (grep RF-54 · C6). Ningún `*.tsx` importa `@/lib/conversion`; los dos `*.tsx` que importan `@/lib/supabase` o `@/lib/email/token` (`src/app/agendar/page.tsx`, `src/app/email/baja/page.tsx`) son páginas de servidor preexistentes, fuera del diff.
- Webhook (skill `plataforma-automatizacion`): firma HMAC sobre el cuerpo crudo antes de parsear, comparación en tiempo constante (`verificarFirma`), zod después, campos desconocidos descartados (`z.object` sin passthrough), 200 ante cuerpo desconocido, sin detalles internos en la respuesta.
- Datos (skill `plataforma-datos`): email solo en el cuerpo (`rpc/lead_por_email`, POST `leads`, POST `conversiones`), nunca en URL ni en log; Supabase primero y sin llamada directa a HubSpot (el negocio va por `salidas`); las columnas que escribe el alta existen en migraciones ya aplicadas (`privacidad_aceptada_en` en `20261128200000_leads.sql:21`; `oferta`, `etapa_venta`, `saas_plan` en `20261214120000_embudo_escritura.sql:7-21`); todas las `not null` de `leads` tienen default salvo `email`, que se manda; `conversiones` con `unique (saas, evento, id_externo)` y `grant select, insert` a `service_role` (`:95-117`), coherente con `resolution=ignore-duplicates`.
- RN-05 / ley 21.719: sin `privacidadAceptadaEn` no se crea el lead (422); `consentimiento_marketing = false` en el alta.
- n8n no decide: `n8n/**` sin cambios; `src/lib/n8n-sin-negocio.test.ts` en verde dentro del comando de INT-1 · C8.
- Textos: no hay texto nuevo de interfaz; el botón de gracias sigue siendo `gracias.boton` de `src/content/escritura.ts`.

## Comandos que corrí

| Comando | Resultado |
|---|---|
| `pnpm install --frozen-lockfile` (solo si faltaba `node_modules`) | exit 0 |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0 · 23 avisos `no-unused-vars`, todos preexistentes en `origin/dev` (los dos en archivos del diff: `secuencia-escritura.test.ts:453 ENLACE_AGENDA` y `secuencia-escritura.ts:257 _ahora`, ya en `origin/dev:…` líneas 431 y 255) |
| `TZ=UTC pnpm test` | exit 0 · `Test Files 48 passed (48) · Tests 575 passed (575)` |
| `pnpm build` | exit 0 · `✓ Compiled successfully` · `ƒ /api/conversion` |
| `node scripts/fabrica/alcance.mjs verificar 125` | CE1–CE3 OK · CE4 no aplica · CUMPLE |
| `TZ=UTC pnpm vitest run …` (lista exacta de INT-1 · C8) | `20 passed · 310 passed` |
| greps y `git diff` de RF-54 · C6, RF-55 · C22, RN-21 · C2 y C7, INT-1 · C8 (2) y (3) | todos vacíos (exit 1 en los grep, exit 0 en los diff) |

## Observaciones (no cambian el veredicto)

1. **`src/lib/conversion.ts:339-346` (`reintentoSinNegocio`).** Para un lead existente cuya etapa **no** cambia, si ya está en la etapa del evento y no tiene `crm_negocio_id`, el código igual encola `negocio:<id>` (caso: el alta alcanzó a crearse y la cola falló, el SaaS reintenta). El §3 SÍ de RF-55 y su S9 dicen «negocio solo cuando la etapa se escribió»; este borde va un paso más allá del literal. Ningún Cn lo contradice (C12 y C14 siguen en verde: ahí la etapa del lead no es la del evento), es idempotente por clave, está probado («RF-55 · S5 · el reintento de un lead recién creado…», `conversion.test.ts:534`) y cumple la intención de la Respuesta RF-55 · P2 (quien paga aparece en el pipeline). Conviene que la fila de RF-51/RF-55 lo nombre cuando Sergio actualice la Spec (paso 1 de INT-1 §6).
2. Los pasos del responsable siguen siendo los de `01-spec-INT-1.md` §6: Estado de las filas en la Spec al publicar a `main`; párrafo de RF-60 en `content/legal/privacidad.md` **antes** de poner `CONVERSION_HMAC_SECRET` en Railway production (hasta entonces la ruta responde 503, comprobado en C4 d); issue del lado del SaaS (conservar `l`, mandar `privacidadAceptadaEn`, no reintentar ante 4xx).

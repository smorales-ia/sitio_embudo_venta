VEREDICTO: PASA

INTEGRACIÓN: PASA

# Auditoría ciega · tanda escritura-c (modo tanda) · 2026-12-22

Auditor ciego, etapa 8, una sola vez sobre toda la tanda. Leí solo las siete specs (`01-spec-RF-51.md`, `01-spec-RF-52.md`,
`01-spec-RN-18.md`, `01-spec-RF-53.md`, `01-spec-RN-20.md`, `01-spec-RN-19.md`, `01-spec-INT-1.md`), el diff completo contra
`origin/dev` (`git diff origin/dev...HEAD -- . ':(exclude).fabrica'`: 36 archivos, +5040/−98), el código en la cabeza de la
rama (`94ac7a2`) y las cuatro skills de proyecto. No leí informes de otros agentes ni `issue.md`.

## Comandos que corrí (cabeza de la tanda, nube)

| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar escritura-c` | `CE1 OK · 180 archivos, todos en la spec o en .fabrica/tareas/escritura-c/` · `CE2 OK · ninguna línea agregada calza con un patrón de secreto` · `CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)` · `Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)` · `Criterios estándar: CUMPLE` (CE4 no aplica: el diff no toca `plantillas/produccion/**`) |
| `TZ=UTC pnpm test` | `Test Files  43 passed (43)` · `Tests  501 passed (501)` · rc=0 |
| `pnpm typecheck` | `✓ Types generated successfully` · tsc sin errores · rc=0 |
| `pnpm lint` | `✖ 22 problems (0 errors, 22 warnings)` · rc=0 (3 warnings en archivos del diff, ver Observaciones) |
| `pnpm build` | `✓ Compiled successfully` · rutas `/api/crm/etapas`, `/agendar`, `/api/email/baja`, `/email/baja` en el mapa · rc=0 |
| `grep -n "request.text()\|x-iapro-firma\|N8N_HMAC_SECRET\|leerConfigSupabase\|crearProveedorCrm" src/app/api/crm/etapas/route.ts` (RF-52 · C14) | 5 patrones, líneas 10, 11, 14, 17, 18–20; `grep -c "export const runtime"` → `0` |
| `grep -n "lead_eventos\|encolarSalida" src/lib/crm-etapas.ts` (RF-52 · C10) | sin líneas (rc=1) |
| `git diff origin/dev...HEAD -- 'src/lib/email/secuencia.ts' 'src/content/email-s1.ts' ':(exclude).fabrica' \| grep -E '^-' \| grep -vE '^---'` (RF-53 · C16, RN-19 · C14, INT-1 · C9) | sin líneas eliminadas (rc=1); `email-s1.ts` solo suma 7 líneas de `export`; `secuencia.ts` no está en el diff |
| `git diff --name-only origin/dev...HEAD -- supabase/migrations ':(exclude).fabrica'` (RF-51 · C1) | solo `20261221120000_crm_negocio_id.sql` y `20261221120000_lead_correo_por_email.sql`; las anteriores intactas |
| `git diff --name-only origin/dev...HEAD -- docs/decisiones-equipo.md content/legal docs/_md` (R4) | vacío: Spec, decisiones y legales intactos |

Los comandos por subconjunto que nombran RN-18 · C11, RF-52 · C17 e INT-1 · C9 están contenidos en `pnpm test` (los 43
archivos pasan, incluidos `n8n-sin-negocio.test.ts`, `calendly-webhook.test.ts`, `integracion-cerebro.test.ts`,
`integracion-escritura.test.ts` e `integracion-seguimiento.test.ts`).

## Criterios · `<RF> · Cn → OK/FAIL → evidencia`

### RF-51 · negocio en «Demo agendada» y movimientos por la cola

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `supabase/migrations/20261221120000_crm_negocio_id.sql:8-9` (`alter table public.leads` / `add column if not exists crm_negocio_id text`), sin `drop`/`alter column`/`truncate`/`delete`; `migracion-crm-negocio.test.ts:20` en verde; migraciones anteriores fuera del diff |
| C2 | OK | `docs/brain/migraciones-aplicadas.md:16` fila `pendiente` · `—`; `migracion-crm-negocio.test.ts:56` |
| C3 | OK | `src/lib/salidas.ts:378` lectura `tipo=in.(upsert_contacto,negocio,mover_negocio)` con `crm_negocio_id` en `COLUMNAS_LEAD_CRM`; `:341` PATCH `leads?id=eq.<id>&crm_negocio_id=is.null`; `salidas.test.ts:353` |
| C4 | OK | `salidas.ts` `entregarNegocio`: `if (negocioId !== null) return { tipo: "hecha", idExterno: negocioId }` sin llamar al CRM; `salidas.test.ts:390` |
| C5 | OK | `salidas.ts` rama `mover_negocio` → `crm.moverNegocio(negocioId, etapa)`; `salidas.test.ts:406` |
| C6 | OK | `SIN_NEGOCIO = "El lead no tiene negocio en el CRM"` → `sumarFallo` con log `salida_fallida` solo con id/intentos/estado; `salidas.test.ts:419` |
| C7 | OK | `salidas.ts:675-693` `encolarMoverNegocio` clave `mover_negocio:<lead>:<etapa>` vía `encolarSalida` (`on_conflict=clave`, `ignore-duplicates`); `salidas.test.ts:436` |
| C8 | OK | `salidas.ts:681` `if (!ETIQUETA_ETAPA[entrada.etapa]) return { ok: true, status: 200, attempts: 0 }`; `salidas.test.ts:465` |
| C9 | OK | `src/lib/proveedores/hubspot-crm.ts:38,225` `associations[0].types[0] = { HUBSPOT_DEFINED, 3 }`, `to.id` del contacto leído por email; `hubspot-crm.test.ts:360` |
| C10 | OK | `hubspot-crm.ts:150,180` lanza `CrmSinPipeline` (`src/lib/proveedores/crm.ts:42`); `salidas.ts:409` log `crm_sin_pipeline` y `continue` sin PATCH; `hubspot-crm.test.ts:387,406` y `salidas.test.ts:478` |
| C11 | OK | `integracion-cerebro.test.ts:644` «C13 · una salida de negocio con el CRM sin pipeline espera pendiente» (dos pasadas, `crm_negocio_id` nulo, ≥2 logs `crm_sin_pipeline`) |

### RF-52 · `POST /api/crm/etapas`

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/crm-etapas.ts:110-118` 503 con `crm_etapas_sin_config` y `falta: N8N_HMAC_SECRET` o `supabase`; `crm-etapas.test.ts:110` |
| C2 | OK | `crm-etapas.ts:114` `verificarFirma` sobre el cuerpo crudo antes de parsear; `crm-etapas.test.ts:132` |
| C3 | OK | `JSON.parse` + `cuerpoSchema` (`z.union([{ desde? }, lista])`) → 400; `""` → `{}`; `crm-etapas.test.ts:148` |
| C4 | OK | `crm-etapas.ts:28` `VENTANA_PASADA_MS = 65 * 60 * 1000`; `crm-etapas.test.ts:162` |
| C5 | OK | `crm-etapas.ts:138` `crm_etapas_sin_crm` → 200 `{ ok, negocios: 0, aplicados: 0 }`; `crm-etapas.test.ts:174` |
| C6 | OK | `crm-etapas.ts:167` POST `rpc/lead_por_email` con `p_email` en el cuerpo; `:194` PATCH con `filtroEtapaAplicable` y `return=minimal`; `crm-etapas.test.ts:182` |
| C7 | OK | `etapaAAplicar(actual, etapa, "crm")` → `null` en retroceso → sin PATCH; `crm-etapas.test.ts:204` |
| C8 | OK | `etapas.ts` `perdido` con origen `crm`; filtro `etapa_venta=not.eq.perdido`; `crm-etapas.test.ts:219` |
| C9 | OK | `ETAPA_POR_ETIQUETA` desde `ETIQUETA_ETAPA` (sin `calificado`); log `crm_etapas_etiqueta_desconocida` (`:161`); `crm-etapas.test.ts:229` |
| C10 | OK | grep sin líneas (arriba); `crm-etapas.test.ts:260` |
| C11 | OK | `crm-etapas.ts:184` `crm_etapas_sin_lead` solo con `id_externo`; `crm-etapas.test.ts:274` |
| C12 | OK | `huboFallo` → 502 al final, los demás negocios se procesan; `crm-etapas.test.ts:284` |
| C13 | OK | `crm-etapas.ts:148` `crm_etapas_crm_fallido` sin el mensaje; `crm-etapas.test.ts:299` |
| C14 | OK | los dos comandos exactos (arriba) y `crm-etapas.test.ts:311` |
| C15 | OK | `n8n/workflows/pruebas/embudo-crm-etapas.json`: `name`, `hoursInterval: 1`, un solo `n8n-nodes-base.code`, `active: false`, sin `credentials`; bloque puro idéntico a `n8n/codigo/crm-etapas.mjs:6-13`; `crm-etapas-n8n.test.ts:39` |
| C16 | OK | `crm-etapas-n8n.test.ts:51`; el nodo usa `$env.APP_URL`, `$env.N8N_HMAC_SECRET`, `/api/crm/etapas`, `X-Iapro-Firma` |
| C17 | OK | `n8n-sin-negocio.test.ts:90-96` suma `embudo-crm-etapas.json`; archivo en verde dentro de `pnpm test` |

### RN-18 · orden de las etapas

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/etapas.ts:15-22` seis etapas, `satisfies readonly EtapaVenta[]`, importa `ETAPAS_VENTA`; `etapas.test.ts:27` |
| C2 | OK | `etapas.ts:41-49` `esAvance`; `etapas.test.ts:35` |
| C3 | OK | `etapas.ts:56-68` `etapaAAplicar`; `etapas.test.ts:52` |
| C4 | OK | `ORIGENES_CON_PERDIDO = ["crm", "conversion"]`; `etapas.test.ts:58` |
| C5 | OK | `if (actual === "perdido") return mandaSobrePerdido ? propuesta : null`; `etapas.test.ts:66` |
| C6 | OK | `if (actual === propuesta) return null`; `etapas.test.ts:72` |
| C7 | OK | `etapas.ts:74-76`; `etapas.test.ts:76` |
| C8 | OK | `etapas.ts:83-94` (`is.null` para `lead`, `not.eq.perdido`, `or=(…in.(anteriores))`); `etapas.test.ts:83` |
| C9 | OK | `esEtapa` guarda ambos argumentos, nunca lanza; `etapas.test.ts:97` |
| C10 | OK | `etapas.ts` sin `fetch(`/`process.env`/`lib/supabase`/`lib/hubspot`/`lib/salidas`/`lib/registroLead`; `calendly-webhook.ts:17-22` importa `@/lib/etapas`, ya sin `ETAPAS_ANTES_DE_LA_DEMO` ni los dos literales (`:280`, `:333` usan los ayudantes); `etapas.test.ts:105` |
| C11 | OK | los cinco archivos pasan dentro de `pnpm test` (43/43) |

### RF-53 · secuencia SE

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/correos/secuencia-escritura.ts:139-144` lectura con `oferta=eq.escritura` y `limit=50`; `:476` clave `secuencia:<id>:se-e1`; `secuencia-escritura.test.ts:122` |
| C2 | OK | `siguienteCorreoSe` (`:176-221`) excluye cada causa; `secuencia-escritura.test.ts:148` |
| C3 | OK | `encolarSalida` con `ignore-duplicates`; `marcaDelEnvio` (`:224-238`) deja `se`/1/`activo`/`correo_clics 0`/`interes frio`; fila `correo_eventos` `enviado`; `secuencia-escritura.test.ts:171` |
| C4 | OK | `ESPERA_DIAS_SE[2] = 3`; `secuencia-escritura.test.ts:200` |
| C5 | OK | `ESPERA_DIAS_SE[3] = 7`; `cierra = numero === 3` → `terminado`; `secuencia-escritura.test.ts:212` |
| C6 | OK | rama `demo_hecha` (`:192-200`) con `momentoDemoHecha` desde `lead_eventos`; `ESTADOS_FUERA` excluye baja/rebote/queja; `secuencia-escritura.test.ts:226` |
| C7 | OK | `ESPERA_DIAS_SE[5] = 7`; `ETAPAS_CONVERTIDAS` excluye `prueba`; `secuencia-escritura.test.ts:258` |
| C8 | OK | `MINIMO_ENTRE_CORREOS_MS = 2 días` (`esperoElMinimo`); `secuencia-escritura.test.ts:277` |
| C9 | OK | `:575` `if (!enHorarioHabil(ahora)) return`; `secuencia-escritura.test.ts:294` |
| C10 | OK | `src/content/email-escritura.ts:281,301,331,348,365` los cinco asuntos literales de §12.7; botones `:297,314/327,344,361,388`; pie `pieHtml`/`pieTexto` de la S1; sin «IA que redacta» ni proveedores; `secuencia-escritura.test.ts:305` |
| C11 | OK (con desvío, ver Observación 1) | `secuencia-escritura.ts:425` enlace `/agendar?t=<token>&utm_source=email&utm_medium=se&utm_campaign=secuencia-se&utm_content=se-e1`; pie `/email/baja?t=<token baja>`; `List-Unsubscribe-Post: One-Click`; `token.test.ts:32`; `secuencia-escritura.test.ts:337` |
| C12 | OK | `:428` `${SAAS_ESCRITURA_URL}/crear-cuenta?origen=embudo&<utm>` sin `l=`; `email-escritura.ts` `se-e2` genérico sin Valparaíso en el cuerpo; `secuencia-escritura.test.ts:374` |
| C13 | OK | `escapar` de la S1 en saludo y bloques; `secuencia-escritura.test.ts:410` |
| C14 | OK | `:493` log `secuencia_no_encolada` con `clave`, `lead_id`, `codigo`, `status`, y `return` antes del PATCH; `salidas.test.ts:599` |
| C15 | OK | `salidas.ts:545` `secuencia_sin_config` · `falta: sitio`, la ruta responde 200; `salidas.test.ts:616` |
| C16 | OK | comando sin líneas eliminadas (arriba); `src/lib/email/*.test.ts` en verde |

### RN-20 · medición por clic

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `secuencia-escritura.ts:611-626` `codigoSeDelEvento` (`tags` lista, `tag` texto o JSON); `secuencia-escritura.test.ts:474` |
| C2 | OK | `rutas.ts:406-421` → `medirEventoSe`; `secuencia-escritura.ts:733-770` fila `clic` + PATCH `correo_clics/correo_ultimo_clic/interes`; `rutas.test.ts:404` |
| C3 | OK | `interesTrasClic(1, false)` → `tibio`; `secuencia-escritura.test.ts:484` |
| C4 | OK | `interesTrasClic(2, …)` → `caliente`; `secuencia-escritura.test.ts:498` |
| C5 | OK | `clicQueCalienta` compara el origen con `SAAS_ESCRITURA_URL` (`:653-670`); `secuencia-escritura.test.ts:505` |
| C6 | OK | `clicNoCuenta` de la S1 reutilizado antes de escribir (`:728-731`); `secuencia-escritura.test.ts:516` |
| C7 | OK | `tipo !== "clic"` → solo la fila; `secuencia-escritura.test.ts:535` |
| C8 | OK | `tipoDelEvento` mapea `spam` → `queja`; `secuencia-escritura.test.ts:544` |
| C9 | OK | `interesDecaidoSe` reutiliza `interesDecaido` de la S1 (`:640-650`); `secuencia-escritura.test.ts:558` |
| C10 | OK | `guardarInteresDecaido` en la pasada (`:524-541`, llamado en `:590`); `secuencia-escritura.test.ts:565` |
| C11 | OK | sin código `se-e<n>` el camino de HubSpot sigue igual (`rutas.ts:425` en adelante); `rutas.test.ts:429` |
| C12 | OK | `HUBSPOT_TOKEN` se exige solo después del despacho SE (`rutas.ts:425`); `rutas.test.ts:447` |
| C13 | OK | `rutas.ts:408` `sinConfig(ruta, logger, "supabase")` → 503; `rutas.test.ts:456` |
| C14 | OK | `supabaseNoDisponible` (`rutas.ts:75-85`) con `status` e `intentos`; `rutas.test.ts:467` |
| C15 | OK | `medicion_se_sin_lead` solo con `codigo` (`secuencia-escritura.ts:722`); `rutas.test.ts:482` |
| C16 | OK | `secuencia-escritura.ts:708-712` POST `rpc/lead_correo_por_email` `{ p_email }`; `rutas.test.ts:492` |
| C17 | OK | `supabase/migrations/20261221120000_lead_correo_por_email.sql`: `create or replace function … (p_email text)`, `set search_path = ''`, `lower(`, `revoke … from public, anon, authenticated`, `grant … to service_role`; sin `security definer`/`create policy`/`insert into`/`update public.`/`delete from`/`drop `/`alter table`; registro `:17` `pendiente`; `migracion-lead-correo.test.ts:19` |

### RN-19 · salida de la secuencia y baja global

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `ESTADOS_FUERA` + `transicionSe` solo para `activo` (`:54,255-264`); `secuencia-escritura.test.ts:591` |
| C2 | OK | `:206` `if (lead.correo_secuencia && lead.correo_secuencia !== "se") return null`; `secuencia-escritura.test.ts:613` |
| C3 | OK | `aplicarTransicion` PATCH `…&correo_secuencia=eq.se&correo_estado=eq.activo` con `{ correo_estado: "agendo", correo_agendo_desde }` (`:548-566`), aplicado antes de elegir correo (`:588`); `secuencia-escritura.test.ts:624` |
| C4 | OK | `ETAPAS_CONVERTIDAS` → `{ correo_estado: "convertido" }`; `secuencia-escritura.test.ts:638` |
| C5 | OK | `rutas.ts:472-483` → `bajaSeDelLead` (`secuencia-escritura.ts:351-364`): PATCH sin condición `{ baja, consentimiento_marketing: false }` + fila `correo_eventos` `baja`; 303 lo da la ruta; `rutas.test.ts:604` |
| C6 | OK | `esContactoHubspot(id)` deja el camino numérico intacto; `rutas.test.ts:652` |
| C7 | OK | `rutas.ts:541` lectura `select=nombre,email,oferta`; `src/app/agendar/page.tsx:36,51` pasa `supabase` y `oferta`; `AgendaCorreo.tsx:33-34,44` `agendaDeOferta`/`rutaGracias`; `rutas.test.ts:663,694` |
| C8 | OK (con desvío, ver Observación 2) | `medirEventoSe` → fila `rebote` + `aplicarSalidaSe` con condición `activo` (`:745-755`, `:331`); email en el cuerpo del RPC; `rutas.test.ts:736` |
| C9 | OK | `salidaSe("queja")` → `{ queja, consentimiento_marketing: false }` sin condición; `rutas.test.ts:754` |
| C10 | OK | `unsubscribed` → `baja`; `s1-e3` sigue a HubSpot; `rutas.test.ts:770` |
| C11 | OK | `secuencia-escritura.ts` no importa HubSpot ni encola `crm`; `rutas.test.ts:804` |
| C12 | OK | `rutas.ts:473` `sinConfig(ruta, logger, "SUPABASE_URL o SUPABASE_SECRET_KEY")`; `rutas.test.ts:819` |
| C13 | OK | `rutas.ts:132-160` una lectura `leads?oferta=eq.escritura&select=email`, log `email_sin_supabase`; `rutas.test.ts:854` |
| C14 | OK | comando sin líneas eliminadas (arriba); `src/lib/email` en verde |

### INT-1 · integración

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/integracion-seguimiento.test.ts:533` |
| C2 | OK | `integracion-seguimiento.test.ts:581` |
| C3 | OK | `integracion-seguimiento.test.ts:608` |
| C4 | OK | `integracion-seguimiento.test.ts:646` |
| C5 | OK | `integracion-seguimiento.test.ts:680` |
| C6 | OK | `integracion-seguimiento.test.ts:723` |
| C7 | OK | `integracion-seguimiento.test.ts:778` |
| C8 | OK | `integracion-seguimiento.test.ts:835` |
| C9 | OK | `pnpm test` 43/43 (incluye todos los archivos del comando) y el diff sin líneas eliminadas en `secuencia.ts` ni `email-s1.ts` |

## Clases de integración · `clase → Cn → OK/FAIL → evidencia` (medidas por mí en el diff completo)

| Clase | Cn de la spec | Veredicto | Evidencia propia |
|---|---|---|---|
| navegación | INT-1 · C5 | OK | Enlaces que la tanda emite: `/agendar?t=` → `src/app/agendar/page.tsx`; `/email/baja?t=` → `src/app/email/baja/page.tsx`; `/legal/privacidad` → `src/app/legal/privacidad/page.tsx`; `/escritura/gracias` (destino de `rutaGracias("escritura")`) → `src/app/escritura/gracias/page.tsx`; `/empezar` (botón de «Este enlace ya no sirve») existe. El SaaS es externo (`SAAS_ESCRITURA_URL`). No hay pantalla nueva sin entrada. |
| permisos | INT-1 · C6 | OK | Sin sesión ni roles (skill `stack-app`). El Route Handler nuevo `/api/crm/etapas` verifica `X-Iapro-Firma` sobre el cuerpo crudo antes de parsear (`crm-etapas.ts:114`, `route.ts:14-17`) y responde 503 sin secreto; `/api/email/baja` separa el uso del token (`leerToken(…, "baja")`); `/api/email/brevo` conserva su Bearer; `/agendar` solo acepta el uso `agendar`. |
| estados | INT-1 · C1, C2, C7 | OK | Toda transición de `etapa_venta` pasa por `src/lib/etapas.ts` en el servidor (`calendly-webhook.ts:276-280,331-333`, `crm-etapas.ts:191-194`) y repite la condición en el filtro del PATCH; el estado de SE lo deciden `transicionSe`/`salidaSe`/`siguienteCorreoSe` en el servidor; recorrido de punta a punta en `integracion-seguimiento.test.ts` C1, C2 y C7. |
| documentos | INT-1 · C3, C4 | OK | Los cinco correos se arman con textos de `src/content/email-escritura.ts` y se prueban con `fetch` simulado y `mensajeBrevoSalida` del bloque puro; la app no llama a Brevo (`n8n-sin-negocio.test.ts` C9 en verde); ninguna URL del correo lleva email ni nombre (`secuencia-escritura.test.ts:365-371`). |

Las cuatro clases tienen al menos un Cn marcado `**Integración:**` en `01-spec-INT-1.md`.

## Alcance (archivo del diff → dentro / fuera)

Los 36 archivos del diff están en la unión de las tablas §4 de las siete specs (CE1 lo confirma). Por spec:
RF-51 → `supabase/migrations/20261221120000_crm_negocio_id.sql`, `src/lib/migracion-crm-negocio.test.ts`,
`docs/brain/migraciones-aplicadas.md`, `src/lib/salidas.ts`, `src/lib/salidas.test.ts`, `src/lib/proveedores/crm.ts`,
`src/lib/proveedores/hubspot-crm.ts`, `src/lib/proveedores/hubspot-crm.test.ts`, `src/lib/integracion-cerebro.test.ts` ·
RF-52 → `src/lib/crm-etapas.ts`, `src/lib/crm-etapas.test.ts`, `src/app/api/crm/etapas/route.ts`,
`n8n/workflows/pruebas/embudo-crm-etapas.json`, `n8n/codigo/crm-etapas.mjs`, `n8n/codigo/crm-etapas.d.mts`,
`src/lib/crm-etapas-n8n.test.ts`, `src/lib/n8n-sin-negocio.test.ts` · RN-18 → `src/lib/etapas.ts`, `src/lib/etapas.test.ts`,
`src/lib/calendly-webhook.ts` · RF-53 → `src/lib/correos/secuencia-escritura.ts`, `src/lib/correos/secuencia-escritura.test.ts`,
`src/content/email-escritura.ts`, `src/content/email-s1.ts`, `src/lib/email/token.ts`, `src/lib/email/token.test.ts`,
`src/app/api/salidas/pendientes/route.ts` · RN-20 → `src/lib/email/rutas.ts`, `src/lib/email/rutas.test.ts`,
`src/app/api/email/brevo/route.ts`, `supabase/migrations/20261221120000_lead_correo_por_email.sql`,
`src/lib/migracion-lead-correo.test.ts` · RN-19 → `src/app/api/email/baja/route.ts`, `src/app/agendar/page.tsx`,
`src/components/funnel/AgendaCorreo.tsx` · INT-1 → `src/lib/integracion-seguimiento.test.ts`. Fuera de alcance: ninguno.

## Reglas duras (parte «auditor» de las skills de proyecto)

- `docs/decisiones-equipo.md`, `content/legal/**` y la Spec (`docs/_md/**`) intactos (comando arriba).
- Textos literales desde `src/content/` (`email-escritura.ts`; la agenda toma títulos de `agendaDeOferta` → contenido);
  tuteo, sin exclamaciones ni jerga técnica en los cinco correos; «La IA no redacta» cumple el posicionamiento de §6.1.
- Sin propiedades nuevas en HubSpot (D3): el adaptador solo crea el negocio y lo asocia (`hubspot-crm.test.ts` «RF-51 · C9»
  afirma que nada va a `/crm/v3/properties`). Escrituras al CRM solo por `hubspot.ts`/`proveedores/hubspot-crm.ts`.
- Secretos: CE2 OK; ningún `NEXT_PUBLIC_` nuevo con un secreto (`NEXT_PUBLIC_CALENDLY_URL_ESCRITURA` es público y ya
  existía en `ScheduleStep.tsx`); los logs nuevos llevan evento, ruta, ids y `status`, nunca email, nombre ni token
  (verificado en `crm-etapas.ts`, `secuencia-escritura.ts`, `rutas.ts`).
- Componente `"use client"` (`AgendaCorreo.tsx`) no importa `hubspot.ts`, `supabase.ts` ni `registroLead.ts`;
  `leerConfigSupabase` se lee en el Server Component `agendar/page.tsx`.
- n8n no decide ni habla con el CRM: `embudo-crm-etapas.json` solo firma y llama a la ruta; guardia RN-15 en verde.
- Migraciones: solo agregan (`add column if not exists`, `create or replace function` de solo lectura con `revoke`/`grant`),
  RLS sin políticas nuevas, ambas anotadas `pendiente` en el registro (RO-02).
- Webhooks: `/api/crm/etapas` verifica firma sobre el cuerpo crudo antes de leerlo; `/api/email/brevo` sigue con su Bearer.

## Observaciones (no cambian el veredicto; cada una comprobable)

1. **RF-53 · C11 (desvío literal, decisión correcta):** el criterio dice que la cabecera `List-Unsubscribe` trae
   `https://ejemplo.cl/email/baja?t=…`; el código pone `…/api/email/baja?t=…` (`secuencia-escritura.ts:420,438`) y el test
   lo afirma a propósito (`secuencia-escritura.test.ts:353-357`). Es lo que ya hace la S1 (`src/lib/email/rutas.ts:204`,
   `RUTA_BAJA`) y lo que exige RFC 8058 (el lector hace POST, y la página `/email/baja` no acepta POST). El pie sí lleva
   `/email/baja?t=`. La spec debió citar `RUTA_BAJA` para la cabecera.
2. **RN-19 · C8 (desvío literal, sin efecto):** el criterio nombra `rpc/lead_por_email`; el código resuelve todos los
   eventos SE con `rpc/lead_correo_por_email` (`secuencia-escritura.ts:708`). Misma semántica (email en el cuerpo, nunca en
   la URL) y un solo camino por evento, que es lo que INT-1 S2 pide; el test afirma `p_email` en el cuerpo y la URL sin email.
3. **Dos migraciones con la misma marca de tiempo** `20261221120000_` (nombres fijados por las specs RF-51 §4 y RN-20 §4).
   Aplicadas a mano (RO-02) no chocan; con la CLI de Supabase (`supabase db push`) dos archivos con la misma versión
   colisionan en `schema_migrations`. Pendiente para el PR: el responsable aplica las dos a mano o renombra una antes de
   promover.
4. **`se-e2` genérico:** el asunto literal de §12.7 («Lo que cambió en un estudio de Valparaíso») nombra Valparaíso aunque el
   cuerpo sea el genérico (`casoConfirmado: false`). Es lo que el diseño fija; el test lo documenta
   (`secuencia-escritura.test.ts:406-407`). Decisión de producto de Sergio (P3 de RF-53), no de la fábrica.
5. **Lint:** 0 errores, 22 warnings; 3 en archivos del diff: `secuencia-escritura.ts:255` `_ahora` sin uso,
   `secuencia-escritura.test.ts:431` `ENLACE_AGENDA` sin uso, `crm-etapas.test.ts:47` `_desde` sin uso. Deuda baja.
6. **`brain:check`** imprime `[tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)` como aviso (CE3 queda OK);
   `.claude/` no está en el diff: viene de `dev`.
7. **`crearNegocio` lee el contacto con `leerContactoPorEmail`** (`hubspot.ts:216-222`), que pone el email en la ruta de la
   URL de HubSpot. Es código que ya existía en `dev` (lo usa `upsertContacto` y `rutas.ts`); la regla «el email nunca en la
   URL» de la skill `plataforma-datos` está escrita para Supabase. No es un hallazgo de esta tanda; vale aclararlo en la skill.
8. **`calendly-webhook.ts:331`** llama `etapaTrasCancelarDemo(ETAPA_DEMO)` con una constante (siempre `calificado`): uso
   decorativo; el comportamiento lo protege el filtro `filtroEtapaExacta("demo_agendada")`. Baja.
9. **Pendientes del responsable que las specs ya nombran:** aplicar las dos migraciones en el Supabase **iapro ·
   PRODUCCIÓN** y marcarlas `aplicada` antes de `dev` → `main` (RO-02); crear el pipeline «Escritura en un clic» con sus
   seis etapas en HubSpot; importar y activar `embudo-crm-etapas` en el n8n **iapro · PRODUCCIÓN** con `APP_URL` y
   `N8N_HMAC_SECRET`. Hasta entonces las salidas `negocio` esperan `pendiente` (S2 de RF-51) sin gastar intentos.

VEREDICTO: PASA

# Auditoría ciega · tarea 9 · vuelta 1

- **Commit auditado:** `c41ff04a1ffd5a1397f5edc8be886f957197a34c` (rama `fabrica/9-recordatorios-cita-webhook-calendly`)
- **Diff medido:** `git fetch origin dev` + `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` → 13 archivos, 1567 líneas agregadas, 14 borradas.
- **Lo que leí:** `01-spec.md` de la tarea, `.claude/skills/fabrica/referencia.md`, las 4 skills de proyecto, la Spec por el mapa (§2.4 líneas 107–131, §2.1.1 líneas 70–93, RNF-02 línea 145), `docs/brain/INDICE.md`, el código del diff y lo preexistente que reutiliza (`src/lib/hubspot.ts`, `src/lib/lead.ts`, `tsconfig.json`, `eslint.config.mjs`, `vitest.config.mts`, `factory.config.json`). No leí informes 00, 02–07, `estado.json`, `issue.md`, `contexto.md` ni capturas ajenas.

## Criterios estándar (salida literal de `node scripts/fabrica/alcance.mjs verificar 9`)

```
CE1 OK · 38 archivos, todos en la spec o en .fabrica/tareas/9/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: CUMPLE
```

CE4 no aplica (el diff no toca `plantillas/produccion/**`). El aviso `[tamano]` de CE3 es preexistente: `git show origin/dev:.claude/agents/revisor-ux.md | wc -l` → `61`; `.claude/**` no está en el diff.

## Criterios del cambio

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/calendly-webhook.ts:50-63` arma exactamente `email`, `iapro_cita_inicio`, `iapro_cita_estado: "agendada"`, `iapro_cita_reservada`, `iapro_cita_enlace`, `iapro_cita_reprogramar`, `iapro_recordatorio_24h: ""`, `iapro_recordatorio_1h: ""` (sin `firstname`/`lifecyclestage`/`iapro_paso_embudo`). Test «C1 · reserva» (`calendly-webhook.test.ts:72-93`) afirma URL batch upsert, POST, Bearer `pat-prueba` y `toEqual` de las 8 propiedades. `pnpm test` verde |
| C2 | OK | `firma.ts:35-57` compara con `timingSafeEqual`; test «C2 · firma inválida (401)» (`:95-103`): 401, `{ok:false}`, `fetch` sin llamadas |
| C3 | OK | `firma.ts:17-29` exige `t` y al menos un `v1`; `:45` rechaza `|ahora − t| > 180`. Test «C3» (`:105-120`) cubre `undefined`, `t=<t>` sin `v1`, y `t − 181` |
| C4 | OK | `calendly-webhook.ts:139` → `invitee.canceled` con `rescheduled: true` responde 200 sin `fetch`; `:133-136` → `invitee.created` hace el upsert con las marcas vacías. Test «C4 · reprogramación» (`:122-145`) prueba ambos órdenes, 1 solo upsert, `iapro_cita_inicio = 2026-12-03T14:00:00.000Z`, sin `cancelada` |
| C5 | OK | `calendly-webhook.ts:140` → upsert `{ email, iapro_cita_estado: "cancelada" }`. Test «C5 · cancelación» (`:147-157`) con `toEqual` exacto |
| C6 | OK | `:118-126` (JSON inválido → 400; sobre sin `event` → 400), `:132` (reserva sin `start_time` → 400), `:144` (otro evento → 200). Test «C6» (`:159-187`): los tres casos, ninguno llama a `fetch` |
| C7 | OK | `:71-82` sin token → log `cita_sin_hubspot` con `payload = buildUpsertBody(...)` y 202; `:92-101` fallo definitivo → log `cita_hubspot_fallida` con `status`, `intentos`, `payload` y 202. Test «C7» (`:189-215`): (a) 0 llamadas, (b) 3 llamadas, `status 500`, `intentos 3`, email y fecha en la línea |
| C8 | OK | `:109-112` sin secreto → `recordatorios_sin_config` con `ruta: "/api/calendly"` y 503. Test «C8» (`:217-228`) afirma además que el cuerpo no contiene `CALENDLY|SECRET|secreto` |
| C9 | OK | `recordatorios.ts:188-195` (`revisarEntrada`) → 503 + log con la ruta de cada lib (`RUTA_PENDIENTES`, `RUTA_ENVIADO`). Test «C9» (`recordatorios.test.ts:85-110`) para las dos libs, sin `fetch`, cuerpo sin `N8N|SECRET` |
| C10 | OK | mismo `verificarFirma` con cuerpo `""` en el GET (`:231`) y el cuerpo crudo en el POST (`:276`). Test «C10» (`:112-136`): otro secreto, sin encabezado, `t − 181`, en ambas libs, 401 sin `fetch` |
| C11 | OK | `hubspot.ts:179-213` (`buscarContactos`, POST a `HUBSPOT_SEARCH_URL`, `limit: 100`, `after` en la 2.ª página); `recordatorios.ts:239-252` filtros `EQ agendada` y `BETWEEN` `ahora`/`ahora+24h`; `PROPIEDADES_CITA` (`:36-46`) sin `iapro_consentimiento_marketing`. Yo medí: `node -e 'Date.parse("2026-12-01T16:00:00Z")'` → `1796140800000 1796227200000`. Test «C11» (`:138-179`) |
| C12 | OK | `calcularPendientes` (`recordatorios.ts:63-93`): 1 h si `0 < falta ≤ 60 min` sin marca; 24 h si `3 h < falta ≤ 24 h`, `inicio − reservada ≥ 26 h` y sin marca. Recorrí a mano los 7 casos (a→24h, d y f→1h, b/c/e/g nada). Test «C12» (`:181-190`) |
| C13 | OK | `:82` y `:88` descartan si la marca tiene valor. Test «C13» (`:192-198`) con gemelo de presencia |
| C14 | OK | `:74` exige `iapro_cita_estado === "agendada"`. Test «C14» (`:200-205`) |
| C15 | OK | Test «C15» (`:207-212`) y `grep -c "iapro_consentimiento_marketing" src/lib/recordatorios.ts` → `0` |
| C16 | OK | `armarRecordatorio` (`:159-180`) + `recordatorio24h` (`src/content/recordatorios.ts:46-61`): asunto `Mañana es tu diagnóstico con iapro (${hora} hrs)`, saludo `Hola ${nombre}:` en la primera línea, día `es-CL` largo, enlace, frase literal de los 30 minutos y `¿No puedes? Elige otra hora aquí: <reprogramar>`. `isoChile` (`:118-128`) → `-03:00` en diciembre. Test «C16» (`:214-240`) |
| C17 | OK | `recordatorio1h` (`content/recordatorios.ts:64-73`): asunto literal, `Te esperamos a las ${hora} hrs`, enlace en línea propia (`bloqueEnlace`, `:27-30`). Test «C17» (`:242-259`) |
| C18 | OK | `partesChile` con `timeZone: America/Santiago` y `hourCycle: h23` (`:96-115`); el desfase se calcula de las partes, no de `TZ`. Test «C18» (`:261-287`) con `process.env.TZ = "UTC"`; además corrí `TZ=UTC pnpm test` → 91/91 |
| C19 | OK | `:233` sin token → `recordatorios_hubspot_fallido` (`motivo` sin email); `:253-258` fallo de búsqueda → mismo evento con `status`/`intentos`, 502. Test «C19» (`:289-313`) afirma `not.toContain("@")` en la línea de log |
| C20 | OK | `leerContactoPorEmail` (`hubspot.ts:222-237`, GET `…/contacts/<email>?idProperty=email&properties=…`); `recordatorios.ts:297-301` solo hace upsert si la marca está vacía, con `ahora.toISOString()`. Test «C20» (`:315-344`): (a) 1 lectura + 1 upsert exacto `{ email, iapro_recordatorio_24h: "2026-12-01T16:00:00.000Z" }`; (b) 0 upserts |
| C21 | OK | `enviadoSchema` (`:262-265`) `tipo ∈ {24h, 1h}` y `emailSchema`; `:294` → 404 si no existe (`hubspot.ts:231` trata 404 como «no encontrado», sin reintento porque `esReintentable(404)` es falso). Test «C21» (`:346-367`): 400 ×2 sin `fetch`, 404 con 1 llamada y 0 upserts |
| C22 | OK | `:288-292` sin token o lectura fallida → 502 con `recordatorios_hubspot_fallido` y `ruta: /api/recordatorios/enviado`. Test «C22» (`:369-394`): (b) 3 llamadas, 0 upserts, sin `@` |
| C23 | OK | `grep -rl --exclude='*.test.ts' -e "Mañana es tu diagnóstico con iapro" -e "En 1 hora: tu diagnóstico con iapro" -e "piensa en 1 o 2 tareas repetitivas" -e "Elige otra hora aquí" src` → una sola línea: `src/content/recordatorios.ts` |
| C24 | OK | `grep -rl --exclude='*.test.ts' -e CALENDLY_WEBHOOK_SECRET -e N8N_HMAC_SECRET src` → exactamente los tres `route.ts` nuevos · `grep -rl --exclude='*.test.ts' CALENDLY_TOKEN src scripts` → solo `scripts/calendly-suscribir.mjs` · `grep -rn -e "NEXT_PUBLIC_[A-Z_]*SECRET" -e "NEXT_PUBLIC_[A-Z_]*TOKEN" src scripts` → vacío · `grep -rn "use client" src/app/api` → vacío. Ningún `route.ts` exporta `runtime` |
| C25 | OK | `pnpm build` → código 0 sin ninguna variable de entorno. Tabla de rutas: `ƒ /api/calendly`, `ƒ /api/recordatorios/enviado`, `ƒ /api/recordatorios/pendientes` (las tres dinámicas, ninguna `○`) |
| C26 | OK | `git diff --stat origin/dev...HEAD -- src/lib/hubspot.test.ts src/app/api/lead/route.ts src/lib/lead.ts ':(exclude).fabrica'` → vacío. `pnpm test` → `Test Files 10 passed (10) · Tests 91 passed (91)` (incluye `hubspot.test.ts` intacto). `upsertContact` conserva el 207 como fallo (`hubspot.ts:147`) y `processLead` no cambia |
| C27 | OK | `scripts/calendly-suscribir.mjs:55-72`: GET `users/me`, luego POST `webhook_subscriptions` con `url`, `events` `[invitee.created, invitee.canceled]`, `organization`, `user`, `scope: "user"`, `signing_key`; devuelve `resource.uri`. Test «C27» (`calendly-suscribir.test.ts:22-49`) con `toEqual` del cuerpo y Bearer en ambas llamadas |
| C28 | OK | `:33-36` rechaza `http:` o pathname ≠ `/api/calendly` antes de llamar; `fallar` (`:47-52`) incluye `res.status` y pasa el detalle por `ocultar(...)`. Test «C28» (`:51-79`): mensaje con `403`, sin `tok-prueba` ni `sec-prueba`; URL mala → sin `fetch` |
| C29 | OK | `env -u CALENDLY_TOKEN -u CALENDLY_WEBHOOK_SECRET node scripts/calendly-suscribir.mjs https://ejemplo.up.railway.app/api/calendly; echo "salida=$?"` → `Falta la variable CALENDLY_TOKEN.` / `Falta la variable CALENDLY_WEBHOOK_SECRET.` / `salida=1` (sin red: `main` sale antes de `suscribirWebhookCalendly`) |
| C30 | OK | `grep -c` en `README.md`: `POST /api/calendly`→2 · `GET /api/recordatorios/pendientes`→1 · `POST /api/recordatorios/enviado`→1 · `^| .CALENDLY_WEBHOOK_SECRET. |`→1 · `^| .N8N_HMAC_SECRET. |`→1 · `^| .CALENDLY_TOKEN. |`→1 · `node scripts/calendly-suscribir.mjs`→1 · `cita_sin_hubspot`→1 · `cita_hubspot_fallida`→1 · `recordatorios_sin_config`→3 · `recordatorios_hubspot_fallido`→1 · `Único secreto`→0 |

## Alcance (archivo del diff → dentro / fuera)

| Archivo | §4 de la spec | Veredicto |
|---|---|---|
| `README.md` | modificar | dentro |
| `scripts/calendly-suscribir.mjs` | crear | dentro |
| `src/app/api/calendly/route.ts` | crear | dentro |
| `src/app/api/recordatorios/enviado/route.ts` | crear | dentro |
| `src/app/api/recordatorios/pendientes/route.ts` | crear | dentro |
| `src/content/recordatorios.ts` | crear | dentro |
| `src/lib/calendly-suscribir.test.ts` | crear | dentro |
| `src/lib/calendly-webhook.test.ts` | crear | dentro |
| `src/lib/calendly-webhook.ts` | crear | dentro |
| `src/lib/firma.ts` | crear | dentro |
| `src/lib/hubspot.ts` | modificar | dentro (extrae `pedirConReintentos`, agrega `buscarContactos` y `leerContactoPorEmail`; `upsertContact`/`processLead` mismo comportamiento, su test intacto) |
| `src/lib/recordatorios.test.ts` | crear | dentro |
| `src/lib/recordatorios.ts` | crear | dentro |

Alcance NO respetado: `git diff --stat origin/dev...HEAD -- .claude .github docs package.json pnpm-lock.yaml next.config.ts content src/content/landing.ts src/lib/lead.ts src/lib/calificacion.ts ':(exclude).fabrica'` → vacío (ni `docs/_md/**`, ni el mapa, ni `.claude/**`, ni `package.json`, ni legales, ni `landing.ts`). `calendly-webhook.ts` y `recordatorios.ts` importan `emailSchema` de `src/lib/lead.ts` sin modificarlo.

## Reglas duras

- **reglas-proyecto (auditor):** `docs/decisiones-equipo.md` y `content/legal/` sin cambios (diff vacío en `docs` y `content`). Textos de los correos con tuteo y sin exclamaciones (`src/content/recordatorios.ts`); ninguna respuesta de ruta devuelve detalle técnico (`{ ok: false }` siempre; C8/C9 lo afirman).
- **plataforma-datos:** escritura en HubSpot solo con funciones de `src/lib/hubspot.ts` (`upsertContact`, llave email, batch upsert); reintentos 429/5xx/red y 207 = fallo sin cambio; tests con `fetchImpl` y `sleep` inyectados, ninguna llamada real (`grep -rn "api.hubapi.com" src/lib/*.test.ts` solo como constante de comparación de URL). Valores `agendada`/`cancelada` iguales a Spec §2.1.1:86.
  - **Choque reportado (no bloqueante):** la skill dice «la única puerta es `POST /api/lead`» y «escritura solo por `processLead`»; la Spec normativa §2.4 (RF-25, RF-27, 26-nov-2026) ordena que `/api/calendly` y `/api/recordatorios/enviado` escriban `iapro_cita_*` e `iapro_recordatorio_*`. La propia skill remite a la Spec §2.1 como fondo y `plataforma-automatizacion` ya prevé webhooks de Calendly firmados. Lo mismo en `stack-app` («el único secreto es `HUBSPOT_TOKEN`», «hoy solo `POST /api/lead`») frente a RNF-02. Las tres skills quedaron atrás de la Spec 0.2.0: pendiente para Sergio (FA-03; la fábrica no toca `.claude/`). No lo cuento como FAIL porque la regla «auditor» de esas skills (secretos fuera del cliente, `pnpm build`, legales intactos) se cumple y el cambio es el que la Spec pide.
- **plataforma-automatizacion:** los tres webhooks/rutas entrantes verifican firma HMAC con secreto del servidor antes de leer el cuerpo y validan con zod; el orquestador no decide (la ventana y la plantilla las decide la app). Nada se configura en n8n ni en Calendly desde la fábrica (el script lo corre Sergio).
- **stack-app:** Route Handlers en `src/app/api/**` sin `"use client"` ni `export runtime`; lógica en `src/lib/` con prueba co-ubicada; secretos leídos solo en `route.ts` vía `process.env`; sin dependencias nuevas (`package.json`/lockfile intactos; HMAC con `node:crypto`). `pnpm build` corrido por tocar rutas (ver abajo). Configuración de despliegue (`railway.json`/`nixpacks.toml`) no existe en el repo y el diff no la crea.
- **Carpeta de la Spec (`docs/_md/**`) y mapa:** intactos (`spec:check` → «al día, sha 31c6a825992362ac»). La Spec 0.2.0 está en `origin/dev` (`git ls-tree origin/dev docs/_md/` → `Embudo_iapro_Especificacion_v0_2_0.md`), así que S11 se cumple.

## Comandos que corrí (en la nube, `node_modules` ya presente: `test -d node_modules || pnpm install --frozen-lockfile` → 0)

| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 9` | CUMPLE (salida arriba) |
| `pnpm typecheck` | 0 (`next typegen` + `tsc --noEmit`) |
| `pnpm test` | 0 · 10 archivos, 91 pruebas en verde |
| `TZ=UTC pnpm test` (entorno de `gate.entorno`) | 0 · 91/91 |
| `pnpm lint` | 0 · 0 errores, 16 warnings (15 preexistentes en `.claude/hooks/*` y `scripts/fabrica/*`; 1 nuevo, ver abajo) |
| `pnpm test:hooks` | 0 · 948 pruebas, 922 pass, 0 fail, 26 skipped |
| `pnpm brain:check` | 0 · avisos `[tamano]` en 5 agentes de `.claude/agents/`, todos preexistentes en `origin/dev` |
| `pnpm spec:check` | 0 · mapa al día · 101 archivos, 0 errores, 0 avisos |
| `pnpm build` | 0 · rutas nuevas `ƒ` (dinámicas) |
| grep/`node` de C15, C23, C24, C26, C29, C30 | salidas literales en la tabla de criterios |

## Observaciones que no cambian el veredicto

1. **Lint, severidad baja:** `src/lib/calendly-suscribir.test.ts:12:42` → `'init' is defined but never used` (parámetro del `vi.fn` simulado). Es warning, no error; el gate pasa. Se puede quitar el parámetro en la próxima vuelta que toque ese archivo.
2. **Skills de proyecto atrasadas (P3 de la spec):** `plataforma-datos` y `stack-app` siguen diciendo «único secreto» / «única puerta»; la Spec 0.2.0 ya no. Paso de Sergio: aprobar la actualización de las tres skills (no es de esta tarea: `.claude/**` está fuera del alcance y es riesgo alto).
3. **Logs con datos personales por diseño:** `cita_sin_hubspot` y `cita_hubspot_fallida` guardan el email y la cita como respaldo, igual que `lead_sin_hubspot`/`lead_hubspot_fallido` (`hubspot.ts:259-284`, RF-17). `motivo` incluye hasta 1000 caracteres de la respuesta de HubSpot, mismo patrón preexistente. `recordatorios_hubspot_fallido` no lleva email (C19/C22 lo afirman).
4. **Pasos de Sergio que la fábrica no verifica (S8, P2, P5):** las 7 propiedades `iapro_cita_*`/`iapro_recordatorio_*` con las opciones `agendada`/`cancelada` en el portal; cargar `CALENDLY_TOKEN`, `CALENDLY_WEBHOOK_SECRET` y `N8N_HMAC_SECRET` en Railway; correr `node scripts/calendly-suscribir.mjs https://<dominio>/api/calendly` (si Calendly responde 403, el plan gratis no tiene webhooks y hace falta el plan B). Nada de esto se puede medir desde aquí.
5. **Ceguera:** el hook bloqueó `test -d .fabrica/tareas/9/aprendizajes` (la referencia solo contempla `test -f <ruta>` sobre un archivo exacto). No lo rodeé; escribí mi captura directo con Write.

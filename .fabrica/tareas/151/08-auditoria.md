VEREDICTO: PASA
# Auditoría ciega · tarea 151 · tanda A de la campaña (RF-61, RF-62, RN-24, RN-25, INT-1) · modo tanda
INTEGRACIÓN: PASA

- Rama `fabrica/151-campana-correo-un-motor` · cabeza `c172e56` · base `origin/dev` (merge-base `12a2bd7`) · 31-dic-2026 02:05Z.
- Leído: `01-spec-RF-61.md`, `01-spec-RF-62.md`, `01-spec-RN-24.md`, `01-spec-RN-25.md`, `01-spec-INT-1.md`; Spec §2.7 y §2.1.1 por el mapa; RO-02 y RO-06; las cuatro skills de proyecto. Ningún otro informe de la carpeta.
- Diff medido: `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` → 28 archivos, +4821/−1307.
- Gate medido por mí sobre la cabeza de la tanda (una sola vez): typecheck 0 · lint 0 errores (25 avisos, todos en archivos que el diff no toca o preexistentes en `dev`) · `TZ=UTC pnpm test` 59 archivos / 699 pruebas en verde · `test:hooks` 1021 pass, 0 fail · `brain:check` 0 errores · `spec:check` mapa al día · `pnpm build` OK.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 151`, salida copiada)
```
CE1 OK · 122 archivos, todos en la spec o en .fabrica/tareas/151/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```
CE4 no aplica (el diff no toca `plantillas/produccion/**`).

## RF-61 · Un solo motor de correo (bloque 1)
| Cn | Resultado | Evidencia |
|---|---|---|
| C1 | OK | `supabase/migrations/20261230120000_campana_segmentos.sql:17-23` las 6 `add column if not exists` (`correo_ultima_apertura`, `asistio`, `asistio_en`, `asistio_aviso_en`, `correo_pausado_en`, `boletin_ultimo_envio`); sin `drop table/column`, `delete`, `truncate`, `create policy`, `NEXT_PUBLIC`. Test `migracion-campana-segmentos.test.ts:51` en verde |
| C2 | OK | `:25-58` `drop trigger if exists` + `create trigger leads_crm_cambio after update … execute function public.leads_encolar_crm()`; `when` con las 18 condiciones de hoy (`:30-47`) y las 9 de correo (`:48-56`). Test `:68` |
| C3 | OK | `:60-112` `create or replace function public.importar_estado_s1(p_filas jsonb)`, `set search_path = ''`, `lower(l.email) = lower(f.email)`, `correo_secuencia is null and correo_estado is null`, las 8 columnas + `correo_secuencia = 's1'`, `consentimiento_marketing = false` con `baja`/`queja`; `revoke … from public, anon, authenticated` (`:117`) y `grant … to service_role` (`:118`). Test `:78` |
| C4 | OK | `:120-122` `insert into public.salidas … ('crm','importar_estado_s1','crm:importar_estado_s1') on conflict (clave) do nothing`; `docs/brain/migraciones-aplicadas.md:19` fila `pendiente \| —` (RO-02). Test `:100` |
| C5 | OK | `hubspot-crm.ts:630-648` `estadoCorreoS1()` con `buscarContactos` (`HAS_PROPERTY` sobre `iapro_email_estado`, `email` + las 9 propiedades), `estadoDeContacto` descarta lo que no es opción (`:598-617`). Test `hubspot-crm.test.ts:44` (dos páginas, `after: "1"`, Beto `pendiente-raro` fuera) en verde |
| C6 | OK | `salidas.ts` `entregarImportacionS1` (`POST …/rest/v1/rpc/importar_estado_s1` con `p_filas` en el cuerpo, log `s1_importado` solo con cantidades) y `pasadaCrm` marca `hecha`. Test `salidas.test.ts` «C6 · la importación copia por email y cierra la salida» en verde |
| C7 | OK | `salidas.ts`: sin `crm` o sin `estadoCorreoS1` → `continue` (espera); lanza → `sumarFallo`; RPC 503 → fallo; test `salidas.test.ts` «C7 · sin CRM espera…» (`:642-673`: `intentos: 3`, `fallida` al 5.º, `estadoCorreoS1` no se llama con la salida `hecha`) |
| C8 | OK | (a) `secuencia-diagnostico.ts:364-367` sin `importacionS1Hecha` → log `s1_esperando_importacion` y vuelve sin `fetch`; (b) `salidas.ts` `importacionS1Hecha()` lee `clave=eq.crm:importar_estado_s1` tras `pasadaCrm` y solo `hecha` habilita S1. Tests `secuencia-diagnostico.test.ts:116` y `salidas.test.ts` «C8 · la cola le pasa a S1…» (`:710-725`: `pendiente`, `fallida`, `[]`, 500 → sin `secuencia:%:s1-e%`; `hecha` → `secuencia:<id>:s1-e1`) |
| C9 | OK | `secuencia-diagnostico.ts:114-135` un `GET` a `leads` con `citas(estado)`; `entregar` encola `correo`/`secuencia` con `secuencia:<id>:s1-e1`; `marcaDelEnvioS1` (`:175-187`) deja `s1`, paso 1, `activo`, `correo_ultimo_envio`, `correo_clics 0`, `interes frio`; `correo_eventos` `enviado`. Fixture `filaLeadS1` en el nivel superior (`secuencia-diagnostico.test.ts:22`). Test `:124` |
| C10 | OK | `siguienteCorreoS1` (`:146-172`): calificación, consentimiento, `yaAgendo`, oferta, ventana 2 h–7 días, `correo_estado` nulo y `correo_secuencia` nulo o `s1`. Test `:185` (9 casos) |
| C11 | OK | `ESPERA_DIAS_S1 = {2:2,3:2,4:3,5:3,6:4,7:7}` (`:50`), `>=` en `:171`; paso 7 → `terminado` (`:179`); `enCurso >= TOTAL_CORREOS_S1 → null` (`:167`). Test `:210` |
| C12 | OK | `enHorarioHabil` en `motor.ts:40-50` (lun–vie, 9–18 Chile), llamada antes de cualquier `fetch` (`secuencia-diagnostico.ts:369`). Test `:252` |
| C13 | OK | `armarSalidaS1` (`:226-257`): `/agendar?t=<firmarToken(id,"agendar")>&utm_source=email&utm_medium=s1&utm_campaign=secuencia-s1&utm_content=s1-e<n>`, `/email/baja?t=<token baja>`, `List-Unsubscribe` + `List-Unsubscribe-Post`; el `id` es el uuid del lead. Test `:265` |
| C14 | OK | `transicionS1` (`:193-201`) y `aplicarTransicion` (`:332-355`) con filtro `correo_secuencia=eq.s1&correo_estado=eq.activo`; `interesDecaido` de `motor.ts`. Test `:288` |
| C15 | OK | `entregar` (`:279-325`): encola primero y solo si quedó encolado marca (RO-06); misma `clave` con `ignore-duplicates` vía `encolarSalida`. Test `:362` |
| C16 | OK | `git diff origin/dev...HEAD -- src/content/email-s1.ts ':(exclude).fabrica'` → vacío |
| C17 | OK | `hubspot-crm.ts:573-592` `propiedadesDeCorreo` (9 propiedades, fechas ISO, enteros como texto, sin `iapro_email_agendo_desde` si es nulo), sumadas en `propiedadesDeFila` (`:527`). Test `hubspot-crm.test.ts` «C17 · encola la copia al CRM…» |
| C18 | OK | `:535-539` opciones literales de Spec §2.1.1 (`SECUENCIAS_CRM`, `ESTADOS_CORREO_CRM`, `INTERESES_CRM`, `CODIGO_S1`); `se` → `{}`. Test «C18 · solo valores que son opción en HubSpot» |
| C19 | OK | `salidas.ts` `COLUMNAS_LEAD_CRM` suma las 9 columnas de correo; `leadCrmSchema` admite `number`. Test `salidas.test.ts` «C19 · la pasada crm lleva el estado de correo al adaptador» |
| C20 | OK | `rutas.ts` `manejarEventoBrevo` → `codigoCorreoDelEvento` (`se-e*` o `s1-e*`) → `medirEventoSe` (RPC `lead_correo_por_email` con el email en el cuerpo). Test `rutas.test.ts:135` (`s1-e2`, `correo_clics 1`, `caliente`, 0 llamadas a `api.hubapi.com`; clic a 1 min no escribe) |
| C21 | OK | `secuencia-escritura.ts` `medirEventoSe`: queja/rebote/baja por `aplicarSalidaSe` con `secuencia` `s1`; apertura `s1-e<n>` → `PATCH { correo_ultima_apertura }` (`:472-482` del diff). Test `rutas.test.ts:176` |
| C22 | OK | `manejarBaja` con uuid → `bajaSeDelLead` (código `s1-e3` por `codigoDeLaBaja`). Test `rutas.test.ts` «C22» (`:260-269`) |
| C23 | OK | `manejarBaja` con id numérico: `leerContactoPorId(id, ["email"])` → `rpc/lead_correo_por_email` → `PATCH` al lead; sin lead → `upsertContact({ email, iapro_consentimiento_marketing: "false" })`; HubSpot 503 → 502. Test «C23» (`:275-300`) |
| C24 | OK | `test -e … \|\| echo retiradas` → `retiradas` |
| C25 | OK (con observación) | `grep -rnE "manejarPendientesEmail\|manejarEnviadoEmail\|/api/email/(pendientes\|enviado)\|@/lib/email/secuencia" src/lib src/app README.md` imprime **2 líneas**, no vacío: `src/lib/integracion-campana.test.ts:1029-1030`, que son `expect(existsSync(…/api/email/pendientes/route.ts)).toBe(false)` y lo mismo para `enviado`. Las exige INT-1 · C10 («no existen»). Ningún uso ni llamada a las rutas retiradas en código ni en `README.md`: la sustancia del criterio se cumple; la letra choca con INT-1 (ver Observación 2) |
| C26 | OK (con observación) | `grep -rlE "iapro_email_\|iapro_interes" src --include=*.ts --include=*.tsx \| sort` imprime **3 líneas**: `src/lib/integracion-campana.test.ts`, `src/lib/proveedores/hubspot-crm.test.ts`, `src/lib/proveedores/hubspot-crm.ts`. La tercera la exigen INT-1 · C7 y C8 (afirman lo que HubSpot recibió). Entre los archivos que no son test solo aparece el adaptador: cumple la Spec RF-61 («solo aparece en el adaptador del CRM»); `rutas.ts` ya no las escribe |
| C27 | OK | Corrí el comando de INT-1 · C12 (superconjunto): 25 archivos / 312 pruebas en verde, incluidos `rutas.test.ts` («RF-38 · lead de /agendar» intacto), `email/n8n.test.ts`, `n8n-sin-negocio.test.ts`, `secuencia-escritura.test.ts`, `recordatorios.test.ts`, `salidas-rutas.test.ts` |

## RF-62 · El segmento de correo (bloque 2)
| Cn | Resultado | Evidencia |
|---|---|---|
| C1 | OK | `segmentos.ts:117-160` `segmentoDe`; `asistio` en el schema (`:45`) y no se lee. Test `segmentos.test.ts:157` |
| C2 | OK | regla 15 (`:159`) → `s3`; `transicionSegmento` solo `correo_secuencia` para `s3` (`:172-181`). Test `:180` |
| C3 | OK | regla 2 (`:130`). Test `:188` |
| C4 | OK | devuelve un solo `Segmento \| null`, pura. Test `:201` |
| C5 | OK | regla 1 (`:128`). Test `:247` |
| C6 | OK | excepción de SE (`:121-125`) con `seTermino` (S4: `terminado`, no convertido, paso ≥ `TOTAL_CORREOS_SE` o sin demo por delante) y `estuvoEnS3oS4` (S5). Test `:253` |
| C7 | OK | `secuencia-escritura.ts` `SEGMENTOS_ABIERTOS_A_SE = {se, s3, s4, ninguna}` en la entrada; ventana desde `creado_en` sin cambios. Test `secuencia-escritura.test.ts` «RF-62 · C7» |
| C8 | OK | `urlLeads` (`segmentos.ts:223-232`) con `oferta.eq.diagnostico`, `correo_estado.eq.terminado`, `citas(estado,inicio)`, `lead_eventos(correo_secuencia)`, sin `email` ni `nombre`; `PATCH leads?id=eq.<id>` con el objeto exacto. Test `:289` |
| C9 | OK | `transicionSegmento === null → continue`. Test `:307` |
| C10 | OK | la app no escribe `lead_eventos` ni `salidas`: lo dejan los triggers (`migración :124-155`). Test `:318` |
| C11 | OK | `migración :126-155`: `alter table public.lead_eventos add column if not exists correo_secuencia text`; `leads_registrar_evento()` inserta `lead_id, paso_embudo, calificacion, etapa_venta, oferta, correo_secuencia`; `leads_evento_cambio` con las 4 condiciones + `correo_secuencia`. Test `:447` |
| C12 | OK | `migración :48` + `:58`. Test `:464` |
| C13 | OK | `pasadaSegmentos` (`:283-287`) espera y deja `segmentos_esperando_importacion`. Test `:328` |
| C14 | OK | `pedirSupabase` ahora devuelve `codigo` (PostgREST `code`), `leerLeads` lo compara con `COLUMNA_QUE_NO_EXISTE = "42703"` → log `segmentos_sin_migracion` sin escribir. Test `:341` |
| C15 | OK | `segmentos_supabase_fallido` con `status`, sin email. Test `:360` |
| C16 | OK | `segmento_no_marcado` por lead; el bucle sigue. Test `:371` |
| C17 | OK | `salidas.ts` `manejarPendientesSalidas` llama `pasadaSegmentos` tras `pasadaCrm`, fuera del `if (sitio)`. Test `:386` (200 con `body.salidas`; 401 sin tocar `leads`) |
| C18 | OK | orden medido en el test `:402`: `PATCH` del segmento antes del `GET` de SE (`oferta=eq.escritura`) y lectura tras la cola `crm` |
| C19 | OK | `segmentos.ts` no importa `@/lib/hubspot`, `@/lib/email/rutas`, `@/lib/proveedores` ni nombra `api.hubapi.com`/`HUBSPOT_TOKEN` (imports `:14-21`); `n8n-sin-negocio.test.ts` en verde en `pnpm test`; `git diff --name-only --diff-filter=A origin/dev...HEAD -- 'src/app/api' 'n8n' ':(exclude).fabrica'` → vacío |

## RN-24 · Un solo segmento y sus transiciones (bloque 2)
| Cn | Resultado | Evidencia |
|---|---|---|
| C1 | OK | regla 2 antes que la cita y que S1; `ninguna` + `baja` si estaba `activo` (`segmentos.ts:130`, `:173-174`). Test `segmentos.test.ts:476` |
| C2 | OK | excepción de SE + regla 1. Test `:486` |
| C3 | OK | reglas 13–14 con `ENTRADA_HASTA_MS`/`ENTRADA_DESDE_MS` importadas de `secuencia-diagnostico.ts` (`:18`), bordes incluidos (`:155-156`). Test `:499` |
| C4 | OK | regla 15 → `s3`, solo `correo_secuencia`. Test `:506` |
| C5 | OK | regla 12 → `s1`; `transicionSegmento` → `null`. Test `:513` |
| C6 | OK | regla 6 → `s2`; transición `agendo` + `correo_agendo_desde = s1-e3` (`:175-178`); ya escritos → solo `correo_secuencia`. Test `:519` |
| C7 | OK | `yaAgendo` incluye `hecha` (`motor.ts:33`). Test `:537` |
| C8 | OK | la cita (regla 6) gana a 7–9. Test `:543` |
| C9 | OK | reglas 7–8. Test `:556` |
| C10 | OK | regla 10. Test `:568` |
| C11 | OK | regla 4 con `tieneCitaFutura`. Test `:574` |
| C12 | OK | regla 5 (`inicio` nulo o futuro → `s2`; vieja → `s3`). Test `:583` |
| C13 | OK | regla 11 + `leQuedanCorreosS1` (`:88-95`: `agendo`, `correo_agendo_desde = s1-e<paso>`, paso 1..`TOTAL_CORREOS_S1 − 1`); `correo_paso` nunca en el resultado. Test `:592` |
| C14 | OK | regla 11 sin correos pendientes → `s3`; en ventana → `s1`. Test `:608` |
| C15 | OK | regla 3 con `ESTADOS_FUERA` de SE; funciones puras sin `fetch`. Test `:616` |
| C16 | OK | `agendo` sin citas → regla 15 → `s3`. Test `:631` |
| C17 | OK | regla 1 deja quieto a quien volvió de SE con `oferta = escritura`. Test `:643` |
| C18 | OK | un solo `PATCH` por lead con la transición completa; `citas(estado,inicio)`. Test `:659` |
| C19 | OK | espera la importación con `pendiente` y `fallida`, sin `PATCH`, logs sin email ni nombre. Test `:694` |

## RN-25 · Un correo de marketing cada 2 días (bloque 3)
| Cn | Resultado | Evidencia |
|---|---|---|
| C1 | OK | `frecuencia.ts:14` `MINIMO_ENTRE_MARKETING_MS = 2 * 24 * 3_600_000` (= 172 800 000); `puedeRecibirMarketing` ignora nulos/ilegibles, `>=` sobre la más reciente (`:20-24`). Test `frecuencia.test.ts:12` |
| C2 | OK | `siguienteCorreoS1` consulta `puedeRecibirMarketing([lead.correo_ultimo_envio], ahora)` antes de cualquier rama (`secuencia-diagnostico.ts:151`). Test `secuencia-diagnostico.test.ts:393` |
| C3 | OK | la regla solo mira `correo_ultimo_envio`; nada de recordatorios ni `aviso_cita`. Test `:415` |
| C4 | OK | `siguienteCorreoSe` aplica la regla antes de las ramas, incluida la entrada (`secuencia-escritura.ts` diff `:192-194`). Test `secuencia-escritura.test.ts` «RN-25 · C4» |
| C5 | OK | RN-10 sigue después (`:171`). Test `:436` |
| C6 | OK | `enHorarioHabil` antes de leer. Test `:447` |
| C7 | OK | (a) `grep -rl puedeRecibirMarketing src/lib/correos` → `frecuencia.test.ts`, `frecuencia.ts`, `secuencia-diagnostico.ts`, `secuencia-escritura.ts`; (b) `grep -n MINIMO_ENTRE_CORREOS_MS src/lib/correos/secuencia-escritura.ts` → vacío; (c) `grep -nE "correos/frecuencia\|puedeRecibirMarketing" src/lib/recordatorios.ts src/lib/avisos.ts` → vacío; vitest de `recordatorios`, `avisos`, `secuencia-escritura` en verde (dentro del comando de C12) |

## INT-1 · Integración (bloque 4)
| Cn | Resultado | Evidencia |
|---|---|---|
| C1 | OK | `integracion-campana.test.ts:681` en verde: Supabase en memoria con triggers leídos de la migración (`:179-198`, `columnasDelTrigger`), HubSpot simulado, `vi.stubGlobal("fetch")` (`:415`), reloj `vi.useFakeTimers` (`:414`) |
| C2 | OK | `:726` |
| C3 | OK | `:746` |
| C4 | OK | `:774`; «modelo sin la migración» responde `42703` (`:243-274`) |
| C5 | OK | `:803`: separaciones ≥ 2 días, nada en fin de semana (Chile), Ana `s1-e1..7`, Beto `s1-e4..7`, Iván `s1-e3..7`, Gloria solo `se-e*`, S1 termina en `s3` |
| C6 | OK | `:834`: Carla `se-e1..3` y vuelve a `s3`; Olga no entra; HubSpot sin 400 (`rechazos` vacío) |
| C7 | OK | `:870`; el HubSpot simulado rechaza con 400 lo que no es opción (`:318-374`) |
| C8 | OK | `:915`; usa `mensajeBrevoSalida` real de `n8n/codigo/salidas.mjs` |
| C9 | OK | `:955` |
| C10 | OK | `:1005`; además `existsSync` de las dos rutas retiradas → `false` (`:1029-1030`) |
| C11 | OK | `:1033` |
| C12 | OK | 1.º: `pnpm vitest run <lista exacta>` → `Test Files 25 passed (25) · Tests 312 passed (312)`, sin `failed`; 2.º: `git diff --name-only origin/dev...HEAD -- 'n8n' 'src/content' … ':(exclude).fabrica'` → vacío |

### Las cuatro clases de integración (medidas por mí en el diff completo)
| Clase | Cn de INT-1 | Resultado | Evidencia |
|---|---|---|---|
| navegación | C9 | OK | La tanda no crea pantallas (`src/app` solo borra dos Route Handlers). Los saltos del correo de S1 van a `/agendar` y `/email/baja`: existen `src/app/agendar/page.tsx` y `src/app/email/baja/page.tsx`; el `build` las lista (`◐ /email/baja`). `README.md` pierde las dos filas de las rutas retiradas. Nada en `src/` ni `README.md` enlaza a `/api/email/pendientes` o `enviado` (C25). El workflow `embudo-email-envios` las sigue llamando por diseño (Spec §2.7, paso de Sergio) |
| permisos | C10 | OK | Sin sesión ni roles (skill `stack-app`). Ningún Route Handler nuevo (`--diff-filter=A -- src/app/api` vacío); dos borrados. Las puertas que quedan conservan su guardia: `POST /api/salidas/pendientes` firma HMAC (`manejarPendientesSalidas`, 401 medido en RF-62 · C17), `POST /api/email/brevo` Bearer, `POST /api/email/baja` token `baja` (400 con token de agenda, `rutas.ts` `leerToken(…, "baja")`). Sin secreto, 503 (`sinConfig`) |
| estados | C1–C7, C11 | OK | Toda transición (`segmentoDe`/`transicionSegmento`, `siguienteCorreoS1`/`transicionS1`, `siguienteCorreoSe`) se decide en el servidor dentro de `POST /api/salidas/pendientes`; `src/components/**` no cambia. Los estados son los de Spec RN-24, RN-14, RN-19, RF-53 (`ESTADOS_FUERA`, `ETAPAS_CONVERTIDAS` compartidos con SE). El recorrido de punta a punta tiene su test (`integracion-campana.test.ts` C1–C7) y el camino de error (C11, 502 sin datos ni secretos) |
| documentos | C8 | OK | Los correos se arman con datos inventados (`*@ejemplo.cl`, `sitio-prueba.cl`), `fetch` global simulado, secretos generados con `randomBytes` (`:24-28`), reloj falso; `api.hubapi.com` aparece solo como destino del simulador. Ningún test habla con Supabase, HubSpot, Brevo ni n8n reales; `n8n/**` sin cambios (C12) |

## Alcance (archivo del diff → dentro / fuera)
Los 28 archivos están en la unión de las tablas §4 de las cinco specs (`CE1 OK`):
- RF-61: `supabase/migrations/20261230120000_campana_segmentos.sql` (A), `src/lib/migracion-campana-segmentos.test.ts` (A), `docs/brain/migraciones-aplicadas.md` (M), `src/lib/correos/motor.ts` (A), `motor.test.ts` (A), `secuencia-diagnostico.ts` (A), `secuencia-diagnostico.test.ts` (A), `secuencia-escritura.ts` (M), `secuencia-escritura.test.ts` (M), `src/lib/salidas.ts` (M), `salidas.test.ts` (M), `src/lib/integracion-cerebro.test.ts` (M, solo las dos aserciones de INT-1 §3 NO), `src/lib/supabase.ts` (M, `LeadRow` admite `number`), `src/lib/proveedores/crm.ts` (M), `hubspot-crm.ts` (M), `hubspot-crm.test.ts` (M), `src/lib/email/rutas.ts` (M), `rutas.test.ts` (M), `src/lib/email/secuencia.ts` (D), `secuencia.test.ts` (D), `src/app/api/email/pendientes/route.ts` (D), `src/app/api/email/enviado/route.ts` (D), `README.md` (M) → dentro.
- RF-62 / RN-24: `src/lib/correos/segmentos.ts` (A), `segmentos.test.ts` (A) → dentro.
- RN-25: `src/lib/correos/frecuencia.ts` (A), `frecuencia.test.ts` (A) → dentro.
- INT-1: `src/lib/integracion-campana.test.ts` (A) → dentro.
- `src/lib/salidas-rutas.test.ts` (en §4 «solo si…») no cambió. Fuera de alcance: ninguno.
- **Contenido no listado (Observación 1):** la migración, además de lo que RF-61 y RF-62 enumeran, rehace la vista `embudo_metrica` (`:157-201`).

## Reglas duras
- Intocables intactos: `git diff --name-only origin/dev...HEAD -- docs/decisiones-equipo.md content/legal docs/_md docs/brain/spec-mapa.md .claude .github package.json pnpm-lock.yaml next.config.ts src/config src/content n8n` → vacío. Spec y mapa sin tocar (Respuesta INT-1 · P2); `spec:check` al día.
- Secretos: CE2 OK; en las líneas agregadas solo marcadores de prueba (`sb_secret_x`, `sb_secret_${randomBytes}`), ningún valor real; sin `NEXT_PUBLIC_HUBSPOT_*` ni `NEXT_PUBLIC_SUPABASE_*`. Logs nuevos (`s1_importado`, `s1_esperando_importacion`, `segmentos_*`, `segmento_no_marcado`, `secuencia_sin_migracion`) llevan cantidades, ids y status, nunca emails.
- `plataforma-datos`: el email viaja solo en cuerpos (RPC `importar_estado_s1`, `lead_correo_por_email`, búsqueda y batch de HubSpot); HubSpot solo desde `hubspot.ts` y `proveedores/hubspot-crm.ts`; valores de selección = opciones literales de Spec §2.1.1 (`hubspot-crm.ts:535-539`); ningún `"use client"` importa servidor; sin propiedades ni opciones nuevas de HubSpot; sin `toLeadRow` tocado (las columnas nuevas no las escribe `POST /api/lead`).
- `plataforma-automatizacion`: la app decide y n8n transporta; `salidas.ts` no importa HubSpot ni un adaptador (usa `ProveedorCrm.estadoCorreoS1?` por la interfaz); `n8n-sin-negocio.test.ts` en verde sin excepciones nuevas; claves idempotentes (`secuencia:<id>:s1-e<n>`, `crm:importar_estado_s1` con `on conflict do nothing`); los enlaces llevan UTM; la app no encola el `upsert_contacto` a mano (lo hace el trigger).
- `reglas-proyecto`: textos literales de `src/content/` sin cambios (C16, C12); `src/lib/calificacion.ts` sin tocar.
- RO-02 cumplida (fila `pendiente`); RO-06 cumplida (`entregar`: encolar → marcar → evento, con reintento por clave).

## Comandos que corrí y su resultado
| Comando | Resultado |
|---|---|
| `git fetch origin dev` · `git diff --name-status origin/dev...HEAD -- . ':(exclude).fabrica'` | 28 archivos (arriba) |
| `node scripts/fabrica/alcance.mjs verificar 151` | CE1–CE3 OK · CUMPLE (salida copiada) |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0 · 0 errores · 25 avisos (ninguno nuevo en el diff; `secuencia-escritura.ts:307 _ahora` ya estaba en `dev`) |
| `TZ=UTC pnpm test` | 59 archivos · 699 pruebas · 0 fallos |
| `pnpm test:hooks` | 1049 tests · 1021 pass · 0 fail · 28 skipped |
| `pnpm brain:check` | exit 0 (avisos `[tamano]` en `.claude/agents/*.md`, fuera del diff) |
| `pnpm spec:check` | mapa al día (sha `78c3a11dec17e046`) · 117 archivos · 0 errores |
| `pnpm build` | exit 0 |
| `TZ=UTC pnpm vitest run <lista de INT-1 · C12>` | 25 archivos · 312 pruebas · 0 fallos |
| Comandos literales de RF-61 C16, C24, C25, C26; RF-62 C19; RN-25 C7 a/b/c; INT-1 C12 (2.º) | arriba, por criterio |

## Observaciones (ninguna cambia el veredicto; las dos primeras van a la captura)
1. **La migración rehace la vista `embudo_metrica` (RF-50) sin que ninguna spec lo liste** (`supabase/migrations/20261230120000_campana_segmentos.sql:157-201`; RF-61 §3 SÍ dice «Solo agrega…»). La causa es real y propia de la tanda: con `correo_secuencia` en `leads_evento_cambio`, cada cambio de segmento deja otra fila de `lead_eventos` con la misma `etapa_venta` y la vista original (`20261214120000_embudo_escritura.sql:218-220`) volvería a contar `demo_hecha` en el mes del cambio; la nueva toma `min(creado_en)` por lead. Es correcto y necesario, pero es un cambio a la métrica de producción que Sergio debe saber que viene en esta migración, y no tiene prueba propia. Severidad media.
2. **RF-61 · C25 y C26 chocan con INT-1 · C7 y C10.** Los comandos literales no dan la salida exacta que RF-61 pide porque `src/lib/integracion-campana.test.ts` afirma que las rutas retiradas no existen (C10) y qué propiedades `iapro_email_*` recibió HubSpot (C7). La sustancia de C25/C26 se cumple en todo el código que no es test. Lección para la fábrica: un criterio de «salida vacía» o «exactamente N líneas» de un bloque debe excluir los tests de integración o prever el bloque INT-1.
3. Las skills de proyecto quedan atrasadas tras esta tanda: `plataforma-datos` dice que las 9 `iapro_email_*` «las escribe solo `src/lib/email/rutas.ts`» y que el estado de S1 «sigue en HubSpot hasta TBD-20» (esta tanda cierra TBD-20 por Spec RF-61: la propia skill lo anticipa, así que no hay choque real); `plataforma-automatizacion` lista `embudo-email-envios`, RF-34 y RF-35 como vigentes. `.claude/` está fuera del alcance de la fábrica (INT-1 §8).
4. Los nombres de «Criterio verificable» de la Spec RN-24 («el lead viejo que califica va a s3», «quien pide escritura sale de su segmento») y de RF-61 («encola la copia al CRM» en `secuencia-diagnostico.test.ts`) no coinciden literalmente con los tests (equivalentes: RN-24 · C4/C16, RN-24 · C2 + RF-62 · C7, y C17 en `hubspot-crm.test.ts`). INT-1 §6 paso 4 ya prevé que una sesión local ajuste la Spec.
5. Importaciones circulares `salidas.ts` ↔ `correos/segmentos.ts` y `correos/secuencia-diagnostico.ts` (solo funciones, sin uso en tiempo de carga). Es el mismo patrón que ya tenía `secuencia-escritura.ts` en `dev`. Baja.
6. `ENTRADA_DESDE_MS`/`ENTRADA_HASTA_MS` quedan definidas dos veces con el mismo valor (`secuencia-diagnostico.ts:46-47` y `secuencia-escritura.ts:48-49`); RF-61 §3 no las incluye en lo que pasa a `motor.ts` y RN-24 las importa de donde RF-61 las dejó, como pide. Baja.

## Pasos fuera del PR (los que la spec de integración deja a Sergio; no los hace la fábrica)
1. Aplicar `supabase/migrations/20261230120000_campana_segmentos.sql` en el Supabase de producción **antes** de mezclar a `main` y pasar su fila de `docs/brain/migraciones-aplicadas.md` a `aplicada` (RO-02; Respuesta INT-1 · P1). Incluye la vista `embudo_metrica` rehecha (Observación 1).
2. Mezclar el PR (riesgo alto: nunca auto-merge). La primera pasada copia el estado de S1 desde HubSpot (`s1_importado` dice cuántos contactos no tienen fila en `leads`).
3. Despublicar `embudo-email-envios` en el n8n **iapro** · **PRODUCCIÓN** cuando la pasada nueva responda bien; hasta entonces recibe 404 cada 10 minutos sin enviar nada.
4. Sesión local al cerrar la tanda: columna «Estado» de RF-61, RF-62, RN-24, RN-25 → construido y RF-34, RF-35 → retirada; D9 y D10 al texto de RN-24; `pnpm spec:mapa`; poner al día las skills `plataforma-datos` y `plataforma-automatizacion` (Observación 3).

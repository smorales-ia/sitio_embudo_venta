VEREDICTO: FALLA
Tarea 74 · tanda B de la oferta escritura (RF-45, RN-17, RF-46, RF-47, RF-48, RF-49, INT-1) · vuelta 1 · auditor ciego · 16-dic-2026
INTEGRACIÓN: FALLA

Medido sobre la cabeza de la rama `fabrica/74-escritura-b-landing-flujo-demo` (commit `cf31947`) contra `origin/dev`
(`git fetch origin dev` · `git diff origin/dev...HEAD -- . ':(exclude).fabrica'`: 37 archivos, +4443 −131). Leí solo las
siete specs (`01-spec-RF-45/RN-17/RF-46/RF-47/RF-48/RF-49/INT-1.md`), el código, el diff y las reglas; ninguna spec trae
una línea `**Respuesta:**`, así que no hubo respuestas del responsable que cambiaran un criterio.

## Resumen
- Gate medido por mí: `pnpm test` 36 archivos / 402 pruebas en verde · `pnpm typecheck` OK · `pnpm lint` 0 errores (20
  avisos) · `pnpm build` OK con `/escritura`, `/escritura/empezar` y `/escritura/gracias` en la tabla de rutas.
- Criterios estándar: CE1 a CE3 OK (CE4 no aplica).
- **2 criterios FAIL de 81:** RF-45 · C1 (un texto de `src/content/escritura.ts` fuera del tramo §12) y RF-45 · C13 (el
  cambio de `sitio.test.ts` sale del `describe` que la spec fija). Los dos nacen del choque entre las specs RF-45 y RF-49
  que la spec INT-1 anunció en su P1 y S4; ninguno rompe el producto, pero cada uno incumple la letra de su criterio.
- **Integración FALLA por la clase navegación:** el botón «Ver cómo funciona» del descarte de la oferta lleva a
  `/escritura/videos`, que no existe en el repo al cierre de la tanda (404 medido). Las otras tres clases pasan.

## Criterios por RF (`<RF> · Cn → OK/FAIL → evidencia`)

### RF-45 · landing `/escritura` (bloque 1)
| Cn | Resultado | Evidencia |
|---|---|---|
| C1 | **FAIL** | La spec define «el tramo §12» (desde `## 12. Textos literales` hasta `## 13.`) y exige que la lista de textos fuera de él sea `[]`. Medido con un script sobre los exports reales de `@/content/escritura` (110 textos): fuera del tramo queda `gracias.videoBoton` = «Ver el video» (solo está en la línea 240 del diseño, §10; el tramo es 274–376). La prueba `src/lib/escritura.test.ts:41-46` compara contra el documento entero (`diseno`), no contra `tramo12` (calculado en las líneas 21–25 y no usado en C1). |
| C2 | OK | `src/lib/escritura.test.ts:48` pasa; `src/content/escritura.ts` trae 3 entregables, 3 pasos, 3/2 para quién, 4 resguardos, 5 faq y los literales exactos. |
| C3 | OK | `src/lib/escritura.test.ts:66`; `src/lib/sitio.ts:30` (`EMBUDO.escritura = "/escritura/empezar"`). |
| C4 | OK | `src/lib/escritura.test.ts:72`; `utmSitio("escritura")` y `enlaceAgendar("", "home")` sin cambio. |
| C5 | OK | `src/lib/escritura.test.ts:79`; `src/lib/enlaces-saas.ts:22-26` solo pasa `origen` y `utm_*`. |
| C6 | OK | `src/lib/escritura.test.ts:88`; `enlacePreciosEscritura` en `src/lib/enlaces-saas.ts:29-31`. |
| C7 | OK | `src/lib/escritura.test.ts:93`; `src/config/publico.ts` `saasEscrituraUrl: "https://juridico.iapro.cl"`; `process.env.NEXT_PUBLIC_SAAS_ESCRITURA_URL` escrito en `enlaces-saas.ts:11`. |
| C8 | OK | `src/lib/escritura.test.ts:101`; `src/content/sitio.ts` inserta `menuEscritura` entre «Documentos IA» y «Contacto». |
| C9 | OK | `src/lib/escritura.test.ts:114`; `RUTAS_SITIO` suma `/escritura` (`src/lib/sitio.ts:13`). |
| C10 | OK | `src/lib/escritura.test.ts:120`; `src/app/escritura/page.tsx` con `metadata.title.absolute` y las secciones en el orden del diseño §7. |
| C11 | OK (parte medible) | `src/lib/escritura.test.ts:142` pasa (2 `BotonAgendar` + 2 `BotonPruebaEscritura`, hero y cierre, `pagina="escritura"`). La captura a 375 px es del revisor de UI: no la mido yo. |
| C12 | OK | `src/lib/escritura.test.ts:163`; ningún texto propio en la página ni en el botón. |
| C13 | **FAIL** | `pnpm test` en verde, pero `git diff origin/dev...HEAD -- src/lib/sitio.test.ts ':(exclude).fabrica'` muestra un `describe("sitio · menú con Escritura en un clic (RF-49)")` nuevo (líneas +87 a +115) **fuera** de `describe("sitio · textos literales del copy v3"`. El criterio exige cambios solo dentro de ese `describe` (la spec INT-1 · S4 lo preveía: los casos C11/C12 de RF-49 debían ir dentro). El filtro del caso «tal cual» deja fuera el ítem por `label`, no por `href`; efecto equivalente. |
| C14 | OK | `grep -nE "pruebaSocial\|PruebaSocial" src/app/escritura/page.tsx src/components/escritura/BotonPruebaEscritura.tsx src/content/escritura.ts` → sin salida, rc 1. |
| C15 | OK | `pnpm build` termina 0; tabla de rutas: `├ ○ /escritura`. `curl` a `/escritura` tras `pnpm start` → 200. |

### RN-17 · calificación y descarte (bloque 2)
| Cn | Resultado | Evidencia |
|---|---|---|
| C1–C4 | OK | `src/lib/ofertas/escritura.test.ts:41,46,51,57` en verde; reglas en `src/lib/ofertas/escritura.ts:25-30` (`otro` → no es para ti; `mutuarias = no` → no es para ti; `ninguna`/`explorando` → no es momento). |
| C5 | OK | `src/lib/ofertas/escritura.test.ts:87` en verde (paso `preguntas`, motivo, sin `iapro_rol`…). |
| C6 | OK | `src/lib/ofertas/escritura.test.ts:119`; `descarte` en `src/content/escritura.ts` literal del §12.4 (también lo confirma mi script: los 6 textos están en el tramo §12). |
| C7 | OK | `src/lib/ofertas/escritura.test.ts:135`; `href: "/escritura/videos"` (`escritura.ts:49`). Ver «Integración · navegación». |
| C8 | OK | `src/lib/ofertas/escritura.test.ts:147`; `href = <saasUrl sin «/»>/crear-cuenta` (`escritura.ts:51`). |
| C9 | OK | `src/lib/ofertas/escritura.test.ts:160`. |
| C10 | OK | `src/lib/ofertas/escritura.test.ts:175`; `publico.calendlyUrl` sin cambio en `src/config/publico.ts:10`. |
| C11 | OK | `grep -nE "lib/(supabase\|hubspot\|registroLead\|proveedores)\|process\.env\|use client" src/lib/ofertas/escritura.ts` → sin salida, rc 1. |
| C12 | OK | Los cinco archivos corren dentro de `pnpm test` (36/36 archivos, 402/402 pruebas, ningún `failed`). |

### RF-46 · flujo `/escritura/empezar` (bloque 3)
| Cn | Resultado | Evidencia |
|---|---|---|
| C1–C4 | OK | `src/lib/ofertas/escritura.test.ts:182,193,227,250` en verde; `flujoEscritura` en `src/lib/ofertas/escritura.ts:56-66`; textos en `src/content/escritura.ts` (`flujo`, `preguntas`). |
| C5–C6 | OK | `src/lib/embudo-oferta.test.ts:21,37`; `flujoDiagnostico`, `flujoDe`, `secuenciaDe` en `src/lib/embudo.ts`. |
| C7–C9 | OK | `src/lib/lead.test.ts:335,374,390`; armadores `leadDelContacto`, `leadDeLasPreguntas` (`respuestasEscritura`, nunca `respuestas`), `leadDelCelular`, `leadDelAgendado` con `conOferta` (`src/lib/embudo.ts`). |
| C10 | OK | `src/lib/embudo-oferta.test.ts:53`. |
| C11 | OK | `src/lib/embudo-oferta.test.ts:76`; además: `grep -c 'paso: "' Funnel.tsx` → 0; `Funnel.tsx:80,113` `trackPixel("Lead")`/`("Schedule")`; la única línea `from "@/content/landing"` importa solo `pasoCelular`; `ScheduleStep.tsx` usa `pasoAgenda` solo para `sinConfigurarTitulo/Texto`. |
| C12 | OK | `git diff origin/dev...HEAD -- <los 9 archivos del Diagnóstico> ':(exclude).fabrica' \| wc -l` → 0; `embudo.test.ts` y `calificacion.test.ts` en verde dentro de `pnpm test`. |
| C13 | OK | Tras `pnpm build`, `PORT=3100 pnpm start`, 10 s: `/escritura/empezar` contiene `<title>Agenda tu demo de Escritura en un clic`, «Son 30 minutos por videollamada, con tu propia matriz si quieres.», «Estudio o empresa», «¿A quién le enviamos la invitación?», «Paso 1 de 7», `name="website"` (1 cada uno) y 0 de «Descubre qué tareas…» y «Diagnóstico gratuito · 30 minutos»; `/empezar` contiene «Descubre qué tareas de tu empresa puede hacer la IA por ti» y `<title>Diagnóstico gratuito de automatización con IA` (1 cada uno) y 0 «Estudio o empresa». `pkill -f "next start"` al final. |

### RF-47 · agenda y cita en Supabase (bloque 4)
| Cn | Resultado | Evidencia |
|---|---|---|
| C1–C3 | OK | `src/lib/calendly.test.ts:39,44,54`; `agendaDeOferta` en `src/lib/calendly.ts:75-79` (escritura nunca cae al enlace del Diagnóstico). |
| C4 | OK | `grep -c` en `ScheduleStep.tsx`: `process.env.NEXT_PUBLIC_CALENDLY_URL_ESCRITURA` 1 · `agendaDeOferta` 2 · `AgendaSinConfigurar` 2; `grep -A8 "<ScheduleStep" Funnel.tsx` muestra `oferta={oferta}`. |
| C5–C17 | OK | `src/lib/calendly-webhook.test.ts:337-626` (13 casos RF-47) en verde; código en `src/lib/calendly-webhook.ts` (`reservaEnSupabase`, `cancelacionEnSupabase`, `enSupabase`): RPC `lead_por_email` con el email en el cuerpo, `citas?on_conflict=id_externo` + `resolution=merge-duplicates`, PATCH a `leads` condicionado (`or=(etapa_venta.is.null,etapa_venta.in.(lead,calificado))`), salida `negocio:<lead_id>`, cancelación con `etapa_venta=eq.demo_agendada`, 202 si Supabase falla, HubSpot igual se intenta. Los casos C1–C8 de RF-25 siguen en el archivo y en verde. |
| C18 | OK | `grep -c "leerConfigSupabase(process.env)" src/app/api/calendly/route.ts` → 1; `grep -c "export const runtime" …` → 0. |
| C19 | OK | `src/lib/migracion-lead-por-email.test.ts:17` en verde; `supabase/migrations/20261216120000_lead_por_email.sql`: `language sql stable`, `set search_path = ''`, `revoke … from public, anon, authenticated`, `grant … to service_role`, sin `security definer`. |

### RF-48 · avisos de la demo (bloque 5)
| Cn | Resultado | Evidencia |
|---|---|---|
| C1–C11 | OK | `src/lib/avisos.test.ts:88-292` en verde; `src/lib/avisos.ts` (claves `aviso_cita:prospecto/dueno/cancelada:<id_externo>`, `aviso_dueno_sin_destinatario`, `aviso_no_encolado`, nunca lanza) y `src/content/email-escritura.ts` (textos §12.6, HTML escapado, `horaChile`/`diaChile`). |
| C12–C15 | OK | `src/lib/calendly-webhook.test.ts:704-784` en verde; `urlContactoCrm` lee solo `hs_object_id`; la reprogramación no avisa (`calendly-webhook.ts`, `if (cancelacion.rescheduled) return true` antes de fijar `avisos.cancelacion`). |
| C16 | OK | `EMAIL_AVISOS_DUENO` en `src/app/api/calendly/route.ts` → 1 línea (19); `leerConfigSupabase` en `src/app/api/recordatorios/pendientes/route.ts` → 1 línea (17); `process\.env` en `src/lib/avisos.ts` y `src/content/email-escritura.ts` → 0. |
| C17–C20 | OK | `src/lib/recordatorios.test.ts:429-515` en verde; `src/lib/recordatorios.ts` lee `citas?select=leads(email)&oferta=eq.escritura&estado=eq.agendada&inicio=…` (sin email en la URL) y responde 502 con `recordatorios_supabase_fallido` si Supabase falla. |
| C21 | OK | `git diff origin/dev...HEAD -- src/content/recordatorios.ts src/content/landing.ts ':(exclude).fabrica' \| wc -l` → 0. |

### RF-49 · `/escritura/gracias` y menú (bloque 6)
| Cn | Resultado | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/calendly.test.ts:69`; `rutaGracias` en `src/lib/calendly.ts:70-72`. |
| C2 | OK | `grep -c 'router.push("/gracias")' Funnel.tsx` → 0; `grep -c "rutaGracias(" Funnel.tsx` → 1. |
| C3–C8 | OK | `src/lib/escritura.test.ts:185-225` en verde; `armarGracias` en `src/lib/escritura-gracias.ts`; fachada `src/components/escritura/VideoYoutube.tsx` sin iframe antes del clic. |
| C9 | OK | `pnpm build`: `├ ○ /escritura/gracias`; `grep -c "armarGracias" src/app/escritura/gracias/page.tsx` → 2. |
| C10 | OK | `grep -c 'videoComoFuncionaYoutubeId: ""' src/config/publico.ts` → 1; `grep -c "NEXT_PUBLIC_VIDEO_COMO_FUNCIONA_YOUTUBE_ID" src/app/escritura/gracias/page.tsx` → 1. |
| C11–C12 | OK | `src/lib/sitio.test.ts` casos «C11 · el menú suma Escritura en un clic hacia /escritura» y «C12 · la etiqueta Escritura en un clic está tal cual en el diseño» en verde (la ubicación de esos casos es lo que hace fallar RF-45 · C13). |

### INT-1 · integración (bloque 7)
| Cn | Resultado | Evidencia |
|---|---|---|
| C1, C2 | OK | `src/lib/integracion-escritura.test.ts:341,355` en verde. |
| C3 | OK | Medido con `pnpm start` en 3100: `/`, `/escritura`, `/escritura/empezar`, `/escritura/gracias`, `/empezar` → 200 las cinco; `/` contiene `href="/escritura"` (1); `/escritura` contiene `href="/escritura/empezar?utm_source=sitio_web&amp;utm_medium=referral&amp;utm_content=escritura"` (1) y «Agendar una demo de 30 minutos» (1); `/escritura/empezar` «Paso 1 de 7» y «Estudio o empresa» (1 y 1); `/escritura/gracias` «Listo, tu demo está agendada», «Probar gratis 14 días mientras esperas» (1 y 1) y `<iframe` 0; `/empezar` con su titular y 0 «Estudio o empresa». |
| C4, C5 | OK | `src/lib/integracion-escritura.test.ts:379,412` en verde. |
| C6–C12 | OK | `src/lib/integracion-escritura.test.ts:443-645` en verde (recorrido completo con Supabase y HubSpot en memoria). |
| C13–C15 | OK | `src/lib/integracion-escritura.test.ts:720,754,783` en verde. |
| C16 | OK | Los 12 archivos corren dentro de `pnpm test`: 36 archivos / 402 pruebas, ningún `failed`. |

## Integración · las cuatro clases (`clase → Cn → OK/FAIL → evidencia`)
| Clase | Cn de la spec INT-1 | Resultado | Mi medición en el diff completo |
|---|---|---|---|
| navegación | C1, C2, C3 | **FAIL** | Los Cn pasan, pero la regla de la clase («cada enlace, botón o redirección entre pantallas de la tanda lleva a una página que existe en el repo al final») no: la pantalla de descarte «no es para ti» del flujo de la oferta tiene `href: "/escritura/videos"` (`src/lib/ofertas/escritura.ts:49`, mostrado por `DiscardScreen` desde `Funnel.tsx`); `Glob src/app/escritura/**/page.tsx` devuelve solo `page.tsx`, `empezar/page.tsx` y `gracias/page.tsx`; `curl -s -o /dev/null -w "%{http_code}" http://localhost:3100/escritura/videos` → **404**. La spec RN-17 (C7, S2) lo pide así y lo da por aceptable porque la oferta no se lanza hasta la tanda D (RF-56), pero el menú del sitio ya enlaza `/escritura` desde la Home (`src/content/sitio.ts`), así que al llegar a producción un visitante puede recorrer menú → `/escritura` → `/escritura/empezar` → descarte → 404. Lo demás de la clase está bien: `/escritura` entra por el menú, `/escritura/empezar` por `BotonAgendar`, `/escritura/gracias` por `rutaGracias`; `/empezar` sigue a `/gracias`. |
| permisos | C4, C5 | OK | Sin sesión ni roles en este producto (skill `stack-app`): las páginas nuevas son públicas por diseño; `POST /api/calendly` y `GET /api/recordatorios/pendientes` verifican la firma sobre el cuerpo crudo antes de tocar Supabase, HubSpot o la cola (C4 medido en la prueba; `calendly-webhook.ts` y `recordatorios.ts` sin cambio en ese orden); ningún archivo de pantalla importa `@/lib/supabase`, `@/lib/hubspot`, `@/lib/registroLead`, `@/lib/salidas`, `@/lib/avisos`… ni lee `process.env` que no sea `NEXT_PUBLIC_*` (C5). |
| estados | C6–C12, C16 | OK | Las transiciones de la tanda son las de RN-18: `etapa_venta` null/`lead`/`calificado` → `demo_agendada` al reservar y `demo_agendada` → `calificado` al cancelar (única vuelta atrás), decididas en el servidor (`calendly-webhook.ts`) y repetidas como filtro en la base; la UI solo captura y muestra. Recorrido de punta a punta con su test (C6–C11) e idempotente (C8). C12 cruza lo usado con las migraciones. |
| documentos | C13, C14, C15 | OK | Los dos avisos, la cancelación y el recordatorio de la demo se prueban con datos inventados y `fetch` simulado (`avisos.test.ts`, `calendly-webhook.test.ts`, `recordatorios.test.ts`, `integracion-escritura.test.ts`); ninguna llamada real a Supabase, HubSpot, Brevo ni n8n; `armarSalida` acepta las cargas (C14). |

## Alcance (archivo del diff → dentro / fuera)
`node scripts/fabrica/alcance.mjs verificar 74`:
```
CE1 OK · 179 archivos, todos en la spec o en .fabrica/tareas/74/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: CUMPLE
```
Los 37 archivos del diff (sin `.fabrica/`) están en la unión de las tablas §4: RF-45 (9: `src/content/escritura.ts`, `src/content/sitio.ts`, `src/lib/sitio.ts`, `src/lib/sitio.test.ts`, `src/lib/enlaces-saas.ts`, `src/config/publico.ts`, `src/app/escritura/page.tsx`, `src/components/escritura/BotonPruebaEscritura.tsx`, `src/lib/escritura.test.ts`) · RN-17 (`src/lib/ofertas/escritura.ts`, `src/lib/ofertas/escritura.test.ts`) · RF-46 (`src/app/escritura/empezar/page.tsx`, `Funnel.tsx`, `Encabezado.tsx`, `ContactStep.tsx`, `ScheduleStep.tsx`, `src/lib/embudo.ts`, `src/lib/lead.test.ts`, `src/lib/embudo-oferta.test.ts`) · RF-47 (`src/lib/calendly.ts`, `src/lib/calendly.test.ts`, `src/lib/calendly-webhook.ts`, `src/lib/calendly-webhook.test.ts`, `src/lib/salidas.ts`, `src/app/api/calendly/route.ts`, `supabase/migrations/20261216120000_lead_por_email.sql`, `src/lib/migracion-lead-por-email.test.ts`) · RF-48 (`src/content/email-escritura.ts`, `src/lib/avisos.ts`, `src/lib/avisos.test.ts`, `src/lib/recordatorios.ts`, `src/lib/recordatorios.test.ts`, `src/app/api/recordatorios/pendientes/route.ts`) · RF-49 (`src/lib/escritura-gracias.ts`, `src/components/escritura/VideoYoutube.tsx`, `src/app/escritura/gracias/page.tsx`) · INT-1 (`src/lib/integracion-escritura.test.ts`). **Todos dentro; ninguno fuera.** `src/lib/salidas.ts` cambia solo lo que RF-47 §4 permite (exporta `pedirSupabase` y su tipo; el parámetro `leerDatos` tiene por defecto el comportamiento de antes).

## Reglas duras
- `docs/decisiones-equipo.md`, `content/legal/**`, `docs/_md/**` (Spec), `docs/embudo-escritura/**` y `src/content/landing.ts`: `git diff --stat … \| wc -l` → 0. Intactos.
- Sin `.claude/`, `.github/`, `scripts/`, `package.json`, lockfile ni `next.config.ts` en el diff.
- Secretos: CE2 OK; `SUPABASE_SECRET_KEY`/`HUBSPOT_TOKEN` solo en los Route Handlers por `process.env`; ningún `NEXT_PUBLIC_` sensible (`NEXT_PUBLIC_SAAS_ESCRITURA_URL`, `NEXT_PUBLIC_CALENDLY_URL_ESCRITURA`, `NEXT_PUBLIC_VIDEO_COMO_FUNCIONA_YOUTUBE_ID` son valores públicos).
- `plataforma-datos`: el email nunca va en una URL de Supabase (RPC con el email en el cuerpo; `citas` filtrada por oferta/estado/hora); PostgREST con `fetch` y 1 reintento (`pedirSupabase`); Supabase antes que HubSpot y ninguno bloquea al otro; sin propiedades ni valores nuevos en HubSpot (solo lectura de `hs_object_id`); migración con `revoke`/`grant` a `service_role`, sin `security definer` ni políticas.
- `plataforma-automatizacion`: la app decide y arma los avisos; n8n solo transporta (cola `salidas`); webhooks verificados sobre el cuerpo crudo; ninguna llamada real en tests.
- `reglas-proyecto`: textos de la interfaz en `src/content/` (C12 de RF-45 y C1 de RF-48 lo prueban); descarte de la oferta en `src/lib/ofertas/escritura.ts`, calculado en el navegador; el descartado queda con `paso = preguntas` y su motivo; la persona sigue avanzando si falla un servicio (RF-46 · C10, RF-47 · C14, RF-48 · C15); `/empezar` no cambia (RF-46 · C12).
- `stack-app`: Route Handlers sin `export const runtime`; pruebas co-ubicadas en `src/lib/`; componentes de cliente sin módulos del servidor (INT-1 · C5).

## Comandos que corrí (y su resultado)
| Comando | Resultado |
|---|---|
| `git fetch origin dev` · `git diff --stat origin/dev...HEAD -- . ':(exclude).fabrica'` | 37 archivos, +4443 −131 |
| `node scripts/fabrica/alcance.mjs verificar 74` | CE1 OK · CE2 OK · CE3 OK · carril completo · CUMPLE |
| `test -d node_modules \|\| pnpm install --frozen-lockfile` | OK |
| `TZ=UTC pnpm test` | **Test Files 36 passed (36) · Tests 402 passed (402)** |
| `pnpm typecheck` | OK («Types generated successfully») |
| `pnpm lint` | OK: 0 errores, 20 avisos (la mayoría en `scripts/` y `.claude/hooks/`, que la tanda no toca; también avisos en `src/lib/avisos.test.ts` y `src/lib/escritura.test.ts`) |
| `pnpm build` | OK («Compiled successfully»); rutas `/escritura`, `/escritura/empezar`, `/escritura/gracias` |
| `PORT=3100 pnpm start` + `curl` (RF-46 · C13, INT-1 · C3) | las 5 páginas 200 y todos los textos como se pide (detalle arriba); `/escritura/videos` → 404 |
| Script propio sobre `@/content/escritura` contra el tramo §12 (RF-45 · C1) | 110 textos; fuera del tramo: `gracias.videoBoton` «Ver el video»; fuera del documento entero: ninguno |
| Los `grep`/`git diff` de RF-45 · C13/C14, RN-17 · C11, RF-46 · C11/C12, RF-47 · C4/C18, RF-48 · C16/C21, RF-49 · C2/C9/C10 | como se detalla en cada fila |

## Cada FAIL con su causa y archivo
1. **RF-45 · C1 — `src/content/escritura.ts` (`gracias.videoBoton`) y `src/lib/escritura.test.ts:41-46`.** «Ver el video» no está en el tramo §12 del diseño (solo en §10, línea 240). La prueba se escribió contra el documento entero, como pide RF-49 · S8, pero RF-45 · C1 sigue exigiendo el tramo §12. Las dos specs chocan (la spec INT-1 lo dijo en su P1) y nadie lo resolvió antes de construir el bloque 6. Lo arregla una decisión del responsable: (a) sumar «Ver el video» a §12.5 del diseño, o (b) cambiar RF-45 · C1 para que compare con el documento entero. No es un error del producto: el texto es el del diseño.
2. **RF-45 · C13 — `src/lib/sitio.test.ts` (líneas +87 a +115).** Los casos C11 y C12 de RF-49 van en un `describe` nuevo fuera de `describe("sitio · textos literales del copy v3"`; el criterio exige que los cambios de ese archivo queden solo dentro de ese `describe` (INT-1 · S4 lo anticipó). Severidad baja: las pruebas pasan; es mover dos casos.
3. **INTEGRACIÓN · navegación — `src/lib/ofertas/escritura.ts:49`.** Enlace a `/escritura/videos`, página que no existe en el repo al cierre de la tanda (404 medido). La Spec RN-17 lo pide y RF-56 (tanda D) la construirá; pero con el menú del sitio ya enlazando `/escritura`, el camino al 404 queda abierto para un visitante real al desplegar. Decisión del responsable (DF-003): aceptar el hueco hasta la tanda D, o pedir un destino provisorio.

Nada más en FALLA. El riesgo de la tanda es alto por la migración (`supabase/migrations/`): el PR lo mezcla el responsable de todos modos.

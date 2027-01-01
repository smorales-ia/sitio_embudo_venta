VEREDICTO: FALLA

INTEGRACIÓN: FALLA

# Auditoría ciega · tarea 152 · modo tanda · vuelta 1

- Rama `fabrica/152-campana-correo-b-s2` · cabeza `b99272e` · base `origin/dev` (merge-base `4295891`).
- Leí solo las cuatro specs (`01-spec-RF-64.md`, `01-spec-RF-63.md`, `01-spec-RN-26.md`, `01-spec-INT-1.md`), la Spec por el
  mapa (§1.1, §2.6 RN-13, §2.7, §2.7.1), el diseño `docs/campana-marketing/01-diseno-construccion.md` (§3 a §6.8) y el código del diff.
- Un solo FAIL, reproducible con un comando: **INT-1 · C12 (segunda parte)**. Todo lo demás (RF-64 · C1–C12, RF-63 · C1–C16,
  RN-26 · C1–C11, INT-1 · C1–C11 y C13) está OK. Las cuatro clases de integración, medidas por mí sobre el código, funcionan;
  la línea `INTEGRACIÓN: FALLA` sale del alcance de INT-1 (una línea cambiada que su §3 NO prohíbe y que C12 mide), no de un
  defecto de navegación, permisos, estados ni documentos. Sergio decide si entra así (DF-003).

## Diff auditado

`git diff origin/dev...HEAD -- . ':(exclude).fabrica'` → 15 archivos, +3254 / −37:

| Archivo | Alcance |
|---|---|
| `src/content/email-campana.ts` · `.test.ts` | dentro (RF-64 §4) |
| `src/content/email-s1.ts` | dentro (RF-64 §4: solo `export` de `ERRORES_CORREO_3`) |
| `src/lib/email/token.ts` · `src/lib/enlaces-saas.test.ts` | dentro (RF-63 §4) |
| `src/lib/correos/asistencia.ts` · `.test.ts` | dentro (RF-63 §4, INT-1 §4) |
| `src/lib/salidas.ts` · `src/app/api/salidas/pendientes/route.ts` | dentro (RF-63 §4) |
| `src/app/api/cita/asistencia/route.ts` · `src/app/cita/asistencia/page.tsx` | dentro (RF-63 §4) |
| `src/lib/correos/secuencia-diagnostico.ts` · `.test.ts` | dentro (RN-26 §4) |
| `src/lib/integracion-asistencia.test.ts` | dentro (INT-1 §4) |
| `src/lib/integracion-campana.test.ts` | archivo dentro (INT-1 §4), **una línea fuera** (INT-1 §3 NO y C12; ver FAIL) |

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 152`, salida literal)

```
CE1 OK · 107 archivos, todos en la spec o en .fabrica/tareas/152/
CE2 OK · ninguna línea agregada con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: CUMPLE
```

(El aviso de tamaño de `revisor-ux.md` no lo trae este diff: `.claude/` no cambia en la rama.)

## Comandos del gate, corridos por mí sobre la cabeza de la tanda

| Comando | Resultado |
|---|---|
| `test -d node_modules \|\| pnpm install --frozen-lockfile` | rc 0 |
| `pnpm typecheck` | rc 0 (`next typegen` + `tsc --noEmit`) |
| `pnpm lint` | rc 0 · 0 errores, 25 avisos, **ninguno en un archivo del diff** |
| `TZ=UTC pnpm test` | rc 0 · `Test Files 62 passed (62)` · `Tests 754 passed (754)` |
| `pnpm build` | rc 0 · aparecen `ƒ /api/cita/asistencia` y `◐ /cita/asistencia` |
| `pnpm spec:check` | rc 0 |
| `pnpm test:hooks` | rc 0 |

## RF-64 · textos de S2, del aviso y de `/cita/asistencia` (bloque 1)

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/content/email-campana.test.ts:71` lee el diseño del disco (`readFileSync`, línea 42) y compara cada texto; en verde en `pnpm test`. Contraste manual: `email-campana.ts:33-52` = diseño §6.8 líneas 328-338; `:85-143` = §6.1-§6.3 |
| C2 | OK | test `:102`; `email-campana.ts:85-109` (asunto, lista ordenada, frase `documentos`, cierre; sin `enlaceAgenda`) |
| C3 | OK | test `:126`; `PRIMER_PASO` solo trae `documentos` (`email-campana.ts:69-72`, `:105`) |
| C4 | OK | test `:139`; `email-campana.ts:113-128` (`negrita` «Una idea mientras tanto:», botón «Elegir otra hora») |
| C5 | OK | test `:151`; `email-campana.ts:139` usa `ERRORES_CORREO_3[d.proceso ?? "otro"].bloque` |
| C6 | OK | test `:164`; `conEmpresa` (`email-campana.ts:81`) y asuntos sin nombre (`:85`, `:113`) |
| C7 | OK | test `:179`; `armarCorreoS2` usa `pieTexto`/`pieHtml` de S1 (`email-campana.ts:160`, `:172`) |
| C8 | OK | test `:189`; `escapar` en saludo, bloques y aviso (`:168-169`, `:258-263`) |
| C9 | OK | test `:205`; `TOTAL_CORREOS_S2 = 3`, `codigoCorreoS2`, `throw` en `:156` |
| C10 | OK | test `:227`; `armarAvisoAsistencia` (`email-campana.ts:226-268`): rótulos, botones, cierre, sin pie; asunto sin empresa en `:233` |
| C11 | OK | test `:254`; `pantallaAsistencia.antes.botones` es el mismo arreglo que lee el aviso (`:229`) |
| C12 | OK | `git diff origin/dev...HEAD -- src/content/email-s1.ts ':(exclude).fabrica'` → solo `-const ERRORES_CORREO_3…` / `+export const ERRORES_CORREO_3…`; `email-s1.test.ts` dentro de los 62 archivos en verde |

## RF-63 · asistencia en un clic (bloque 2)

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/correos/asistencia.test.ts:213`; `USOS_TOKEN = ["agendar","baja","saas","asistencia"]` (`src/lib/email/token.ts:14`) |
| C2 | OK | test `:225` y `:251`; `pasadaAvisoAsistencia` encola con clave `aviso_asistencia:<cita>` y después `PATCH` `asistio_aviso_en` (`asistencia.ts:204-240`); `pendientes/route.ts:24` pasa `EMAIL_AVISOS_DUENO` |
| C3 | OK | test `:277`; `tocaAviso` exige `desdeElFin >= 30 min` (`asistencia.ts:105-106`) |
| C4 | OK | test `:290`; marca comparada con `inicio` (`:107-108`); si el `PATCH` falla no se marca y la clave se repite (`:241-252`) |
| C5 | OK | test `:313`; carga sin `cabeceras` (`:153-159`); `armarSalida` → `{}` (test `:335-338`) |
| C6 | OK | test `:341`; `enlaceBoton` con `t`, `r`, `utm_source=email`, `utm_content=aviso-asistencia` (`asistencia.ts:112-120`) |
| C7 | OK | test `:361`; `tocaAviso` descarta `oferta !== diagnostico`, `estado !== agendada` y `> 72 h` (`:101-106`) |
| C8 | OK | test `:378`; log `aviso_asistencia_sin_destinatario` y `return` antes de leer (`:181-185`) |
| C9 | OK | test `:394`; logs `aviso_asistencia_supabase_fallido` / `aviso_asistencia_no_encolado` solo con ids (`:191-231`) |
| C10 | OK | test `:412`; `PATCH …&asistio=is.null&select=id` con `{ asistio, asistio_en }` (`:321-329`) |
| C11 | OK | test `:426`; `PATCH` vacío → lectura → `ya_marcada` (`:336-346`) |
| C12 | OK | test `:438`; 401 (`:311-312`), 400 con zod (`:313-314`), 404 (`:343`), todo antes o sin `fetch` |
| C13 | OK | test `:464`; `manejarAsistencia` solo escribe `asistio`/`asistio_en`, nunca `salidas` ni otro host |
| C14 | OK | test `:484`; 503 `asistencia_sin_config` (`:281-284`), 502 `asistencia_supabase_fallido` con `lead_id` (`:286-297`) |
| C15 | OK | test `:507` (`:512-513` sin `GET` ni `runtime`); ruta: 303 con `resultado` o con el mismo `t` (`route.ts:37-45`, `resultadoPantalla` `:384-391`) |
| C16 | OK | test `:569`; `page.tsx`: `method="post"` (`:33`), `action="/api/cita/asistencia"`, `t`/`origen=pagina` (`:34-35`), `name="r"` `si`/`no` (`:36-41`), `robots.index: false` (`:10`); sin `supabase` ni `fetch(` |

## RN-26 · rama de S2 y silencio hasta el fin de la cita (bloque 3)

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `secuencia-diagnostico.test.ts:540`; `decisionS2` calla hasta `fin + 2 h` (`secuencia-diagnostico.ts`, `S2_SILENCIO_MS`, `if (ahoraMs < fin + S2_SILENCIO_MS) return null`) y una marca anterior al inicio no cuenta (`marcaEn >= cita.inicio`) |
| C2 | OK | test `:567`; clave `secuencia:<lead>:s2-e1:<cita>`, `marcaDelEnvioS2(true)` = `{ correo_ultimo_envio, correo_estado: "terminado" }`, evento `enviado` |
| C3 | OK | test `:611`; `s2-e2` primero, `s2-e3` solo con `s2-e2` enviado y `ahora >= fin + 3 d`; `termina: numero !== 2` |
| C4 | OK | test `:647`; `marcaValida` exige `marcaEn <= fin + 72 h` |
| C5 | OK | test `:664`; `{ tipo: "terminar" }` desde `fin + 15 d` → `PATCH` `{ correo_estado: "terminado" }` sin salida |
| C6 | OK | test `:682` (`:685-689`); `utmCorreoS2` = `utm_source=email&utm_medium=s2&utm_content=<código>`; cabeceras de S1 (`armarSalidaCorreo`) |
| C7 | OK | test `:739`; `urlLeadsS2` + `decisionS2` (consentimiento, estados `""`/`agendo`, `correo_secuencia = s2`, `CITA_OCUPA`) |
| C8 | OK | test `:759`; `enHorarioHabil` en la pasada y `puedeRecibirMarketing` en `decisionS2` |
| C9 | OK | test `:773`; `citaActual` = inicio más tardío; `enviados` filtra `en >= fin` de esa cita |
| C10 | OK | test `:789`; `entregarCorreo`: encola → marca → evento (RO-06); si encolar falla, log con `lead_id` y código, sin `PATCH` |
| C11 | OK | `git diff origin/dev...HEAD --stat -- src/lib/recordatorios.ts src/content/recordatorios.ts src/lib/correos/segmentos.ts src/lib/correos/frecuencia.ts ':(exclude).fabrica'` → vacío |

## INT-1 · integración de la tanda (bloque 4)

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/integracion-asistencia.test.ts:536`, en verde |
| C2 | OK | test `:553`; `mensajeBrevoSalida` sobre la salida real |
| C3 | OK | test `:598`; rutas reales `POST /api/cita/asistencia` y `armarPantallaAsistencia` |
| C4 | OK | test `:626` |
| C5 | OK | test `:643` |
| C6 | OK | test `:660` |
| C7 | OK | test `:673`; la unión está en `asistencia.ts:345-363` (`marcaDeReunionAnterior` + segundo `PATCH` con `asistio_en=eq.<leído>`) |
| C8 | OK | test `:719` |
| C9 | OK | test `:749`; `leadDelToken` real |
| C10 | OK | test `:770` (`:812` sin `GET`); 401 con otra clave sin tocar Supabase |
| C11 | OK | test `:815` (`:845` compara los logs contra emails, nombre, teléfono y los dos secretos generados con `randomBytes`, `:23-25`) |
| C12 | **FAIL** | Primera parte OK (Felipe → `s3`/`terminado`, `integracion-campana.test.ts` en verde). **Segunda parte falla:** `git diff origin/dev...HEAD -- src/lib/integracion-campana.test.ts ':(exclude).fabrica'` da tres líneas `+`/`-`, y una **no contiene `FELIPE`**: `+    if (RESERVADOS.has(columna) \|\| columna.includes(".")) return true; // \`citas.estado=…\` filtra el incrustado, no la fila` (`src/lib/integracion-campana.test.ts:148`, commit `bbcb7fd`). Ver «FAIL» abajo |
| C13 | OK | Primer comando: cubierto por `TZ=UTC pnpm test` (62/62 archivos, 754 tests, sin `failed`). Segundo: `git diff --name-only origin/dev...HEAD -- 'n8n' 'supabase/migrations' 'content/legal' 'docs/_md' … ':(exclude).fabrica'` (lista exacta de la spec) → vacío |

### Las cuatro clases de integración (mi medición sobre el diff completo)

| Clase | Cn de la spec | Veredicto | Evidencia |
|---|---|---|---|
| navegación | C3, C9 | OK | Cada salto llega a una página que existe en la rama: aviso → `src/app/cita/asistencia/page.tsx`; formulario → `src/app/api/cita/asistencia/route.ts`; 303 → `/cita/asistencia?resultado=…`; `s2-e2`/`s2-e3` → `src/app/agendar/page.tsx`; pie → `src/app/email/baja/page.tsx`, `src/app/legal/privacidad/page.tsx` (todos listados con `ls`). La pantalla nueva tiene su entrada desde el aviso (`asistencia.ts:144-145`). `pnpm build` la compila (`◐ /cita/asistencia`) |
| permisos | C10 | OK | Sin sesión ni roles (skill `stack-app`); cada puerta la protege lo suyo: token por uso (`token.ts:14`, `leerToken(…, "asistencia")` en `asistencia.ts:311`), zod en `r` (`:313`), ruta solo `POST` (`grep ^export route.ts` → solo `POST`), firma HMAC en `/api/salidas/pendientes` (test `:770`, 401 con otra clave). Ningún `"use client"` en los archivos tocados |
| estados | C1, C4–C7, C11, C12 | OK en lo funcional · **C12 FAIL por alcance** | Transiciones las decide el servidor: `asistio` null → true/false solo en `manejarAsistencia`; `correo_estado agendo → terminado` solo en `pasadaS2`; `s2 → s3` en `segmentos.ts` (sin cambios). Recorrido punta a punta en `integracion-asistencia.test.ts` (C4–C7). La UI solo muestra (`page.tsx` sin `fetch`) |
| documentos | C2, C8 | OK | Aviso y correos de S2 se arman con datos inventados y `fetch` simulado (`vi.stubGlobal("fetch")`, `:259`); Supabase ficticio `abcdefghijklmnopqrst.supabase.co`; ningún archivo del diff nombra `ymoppdobhtffxoojkskt`, `api.brevo.com` ni `graph.*` (Grep vacío); `api.hubapi.com` solo en aserciones `not.toContain` |

## Reglas duras

| Regla | Resultado |
|---|---|
| Spec (`docs/_md/**`) y mapa intactos | OK (no están en el diff; `pnpm spec:check` rc 0) |
| `docs/decisiones-equipo.md`, `content/legal/`, `src/config/empresa.ts` sin cambios | OK (no están en el diff) |
| Textos de la interfaz y de los correos solo en `src/content/` | OK: `page.tsx` y `asistencia.ts` leen `pantallaAsistencia`/`armarAvisoAsistencia`; `secuencia-diagnostico.ts` lee `armarCorreoS2` |
| Sin secretos en código, tests o `NEXT_PUBLIC_*` | OK: CE2 OK; secretos de los tests generados con `randomBytes` (`integracion-asistencia.test.ts:23-25`) o marcadores (`sb_secret_x`) |
| n8n no decide; `salidas.ts` sin HubSpot ni adaptador; hosts solo donde corresponde | OK: `src/lib/n8n-sin-negocio.test.ts` dentro de los 62 en verde; `salidas.ts` solo suma `import { pasadaAvisoAsistencia }` |
| Supabase por PostgREST con `fetch`, email nunca en la URL | OK: `asistencia.ts` filtra por `id=eq.<uuid>`; los logs llevan `lead_id`/`cita` |
| Ninguna migración, workflow ni propiedad de HubSpot nueva (Spec §2.7) | OK (C13 b vacío; `asistio` no encola al CRM) |
| Sin `runtime` en Route Handlers (Next 16 + `cacheComponents`) | OK (`route.ts` solo exporta `POST`) |
| Dependencias | OK (`package.json`/lockfile fuera del diff) |

## FAIL

### INT-1 · C12 (segunda parte) · `src/lib/integracion-campana.test.ts:148`

- **Qué pide la spec:** «con `git diff origin/dev...HEAD -- src/lib/integracion-campana.test.ts ':(exclude).fabrica'`, cada línea
  que empieza con `+` o `-` … contiene `FELIPE`». Y su §3 NO: «Cambiar otra línea de `src/lib/integracion-campana.test.ts` … Si
  otra prueba existente falla por la tanda, es hallazgo para el aprobador, no se ajusta aquí».
- **Qué hay:** el diff trae tres líneas `+`/`-`. Dos cumplen (la aserción de Felipe y `conSecuencia(FELIPE, "s3")`). La tercera
  cambia el modelo de PostgREST en memoria de ese test: `+ if (RESERVADOS.has(columna) || columna.includes(".")) return true;`.
- **Por qué pasó (medido):** la rama S2 nueva filtra los incrustados con columnas con punto (`citas.estado=in.(…)`,
  `correo_eventos.tipo=eq.enviado`, `secuencia-diagnostico.ts`, `urlLeadsS2`); el modelo viejo trataba toda columna como filtro
  de la fila y dejaba la lista vacía, así que el test de #151 habría quedado rojo sin ese cambio. El comportamiento simulado es
  el de PostgREST, pero la spec lo excluye expresamente y el criterio lo mide.
- **Cómo lo comprueba otro:** correr el `git diff` de arriba y filtrar `^[+-]` sin `+++`/`---`: una línea sin `FELIPE`.
- **Salidas posibles (las decide Sergio o el aprobador, no yo):** aceptar la línea como hallazgo del aprobador con razón escrita
  (DF-003), o rehacer el bloque 4 para que el modelo de `integracion-campana.test.ts` no cambie.

## Observaciones (no son FAIL: ningún criterio las mide)

1. `email-campana.ts:232`: si el lead no tiene nombre, el asunto del aviso usa su **email** («¿Asistió ana@… de …?»). Ni el diseño
   §6.7 ni RF-64 (S3 habla solo de la empresa) dicen qué va sin nombre; es un texto decidido por un agente. Va solo a Sergio
   (`EMAIL_AVISOS_DUENO`), no a un lead ni a una URL, así que no rompe RN-13 ni la ley 21.719. Queda como pregunta de producto.
2. Los 25 avisos de `pnpm lint` son de archivos que la rama no toca.
3. `brain:check` avisa que `.claude/agents/revisor-ux.md` tiene 61 líneas (máximo 60); no es de este diff.
4. Pasos de Sergio que la spec deja fuera del PR (INT-1 §6): `EMAIL_AVISOS_DUENO` en Railway production; al encender, un aviso por
   cada cita del Diagnóstico terminada en las últimas 72 h; columna «Estado» de RF-63, RF-64 y RN-26 en la Spec y `pnpm spec:mapa`.

VEREDICTO: PASA
Tarea 74 · reparación de la auditoría ciega de la tanda B (RF-45 · C1, RF-45 · C13, INT-1 · navegación) · vuelta 1 · auditor ciego · segunda pasada · 19-dic-2026

Medido sobre la cabeza de la rama `ccr-849a9bab-dkwhwd` (commit `afc9547`; el último commit de código es `a668ea8`, los
posteriores son solo informes de `.fabrica/`) contra `origin/dev` (`8bf52b5`, que es también la merge-base: la rama está al
día). Diff de código: `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` → **4 archivos, +34 −14**, exactamente los
cuatro de la tabla §4 de `01-spec-reparacion.md`. Leí solo `01-spec-reparacion.md`, `08-auditoria.md` (mi auditoría
anterior), `01-spec-RF-45.md`, `01-spec-RN-17.md`, `01-spec-INT-1.md`, el código, el diff y las reglas; ninguno de los
informes `02`–`07` con sufijo `-reparacion`. Un comando mío que nombró la carpeta de la tarea lo bloqueó la ceguera y no lo
rodeé (la pregunta se respondió sin ella).

## Resumen
- **Los tres puntos de `08-auditoria.md` quedaron cerrados** (detalle abajo): RF-45 · C1 OK (medido contra el tramo §12),
  RF-45 · C13 OK con el supuesto S4 aceptado y razonado, clase «navegación» PASA (`/escritura/videos` → 307 → `/escritura`).
- **C1 a C10 de la reparación: 10 de 10 OK**, medidos por mí con comandos (tabla abajo).
- **Nada de la tanda B se rompió:** `pnpm test` 36 archivos / 408 pruebas en verde (402 de la tanda + 2 de esta reparación
  + 4 que entraron a `dev` después de mi primera auditoría); RN-17 · C7 y los 4 casos de RF-41 en verde y, además, medidos
  en vivo; `/empezar`, `src/lib/embudo.ts` y el resto del Diagnóstico no están en el diff.
- **CE1 a CE3 OK** (CE4 no aplica). Gate completo medido por mí, 7 de 7 pasos en verde.
- Dos observaciones que no son FAIL (al final): la «Verifica» de C3 repite la letra de RF-45 · C13 y choca con S4 del
  mismo documento; y el carril que calcula `alcance.mjs` es `sin-ui`, no el `completo` que la spec esperaba.

## 1. Los tres puntos de `08-auditoria.md`
| Punto | Resultado | Evidencia |
|---|---|---|
| RF-45 · C1 — «Ver el video» fuera del tramo §12 | **CERRADO · OK** | El tramo §12 va de la línea 274 (`## 12. Textos literales…`) a la 376 (`## 13.`); el diff cambia solo la línea 333 (§12.5, viñeta de `gracias`), que ahora dice `…con fachada y botón **gracias.videoBoton:** «Ver el video»)`. Medido aparte con `sed … \| awk '/^## 12\. Textos literales/{f=1} /^## 13\./{f=0} f' \| grep -n "Ver el video"` → 1 línea. La prueba `src/lib/escritura.test.ts:46-51` compara ahora contra `tramo12` (calculado en 21-25), no contra `diseno`; corre en verde («RF-45 · C1 · cada texto de src/content/escritura.ts está tal cual en 01-diseno-construccion.md §12»). El cambio al diseño tiene la respuesta (a) del responsable citada en la spec §2. |
| RF-45 · C13 — casos de RF-49 en un `describe` suelto | **CERRADO · OK (acepto S4)** | `grep -c 'describe("sitio · menú con Escritura en un clic' src/lib/sitio.test.ts` → 0 (rc 1). Los casos «C11 · el menú suma Escritura en un clic hacia /escritura» y «C12 · la etiqueta Escritura en un clic está tal cual en el diseño» están en `src/lib/sitio.test.ts:111-132`, dentro de `describe("sitio · textos literales del copy v3"` (línea 101). El cotejo «tal cual» filtra por `href !== "/escritura"` (línea 146), como C13 pedía, y sigue recorriendo `whatsapp`, `menuSitio`, `pieSitio`, `home`, `documentos` con `> 100` textos y `faltan = []`. **Sobre S4:** lo acepto. C13 nació como regla de alcance sobre el cambio de la tanda B a `sitio.test.ts» («nada más cambia», §4 de RF-45) para que RF-45 y RF-49 no desparramaran casos; ese diff ya está en `dev`. Leer «solo dentro de ese describe» como prohibición permanente dejaría a cualquier tarea futura sin poder sumar una prueba a ese archivo, y la propia reparación necesita una (C5/C6) sobre `redirects()`, que no es un texto del copy v3 y no tendría sentido dentro de ese `describe`. Lo que queda fuera del `describe` en este diff es exactamente lo que S4 declara: `import { existsSync … }` (línea 1) y `describe("sitio · desvío provisorio de /escritura/videos (RF-56, tanda D)"` (87-99). El hallazgo original (los casos de RF-49 sueltos) sí está cerrado. |
| INT-1 · navegación — 404 en `/escritura/videos` | **CERRADO · PASA** | `next.config.ts:28`: `{ source: "/escritura/videos", destination: "/escritura", permanent: false }` con comentario que nombra RF-56 y la tanda D. Medido sirviendo el build (`PORT=43803 pnpm start`): `curl -s -D - -o /dev/null http://localhost:43803/escritura/videos` → `HTTP/1.1 307 Temporary Redirect` · `location: /escritura`; siguiendo el desvío (`curl -L`) → `final=200 url=…/escritura`. El `href` del descarte sigue siendo `/escritura/videos` (`src/lib/ofertas/escritura.ts:49`), así que el camino menú → `/escritura` → `/escritura/empezar` → descarte → botón ya no termina en un 404 sino en la landing que explica cómo funciona. El resto de la clase sigue igual que en mi auditoría anterior (ver C10 abajo). |

## 2. Criterios C1 a C10 de `01-spec-reparacion.md`
| Cn | Resultado | Evidencia |
|---|---|---|
| C1 | OK | Tramo §12 (líneas 274–376) contiene «Ver el video» (línea 333, única línea cambiada del documento: `git diff -U0` → `@@ -333 +333 @@`). Prueba «C1 · el tramo §12 del diseño trae «Ver el video»» en verde (`escritura.test.ts:41-44`). |
| C2 | OK | `escritura.test.ts:46-51`: `textos({ ...contenido })` (todos los exports de `@/content/escritura`, salvo `href`), `≥ 50`, `faltan` contra `tramo12` → `[]`. Caso «RF-45 · C1 · … §12» en verde. |
| C3 | OK | `grep -c 'describe("sitio · menú con Escritura en un clic' src/lib/sitio.test.ts` → 0. C11 y C12 dentro de `describe("sitio · textos literales del copy v3"` (`sitio.test.ts:101-132`). El diff del archivo, fuera de ese `describe`, trae solo el import y el `describe` del desvío que S4 declara (ver observación 1). |
| C4 | OK | `sitio.test.ts:146`: `menuSitio.items.filter((i: { href: string }) => i.href !== "/escritura")`; sigue recorriendo `whatsapp, menuSitio, pieSitio, home, documentos`; `> 100`; `faltan` → `[]`. Caso «cada texto de src/content/sitio.ts está tal cual en docs/contenido/sitio-iapro-v3.md» en verde. |
| C5 | OK | `test -f src/app/escritura/videos/page.tsx` → no existe. `next.config.ts:28`: una sola regla con `source: "/escritura/videos"`, `destination: "/escritura"`, `permanent: false`. Caso «C5/C6 · el desvío existe mientras no haya página y se retira cuando la hay» en verde (`sitio.test.ts:92-98`, rama `if`). |
| C6 | OK (rama latente) | `sitio.test.ts:90` calcula `existsSync(new URL("../app/escritura/videos/page.tsx", import.meta.url))` (= `src/app/escritura/videos/page.tsx`) y en `else` exige `desvios` → `[]`. Hoy corre la rama `if`; la `else` es la que frenará el gate de la tanda D si deja el desvío. Es exactamente lo que el criterio pide («el mismo caso, con su rama else»). |
| C7 | OK | Los 4 casos de «sitio · redirecciones de next.config.ts (RF-41)» en verde (verbose: «/ ya no redirige», «las URL viejas del WordPress…», «/ig sigue llevando a /empezar con los UTM de la bio», «ninguna redirección toca /empezar, /documentos ni las rutas de API»). En vivo: `/ig` → 307 `/empezar?utm_source=ig_bio&utm_medium=social`; `/abogados/x` → 307 `/documentos`; `/blog/post` → 307 `/`; `/gracias`, `/documentos`, `/api/salud` → 200 sin redirección. |
| C8 | OK | `git diff origin/dev...HEAD -- src/lib/ofertas/escritura.ts src/lib/ofertas/escritura.test.ts ':(exclude).fabrica' \| wc -l` → **0**. `grep -rn "/escritura/videos"` fuera de `docs/`, `.fabrica/`, `node_modules`, `.next`: `src/lib/ofertas/escritura.ts:49`, `src/lib/ofertas/escritura.test.ts:143,257`, `src/lib/sitio.test.ts:87,89,90,94`, `next.config.ts:25,28` y la skill `stack-app` (que ya lo nombraba). |
| C9 | OK | Medido por mí (no leo `04-gate.json`): `pnpm typecheck` OK · `pnpm lint` 0 errores (19 avisos, ninguno en los 4 archivos del diff) · `TZ=UTC pnpm test` 36/36 · 408/408 · `pnpm build` rc 0 con `○ /escritura`, `○ /escritura/empezar`, `○ /escritura/gracias` en la tabla y **sin** `/escritura/videos`. |
| C10 | OK | `pnpm build` + `PORT=43803 pnpm start` (puerto libre elegido con `net.createServer`), 10 s: `/escritura/videos` → **307** `location: /escritura`; `/escritura`, `/escritura/empezar`, `/escritura/gracias`, `/empezar` → **200** (y `/` → 200). Servidor apagado por PID: `kill 8150` (`next-server (v16.4.6)`) y `kill 7620` (padre); `pgrep -af 'next-server\|next start'` → 0; el puerto quedó cerrado. |

## 3. ¿Se rompió algo de la tanda B?
- **No.** `TZ=UTC pnpm test`: 36 archivos / 408 pruebas, ningún `failed`. En verbose, los tres archivos tocados o
  vecinos (`sitio.test.ts`, `escritura.test.ts`, `ofertas/escritura.test.ts`): 3 archivos / 49 pruebas en verde.
- **RN-17 · C7:** «C7 · no es para ti lleva a los videos» en verde; `src/lib/ofertas/escritura.ts:49` sin cambio (C8).
- **RF-41:** los 4 casos en verde y las redirecciones medidas en vivo (C7 arriba). El desvío nuevo quedó entre `/abogados`
  y `/ig`, sin tocar ninguna regla existente.
- **Diagnóstico:** el diff no toca `/empezar`, `src/lib/embudo.ts`, `src/content/landing.ts` ni nada de
  `src/components/funnel/`; `embudo.test.ts` y `calificacion.test.ts` corren dentro del `pnpm test` verde.
- **INT-1 · C3 (textos servidos):** `/` tiene `href="/escritura"` (1); `/escritura` tiene el enlace de la demo con los UTM
  del sitio (1) y «Agendar una demo de 30 minutos» (1); `/escritura/empezar` «Paso 1 de 7» (1) y «Estudio o empresa» (1);
  `/escritura/gracias` «Listo, tu demo está agendada» (1), «Probar gratis 14 días mientras esperas» (1), `<iframe` (0);
  `/empezar` con su titular del Diagnóstico (1) y «Estudio o empresa» (0). Igual que en mi auditoría anterior.

## 4. Clase «navegación» de INT-1
**PASA.** Regla de la clase: cada enlace, botón o redirección entre pantallas de la tanda lleva a una página que existe.
El único destino que fallaba (`/escritura/videos`, 404) hoy responde 307 hacia `/escritura`, que existe y responde 200
(medido sirviendo la app, C10). Los demás caminos (menú → `/escritura` → `BotonAgendar` → `/escritura/empezar` →
`rutaGracias` → `/escritura/gracias`; `/empezar` → `/gracias`) siguen como los medí el 16-dic. Las otras tres clases
(permisos, estados, documentos) no las toca este diff: ningún archivo de servidor, de Supabase, de la cola ni de correos
cambió (los 4 archivos del diff son un `.md`, `next.config.ts` y dos tests), y sus pruebas siguen en el `pnpm test` verde.

## 5. Alcance (`node scripts/fabrica/alcance.mjs verificar 74`)
```
CE1 OK · 20 archivos, todos en la spec o en .fabrica/tareas/74/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```
Archivo del diff → dentro / fuera:
- `docs/embudo-escritura/01-diseno-construccion.md` → **dentro** (§4 fila 1, R1; solo la línea 333 de §12.5).
- `next.config.ts` → **dentro** (§4 fila 4, R3; solo la regla del desvío y su comentario).
- `src/lib/escritura.test.ts` → **dentro** (§4 fila 2, R1).
- `src/lib/sitio.test.ts` → **dentro** (§4 fila 3, R2, más el `describe` de C5/C6 que S4 declara).
Ninguno fuera. Lo del alcance NO está intacto: `/escritura/videos` no se construyó (`src/app/escritura/videos/` no
existe); ningún texto de interfaz ni `href` de `src/lib/ofertas/escritura.ts` cambió (C8); `/empezar` y `src/lib/embudo.ts`
no están en el diff; `enlaces-saas.ts` no está en el diff.

## 6. Reglas duras
- `docs/decisiones-equipo.md`, `content/legal/**`, `docs/_md/**` (Spec) y `src/content/landing.ts`: no están en el
  diff (`git diff --stat` lista solo los 4 archivos de arriba). Intactos (R4 y `reglas-proyecto` §auditor).
- `docs/embudo-escritura/01-diseno-construccion.md` sí cambia, una línea de §12.5: lo pide el alcance SÍ (R1) con la
  respuesta (a) del responsable citada en la spec §2; es el documento fuente de los textos de la oferta, así que el texto
  de `gracias.videoBoton` sigue siendo literal del documento, como exige `reglas-proyecto` §Textos.
- Sin `.claude/`, `.github/`, `scripts/`, `package.json`, lockfile ni migraciones en el diff. **`next.config.ts` es
  configuración del framework (riesgo alto por contrato):** el PR lo mezcla el responsable, no el auto-merge; no es un
  FAIL, es el camino previsto.
- Secretos: CE2 OK; el diff no agrega ninguna variable, ningún `process.env`, ningún `NEXT_PUBLIC_*`.
- `stack-app`: `pnpm build` corrido porque el diff toca `next.config.ts`; la redirección es `permanent: false` (307), como
  S3 pide, así que ningún navegador la guarda cuando la tanda D la retire.
- `plataforma-datos` y `plataforma-automatizacion`: no aplican a este diff (no toca Supabase, HubSpot, n8n ni la cola).

## 7. Comandos que corrí (y su resultado)
| Comando | Resultado |
|---|---|
| `git fetch origin dev` · `git diff --stat origin/dev...HEAD -- . ':(exclude).fabrica'` | 4 archivos, +34 −14 (`01-diseno-construccion.md` 2, `next.config.ts` +4, `escritura.test.ts` 9, `sitio.test.ts` 33) |
| `git rev-parse origin/dev` / `git merge-base HEAD origin/dev` · `git log HEAD..origin/dev` | `8bf52b5` = `8bf52b5` · sin commits pendientes de dev |
| `node scripts/fabrica/alcance.mjs verificar 74` | CE1 OK · CE2 OK · CE3 OK · carril `sin-ui` · CUMPLE (rc 0) |
| `test -d node_modules` | presente (Node v22.23.5, pnpm 9.15.9) |
| `pnpm typecheck` | OK («Types generated successfully», `tsc --noEmit` sin errores) |
| `pnpm lint` | 0 errores, 19 avisos (ninguno en los 4 archivos del diff) |
| `TZ=UTC pnpm test` | **Test Files 36 passed (36) · Tests 408 passed (408)** |
| `TZ=UTC pnpm vitest run src/lib/sitio.test.ts src/lib/escritura.test.ts src/lib/ofertas/escritura.test.ts --reporter=verbose` | 3 archivos / 49 pruebas en verde; casos C1 (los dos), C5/C6, C11, C12, «cada texto…», RF-41 (4), RN-17 · C7 todos `✓` |
| `pnpm test:hooks` | 1049 tests · 1021 pass · 0 fail (rc 0) |
| `pnpm brain:check` | rc 0 (solo avisos `[tamano]` de 4 agentes, ya existentes y fuera del diff) |
| `pnpm spec:check` | «spec-mapa.md al día» · 114 archivos · 0 errores · 0 avisos |
| `pnpm build` | rc 0; 25 páginas; rutas `/escritura`, `/escritura/empezar`, `/escritura/gracias`; sin `/escritura/videos` |
| `PORT=43803 pnpm start` + `curl -s -o /dev/null -w "%{http_code} %{redirect_url}"` | `/escritura/videos` 307 → `/escritura` · `/escritura` 200 · `/escritura/empezar` 200 · `/escritura/gracias` 200 · `/empezar` 200 · `/` 200 · `/ig` 307 → `/empezar?utm_source=ig_bio&utm_medium=social` · `/abogados/x` 307 → `/documentos` · `/blog/post` 307 → `/` · `/gracias`, `/documentos`, `/api/salud` 200 |
| `curl -s -D - -o /dev/null …/escritura/videos` | `HTTP/1.1 307 Temporary Redirect` · `location: /escritura` |
| `kill 8150` (`next-server`) · `kill 7620` (padre) · `pgrep -af 'next-server\|next start' \| wc -l` | 0 procesos; puerto 43803 cerrado |
| `grep -c 'describe("sitio · menú con Escritura en un clic' src/lib/sitio.test.ts` | 0 (rc 1) |
| `git diff origin/dev...HEAD -- src/lib/ofertas/escritura.ts src/lib/ofertas/escritura.test.ts ':(exclude).fabrica' \| wc -l` | 0 |
| `sed 's/\r$//' docs/embudo-escritura/01-diseno-construccion.md \| awk '/^## 12\. Textos literales/{f=1} /^## 13\./{f=0} f' \| grep -n "Ver el video"` | 1 línea (la 60 del tramo = 333 del documento) |
| `grep -nE '^## 12\. Textos literales\|^## 13\.' docs/embudo-escritura/01-diseno-construccion.md` | 274 y 376 |
| `git diff origin/dev...HEAD -U0 -- docs/embudo-escritura/01-diseno-construccion.md \| grep '^@@'` | `@@ -333 +333 @@` (una sola línea) |
| `test -f src/app/escritura/videos/page.tsx` | no existe |

## 8. Cada FAIL con su causa y archivo
Ninguno.

## 9. Observaciones (no son FAIL; para el redactor y el director)
1. **La «Verifica» de C3 choca con S4 del mismo documento.** C3 dice que el diff de `sitio.test.ts` «muestra cambios solo
   dentro de ese `describe`», copiado de la letra de RF-45 · C13; pero el mismo documento exige en C5/C6 una prueba sobre
   `redirects()` en ese archivo (que no cabe en un `describe` de textos del copy v3) y S4 declara que el import y ese
   `describe` quedan fuera a propósito. El «Entonces» de C3 (sin `describe` suelto, C11/C12 dentro) se cumple; la frase
   de la «Verifica» no se cumple a la letra. Resolví por S4 y por el «Entonces», pero una spec no debería pedir en una
   «Verifica» lo que su propio supuesto desmiente: bastaba escribir «fuera de ese `describe` solo el import `existsSync`
   y el `describe` del desvío (C5/C6)».
2. **Carril.** La spec esperaba `completo` («toca `next.config.ts` y pruebas de pantalla»); `alcance.mjs` calcula `sin-ui`
   porque el diff no toca ningún archivo de pantalla (un `.md`, la config y dos tests). No cambia el veredicto; lo anoto
   por si el director hizo correr revisores de más.
3. **`gracias.videoBoton` no se ve hoy:** en `/escritura/gracias` servido, «Ver el video» aparece 0 veces porque
   `videoComoFuncionaYoutubeId` está vacío y la fachada no se renderiza. Es el comportamiento diseñado (RF-49 · C10), no un
   defecto; lo digo para que nadie lo busque en la pantalla.
4. **Riesgo:** `next.config.ts` es alto por contrato; el PR lo mezcla el responsable aunque esta auditoría diga PASA.

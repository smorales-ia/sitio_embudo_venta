# Spec · bloque 6/7 · gracias y menú (tarea 74)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-49 · C1». -->

- **Bloque:** 6/7 · **RF:** RF-49 · **Base:** no

---

<!-- 01-spec-RF-49.md -->
# Spec · tarea 74 · RF-49 · `/escritura/gracias` y menú del sitio (bloque 6 de la tanda)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #74 · **Bloque:** 6/7 «gracias y menú»

## 1. Objetivo
Quien reserva su demo en `/escritura/empezar` llega a `/escritura/gracias` (no a `/gracias` del Diagnóstico) y ve
los pasos para preparar la demo, el video «Cómo funciona» solo si ya tiene ID y el botón a la prueba gratis del SaaS.
El menú del sitio suma «Escritura en un clic», que lleva a `/escritura`.

## 2. Contexto (fuentes)
- Spec RF-49 (§6.4): `/escritura/gracias` con tres pasos, la sección del video («Cómo funciona»,
  `videoComoFuncionaYoutubeId`) solo si hay ID y el botón a la prueba gratis del SaaS (RF-54). Al confirmar la reserva
  en `/escritura/empezar` (RF-08) se pasa a esta ruta, no a `/gracias`. Las pruebas que nombra: `src/lib/escritura.test.ts`
  («gracias sin ID de video no muestra la sección») y `src/lib/calendly.test.ts` («con oferta escritura la ruta de
  gracias es /escritura/gracias»).
- Spec §6.2 (ruta `/escritura/gracias` → `src/app/escritura/gracias/page.tsx`).
- Spec RF-45 (§6.4), última frase: «El menú del sitio suma "Escritura en un clic"». El plan de tandas lo pone en este
  bloque: `docs/embudo-escritura/02-plan-construccion-tandas.md` §Tanda B («gracias y menú»). Destino del enlace:
  `docs/embudo-escritura/01-diseno-construccion.md` §3, fila «Sitio» (menú: «Escritura en un clic» → `/escritura`).
- Spec RF-10 (§1.2) y `src/app/gracias/page.tsx`: el precedente del Diagnóstico (con la misma frase «tres pasos; la
  sección del video aparece solo si hay ID») quita también el paso que nombra el video cuando no hay ID, y acepta solo
  un ID de 11 caracteres `[A-Za-z0-9_-]`.
- Spec RN-22 (§6.8): ningún script de YouTube se carga sin una acción de la persona; la fachada cubre YouTube.
- Spec RF-08 (§1.2): al reservar, `paso = agendado`, el evento `Schedule` y el paso a la página de gracias.
- Spec RF-54 (§6.7, tanda D, solo contexto): el enlace con token al SaaS y el valor de `saasEscrituraUrl`.
- Spec TBD-19 y TBD-21 (§5): la etiqueta de Google Ads y la prueba social de `/escritura/gracias` quedan pendientes.
- Textos literales: `docs/embudo-escritura/01-diseno-construccion.md` §12.5 («gracias»), §12.1 (`comoFuncionaTitulo`
  «Cómo funciona») y §10 (botón de la fachada «Ver el video»). Fuente visual: `docs/embudo-escritura/v0/gracias/`
  (sin lo simulado: el `href` fijo y los textos que no están en el diseño, como «3 minutos» y «Reproducir»).
- Skills de proyecto: `reglas-proyecto` (textos solo desde `src/content/`), `stack-app` (valores públicos en
  `src/config/publico.ts`, «vacío = sección oculta»; pruebas en `src/**/*.test.ts`, ambiente node).
- Sin ADR ni RO del tema (`docs/brain/decisiones/` solo tiene `README.md`). Sin ⚠ en el mapa para RF-49.

## 3. Alcance
**SÍ**
- `rutaGracias(oferta)` en `src/lib/calendly.ts`: `"escritura"` → `/escritura/gracias`; `"diagnostico"` o sin
  oferta → `/gracias`.
- `Funnel` usa `rutaGracias` con la oferta que recibe (la agrega el bloque 3, RF-46) al confirmar la reserva, en vez
  de la ruta fija `/gracias`. `/empezar` sigue yendo a `/gracias`.
- Objeto `gracias` en `src/content/escritura.ts` con los textos literales: `titulo`, los tres `pasos` de §12.5,
  `videoTitulo` «Cómo funciona», `videoBoton` «Ver el video» y `boton` «Probar gratis 14 días mientras esperas».
- `armarGracias({ videoId, saasUrl })` en `src/lib/escritura-gracias.ts` (lógica pura): decide qué pasos, si hay
  video y si hay botón de prueba.
- Clave `videoComoFuncionaYoutubeId: ""` en `src/config/publico.ts` (`NEXT_PUBLIC_VIDEO_COMO_FUNCIONA_YOUTUBE_ID`
  tiene prioridad) y, solo si el bloque 1 no la dejó, `saasEscrituraUrl` con el valor de RF-54.
- Fachada del video `src/components/escritura/VideoYoutube.tsx`: antes del clic, un bloque 16:9 con el botón «Ver el
  video» y ninguna petición a YouTube; el iframe de `youtube-nocookie.com` aparece solo al apretar (RN-22).
- Página `src/app/escritura/gracias/page.tsx` armada con `armarGracias` y la fachada, con las piezas de
  `src/components/funnel/ui.tsx` y los tokens de `src/styles/tokens.css`.
- Menú del sitio: `menuSitio.items` suma `{ label: "Escritura en un clic", href: "/escritura" }`; la prueba «tal cual»
  de `src/lib/sitio.test.ts` compara esa etiqueta con `01-diseno-construccion.md` y el resto con el copy v3.

**NO**
- El enlace con token y UTM al SaaS (`src/lib/enlaces-saas.ts`): hasta la tanda D el botón va a `saasEscrituraUrl`
  tal cual (Spec RF-54 · §6.7; sin número de issue aún, ver §7 P1).
- La página `/escritura/videos` y la miniatura de `i.ytimg.com` de la fachada (Spec RF-56 · §6.8, tanda D).
- La prueba social de `/escritura/gracias` (Spec TBD-21) y la etiqueta de conversión de Google Ads (Spec TBD-19).
- Que `/escritura` muestre el menú y el pie del sitio (`RUTAS_SITIO` de `src/lib/sitio.ts`) y los textos y botones de
  la landing: son de RF-45, bloque 1 de esta tanda.
- Parametrizar `Funnel` por oferta (props de textos, preguntas, calificación y `oferta`): es RF-46, bloque 3.
- Cambiar `/gracias`, `src/app/gracias/page.tsx`, el objeto `gracias` de `src/content/landing.ts` o la ruta de
  `/agendar` (`src/components/funnel/AgendaCorreo.tsx` sigue yendo a `/gracias`).
- Extraer la validación del ID de YouTube de `src/app/gracias/page.tsx` a una función común (refactor vecino).
- Cambiar el encabezado que se ve en `/escritura/gracias` (`src/components/SiteHeader.tsx`): ver §8.
- Una dependencia nueva (ni de testing): el render de prueba usa `react-dom/server`, que ya está.
- Tocar `docs/contenido/sitio-iapro-v3.md`, `docs/embudo-escritura/` o la Spec.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/calendly.ts` | modificar | `rutaGracias(oferta?: Oferta)` (tipo `Oferta` de `src/lib/lead.ts`) |
| `src/lib/calendly.test.ts` | modificar | C1 |
| `src/components/funnel/Funnel.tsx` | modificar | al reservar, `router.push(rutaGracias(<oferta del Funnel>))` (C2) |
| `src/content/escritura.ts` | modificar | objeto `gracias` (lo crea el bloque 1, RF-45; si ya trae `gracias`, se completa) (C3) |
| `src/lib/escritura-gracias.ts` | crear | `armarGracias({ videoId, saasUrl })` y la URL del iframe (C4 a C7) |
| `src/lib/escritura.test.ts` | modificar | C3 a C8 (lo crea el bloque 1, RF-45) |
| `src/components/escritura/VideoYoutube.tsx` | crear | fachada del video (C8) |
| `src/app/escritura/gracias/page.tsx` | crear | la página (C9) |
| `src/config/publico.ts` | modificar | `videoComoFuncionaYoutubeId: ""`; `saasEscrituraUrl` solo si falta (C10) |
| `src/content/sitio.ts` | modificar | ítem «Escritura en un clic» → `/escritura` en `menuSitio` (C11) |
| `src/lib/sitio.test.ts` | modificar | C11 y la prueba «tal cual» con la etiqueta nueva (C12) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 74`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/74/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (solo lo propio de esta RF):
- **C1** · Dado `rutaGracias` de `src/lib/calendly.ts` · Cuando se llama con `"escritura"`, con `"diagnostico"` y sin
  argumento · Entonces devuelve `"/escritura/gracias"`, `"/gracias"` y `"/gracias"`, en ese orden
  · **Verifica:** `src/lib/calendly.test.ts` › «C1 · con oferta escritura la ruta de gracias es /escritura/gracias»
- **C2** · Dado `src/components/funnel/Funnel.tsx` tras el cambio · Cuando se corre
  `grep -c 'router.push("/gracias")' src/components/funnel/Funnel.tsx` y `grep -c "rutaGracias(" src/components/funnel/Funnel.tsx`
  · Entonces el primero imprime `0` y el segundo un número ≥ 1 (hoy imprimen `1` y `0`)
  · **Verifica:** los dos comandos (el redirect vive en un componente `"use client"` que vitest, en ambiente node, no
  monta; la lógica la cubre C1)
- **C3** · Dado el objeto `gracias` de `src/content/escritura.ts` · Cuando la prueba recorre todos sus textos · Entonces
  `titulo` es «Listo, tu demo está agendada»; `pasos` son, en este orden, «Revisa tu correo: ahí está la invitación con
  el enlace de la videollamada.», «Ten a mano una operación tuya: la ODE, la hoja resumen y la resolución. Si quieres,
  también tu matriz en Word.» y «Mientras tanto, mira cómo funciona en 3 minutos.»; `videoTitulo` es «Cómo funciona»;
  `videoBoton` es «Ver el video»; `boton` es «Probar gratis 14 días mientras esperas»; y cada uno de esos textos aparece
  tal cual en `docs/embudo-escritura/01-diseno-construccion.md` (leído con `readFileSync`, `\r\n` → `\n`)
  · **Verifica:** `src/lib/escritura.test.ts` › «C3 · los textos de gracias están tal cual en el diseño»
- **C4** · Dado `armarGracias({ videoId: undefined, saasUrl: "https://saas.ejemplo.cl" })` y también con
  `videoId: "abc"` y con `videoId: "abc def ghij"` (no tienen 11 caracteres `[A-Za-z0-9_-]`) · Cuando se llama ·
  Entonces `video` es `null` y `pasos` tiene 2 elementos: el 1.º y el 2.º de C3 (sin «Mientras tanto, mira cómo
  funciona en 3 minutos.»)
  · **Verifica:** `src/lib/escritura.test.ts` › «C4 · gracias sin ID de video no muestra la sección»
- **C5** · Dado `armarGracias({ videoId: "abcdefghijk", saasUrl: "https://saas.ejemplo.cl" })` · Cuando se llama ·
  Entonces `pasos` son los tres de C3 en su orden; `video.titulo` es «Cómo funciona», `video.boton` es «Ver el video» y
  `video.embed` empieza con `https://www.youtube-nocookie.com/embed/abcdefghijk`
  · **Verifica:** `src/lib/escritura.test.ts` › «C5 · con ID válido aparece la sección Cómo funciona»
- **C6** · Dado `armarGracias({ videoId: undefined, saasUrl: "https://saas.ejemplo.cl" })` · Cuando se llama ·
  Entonces `prueba` es `{ texto: "Probar gratis 14 días mientras esperas", href: "https://saas.ejemplo.cl" }` y el
  `href` no contiene `@` ni la palabra `email`
  · **Verifica:** `src/lib/escritura.test.ts` › «C6 · el botón de prueba va a la URL del SaaS»
- **C7** · Dado `armarGracias({ videoId: "abcdefghijk", saasUrl: undefined })` y también con `saasUrl: ""` · Cuando se
  llama · Entonces `prueba` es `null` (vacío = botón oculto, skill `stack-app`)
  · **Verifica:** `src/lib/escritura.test.ts` › «C7 · sin URL del SaaS no hay botón de prueba»
- **C8** · Dado `VideoYoutube` con `id = "abcdefghijk"`, `titulo = "Cómo funciona"` y `boton = "Ver el video"` · Cuando
  la prueba lo renderiza con `renderToStaticMarkup` de `react-dom/server` (estado inicial, sin clic) · Entonces el HTML
  contiene «Ver el video» y no contiene `<iframe` ni `youtube` ni `ytimg` · **Spec:** RN-22
  · **Verifica:** `src/lib/escritura.test.ts` › «C8 · antes del clic la fachada no carga YouTube»
- **C9** · Dado el repo con este bloque · Cuando se corre `pnpm build` · Entonces termina con código 0 y su tabla de
  rutas lista `/escritura/gracias`; y `grep -c "armarGracias" src/app/escritura/gracias/page.tsx` imprime un número ≥ 1
  · **Verifica:** los dos comandos (vitest no monta páginas de Next)
- **C10** · Dado `src/config/publico.ts` · Cuando se corre `grep -c 'videoComoFuncionaYoutubeId: ""' src/config/publico.ts`
  y `grep -c "NEXT_PUBLIC_VIDEO_COMO_FUNCIONA_YOUTUBE_ID" src/app/escritura/gracias/page.tsx` · Entonces los dos
  imprimen `1` o más
  · **Verifica:** los dos comandos
- **C11** · Dado `menuSitio` de `src/content/sitio.ts` · Cuando la prueba busca el ítem · Entonces `menuSitio.items`
  contiene `{ label: "Escritura en un clic", href: "/escritura" }` y los 5 ítems de hoy siguen con su `label` y su
  `href` («Inicio» `/`, «Servicios» `/#servicios`, «Productos» `/#productos`, «Documentos IA» `/documentos`,
  «Contacto» `#contacto`)
  · **Verifica:** `src/lib/sitio.test.ts` › «C11 · el menú suma Escritura en un clic hacia /escritura»
- **C12** · Dado `src/lib/sitio.test.ts` con la etiqueta nueva en `menuSitio` · Cuando se corre
  `pnpm vitest run src/lib/sitio.test.ts` · Entonces pasa entero: «Escritura en un clic» se compara con
  `docs/embudo-escritura/01-diseno-construccion.md` y todos los demás textos de `src/content/sitio.ts` siguen
  comparándose con `docs/contenido/sitio-iapro-v3.md` (el filtro excluye solo esa etiqueta, nada más)
  · **Verifica:** `src/lib/sitio.test.ts` › «C12 · la etiqueta Escritura en un clic está tal cual en el diseño»

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. El bloque no escribe en Supabase, HubSpot ni n8n: el `POST /api/lead` de `agendado`
  sale igual que hoy (con `oferta` desde el bloque 3) y la persona pasa a gracias aunque falle (Spec RF-17, RN-16).
- **Riesgo de seguridad:** el botón de prueba no lleva datos personales (C6); el video no carga YouTube sin clic (C8,
  RN-22). Ningún secreto: `videoComoFuncionaYoutubeId` y `saasEscrituraUrl` son valores públicos.
- **Nivel esperado: bajo** para este bloque (componentes, `src/lib/` puro, `src/content/`, `src/config/publico.ts`;
  ninguna ruta del contrato alto ni de `riesgo.reglas_proyecto`). La tanda entera sale **medio** por
  `src/app/api/calendly/route.ts` (bloque 4) y, quizá, por pasar de 400 líneas. Lo subiría a alto tocar
  `next.config.ts` (p. ej. para imágenes remotas), `package.json` o `CLAUDE.md`: este bloque no los necesita.
- **Riesgo de UI:** el menú pasa de 5 a 6 ítems y «Escritura en un clic» es largo; a 375 px tiene que envolver sin
  desborde horizontal (Spec RNF-06). Lo mira el revisor-ui (fotos del robot de capturas); no lo prueba vitest.
- **S1** · Sin ID de video también se quita el 3.er paso («Mientras tanto, mira cómo funciona…»): §12.5 lo liga al
  video y RF-10, con la misma frase «tres pasos», se construyó así (`src/app/gracias/page.tsx`, línea 21).
- **S2** · El video va con fachada aunque RN-22 sea de §6.8 (tanda D): RN-22 vale para todo YouTube del embudo y un
  iframe directo como el de `/gracias` lo rompería. La fachada de este bloque no trae miniatura (`docs/embudo-escritura/v0/gracias/`
  dibuja un bloque de color); la miniatura la suma RF-56.
- **S3** · Hasta RF-54 (tanda D) el botón «Probar gratis 14 días mientras esperas» lleva a `saasEscrituraUrl` tal cual,
  sin token ni UTM. Si el bloque 1 dejó `saasEscrituraUrl` vacía, el botón queda oculto hasta que tenga valor; si la
  clave no existe al empezar este bloque, se agrega con `https://juridico.iapro.cl` y `NEXT_PUBLIC_SAAS_ESCRITURA_URL`
  con prioridad (Spec RF-54).
- **S4** · El nombre `NEXT_PUBLIC_VIDEO_COMO_FUNCIONA_YOUTUBE_ID` sigue la convención de `publico.ts`
  (`videoGraciasYoutubeId` ↔ `NEXT_PUBLIC_VIDEO_GRACIAS_YOUTUBE_ID`); RF-56 dice «sus `NEXT_PUBLIC_*` tienen prioridad»
  sin nombrarla.
- **S5** · El ítem nuevo del menú va entre «Documentos IA» y «Contacto» (los productos juntos); la Spec no fija el orden.
- **S6** · Metadatos de la página: `title` = `gracias.titulo` y `robots: { index: false, follow: false }`, igual que
  `src/app/gracias/page.tsx`; la Spec no los pide para esta ruta.
- **S7** · El bloque 3 (RF-46) deja en `Funnel` una prop con la oferta (`Oferta` de `src/lib/lead.ts`); este bloque
  solo la lee. Si el bloque 3 no la dejó, C2 no se puede cumplir sin rehacer RF-46: el constructor lo anota como
  pendiente y no la inventa.
- **S8** · `src/content/escritura.ts` y `src/lib/escritura.test.ts` los crea el bloque 1 (RF-45). Si la prueba «tal
  cual» del bloque 1 compara solo contra §12, «Ver el video» (§10) la haría fallar: este bloque ajusta esa prueba para
  que compare contra el documento entero (C3), sin quitar ningún texto de la comparación.

## 7. Preguntas abiertas
- P1 · ¿La tanda D (RF-54, RF-56) ya tiene número de issue, para citarla con `→ #N` en el NO? · **Bloquea:** no ·
  **Se resuelve con:** `docs/embudo-escritura/02-plan-construccion-tandas.md` §Tanda D (hoy sin número).
- P2 · ¿El orden del menú (S5) está bien, con «Escritura en un clic» antes de «Contacto»? · **Bloquea:** no ·
  **Se resuelve con:** Sergio en la revisión del PR.

## 8. Fuera de la Spec
- El encabezado de `/escritura/gracias`: hoy toda ruta que no es del sitio muestra el wordmark «iapro» que enlaza a
  `/empezar` (`src/components/SiteHeader.tsx`). La Spec no dice si en las páginas de la oferta ese enlace va a
  `/escritura`. No entra al alcance; queda como pregunta para la integración (INT-1) o para Sergio.
- El pie de la landing que dibuja v0 en gracias (`docs/embudo-escritura/v0/gracias/components/escritura/pie.tsx`): la
  Spec no lo pide para esta ruta.
- La duración «3 minutos» y la etiqueta «Reproducir» del v0: no están en el diseño ni en la Spec.

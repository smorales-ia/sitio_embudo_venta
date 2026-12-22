# Spec · tarea 106 · escritura · página /escritura/videos con fachada de YouTube (RF-56, RN-22)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #106

## 1. Objetivo
Construir `/escritura/videos`, la página de llegada de anuncios de la oferta `escritura`: título, texto, hasta dos
videos de YouTube con fachada (miniatura y botón «Ver el video»; el reproductor solo carga al apretar) y los dos botones
de decisión con `utm_content=videos`. Hoy esa ruta es un desvío provisorio a `/escritura`. Al crearse la página, el botón
«Ver cómo funciona» del descarte (RN-17) llega a la página real. RF-56 y RN-22 van juntos porque RN-22 es la regla de
carga de esta misma página (recepción, «Requisitos»).

## 2. Contexto (fuentes)
- Spec §6.8 · **RF-56** (página, fachada, IDs en `publico.ts`, tarjeta oculta sin ID, textos en `escritura.ts`, botones
  con `utm_content=videos`, metadatos y `og:image`, 375 px) · **RN-22** (ningún script de Google sin acción de la
  persona; la fachada cubre YouTube; Google Ads queda para TBD-19). Leídas por el mapa, sin ⚠.
- Diseño `docs/embudo-escritura/01-diseno-construccion.md` §10 (página de videos: fachada, «Ver el video», `i.ytimg.com`,
  `youtube-nocookie.com`, «sin menú pesado», `og:image`) y §12 (textos de la oferta).
- Textos literales del objeto `videos`: `docs/embudo-escritura/04-prompts-v0.md` §5 (Spec RF-56 lo nombra como fuente).
- Plan `docs/embudo-escritura/02-plan-construccion-tandas.md` §Tanda D: retirar el desvío provisorio de `next.config.ts`
  en el mismo commit que crea la página.
- Referencia visual (solo lectura): `docs/embudo-escritura/v0/videos/` (se adapta a `src/components/funnel/ui.tsx`,
  `src/components/sitio/ui.tsx` y `src/styles/tokens.css`; lo simulado de v0 —«Aquí se carga el video», «Reproducir
  video», el enlace fijo a `/crear-cuenta`— no se usa).
- Código existente que se reutiliza: `src/components/escritura/VideoYoutube.tsx` (fachada, RF-49),
  `src/lib/escritura-gracias.ts` (`esIdYoutube`, `urlEmbedYoutube`), `src/lib/enlaces-saas.ts`
  (`enlacePruebaEscritura`), `src/lib/sitio.ts` (`enlaceAgendar`, `esRutaDelSitio`, convención `utmSitio`),
  `src/lib/utm.ts` (`parseUtm`, `utmToParams`), `src/config/publico.ts` (`valorPublico`, `videoComoFuncionaYoutubeId`,
  `saasEscrituraUrl`), `src/content/escritura.ts` (`landing.botonDemo`, `landing.botonPrueba`).
- Skills de proyecto: `reglas-proyecto` (textos literales en `src/content/`, tuteo), `stack-app` (pantalla, valores
  públicos en `publico.ts`, Next.js 16: leer la guía de `metadata` en `node_modules/next/dist/docs/` antes de usarla).
- Issue #106, Notas (`issue.md:16`): alcance solo RF-56 y RN-22; miniatura como prop opcional; C8 de RF-49 queda tal
  cual; `utm_content=videos` manda sobre el de la visita; `og:image` = `public/iapro-logo.png`; archivos de la tanda C
  que no se tocan.

## 3. Alcance
**SÍ**
- Objeto `videos` en `src/content/escritura.ts` con los textos literales de `04-prompts-v0.md` §5 (`titulo`, `texto`,
  `videos[0..1]` con `titulo`, `queVes`, `duracion`) y `boton: "Ver el video"` (diseño §10 y §12).
- `videoComoHacerEscrituraYoutubeId: ""` en `src/config/publico.ts`, con `NEXT_PUBLIC_VIDEO_COMO_HACER_ESCRITURA_YOUTUBE_ID`
  con prioridad (vía `valorPublico`); `videoComoFuncionaYoutubeId` se reutiliza tal cual.
- Lógica pura nueva en `src/lib/escritura-videos.ts`: `armarVideos` (qué tarjetas se muestran según los IDs válidos, con
  la URL de su miniatura de `i.ytimg.com`) y `enlacesVideos` (destinos de los dos botones con `utm_content=videos`,
  reutilizando `enlaceAgendar` y `enlacePruebaEscritura` sin cambiarlos).
- Prop opcional `miniatura` en la fachada `VideoYoutube`: con ella, antes del clic se ve la imagen detrás del botón; sin
  ella, el HTML de hoy (RF-49 · C8 y `/escritura/gracias` no cambian).
- Página `src/app/escritura/videos/page.tsx`: un `<h1>` con `videos.titulo`, `videos.texto`, las tarjetas (fachada +
  `titulo`, `queVes`, `duracion`), apiladas en móvil y lado a lado en escritorio, y al final los dos botones de decisión;
  `title`, `description` y `og:image` propios. Con un ID vacío o inválido su tarjeta no aparece; con los dos, quedan el
  texto y los botones.
- Componente cliente `src/components/escritura/BotonesVideos.tsx`: los dos botones con los textos `landing.botonDemo` y
  `landing.botonPrueba`, cuyos destinos salen de `enlacesVideos(window.location.search)`.
- Retirar de `next.config.ts` el desvío provisorio `/escritura/videos` → `/escritura` (con su comentario), en el mismo
  commit que crea la página.
- Ajustar la prueba «RF-45 · C1» de `src/lib/escritura.test.ts` para que deje fuera el objeto `videos` (su fuente es
  `04-prompts-v0.md` §5, no el diseño §12; lo prueba C1 de esta tarea). Las demás pruebas existentes, sin cambios.

**NO**
- RF-54 (enlace con token `l`), RF-55 (`POST /api/conversion`) y RN-21: otra parte de la tanda D (Spec §6.7); RF-56 no
  los pide (en esta página la visita es anónima y la prueba gratis va sin token, como en la landing) · `issue.md:16`.
- Cambiar `src/lib/enlaces-saas.ts`, `src/lib/sitio.ts`, `src/lib/utm.ts` o `src/lib/escritura-gracias.ts`.
- Tocar `src/lib/salidas.ts`, `src/lib/proveedores/crm.ts`, `src/lib/proveedores/hubspot-crm.ts` ni
  `src/lib/calendly-webhook.ts` (los edita la tanda C en paralelo · `issue.md:16`).
- La etiqueta de conversión de Google Ads (Spec TBD-19, RN-22: «cuando entre»).
- Cambiar `SiteHeader`, `SiteFooter` o `RUTAS_SITIO`: `/escritura/videos` usa el encabezado y el pie del embudo tal como
  están (S4).
- Cambiar `/escritura/gracias` o pasarle `miniatura` a su fachada.
- `next/image` para la miniatura con `images.remotePatterns` u otro cambio en `next.config.ts` fuera de retirar el desvío.
- Una imagen social nueva (se usa `public/iapro-logo.png`), una dependencia nueva o un texto que no esté en
  `src/content/escritura.ts`.
- Marcar RF-56 o RN-22 como construidos en la Spec (`docs/_md/**`) o regenerar el mapa (P3).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/content/escritura.ts` | modificar | objeto `videos` con los textos literales de `04-prompts-v0.md` §5 y `boton` |
| `src/config/publico.ts` | modificar | `videoComoHacerEscrituraYoutubeId: ""` con su comentario (la variable pública manda) |
| `src/lib/escritura-videos.ts` | crear | `armarVideos`, `urlMiniaturaYoutube` y `enlacesVideos` (lógica pura, sin `process.env`) |
| `src/components/escritura/VideoYoutube.tsx` | modificar | prop opcional `miniatura`; sin ella, mismo HTML que hoy; se actualiza el comentario «Sin miniatura hasta RF-56» |
| `src/components/escritura/BotonesVideos.tsx` | crear | `"use client"`: los dos botones de decisión con los destinos de `enlacesVideos` |
| `src/components/escritura/TarjetaVideo.tsx` | crear (opcional) | tarjeta de un video (fachada + título, qué se ve y duración), si el constructor la separa de la página |
| `src/app/escritura/videos/page.tsx` | crear | la página, con `metadata` propia |
| `next.config.ts` | modificar | quitar las 4 líneas del desvío provisorio de `/escritura/videos` (comentario y regla) |
| `src/lib/escritura.test.ts` | modificar | pruebas de C1..C13; «RF-45 · C1» deja fuera `videos`; «C8 · antes del clic la fachada no carga YouTube» sin cambios |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 106`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/106/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de esta tarea). Datos de ejemplo inventados: IDs `abcdefghijk` y `ABCDEFGHIJ_`, SaaS
`https://saas.ejemplo.cl`.

- **C1** · Dado `src/content/escritura.ts` · Cuando se importa `videos` · Entonces `videos.titulo` es «Mira Escritura en
  un clic funcionando», `videos.texto` es «Dos videos con la pantalla real del sistema. Sin registro.», `videos.boton` es
  «Ver el video», `videos.videos` tiene 2 elementos: [0] `titulo` «Cómo funciona Escritura en un clic», `duracion`
  «3 minutos»; [1] `titulo` «Cómo hacer una escritura, de principio a fin», `duracion` «7 minutos»; y cada texto del
  objeto aparece tal cual en `04-prompts-v0.md` §5 o en `01-diseno-construccion.md` §10. Además «RF-45 · C1» sigue en
  verde para los demás objetos, sin `videos`
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-56 · C1 · los textos de videos están tal cual en 04-prompts-v0.md §5» y «RF-45 · C1 · …» (ajustada)
- **C2** · Dado `src/config/publico.ts` · Cuando se lee `publico` · Entonces `videoComoHacerEscrituraYoutubeId` es `""`,
  `videoComoFuncionaYoutubeId` sigue siendo `""`, y el código de `src/app/escritura/videos/page.tsx` contiene
  `process.env.NEXT_PUBLIC_VIDEO_COMO_FUNCIONA_YOUTUBE_ID` y `process.env.NEXT_PUBLIC_VIDEO_COMO_HACER_ESCRITURA_YOUTUBE_ID`
  (escritas así para que Next las fije al compilar) y `valorPublico`
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-56 · C2 · los IDs salen de publico.ts y la variable pública manda»
- **C3** · Dado `armarVideos` · Cuando se llama con `{ idComoFunciona: undefined, idComoHacer: undefined }`, con
  `{ idComoFunciona: "", idComoHacer: "  " }` y con `{ idComoFunciona: "abc", idComoHacer: "abc def ghij" }` ·
  Entonces `tarjetas` es `[]` en los tres casos, y `titulo` y `texto` son los de `videos`
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-56 · C3 · sin IDs no hay iframes ni miniaturas»
- **C4** · Dado `armarVideos` · Cuando se llama con `{ idComoFunciona: "abcdefghijk" }` · Entonces `tarjetas` tiene 1
  elemento con `id` `abcdefghijk`, `titulo` «Cómo funciona Escritura en un clic», el `queVes` de `videos.videos[0]`,
  `duracion` «3 minutos», `boton` «Ver el video» y `miniatura` `https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg`; y con
  `{ idComoHacer: "ABCDEFGHIJ_" }` tiene 1 elemento con `titulo` «Cómo hacer una escritura, de principio a fin»,
  `duracion` «7 minutos» y `miniatura` `https://i.ytimg.com/vi/ABCDEFGHIJ_/hqdefault.jpg`
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-56 · C4 · con un ID aparece una tarjeta»
- **C5** · Dado `armarVideos` · Cuando se llama con `{ idComoFunciona: "abcdefghijk", idComoHacer: "ABCDEFGHIJ_" }` ·
  Entonces `tarjetas` tiene 2 elementos, en el orden «Cómo funciona Escritura en un clic» y «Cómo hacer una escritura, de
  principio a fin»
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-56 · C5 · con los dos IDs aparecen las dos tarjetas en orden»
- **C6** · Dado `VideoYoutube` con `{ id: "abcdefghijk", titulo: "Cómo funciona Escritura en un clic", boton: "Ver el
  video", miniatura: "https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg" }` · Cuando se renderiza con
  `renderToStaticMarkup` (antes del clic) · Entonces el HTML contiene `<img`, `src="https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg"`,
  `alt=""` y «Ver el video», y no contiene `<iframe`, no coincide con `/youtube/i` ni con `/google/i`
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-56 · C6 · con miniatura, antes del clic solo hay la imagen y el botón»
- **C7** · Dado `VideoYoutube` sin `miniatura` · Cuando se renderiza antes del clic · Entonces el HTML no contiene `<img`
  ni `ytimg` (además de lo que ya exige la C8 de RF-49), y el código de `src/app/escritura/gracias/page.tsx` no contiene
  `miniatura`
  · **Verifica:** `src/lib/escritura.test.ts` › «C8 · antes del clic la fachada no carga YouTube» (sin cambios) y «RF-56 · C7 · sin miniatura la fachada y /escritura/gracias no cambian»
- **C8** · Dado `src/components/escritura/VideoYoutube.tsx` · Cuando se lee su código · Entonces el iframe sigue
  armándose con `src={urlEmbedYoutube(id)}` (`https://www.youtube-nocookie.com/embed/<id>?rel=0&autoplay=1`) y solo en la
  rama que se muestra tras apretar el botón (`abierto`)
  · **Verifica:** `src/lib/escritura.test.ts` › «C5 · con ID válido aparece la sección Cómo funciona» (URL del embed, existente) y «RF-56 · C8 · el iframe es de youtube-nocookie y solo tras el clic» (lee el código: `urlEmbedYoutube(id)` aparece después de `if (abierto)`)
- **C9** · Dado `enlacesVideos` · Cuando se llama con
  `("?utm_source=google&utm_medium=cpc&utm_campaign=escritura&utm_content=anuncio-1", "https://saas.ejemplo.cl")` ·
  Entonces `demo` es `/escritura/empezar?utm_source=google&utm_medium=cpc&utm_campaign=escritura&utm_content=videos` y
  `prueba` es `https://saas.ejemplo.cl/crear-cuenta?origen=embudo&utm_source=google&utm_medium=cpc&utm_campaign=escritura&utm_content=videos`
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-56 · C9 · los dos botones llevan utm_content=videos sobre el de la visita»
- **C10** · Dado `enlacesVideos` · Cuando se llama con `("", "https://saas.ejemplo.cl")` y con
  `("?fbclid=abc&email=a%40b.cl", "https://saas.ejemplo.cl")` · Entonces en los dos casos `demo` es
  `/escritura/empezar?utm_source=sitio_web&utm_medium=referral&utm_content=videos` y `prueba` es
  `https://saas.ejemplo.cl/crear-cuenta?origen=embudo&utm_source=sitio_web&utm_medium=referral&utm_content=videos`
  (ninguno contiene `email`, `fbclid`, `@` ni `l=`)
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-56 · C10 · sin UTM los botones usan los del sitio y nunca un dato personal»
- **C11** · Dado el código de `src/app/escritura/videos/page.tsx` y de `src/components/escritura/BotonesVideos.tsx` (y de
  `TarjetaVideo.tsx` si existe) · Cuando se leen · Entonces la página tiene exactamente un `<h1`; nombra `videos.titulo`,
  `videos.texto`, `armarVideos(` y `<BotonesVideos`, en ese orden de aparición (`armarVideos(` antes de `<BotonesVideos`);
  `BotonesVideos.tsx` nombra `landing.botonDemo`, `landing.botonPrueba` y `enlacesVideos(`; y ninguno de esos archivos
  trae un texto propio (no coincide con `/(?<!=)>\s*[A-Za-zÁÉÍÓÚÑáéíóúñ¿][^<>{}]*</`, la misma expresión de «RF-45 · C12»)
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-56 · C11 · la página: un h1, tarjetas y al final los dos botones, sin textos propios»
- **C12** · Dado el código de `src/app/escritura/videos/page.tsx` · Cuando se lee · Entonces contiene
  `export const metadata`, `videos.titulo`, `videos.texto`, `openGraph` e `iapro-logo.png`; y `pnpm build` (paso del gate,
  sin variables) termina con código 0
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-56 · C12 · metadatos propios con og:image» y el paso `build` de `04-gate.json`
- **C13** · Dado el código de `src/app/escritura/videos/page.tsx`, de `BotonesVideos.tsx` y de `TarjetaVideo.tsx` si existe
  (con cookies rechazadas la página es la misma: no lee `iapro_consent`) · Cuando se leen · Entonces ninguno coincide con
  `/<script|<iframe|next\/script|google|gtag|youtube\.com|youtube-nocookie/i`: lo único que toca un dominio de YouTube
  antes del clic es la `<img>` de `i.ytimg.com` de la fachada (C6) · **Spec:** RN-22
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-56 · C13 · RN-22 · la página no carga nada de Google antes del clic»
- **C14** · Dado `next.config.ts` con la página `src/app/escritura/videos/page.tsx` creada · Cuando se llama
  `nextConfig.redirects()` · Entonces ninguna regla tiene `source` `/escritura/videos`, y las demás (WordPress viejo,
  `/abogados/:resto*`, `/ig`) siguen iguales; el botón «Ver cómo funciona» del descarte sigue apuntando a
  `/escritura/videos`
  · **Verifica:** `src/lib/sitio.test.ts` › «C5/C6 · el desvío existe mientras no haya página y se retira cuando la hay» (existente, sin cambios), las demás pruebas de redirecciones de `src/lib/sitio.test.ts` y `src/lib/ofertas/escritura.test.ts` (`noEsParaTi.href` = `/escritura/videos`, existente); y `git diff origin/dev...HEAD -- next.config.ts ':(exclude).fabrica'` muestra solo 4 líneas quitadas (`-`) y ninguna agregada (`+`)
- **C15** · Dado la ruta `/escritura/videos` · Cuando se llama `esRutaDelSitio("/escritura/videos")` · Entonces devuelve
  `false` (encabezado del embudo: solo la marca «iapro», sin menú; pie del embudo con los legales)
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-56 · C15 · /escritura/videos usa el encabezado mínimo del embudo»
- **C16** · Dado la página en un navegador a 375 px de ancho con los dos IDs vacíos y con los dos IDs de ejemplo · Cuando
  carga · Entonces `document.documentElement.scrollWidth` es ≤ 375 (sin desborde horizontal) y los botones miden al menos
  44 px de alto
  · **Verifica:** revisor-ui en el navegador y las fotos del robot de capturas del PR (vitest corre en ambiente node, sin
  navegador ni layout)

Sin camino de error de servidor ni mutación: la página no escribe nada (sin Regla D). El caso de error es el ID inválido o
vacío, que oculta la tarjeta (C3) y deja a la persona avanzar con los botones.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. No escribe en Supabase, HubSpot ni n8n; no hay Route Handler nuevo.
- **Riesgo de seguridad:** ningún secreto; los IDs y la URL del SaaS son públicos. Ningún dato personal en la URL (C10).
- **Nivel esperado: alto**, por `next.config.ts` (configuración del framework, contrato de riesgo): sin auto-merge; lo
  revisa Sergio. `src/config/publico.ts` sube a medio por `riesgo.reglas_proyecto`. Lo subiría además tocar `docs/_md/**`
  (fuera de alcance).
- **Riesgo de pruebas:** se ajusta una prueba existente («RF-45 · C1») para que deje fuera `videos`; el probador lo hace,
  no el constructor. Si se olvida, `pnpm test` falla en rojo con los 5 textos de `videos` que no están en el diseño §12.
- **S1** · La miniatura entra como prop opcional de `VideoYoutube` que solo usan las tarjetas de `/escritura/videos`;
  la C8 de RF-49 y `/escritura/gracias` no cambian · fuente: `issue.md:16`.
- **S2** · La miniatura de `i.ytimg.com` antes del clic cumple RN-22 y RF-56: es una imagen (no un script ni un iframe),
  no deja cookies y su dominio no calza con `google*` ni `youtube*` del criterio de RN-22; RF-56 la pide expresamente ·
  fuente: Spec RF-56, RN-22, diseño §10 («ninguna cookie de Google entra antes de que la persona decida») (P1).
- **S3** · La miniatura es `https://i.ytimg.com/vi/<id>/hqdefault.jpg` (existe para todo video público); la imagen va con
  `alt=""` porque el botón ya nombra la acción y no hay texto de miniatura en las fuentes · fuente: Spec RF-56, diseño §10.
- **S4** · `/escritura/videos` no entra a `RUTAS_SITIO`: usa el encabezado del embudo (solo la marca «iapro») y el pie
  del embudo (legales y «configurar cookies»), que cumplen «encabezado mínimo» y «sin menú pesado» · fuente:
  `04-prompts-v0.md` §5, diseño §10, `issue.md:16` (P2).
- **S5** · `utm_content=videos` reemplaza el `utm_content` de la visita y conserva `utm_source`, `utm_medium` y
  `utm_campaign`; sin UTM de la visita, `utm_source=sitio_web` y `utm_medium=referral` como en el resto del sitio · fuente:
  Spec RF-56, `issue.md:16`, `src/lib/sitio.ts` (`utmSitio`) y «RF-45 · C4».
- **S6** · Los botones usan los textos que ya existen `landing.botonDemo` («Agendar una demo de 30 minutos») y
  `landing.botonPrueba` («Probar gratis 14 días»), los mismos que fija `04-prompts-v0.md` §5 · fuente: §5 y diseño §12.1.
- **S7** · El `title` y la `description` de la página son `videos.titulo` y `videos.texto` (la Spec pide metadatos
  propios y las fuentes no traen otros) · fuente: Spec RF-56. Si Next 16 exige `metadataBase` para la ruta relativa de
  `og:image`, se resuelve dentro de la página (guía de `metadata` en `node_modules/next/dist/docs/`), sin tocar
  `src/app/layout.tsx`.

## 7. Preguntas abiertas
- P1 · La miniatura de `i.ytimg.com` (servidor de imágenes de YouTube, de Google) se pide antes del clic: ¿Sergio la
  acepta así o prefiere un bloque de color sin imagen hasta apretar? · **Bloquea:** no · **Se resuelve con:** Spec RF-56
  (la pide) y RN-22 (su criterio no la alcanza); supuesto S2.
- P2 · En el encabezado del embudo, la marca «iapro» enlaza a `/empezar` (Diagnóstico), también en `/escritura/empezar`
  y `/escritura/gracias`: ¿debería llevar a `/escritura` en las páginas de la oferta? · **Bloquea:** no · **Se resuelve
  con:** `src/components/SiteHeader.tsx` (comportamiento actual; cambiarlo es otro pedido).
- P3 · El estado de RF-56 y RN-22 en la Spec queda «pendiente»: esta tarea no toca `docs/_md/**` (riesgo alto). ¿Lo marca
  Sergio, como pasó con RF-49 («construido (17-dic-2026)»)? · **Bloquea:** no · **Se resuelve con:** Spec §6.4 (fila de
  RF-49) y skill `reglas-proyecto` §La Spec.

## 8. Fuera de la Spec
- El orden por bloques que sugiere el issue (`issue.md:15`) es una guía para construir, no una tanda: la tarea es una
  sola, con estos criterios.

# Construcción · tarea 106 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/content/escritura.ts | M | Objeto `videos` (`titulo`, `texto`, `boton: "Ver el video"`, `videos[0..1]` con `titulo`, `queVes`, `duracion`) con los textos literales de `04-prompts-v0.md` §5 y el botón del diseño §10; su comentario dice que su fuente no es §12 |
| src/config/publico.ts | M | `videoComoHacerEscrituraYoutubeId: ""` con su comentario (`NEXT_PUBLIC_VIDEO_COMO_HACER_ESCRITURA_YOUTUBE_ID` manda); `videoComoFuncionaYoutubeId` sin cambios |
| src/lib/escritura-videos.ts | A | Lógica pura: `urlMiniaturaYoutube` (`https://i.ytimg.com/vi/<id>/hqdefault.jpg`), `armarVideos` (una tarjeta por ID válido, reutiliza `esIdYoutube`, orden de `videos.videos`) y `enlacesVideos` (UTM de la visita o `utmSitio("escritura")`, con `content: "videos"`; reutiliza `enlaceAgendar` y `enlacePruebaEscritura` sin cambiarlos) |
| src/components/escritura/VideoYoutube.tsx | M | Prop opcional `miniatura`: con ella, el contenedor suma `relative isolate overflow-hidden` y un `<img alt="">` (lazy, sin referer) detrás del botón; sin ella, el HTML es idéntico al de antes. El iframe sigue solo en la rama `if (abierto)`. Comentario «Sin miniatura hasta RF-56» actualizado |
| src/components/escritura/TarjetaVideo.tsx | A | Tarjeta de un video: fachada con miniatura y, debajo, `h2` con el título, qué se ve y la duración (`article` con `aria-labelledby`) |
| src/components/escritura/BotonesVideos.tsx | A | `"use client"`: `landing.botonDemo` (`Link`, estilo `botonCta`) y `landing.botonPrueba` (`a`, estilo `botonContorno`) con destinos de `enlacesVideos(window.location.search)` por `useSyncExternalStore`, igual que `BotonAgendar` y `BotonPruebaEscritura` |
| src/app/escritura/videos/page.tsx | A | La página: un `h1`, el texto, la grilla de tarjetas (apiladas en móvil, 2 columnas desde `md` cuando hay dos) y al final los botones. `metadata` con `title`/`description` = `videos.titulo`/`videos.texto`, `openGraph.images` = `/iapro-logo.png` y `metadataBase` desde `urlSitio()` (si no hay dirección configurada, Next usa su respaldo local con un aviso de build) |
| next.config.ts | M | Quitadas las 4 líneas del desvío provisorio `/escritura/videos` → `/escritura` (3 de comentario y la regla); nada agregado |

## Criterios → test que lo cubre
Corrido en local: `pnpm exec vitest run src/lib/escritura.test.ts src/lib/sitio.test.ts src/lib/ofertas/escritura.test.ts` → 3 archivos, 64 pasados. `pnpm test` → 36 archivos, 429 pasados. `pnpm typecheck` → sin errores. `pnpm exec eslint` sobre los archivos tocados → sin avisos.
- C1 → `src/lib/escritura.test.ts` › «RF-56 · C1 · los textos de videos están tal cual en 04-prompts-v0.md §5» y «RF-45 · C1 · …» (verde)
- C2 → «RF-56 · C2 · los IDs salen de publico.ts y la variable pública manda» (verde)
- C3 → «RF-56 · C3 · sin IDs no hay iframes ni miniaturas» (verde)
- C4 → «RF-56 · C4 · con un ID aparece una tarjeta» (verde)
- C5 → «RF-56 · C5 · con los dos IDs aparecen las dos tarjetas en orden» (verde)
- C6 → «RF-56 · C6 · con miniatura, antes del clic solo hay la imagen y el botón» (verde)
- C7 → «C8 · antes del clic la fachada no carga YouTube» y «RF-56 · C7 · sin miniatura la fachada y /escritura/gracias no cambian» (verde)
- C8 → «C5 · con ID válido aparece la sección Cómo funciona» y «RF-56 · C8 · el iframe es de youtube-nocookie y solo tras el clic» (verde)
- C9 → «RF-56 · C9 · los dos botones llevan utm_content=videos sobre el de la visita» (verde)
- C10 → «RF-56 · C10 · sin UTM los botones usan los del sitio y nunca un dato personal» (verde)
- C11 → «RF-56 · C11 · la página: un h1, tarjetas y al final los dos botones, sin textos propios» (verde)
- C12 → «RF-56 · C12 · metadatos propios con og:image» (verde) y `pnpm build` en local: termina bien, `/escritura/videos` sale estática (○) con `<title>Mira Escritura en un clic funcionando · iapro</title>`, su `description` y `og:image` (sin variables: `http://localhost:3000/iapro-logo.png`, con el aviso de Next de `metadataBase`). El paso oficial es el `build` de `04-gate.json`
- C13 → «RF-56 · C13 · RN-22 · la página no carga nada de Google antes del clic» (verde); además el HTML prerenderizado de `/escritura/videos` no nombra `youtube`, `google` ni `ytimg` (con los IDs vacíos no hay tarjetas)
- C14 → «RF-56 · C14 · …», `src/lib/sitio.test.ts` «C5/C6 · …» y `src/lib/ofertas/escritura.test.ts` (verdes); `git diff origin/dev -- next.config.ts` muestra solo 4 líneas `-` y ninguna `+`
- C15 → «RF-56 · C15 · /escritura/videos usa el encabezado mínimo del embudo» (verde; `RUTAS_SITIO` sin cambios)
- C16 → sin test (revisor-ui a 375 px y fotos del robot). Lo que lo favorece en el código: contenedor `px-4` sin anchos fijos, tarjetas en una columna bajo `md`, botones de `sitio/ui` con `min-h-12` (48 px) y `w-full` en el teléfono

`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/106/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno respecto del alcance. Decisiones dentro de él:
  - `metadataBase` se resuelve en la página con `urlSitio()` de `publico.ts` (S7: sin tocar `src/app/layout.tsx`). En el build del gate, sin variables, Next usa `http://localhost:3000` y avisa; en Railway la URL correcta depende de que `SITIO_URL` o `RAILWAY_PUBLIC_DOMAIN` existan **al compilar** (no lo puedo comprobar desde la fábrica: queda para la revisión).
  - Botones: demo con el estilo principal del sitio (`botonCta`, naranjo) y prueba con `botonContorno`, como el resto del sitio; la referencia v0 usaba primario y acento.
  - La miniatura usa `<img>` simple con `eslint-disable-next-line @next/next/no-img-element` (igual que `src/app/gracias/page.tsx`), porque la spec deja fuera `next/image` con `images.remotePatterns`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas para el informe (FA-128, fuera de alcance)
- P2 de la spec sigue abierta: la marca «iapro» del encabezado del embudo lleva a `/empezar` también en `/escritura/videos`.
- P3: RF-56 y RN-22 siguen «pendiente» en la Spec; marcarlos y regenerar el mapa es de otra tarea o de Sergio.

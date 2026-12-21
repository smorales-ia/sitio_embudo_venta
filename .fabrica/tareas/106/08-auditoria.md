VEREDICTO: PASA

# Auditoría ciega · tarea 106 · vuelta 1 · sha `3dd4518`

Auditor ciego (etapa 8, DF-007). Leí solo `01-spec.md`, el diff contra `origin/dev`, la Spec por el mapa (§6.8: RF-56, RN-22), las fuentes de textos (`04-prompts-v0.md` §5, diseño §10 y §12) y el código. Los comandos del gate los corrí yo.

## Criterios de la spec

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/content/escritura.ts:174-191`: `titulo`, `texto`, `boton: "Ver el video"`, dos videos con `titulo`/`queVes`/`duracion`. Cotejado letra por letra contra `docs/embudo-escritura/04-prompts-v0.md:173-176` y «Ver el video» en `01-diseno-construccion.md:240`. vitest «RF-56 · C1» y «RF-45 · C1» (ajustada, filtra `videos`) en verde |
| C2 | OK | `src/config/publico.ts:34` `videoComoHacerEscrituraYoutubeId: ""`; `:28` `videoComoFuncionaYoutubeId: ""` sin cambios. `src/app/escritura/videos/page.tsx:31-38` escribe `process.env.NEXT_PUBLIC_VIDEO_COMO_FUNCIONA_YOUTUBE_ID`, `process.env.NEXT_PUBLIC_VIDEO_COMO_HACER_ESCRITURA_YOUTUBE_ID` y `valorPublico(`. vitest «RF-56 · C2» verde |
| C3 | OK | `src/lib/escritura-videos.ts:33-37`: `trim()` + `esIdYoutube` (regex `^[A-Za-z0-9_-]{11}$`, `src/lib/escritura-gracias.ts:9-11`) descarta `undefined`, `""`, `"  "`, `"abc"`, `"abc def ghij"`. vitest «RF-56 · C3» verde |
| C4 | OK | `escritura-videos.ts:38-45` arma `id`, `titulo`, `queVes`, `duracion`, `boton`, `miniatura = https://i.ytimg.com/vi/<id>/hqdefault.jpg` (`:13-15`). vitest «RF-56 · C4» verde |
| C5 | OK | `escritura-videos.ts:34` recorre `[idComoFunciona, idComoHacer]` en ese orden y toma `videos.videos[i]`. vitest «RF-56 · C5» verde; medición en Chrome con los dos IDs: dos `<img>` en orden `abcdefghijk`, `ABCDEFGHIJ_` |
| C6 | OK | `VideoYoutube.tsx:51-63`: `<img src={miniatura} alt="" … referrerPolicy="no-referrer">` detrás del botón; sin iframe antes del clic. vitest «RF-56 · C6» verde (`renderToStaticMarkup`: `<img`, `alt=""`, «Ver el video», sin `<iframe`, sin `/youtube/i` ni `/google/i`) |
| C7 | OK | Sin `miniatura` el `className` queda idéntico al de `dev` (`fondo-oscuro flex aspect-video …`, `VideoYoutube.tsx:48-49`) y no se emite `<img>`. `src/app/escritura/gracias/page.tsx:47` no pasa `miniatura` (fuera del diff). vitest «C8 · antes del clic la fachada no carga YouTube» (RF-49, sin cambios) y «RF-56 · C7» verdes |
| C8 | OK | Un solo `<iframe` en `VideoYoutube.tsx`, dentro de `if (abierto) {` con `src={urlEmbedYoutube(id)}` (`youtube-nocookie.com/embed/<id>?rel=0&autoplay=1`, `escritura-gracias.ts:14-16`). vitest «C5 · con ID válido…» y «RF-56 · C8» verdes |
| C9 | OK | `escritura-videos.ts:53-60`: `{ ...parseUtm(search), content: "videos" }` → `enlaceAgendar(…, "escritura")` y `enlacePruebaEscritura(…, base)` sin cambiar esos módulos. vitest «RF-56 · C9» verde; en Chrome con `?utm_source=google&utm_medium=cpc&utm_campaign=escritura&utm_content=anuncio-1&email=a%40b.cl` los `href` traen `utm_content=videos` y conservan source/medium/campaign |
| C10 | OK | Sin UTM: `utmSitio("escritura")` → `utm_source=sitio_web&utm_medium=referral&utm_content=videos`; `utmToParams` solo pasa `utm_*`, así `email`/`fbclid` no viajan. vitest «RF-56 · C10» verde; Chrome: `href` sin `email`, `@`, `fbclid` ni `l=` |
| C11 | OK | `page.tsx`: un `<h1` (`:43`), orden `videos.titulo` (`:13`) → `videos.texto` (`:14`) → `armarVideos(` (`:30`) → `<BotonesVideos` (`:58`). `BotonesVideos.tsx:23-28` usa `landing.botonDemo`, `landing.botonPrueba`, `enlacesVideos(busqueda)` con `window.location.search` (`:10`). Ningún texto propio en los tres archivos (regex de «RF-45 · C12»). vitest «RF-56 · C11» verde; Chrome: `h1 = 1` |
| C12 | OK | `page.tsx:11-21` `export const metadata` con `title`/`description` = `videos.titulo`/`videos.texto`, `openGraph.images: ["/iapro-logo.png"]`, `metadataBase` desde `urlSitio()`. `pnpm build` rc=0, `○ /escritura/videos` estática. HTML compilado: `<title>Mira Escritura en un clic funcionando · iapro`, `og:image …/iapro-logo.png`. vitest «RF-56 · C12» verde |
| C13 | OK (RN-22) | Los tres archivos no coinciden con `/<script\|<iframe\|next\/script\|google\|gtag\|youtube\.com\|youtube-nocookie/i` ni nombran `iapro_consent` (vitest «RF-56 · C13» verde). HTML prerenderizado sin IDs: cero coincidencias de `youtube`, `google`, `ytimg`, `<iframe`, `gtag`. Chrome (CDP, `Network.requestWillBeSent`): sin IDs, cero peticiones externas; con los dos IDs, las únicas externas son las dos `i.ytimg.com/vi/<id>/hqdefault.jpg` |
| C14 | OK | `git diff origin/dev...HEAD -- next.config.ts ':(exclude).fabrica'`: 4 líneas `-` (comentario de 3 líneas + regla `/escritura/videos → /escritura`), 0 `+`. vitest «C5/C6 · el desvío existe mientras no haya página…» (`sitio.test.ts:92`, sin cambios) verde; `ofertas/escritura.ts:49` sigue en `/escritura/videos` y su prueba (`:257`) verde; «RF-56 · C14» lista las 6 reglas restantes iguales |
| C15 | OK | `src/lib/sitio.ts:12` `RUTAS_SITIO = ["/", "/documentos", "/escritura"]` sin cambios → `esRutaDelSitio("/escritura/videos") === false`. vitest «RF-56 · C15» verde |
| C16 | OK (medido) | Chrome headless 375×800 (CDP) sobre `pnpm start` del build: **sin IDs** `scrollWidth = 375`, botones 48 px y 52 px; **con los dos IDs** (build con `NEXT_PUBLIC_VIDEO_COMO_FUNCIONA_YOUTUBE_ID=abcdefghijk` y `…_COMO_HACER_…=ABCDEFGHIJ_`) `scrollWidth = 375`, cuatro botones ≥ 48 px («Ver el video» ×2, demo, prueba). Las clases: `min-h-12` (48 px) en `botonCta`/`botonContorno`, `overflow-hidden` + `absolute inset-0 size-full object-cover` en la miniatura |

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 106`)

```
CE1 OK · 34 archivos, todos en la spec o en .fabrica/tareas/106/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: CUMPLE
```
CE4 no aplica (no toca `plantillas/produccion/**`). El aviso `[tamano]` de CE3 es de archivos de `.claude/agents/` que el diff no toca (preexistente en `dev`).

## Alcance (diff `origin/dev...HEAD -- . ':(exclude).fabrica'`, 9 archivos)

| Archivo | §4 | Dentro |
|---|---|---|
| `next.config.ts` | modificar (solo quitar el desvío) | sí: −4 / +0 |
| `src/app/escritura/videos/page.tsx` | crear | sí |
| `src/components/escritura/BotonesVideos.tsx` | crear | sí |
| `src/components/escritura/TarjetaVideo.tsx` | crear (opcional) | sí |
| `src/components/escritura/VideoYoutube.tsx` | modificar (prop `miniatura`) | sí |
| `src/config/publico.ts` | modificar | sí |
| `src/content/escritura.ts` | modificar | sí |
| `src/lib/escritura-videos.ts` | crear | sí |
| `src/lib/escritura.test.ts` | modificar | sí |

Alcance NO respetado: sin cambios en `enlaces-saas.ts`, `sitio.ts`, `utm.ts`, `escritura-gracias.ts`, `salidas.ts`, `proveedores/*`, `calendly-webhook.ts`, `SiteHeader`, `SiteFooter`, `RUTAS_SITIO`, `/escritura/gracias`, `src/app/layout.tsx`, `docs/_md/**`, `docs/brain/**`, `package.json`; ninguna dependencia nueva; ningún `images.remotePatterns`.

## Reglas duras

- `reglas-proyecto`: `docs/decisiones-equipo.md`, `content/legal/`, `docs/_md/**` y `docs/brain/**` intactos (`git diff --stat` vacío). Textos solo desde `src/content/escritura.ts` (C11); tuteo («con tu matriz»), sin exclamaciones. Sin decisión de producto tomada por un agente.
- `stack-app`: página en `src/app/`, lógica pura en `src/lib/` con prueba co-ubicada, valores públicos en `publico.ts` con `NEXT_PUBLIC_*` fijada al compilar, colores por tokens (`text-primary`, `bg-surface`, `border-line`…), sin `next/image`, sin dependencias nuevas. Ningún secreto; `NEXT_PUBLIC_*` solo para IDs públicos.
- RN-22 / consentimiento: la página no lee `iapro_consent` y no carga script ni iframe de Google antes del clic (C13, medido en red).
- `plataforma-datos` / `plataforma-automatizacion`: no aplican (sin Route Handler, sin escritura en Supabase/HubSpot/n8n); la guardia `n8n-sin-negocio.test.ts` corrió dentro de `pnpm test` en verde.
- Ningún dato personal en URL: `utmToParams` solo pasa `utm_*` (C10); `referrerPolicy="no-referrer"` en la miniatura.

## Comandos que corrí (sha `3dd4518`, nube, `node_modules` ya instalado)

| Comando | Resultado |
|---|---|
| `pnpm typecheck` | rc=0 (`next typegen` + `tsc --noEmit`) |
| `pnpm lint` | rc=0 · 0 errores, 20 advertencias preexistentes en archivos fuera del diff |
| `TZ=UTC pnpm test` | rc=0 · 36 archivos, 429 pruebas en verde (los 15 casos «RF-56 · C1…C15» y «C5/C6» de `sitio.test.ts` listados por nombre con `--reporter=verbose`) |
| `pnpm test:hooks` | rc=0 · 1049 pruebas, 1021 pass, 28 skipped, 0 fail |
| `pnpm brain:check` | rc=0 (avisos `[tamano]` preexistentes de `.claude/agents/*`) |
| `pnpm spec:check` | rc=0 · mapa al día, 114 archivos, 0 errores |
| `pnpm build` (sin variables) | rc=0 · `○ /escritura/videos` estática |
| `node scripts/fabrica/alcance.mjs verificar 106` | CUMPLE (arriba) |
| Chrome headless 375 px vía CDP sobre `pnpm start` (sin IDs y con los dos IDs de ejemplo) | C16 y C13 medidos (arriba); procesos detenidos al terminar |

## Observaciones (no son FAIL)

- `og:image` es absoluto solo si hay `SITIO_URL` o `RAILWAY_PUBLIC_DOMAIN` al compilar (`urlSitio()`, `publico.ts:51-56`); sin ellas Next cae a `http://localhost:3000/iapro-logo.png`. El layout raíz tampoco fija `metadataBase`, así que el comportamiento es el mismo del resto del sitio y en Railway la variable existe. Si se quiere independencia del hosting, `SITIO_URL` o `publico.sitioUrl` lo resuelven (S7).
- La miniatura va con `loading="lazy"` aunque la primera tarjeta queda sobre el pliegue en móvil: cosmético, no afecta ningún criterio.

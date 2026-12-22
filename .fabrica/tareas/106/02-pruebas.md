# Pruebas en rojo · tarea 106

## Criterio → test
Todos los casos nuevos están en `src/lib/escritura.test.ts`, bloque «escritura · página de videos (RF-56, RN-22)».

| Cn | Caso | Estado hoy · falla con |
|---|---|---|
| C1 | «RF-56 · C1 · los textos de videos están tal cual en 04-prompts-v0.md §5» | rojo · `falta el objeto videos en src/content/escritura.ts` |
| C1 | «RF-45 · C1 · …» (ajustada: deja fuera `videos`) | verde (sigue vigilando los demás objetos) |
| C2 | «RF-56 · C2 · los IDs salen de publico.ts y la variable pública manda» | rojo · `expected undefined to be ''` |
| C3 | «RF-56 · C3 · sin IDs no hay iframes ni miniaturas» | rojo · `falta src/lib/escritura-videos.ts` |
| C4 | «RF-56 · C4 · con un ID aparece una tarjeta» | rojo · `falta src/lib/escritura-videos.ts` |
| C5 | «RF-56 · C5 · con los dos IDs aparecen las dos tarjetas en orden» | rojo · `falta src/lib/escritura-videos.ts` |
| C6 | «RF-56 · C6 · con miniatura, antes del clic solo hay la imagen y el botón» | rojo · `expected '<div class="fondo-oscuro …' to contain '<img'` |
| C7 | «RF-56 · C7 · sin miniatura la fachada y /escritura/gracias no cambian» | rojo · falla su gemelo de presencia (con miniatura no hay `<img`) |
| C7 | «C8 · antes del clic la fachada no carga YouTube» (RF-49, sin cambios) | verde (guarda de regresión) |
| C8 | «RF-56 · C8 · el iframe es de youtube-nocookie y solo tras el clic» | **verde hoy** (guarda: el comportamiento ya existe) |
| C8 | «C5 · con ID válido aparece la sección Cómo funciona» (existente) | verde |
| C9 | «RF-56 · C9 · los dos botones llevan utm_content=videos sobre el de la visita» | rojo · `falta src/lib/escritura-videos.ts` |
| C10 | «RF-56 · C10 · sin UTM los botones usan los del sitio y nunca un dato personal» | rojo · `falta src/lib/escritura-videos.ts` |
| C11 | «RF-56 · C11 · la página: un h1, tarjetas y al final los dos botones, sin textos propios» | rojo · `falta src/app/escritura/videos/page.tsx` |
| C12 | «RF-56 · C12 · metadatos propios con og:image» | rojo · `expected '' to contain 'export const metadata'` |
| C13 | «RF-56 · C13 · RN-22 · la página no carga nada de Google antes del clic» | rojo · `falta src/app/escritura/videos/page.tsx` |
| C14 | «RF-56 · C14 · con la página creada se retira el desvío provisorio y las demás reglas siguen» | rojo · `falta src/app/escritura/videos/page.tsx` |
| C14 | `src/lib/sitio.test.ts` «C5/C6 · el desvío existe mientras…» y `src/lib/ofertas/escritura.test.ts` (sin cambios) | verde |
| C15 | «RF-56 · C15 · /escritura/videos usa el encabezado mínimo del embudo» | **verde hoy** (guarda: la ruta no está en `RUTAS_SITIO`) |

## Comando corrido
- `pnpm exec vitest run src/lib/escritura.test.ts src/lib/sitio.test.ts src/lib/ofertas/escritura.test.ts` → 51 pasados · 13 fallidos (los 13 rojos de la tabla; `sitio` y `ofertas/escritura` en verde).
- `pnpm typecheck` → sin errores.

Los rojos de C3 a C5, C9 y C10 son la aserción explícita de que el módulo que crea la spec aún no existe; no hay import
roto en el archivo (se carga dentro de cada caso, con `import("./escritura-videos")`; se probó aparte que ese import
relativo resuelve).

## Contrato que fijan las pruebas (para el constructor)
- `src/lib/escritura-videos.ts` exporta `armarVideos({ idComoFunciona?, idComoHacer? })` →
  `{ titulo, texto, tarjetas: { id, titulo, queVes, duracion, boton, miniatura }[] }` y
  `enlacesVideos(search, base?)` → `{ demo, prueba }`.
- `VideoYoutube` sigue siendo export con nombre; la prop nueva se llama `miniatura` (imagen con `alt=""`). El
  `<iframe>` queda dentro del bloque `if (abierto) { … }`.
- En `page.tsx` las primeras apariciones van en este orden: `videos.titulo`, `videos.texto`, `armarVideos(`,
  `<BotonesVideos` (C11, orden literal de la spec). Un solo `<h1`.
- `<VideoYoutube`, `miniatura`, `queVes` y `duracion` van en `page.tsx` o en `TarjetaVideo.tsx`.
- `BotonesVideos.tsx` lleva `"use client"` y llama a `enlacesVideos` con `window.location.search`.
- En `page.tsx`, `BotonesVideos.tsx` y `TarjetaVideo.tsx`, ni en comentarios, pueden aparecer `google`, `gtag`,
  `youtube.com`, `youtube-nocookie`, `<iframe`, `<script`, `next/script` ni `iapro_consent` (C13).

## Criterios sin test
- C16 · revisor-ui en el navegador a 375 px y fotos del robot de capturas · vitest corre en node, sin navegador ni layout.
- C12 (parte `pnpm build`) y C14 (parte `git diff origin/dev...HEAD -- next.config.ts`: solo 4 líneas quitadas) · paso
  `build` del gate y revisor/auditor · no son de vitest.

## Candado (el constructor no puede editarlos)
- src/lib/escritura.test.ts

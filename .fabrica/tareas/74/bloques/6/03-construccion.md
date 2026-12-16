# Construcción · tarea 74 · bloque 6/7 · RF-49 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/calendly.ts` | M | `rutaGracias(oferta?: Oferta)`: `escritura` → `/escritura/gracias`; lo demás → `/gracias` (C1) |
| `src/components/funnel/Funnel.tsx` | M | al reservar, `router.push(rutaGracias(oferta))` con la prop `oferta` que dejó el bloque 3; `/empezar` (sin oferta) sigue en `/gracias` (C2) |
| `src/content/escritura.ts` | M | objeto `gracias` con los textos literales de §12.5, «Cómo funciona» (§12.1) y «Ver el video» (§10), más `metaTitulo` (ver «Desvíos») (C3) |
| `src/lib/escritura-gracias.ts` | A | lógica pura: `esIdYoutube` (11 caracteres `[A-Za-z0-9_-]`, como `/gracias`), `urlEmbedYoutube` (`youtube-nocookie.com/embed/<id>?rel=0&autoplay=1`) y `armarGracias({ videoId, saasUrl })`: sin ID válido quita la sección y el 3.er paso (S1); sin URL del SaaS, `prueba = null` (C4 a C7) |
| `src/components/escritura/VideoYoutube.tsx` | A | fachada `"use client"`: antes del clic, bloque 16:9 en `bg-primary` con el botón (texto de la prop, mínimo 48 px de alto) y ninguna petición a YouTube; al apretar, el iframe sin cookies y el foco pasa al video (RN-22, C8). Sin miniatura (RF-56) |
| `src/app/escritura/gracias/page.tsx` | A | página con `armarGracias`, `Tarjeta` y `botonPrimario` de `src/components/funnel/ui.tsx`, igual en forma a `/gracias`; `title` = `gracias.metaTitulo` (mismo texto que el título) y `robots` sin índice (S6). Lee `NEXT_PUBLIC_VIDEO_COMO_FUNCIONA_YOUTUBE_ID` con `valorPublico` y la URL del SaaS con `urlSaasEscritura` de `src/lib/enlaces-saas.ts` (reutilizada: variable pública con prioridad, sin «/» final) (C9, C10) |
| `src/config/publico.ts` | M | `videoComoFuncionaYoutubeId: ""` (C10). `saasEscrituraUrl` ya la dejó el bloque 1: no se tocó |

`src/content/sitio.ts` y `src/lib/sitio.test.ts` no se tocaron: el bloque 1 ya dejó el ítem «Escritura en un clic» → `/escritura`
en el menú (C11 y C12 estaban en verde al empezar, según `02-pruebas.md`, y siguen así).

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run src/lib/calendly.test.ts src/lib/escritura.test.ts src/lib/sitio.test.ts` → 3 archivos, 39 pasados.
Suite completa `pnpm exec vitest run` → 35 archivos, 388 pasados. `pnpm typecheck` sin errores; eslint de los 7 archivos de
código sin problemas; `pnpm build` sale 0; `pnpm spec:check` 0 errores; `pnpm brain:check` sin errores (2 avisos de tamaño
en `.claude/agents/`, ya estaban); `node scripts/fabrica/alcance.mjs verificar 74` CUMPLE (CE1, CE2, CE3);
`base-vigente.mjs revisar --spec` sale 0 (sin plantillas).
- C1 → `src/lib/calendly.test.ts` › «C1 · con oferta escritura la ruta de gracias es /escritura/gracias» (verde)
- C2 → `grep -c 'router.push("/gracias")' src/components/funnel/Funnel.tsx` = 0 · `grep -c "rutaGracias(" …` = 1
- C3 → `src/lib/escritura.test.ts` › «C3 · los textos de gracias están tal cual en el diseño» (verde; «RF-45 · C1» sigue verde)
- C4 → `src/lib/escritura.test.ts` › «C4 · gracias sin ID de video no muestra la sección» (verde)
- C5 → `src/lib/escritura.test.ts` › «C5 · con ID válido aparece la sección Cómo funciona» (verde)
- C6 → `src/lib/escritura.test.ts` › «C6 · el botón de prueba va a la URL del SaaS» (verde)
- C7 → `src/lib/escritura.test.ts` › «C7 · sin URL del SaaS no hay botón de prueba» (verde)
- C8 → `src/lib/escritura.test.ts` › «C8 · antes del clic la fachada no carga YouTube» (verde)
- C9 → `pnpm build` sale 0 y su tabla lista `○ /escritura/gracias` · `grep -c "armarGracias" src/app/escritura/gracias/page.tsx` = 2
- C10 → `grep -c 'videoComoFuncionaYoutubeId: ""' src/config/publico.ts` = 1 · `grep -c "NEXT_PUBLIC_VIDEO_COMO_FUNCIONA_YOUTUBE_ID" src/app/escritura/gracias/page.tsx` = 1
- C11 → `src/lib/sitio.test.ts` › «C11 · el menú suma Escritura en un clic hacia /escritura» (verde, del bloque 1)
- C12 → `src/lib/sitio.test.ts` › «C12 · la etiqueta Escritura en un clic está tal cual en el diseño» (verde)

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **`gracias.metaTitulo`** (no está en la lista de §3 de la spec): la prueba C3 del candado exige 8 textos en `gracias` y
  la spec nombra 7 (`titulo`, 3 `pasos`, `videoTitulo`, `videoBoton`, `boton`). El 8.º es el título de la pestaña, con el
  mismo texto literal que `titulo` («Listo, tu demo está agendada», §12.5), en el patrón de `gracias.metaTitulo` del
  Diagnóstico (`src/content/landing.ts`). Así S6 («`title` = `gracias.titulo`») se cumple en lo que ve la persona y no se
  inventa ningún texto. Si el aprobador prefiere 7 textos, ver «Tests que creo mal».
- **Botón de prueba:** va a la URL del SaaS tal cual (spec §3 NO y S3), aunque el bloque 1 ya dejó `enlacePruebaEscritura`
  (alta `/crear-cuenta` con `origen=embudo` y UTM) para la landing. Nota para INT-1 o para RF-54: los dos botones «Probar
  gratis» de la oferta llevan hoy a destinos distintos (landing → `/crear-cuenta?…`, gracias → la raíz del SaaS).

## Tests que creo mal (no los toqué: decide el aprobador)
- `src/lib/escritura.test.ts` › «C3 · los textos de gracias están tal cual en el diseño» · `expect(todos.length).toBe(8)`
  no calza con los 7 textos que la spec C3 enumera; lo cumplí con `metaTitulo` (ver «Desvíos»). Propongo, si se quiere
  el objeto sin ese campo, bajar el número a 7 y quitar `metaTitulo` (la página usaría `gracias.titulo`, como dice S6).

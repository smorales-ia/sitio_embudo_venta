# Spec · tarea 112 · privacidad: agregar Google (YouTube) como proveedor antes de cargar los IDs de los videos

Estado: LISTA

- **Interfaz:** APP · **Tipo:** docs · **Scope:** embudo-iapro · **Issue:** #112

## 1. Objetivo
Las páginas de la oferta `escritura` ya muestran videos de YouTube (miniatura de `i.ytimg.com` en `/escritura/videos` y
reproductor de `youtube-nocookie.com` al apretar, también en `/escritura/gracias`), pero la política de privacidad y la
de cookies no nombran a YouTube. Esta tarea agrega una fila en cada documento legal para que la persona que visita el
sitio sepa que Google (YouTube) recibe datos, **antes** de que Sergio cargue los IDs de los videos en Railway.

## 2. Contexto (fuentes)
- **RF-21** (Spec §3): `/legal/privacidad` y `/legal/cookies` muestran `content/legal/*.md` con los tokens de
  `src/config/empresa.ts`; criterio de la Spec: `src/lib/tokens.test.ts`. Es el requisito que obliga a publicar la fila.
- **RF-56** (Spec §6.8): `/escritura/videos` muestra la miniatura de `i.ytimg.com` y carga el iframe de
  `youtube-nocookie.com` solo al apretar «Ver el video». Construido en #106 (`src/lib/escritura-videos.ts`,
  `src/components/escritura/VideoYoutube.tsx`), aunque la columna «Estado» de la Spec todavía dice «pendiente».
- **RF-49** (Spec §6.4): `/escritura/gracias` muestra el video «Cómo funciona» con la misma fachada (`VideoYoutube`
  sin miniatura; `src/app/escritura/gracias/page.tsx:47`).
- **RN-22** (Spec §6.8): ningún script de Google se carga sin una acción de la persona; la fachada cubre YouTube.
- **Innegociable 1 de `CLAUDE.md`** (ley 21.719): un proveedor nuevo de datos se agrega a `content/legal/privacidad.md`
  antes de usarlo. Skill `reglas-proyecto` §Ley 21.719: los textos legales los aprueba Sergio; cambiar un legal es riesgo alto.
- **Textos literales:** los fija el cuerpo de `issue.md` (Notas, «Qué decir»), escrito por el responsable. No hay
  documento de decisiones para los legales: el texto es el del issue, tal cual.
- No hay ⚠ en el mapa para RF-21, RF-56, RF-49 ni RN-22. Ningún ADR ni RO de `docs/brain/` nombra `content/legal/`.
- **Tres IDs en un issue:** no se construye ninguna RF nueva. RF-56 y RF-49 ya están en el código; la única obligación
  que queda es la de RF-21 (publicar en los legales lo que el sitio ya hace). Es un solo cambio de texto legal, con una
  sola revisión de Sergio (`CLAUDE.md` «Cómo trabajar» 3: requisitos acoplados que la spec justifica).

## 3. Alcance
**SÍ**
- En `content/legal/privacidad.md` §4 «Con quién los compartimos», una fila nueva en la tabla de proveedores:
  Proveedor «Google (YouTube)» · Para qué «Mostrar los videos de la página de videos y de la página de gracias; YouTube
  recibe tu dirección IP cuando se carga la miniatura o el video» · País «Estados Unidos», ubicada justo debajo de la
  fila «Google (Calendar y Meet)» (S2).
- La fila «Google (Calendar y Meet)» queda tal cual, sin fundirse con la nueva.
- En `content/legal/cookies.md`, tabla «Cookies que usamos», una fila nueva: Tipo «Video» · Para qué «Reproducir los
  videos de la oferta» · Proveedor «YouTube (Google)» · ¿Necesita tu permiso? «No: el video se carga solo cuando
  aprietas «Ver el video», y usamos la versión sin cookies de YouTube», ubicada justo debajo de la fila «Agenda»
  (Calendly), que es su patrón (S2).
- Ninguna otra línea de los dos documentos cambia y no aparece ningún token `{{…}}` nuevo (RF-21).

**NO**
- Código de `src/` (incluidos `src/config/publico.ts`, `src/config/empresa.ts` y `src/lib/tokens.ts`), tests, la Spec
  (`docs/_md/**`) ni su mapa (`docs/brain/spec-mapa.md`): lo dice el issue («Alcance: solo los dos documentos legales»).
- La fecha de actualización (`fechaActualizacion` en `src/config/empresa.ts`): no se toca; ver P1.
- RF-60 (Meta como proveedor de «comentarios y mensajes» y el párrafo del estado de la cuenta del SaaS en
  `privacidad.md`): queda para la tanda E, que aún no tiene número de issue (`issue.md` Notas: «RF-60 queda para la
  tanda E, con su propio issue, y esta tarea no debe adelantarla ni tocar su párrafo»). La fila «Meta» actual no cambia.
- La tabla §2 «Qué datos recolectamos» de `privacidad.md` (no se agrega la dirección IP como dato): el issue no lo pide.
- Poner la fachada en `/gracias` o en `/documentos`, o cambiar `VideoYoutube` (ver P2 y §8).
- Corregir la columna «Estado» de RF-56 en la Spec.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `content/legal/privacidad.md` | modificar | Una fila «Google (YouTube)» en la tabla de §4, debajo de «Google (Calendar y Meet)» (C1 a C3) |
| `content/legal/cookies.md` | modificar | Una fila «Video» en la tabla de cookies, debajo de «Agenda» (C4 a C6) |

Carril esperado: `sin-codigo` (solo `.md`). `src/lib/tokens.test.ts` solo se corre (C7), no se modifica.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 112`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de esta tarea; carril sin código: cada Cn se verifica con un comando):
- **C1** · Dado `content/legal/privacidad.md` en la rama · Cuando se busca la fila nueva · Entonces existe exactamente
  una línea igual a
  `| Google (YouTube) | Mostrar los videos de la página de videos y de la página de gracias; YouTube recibe tu dirección IP cuando se carga la miniatura o el video | Estados Unidos |`
  · **Verifica:** `grep -cxF '| Google (YouTube) | Mostrar los videos de la página de videos y de la página de gracias; YouTube recibe tu dirección IP cuando se carga la miniatura o el video | Estados Unidos |' content/legal/privacidad.md` → `1`
- **C2** · Dado `content/legal/privacidad.md` en la rama · Cuando se busca la fila de Calendar y Meet · Entonces sigue
  existiendo exactamente una línea igual a `| Google (Calendar y Meet) | Invitación y videollamada | Estados Unidos |` y
  la línea siguiente es la fila de C1
  · **Verifica:** `grep -A1 -xF '| Google (Calendar y Meet) | Invitación y videollamada | Estados Unidos |' content/legal/privacidad.md`
  → imprime 2 líneas: la de Calendar y Meet y, debajo, la de C1
- **C3** · Dado el diff de la rama contra `dev` · Cuando se cuentan las líneas de `privacidad.md` · Entonces hay 1
  línea agregada y 0 borradas (la fila «Meta», el resto de la tabla y los demás párrafos quedan iguales)
  · **Verifica:** `git diff --numstat origin/dev...HEAD -- content/legal/privacidad.md ':(exclude).fabrica'` → `1	0	content/legal/privacidad.md`
- **C4** · Dado `content/legal/cookies.md` en la rama · Cuando se busca la fila nueva · Entonces existe exactamente una
  línea igual a
  `| Video | Reproducir los videos de la oferta | YouTube (Google) | No: el video se carga solo cuando aprietas «Ver el video», y usamos la versión sin cookies de YouTube |`
  · **Verifica:** `grep -cxF '| Video | Reproducir los videos de la oferta | YouTube (Google) | No: el video se carga solo cuando aprietas «Ver el video», y usamos la versión sin cookies de YouTube |' content/legal/cookies.md` → `1`
- **C5** · Dado `content/legal/cookies.md` en la rama · Cuando se busca la fila de Calendly · Entonces la línea que
  empieza con `| Agenda | Mostrar el calendario y registrar tu reserva | Calendly |` sigue igual y la línea siguiente es
  la fila de C4 (la de «Medición» queda debajo de la nueva)
  · **Verifica:** `grep -A2 -F '| Agenda | Mostrar el calendario y registrar tu reserva | Calendly |' content/legal/cookies.md`
  → imprime 3 líneas: Agenda, la fila de C4 y la que empieza con `| Medición |`
- **C6** · Dado el diff de la rama contra `dev` · Cuando se cuentan las líneas de `cookies.md` · Entonces hay 1 línea
  agregada y 0 borradas
  · **Verifica:** `git diff --numstat origin/dev...HEAD -- content/legal/cookies.md ':(exclude).fabrica'` → `1	0	content/legal/cookies.md`
- **C7** · Dado los dos documentos con sus filas nuevas · Cuando se cuentan las líneas con tokens y se corre la prueba de
  RF-21 · Entonces no hay ningún token nuevo (las líneas con `{{` siguen siendo 6 en `privacidad.md` y 3 en
  `cookies.md`) y la prueba pasa
  · **Verifica:** `grep -c '{{' content/legal/privacidad.md content/legal/cookies.md` → `content/legal/privacidad.md:6`
  y `content/legal/cookies.md:3`; y `pnpm vitest run src/lib/tokens.test.ts` → `1 passed` (antes, si falta:
  `test -d node_modules || pnpm install --frozen-lockfile`)

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. No hay escrituras en Supabase, HubSpot ni n8n; solo cambia texto publicado.
- **Riesgo legal y nivel:** **alto**, siempre: `content/legal/**` está en `riesgo.reglas_proyecto` de
  `factory.config.json` («texto legal publicado; lo aprueba el responsable»). Nunca auto-merge: el PR lo mezcla Sergio.
  Nada lo baja.
- **Riesgo de exactitud del texto (para Sergio al revisar el PR):**
  - La fila de cookies dice que «el video se carga solo cuando aprietas». Es cierto en `/escritura/videos` y en
    `/escritura/gracias` (fachada `VideoYoutube`). La miniatura de `/escritura/videos` sí se pide a `i.ytimg.com` al
    entrar, pero es una imagen sin cookies y sin referer (`VideoYoutube.tsx:51-62`); eso lo cubre la fila de privacidad
    («cuando se carga la miniatura o el video»). Por eso no se bloquea (la recepción lo marcó como duda 2).
  - `/gracias` (oferta `diagnostico`, `src/app/gracias/page.tsx:46-54`) y `/documentos` (`src/app/documentos/page.tsx:77-86`)
    cargan el iframe de `youtube-nocookie.com` **al entrar**, sin fachada, si tienen su ID
    (`NEXT_PUBLIC_VIDEO_GRACIAS_YOUTUBE_ID`, `NEXT_PUBLIC_VIDEO_DOCUMENTOS_YOUTUBE_ID`). En `src/config/publico.ts` los
    dos están vacíos; la fábrica no puede ver si Railway los tiene. Si alguno se llena, la frase de cookies deja de ser
    cierta para esa página (ver P2).
- **S1** · Los textos de las dos filas son literales del cuerpo de `issue.md` (Notas, «Qué decir»), escrito por el
  responsable; en la celda de cookies, las comillas interiores «Ver el video» se escriben tal cual (es el texto del botón,
  `src/content/escritura.ts:164` y `:176`) y el separador es «No:» como en el issue, no «No,» como la fila de Calendly.
- **S2** · Ubicación de las filas: el issue no la fija. La de YouTube va debajo de «Google (Calendar y Meet)» (mismo
  proveedor, juntas sin fundirse) y la de video debajo de «Agenda», el patrón que nombra el issue; así las filas que no
  piden permiso quedan antes de «Medición». Es detalle de orden, no de contenido.
- **S3** · RF-60 no tiene issue ni spec (`Grep RF-60` en `.fabrica/tareas/*/01-spec*.md` sin resultados); por eso no
  va con `→ #N`: el propio issue la excluye por su nombre y ningún texto de esta tarea la toca.

## 7. Preguntas abiertas
- P1 · La política dice en su §8 que cada cambio se publica «con su fecha de actualización», pero el issue deja fuera el
  código y la fecha (`fechaActualizacion: "28 de noviembre de 2026"` en `src/config/empresa.ts`) no cambia. ¿Se
  actualiza la fecha en esta misma tarea o en otra? · **Bloquea:** no · **Se resuelve con:** `issue.md` Notas
  («Alcance: solo los dos documentos legales») manda hoy; Sergio puede pedirla al revisar el PR (riesgo alto, lo mezcla él).
- P2 · `/gracias` y `/documentos` cargan el reproductor de YouTube sin fachada si se les pone un ID. ¿Esos IDs quedan
  vacíos, o se pide otra tarea que les ponga la fachada (RN-22 dice «ningún script de Google… sin una acción de la
  persona»)? · **Bloquea:** no · **Se resuelve con:** decisión de Sergio; esta tarea no toca código (`issue.md` Notas).

## 8. Fuera de la Spec
- La columna «Estado» de RF-56 en la Spec dice «pendiente», aunque #106 lo construyó; corregirla no es parte de este
  issue (no se toca `docs/_md/**`).
- El reproductor sin fachada de `/gracias` y `/documentos` (P2): RN-22 está en §6.8 y su criterio mide solo
  `/escritura/videos`; aplicarla a otras páginas pide su propio issue.

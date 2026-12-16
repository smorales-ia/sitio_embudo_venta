# Spec · bloque 1/7 · textos y landing (tarea 74)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-45 · C1». -->

- **Bloque:** 1/7 · **RF:** RF-45 · **Base:** sí

---

<!-- 01-spec-RF-45.md -->
# Spec · tarea 74 · RF-45 · Landing de venta `/escritura` con sus textos literales y el menú del sitio

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #74 (tanda B, bloque 1 «textos y landing», base)

## 1. Objetivo
Nace la página `/escritura`, la landing de venta de «Escritura en un clic» para el estudio escriturador que llega
desde las redes o desde el sitio: titular, los dos botones de decisión (agendar la demo o probar gratis), los
entregables, cómo funciona, para quién es, resguardos, precio, preguntas y cierre, con los textos literales en
`src/content/escritura.ts`. El menú del sitio suma «Escritura en un clic» para llegar a ella.

## 2. Contexto (fuentes)
- Spec RF-45 (§6.4, leída por el mapa: línea 294, sin ⚠): estructura de la landing del diseño §7, textos literales de
  `src/content/escritura.ts` (diseño §12.1); botón de demo → `/escritura/empezar` con los `utm_*` de la visita o
  `utm_source=sitio_web&utm_medium=referral&utm_content=escritura`; botón de prueba gratis → enlace del SaaS de RF-54;
  precio desde con botón a `/precios` del SaaS; prueba social oculta hasta TBD-21; metadatos propios; el menú del
  sitio suma «Escritura en un clic»; nunca «IA que redacta» ni nombres de proveedores de IA. Criterio de la Spec:
  `src/lib/escritura.test.ts` («cada texto de src/content/escritura.ts está tal cual en 01-diseno-construccion.md §12»,
  «el botón de la demo conserva los UTM»); `GET /escritura` responde 200; a 375 px el primer botón se ve sin desplazarse.
- Spec §6.2 (línea 263): `/escritura` vive en `src/app/escritura/page.tsx` y `src/components/escritura/`.
- Spec §6.1 (línea 250): posicionamiento fijo («el software del estudio escriturador»; nunca «IA que redacta», nunca
  proveedores de IA, nunca cifras sin validar) y las dos puertas (demo primaria, prueba gratis secundaria).
- Spec RF-54 (§6.7, línea 333): formato del enlace de entrada al SaaS
  `<saasEscrituraUrl>/crear-cuenta?origen=embudo&l=<token>&utm_source=…&utm_medium=…&utm_campaign=…&utm_content=…`;
  «sin lead (visita anónima) va sin `l`»; `saasEscrituraUrl` vive en `src/config/publico.ts` con
  `https://juridico.iapro.cl` y `NEXT_PUBLIC_SAAS_ESCRITURA_URL` tiene prioridad. La landing es una visita anónima.
- Diseño `docs/embudo-escritura/01-diseno-construccion.md` §7 (líneas 175–199): orden de las 10 partes de la landing
  (encabezado del sitio con el menú de `sitio.ts`, titular, dos botones, entregables «hoy → con el sistema», cómo
  funciona, para quién es / no es, resguardos, precio, prueba social oculta, preguntas, cierre con los dos botones otra
  vez y el pie del sitio). §9 punto 1 (línea 219): el enlace de entrada al SaaS. §12.1 (líneas 280–305): textos.
- Plan `docs/embudo-escritura/02-plan-construccion-tandas.md` §4 «Tanda B» (líneas 85–95).
- Fuente visual (solo DETALLE, sin lo simulado): `docs/embudo-escritura/v0/landing/` — `components/escritura/landing-escritura.tsx`
  (orden de secciones, botones en hero y cierre), `content/escritura.ts` línea 8 (el ítem «Escritura en un clic» va
  después de «Documentos»). Su README dice que nada de esa carpeta se importa desde `src/`.
- Código medido (FA-48): `/escritura` no existe; `src/content/escritura.ts`, `src/components/escritura/` y
  `src/lib/enlaces-saas.ts` no existen; `src/config/publico.ts` no tiene ninguna clave de escritura. El patrón a
  reutilizar ya está: `src/app/page.tsx` y `src/app/documentos/page.tsx` (landing del sitio con
  `src/components/sitio/ui.tsx` y `BotonAgendar`), `src/lib/sitio.ts` (`enlaceAgendar`, `utmSitio`, `RUTAS_SITIO`),
  `src/lib/utm.ts` (`parseUtm`, `utmToParams`), `SiteHeader.tsx` y `SiteFooter.tsx` (menú y pie del sitio en las rutas de
  `RUTAS_SITIO`), y la prueba «tal cual» de `src/lib/sitio.test.ts` (líneas 87–108).
- Skills de proyecto: `reglas-proyecto` (textos literales en `src/content/`, tuteo, posicionamiento de la oferta) ·
  `stack-app` (tokens, móvil a 375 px, tests `src/lib/*.test.ts` en ambiente node, `NEXT_PUBLIC_*` fijo al compilar).
- Sin ADR de la oferta (`docs/brain/decisiones/` solo trae `README.md`) y sin `CLAUDE.md` bajo `src/`.

## 3. Alcance
**SÍ**
- `src/content/escritura.ts` con el objeto `landing` (las claves de §12.1: `metaTitulo`, `metaDescripcion`, `titulo`,
  `subtitulo`, `botonDemo`, `botonPrueba`, `notaPrueba`, `entregablesTitulo`, `entregables[{ titulo, texto, tiempo }]`,
  `comoFuncionaTitulo`, `pasos[{ titulo, texto }]`, `paraQuienTitulo`, `paraQuien[]`, `paraQuienNoTitulo`,
  `paraQuienNo[]`, `resguardosTitulo`, `resguardos[]`, `preciosTitulo`, `preciosTexto`, `preciosBoton`, `faqTitulo`,
  `faq[{ pregunta, respuesta }]`, `cierreTitulo`, `cierreTexto`) y `menuEscritura = { label: "Escritura en un clic",
  href: "/escritura" }`, todo literal del diseño §12.
- Página `/escritura` (`src/app/escritura/page.tsx`) con metadatos propios (`metaTitulo`, `metaDescripcion`) y las
  partes del diseño §7 en su orden: hero (titular, subtítulo, dos botones y nota), entregables con su «hoy → con el
  sistema», cómo funciona, para quién es / no es, resguardos, precio con botón a `/precios` del SaaS, preguntas
  frecuentes y cierre con los dos botones otra vez. Piezas de `src/components/sitio/ui.tsx` y colores de los tokens.
- Botón de demo: `BotonAgendar` con `pagina="escritura"`; `enlaceAgendar(search, "escritura")` lleva a
  `/escritura/empezar` con los `utm_*` de la visita o, sin ellos, `utm_source=sitio_web&utm_medium=referral&utm_content=escritura`.
- Botón de prueba gratis (componente cliente nuevo `src/components/escritura/BotonPruebaEscritura.tsx`): el enlace de
  RF-54 para una visita anónima, `<saasEscrituraUrl>/crear-cuenta?origen=embudo&<utm_*>`, sin `l`, con los mismos
  `utm_*` que el botón de demo; nunca otro parámetro de la URL de la visita.
- `src/lib/enlaces-saas.ts` (nuevo) con `urlSaasEscritura`, `enlacePruebaEscritura` y `enlacePreciosEscritura`;
  `src/config/publico.ts` suma `saasEscrituraUrl: "https://juridico.iapro.cl"` (RF-54), con prioridad de
  `NEXT_PUBLIC_SAAS_ESCRITURA_URL`.
- `/escritura` entra a `RUTAS_SITIO`: lleva el encabezado con logo y menú y el pie del sitio.
- El menú del sitio (`menuSitio.items`, que usan el encabezado y el pie) suma «Escritura en un clic» → `/escritura`,
  después de «Documentos IA».
- `src/lib/sitio.test.ts`: la prueba «tal cual» del copy v3 deja fuera solo el ítem del menú con `href` `/escritura`
  (su texto lo cubre la prueba de `escritura.ts`).
- Prueba co-ubicada `src/lib/escritura.test.ts` con los casos «RF-45 · C1» a «RF-45 · C12».

**NO**
- `/escritura/empezar`, `Funnel` por oferta y los textos §12.2–§12.3 (→ #74 · RF-46 · Spec §6.4; bloque 3 de esta
  tanda, pedido en `issue.md:14`; su spec aún no existe).
- Calificación y pantallas de descarte, textos §12.4 (→ #74 · RN-17 · Spec §6.4; bloque 2, `issue.md:14`).
- `calendlyUrlEscritura`, agenda, `citas` y webhook de Calendly (→ #74 · RF-47 · Spec §6.4; bloque 4, `issue.md:14`).
- Avisos de la cita y `src/content/email-escritura.ts` (→ #74 · RF-48 · Spec §6.4; bloque 5, `issue.md:14`).
- `/escritura/gracias`, `videoComoFuncionaYoutubeId`, textos §12.5 y la ruta de gracias de Calendly (→ #74 · RF-49 ·
  Spec §6.4; bloque 6, `issue.md:14`). Esta spec no decide si `/escritura/gracias` es ruta del sitio.
- El token `l` del enlace al SaaS: no aplica a esta pantalla (visita anónima, Spec RF-54 «sin lead va sin `l`»). Esta
  spec no arma enlaces con token ni los verifica.
- La sección de prueba social (Spec RF-45, oculta hasta TBD-21): no se construye, ni oculta ni vacía.
- Copiar componentes de `docs/embudo-escritura/v0/` tal cual o importarlos (usan su propio `ui.tsx` y variables CSS
  que no son los tokens del proyecto); ningún archivo de `docs/embudo-escritura/` cambia.
- Cambiar `SiteHeader.tsx`, `SiteFooter.tsx`, `BotonAgendar.tsx`, `src/app/layout.tsx`, `next.config.ts`,
  `src/content/landing.ts` o los textos de la Home y de `/documentos`.
- Un evento nuevo del Pixel, una dependencia nueva o un test de componentes con DOM.
- Cambiar el estado de RF-45 en la Spec (`docs/_md/`, riesgo alto; el issue no lo pide).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/content/escritura.ts` | crear | `landing` (§12.1) y `menuEscritura`; los bloques 2, 3 y 6 de la tanda le suman sus textos |
| `src/content/sitio.ts` | modificar | `menuSitio.items` suma `menuEscritura` después de «Documentos IA» |
| `src/lib/sitio.ts` | modificar | `PaginaSitio` suma `"escritura"`; `enlaceAgendar` lleva a `/escritura/empezar` para esa página; `RUTAS_SITIO` suma `/escritura` |
| `src/lib/sitio.test.ts` | modificar | la prueba «tal cual» del copy v3 excluye el ítem con `href` `/escritura`; nada más cambia |
| `src/lib/enlaces-saas.ts` | crear | `urlSaasEscritura`, `enlacePruebaEscritura`, `enlacePreciosEscritura` (visita anónima) |
| `src/config/publico.ts` | modificar | `saasEscrituraUrl: "https://juridico.iapro.cl"` con su comentario |
| `src/app/escritura/page.tsx` | crear | landing `/escritura` con `metadata` y las secciones del diseño §7 |
| `src/components/escritura/BotonPruebaEscritura.tsx` | crear | botón cliente «Probar gratis 14 días» con los `utm_*` de la visita |
| `src/lib/escritura.test.ts` | crear | casos «RF-45 · C1» a «RF-45 · C12» (lo comparte RF-49) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 74`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** «El tramo §12» = el texto de `docs/embudo-escritura/01-diseno-construccion.md` desde la línea que
empieza con `## 12. Textos literales` hasta la que empieza con `## 13.`, con `\r\n` cambiado a `\n`. «Los textos» de un
objeto = todos sus valores `string`, recorridos en objetos y arreglos, salvo los de la clave `href` (como
`textos()` de `src/lib/sitio.test.ts`). «La página» = `src/app/escritura/page.tsx` leído como texto con `readFileSync`;
«el botón» = `src/components/escritura/BotonPruebaEscritura.tsx` leído igual.
- **C1** · Dado `src/content/escritura.ts` y el tramo §12 · Cuando la prueba recorre los textos de todos los exports de
  `@/content/escritura` · Entonces encuentra al menos 50 textos y la lista de los que no están tal cual (subcadena
  exacta) en el tramo §12 es `[]`
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-45 · C1 · cada texto de src/content/escritura.ts está tal cual en 01-diseno-construccion.md §12»
- **C2** · Dado el export `landing` · Cuando la prueba lo revisa · Entonces `entregables` tiene 3 elementos, cada uno con
  `titulo`, `texto` y `tiempo`; `pasos` tiene 3; `paraQuien` 3; `paraQuienNo` 2; `resguardos` 4; `faq` 5; y
  `landing.titulo` es «Tu escritura, con tu matriz, en menos de 5 minutos», `landing.botonDemo` es «Agendar una demo
  de 30 minutos», `landing.botonPrueba` es «Probar gratis 14 días» y `landing.preciosTitulo` es «Planes desde $49.900 +
  IVA al mes»
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-45 · C2 · la landing trae las partes y cantidades del diseño §12.1»
- **C3** · Dado una visita con `?utm_source=fb&utm_medium=social&utm_campaign=dic&utm_content=post-1` · Cuando se llama
  `enlaceAgendar(search, "escritura")` · Entonces devuelve
  `/escritura/empezar?utm_source=fb&utm_medium=social&utm_campaign=dic&utm_content=post-1`
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-45 · C3 · el botón de la demo conserva los UTM»
- **C4** · Dado una visita sin UTM (`""`) o con solo `?fbclid=abc&email=a%40b.cl` · Cuando se llama
  `enlaceAgendar(search, "escritura")` · Entonces devuelve
  `/escritura/empezar?utm_source=sitio_web&utm_medium=referral&utm_content=escritura` en los dos casos; y
  `enlaceAgendar("", "home")` sigue devolviendo `/empezar?utm_source=sitio_web&utm_medium=referral&utm_content=home`
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-45 · C4 · sin UTM la demo usa los del sitio y la Home no cambia»
- **C5** · Dado la base `https://juridico.iapro.cl` · Cuando se llama `enlacePruebaEscritura("", base)` y
  `enlacePruebaEscritura("?utm_source=ig&utm_content=reel-1&email=a%40b.cl&l=x", "https://saas.ejemplo.cl/")` ·
  Entonces devuelven, en ese orden,
  `https://juridico.iapro.cl/crear-cuenta?origen=embudo&utm_source=sitio_web&utm_medium=referral&utm_content=escritura`
  y `https://saas.ejemplo.cl/crear-cuenta?origen=embudo&utm_source=ig&utm_content=reel-1` (sin `l`, sin `email`)
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-45 · C5 · la prueba gratis va al SaaS sin token y con los UTM»
- **C6** · Dado las bases `https://juridico.iapro.cl` y `https://saas.ejemplo.cl/` · Cuando se llama
  `enlacePreciosEscritura(base)` · Entonces devuelve `https://juridico.iapro.cl/precios` y
  `https://saas.ejemplo.cl/precios`
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-45 · C6 · ver planes y precios va a /precios del SaaS»
- **C7** · Dado `publico.saasEscrituraUrl` · Cuando se llama `urlSaasEscritura(undefined)`, `urlSaasEscritura("  ")` y
  `urlSaasEscritura("https://otro.ejemplo.cl")` · Entonces devuelven `https://juridico.iapro.cl`,
  `https://juridico.iapro.cl` y `https://otro.ejemplo.cl`; `publico.saasEscrituraUrl` es `https://juridico.iapro.cl`; y
  `src/lib/enlaces-saas.ts` leído como texto contiene `process.env.NEXT_PUBLIC_SAAS_ESCRITURA_URL` (Next lo fija al
  compilar solo si aparece escrito así)
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-45 · C7 · la URL del SaaS sale de publico.ts y la variable pública manda»
- **C8** · Dado `menuSitio` · Cuando la prueba lee las etiquetas de `menuSitio.items` · Entonces son exactamente
  `["Inicio", "Servicios", "Productos", "Documentos IA", "Escritura en un clic", "Contacto"]` y el ítem «Escritura en un
  clic» tiene `href` `/escritura`
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-45 · C8 · el menú del sitio suma Escritura en un clic»
- **C9** · Dado `RUTAS_SITIO` · Cuando se llama `esRutaDelSitio("/escritura")` y `esRutaDelSitio("/escritura/")` ·
  Entonces ambas devuelven `true` (encabezado con menú y pie del sitio), y `esRutaDelSitio("/empezar")` sigue en `false`
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-45 · C9 · /escritura lleva el encabezado y el pie del sitio»
- **C10** · Dado la página · Cuando la prueba la revisa · Entonces contiene `export const metadata`, `absolute`,
  `metaTitulo` y `metaDescripcion`; cada clave de `landing` (C2) aparece en la página o en el botón; y la primera
  aparición en la página de `entregablesTitulo`, `comoFuncionaTitulo`, `paraQuienTitulo`, `paraQuienNoTitulo`,
  `resguardosTitulo`, `preciosTitulo`, `faqTitulo` y `cierreTitulo` va en ese orden (diseño §7)
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-45 · C10 · metadatos propios y secciones en el orden del diseño»
- **C11** · Dado la página · Cuando la prueba busca los botones · Entonces la primera aparición de `<h1`, de
  `<BotonAgendar` y de `<BotonPruebaEscritura` va antes de la primera de `entregablesTitulo` (los dos botones en la
  primera sección); hay al menos 2 `<BotonAgendar` y 2 `<BotonPruebaEscritura`, con uno de cada uno después de
  `cierreTitulo`; la página no contiene `pagina="home"` ni `pagina="documentos"` y contiene `pagina="escritura"` tantas
  veces como `<BotonAgendar`; y `enlacePreciosEscritura(` aparece después de `preciosTitulo`. Además, a 375 px de ancho,
  en la captura del robot del PR, el botón «Agendar una demo de 30 minutos» se ve sin desplazarse (lo mira el revisor de UI)
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-45 · C11 · los dos botones en el hero y en el cierre» (y la captura a 375 px)
- **C12** · Dado los textos de `@/content/escritura`, la página y el botón · Cuando la prueba los revisa · Entonces los
  textos no calzan con `/IA que redacta/i` ni con `/OpenAI|ChatGPT|GPT|Claude|Anthropic|Gemini|Copilot|Llama|Mistral|DeepSeek/`;
  y ni la página ni el botón tienen un texto de interfaz propio: ninguno calza con
  `/(?<!=)>\s*[A-Za-zÁÉÍÓÚÑáéíóúñ¿][^<>{}]*</` (texto entre etiquetas que no sale de una expresión `{…}`)
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-45 · C12 · sin IA que redacta, sin proveedores y sin textos propios»
- **C13** · Dado `src/lib/sitio.test.ts` modificado · Cuando corre `pnpm vitest run src/lib/sitio.test.ts src/lib/escritura.test.ts` ·
  Entonces todos los casos pasan, y el caso «cada texto de src/content/sitio.ts está tal cual en
  docs/contenido/sitio-iapro-v3.md» sigue recorriendo `whatsapp`, `menuSitio`, `pieSitio`, `home` y `documentos`, dejando
  fuera solo el ítem de `menuSitio.items` con `href` `/escritura`
  · **Verifica:** el comando, con salida sin fallos; y `git diff origin/dev...HEAD -- src/lib/sitio.test.ts ':(exclude).fabrica'`
  muestra cambios solo dentro de `describe("sitio · textos literales del copy v3"`
- **C14** · Dado el repo con este bloque · Cuando se busca la prueba social en los tres archivos de pantalla y texto que
  crea esta RF · Entonces
  `grep -nE "pruebaSocial|PruebaSocial" src/app/escritura/page.tsx src/components/escritura/BotonPruebaEscritura.tsx src/content/escritura.ts`
  no imprime nada (código de salida 1; búsqueda no recursiva, solo esos tres archivos de §4). La `pruebaSocial` de
  `src/content/landing.ts` y `src/app/gracias/page.tsx` es del Diagnóstico y no cambia
  · **Verifica:** el comando
- **C15** · Dado el repo con este bloque · Cuando corre `pnpm build` · Entonces termina con código 0 y su tabla de rutas
  lista `/escritura` (la página se genera: es la prueba de «`GET /escritura` responde 200» de la Spec sin red)
  · **Verifica:** el comando `pnpm build` (paso `build` del gate) y la línea `/escritura` de su salida

Sin camino de error ni feedback de progreso: la landing no envía datos ni muta nada (Spec RF-45); sus botones son
enlaces. Ningún dato personal va en las URL de los botones (C4, C5).

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. El bloque no escribe en Supabase, HubSpot ni n8n, ni encola salidas.
- **Riesgo de seguridad:** bajo. El enlace al SaaS solo lleva `origen` y `utm_*`; un `email` o un `l` de la URL de la
  visita no pasan (C5). `NEXT_PUBLIC_SAAS_ESCRITURA_URL` es pública (una URL), no un secreto.
- **Nivel esperado: medio.** Lo sube `src/config/publico.ts` (`riesgo.reglas_proyecto` de `factory.config.json`:
  «valores públicos de producción»). El resto (`src/content/**`, `src/lib/**`, `src/components/**`, una página) es bajo.
  Lo subiría a alto tocar `next.config.ts`, `src/app/layout.tsx` (configuración del framework), `package.json` o
  `docs/_md/`; quedan en el NO. En la tanda completa, `src/app/api/calendly/route.ts` (RF-47) ya la deja en medio.
- **Riesgo de pantalla:** con 6 ítems, el menú del encabezado ocupa más alto a 375 px y puede empujar el primer botón
  bajo el pliegue (criterio de la Spec). El constructor ajusta espacios del hero con los tokens, sin sacar ítems del
  menú; lo comprueba el revisor de UI en la captura (C11).
- **S1** · `saasEscrituraUrl` se agrega con `https://juridico.iapro.cl`, no vacío como dice la recepción (Dudas): la Spec
  RF-54 fija ese valor y la Spec manda. Así el botón de prueba siempre tiene destino. Fuente: Spec RF-54.
- **S2** · El botón de prueba usa el enlace de RF-54 para una visita anónima (`/crear-cuenta?origen=embudo` + `utm_*`,
  sin `l`) y sus `utm_*` son los mismos del botón de demo (los de la visita o los del sitio con `utm_content=escritura`):
  RF-54 escribe `utm_source=…` sin fijar valores y RF-45 fija esos para la demo. Fuente: Spec RF-45, RF-54; diseño §9.1.
  Ver P1.
- **S3** · `src/lib/enlaces-saas.ts` nace aquí solo con el caso anónimo, en el archivo que la Spec RF-54 nombra; el
  enlace con token para un lead conocido lo suma quien construya RF-54 en ese mismo archivo. Fuente: Spec RF-54 y §6.2.
- **S4** · El ítem del menú va entre «Documentos IA» y «Contacto»: la Spec dice «suma» sin posición y la fuente visual lo
  pone después de «Documentos» (`v0/landing/content/escritura.ts` línea 8).
- **S5** · `metadata.title` usa `{ absolute: landing.metaTitulo }`, como la Home y `/documentos`, para que el título sea
  el literal de §12.1 sin el sufijo de la plantilla del layout. Fuente: `src/app/page.tsx` y `src/app/documentos/page.tsx`.
- **S6** · Las secciones se leen de `landing` en el JSX en el orden del diseño §7 (C10 lo mide por la primera aparición
  de cada clave): una desestructuración al inicio de la página debe respetar ese mismo orden.
- **S7** · `src/content/escritura.ts` y `src/lib/escritura.test.ts` los comparten los bloques 2, 3 y 6 de la tanda: C1
  revisa también los textos que ellos sumen (todos deben estar en el tramo §12).
- **S8** · «Escritura en un clic» está en el tramo §12 (línea 309, dentro de «Agenda tu demo de Escritura en un clic»):
  por eso `menuEscritura` vive en `escritura.ts` y C1 lo cubre; el copy v3 no lo tiene, de ahí el cambio de
  `sitio.test.ts` (C13).
- **S9** · Los comandos de C13, C14 y C15 no se corrieron al escribir esta spec (el redactor no tiene consola): los
  corren el gate y el auditor. Los archivos de C14 aún no existen; se buscó con Grep que `pruebaSocial` hoy solo aparece
  en `src/content/landing.ts` y `src/app/gracias/page.tsx` (Diagnóstico), por eso C14 nombra solo los tres archivos que
  crea esta RF, sin búsqueda recursiva (no abarca `.fabrica/`, FA-137). Si otro bloque de la tanda suma archivos a
  `src/components/escritura/`, C14 no los mira: la prueba social sigue en el NO de esta RF.

## 7. Preguntas abiertas
- P1 · ¿Los `utm_*` del enlace «Probar gratis 14 días» de la landing son los de la visita (o `sitio_web` / `referral` /
  `escritura` sin ellos), igual que la demo? · **Bloquea:** no · **Se resuelve con:** Spec RF-54 (deja «…» en los
  valores) y RF-45; mientras, S2.

## 8. Fuera de la Spec
- Nada: el issue pide RF-45 tal como lo trae la Spec. La nota del issue «Móvil a 375 px sin desborde» la cubre el
  revisor de UI con la captura (C11) y la skill `stack-app`.

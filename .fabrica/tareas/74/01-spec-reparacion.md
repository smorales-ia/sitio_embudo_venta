# Spec · reparación de la auditoría ciega de la tanda B (#74)

> **Qué es:** los tres puntos que `08-auditoria.md` dejó en `VEREDICTO: FALLA` / `INTEGRACIÓN: FALLA` cuando la
> tanda B ya había entrado a `dev` con el PR #78. No es una tanda nueva ni una RF nueva: es la sesión de revisión
> de la tanda (skill `fabrica` §Autoreparación), que arregla la causa y abre su propio PR a `dev`.
> **Vuelta:** 1 · **Carril esperado:** completo (toca `next.config.ts` y pruebas de pantalla).

## 1. Objetivo
Dejar los 81 criterios de la tanda B en OK y las cuatro clases de integración en PASA, sin tocar el
comportamiento del Diagnóstico ni construir ninguna RF pendiente.

## 2. Fuentes
- `.fabrica/tareas/74/08-auditoria.md` §«Cada FALLA con su causa y archivo» (los tres puntos).
- `.fabrica/tareas/74/01-spec-RF-45.md` · C1 (tramo §12) y C13 (`describe` de `sitio.test.ts`).
- `.fabrica/tareas/74/01-spec-RN-17.md` · C7 (el descarte «no es para ti» va a `/escritura/videos`).
- `.fabrica/tareas/74/01-spec-INT-1.md` · clase «navegación» (cada enlace entre pantallas de la tanda lleva a una
  página que existe en el repo al final).
- Respuestas de `<responsable>` en el cuerpo del issue #74, sección «Respuestas»:
  **INT-1 · P1: opción (a)** — «El botón de la fachada del video en `/escritura/gracias` dice «Ver el video» y ese
  texto se suma a la lista del diseño §12.5, para que siga valiendo la regla de que cada texto de `escritura.ts`
  está tal cual en §12.»
- Spec del producto: RF-56 (`/escritura/videos`) está **pendiente** y la construye la tanda D; no se construye aquí
  (CLAUDE.md §Cómo trabajar 2: «un requisito pendiente no se construye sin su issue»).

## 3. Alcance
**SÍ**
1. **R1 · RF-45 · C1.** «Ver el video» entra a la lista de `gracias` del diseño §12.5 (respuesta (a) de
   `<responsable>`), y la prueba de C1 compara contra **el tramo §12**, no contra el documento entero, que es lo
   que el criterio pide literalmente («la lista de los que no están tal cual en el tramo §12 es `[]`»).
2. **R2 · RF-45 · C13.** Los casos C11 y C12 de RF-49 pasan a vivir dentro de
   `describe("sitio · textos literales del copy v3"` de `src/lib/sitio.test.ts`, y el cotejo «tal cual» deja fuera
   el ítem de `menuSitio.items` por su `href` `/escritura`, no por su `label`.
3. **R3 · INTEGRACIÓN · navegación.** `/escritura/videos` deja de ser un 404 mientras la tanda D no construya
   RF-56: un desvío provisorio (`redirects()` de `next.config.ts`, temporal) lo lleva a `/escritura`, que es la
   pantalla que explica cómo funciona. El desvío se retira solo: una prueba exige que **no** exista cuando
   `src/app/escritura/videos/page.tsx` aparezca.

**NO**
- No se construye RF-56 ni ninguna parte de `/escritura/videos` (es la tanda D).
- No se cambia ningún texto de la interfaz, ningún `href` de `src/lib/ofertas/escritura.ts` ni el orden del menú.
- No se toca `/empezar` ni `src/lib/embudo.ts`: el `oferta: "diagnostico"` de RF-46 · P1 es el issue #82, que otra
  sesión de la fábrica está trabajando ahora mismo (`frenos.mjs tareas`: lease vivo, etapa `auditoria`).
- No se toca la Spec, `content/legal/**`, `docs/decisiones-equipo.md` ni `src/content/landing.ts`.
- No se arregla la deuda baja de `enlaces-saas.ts` (`urlSaasEscritura` sin comprobar `https`): cambia el
  comportamiento ante una variable mal puesta y no lo pide ningún criterio.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `docs/embudo-escritura/01-diseno-construccion.md` | modificar | §12.5: suma «Ver el video» a la viñeta de `gracias` (R1) |
| `src/lib/escritura.test.ts` | modificar | C1 compara contra `tramo12` (ya calculado y hoy sin usar) (R1) |
| `src/lib/sitio.test.ts` | modificar | mueve C11 y C12 adentro del `describe` del copy v3; filtra por `href` (R2) |
| `next.config.ts` | modificar | desvío provisorio `/escritura/videos` → `/escritura` (temporal, R3) |

## 5. Criterios (Dado / Cuando / Entonces)
- **C1** · Dado `docs/embudo-escritura/01-diseno-construccion.md` · Cuando se lee el tramo §12 (desde la línea
  `## 12. Textos literales` hasta la que empieza con `## 13.`, con `\r\n` cambiado a `\n`) · Entonces contiene la
  subcadena `Ver el video`.
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-45 · C1 …»
- **C2** · Dado `src/content/escritura.ts` y **el tramo §12** · Cuando la prueba recorre los textos de todos los
  exports de `@/content/escritura` (todos los valores `string`, recorridos en objetos y arreglos, salvo los de la
  clave `href`) · Entonces encuentra al menos 50 textos y la lista de los que no están tal cual (subcadena exacta)
  en **el tramo §12** es `[]`.
  · **Verifica:** `src/lib/escritura.test.ts` › «RF-45 · C1 · cada texto de src/content/escritura.ts está tal cual
  en 01-diseno-construccion.md §12»
- **C3** · Dado `src/lib/sitio.test.ts` · Cuando se buscan sus `describe` · Entonces no existe un `describe` cuyo
  nombre empiece con `sitio · menú con Escritura en un clic`, y los casos «C11 · el menú suma Escritura en un clic
  hacia /escritura» y «C12 · la etiqueta Escritura en un clic está tal cual en el diseño» están dentro de
  `describe("sitio · textos literales del copy v3"`.
  · **Verifica:** `git diff origin/dev...HEAD -- src/lib/sitio.test.ts ':(exclude).fabrica'` muestra cambios solo
  dentro de ese `describe`, y `grep -c 'describe("sitio · menú con Escritura en un clic' src/lib/sitio.test.ts` → 0
- **C4** · Dado `menuSitio.items` · Cuando el caso «cada texto de src/content/sitio.ts está tal cual en
  docs/contenido/sitio-iapro-v3.md» arma el objeto a cotejar · Entonces deja fuera el ítem cuyo `href` es
  `/escritura` (no el que tiene ese `label`) y sigue recorriendo `whatsapp`, `menuSitio`, `pieSitio`, `home` y
  `documentos`, con más de 100 textos y `faltan` igual a `[]`.
  · **Verifica:** `src/lib/sitio.test.ts` › ese mismo caso
- **C5** · Dado `next.config.ts` y que `src/app/escritura/videos/page.tsx` **no** existe · Cuando se leen las
  `redirects()` · Entonces hay exactamente una con `source` `/escritura/videos`, su `destination` es `/escritura` y
  su `permanent` es `false`.
  · **Verifica:** `src/lib/sitio.test.ts` › «el desvío provisorio de /escritura/videos (RF-56, tanda D)»
- **C6** · Dado `next.config.ts` · Cuando `src/app/escritura/videos/page.tsx` **sí** existe (la tanda D construyó
  RF-56) · Entonces no hay ninguna redirección con `source` `/escritura/videos`: el desvío se retira solo y la
  prueba falla si queda.
  · **Verifica:** el mismo caso, con su rama `else`
- **C7** · Dado las redirecciones de `next.config.ts` · Cuando corren los casos de «sitio · redirecciones de
  next.config.ts (RF-41)» · Entonces siguen pasando: ninguna toca `/empezar`, `/documentos` ni las rutas de API, y
  `/ig` sigue llevando a `/empezar` con los UTM de la bio.
  · **Verifica:** `src/lib/sitio.test.ts`, casos de RF-41
- **C8** · Dado el repo con esta reparación · Cuando se busca `/escritura/videos` fuera de `docs/` y de `.fabrica/`
  · Entonces sigue apareciendo en `src/lib/ofertas/escritura.ts` (el `href` del descarte, RN-17 · C7) y en sus
  pruebas, sin cambios · **Verifica:**
  `git diff origin/dev...HEAD -- src/lib/ofertas/escritura.ts src/lib/ofertas/escritura.test.ts ':(exclude).fabrica' | wc -l` → 0
- **C9** · Dado el repo con esta reparación · Cuando corre el gate completo (`pnpm test`, `typecheck`, `lint`,
  `build`) · Entonces todo en verde y la tabla de rutas sigue trayendo `/escritura`, `/escritura/empezar` y
  `/escritura/gracias`, sin `/escritura/videos`.
  · **Verifica:** `04-gate.json`
- **C10** · Dado la app compilada y servida · Cuando se piden `/escritura/videos`, `/escritura`,
  `/escritura/empezar`, `/escritura/gracias` y `/empezar` · Entonces `/escritura/videos` responde 307 (o 308) con
  `location` `/escritura` y las otras cuatro responden 200.
  · **Verifica:** medición con `pnpm start` y `curl` (la hace el gate y el auditor)

## 6. Riesgos
- **RG1 · El desvío tapa la página de la tanda D.** En Next.js una redirección gana sobre la página del mismo
  `source`: si la tanda D crea `src/app/escritura/videos/page.tsx` y deja el desvío, la página nunca se vería.
  **Mitigación:** C6 — la prueba exige que el desvío no exista cuando la página existe, así que la tanda D no puede
  cerrar su gate sin retirarlo. Además el comentario en `next.config.ts` nombra RF-56 y la tanda D.
- **RG2 · Tocar el diseño.** `docs/embudo-escritura/**` no se toca por costumbre; aquí se toca solo porque la
  respuesta (a) de `<responsable>` lo pide por escrito, y solo la viñeta de `gracias` de §12.5.
- **RG3 · Choque con el issue #82.** Otra sesión trabaja `src/lib/embudo.ts`, `src/lib/embudo-oferta.test.ts` y
  `src/lib/lead.test.ts`. Esta reparación no toca ninguno de los tres.

## 7. Supuestos
- **S1** · «La prueba de RF-45 no cambia» (respuesta INT-1 · P1) se lee como «el criterio C1 no se relaja»: por eso
  la prueba pasa a comparar contra el tramo §12, que es lo que C1 siempre pidió, en vez de contra el documento
  entero. La alternativa (b) —aceptar el documento entero— es la que `<responsable>` descartó.
- **S2** · El destino provisorio de `/escritura/videos` es `/escritura` porque el botón dice «Ver cómo funciona» y
  la landing es la pantalla que lo explica (diseño §7). La auditoría ofrecía «aceptar el hueco o pedir un destino
  provisorio»; se elige el destino provisorio porque `/escritura` ya está en `main` y el menú del sitio lo enlaza,
  así que el 404 es alcanzable hoy por una visita real.
- **S3** · La redirección es temporal (`permanent: false`, 307) para que ningún navegador ni buscador la guarde
  cuando la tanda D la retire.
- **S4** · **Qué alcanza la letra de RF-45 · C13.** Ese criterio dice que
  `git diff origin/dev...HEAD -- src/lib/sitio.test.ts` «muestra cambios solo dentro de
  `describe("sitio · textos literales del copy v3"`». Se lee como lo que era cuando se escribió: una regla sobre **el
  diff de la tanda B**, para que los casos C11 y C12 de RF-49 no quedaran en un `describe` suelto. No se lee como una
  prohibición permanente de volver a tocar ese archivo, porque entonces ninguna tarea futura podría agregarle una
  prueba. Esta reparación sí agrega fuera de ese `describe` el import `existsSync` y el `describe` del desvío
  provisorio (C5 y C6): es deliberado y queda dicho aquí. El hallazgo original de C13 —los casos de RF-49 fuera de su
  `describe`— sí queda cerrado, y el cotejo «tal cual» pasa a filtrar por `href`.
- **S5** · **Dónde viven los informes de esta reparación.** Van directos bajo `.fabrica/tareas/74/`, con el prefijo de
  etapa intacto y el sufijo `-reparacion` (`01-spec-reparacion.md`, `02-pruebas-reparacion.md`, …). En el primer
  intento fueron a una subcarpeta `reparacion/`, y eso rompió dos cosas: el candado de los 12 agentes rechaza toda
  subcarpeta dentro de la carpeta de la tarea (`.claude/hooks/candado.mjs:88`), así que ninguno pudo escribir su
  informe; y la ceguera del auditor (`.claude/hooks/ceguera.mjs:28`, `VISIBLES`) solo admite `01-*` y `08-*` directos,
  así que auditó sin poder leer esta spec. Con los nombres de ahora, los dos hooks funcionan sin cambiarlos.

## 8. Preguntas abiertas
- Ninguna que bloquee. Las que la tanda B dejó para `<responsable>` siguen en el PR #78 y no son de esta
  reparación.

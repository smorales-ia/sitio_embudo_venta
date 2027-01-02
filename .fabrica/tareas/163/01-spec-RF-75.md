# Spec · tarea 163 · RF-75 · etapa `entrada` de la réplica

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #163 (tanda C, bloque 2 de 7, no base)

## 1. Objetivo
El runner de la réplica (Spec §7) recibe su primera etapa real, `entrada`: abre la ruta de entrada de la oferta del caso
con sus UTM, revisa que la pantalla muestre los textos de la ficha tal cual están en `src/content`, comprueba que los
UTM quedaron guardados 30 días, decide las cookies como dice el recorrido y verifica que el Pixel no sale (rechazadas) o
queda solo intentado (aceptadas). Lo usa el propio runner en `dev`. Ninguna persona ni lead real lo ve. La etapa no
escribe nada en Supabase, en el espejo ni en el CRM.

## 2. Contexto (fuentes)
- **Spec RF-75** (§7.3): la etapa abre la ruta de entrada de la oferta del caso con sus UTM, decide las cookies según el
  recorrido y compara el encabezado con los literales de `src/content`. Con las cookies rechazadas no sale ninguna
  llamada hacia Meta. Con las aceptadas salen, la red las bloquea y quedan anotadas como intento. Los UTM de la visita
  quedan guardados 30 días (RF-11). Sus tres pruebas con nombre son C4, C11 y C7.
- **Spec RF-11** (§1.2): los UTM de la URL se guardan 30 días en el navegador (hoy en `localStorage`, clave
  `iapro_utm`, con `{ utm, expira }`: `src/lib/utm.ts`, `UTM_STORAGE_KEY` y `UTM_TTL_MS`).
- **Spec RF-70** (§7.2): una diferencia se anota y la etapa sigue. Solo detiene la corrida lo que impide avanzar (un
  botón que la ficha espera y la pantalla no muestra). De aquí salen C8, C9 y C24.
- **Spec RF-67** (§7.2): `NO CORRIÓ` = no escribió nada; `DETENIDO` = ya escribió un lead y se cortó. **RF-68** (§7.2):
  etapas con pasos nombrados, una imagen por paso, una etapa nueva no cambia las demás. **RF-69** (§7.2): el navegador
  bloquea y anota como «evento del Pixel intentado» toda llamada a `connect.facebook.net` y `facebook.com`, y un ancho de
  más de 375 px queda como hallazgo con la pantalla y el ancho (RNF-06).
- **Spec RF-81** (§7.3): el recorrido declara `oferta` (`diagnostico` o `escritura`) y el runner usa sus rutas sin
  cambiar de programa. Rutas de entrada: `/empezar` (Spec §1.1, fila `/empezar`) y `/escritura/empezar` (Spec §6,
  fila `/escritura/empezar`, RF-46).
- **Spec RF-18** (§2.3) y **CLAUDE.md** innegociable 6: el Pixel se carga solo con el consentimiento de cookies.
- **Spec RN-34** (§7.9) y **CLAUDE.md** innegociable 4: la ficha sale de `src/content` y cita la clave de cada texto.
  Ningún texto se copia al runner (cuerpo del issue, `issue.md:16`). **RN-31** (§7.9): toda acción pasa por la pantalla.
  **RN-29** y **RN-32** (§7.9): el runner nunca llama a Meta y sus pruebas usan un navegador simulado.
- **Spec RF-82** (§7.4): la ficha trae por pantalla sus textos y botones con la clave `src/content/<archivo>.ts#<ruta>`.
  El recorrido trae `oferta`, `utm` y `cookies` (`aceptar` o `rechazar`).
- **Specs de la tanda B (#162)** que le dejan esto a #163: `01-spec-RF-69.md` §3 NO (sumar a la pestaña `clic` y
  `textoDe` del diseño §6.1, y comparar el ancho: «RF-75 (→ #163 · Spec §7.3)»), `01-spec-RF-82.md` §3 NO (comparar los
  textos de la pantalla con los literales de `src/content`) y `01-spec-INT-1.md` §3 NO (los módulos de las etapas).
- **Skill `stack-app`** (fila «Réplica autónoma»): `replica/` no importa nada de la app salvo `src/lib/firma.ts` y los
  catálogos de `src/lib/lead.ts` y `src/lib/ofertas/`. Lo vigila `replica/runner.test.mjs` › «C17 · replica no trae
  dependencias ni importa la app». Por eso el literal se **lee como texto** del archivo y nunca se importa (S1).
- **Diseño (no normativo):** `docs/replica-autonoma/01-diseno-construccion.md` §6 (contrato común de las etapas:
  `resultado`, `etapa`, `paso`, `causa`, `email`, `fuera_de_pantalla`, `diferencias`, `textos_distintos`, `pixel`,
  `fotos`, `notas`; cota de `entrada`, 1 minuto), §6.1 (`clic(rotulo)`: «pulsa el botón o enlace con ese texto exacto;
  si hay más de uno, falla»; `textoDe(selector)`), §7.1 y §7.2 (ficha y recorrido), §11.3 (Meta: ni lectura ni escritura).
- RO-03 (`docs/brain/reglas/tests.md`): el texto se compara «tal cual» contra su documento de origen.
- No hay ADR de la réplica (contexto.md). No hay `CLAUDE.md` en `replica/`. El mapa no marca ⚠ en RF-75, RF-11 ni RF-70.

## 3. Alcance
**SÍ**
- Módulo `replica/etapas/entrada.mjs` con `pasos = ["abrir", "textos", "utm", "cookies", "pixel"]` y
  `correr(contexto)`, que `cargarEtapa("entrada")` encuentra sin tocar el registro.
- Paso `abrir`: navega a `<contexto.origen><ruta de la oferta>` con los UTM del recorrido (`utm_source`, `utm_medium`,
  `utm_campaign`, `utm_content`, en ese orden, solo los que trae): `diagnostico` → `/empezar`, `escritura` →
  `/escritura/empezar` (tabla exportada `RUTAS_ENTRADA`). Una oferta sin ruta corta la etapa en `abrir` sin navegar.
  Después de cargar, mide el ancho con `pestana.revisarAncho("entrada")` y, si pasa de 375 px, lo anota y sigue.
- Paso `textos`: cada texto y cada botón de la pantalla `entrada` de la ficha se resuelve a su literal con
  `replica/textos.mjs` y se busca en el texto visible de la página (`pestana.textoDe("body")`). Antes de comparar se
  quitan los espacios de los extremos y cada racha de espacios queda en uno; nada más cambia (mayúsculas, tildes y
  signos se comparan exactos). Si no aparece, vuelve a mirar cada 250 ms hasta 3 000 ms. Un texto que no aparece va a
  `textos_distintos` y la etapa sigue. Un botón que no aparece detiene la etapa en `textos` nombrando su rótulo. Una
  clave que no se resuelve va a `notas` y la etapa sigue. Sin pantalla `entrada` en la ficha, lo anota en `notas` y no
  compara.
- Paso `utm`: lee `iapro_utm` del `localStorage` de la página con `pestana.leerAlmacen("iapro_utm")` y compara sus UTM
  con los del recorrido y su vencimiento con 30 días. Cada diferencia va a `diferencias` y la etapa sigue. Con un
  recorrido sin UTM, el paso se salta con `contexto.saltar`.
- Paso `cookies`: pulsa con `pestana.clic` el botón cuyo rótulo es el literal de `src/content/landing.ts#cookies.aceptar`
  o `#cookies.rechazar`, según `recorrido.cookies`. El rótulo se busca cada 250 ms hasta 3 000 ms y, si no aparece,
  detiene la etapa en `cookies` nombrándolo.
- Paso `pixel`: con cookies rechazadas, espera 2 000 ms y cuenta las anotaciones de motivo `pixel` que aparecieron
  durante la etapa (deben ser 0). Con aceptadas, espera hasta 5 000 ms (mirando cada 250 ms) a que la pestaña registre
  al menos un intento del Pixel. Devuelve los intentos como `pixel: [{ evento, intentado: true }]` y cada desvío va a
  `diferencias`.
- La etapa nunca llama a `contexto.antesDeEscribir`: no escribe nada (`fuera_de_pantalla: []`). Las esperas usan
  `contexto.dormir(ms)` si viene (pruebas) y un temporizador si no.
- `replica/textos.mjs` con `literalDe(clave, { raiz })`: lee `<raiz>/src/content/<archivo>.ts` **como texto** con
  `node:fs` (sin importarlo) y devuelve la cadena literal en `<ruta>` (objetos anidados de `export const`). Devuelve
  `null` si el archivo, la ruta o el valor no existen, si el valor no es una cadena (función, lista, plantilla con `${`)
  o si la clave sale de `src/content/`. Ignora comentarios y `as const` / `satisfies …`. `raiz` por omisión: la carpeta
  padre de `replica/`.
- La pestaña de `replica/navegador.mjs` suma `clic(rotulo)`, `textoDe(selector)` y `leerAlmacen(clave)` (diseño §6.1 y
  respuesta RF-69 · P1 de #162). Cada uno manda una sola orden `Runtime.evaluate` en la sesión de la pestaña, con
  `returnByValue: true` y el mismo tope de las demás órdenes. Si el bloque 1 (RF-70) ya dejó `clic` o `textoDe` con este
  mismo contrato, se reutilizan sin cambiarlos (FA-125).
- La cadena entrega a cada etapa `contexto.kit` (`{ ficha, recorrido, readme }` del caso) y `contexto.origen` (la
  dirección del perfil del ambiente) cuando los recibe, igual que hoy `lead`. `correrReplica` los pasa desde el kit ya
  validado y desde `perfil.direccion`. `armarCadena` no cambia (sigue con sus nueve claves).
- `replica/Dockerfile` copia `src/content/` a la imagen (`COPY src/content/ src/content/`), para que el servicio lea los
  literales sin copiarlos al runner.

**NO**
- Llenar el formulario de contacto, el campo trampa o las casillas (RF-76, bloque 3 de esta tanda · Spec §7.3), responder
  las preguntas (RF-77, bloque 4 · Spec §7.3), validar las respuestas contra el catálogo de la oferta y la pantalla de
  gracias (RF-81, bloque 5 · Spec §7.3), reanudar por `--email` y armar el resumen con sus siete secciones (RF-71 y
  RF-72, bloque 6 · Spec §7.2). Todo eso es de esta misma tarea #163, en sus bloques.
- La relectura de `leads`, `lead_eventos`, `citas`, `salidas` y el espejo, y la comparación genérica de todas las
  pantallas (RF-70, bloque 1 de esta tanda · Spec §7.2). Esta etapa no lee Supabase.
- Comparar los eventos intentados con `ficha.pixel` y el foco en el título (controles K7 y K9 de la comparación) (→ #165
  · Spec §7.6 RF-86; el cuerpo del issue de #165 la pide: `docs/replica-autonoma/02-plan-construccion-tandas.md:260`,
  «Requisitos: RF-84, RF-85, RF-86, RF-87»). #165 aún no tiene spec.
- Cambiar los kits (`ficha.json`, `recorrido.json`, `README.md`), `replica/kit.mjs`, `replica/barreras.mjs`,
  `replica/limpiador.mjs`, `replica/evidencia.mjs`, `replica/resultado.mjs`, `replica/topes.mjs`,
  `replica/ambientes.json` o `replica/package.json`. Tampoco el filtro de red (`decidirPeticion`) ni el registro `ETAPAS`.
- Importar `src/content/*`, `src/lib/utm.ts` u otro archivo de la app desde `replica/` (skill `stack-app`; lo vigila
  «C17 · replica no trae dependencias ni importa la app»), o copiar a `replica/` un texto de `src/content`.
- Tocar `src/`, `supabase/`, la Spec, `factory.config.json` o el `package.json` de la raíz. Ninguna dependencia nueva.
- Hacer clic en algo que no sea el botón de cookies, decidir cookies en `production` (el runner ya termina allí en
  `NO CORRIÓ` antes de abrir el navegador, #162 INT-1 · C4), o usar `/ig` como ruta de entrada.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `replica/etapas/entrada.mjs` | crear | la etapa: `pasos`, `RUTAS_ENTRADA`, `CLAVE_UTM`, `VENCIMIENTO_UTM_MS`, `correr(contexto)` |
| `replica/etapas/entrada.test.mjs` | crear | pruebas de C1 a C14 y C24 con pestaña simulada (`node:test`) |
| `replica/textos.mjs` | crear | `literalDe(clave, { raiz })`: el literal de una clave de `src/content`, leído como texto |
| `replica/textos.test.mjs` | crear | pruebas de C15, C16 y C23 |
| `replica/navegador.mjs` | modificar | la pestaña suma `clic`, `textoDe` y `leerAlmacen` |
| `replica/navegador.test.mjs` | modificar | pruebas de C19, C20 y C21 con CDP simulado |
| `replica/etapas.mjs` | modificar | `correrCadena` pasa `kit` y `origen` al contexto de cada etapa |
| `replica/etapas.test.mjs` | modificar | prueba de C17 |
| `replica/runner.mjs` | modificar | `correrReplica` pasa a la cadena el kit validado y `perfil.direccion` |
| `replica/integracion.test.mjs` | modificar | prueba de C18 |
| `replica/Dockerfile` | modificar | una línea `COPY src/content/ src/content/` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 163`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/163/` · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de las pruebas:** origen `https://dev.replica.invalid`. Recorrido base = el de
`replica/casos/diagnostico-califica-agenda/kit/recorrido.json` (`oferta: "diagnostico"`, `utm: { source: "ig_bio",
medium: "social" }`, `cookies: "aceptar"`). Ficha base = la de ese mismo kit. «Literal de X» = lo que devuelve
`literalDe("X")` con la raíz del repositorio (la prueba nunca escribe el texto). Pestaña simulada con `navegar`,
`revisarAncho` (devuelve `null`), `textoDe`, `clic`, `leerAlmacen`, `anotaciones` y `pixel`. `contexto.paso(nombre, fn)`
ejecuta `fn`. `contexto.dormir` simulado suma los milisegundos pedidos sin esperar; «espera hecha» = esa suma. Los
criterios que pasan por `correrCadena` (C3, C9) corren sin `dormir`, con las esperas reales.

**Del cambio:**
- **C1** · Dado el registro de etapas de `replica/etapas.mjs` · Cuando se llama `cargarEtapa("entrada")` · Entonces
  devuelve un módulo con `correr` función y `pasos` igual a `["abrir", "textos", "utm", "cookies", "pixel"]`, y
  `RUTAS_ENTRADA` vale `{ diagnostico: "/empezar", escritura: "/escritura/empezar" }`
  · **Verifica:** `replica/etapas/entrada.test.mjs` › «C1 · la etapa entrada se carga por su nombre con sus cinco pasos»
- **C2** · Dado el recorrido base (a), el mismo con `oferta: "escritura"` (b) y el base con `utm: {}` (c) · Cuando corre
  `correr(contexto)` · Entonces `navegar` se llamó una sola vez: en (a) con
  `https://dev.replica.invalid/empezar?utm_source=ig_bio&utm_medium=social`, en (b) con
  `https://dev.replica.invalid/escritura/empezar?utm_source=ig_bio&utm_medium=social` y en (c) con
  `https://dev.replica.invalid/empezar`. En (c) `contexto.saltar` recibió `("utm", …)` y `leerAlmacen` no se llamó
  · **Verifica:** `replica/etapas/entrada.test.mjs` › «C2 · abre la ruta de entrada de la oferta con sus UTM»
- **C3** · Dado el recorrido base con `oferta: "otra"` · Cuando `correrCadena({ etapa: "entrada", … })` corre con el
  cargador real, la pestaña simulada, `kit` y `origen`, sin `email` · Entonces `navegar` no se llamó y la cadena termina
  con `resultado: "NO CORRIÓ"`, `etapa: "entrada"`, `paso: "abrir"` y una `causa` que contiene
  `la oferta "otra" no tiene ruta de entrada`
  · **Verifica:** `replica/etapas/entrada.test.mjs` › «C3 · una oferta sin ruta corta en abrir sin navegar»
- **C4** · Dado `leerAlmacen("iapro_utm")` que devuelve `{ valor: JSON.stringify({ utm: { source: "ig_bio", medium:
  "social" }, expira: 1_000_000 + 2_592_000_000 - 1_000 }), ahora: 1_000_000 }` · Cuando corre la etapa con el
  recorrido base · Entonces termina con `resultado: "ETAPA LISTA"` y `diferencias` no trae ninguna entrada cuyo `campo`
  sea `utm` o `utm_vencimiento`
  · **Verifica:** `replica/etapas/entrada.test.mjs` › «C4 · guarda los UTM con su vencimiento»
- **C5** · Dado `leerAlmacen` que devuelve (a) `{ valor: null, ahora: 1_000_000 }`, (b) el valor de C4 con
  `medium: "otro"` y (c) el valor de C4 con `expira: 1_000_000 + 604_800_000` · Cuando corre la etapa con el recorrido
  base · Entonces las tres terminan en `"ETAPA LISTA"` y `diferencias` trae: (a) `{ campo: "utm", esperado: { source:
  "ig_bio", medium: "social" }, guardado: null }`; (b) `{ campo: "utm", esperado: { source: "ig_bio", medium: "social" },
  guardado: { source: "ig_bio", medium: "otro" } }`; (c) `{ campo: "utm_vencimiento", esperado: 2592000000, guardado:
  604800000 }`. El vencimiento vale si lo que falta (`expira − ahora`) es mayor que `2_592_000_000 − 60_000` y no pasa
  de `2_592_000_000`
  · **Verifica:** `replica/etapas/entrada.test.mjs` › «C5 · UTM distintos o sin 30 días se anotan y la etapa sigue»
- **C6** · Dado el archivo `src/lib/utm.ts` leído como texto · Cuando la prueba extrae `UTM_STORAGE_KEY` y `UTM_TTL_MS`
  · Entonces `CLAVE_UTM` (exportada por la etapa) es igual al valor de `UTM_STORAGE_KEY`, `VENCIMIENTO_UTM_MS` vale
  `2592000000` y `UTM_TTL_MS` está escrito `30 * 24 * 60 * 60 * 1000`
  · **Verifica:** `replica/etapas/entrada.test.mjs` › «C6 · la clave y los 30 días son los de la app»
- **C7** · Dado `textoDe("body")` que devuelve, separados por saltos de línea y espacios dobles, los literales de cada
  texto y botón de la pantalla `entrada` de la ficha base · Cuando corre la etapa · Entonces termina en `"ETAPA LISTA"`
  con `textos_distintos` igual a `[]`
  · **Verifica:** `replica/etapas/entrada.test.mjs` › «C7 · el titular es el literal de src/content»
- **C8** · Dado `textoDe("body")` que devuelve lo de C7 sin el literal de `src/content/landing.ts#encabezado.titular` y
  con «Titular de prueba distinto» · Cuando corre la etapa · Entonces termina en `"ETAPA LISTA"`, `textos_distintos` es
  `[{ pantalla: "entrada", clave: "src/content/landing.ts#encabezado.titular", esperado: <literal de esa clave>,
  visto: null }]`, la espera hecha en el paso `textos` no pasa de 3 000 ms y `clic` se llamó después (la etapa siguió)
  · **Verifica:** `replica/etapas/entrada.test.mjs` › «C8 · un texto distinto del literal se anota y no detiene»
- **C9** · Dado (a) `clic` que rechaza con `no encontró el botón «<rótulo>»` en cada intento y (b) `textoDe("body")`
  sin el literal de `src/content/landing.ts#cookies.aceptar` (el botón de la ficha base) · Cuando
  `correrCadena({ etapa: "entrada", … })` corre sin `email` · Entonces la cadena termina en `"NO CORRIÓ"` con
  `etapa: "entrada"` y `paso: "cookies"` en (a) y `paso: "textos"` en (b). En los dos, la `causa` contiene el literal de
  `src/content/landing.ts#cookies.aceptar`
  · **Verifica:** `replica/etapas/entrada.test.mjs` › «C9 · un botón que la ficha espera y no está detiene nombrándolo»
- **C10** · Dado el recorrido base (a) y el mismo con `cookies: "rechazar"` (b) · Cuando corre la etapa · Entonces `clic`
  se llamó una sola vez: en (a) con el literal de `src/content/landing.ts#cookies.aceptar` y en (b) con el de
  `src/content/landing.ts#cookies.rechazar`
  · **Verifica:** `replica/etapas/entrada.test.mjs` › «C10 · decide las cookies según el recorrido»
- **C11** · Dado `cookies: "rechazar"` y `anotaciones()` que (a) nunca trae una entrada con `motivo: "pixel"` y (b) trae
  una `{ motivo: "pixel", metodo: "GET", origen: "https://connect.facebook.net", ruta: "/en_US/fbevents.js" }` después
  del `clic` · Cuando corre la etapa · Entonces las dos terminan en `"ETAPA LISTA"` con una espera de 2 000 ms en el paso
  `pixel`. (a) devuelve `pixel: []` y ninguna diferencia de `campo` `pixel`. (b) trae en `diferencias`
  `{ campo: "pixel", esperado: 0, guardado: 1 }`
  · **Verifica:** `replica/etapas/entrada.test.mjs` › «C11 · rechazar no emite ninguna llamada a Meta»
- **C12** · Dado el recorrido base (`cookies: "aceptar"`) y `pixel()` que (a) devuelve
  `[{ evento: null, estado: "intentado", origen: "https://connect.facebook.net", ruta: "/en_US/fbevents.js" }]` desde la
  segunda consulta y (b) siempre `[]` · Cuando corre la etapa · Entonces las dos terminan en `"ETAPA LISTA"`. (a)
  devuelve `pixel: [{ evento: null, intentado: true }]` y una nota que contiene «evento del Pixel intentado». (b)
  devuelve `pixel: []`, una espera en el paso `pixel` de 5 000 ms como máximo y, en `diferencias`,
  `{ campo: "pixel", esperado: "al menos un intento hacia Meta", guardado: "ninguno" }`. Ninguna entrada de `pixel`
  trae `intentado: false`
  · **Verifica:** `replica/etapas/entrada.test.mjs` › «C12 · con cookies aceptadas el Pixel queda solo intentado»
- **C13** · Dado `revisarAncho` que devuelve `{ pantalla: "entrada", ancho: 420, maximo: 375 }` · Cuando corre la etapa
  · Entonces `revisarAncho` se llamó una vez con `"entrada"`, después de `navegar`, y la etapa termina en
  `"ETAPA LISTA"` con una nota que contiene `la pantalla entrada mide 420 px de ancho (máximo 375)`
  · **Verifica:** `replica/etapas/entrada.test.mjs` › «C13 · más de 375 px se anota y no detiene»
- **C14** · Dado el recorrido y la ficha base y una pestaña que muestra todo lo esperado · Cuando corre la etapa con un
  `contexto.antesDeEscribir` espía · Entonces el espía no se llamó, `contexto.paso` se llamó con `abrir`, `textos`,
  `utm`, `cookies` y `pixel` en ese orden, y la salida trae `resultado: "ETAPA LISTA"`, `etapa: "entrada"`,
  `fuera_de_pantalla: []` y las listas `diferencias`, `textos_distintos`, `pixel` y `notas`
  · **Verifica:** `replica/etapas/entrada.test.mjs` › «C14 · la etapa no escribe y devuelve el contrato común»
- **C15** · Dado una raíz temporal con `src/content/prueba.ts` de contenido inventado (un `export const` con un objeto
  anidado, un valor en la línea siguiente a su clave, una comilla escapada, un comentario `// "falso"` antes de la
  clave, una función con plantilla, `satisfies` y `as const`) y un `package.json` en la raíz · Cuando se llama
  `literalDe` con esa raíz · Entonces devuelve cada cadena exacta (la comilla ya sin escape) y `null` para: una ruta que
  no existe, la función, un archivo que no existe, `otra/prueba.ts#a` y `src/content/../package.json#name`
  · **Verifica:** `replica/textos.test.mjs` › «C15 · literalDe lee la cadena de una clave sin importar el archivo»
- **C16** · Dado el kit `diagnostico-califica-agenda` y la raíz del repositorio · Cuando se resuelve con `literalDe`
  cada `clave` de `textos` y `botones` de todas sus pantallas · Entonces cada una da una cadena no vacía
  · **Verifica:** `replica/textos.test.mjs` › «C16 · cada clave de la ficha vigente da su literal»
- **C17** · Dado `correrCadena` con una etapa simulada, (a) con `kit: K` y `origen: "https://dev.replica.invalid"` y (b)
  sin ellos · Cuando la etapa corre · Entonces en (a) `contexto.kit` es el mismo objeto `K` y `contexto.origen` vale
  `"https://dev.replica.invalid"`. En (b) el contexto no tiene las claves `kit` ni `origen`
  · **Verifica:** `replica/etapas.test.mjs` › «RF-75 · C17 · la cadena entrega el kit y el origen a cada etapa»
- **C18** · Dado `correrReplica` con `--caso diagnostico-califica-agenda --etapa entrada --ambiente dev`, la guardia
  simulada que autoriza, un abridor simulado y un cargador que devuelve una etapa espía · Cuando corre · Entonces la etapa
  recibe `contexto.kit.recorrido` igual (deepEqual) al `recorrido.json` de ese caso y `contexto.origen` igual a la
  `direccion` del perfil `dev` que usó la corrida
  · **Verifica:** `replica/integracion.test.mjs` › «RF-75 · C18 · la corrida completa pasa el kit y la dirección de dev»
- **C19** · Dado una pestaña de `crearPestana` con CDP simulado · Cuando se llama `clic("Aceptar")` y el CDP responde a
  `Runtime.evaluate` con `result.value` (a) `1`, (b) `0` y (c) `2` · Entonces la orden va en la sesión de la pestaña con
  `returnByValue: true` y su `expression` contiene `JSON.stringify("Aceptar")`. (a) resuelve. (b) rechaza con un
  mensaje que contiene `no encontró el botón «Aceptar»`. (c) rechaza con uno que contiene `hay 2 botones «Aceptar»`. La
  expresión cuenta los `button` y `a` cuyo texto (sin espacios en los extremos y con cada racha de espacios en uno) es
  igual al rótulo, y pulsa solo si hay exactamente uno
  · **Verifica:** `replica/navegador.test.mjs` › «RF-75 · C19 · clic pulsa un solo botón con ese rótulo exacto»
- **C20** · Dado la misma pestaña · Cuando se llama `textoDe("h1")` y el CDP responde (a) `result.value: "Hola"`, (b)
  `result.value: null` y (c) con `exceptionDetails` · Entonces (a) resuelve `"Hola"`, (b) resuelve `null` y (c) rechaza
  con un mensaje que contiene `no se pudo leer h1`. La `expression` contiene `JSON.stringify("h1")`
  · **Verifica:** `replica/navegador.test.mjs` › «RF-75 · C20 · textoDe devuelve el texto del primer elemento o null»
- **C21** · Dado la misma pestaña · Cuando se llama `leerAlmacen("iapro_utm")` y el CDP responde (a)
  `result.value: { valor: "x", ahora: 5 }`, (b) `{ valor: null, ahora: 5 }` y (c) `{ valor: "x" }` sin `ahora`, y (d)
  con la pestaña ya cerrada · Entonces (a) y (b) resuelven ese mismo objeto. (c) rechaza con un mensaje que contiene
  `no se pudo leer el almacenamiento`. (d) rechaza con `la pestaña está cerrada` sin mandar ninguna orden
  · **Verifica:** `replica/navegador.test.mjs` › «RF-75 · C21 · leerAlmacen entrega el valor y la hora de la página»
- **C22** · Dado `replica/Dockerfile` · Cuando se corre `grep -n "^COPY" replica/Dockerfile` · Entonces la salida son
  exactamente dos líneas, `COPY replica/ replica/` y después `COPY src/content/ src/content/`, y `pnpm replica:check`
  sigue en verde (incluida «C18 · el Dockerfile es Node 22 fijo con Chromium y sin dependencias» de `runner.test.mjs`)
  · **Verifica:** el comando `grep -n "^COPY" replica/Dockerfile` y `pnpm replica:check` (su resumen dice `# fail 0`)
- **C23** · Dado la carpeta `replica/` · Cuando se buscan los literales de `src/content/landing.ts#encabezado.titular`,
  `#encabezado.etiqueta` y `#cookies.texto` en cada archivo de `replica/` (la prueba los obtiene con `literalDe`, sin
  escribirlos) · Entonces ninguno aparece en ningún archivo, y ningún `.mjs` de `replica/` importa algo de
  `src/content/` ni `src/lib/utm.ts`
  · **Verifica:** `replica/textos.test.mjs` › «C23 · ningún texto de src/content está copiado en replica»
- **C24** · Dado (a) la ficha base con un texto más en la pantalla `entrada`, de clave `src/content/landing.ts#no.existe`,
  y (b) una ficha cuyas pantallas no incluyen `entrada` · Cuando corre la etapa con la pestaña de C7 · Entonces las dos
  terminan en `"ETAPA LISTA"` con `textos_distintos: []`. (a) trae una nota que contiene
  `la clave src/content/landing.ts#no.existe no se encontró en src/content`. (b) trae una nota que contiene
  `la ficha no trae la pantalla entrada` y `textoDe` no se llamó en el paso `textos`
  · **Verifica:** `replica/etapas/entrada.test.mjs` › «C24 · una clave sin literal o una ficha sin entrada se anotan»

## 6. Riesgos y supuestos
- **Riesgo de datos:** la etapa no escribe en Supabase, el espejo, el CRM ni el orquestador. Solo navega (GET), lee la
  página y pulsa el botón de cookies, que guarda la cookie `iapro_consent` en el navegador temporal de la corrida. Las
  imágenes de cada paso siguen subiendo por `replica/evidencia.mjs` con la guardia de RF-74, sin cambios.
- **Riesgo de seguridad:** `literalDe` podría leer fuera de `src/content/` con una clave mal formada. C15 lo cierra
  (`..` y otra carpeta dan `null`). Las órdenes nuevas de la pestaña solo leen el DOM o pulsan un botón. `enviar` sigue
  admitiendo solo `Runtime.evaluate` y el filtro de red no cambia: Meta sigue bloqueado por el filtro de RF-69.
- **Nivel esperado: alto.** `replica/Dockerfile` calza con `**/Dockerfile` («despliegue (extra)», tabla de
  `scripts/fabrica/riesgo.mjs`). El resto de `replica/**` es `medio` por `riesgo.reglas_proyecto` (sin contar tests).
  Lo mezcla Sergio. Nota: el plan (`02-plan-construccion-tandas.md:130`) dice «Lo que hace Sergio: nada» para la tanda
  C, pero con esta línea del Dockerfile (y la que sumará RF-81 para `src/lib/lead.ts` y `src/lib/ofertas/`) el PR es alto.
- **S1** · El literal se lee como texto y no se importa: la skill `stack-app` solo deja importar `src/lib/firma.ts`,
  `src/lib/lead.ts` y `src/lib/ofertas/`, y «C17 · replica no trae dependencias ni importa la app» lo vigila. Leer un
  archivo de contenido con `node:fs` no es importar código de la app. Fuente: skill `stack-app` y el comentario de
  `replica/Dockerfile` («lo que importe de src/ lo suma el bloque que lo use»).
- **S2** · La clave `iapro_utm` y los 30 días se escriben en la etapa como constantes, porque `src/lib/utm.ts` no se
  puede importar. C6 los ata a la app leyendo el archivo. Son nombres técnicos, no textos de la interfaz, así que el
  innegociable 4 no aplica. Fuente: `src/lib/utm.ts` líneas 7–8.
- **S3** · Con el Pixel bloqueado, la página no llega a mandar `PageView`: el intento que se ve es la carga del script
  desde `connect.facebook.net` (evento `null`). Por eso C12 exige «al menos un intento» y no un evento con nombre. El
  contraste con `ficha.pixel` es de RF-86 (#165). Fuente: `replica/navegador.mjs` (`eventoPixel`) y
  `src/config/publico.ts` (`metaPixelId` fijo, así que en `dev` el script se intenta).
- **S4** · La etapa compara contra el texto visible del `body` y no contra el `h1`: la ficha no marca cuál es el título
  (el diseño §7.1 lo nombra, pero `ficha.json` no lo trae) y cambiar el kit está fuera de alcance. Fuente:
  `replica/casos/diagnostico-califica-agenda/kit/ficha.json` y `replica/kit.mjs` (`revisarClaves`).
- **S5** · Las esperas (3 000 ms para textos y rótulo, 2 000 y 5 000 ms para el Pixel, mirando cada 250 ms) caben en la
  cota de 1 minuto de `entrada` (`replica/etapas.mjs`, `ETAPAS`). El banner de cookies se pinta en el navegador después
  de la carga. Fuente: `src/components/CookieBanner.tsx` y el diseño §6.
- **S6** · `replica:check` corre `node --test "replica/**/*.test.mjs"` (`package.json:12`), que incluye
  `replica/etapas/entrada.test.mjs`. Con eso queda resuelta la duda 4 de la recepción.

## 7. Preguntas abiertas
- P1 · RF-70 (bloque 1, base) también compara pantallas con la ficha y va a necesitar el mismo resolvedor de claves y
  `textoDe`: ¿su spec usa `replica/textos.mjs` (`literalDe`) y el contrato de `clic` y `textoDe` de C19 y C20? ·
  **Bloquea:** no · **Se resuelve con:** el `01-spec-RF-70.md` de esta tarea y la spec INT-1. Si RF-70 los crea con otro
  nombre, este bloque usa los suyos y el director ajusta §4 antes de construir.

## 8. Fuera de la Spec
- Ningún pedido del issue queda fuera de la Spec para RF-75. Comparar el texto de progreso es de RF-77 y el foco en el
  título, de RF-86.

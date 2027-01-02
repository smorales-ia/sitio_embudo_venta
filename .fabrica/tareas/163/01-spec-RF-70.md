# Spec · tarea 163 · RF-70 · relectura y comparación por paso (bloque 1 de la tanda C, base)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #163 · **Bloque:** 1/7 (base)

## 1. Objetivo
El runner de la réplica gana la herramienta con que cada etapa verifica lo que hizo: vuelve a leer, solo leyendo, el
lead en el Supabase de pruebas (`leads`, `lead_eventos`, `citas`, `salidas`) y en el espejo del CRM, lo compara con la
ficha del caso, y compara cada pantalla con los literales de `src/content` que la ficha cita por su clave. Una
diferencia se anota y la etapa sigue; solo un rótulo que la ficha espera y la pantalla no muestra detiene la corrida.
Es la base del resto de la tanda: las etapas `entrada`, `contacto` y `preguntas` (bloques 2 a 4) la usan.

## 2. Contexto (fuentes)
- Spec RF-70 (§7.2): relectura por paso en `leads`, `lead_eventos`, `citas`, `salidas` y el espejo; comparación de cada
  pantalla con los textos de la ficha; «una diferencia se anota y la etapa continúa; solo detiene la corrida lo que
  impide avanzar (un botón que la ficha espera y la pantalla no muestra)». Pruebas que nombra: `replica/relectura.test.mjs`
  («una columna distinta aparece en las diferencias y la etapa termina en ETAPA LISTA», «un rótulo que no existe deja
  DETENIDO con ese rótulo en la causa», «un texto distinto del literal de `src/content` es hallazgo de categoría texto y
  no detiene»). Sin ⚠ en el mapa.
- Spec RF-67 (§7.2) y diseño `docs/replica-autonoma/01-diseno-construccion.md` §5.3: `DETENIDO` = ya escribió un lead y
  se cortó; `NO CORRIÓ` = no escribió nada. La regla ya vive en `correrCadena` (`replica/etapas.mjs`, `detener`).
- Spec RF-68 (§7.2): etapas con pasos nombrados; la cadena se detiene en la primera que no termina, nombrando etapa y paso.
- Spec RF-82 (§7.4) y RN-34 (§7.9): la ficha cita la clave de `src/content` de cada texto y distingue `null` de cadena
  vacía; la ficha sale de la Spec y de `src/content`.
- Spec RF-93 (§7.8): el espejo guarda en `hubspot_espejo` (`supabase/replica/20270101120000_replica.sql`, columnas `id`,
  `recibido_en`, `metodo`, `ruta`, `cuerpo`) el mismo cuerpo que iría a HubSpot; el upsert de contacto va a la ruta
  `/crm/v3/objects/contacts/batch/upsert` (`supabase/functions/hubspot-espejo/index.ts:37`) con el cuerpo
  `{ inputs: [{ idProperty: "email", id: <email>, properties }] }` (`src/lib/hubspot.ts:46`).
- Spec RN-28 (§7.9): el runner lee y escribe solo el Supabase de pruebas; RN-32: ningún secreto en una salida; las pruebas
  usan navegador y Supabase simulados.
- Diseño §6 (contrato común de cada etapa: `diferencias [{ campo, esperado, guardado }]`, `textos_distintos
  [{ pantalla, esperado, visto }]`, `notas`), §6.1 (`textoDe(selector)` en el contrato de la pestaña), §7.1 (secciones
  `pantallas`, `supabase`, `hubspot` de la ficha), §9.5 (categorías «Texto» y «Dato de la ficha»).
- `CLAUDE.md` innegociable 4 y issue #163 (`issue.md:16`): «la ficha cita la clave de cada uno y NO se copia ningún texto
  al runner».
- Skill `stack-app` §Dónde vive cada cosa (fila «Réplica autónoma»): `replica/` no importa nada de la app salvo
  `src/lib/firma.ts` y los catálogos de `src/lib/lead.ts` y `src/lib/ofertas/`; lo vigila
  `replica/runner.test.mjs` › «C17 · replica no trae dependencias ni importa la app». Precedente de leer un archivo de
  `src/` como texto sin importarlo: #162 `01-spec-RF-82.md` C13 (`src/config/publico.ts`).
- Lo que #162 deja a esta tanda: `textoDe` en la pestaña (`01-spec-RF-69.md` §3 NO, «lo agregan … las tandas C (→ #163)»)
  y comparar pantallas y fila con la ficha (`01-spec-RF-82.md` §3 NO, «→ #163 · Spec RF-70»). Ambos están en el SÍ.
- `replica/Dockerfile:12`: «lo que importe de src/ lo suma el bloque que lo use» (#162 `01-spec-RF-67.md` §6).
- RO-03 (`docs/brain/reglas/tests.md`): una prueba «tal cual» compara con el documento del que sale el texto; aquí las
  pruebas obtienen el literal del propio `src/content` con el lector, nunca lo copian.

## 3. Alcance
**SÍ**
- **Lector de literales** `literalDe(clave, { raiz })` en `replica/relectura.mjs`: recibe una clave
  `src/content/<archivo>.ts#<ruta>` (la forma de la ficha), lee ese archivo **como texto** (`node:fs`, sin `import`) y
  devuelve `{ ok: true, texto }` con el valor del literal de cadena (comillas dobles o simples, escapes de JS resueltos)
  que hay en `export const <primer tramo> = { … }` siguiendo los tramos de `<ruta>` por objetos anidados; ignora
  comentarios `//` y `/* */`, `import type`, `as const` y `satisfies <Tipo>`, y no se confunde con llaves, comas o `//`
  dentro de una cadena. Cualquier otra cosa da `{ ok: false, causa }` con la clave en la causa: archivo inexistente, ruta
  que no existe, un valor que no es un literal de cadena (objeto, lista, plantilla, función, referencia). `<archivo>`
  solo admite `^[a-z0-9]+(-[a-z0-9]+)*\.ts$` directamente dentro de `src/content/` y cada tramo es un identificador de
  JS: nunca lee fuera de `src/content/`. `raiz` por omisión es la raíz del repositorio (la carpeta padre de `replica/`).
- **Relectura** `releer({ supabase: { url, clave }, email, fetchImpl })`: solo `GET` a la API REST del Supabase de
  pruebas, con el encabezado `apikey` y un `signal` de espera:
  `/rest/v1/leads` filtrado `email=eq.<email>`; con el `id` del lead, `/rest/v1/lead_eventos`, `/rest/v1/citas` y
  `/rest/v1/salidas` filtrados `lead_id=eq.<id>`; y `/rest/v1/hubspot_espejo` filtrado
  `cuerpo->inputs->0->>id=eq.<email>`. Devuelve `{ ok, lead, eventos, citas, salidas, espejo: { filas, contacto },
  notas }`: `espejo.filas` son las filas con `ruta` igual a `/crm/v3/objects/contacts/batch/upsert`, ordenadas por `id`
  ascendente, y `espejo.contacto` es la unión de sus `cuerpo.inputs[0].properties` en ese orden (la posterior gana).
  Nunca lanza: una lectura que falla (red, estado distinto de 200, respuesta que no es una lista) deja `ok: false` y una
  nota «no se pudo releer <tabla> …» sin la clave ni el email.
- **Comparación con la ficha** `compararConFicha({ ficha, etapa, relectura })`: cada columna de `ficha.supabase[etapa]`
  contra `relectura.lead` y cada propiedad de `ficha.hubspot[etapa]` contra `relectura.espejo.contacto`, con igualdad
  estricta que distingue `null`, `""` y ausente (estructural para valores jsonb). Devuelve la lista `diferencias`
  `[{ campo, esperado, guardado }]` con `campo` = `leads.<columna>` o `espejo.<propiedad>`, en el orden de la ficha
  (primero `leads`, después `espejo`); una columna o propiedad que no está trae además `ausente: true` y
  `guardado: null`. Sin fila del lead: una sola diferencia `{ campo: "leads", esperado: "una fila", guardado:
  "ninguna fila" }`; sin contacto en el espejo (y con `ficha.hubspot[etapa]` no vacío): `{ campo: "espejo", esperado:
  "un contacto", guardado: "ningún contacto" }`.
- **Comparación de pantalla** `compararPantalla({ pestana, pantalla, textos, botones, raiz })`: resuelve cada clave con
  `literalDe`; cada texto debe aparecer dentro del texto visible de `pestana.textoDe("body")` y cada botón debe ser
  exactamente el texto de algún elemento de `pestana.textoDe('button, a, [role="button"]')`, comparando tras recortar y
  reducir cada tramo de espacios en blanco a un espacio (mayúsculas, tildes y signos, exactos). Un texto que no aparece
  → `textos_distintos` con `{ categoria: "texto", pantalla, clave, esperado: <literal>, visto: null }`; una clave de
  texto que no resuelve → `{ categoria: "dato de la ficha", pantalla, clave, esperado: null, visto: null }`; ninguna de
  las dos detiene. Un botón que no está, o cuya clave no resuelve, da `{ ok: false, causa, textos_distintos }` con el
  rótulo (o la clave) en la causa.
- **Relectura de la etapa** `crearRelectura(...)` y su entrada en la cadena: `correrCadena` acepta la opción `ficha` y
  da a cada etapa `contexto.relectura` con `releer()` (relee y compara con la ficha de esa etapa; devuelve lo leído),
  `pantalla(nombre, { textos, botones })` (compara con la entrada de `ficha.pantallas` cuyo `pantalla` es `nombre`, o con
  las listas que se le pasen; **lanza** un `Error` con la causa si falta un botón, para que la cadena se detenga en ese
  paso) e `informe()` (`{ diferencias, textos_distintos, notas }`). El email es `lead.email` y, si no viene, `email`;
  `supabase` y `fetchImpl` son los que ya recibe la cadena (la clave nunca llega a la etapa). Al terminar cada etapa,
  lista o detenida, su entrada de `porEtapa` suma `diferencias` y `textos_distintos` de su relectura (solo si no están
  vacíos, detrás de los que la etapa devolvió) y sus notas van a `notas` de la cadena. Una pantalla que la ficha no trae
  deja la nota «la ficha no trae la pantalla <nombre>» y no detiene.
- **Runner:** `correrReplica` pasa a `correrCadena` la `ficha` del kit ya validado (`previa.kit.ficha`).
- **Pestaña:** `textoDe(selector)` en `crearPestana` (`replica/navegador.mjs`): evalúa en la sesión de la página
  `document.querySelectorAll(<selector>)` con el selector insertado con `JSON.stringify` y `returnByValue: true`, y
  devuelve la lista de `innerText` de cada elemento; si la evaluación trae `exceptionDetails` o el valor no es una lista
  de textos, rechaza con «no se pudo leer la pantalla»; con la pestaña cerrada, «la pestaña está cerrada».
- **Imagen del servicio:** `replica/Dockerfile` copia además `src/content/` (línea `COPY src/content/ src/content/`),
  para que el lector encuentre los literales en el servicio `replica`; el comentario de la línea 12 dice por qué.

**NO**
- Importar `src/content/*.ts` (con `import` estático o dinámico) o copiar un texto de la interfaz dentro de `replica/`:
  lo prohíben la skill `stack-app` (fila «Réplica autónoma») y el issue (`issue.md:16`). Tampoco se toca la excepción de
  `replica/runner.test.mjs` › C17.
- Los métodos `clic`, `escribir`, `marcar`, `focoEn` de la pestaña y las etapas reales `entrada`, `contacto` y
  `preguntas` en `replica/etapas/` (→ #163 · bloques 2 a 4 · Spec §7.3 RF-75, RF-76, RF-77; `issue.md:14`); `iframe`,
  `bloquear` y `pedir` (→ #164 · Spec §7.3 RF-78 a RF-80; `docs/replica-autonoma/02-plan-construccion-tandas.md:245`,
  «Requisitos: RF-78, RF-79, RF-80, RF-83»).
- Comprobar el texto de progreso de cada pregunta (`progreso.texto` es una función, no un literal) (→ #163 · bloque 4 ·
  Spec §7.3 RF-77).
- Mostrar las diferencias y los textos distintos en el resumen («Valores distintos de la ficha», «Textos distintos de la
  ficha») o guardarlos en `replica_corridas` (→ #163 · bloque 6 · Spec §7.2 RF-72).
- Saltar un paso cuyo efecto ya está o retomar por `--email` según el estado (→ #163 · bloque 6 · Spec §7.2 RF-71).
- Tolerancia de horas, los diez controles, excepciones del kit, «un evento por cambio» de `lead_eventos` (K4) y la cita
  (K8) (→ #165 · Spec §7.6 RF-86; `02-plan-construccion-tandas.md:260`, «Requisitos: RF-84, RF-85, RF-86, RF-87»); las
  demás categorías de hallazgo y sus estados (→ #165 · Spec §7.6 RF-87). Aquí solo `texto` y `dato de la ficha`.
- Cualquier método distinto de `GET` hacia Supabase o el espejo; leer `correo_eventos` (→ #164 · Spec §7.3 RF-80).
- Cambiar `armarCadena` (sus nueve claves: `runner.test.mjs` › C9), la ficha o el kit del primer caso,
  `replica/kit.mjs`, `replica/barreras.mjs`, `replica/limpiador.mjs`, `replica/evidencia.mjs`, `replica/resultado.mjs`,
  los `package.json`, `factory.config.json`, `src/`, `supabase/` o la Spec; agregar dependencias.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `replica/relectura.mjs` | crear | `RAIZ_REPO`, `literalDe`, `releer`, `compararConFicha`, `compararPantalla`, `crearRelectura`; solo módulos `node:` y rutas `./` |
| `replica/relectura.test.mjs` | crear | pruebas de C1 a C13, C15 y C16 (`node:test`, red y pestaña simuladas, datos inventados) |
| `replica/etapas.mjs` | modificar | opción `ficha` de `correrCadena`, `contexto.relectura` por etapa y su informe en `porEtapa` y `notas` |
| `replica/runner.mjs` | modificar | `correrReplica` pasa `ficha: previa.kit.ficha` a `correrCadena` |
| `replica/navegador.mjs` | modificar | `textoDe(selector)` en la pestaña |
| `replica/navegador.test.mjs` | modificar | prueba de C14 |
| `replica/Dockerfile` | modificar | `COPY src/content/ src/content/` y su comentario |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 163`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca una plantilla copia de producción).

**Del cambio** (valores inventados; `<lit(k)>` = `literalDe(k).texto` calculado en la prueba con la raíz real, nunca
escrito a mano):
- **C1** · Dado el primer kit (`replica/casos/diagnostico-califica-agenda/kit/ficha.json`) y la raíz real del repositorio
  · Cuando la prueba llama `literalDe(clave)` por cada `clave` de `pantallas[].textos` y `pantallas[].botones` · Entonces
  cada una devuelve `ok: true` con un `texto` de al menos un carácter que no empieza ni termina con `"`, `'` o `` ` ``.
  · **Verifica:** `replica/relectura.test.mjs` › «C1 · cada clave del primer kit lleva a un texto de src/content»
- **C2** · Dada una raíz temporal con `src/content/prueba.ts` cuyo contenido es exactamente:

  ```ts
  import type { X } from "@/lib/x";
  // titulo: "comentario"
  export const uno = {
    titulo: "Hola, mundo",
    /* cerrar: "no" */
    llaves: "texto con } y // dentro",
    largo:
      "línea larga",
    simple: 'Con \'comillas\' simples',
    anidado: { hoja: "Hoja" } satisfies Algo<Tipo>,
    lista: [{ value: "a", label: "A" }],
    plantilla: `con plantilla`,
    funcion: (n: number) => `Paso ${n}`,
    despues: "Después",
  } as const;
  ```

  · Cuando se llama `literalDe("src/content/prueba.ts#uno.<ruta>", { raiz })` · Entonces `titulo` da «Hola, mundo»,
  `llaves` da «texto con } y // dentro», `largo` da «línea larga», `simple` da «Con 'comillas' simples», `anidado.hoja`
  da «Hoja» y `despues` da «Después» (todos `ok: true`); `plantilla`, `funcion`, `lista` y `anidado` dan `ok: false`
  con la clave completa en la causa; `noExiste` da `ok: false` con la clave en la causa; y
  `src/content/prueba.ts#dos.titulo` (no hay `export const dos`) da `ok: false`.
  · **Verifica:** `replica/relectura.test.mjs` › «C2 · el lector resuelve literales y rechaza lo que no es un literal»
- **C3** · Dada una raíz temporal con `src/config/empresa.ts` que contiene `export const x = { y: "dato-ficticio" };` y
  con el `src/content/prueba.ts` de C2 · Cuando se llama `literalDe` con `src/content/../config/empresa.ts#x.y`,
  `src/config/empresa.ts#x.y`, `src/content/sub/prueba.ts#uno.titulo`, `src/content/prueba.ts` (sin `#`),
  `src/content/prueba.ts#uno..titulo` y `src/content/no-existe.ts#uno.titulo` · Entonces las seis dan `ok: false` y
  ninguna causa contiene `dato-ficticio`.
  · **Verifica:** `replica/relectura.test.mjs` › «C3 · el lector nunca sale de src/content»
- **C4** · Dado un `fetchImpl` simulado que, para `https://pruebas.ejemplo.test`, responde 200 con
  `[{ id: "L-1", email: "caso-1@replica.invalid", paso_embudo: "contacto" }]` en `leads`, dos filas en `lead_eventos`,
  `[]` en `citas`, una fila en `salidas` y `[]` en `hubspot_espejo` · Cuando se llama `releer({ supabase: { url:
  "https://pruebas.ejemplo.test", clave: "clave-ficticia-base" }, email: "caso-1@replica.invalid", fetchImpl })` ·
  Entonces hubo exactamente 5 pedidos, todos `GET`, sin cuerpo, con `headers.apikey = "clave-ficticia-base"` y un
  `signal`, a las rutas `/rest/v1/leads`, `/rest/v1/lead_eventos`, `/rest/v1/citas`, `/rest/v1/salidas` y
  `/rest/v1/hubspot_espejo` de ese origen; `searchParams.get("email")` del de `leads` es `eq.caso-1@replica.invalid`,
  `searchParams.get("lead_id")` de los de `lead_eventos`, `citas` y `salidas` es `eq.L-1` y
  `searchParams.get("cuerpo->inputs->0->>id")` del de `hubspot_espejo` es `eq.caso-1@replica.invalid`; y el resultado
  trae `ok: true`, `lead` igual a la fila, `eventos`, `citas` y `salidas` iguales a lo respondido y `notas: []`.
  · **Verifica:** `replica/relectura.test.mjs` › «C4 · releer lee las cinco fuentes solo con GET»
- **C5** · Dado que `hubspot_espejo` responde, en este orden, la fila `id: 2` con `ruta:
  "/crm/v3/objects/contacts/batch/upsert"` y `properties` `{ iapro_paso_embudo: "preguntas", iapro_calificacion:
  "califica" }`, la fila `id: 3` con `ruta: "/crm/v3/objects/deals"`, y la fila `id: 1` con la ruta del upsert y
  `properties` `{ iapro_paso_embudo: "contacto", lifecyclestage: "lead", firstname: "Réplica A" }` (todas con
  `cuerpo.inputs[0].id = "caso-1@replica.invalid"`) · Cuando se llama `releer` · Entonces `espejo.filas` trae las filas
  1 y 2 en ese orden y `espejo.contacto` es `{ iapro_paso_embudo: "preguntas", lifecyclestage: "lead", firstname:
  "Réplica A", iapro_calificacion: "califica" }`.
  · **Verifica:** `replica/relectura.test.mjs` › «C5 · el contacto del espejo junta sus upserts en orden»
- **C6** · Dado que `leads` responde 200 con `[]` · Cuando se llama `releer` y después `compararConFicha({ ficha: {
  supabase: { contacto: { paso_embudo: "contacto" } }, hubspot: {} }, etapa: "contacto", relectura })` · Entonces no hubo
  ningún pedido a `lead_eventos`, `citas` ni `salidas`, sí uno a `hubspot_espejo`, `lead` es `null`, y `diferencias` es
  exactamente `[{ campo: "leads", esperado: "una fila", guardado: "ninguna fila" }]`.
  · **Verifica:** `replica/relectura.test.mjs` › «C6 · sin fila del lead no se releen sus tablas y se anota»
- **C7** · Dado que `leads` responde 500 con un cuerpo que contiene `clave-ficticia-base` (y, en un segundo intento, el
  `fetchImpl` lanza un `TypeError` en `leads`), con `hubspot_espejo` respondiendo `[]` · Cuando se llama `releer` ·
  Entonces no lanza, devuelve `ok: false` y `lead: null`, `notas` trae una línea que empieza con «no se pudo releer
  leads», no hubo pedidos a `lead_eventos`, `citas` ni `salidas`, y `JSON.stringify` del resultado no contiene
  `clave-ficticia-base` ni `caso-1@replica.invalid`.
  · **Verifica:** `replica/relectura.test.mjs` › «C7 · una lectura que falla se anota sin secretos y no lanza»
- **C8** · Dada la ficha `{ supabase: { contacto: { paso_embudo: "contacto", telefono: null, utm_campaign: null,
  empresa: "Réplica SpA", columna_inventada: null } }, hubspot: { contacto: { lifecyclestage: "lead",
  iapro_paso_embudo: "contacto", iapro_utm_source: "ig_bio" } } }` y una relectura con `lead` `{ paso_embudo:
  "preguntas", telefono: "", utm_campaign: null, empresa: "Réplica SpA" }` y `espejo.contacto` `{ lifecyclestage:
  "lead", iapro_paso_embudo: "preguntas" }` · Cuando se llama `compararConFicha({ ficha, etapa: "contacto", relectura })`
  · Entonces devuelve exactamente, en este orden: `{ campo: "leads.paso_embudo", esperado: "contacto", guardado:
  "preguntas" }`, `{ campo: "leads.telefono", esperado: null, guardado: "" }`, `{ campo: "leads.columna_inventada",
  esperado: null, guardado: null, ausente: true }`, `{ campo: "espejo.iapro_paso_embudo", esperado: "contacto",
  guardado: "preguntas" }` y `{ campo: "espejo.iapro_utm_source", esperado: "ig_bio", guardado: null, ausente: true }`;
  y con `etapa: "entrada"` (sin sección en la ficha) devuelve `[]`.
  · **Verifica:** `replica/relectura.test.mjs` › «C8 · la comparación distingue null, vacío y ausente»
- **C9** · Dado `correrCadena` con `etapas` `[{ nombre: "contacto", cota: 2 }, { nombre: "preguntas", cota: 2 }]`, un
  cargador cuya etapa `contacto` tiene `pasos: ["releer"]` y en ese paso llama `await contexto.relectura.releer()` y cuya
  etapa `preguntas` tiene un paso que no relee, `ficha` `{ pantallas: [], supabase: { contacto: { paso_embudo:
  "contacto" } }, hubspot: {} }`, `lead: { email: "caso-1@replica.invalid" }`, `supabase: { url:
  "https://pruebas.ejemplo.test", clave: "clave-ficticia-base" }`, una pestaña simulada con `foto` y un `fetchImpl` cuyo
  `leads` responde `[{ id: "L-1", paso_embudo: "preguntas" }]` (y las demás tablas `[]`) · Cuando corre la cadena con
  `etapa: "todo"` · Entonces `resultado` es `ETAPA LISTA`, `porEtapa[0].diferencias` es exactamente `[{ campo:
  "leads.paso_embudo", esperado: "contacto", guardado: "preguntas" }]`, `porEtapa[1].etapa` es `preguntas` y
  `porEtapa[1]` no tiene la clave `diferencias`.
  · **Verifica:** `replica/relectura.test.mjs` › «C9 · una columna distinta aparece en las diferencias y la etapa termina en ETAPA LISTA»
- **C10** · Dado `correrCadena` con una etapa `contacto` de `pasos: ["enviar", "pantalla"]`, donde `enviar` llama
  `contexto.antesDeEscribir({ metodo: "POST", url: "https://app.ejemplo.test/api/lead", desde: "pantalla" })` y
  `pantalla` llama `await contexto.relectura.pantalla("contacto")`; la ficha trae la pantalla `contacto` con `textos: []`
  y `botones: [{ clave: "src/content/landing.ts#pasoContacto.boton" }]`; la pestaña simulada responde `textoDe("body")`
  con `["Pantalla sin el botón"]` y `textoDe('button, a, [role="button"]')` con `["Otro botón"]`; y le sigue una etapa
  `preguntas` · Cuando corre con `etapa: "todo"` · Entonces `resultado` es `DETENIDO`, `etapa` es `contacto`, `paso` es
  `pantalla`, la `causa` contiene `<lit(src/content/landing.ts#pasoContacto.boton)>` y la etapa `preguntas` no se cargó;
  y la misma cadena sin el paso `enviar` y sin `email` termina en `NO CORRIÓ` con el mismo rótulo en la causa (RF-67).
  · **Verifica:** `replica/relectura.test.mjs` › «C10 · un rótulo que no existe deja DETENIDO con ese rótulo en la causa»
- **C11** · Dado `correrCadena` con una etapa `entrada` de un paso que llama `await contexto.relectura.pantalla("entrada")`;
  la ficha trae la pantalla `entrada` con `textos: [{ clave: "src/content/landing.ts#encabezado.titular" }]` y `botones:
  [{ clave: "src/content/landing.ts#cookies.aceptar" }]`; la pestaña responde `textoDe("body")` con `["Un titular
  cambiado"]` y la lista de botones con `[<lit(src/content/landing.ts#cookies.aceptar)>]` · Cuando corre la cadena ·
  Entonces `resultado` es `ETAPA LISTA` y `porEtapa[0].textos_distintos` es exactamente `[{ categoria: "texto", pantalla:
  "entrada", clave: "src/content/landing.ts#encabezado.titular", esperado: <lit(src/content/landing.ts#encabezado.titular)>,
  visto: null }]`.
  · **Verifica:** `replica/relectura.test.mjs` › «C11 · un texto distinto del literal de src/content es hallazgo de categoría texto y no detiene»
- **C12** · Dada la pantalla `entrada` de C11 · Cuando `compararPantalla` recibe (a) un cuerpo `"Inicio  " + T + " fin"`,
  donde `T` es `<lit(…#encabezado.titular)>` con cada espacio cambiado por `"\n  "`, y la lista de botones
  `["  " + <lit(…#cookies.aceptar)> + "\n"]`; y (b) un cuerpo `<lit(…#encabezado.titular)>.toUpperCase()` y la lista de
  botones `[<lit(…#cookies.aceptar)> + "."]` · Entonces (a) da `ok: true` con `textos_distintos: []`, y (b) da
  `ok: false` con una causa que contiene `<lit(…#cookies.aceptar)>` y `textos_distintos` con la entrada
  `categoria: "texto"` del titular.
  · **Verifica:** `replica/relectura.test.mjs` › «C12 · solo los espacios se normalizan; el resto se compara exacto»
- **C13** · Dada una cadena de una etapa `entrada` cuyo paso llama primero `contexto.relectura.pantalla("entrada", {
  textos: [{ clave: "src/content/landing.ts#encabezado.noExiste" }], botones: [] })` y después
  `contexto.relectura.pantalla("celular-inexistente")` · Cuando corre · Entonces termina en `ETAPA LISTA`,
  `porEtapa[0].textos_distintos` es `[{ categoria: "dato de la ficha", pantalla: "entrada", clave:
  "src/content/landing.ts#encabezado.noExiste", esperado: null, visto: null }]` y `notas` del resultado incluye «la ficha
  no trae la pantalla celular-inexistente»; y con `botones: [{ clave: "src/content/landing.ts#encabezado.noExiste" }]`
  la cadena se detiene en ese paso con esa clave en la causa.
  · **Verifica:** `replica/relectura.test.mjs` › «C13 · una clave de la ficha que no resuelve es dato de la ficha»
- **C14** · Dada una pestaña de `crearPestana` sobre un CDP simulado cuyo `Runtime.evaluate` responde `{ result: { value:
  ["Continuar", "Atrás"] } }` · Cuando se llama `textoDe('a[title="x"], button')` · Entonces devuelve `["Continuar",
  "Atrás"]`, la orden `Runtime.evaluate` fue a la sesión de la página con `returnByValue: true` y una `expression` que
  contiene `JSON.stringify('a[title="x"], button')` y `querySelectorAll`; con la respuesta `{ exceptionDetails: {} }` o
  `{ result: { value: [1] } }` rechaza con «no se pudo leer la pantalla»; y tras `cerrar()` rechaza con «la pestaña está
  cerrada» sin mandar la orden.
  · **Verifica:** `replica/navegador.test.mjs` › «C14 · textoDe devuelve el texto visible de cada elemento»
- **C15** · Dado `correrReplica` con `--caso diagnostico-califica-agenda --etapa contacto --ambiente dev`, el ambiente de
  `dev` con `SUPABASE_URL: "https://pruebas.ejemplo.test"` y `SUPABASE_SECRET_KEY: "clave-ficticia-base"` (más los
  secretos ficticios que piden las barreras), red, CDP y abridor simulados como en `replica/integracion.test.mjs`, y un
  cargador cuya etapa `contacto` llama `contexto.relectura.releer()` · Cuando corre · Entonces la red recibió un `GET` a
  `https://pruebas.ejemplo.test/rest/v1/leads` con `searchParams.get("email")` igual a `eq.` + el email del lead de la
  corrida (el del dominio `replica.invalid` que arma el runner, no el centinela) y `apikey = "clave-ficticia-base"`, y
  ningún valor del `contexto` que recibió la etapa es `"clave-ficticia-base"`.
  · **Verifica:** `replica/relectura.test.mjs` › «C15 · la corrida da a cada etapa su relectura con la ficha del kit»
- **C16** · Dado `replica/Dockerfile` · Cuando la prueba lo lee · Entonces trae la línea exacta `COPY src/content/
  src/content/` después de `COPY replica/ replica/` y antes de `USER node`, y ninguna otra línea `COPY` nombra `src/`.
  · **Verifica:** `replica/relectura.test.mjs` › «C16 · la imagen del servicio trae src/content para leer los literales»
- **C17** · Dado el repositorio con el cambio · Cuando se corre `pnpm replica:check` · Entonces termina con código 0 y
  sin pruebas fallidas, incluidas `replica/runner.test.mjs` › «C17 · replica no trae dependencias ni importa la app»,
  «C18 · el Dockerfile es Node 22 fijo con Chromium y sin dependencias» y «C9 · la cadena recibe las nueve claves
  fijadas», y las de `replica/etapas.test.mjs` e `replica/integracion.test.mjs` sin cambios.
  · **Verifica:** `pnpm replica:check` (salida esperada: `# fail 0`)

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura. La relectura solo hace `GET` al Supabase de pruebas (`embudo-iapro-pruebas`,
  RN-28) y al espejo; nada va al proyecto `embudo-iapro`, al portal del CRM ni a n8n. Las pruebas usan `fetch`, CDP y
  pestaña simulados (innegociable 3).
- **Riesgo de seguridad:** `SUPABASE_SECRET_KEY` viaja solo en el encabezado `apikey` y queda encerrada en la relectura;
  no llega al `contexto` de la etapa (C15) ni a notas o causas (C7). El email del lead va en la URL del `GET` como filtro
  de PostgREST: es el email inventado del dominio de réplica (RN-30), no un dato personal, igual que la barrera B-03
  (`replica/barreras.mjs:191`). El lector nunca sale de `src/content/` (C3).
- **Nivel esperado: alto.** `replica/**` sube a `medio` por `riesgo.reglas_proyecto` de `factory.config.json`, y
  `replica/Dockerfile` cambia lo que corre en el servicio `replica` del ambiente `dev` de Railway: configuración de
  despliegue, que la skill `stack-app` §Railway («Qué mira cada agente») pone en `alto`. Sin la línea del `Dockerfile`
  quedaría `medio`, pero el lector no encontraría `src/content/` en el servicio.
- **S1** · Leer `src/content/<archivo>.ts` como texto con `node:fs` no es «importar la app»: cumple la skill `stack-app`
  y `runner.test.mjs` › C17 sin cambiarlos, igual que #162 leyó `src/config/publico.ts` como texto
  (`01-spec-RF-82.md` C13). Los literales siguen viviendo solo en `src/content` (innegociable 4, `issue.md:16`).
- **S2** · El contacto del espejo es la unión de los upserts en orden de `id`, porque el upsert por email solo manda las
  propiedades que vienen y cada una pisa a la anterior (skill `plataforma-datos` §Cómo se escribe; `src/lib/hubspot.ts:46`).
- **S3** · La comparación es exacta y sin tolerancia de horas: la ficha del primer kit no trae columnas de hora
  (`ficha.json`, sección `supabase`), y la tolerancia es de RF-86 (diseño §9.1, K3 y K5).
- **S4** · `visto: null` en un texto distinto: el runner solo sabe que el literal no aparece en la pantalla, no qué
  elemento lo reemplaza; el contrato del diseño §6 trae la clave `visto` y la imagen del paso muestra la pantalla.
- **S5** · Una lectura fallida o un lead sin fila no detienen la corrida: no impiden avanzar por la pantalla (RF-70), y
  la persona sigue aunque Supabase falle (RN-16). Quedan como nota o diferencia, a la vista de RF-72 y RF-86.
- **S6** · La copia de `src/content/` en la imagen se hace al construir el servicio desde la rama `dev`: el servicio
  compara con los textos del mismo commit que se desplegó en `dev` (Spec §7.1, «Corre en el hosting»).

## 7. Preguntas abiertas
- P1 · ¿Se prefiere que el runner importe `src/content/*.ts` con Node 22 (quita tipos sin compilar) en vez del lector de
  texto? Pediría abrir la excepción en la skill `stack-app` y en `replica/runner.test.mjs` › C17, y el lector de C2 no
  haría falta · **Bloquea:** no · **Se resuelve con:** skill `stack-app` §Dónde vive cada cosa (fila «Réplica
  autónoma»), que hoy lo prohíbe; esta spec la sigue (S1).

## 8. Fuera de la Spec
- Nada: lo que el issue pide para este bloque (`issue.md:15-16`) está en Spec RF-70 y en las reglas citadas en §2.

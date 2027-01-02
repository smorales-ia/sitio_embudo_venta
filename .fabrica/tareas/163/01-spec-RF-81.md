# Spec · tarea 163 · bloque 5 · RF-81 · recorrido por oferta

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #163 (tanda C, bloque 5 de 7)

## 1. Objetivo
El runner de la réplica recorre las dos ofertas del embudo (`diagnostico` y `escritura`) con el mismo programa. El
recorrido del caso declara su `oferta`. Antes de abrir el navegador, el runner valida la oferta y cada respuesta contra
el catálogo de esa oferta. Después entrega a cada etapa sus rutas (entrada y gracias), el orden de sus preguntas y su
catálogo. Así la oferta `escritura` entra como un caso más (solo datos), sin etapas duplicadas ni ramas por oferta.

## 2. Contexto (fuentes)
- Spec RF-81 (§7.3): el recorrido declara `oferta` (`diagnostico` o `escritura`) y el runner usa sus rutas, sus
  preguntas, sus textos y su pantalla de gracias sin cambiar de programa; un valor de respuesta que no esté en el
  catálogo de la oferta termina en `NO CORRIÓ` nombrándolo; `escritura` entra como caso, no como código nuevo. Criterio
  de la Spec: `replica/kit.test.mjs` («un caso de la oferta escritura recorre `/escritura/empezar` y termina en
  `/escritura/gracias`», «un rol fuera del catálogo de la oferta termina en NO CORRIÓ nombrando el valor»).
- Spec RF-82 (§7.4): el kit se valida antes de abrir el navegador y lo que falte se nombra; un caso nuevo se agrega
  solo con datos. RF-67 (§7.2): `NO CORRIÓ` = código 1, no escribió nada; primera línea `RESULTADO: `. RF-68: etapas
  encadenadas con la misma pestaña; una etapa nueva no cambia las existentes.
- Rutas de cada oferta: RF-01 (§1, `/empezar`), RF-10 (§1, `/gracias`), RF-46 (§6.4, `/escritura/empezar` con sus 4
  preguntas `rol`, `operaciones`, `mutuarias`, `plazo`), RF-49 (§6.4, `/escritura/gracias`: «al confirmar la reserva
  en `/escritura/empezar` se pasa a esta ruta, no a `/gracias`»). RF-04 (§1): las 4 preguntas del diagnóstico (rol,
  tamaño, proceso, plazo) con los valores internos de §2.1.1. RN-17 (§6.4): calificación de `escritura`.
- Spec RN-29 y §7.1 («el runner no reserva horas»): la reserva se simula con el webhook firmado (RF-78).
- Catálogos y rutas de la app (leídos, FA-48): `src/lib/lead.ts` líneas 9-12 (`ROLES`, `TAMANOS`, `PROCESOS`,
  `PLAZOS`), 24 (`OFERTAS`) y 31-34 (`ROLES_ESCRITURA`, `OPERACIONES_ESCRITURA`, `MUTUARIAS_ESCRITURA`,
  `PLAZOS_ESCRITURA`); `src/lib/embudo.ts` línea 13 (`PREGUNTAS`); `src/lib/ofertas/escritura.ts` línea 24
  (`PREGUNTAS_ESCRITURA`); `src/lib/calendly.ts` líneas 75-76 (`rutaGracias`); páginas `src/app/empezar/page.tsx`,
  `src/app/gracias/page.tsx`, `src/app/escritura/empezar/page.tsx` y `src/app/escritura/gracias/page.tsx`.
- Diseño (no normativo, manda la Spec): `docs/replica-autonoma/01-diseno-construccion.md` D9 (línea 29, «la segunda
  entra como dato»), §7.2 (línea 304: `respuestas` = «los valores internos del catálogo de la oferta») y §7.3 (línea
  321, caso `escritura-demo`).
- Pedido: `issue.md:16` («El recorrido por oferta no duplica etapas: la misma etapa lee del recorrido la oferta y usa
  sus rutas, su catálogo de respuestas y su pantalla de gracias (la oferta escritura termina en /escritura/gracias,
  RF-49)»; «Navegador y Supabase simulados; cero red»).
- Lo que la tanda B dejó a esta RF: `.fabrica/tareas/162/01-spec-RF-82.md` línea 109 («Comprobar que cada respuesta
  del recorrido esté en el catálogo de su oferta … (→ #163 · Spec RF-81 §7.3)»). Está en el SÍ.
- Skill `stack-app` (fila «Réplica autónoma»: `replica/` no importa nada de la app salvo `src/lib/firma.ts` y los
  catálogos de `src/lib/lead.ts` y `src/lib/ofertas/`). Mapa: sin ⚠ para RF-81, RF-46, RF-49 ni RN-17.
- **Premisa medida (FA-48, 2-ene-2027):**
  - `replica/casos/diagnostico-califica-agenda/kit/recorrido.json` **ya declara** `"oferta": "diagnostico"` (línea 2)
    y `replica/kit.test.mjs` C1 lo fija; la recepción decía que faltaba. Lo que falta es otra cosa: `replica/kit.mjs`
    solo exige que `oferta` exista (líneas 65-79) y acepta cualquier valor, y no mira `respuestas`.
  - Ningún `.mjs` de `replica/` que no sea prueba nombra hoy una ruta de oferta ni una oferta (Grep de
    `/empezar|/gracias|/escritura|["'](diagnostico|escritura)["']` en `replica/`: solo aparecen pruebas y los JSON del
    kit y de `ambientes.json`).
  - `correrCadena` (`replica/etapas.mjs` líneas 70-83 y 171-177) no entrega la oferta a la etapa; `correr` y
    `correrReplica` (`replica/runner.mjs` líneas 159-160) cargan el kit siempre desde `replica/casos`, sin raíz
    inyectable. `armarCadena` tiene una prueba de «exactamente las nueve claves» (`replica/runner.test.mjs` C9).
  - Importar `src/lib/lead.ts` desde `replica/` no es posible en Node: importa `zod` (paquete) y `@/content/landing`
    (alias de TypeScript, sin campo `imports` en `package.json`), y la imagen del servicio copia solo `replica/`
    (`replica/Dockerfile` línea 13). Ver S1.

## 3. Alcance
**SÍ**
- `replica/ofertas.mjs` (nuevo) exporta `OFERTAS`, congelado, con una entrada por oferta: `nombre`, `entrada`,
  `gracias`, `preguntas` (el orden de las 4) y `catalogo` (los valores internos de cada pregunta), con los valores de la
  app citados en §2. Es el único `.mjs` de `replica/` (fuera de las pruebas) que nombra una oferta o una ruta de oferta.
- `replica/ofertas.mjs` exporta `ofertaDe(nombre)` (la entrada congelada de `OFERTAS`, o `null` si el nombre no es una
  de las dos) y `revisarRespuestas(oferta, respuestas)` (lista de faltantes: vacía si todo calza).
- `cargarKit` (`replica/kit.mjs`) rechaza, nombrando el archivo, el campo y el valor recibido: una `oferta` que no sea
  `diagnostico` ni `escritura`; `respuestas` que no sea un objeto; una clave de `respuestas` que no sea una pregunta de
  la oferta; y un valor que no esté en el catálogo de esa pregunta. Como ya pasa con todo faltante del kit, el runner
  termina en `NO CORRIÓ` antes de abrir el navegador o usar la red.
- `correr` y `correrReplica` (`replica/runner.mjs`) aceptan la opción `raizCasos` (por defecto, la raíz de siempre,
  `replica/casos`) y la pasan a `cargarKit`; y entregan a `correrCadena` la oferta resuelta del kit (`oferta`), sin
  cambiar las nueve claves de `armarCadena`.
- `correrCadena` (`replica/etapas.mjs`) pone esa oferta en el contexto de cada etapa como `contexto.oferta`, igual que
  ya hace con `lead`.
- Las etapas `entrada`, `contacto` y `preguntas` (de los bloques 2 a 4 de esta tanda) toman la ruta de entrada, el
  orden de las preguntas y su catálogo solo de `contexto.oferta`: si alguna trae una tabla propia de rutas u ofertas, se
  reemplaza por `contexto.oferta`, sin cambiar nada más de la etapa.
- Pruebas: el catálogo de `replica/ofertas.mjs` se vigila contra las fuentes de la app leídas como texto (una sola
  fuente de verdad: la app), y una oferta `escritura` se recorre con un kit de datos inventados en una carpeta temporal.

**NO**
- El kit `escritura-demo` en `replica/casos/` y los demás kits de diseño §7.3 (→ #164 · Spec §7.4 RF-83;
  `docs/replica-autonoma/02-plan-construccion-tandas.md:246`, «5 los ocho kits restantes»). Aquí el kit de `escritura`
  vive solo en una carpeta temporal de la prueba; `replica/casos/vigente.json` y el primer kit no cambian.
- Abrir la pantalla de gracias de la oferta en una corrida real, después de simular la reserva (→ #164 · Spec §7.3
  RF-78; `02-plan-construccion-tandas.md:246`, «1 etapa cita con la reserva, la reprogramación y la cancelación
  simuladas»): en la app solo se llega a gracias al confirmar la reserva (RF-08, RF-49), y el runner nunca reserva
  (RN-29). Este bloque deja la ruta en `contexto.oferta.gracias` y prueba que llega a la etapa (C7).
- La lógica propia de cada etapa: UTM y cookies (bloque 2 · RF-75 · Spec §7.3), llenar el contacto (bloque 3 · RF-76),
  responder, el progreso, Atrás y el celular (bloque 4 · RF-77). Aquí solo se cambia de dónde sale la ruta, el orden y
  el catálogo.
- Comparar los textos de la pantalla con los literales de `src/content` y releer la fila (bloque 1 · RF-70 · Spec §7.2).
  El texto de cada oferta llega por la ficha del caso, que ya cita su clave (RF-82).
- Calcular la calificación en el runner (RN-17 y RN-01 a RN-03 viven en la app): lo esperado está en la ficha.
- El enlace de Calendly por oferta (`calendly_url` de `replica/ambientes.json`, ya existe) y su uso en la agenda
  (→ #164 · Spec §7.3 RF-78).
- Exigir las 4 respuestas completas en el kit: RF-81 pide solo que cada valor esté en el catálogo (S4).
- Cambiar `replica/Dockerfile` (riesgo alto, `**/Dockerfile`), `package.json`, `factory.config.json`, `src/`,
  `supabase/`, `replica/ambientes.json`, `replica/casos/**`, la Spec o el diseño; importar un archivo de `src/`.
- Cambiar las pruebas C1 a C13 de `replica/kit.test.mjs`, las de `replica/integracion.test.mjs` o las de los bloques
  anteriores de esta tanda: solo se agregan pruebas nuevas al final.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `replica/ofertas.mjs` | crear | `OFERTAS`, `ofertaDe`, `revisarRespuestas` (§3 SÍ); sin importar nada de `src/` |
| `replica/ofertas.test.mjs` | crear | pruebas RF-81 · C1, C2, C9 y C10 con `node:test` |
| `replica/kit.mjs` | modificar | validar `oferta` y `respuestas` con `replica/ofertas.mjs` (C3, C4, C6) |
| `replica/kit.test.mjs` | modificar | agregar al final las pruebas RF-81 · C3 a C7, sin tocar C1 a C13 |
| `replica/runner.mjs` | modificar | opción `raizCasos` y `oferta` hacia `correrCadena` en `correr` y `correrReplica` (C5, C7, C8) |
| `replica/etapas.mjs` | modificar | `contexto.oferta` en `correrCadena` (C7, C8) |
| `replica/integracion.test.mjs` | modificar | agregar al final la prueba RF-81 · C8, sin tocar las existentes |
| `replica/etapas/entrada.mjs` | modificar | solo si nombra una ruta u oferta propia: leerla de `contexto.oferta` (C9, C10) |
| `replica/etapas/contacto.mjs` | modificar | solo si nombra una ruta u oferta propia (C9) |
| `replica/etapas/preguntas.mjs` | modificar | solo si nombra una ruta, oferta, orden o catálogo propios (C9) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 163`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

Todas las pruebas corren con `node --test` (Node 22, sin instalar nada), sin red (`fetchImpl` espía que cuenta y
rechaza), con pestaña simulada y con los kits de prueba en carpetas temporales (`fs.mkdtemp` bajo `os.tmpdir()`). Cada
nombre de prueba empieza con `RF-81 · Cn ·` para no chocar con los de RF-82 en `replica/kit.test.mjs`. El «kit de
escritura» de C3 a C7 es una copia del primer kit en una raíz temporal, con `recorrido.oferta = "escritura"`,
`recorrido.respuestas = { "rol": "titular", "operaciones": "6-15", "mutuarias": "si", "plazo": "este_mes" }` y
`ficha.supabase.contacto.oferta = "escritura"` (datos inventados; califica por RN-17).

**Del cambio:**
- **C1** · Dado `replica/ofertas.mjs` · Cuando la prueba importa `OFERTAS` y `ofertaDe` · Entonces las claves de
  `OFERTAS` son exactamente `diagnostico` y `escritura`; `OFERTAS.diagnostico` es igual en profundidad a
  `{ nombre: "diagnostico", entrada: "/empezar", gracias: "/gracias", preguntas: ["rol", "tamano", "proceso", "plazo"],
  catalogo: { rol: ["dueno", "gerente", "empleado", "estudiante"], tamano: ["1", "2-10", "11-50", "51-200", "200+"],
  proceso: ["atencion", "documentos", "datos", "ventas", "contenido", "otro"], plazo: ["este_mes", "1-3_meses",
  "3-6_meses", "explorando"] } }`; `OFERTAS.escritura` es igual en profundidad a `{ nombre: "escritura", entrada:
  "/escritura/empezar", gracias: "/escritura/gracias", preguntas: ["rol", "operaciones", "mutuarias", "plazo"],
  catalogo: { rol: ["titular", "abogado", "procurador", "otro"], operaciones: ["1-5", "6-15", "16-40", "41+",
  "ninguna"], mutuarias: ["si", "a_veces", "no"], plazo: ["este_mes", "1-3_meses", "explorando"] } }`;
  `Object.isFrozen` es `true` para `OFERTAS`, para cada oferta, para su `preguntas`, su `catalogo` y cada lista del
  catálogo; `ofertaDe("escritura")` devuelve `OFERTAS.escritura` (mismo objeto, `===`) y `ofertaDe("otra")`,
  `ofertaDe("")` y `ofertaDe(undefined)` devuelven `null`.
  · **Verifica:** `replica/ofertas.test.mjs` › «RF-81 · C1 · las dos ofertas traen sus rutas, preguntas y catálogo»
- **C2** · Dado los archivos de la app leídos como texto (sin importarlos) · Cuando la prueba extrae los valores entre
  comillas de `export const <NOMBRE> = [ … ] as const` · Entonces: `OFERTAS` de `src/lib/lead.ts` es igual a las claves
  de `OFERTAS` de la réplica; `ROLES`, `TAMANOS`, `PROCESOS` y `PLAZOS` de `src/lib/lead.ts` son iguales, en orden, a
  `catalogo.rol`, `.tamano`, `.proceso` y `.plazo` de `diagnostico`; `ROLES_ESCRITURA`, `OPERACIONES_ESCRITURA`,
  `MUTUARIAS_ESCRITURA` y `PLAZOS_ESCRITURA` son iguales a `catalogo.rol`, `.operaciones`, `.mutuarias` y `.plazo` de
  `escritura`; `PREGUNTAS` de `src/lib/embudo.ts` es igual a `diagnostico.preguntas` y `PREGUNTAS_ESCRITURA` de
  `src/lib/ofertas/escritura.ts` a `escritura.preguntas`; por cada `entrada` y `gracias` existe
  `src/app<ruta>/page.tsx`; y el texto de `src/lib/calendly.ts` contiene `"/escritura/gracias"` y `"/gracias"`. Si una
  de esas constantes no se encuentra en su archivo, la prueba falla nombrando la constante y el archivo.
  · **Verifica:** `replica/ofertas.test.mjs` › «RF-81 · C2 · el catálogo de la réplica es el de la app»
- **C3** · Dado una copia del primer kit en `caso-oferta` con `recorrido.oferta` = `"otra"` y, en otro intento,
  `"Escritura"` · Cuando se llama `cargarKit("caso-oferta", { raiz })` en cada intento · Entonces cada uno devuelve
  `ok: false` y una entrada de `faltantes` contiene `recorrido.json`, `oferta` y el valor entre comillas (`"otra"`,
  `"Escritura"`); y con `recorrido.oferta = "escritura"` y las respuestas del kit de escritura devuelve `ok: true`
  (gemelo).
  · **Verifica:** `replica/kit.test.mjs` › «RF-81 · C3 · una oferta que no existe se nombra»
- **C4** · Dado, en cada intento, uno de estos kits en una raíz temporal: (a) el kit de escritura con `rol: "dueno"`
  (valor del diagnóstico); (b) el primer kit (oferta `diagnostico`) con `rol: "titular"`; (c) el kit de escritura con
  `plazo: "3-6_meses"`; (d) el kit de escritura con una clave más `tamano: "11-50"`; (e) el kit de escritura con
  `respuestas: "dueno"` · Cuando se llama `cargarKit(<caso>, { raiz })` · Entonces cada uno devuelve `ok: false` y una
  entrada de `faltantes` contiene `recorrido.json` y: (a) `respuestas.rol` y `"dueno"`; (b) `respuestas.rol` y
  `"titular"`; (c) `respuestas.plazo` y `"3-6_meses"`; (d) `respuestas.tamano`; (e) `respuestas`. Ninguna entrada
  nombra `ficha.json` ni `README.md`.
  · **Verifica:** `replica/kit.test.mjs` › «RF-81 · C4 · una respuesta fuera del catálogo de la oferta se nombra»
- **C5** · Dado una raíz temporal con el kit `escritura-rol-ajeno` (kit de escritura con `respuestas.rol = "dueno"`) y
  el kit `escritura-prueba` (kit de escritura sin cambios), un `abrirNavegador` espía y un `fetchImpl` espía que
  cuentan sus llamadas y `cargarEtapa: async () => null` · Cuando se llama `correr({ argv: ["--caso",
  "escritura-rol-ajeno", "--etapa", "todo", "--ambiente", "dev"], raizCasos: raiz, abrirNavegador, fetchImpl,
  cargarEtapa })` de `replica/runner.mjs` · Entonces devuelve `resultado: "NO CORRIÓ"` y `codigo: 1`, la primera línea
  del resumen empieza con `RESULTADO: NO CORRIÓ`, el resumen contiene `respuestas.rol` y `"dueno"`, y `abrirNavegador`
  y `fetchImpl` tienen 0 llamadas; y con `--caso escritura-prueba` (gemelo) `abrirNavegador` tiene 1 llamada.
  · **Verifica:** `replica/kit.test.mjs` › «RF-81 · C5 · un rol fuera del catálogo de la oferta termina en NO CORRIÓ nombrando el valor»
- **C6** · Dado el kit de escritura en una raíz temporal (`escritura-prueba`) · Cuando se llama
  `cargarKit("escritura-prueba", { raiz })` · Entonces devuelve `ok: true`, sin `faltantes`, con
  `kit.recorrido.oferta === "escritura"` y `kit.recorrido.respuestas` igual en profundidad a las respuestas del kit de
  escritura; y `cargarKit("diagnostico-califica-agenda")` con la raíz por defecto sigue devolviendo `ok: true` (las
  respuestas del primer kit están en el catálogo del diagnóstico).
  · **Verifica:** `replica/kit.test.mjs` › «RF-81 · C6 · la oferta escritura entra como un kit de datos»
- **C7** · Dado una raíz temporal con el kit de escritura (`escritura-prueba`) y una copia sin cambios del primer kit
  (`diagnostico-prueba`); la lista `etapas = [{ nombre: "ida", cota: 1 }, { nombre: "vuelta", cota: 1 }]`; un
  `cargarEtapa` que devuelve para `ida` un módulo con el paso `abrir`, que llama
  `contexto.pestana.navegar(contexto.oferta.entrada)`, y para `vuelta` uno con el paso `cerrar`, que llama
  `contexto.pestana.navegar(contexto.oferta.gracias)` (el mismo código para las dos ofertas); y un `abrirNavegador` que
  entrega una pestaña simulada que anota cada `navegar` · Cuando se llama `correr({ argv: ["--caso", <caso>, "--etapa",
  "todo", "--ambiente", "dev"], raizCasos: raiz, etapas, cargarEtapa, abrirNavegador, fetchImpl })` una vez por caso ·
  Entonces las dos corridas terminan en `ETAPA LISTA` (código 0); con `escritura-prueba` las llamadas a `navegar` son,
  en orden, `["/escritura/empezar", "/escritura/gracias"]` y con `diagnostico-prueba`, `["/empezar", "/gracias"]`; en
  las dos etapas `contexto.oferta.nombre` es la oferta del kit y `Object.isFrozen(contexto.oferta)` es `true`; y
  `fetchImpl` tiene 0 llamadas.
  · **Verifica:** `replica/kit.test.mjs` › «RF-81 · C7 · un caso de la oferta escritura recorre /escritura/empezar y termina en /escritura/gracias»
- **C8** · Dado la corrida completa con el ambiente `dev` y la red, el CDP y el abridor simulados de
  `replica/integracion.test.mjs` (los mismos que usan sus pruebas de INT-1 para un arranque que llega a la cadena), y
  un `cargarEtapa` cuya etapa `entrada` (un paso, `abrir`) anota el `contexto.oferta` que recibe · Cuando se llama
  `correrReplica({ argv: ["--caso", "diagnostico-califica-agenda", "--etapa", "entrada", "--ambiente", "dev"], … })` ·
  Entonces la etapa corre una vez y el `contexto.oferta` anotado es el mismo objeto (`===`) que `OFERTAS.diagnostico`
  de `replica/ofertas.mjs`.
  · **Verifica:** `replica/integracion.test.mjs` › «RF-81 · C8 · la corrida completa entrega la oferta del caso a la etapa»
- **C9** · Dado el árbol de `replica/` · Cuando la prueba lee cada `.mjs` que no termina en `.test.mjs`, excepto
  `replica/ofertas.mjs` · Entonces ninguno contiene `/empezar`, `/gracias`, `/escritura`, `"diagnostico"`,
  `"escritura"`, `'diagnostico'` ni `'escritura'`; la lista revisada incluye `kit.mjs`, `runner.mjs` y `etapas.mjs` y,
  si existen, `etapas/entrada.mjs`, `etapas/contacto.mjs` y `etapas/preguntas.mjs`; y `replica/ofertas.mjs` sí contiene
  `/escritura/empezar` (gemelo).
  · **Verifica:** `replica/ofertas.test.mjs` › «RF-81 · C9 · ninguna etapa ni el runner nombran una oferta o su ruta» y
  el comando `grep -rlE --include='*.mjs' "/empezar|/gracias|/escritura|[\"'](diagnostico|escritura)[\"']" replica/ | grep -v '\.test\.mjs$' | grep -vx 'replica/ofertas\.mjs'`
  (salida vacía).
- **C10** · Dado el módulo real `replica/etapas/entrada.mjs` (bloque 2) con el contexto y la pestaña simulada que usan
  sus propias pruebas (`replica/etapas/entrada.test.mjs`), cambiando solo `contexto.oferta` · Cuando se corre su
  `correr(contexto)` una vez con `OFERTAS.escritura` y otra con `OFERTAS.diagnostico` · Entonces la primera llamada a
  `pestana.navegar` tiene `new URL(<url>, "https://ejemplo.test").pathname` igual a `/escritura/empezar` en la primera
  corrida y a `/empezar` en la segunda.
  · **Verifica:** `replica/ofertas.test.mjs` › «RF-81 · C10 · la etapa entrada abre la ruta de la oferta del contexto»

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. Este bloque no escribe en ninguna base, no llama al orquestador ni a un servicio; sus
  pruebas corren sin red, con pestaña y `fetch` simulados (RN-32) y con datos inventados. No toca la tabla `leads`, el
  espejo ni el bucket.
- **Riesgo de seguridad:** `raizCasos` solo se usa desde las pruebas y el nombre del caso sigue validándose antes de
  leer (RF-82 · C9 de la tanda B): no abre lectura fuera de la raíz. Las causas nombran valores del kit (que no tiene
  secretos), nunca una variable del ambiente.
- **Nivel esperado: medio.** Lo sube la regla `replica/**` de `riesgo.reglas_proyecto` de `factory.config.json`
  (medio, `excepto_tests: true`): `replica/ofertas.mjs`, `kit.mjs`, `runner.mjs`, `etapas.mjs` y, si cambian, las
  etapas. Los `*.test.mjs` no suben. Lo subiría a **alto** tocar `replica/Dockerfile` (`**/Dockerfile` en
  `scripts/fabrica/riesgo.mjs` línea 121) o `package.json`: los dos están en §3 NO.
- **Riesgo de choque entre bloques:** `replica/runner.mjs`, `replica/etapas.mjs` y las tres etapas los tocan también los
  bloques 1 a 4 y 6 de esta tanda. Este bloque solo suma `raizCasos`, `oferta` y `contexto.oferta`, y reemplaza en las
  etapas una tabla propia de rutas u ofertas si la hay; el contrato de nueve claves de `armarCadena` no cambia
  (`replica/runner.test.mjs` C9 sigue en verde).
- **S1** · El catálogo de la réplica es una copia vigilada de la app, no un `import` · fuente: la premisa medida en §2
  (`src/lib/lead.ts` importa `zod` y `@/content/landing`, que Node no resuelve desde `replica/`; la imagen copia solo
  `replica/`, `replica/Dockerfile` línea 13) y la skill `stack-app` (el runner no importa nada de la app salvo esos
  catálogos: lo permite, no lo obliga). C2 hace fallar el gate (`replica:check`) si la app cambia un valor, una
  pregunta o una ruta y la réplica no: la app sigue siendo la única fuente. No son textos de interfaz (innegociable 4
  de `CLAUDE.md`), son valores internos.
- **S2** · En esta tanda ninguna etapa real llega a la pantalla de gracias: en la app se pasa ahí solo al confirmar la
  reserva de Calendly (RF-08, RF-49; `src/components/funnel/Funnel.tsx` líneas 109-114) y el runner nunca reserva
  (RN-29). Este bloque deja `contexto.oferta.gracias` y C7 prueba que llega a cualquier etapa; abrir esa pantalla tras
  la reserva simulada queda para la etapa `cita` (§3 NO, → #164).
- **S3** · La oferta se resuelve una vez, desde el kit ya validado, antes de abrir el navegador · fuente: RF-82 («el
  kit se valida antes de abrir el navegador») y RF-81 («sin cambiar de programa»).
- **S4** · Un kit puede traer menos de 4 respuestas (los casos `diagnostico-bot` y `diagnostico-sin-privacidad` de
  diseño §7.3 no llegan a las preguntas) · fuente: RF-81 pide solo «un valor de respuesta que no esté en el catálogo»;
  una clave que no es pregunta de la oferta sí se rechaza (C4 d), porque su valor no está en ningún catálogo de la
  oferta.
- **S5** · Si al construir este bloque `replica/etapas/entrada.mjs` no existe (bloque 2 parcial o bloqueado), C10 no se
  puede comprobar y el bloque queda parcial en ese criterio; C9 revisa solo las etapas que existan.

## 7. Preguntas abiertas
Ninguna: la Spec (RF-81, RF-46, RF-49) y la app fijan ofertas, rutas, preguntas y catálogos.

## 8. Fuera de la Spec
Nada: todo lo que el issue pide para el recorrido por oferta (`issue.md:16`) está en RF-81.

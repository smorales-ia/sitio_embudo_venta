# Spec · bloque 2/6 · barreras (tarea 162)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-74 · C1». -->

- **Bloque:** 2/6 · **RF:** RF-74 · **Base:** no

---

<!-- 01-spec-RF-74.md -->
# Spec · tarea 162 · bloque 2 · RF-74 · Las diez barreras antes de cada escritura

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #162 (tanda B, bloque 2 de 6: «barreras»)
- **Respuestas aplicadas** (issue.md §Respuestas): «RF-74 · P1» (la lectura diaria de `production` es de RF-90, #166;
  RF-74 queda como está: B-04 rechaza toda escritura en `production`) y «RF-74 · nota» (cuenta como escritura del lead
  un `antesDeEscribir` con `desde` distinto de `supabase` o sin `desde`, en falla cerrada). También se usan «RF-67 · P2»
  (la tanda A está en `dev`) e «INT-1 · P1» (el runner en `production`, que es de INT-1). Las demás respuestas son de
  otros bloques y no cambian esta spec.

## 1. Objetivo
La réplica tiene un módulo propio, `replica/barreras.mjs`, con las diez barreras de RF-74 y una «guardia» que las
aplica antes de cada escritura del runner. Si algo falla, no se escribe: falla antes de la primera escritura del lead →
`NO CORRIÓ` (código 1); falla después → `DETENIDO` (código 3) y no se escribe nada más. En `production` el perfil es
siempre `solo_lectura`: eso está escrito en el código y ninguna configuración lo cambia (RN-28). Así nada de prueba
toca el ambiente equivocado ni la base real.

## 2. Contexto (fuentes)
- Spec RF-74 (§7.2): las diez barreras por su nombre (ambiente, origen efectivo, base correcta con fila centinela y
  `GET /api/salud` en `supabase: ok`, perfil del ambiente, marca del lead, red fuera del ambiente, sin correos,
  estado del lead, secretos del ambiente, nada se borra), que fallan cerradas. Antes del primer `POST /api/lead` →
  `NO CORRIÓ` y nada escrito; después → `DETENIDO` y ninguna escritura más. Causas en español simple y sin el valor de
  un secreto; `production` solo admite `solo_lectura`, en el código. Su criterio nombra `replica/barreras.test.mjs`
  («cada barrera con entradas válidas e inválidas», «las causas no traen secretos», «con el ambiente production,
  cualquier POST termina en NO CORRIÓ»).
- Spec RF-67 (§7.2): los resultados y sus códigos son `ETAPA LISTA` (0), `DETENIDO` (3, «ya escribió un lead y se
  cortó») y `NO CORRIÓ` (1, «no escribió nada»).
- Spec RN-28 (§7.9): nada de prueba toca `production`. Su criterio también está en `replica/barreras.test.mjs`
  («production solo admite el perfil solo_lectura», «cualquier POST en production termina en NO CORRIÓ»). Spec §7.1,
  fila «`production` es de solo lectura, sin excepción». La lectura diaria de `production` es de Spec RF-90 (§7.7), no
  de esta RF (issue.md §Respuestas RF-74 · P1).
- Spec RN-30 (§7.9): marca del runner, es decir, el email del dominio de réplica y un nombre que empieza con «Réplica».
  Su criterio está en `replica/barreras.test.mjs` («un email de otro dominio termina en NO CORRIÓ antes de abrir el
  navegador»).
- Spec RN-31 (§7.9) y RF-44: las únicas acciones fuera de pantalla son el webhook de la cita, los recordatorios y la
  cola de salida.
- Spec RNF-09 (§4): falla cerrada ante cualquier duda, con pruebas en `replica/barreras.test.mjs` y datos fijos.
  RNF-10 (§4): sin dependencias, solo Node 22. RN-32 (§7.9): las pruebas del runner usan un Supabase simulado.
- Diseño (no normativo; manda la Spec): `docs/replica-autonoma/01-diseno-construccion.md` §11.1 (B-01 a B-10 y qué
  comprueba cada una), §4.1 (atributos del perfil de `replica/ambientes.json`), §4.3 (secretos por ambiente, los
  «solo `production`»), §5.3 (la diferencia entre `NO CORRIÓ` y `DETENIDO`), §6.2 (las tres acciones fuera de
  pantalla), §11.3 (superficie de red: en el Supabase de pruebas solo se escribe en `replica_*` y en el bucket),
  §13 (una prueba unitaria por barrera y la prueba de contrato de `production`).
- Respuesta «RF-74 · nota» (issue.md §Respuestas): qué cuenta como escritura del lead para pasar de `NO CORRIÓ` a
  `DETENIDO` (S4, C4, C20). Respuesta «RF-69 · P1»: el `pedir` del navegador pasa por `antesDeEscribir` con
  `desde: "fuera_de_pantalla"` (ya cubierto por B-02 y B-07).
- Catálogo de estados: `PASOS` y `CALIFICACIONES` de `src/lib/lead.ts` (solo se leen, para los ejemplos de B-08).
- Skill `plataforma-datos`: la clave de Supabase va solo en el header `apikey`. Skill `stack-app`: `replica/` vive
  fuera de `src/`. `CLAUDE.md` innegociables 2 y 3.
- En el mapa no hay ⚠ para RF-74, RN-28, RN-30 ni RF-90.
- Premisa medida (FA-48, 1-ene-2027): `replica/` no existe en el checkout (Glob `replica/**` vacío): nada de esto está
  hecho. La tanda A está en la base (issue.md §Respuestas RF-67 · P2: PR #211, commit fbab216): `GET /api/salud`
  devuelve `{ ok, supabase, commit, configuracion }` (`src/lib/salud.ts`, `respuestaSalud`), y existen
  `src/lib/proveedores/espejo.ts` y `supabase/replica/20270101120000_replica.sql`.
- Specs hermanas: `01-spec-RF-67.md` (NO, línea 71) deja a esta RF las diez barreras, la marca del lead,
  `production = solo_lectura` y «cualquier POST en production termina en NO CORRIÓ»: están en el SÍ (C7, C8, C9).
  `01-spec-RF-69.md` (NO, línea 75) le asignaba además «que en `production` solo haya `GET /` y `GET /api/salud`»: la
  respuesta RF-74 · P1 dice que eso es de RF-90 y que esa línea de RF-69 se corrige; aquí va al NO.

## 3. Alcance
**SÍ**
- `replica/barreras.mjs` exporta `BARRERAS`: una lista congelada de diez `{ id, nombre }`, de `B-01` a `B-10`, con los
  nombres de RF-74.
- Exporta `PERFIL_PRODUCTION = "solo_lectura"`, una constante del código que no se lee de ninguna configuración.
- Exporta una función por barrera: `barreraAmbiente` (B-01), `barreraOrigen` (B-02), `barreraBase` (B-03, asíncrona),
  `barreraPerfil` (B-04), `barreraMarca` (B-05), `barreraRed` (B-06), `barreraSinCorreos` (B-07),
  `barreraEstadoLead` (B-08), `barreraSecretos` (B-09) y `barreraNadaSeBorra` (B-10). Todas reciben un mismo
  `contexto` (forma abajo) y devuelven `{ ok: true }` o `{ ok: false, barrera, nombre, causa }`. Si al contexto le
  falta un dato que la barrera necesita, la barrera falla (falla cerrada).
- Exporta `esEscrituraDelLead(escritura)`, que dice si una escritura cuenta como escritura del lead: devuelve `false`
  solo si `escritura.desde === "supabase"`; con cualquier otro `desde`, sin `desde` o sin `escritura`, devuelve `true`
  (falla cerrada; issue.md §Respuestas RF-74 · nota). La guardia la usa para decidir entre `NO CORRIÓ` y `DETENIDO`, y
  el runner y la cadena pueden reutilizarla.
- Exporta `crearGuardia({ ambiente, perfiles, env, fetchImpl })`, que devuelve `{ arrancar(lead?), antesDeEscribir(escritura) }`.
  Las dos son asíncronas y devuelven `{ ok: true }` o `{ ok: false, resultado, codigo, barrera, nombre, causa }`:
  - `arrancar` evalúa B-01, B-04, B-05 (solo en `dev`) y B-09, en ese orden, y al final B-03 (solo en `dev`).
    Una falla aquí da siempre `NO CORRIÓ`, código 1.
  - `antesDeEscribir` evalúa, con el lead de `arrancar`, las barreras que no usan la red, en orden numérico (B-01,
    B-02, B-04 a B-10; B-05 solo en `dev`), y al final B-03 (solo en `dev`).
  - La primera falla queda fija. Toda llamada posterior devuelve esa misma falla sin volver a evaluar.
  - La guardia se queda con una copia del perfil del ambiente al crearse. Cambiar después `perfiles` o
    `env.REPLICA_DIRECCION` no cambia la dirección que usa. `env` sí se vuelve a leer en cada llamada para B-09.
  - Si la falla llega después de un `antesDeEscribir` que terminó en `{ ok: true }` y cuya escritura cumple
    `esEscrituraDelLead`, el resultado es `DETENIDO`, código 3. Si no hubo ninguno así, es `NO CORRIÓ`, código 1. Una
    escritura autorizada con `desde: "supabase"` (la memoria de la réplica) no cuenta. Una llamada rechazada tampoco
    cuenta: la escritura no se hizo.
- La forma del contexto, fijada aquí para que la pruebe el probador:
  - `ambiente` (texto).
  - `perfiles`: una lista de entradas `{ nombre, direccion, perfil, marca, centinela: { email } }` (diseño §4.1).
  - `env`: un objeto de variables.
  - `lead?`: `{ email, nombre }`.
  - `fetchImpl?`.
  - `escritura?`: `{ metodo, url, desde: "pantalla" | "fuera_de_pantalla" | "supabase", urlPagina?, etapa?: { nombre, primera, acepta }, estadoLead? }`.
    En `acepta`, una lista de `null` (el lead no existe) o `{ paso_embudo, calificacion? }`. `estadoLead` es `null`
    o `{ paso_embudo, calificacion }`.
- Qué comprueba cada barrera (diseño §11.1 con los datos de la Spec):
  - **B-01:** `ambiente` es `dev` o `production`, hay una sola entrada de `perfiles` con ese `nombre`, y su
    `direccion` es un origen `https://` exacto, sin ruta ni barra final.
  - **B-02:** el origen de `urlPagina` (en `pantalla`) o de `url` (en `fuera_de_pantalla`) es exactamente la
    `direccion` del perfil. No se aplica a `supabase`. Sin `escritura`, sin `desde` o con un `desde` que no es uno de
    los tres, falla (falla cerrada).
  - **B-03:** `GET <direccion>/api/salud` responde 200 con `supabase: "ok"`, y
    `GET <SUPABASE_URL>/rest/v1/leads?select=id&email=eq.<centinela codificado>&limit=1`, con `apikey`, devuelve una
    fila. Si la salud falla, no consulta `leads`.
  - **B-04:** en `production` el perfil efectivo es siempre `PERFIL_PRODUCTION`. Un `perfil` distinto en la entrada
    falla, y toda `escritura` falla. En `dev` el perfil es `escribe` o `solo_lectura`, y con `solo_lectura` toda
    `escritura` falla.
  - **B-05:** en el email, el dominio (sin distinguir mayúsculas) es igual a `marca`, y el nombre empieza con el
    literal «Réplica».
  - **B-06:** Meta (`connect.facebook.net`, `facebook.com` y sus subdominios) falla siempre. Un `POST` a
    `calendly.com` o a sus subdominios falla siempre. Una escritura (método distinto de `GET`, `HEAD` y `OPTIONS`)
    fuera del origen de la app falla, salvo en el origen de `SUPABASE_URL` con ruta `/rest/v1/replica_…` o
    `/storage/v1/object/replica/…`.
  - **B-07:** `brevo.com` y sus subdominios fallan siempre. Hacia la app, `pantalla` solo admite `POST /api/lead`, y
    `fuera_de_pantalla` solo `POST /api/calendly`, `POST /api/recordatorios/enviado`, `POST /api/salidas/pendientes` y
    `POST /api/salidas/hecha`.
  - **B-08:** si `etapa.primera` es verdadero, `estadoLead` calza con una entrada de `acepta`. Si falta `etapa`, o si
    `acepta` viene vacío, falla. No se aplica a `supabase`.
  - **B-09:** en `dev` están, sin venir vacías, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `N8N_HMAC_SECRET` y
    `CALENDLY_WEBHOOK_SECRET`. En cualquier ambiente, el `env` no trae `HUBSPOT_TOKEN`, `BREVO_API_KEY`,
    `CONVERSION_HMAC_SECRET` ni ninguna variable que empiece con `META_`. Se vuelve a evaluar en cada llamada.
  - **B-10:** el método `DELETE` (con cualquier uso de mayúsculas) falla siempre.
- Las barreras solo leen: la única red que usan es B-03, con dos `GET` sin cuerpo.
- Toda `causa` es un texto en español no vacío. No trae el valor de ninguna variable de `env` ni el mensaje de una
  excepción, pero sí puede nombrar una variable (por ejemplo `N8N_HMAC_SECRET`) o una etapa.
- `replica/barreras.mjs` solo importa módulos `node:` (RNF-10) y nada de `src/`.
- `replica/barreras.test.mjs` usa `node:test` y `node:assert/strict`, con datos inventados y un `fetchImpl`
  simulado. Nunca usa la red.

**NO**
- Llamar a la guardia desde `replica/runner.mjs` y desde las etapas (que `arrancar` corra antes de abrir el
  navegador y cada etapa pida `antesDeEscribir`), y que la marca «ya escribió» del runner use `esEscrituraDelLead`,
  quedan para el bloque de integración (→ #162 bloque 6 · INT-1 · Spec §7.2). Imprimir el resultado y salir con su
  código queda para el runner (→ #162 bloque 1 · RF-67 · Spec §7.2). Que la cadena cuente sus avisos con la misma regla
  es de RF-68 (→ #162 bloque 1 · RF-68 · Spec §7.2; issue.md §Respuestas RF-74 · nota: «RF-68 S1 se ajusta a RF-74
  S4»). Este bloque no toca `replica/runner.mjs` ni `replica/etapas.mjs`.
- Que con `--ambiente production` el runner termine en `NO CORRIÓ` sin abrir el navegador ni usar la red
  (→ #162 bloque 6 · INT-1 · Spec RN-28 §7.9; issue.md §Respuestas INT-1 · P1). Aquí `arrancar` en `production` con
  `solo_lectura` y sin secretos de `production` da `{ ok: true }` (C8), y toda escritura ahí falla en B-04.
- La lectura diaria de `production` (`GET /` y `GET /api/salud` una vez al día) y su verificación (→ #166 · RF-90 ·
  Spec §7.7; issue.md §Respuestas RF-74 · P1: «La lectura diaria de production es de RF-90 (tanda F, #166), no de esta
  tanda»). B-04 rechaza toda escritura en `production` y eso basta para RF-74.
- Interceptar las peticiones que hace la propia página en el navegador (el filtro de red a 375 px, el Pixel
  «intentado») (→ #162 bloque 3 · RF-69 · Spec §7.2). B-06 solo juzga la escritura que se le describe.
- El limpiador de secretos de la consola, el resumen, las filas y las imágenes (→ #162 bloque 4 · RF-73 · Spec §7.2).
- Crear `replica/ambientes.json` con las direcciones y las marcas reales (→ #162 bloque 5 · RF-82 · Spec §7.4 y
  diseño §4.1). Aquí los perfiles se reciben como dato.
- La reanudación por el estado del lead, es decir, qué estados acepta cada etapa y leer el lead con `--email`
  (→ #163 · RF-71 · Spec §7.2; el cuerpo del issue #163 la pide: «reanudación por estado», en
  `docs/replica-autonoma/02-plan-construccion-tandas.md:231`). Aquí B-08 recibe `acepta` y `estadoLead` como dato.
- La limpieza programada, única excepción a B-10, que corre aparte del runner (→ #165 · RF-85 · Spec §7.5; el cuerpo
  del issue #165 la pide: «limpieza programada a 30 días», en `docs/replica-autonoma/02-plan-construccion-tandas.md:261`).
- Tocar `src/`, `factory.config.json`, el `package.json` de la raíz, `replica/package.json` o la Spec. No entra
  ninguna dependencia. No se escriben textos en `src/content/`: las causas son salida del runner, no de la interfaz.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `replica/barreras.mjs` | crear | `BARRERAS`, `PERFIL_PRODUCTION`, las diez funciones `barrera*`, `esEscrituraDelLead` y `crearGuardia` |
| `replica/barreras.test.mjs` | crear | casos C1..C20 con `node:test`, datos inventados y `fetchImpl` simulado |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 162`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Datos fijos de las pruebas** (inventados, se usan en todos los Cn; cada prueba trabaja sobre una copia):
- `DEV`: `{ nombre: "dev", direccion: "https://app-dev.ejemplo.test", perfil: "escribe", marca: "replica.ejemplo.test", centinela: { email: "centinela@replica.ejemplo.test" } }`.
- `PRD`: `{ nombre: "production", direccion: "https://app.ejemplo.test", perfil: "solo_lectura", marca: "replica.ejemplo.test", centinela: { email: "centinela@replica.ejemplo.test" } }`.
- `PERFILES = [DEV, PRD]`.
- `ENV_DEV`: `{ SUPABASE_URL: "https://pruebas.ejemplo.test", SUPABASE_SECRET_KEY: "valor-ficticio-supabase", N8N_HMAC_SECRET: "valor-ficticio-hmac", CALENDLY_WEBHOOK_SECRET: "valor-ficticio-calendly" }`.
- `LEAD`: `{ email: "replica-001@replica.ejemplo.test", nombre: "Réplica Prueba" }`.
- `fetchOk`: responde a `…/api/salud` con 200 y `{ ok: true, supabase: "ok", commit: "0b078a2" }`, y a `…/rest/v1/leads?…`
  con 200 y `[{ "id": "00000000-0000-0000-0000-000000000001" }]`.
- `ESCRIBE_LEAD`: `{ metodo: "POST", url: "https://app-dev.ejemplo.test/api/lead", desde: "pantalla", urlPagina: "https://app-dev.ejemplo.test/empezar", etapa: { nombre: "contacto", primera: true, acepta: [null] }, estadoLead: null }`.
- `ESCRIBE_CORRIDA`: `{ metodo: "POST", url: "https://pruebas.ejemplo.test/rest/v1/replica_corridas", desde: "supabase" }`.
- `BORRA_CORRIDA`: `{ metodo: "DELETE", url: "https://pruebas.ejemplo.test/rest/v1/replica_corridas?id=eq.1", desde: "supabase" }`.

Las pruebas se corren con `node --test replica/barreras.test.mjs` (vitest solo incluye `src/**/*.test.ts`). Entran al
gate con `pnpm replica:check`, del bloque 5.

**Del cambio:**
- **C1** · Dado el módulo `replica/barreras.mjs` · Cuando se importan `BARRERAS` y `PERFIL_PRODUCTION` · Entonces
  `BARRERAS.map(b => b.id)` es `["B-01", …, "B-10"]` y `BARRERAS.map(b => b.nombre)` es exactamente
  `["ambiente", "origen efectivo", "base correcta", "perfil del ambiente", "marca del lead", "red fuera del ambiente", "sin correos", "estado del lead", "secretos del ambiente", "nada se borra"]`.
  Además, `Object.isFrozen(BARRERAS)` es `true` y `PERFIL_PRODUCTION === "solo_lectura"`.
  · **Verifica:** `replica/barreras.test.mjs` › «C1 · las diez barreras con su nombre»
- **C2** · Dado `{ ambiente, perfiles: PERFILES }` · Cuando se llama `barreraAmbiente` · Entonces `ambiente: "dev"` y
  `ambiente: "production"` dan `{ ok: true }`. Cada uno de estos casos da `ok: false` con `barrera: "B-01"`:
  - `ambiente` igual a `"staging"`, `""` o `"Dev"`;
  - `perfiles: [PRD]` con `ambiente: "dev"`;
  - `perfiles: [DEV, DEV, PRD]`;
  - `DEV.direccion` igual a `"http://app-dev.ejemplo.test"`, `"https://app-dev.ejemplo.test/"` o `"https://app-dev.ejemplo.test/empezar"`.
  · **Verifica:** `replica/barreras.test.mjs` › «C2 · ambiente válido e inválido»
- **C3** · Dada una guardia `crearGuardia({ ambiente: "dev", perfiles, env, fetchImpl: fetchOk })`, con copias de
  `PERFILES` y `ENV_DEV`, y un `arrancar(LEAD)` que terminó en `ok: true` · Cuando después se pone
  `perfiles[0].direccion = "https://otro.ejemplo.test"` y `env.REPLICA_DIRECCION = "https://otro.ejemplo.test"`, y se
  llama `antesDeEscribir` primero con `ESCRIBE_LEAD` y luego con la misma escritura cambiada a
  `url: "https://otro.ejemplo.test/api/lead"` y `urlPagina: "https://otro.ejemplo.test/empezar"` · Entonces la primera
  da `{ ok: true }` y la segunda da `ok: false`, `barrera: "B-02"` y `resultado: "DETENIDO"`: la dirección es la del
  perfil al crear la guardia y ninguna opción la cambia.
  · **Verifica:** `replica/barreras.test.mjs` › «C3 · la dirección no cambia en tiempo de ejecución»
- **C4** · Dado el contexto de `dev` · Cuando se llama `barreraOrigen` · Entonces dan `{ ok: true }`:
  - `ESCRIBE_LEAD` con `urlPagina: "https://app-dev.ejemplo.test/empezar?utm_source=instagram"`;
  - una escritura `fuera_de_pantalla` a `https://app-dev.ejemplo.test/api/calendly`;
  - `ESCRIBE_CORRIDA`.

  Cada uno de estos casos da `ok: false` con `barrera: "B-02"`:
  - en `pantalla`, `urlPagina` igual a `"http://app-dev.ejemplo.test/empezar"`, `"https://app-dev.ejemplo.test.otro.test/empezar"`,
    `"https://app-dev.ejemplo.test:8443/empezar"` o `"about:blank"`, o sin `urlPagina`;
  - en `fuera_de_pantalla`, `url: "https://otro.ejemplo.test/api/calendly"`;
  - `ESCRIBE_LEAD` sin la propiedad `desde`, y `ESCRIBE_LEAD` con `desde: "consola"`;
  - un contexto sin `escritura`.
  · **Respuesta:** issue.md §Respuestas RF-74 · nota (sin `desde`, falla cerrada)
  · **Verifica:** `replica/barreras.test.mjs` › «C4 · origen efectivo válido e inválido»
- **C5** · Dado el contexto de `dev` con `fetchOk` · Cuando se llama `await barreraBase(contexto)` · Entonces devuelve
  `{ ok: true }` y `fetchImpl` se llamó exactamente 2 veces, las dos con método `GET` y sin cuerpo:
  - la 1.ª a `https://app-dev.ejemplo.test/api/salud`;
  - la 2.ª a una URL que empieza con `https://pruebas.ejemplo.test/rest/v1/leads?`, contiene
    `email=eq.centinela%40replica.ejemplo.test` y lleva el header `apikey` igual a `valor-ficticio-supabase`.
  · **Verifica:** `replica/barreras.test.mjs` › «C5 · base correcta con salud ok y centinela»
- **C6** · Dado el contexto de `dev` · Cuando se llama `barreraBase` con cada uno de estos `fetchImpl`:
  - (a) la salud responde 503 con `{ ok: false, supabase: "error" }`;
  - (b) la salud responde 200 con `{ ok: true, supabase: "sin_configurar" }`;
  - (c) la salud responde 200 con un cuerpo que no es JSON;
  - (d) la consulta de `leads` responde 200 con `[]`;
  - (e) la consulta de `leads` responde 401;
  - (f) `fetchImpl` rechaza con `new Error("connect ECONNREFUSED valor-ficticio-supabase")`;

  y además (g) con un `env` sin `SUPABASE_URL` · Entonces los siete casos dan `ok: false` con `barrera: "B-03"`. En
  (a), (b) y (c), `fetchImpl` se llamó una sola vez (a la salud). En (g) no se llamó. En ningún caso
  `JSON.stringify(falla)` contiene `ECONNREFUSED` ni `valor-ficticio-supabase`.
  · **Verifica:** `replica/barreras.test.mjs` › «C6 · base dudosa falla cerrada»
- **C7** · Dado `barreraPerfil` · Cuando se llama con cada caso · Entonces dan `{ ok: true }`:
  - `dev` con `perfil: "escribe"` y con `ESCRIBE_LEAD`;
  - `dev` con `perfil: "solo_lectura"` y sin `escritura`;
  - `production` con `PRD` sin `escritura`.

  Dan `ok: false` con `barrera: "B-04"`:
  - `dev` con `perfil: "solo_lectura"` y una `escritura`;
  - `dev` con `perfil: "lectura"`, con o sin `escritura`;
  - `production` con `PRD` y una escritura `POST` a `https://app.ejemplo.test/api/lead`.
  · **Verifica:** `replica/barreras.test.mjs` › «C7 · perfil del ambiente»
- **C8** · Dado `PERFILES` con `PRD.perfil` cambiado a `"escribe"` y un `env` con `REPLICA_PERFIL: "escribe"` · Cuando
  se llama `crearGuardia({ ambiente: "production", … }).arrancar()` · Entonces devuelve
  `{ ok: false, resultado: "NO CORRIÓ", codigo: 1, barrera: "B-04", … }` sin llamar a `fetchImpl`. Con `PRD` en
  `solo_lectura` y `env: {}`, `arrancar()` da `{ ok: true }`. Después, en guardias nuevas de ese mismo `production`,
  `antesDeEscribir` con `POST /api/lead`, `POST /api/calendly` y `POST /api/salidas/hecha`, y con un `PATCH`, todos a
  `https://app.ejemplo.test` y con `urlPagina` en ese origen, devuelven cada uno `resultado: "NO CORRIÓ"`,
  `codigo: 1` y `barrera: "B-04"`, y en ninguno se llamó a `fetchImpl`.
  · **Respuesta:** issue.md §Respuestas RF-74 · P1 (B-04 rechaza toda escritura en `production`)
  · **Verifica:** `replica/barreras.test.mjs` › «C8 · con el ambiente production, cualquier POST termina en NO CORRIÓ»
  y «C8 · production solo admite el perfil solo_lectura»
- **C9** · Dado el contexto de `dev` · Cuando se llama `barreraMarca` · Entonces `LEAD` y
  `{ email: "Replica-001@REPLICA.EJEMPLO.TEST", nombre: "Réplica Prueba" }` dan `{ ok: true }`. Cada uno de estos
  casos da `ok: false` con `barrera: "B-05"`:
  - email `"persona@otro.ejemplo.test"`, `"x@sub.replica.ejemplo.test"`, `"x@replica.ejemplo.test.otro.test"` o
    `"@replica.ejemplo.test"`;
  - nombre `"Replica Prueba"` (sin tilde), `"réplica prueba"` o `"Prueba Réplica"`, o sin nombre;
  - un contexto sin `lead`.

  Además, `crearGuardia({ ambiente: "dev", perfiles: PERFILES, env: ENV_DEV, fetchImpl }).arrancar({ email: "persona@otro.ejemplo.test", nombre: "Réplica Prueba" })`
  devuelve `resultado: "NO CORRIÓ"`, `codigo: 1` y `barrera: "B-05"` sin llamar a `fetchImpl`.
  · **Verifica:** `replica/barreras.test.mjs` › «C9 · un email de otro dominio termina en NO CORRIÓ antes de abrir el navegador»
- **C10** · Dado el contexto de `dev` · Cuando se llama `barreraRed` · Entonces dan `{ ok: true }`:
  - `POST https://app-dev.ejemplo.test/api/lead`;
  - `GET https://calendly.com/iapro/diagnostico`;
  - `ESCRIBE_CORRIDA`;
  - en `supabase`, `POST https://pruebas.ejemplo.test/storage/v1/object/replica/corrida-1/01-entrada.png`.

  Cada uno de estos casos da `ok: false` con `barrera: "B-06"`:
  - `POST https://otro.ejemplo.test/x`;
  - `GET https://connect.facebook.net/es_LA/fbevents.js`;
  - `POST https://www.facebook.com/tr`;
  - `POST https://calendly.com/api/booking`;
  - `POST https://api.calendly.com/scheduled_events`;
  - en `supabase`, `POST https://pruebas.ejemplo.test/rest/v1/leads`;
  - en `supabase`, `PATCH https://pruebas.ejemplo.test/rest/v1/salidas?id=eq.1`.
  · **Verifica:** `replica/barreras.test.mjs` › «C10 · red fuera del ambiente»
- **C11** · Dado el contexto de `dev` · Cuando se llama `barreraSinCorreos` · Entonces dan `{ ok: true }`:
  - `ESCRIBE_LEAD`;
  - en `fuera_de_pantalla`, un `POST` a `/api/calendly`, `/api/recordatorios/enviado`, `/api/salidas/pendientes` y
    `/api/salidas/hecha` de `https://app-dev.ejemplo.test`.

  Cada uno de estos casos da `ok: false` con `barrera: "B-07"`:
  - en `fuera_de_pantalla`, un `POST` a `/api/lead`, `/api/email/baja`, `/api/cita/asistencia` o `/api/conversion`;
  - en `pantalla`, un `POST` a `/api/calendly`;
  - en `fuera_de_pantalla`, un `POST https://api.brevo.com/v3/smtp/email`.
  · **Verifica:** `replica/barreras.test.mjs` › «C11 · sin correos ni rutas no declaradas»
- **C12** · Dado `barreraEstadoLead` · Cuando se llama con cada caso · Entonces dan `{ ok: true }`:
  - `etapa: { nombre: "contacto", primera: true, acepta: [null] }` con `estadoLead: null`;
  - `etapa: { nombre: "cita", primera: true, acepta: [{ paso_embudo: "agenda", calificacion: "califica" }] }` con
    `estadoLead: { paso_embudo: "agenda", calificacion: "califica" }`;
  - la misma etapa `cita` con `primera: false` y `estadoLead: { paso_embudo: "agendado", calificacion: "califica" }`;
  - `ESCRIBE_CORRIDA` (sin `etapa`).

  Cada uno de estos casos da `ok: false` con `barrera: "B-08"`:
  - la etapa `contacto` con `estadoLead: { paso_embudo: "contacto", calificacion: "pendiente" }`;
  - la etapa `cita` con `{ paso_embudo: "preguntas", calificacion: "no_es_para_ti" }` o con
    `{ paso_embudo: "agenda", calificacion: "pendiente" }`;
  - una escritura `pantalla` sin `etapa`;
  - `acepta: []`.

  La `causa` de la falla de la etapa `cita` contiene `cita`.
  · **Verifica:** `replica/barreras.test.mjs` › «C12 · estado del lead que la etapa acepta»
- **C13** · Dado `barreraSecretos` · Cuando se llama con cada caso · Entonces dan `{ ok: true }`: `dev` con `ENV_DEV`,
  y `production` con `env: {}`. Cada uno de estos casos da `ok: false` con `barrera: "B-09"`:
  - `dev` sin `N8N_HMAC_SECRET`, con la `causa` que contiene `N8N_HMAC_SECRET`;
  - `dev` con `CALENDLY_WEBHOOK_SECRET: "   "`;
  - `ENV_DEV` más `HUBSPOT_TOKEN: "valor-ficticio-hubspot"`, más `HUBSPOT_TOKEN: ""`, más `BREVO_API_KEY: "valor-ficticio-brevo"`,
    más `CONVERSION_HMAC_SECRET: "valor-ficticio-conversion"` o más `META_PAGE_TOKEN: "valor-ficticio-meta"`;
  - `production` con `HUBSPOT_TOKEN: "valor-ficticio-hubspot"`.

  Además, en una guardia de `dev` con `arrancar(LEAD)` en `ok: true`, agregar después al mismo objeto `env`
  `HUBSPOT_TOKEN: "valor-ficticio-hubspot"` hace que el siguiente `antesDeEscribir(ESCRIBE_LEAD)` devuelva
  `resultado: "NO CORRIÓ"`, `codigo: 1` y `barrera: "B-09"`.
  · **Verifica:** `replica/barreras.test.mjs` › «C13 · secretos del ambiente, incluido uno que aparece después del arranque»
- **C14** · Dado `barreraNadaSeBorra` · Cuando se llama · Entonces `POST https://app-dev.ejemplo.test/api/lead` da
  `{ ok: true }`. Dan `ok: false` con `barrera: "B-10"`: `DELETE https://app-dev.ejemplo.test/api/lead`, `BORRA_CORRIDA`
  con `metodo: "delete"` (en minúsculas), y `DELETE` a
  `https://pruebas.ejemplo.test/storage/v1/object/replica/corrida-1/01-entrada.png`.
  · **Verifica:** `replica/barreras.test.mjs` › «C14 · nada se borra»
- **C15** · Dada una guardia de `dev` con `fetchOk` y `arrancar(LEAD)` en `ok: true` · Cuando la primera
  `antesDeEscribir` es `ESCRIBE_LEAD` con `urlPagina: "https://otro.ejemplo.test/empezar"`, y después se llama
  `antesDeEscribir(ESCRIBE_LEAD)` válida · Entonces las dos devuelven
  `{ ok: false, resultado: "NO CORRIÓ", codigo: 1, barrera: "B-02", … }`: la falla queda fija y no se autoriza
  ninguna escritura. Lo mismo pasa si la primera llamada es `antesDeEscribir()` sin argumento: las dos dan
  `resultado: "NO CORRIÓ"`, `codigo: 1` y `barrera: "B-02"`. Además, toda llamada registrada en `fetchImpl` es `GET`.
  · **Respuesta:** issue.md §Respuestas RF-74 · nota (una llamada rechazada no escribió: sigue `NO CORRIÓ`)
  · **Verifica:** `replica/barreras.test.mjs` › «C15 · una barrera que falla antes del primer POST deja NO CORRIÓ»
- **C16** · Dada una guardia de `dev` con `fetchOk`, `arrancar(LEAD)` en `ok: true` y `antesDeEscribir(ESCRIBE_LEAD)`
  en `{ ok: true }` · Cuando se llama `antesDeEscribir(BORRA_CORRIDA)`, y después una escritura válida
  `fuera_de_pantalla` de `POST https://app-dev.ejemplo.test/api/calendly` (con `urlPagina` en ese origen y `etapa`
  válida) · Entonces las dos devuelven `{ ok: false, resultado: "DETENIDO", codigo: 3, barrera: "B-10", … }`. En otra
  guardia igual, cuya única escritura autorizada antes de la falla fue `ESCRIBE_CORRIDA`, la misma
  `antesDeEscribir(BORRA_CORRIDA)` da `resultado: "NO CORRIÓ"`, `codigo: 1` y `barrera: "B-10"`. Y en una tercera,
  cuya única escritura autorizada fue esa `fuera_de_pantalla` a `/api/calendly`, da `resultado: "DETENIDO"` y `codigo: 3`.
  · **Respuesta:** issue.md §Respuestas RF-74 · nota (`desde: "supabase"` no cuenta; cualquier otro `desde` sí)
  · **Verifica:** `replica/barreras.test.mjs` › «C16 · después de escribir el lead, DETENIDO y ninguna escritura más»
- **C17** · Dada una guardia de `dev`, con `arrancar(LEAD)` y `antesDeEscribir(ESCRIBE_LEAD)` en `ok: true` y un
  `fetchImpl` que responde como `fetchOk` salvo la tercera llamada a `…/api/salud`, que responde 503 con
  `{ ok: false, supabase: "error" }` · Cuando se llama otra vez `antesDeEscribir(ESCRIBE_LEAD)` · Entonces devuelve
  `resultado: "DETENIDO"`, `codigo: 3` y `barrera: "B-03"`. En total, `fetchImpl` se llamó 5 veces (2 en `arrancar`,
  2 en la primera `antesDeEscribir` y 1, la salud, en la que falla): B-03 se evalúa antes de cada escritura.
  · **Verifica:** `replica/barreras.test.mjs` › «C17 · la base se comprueba antes de cada escritura»
- **C18** · Dado un caso que falla por cada barrera (C2, C4, C6 (f), C7, C9, C10, C11, C12, C13 con
  `HUBSPOT_TOKEN: "valor-ficticio-hubspot"` y C14), con `ENV_DEV` en el contexto · Cuando se toma la falla de cada uno ·
  Entonces `causa` es un texto no vacío, y `JSON.stringify(falla)` no contiene `valor-ficticio-supabase`,
  `valor-ficticio-hmac`, `valor-ficticio-calendly` ni `valor-ficticio-hubspot`. La `causa` tampoco contiene
  `Error`, `undefined`, `[object` ni `    at `, y `nombre` es el de su barrera en `BARRERAS`.
  · **Verifica:** `replica/barreras.test.mjs` › «C18 · las causas no traen secretos»
- **C19** · Dado el archivo `replica/barreras.mjs` · Cuando la prueba lee su texto con `node:fs` y toma cada
  especificador de `import` o `require` · Entonces todos empiezan con `node:`, y ninguno contiene `src/` ni `@/`.
  · **Verifica:** `replica/barreras.test.mjs` › «C19 · barreras.mjs solo usa módulos de Node»
- **C20** · Dado `esEscrituraDelLead` · Cuando se llama con cada caso · Entonces devuelve `true` con `ESCRIBE_LEAD`,
  con `{ metodo: "POST", url: "https://app-dev.ejemplo.test/api/calendly", desde: "fuera_de_pantalla" }`, con
  `ESCRIBE_LEAD` sin la propiedad `desde`, con `ESCRIBE_LEAD` con `desde: "consola"`, con `{}` y con `undefined`; y
  devuelve `false` solo con `ESCRIBE_CORRIDA`, con `BORRA_CORRIDA` y con
  `{ metodo: "POST", url: "https://pruebas.ejemplo.test/storage/v1/object/replica/corrida-1/01-entrada.png", desde: "supabase" }`.
  · **Respuesta:** issue.md §Respuestas RF-74 · nota («Cuenta como escritura del lead solo un `antesDeEscribir` con
  `desde` distinto de `supabase` o sin `desde` (falla cerrada)»)
  · **Verifica:** `replica/barreras.test.mjs` › «C20 · qué cuenta como escritura del lead»

## 6. Riesgos y supuestos
- **Riesgo de datos:** el bloque no escribe en ninguna base ni en el orquestador. Las barreras solo leen: dos `GET`
  de B-03, a la app de `dev` y al Supabase de pruebas. En las pruebas, `fetchImpl` va simulado y no hay red
  (`CLAUDE.md` innegociable 3, RN-32). Lo grave sería una barrera que deje pasar una escritura en `production` o fuera
  de `dev`. Lo cubren C7, C8, C10, C15 y C16. En `production` la guardia no llama a la red (C8).
- **Riesgo de seguridad:** una causa que copie un valor de `env` o el mensaje de una excepción (C6, C18). La clave del
  Supabase de pruebas va solo en el header `apikey`, nunca en la URL (skill `plataforma-datos`, C5). En la URL de
  B-03 va el email de la fila centinela: es una dirección inventada del dominio de réplica, no de una persona (S7).
- **Riesgo de choque entre bloques:** la forma de `perfiles` y los nombres de las variables (S1, S2) los tienen que
  respetar el bloque 5 (`replica/ambientes.json`) y el bloque 6 (INT-1), que conecta la guardia al runner. Si el
  bloque 5 elige otra forma, INT-1 la tiene que unir sin reescribir las barreras. La regla de qué cuenta como
  escritura del lead (`esEscrituraDelLead`, S4) la tienen que usar igual RF-68 (los avisos de la cadena) e INT-1 (la
  marca «ya escribió»), según la respuesta RF-74 · nota; hoy `01-spec-INT-1.md` (SÍ, marca «ya escribió») la escribe
  como «`desde` `pantalla` o `fuera_de_pantalla`», que deja fuera la escritura sin `desde`: se ajusta en su reescritura.
- **Nivel esperado de este bloque: bajo.** Son dos archivos nuevos en `replica/` y hoy `riesgo.reglas_proyecto` no
  tiene regla para `replica/**`. Lo subiría a **medio** la regla `replica/**` (medio, `excepto_tests: true`) que agrega
  el bloque 5, o pasar de `frenos.limite_lineas_riesgo` (400 líneas de código; la prueba no cuenta). La tanda entera
  sale **alta** por `factory.config.json` y el `package.json` de la raíz (bloques 1 y 5), no por este bloque.
- **Carril:** `sin-ui`. Es código sin pantalla ni capa de servidor (skill `stack-app`).
- **S1** · `perfiles` es una lista de entradas `{ nombre, direccion, perfil, marca, centinela: { email } }`, y la
  guardia elige la del `ambiente` por `nombre` · fuente: diseño §4.1 (atributos `nombre`, `direccion`, `perfil`,
  `centinela`, `marca`). Los demás atributos (`topes`, `freno`, `calendly_url`, `correos`) no se leen aquí.
- **S2** · En el servicio `replica`, las variables del Supabase de pruebas se llaman `SUPABASE_URL` y
  `SUPABASE_SECRET_KEY`, como en la app, y las firmas usan `N8N_HMAC_SECRET` y `CALENDLY_WEBHOOK_SECRET` · fuente:
  diseño §4.3 (los mismos secretos en el sitio y en `replica` de `dev`) y Spec RNF-02 (nombres).
- **S3** · B-09 mira los **nombres** de las variables solo de `production` (`HUBSPOT_TOKEN`, `BREVO_API_KEY`,
  `CONVERSION_HMAC_SECRET` y `META_*`). Basta que la variable exista, aunque venga vacía · fuente: diseño §11.1 B-09
  («si alguno coincide con el nombre de uno de `production`») y §4.3, fila 4.
- **S4** · `DETENIDO` cuenta solo las escrituras del lead que la guardia autorizó en esta corrida: un
  `antesDeEscribir` en `{ ok: true }` cuya escritura no es `desde: "supabase"` (`esEscrituraDelLead`). Sin `desde`, o con
  un `desde` desconocido, cuenta (falla cerrada), aunque hoy B-02 rechaza esa escritura y por eso nunca llega a
  autorizarse. La memoria de la réplica (`replica_*` y el bucket, `desde: "supabase"`) no cuenta. Una llamada rechazada
  no cuenta, porque no se escribió · fuente: issue.md §Respuestas RF-74 · nota; RF-74 («una barrera que falla antes del
  primer `POST /api/lead` deja `NO CORRIÓ` y nada escrito»); RF-67 («`DETENIDO` … ya escribió un lead»); diseño §5.3.
  Una reanudación con `--email` que falla antes de su primera escritura da `NO CORRIÓ` aquí; el runner decide el
  resultado final de una corrida que retoma (INT-1, RF-68).
- **S5** · B-03 se evalúa en `arrancar` y antes de cada escritura, y no se evalúa en `production`: el runner no tiene
  ningún secreto de `production` ni escribe ahí · fuente: RF-74 («antes de cada escritura»), diseño §4.3 fila 4 y D12.
- **S6** · La lista cerrada de B-07 es el `POST /api/lead` de la pantalla más las cuatro escrituras de las acciones
  fuera de pantalla (`GET /api/recordatorios/pendientes` es lectura) · fuente: diseño §6.2 («Nada más sale de la
  pantalla») y RN-31. `POST /api/cita/asistencia` (paso H-18 del diseño §10.1) queda fuera por falla cerrada: una
  tanda que lo necesite lo agrega a esta lista. El `pedir` del navegador de las tandas C y D pasa por aquí con
  `desde: "fuera_de_pantalla"` (issue.md §Respuestas RF-69 · P1).
- **S7** · B-03 busca la fila centinela con un filtro en la URL de PostgREST, que no admite el filtro de lectura en el
  cuerpo, y con la clave en `apikey` · fuente: skill `plataforma-datos` (acceso por PostgREST con `fetch`; el email en
  el cuerpo es la regla del upsert) y diseño §4.1 (el centinela es un email de prueba).
- **S8** · En el Supabase de pruebas solo se escribe en rutas `/rest/v1/replica_…` y `/storage/v1/object/replica/…`
  · fuente: diseño §11.3 («solo `replica_*` y el bucket»), RF-68 (bucket `replica`) y RF-72 (`replica_corridas`).
- **S9** · «Empieza con "Réplica"» es literal: con tilde, con R mayúscula, con el texto normalizado a NFC · fuente:
  RN-30 y diseño §11.1 B-05.
- **S10** · Los datos de prueba usan el dominio inventado `replica.ejemplo.test`. El dominio real de la marca es
  `replica.invalid` (issue.md §Respuestas RF-82 · P1) y llega por `perfiles[].marca` desde `replica/ambientes.json`
  (bloque 5): B-05 no lo escribe en el código.

## 7. Preguntas abiertas
Ninguna. La P1 de la versión anterior (las lecturas de `production`) quedó respondida: es de RF-90 (#166), y B-04
rechaza toda escritura en `production` (issue.md §Respuestas RF-74 · P1).

## 8. Fuera de la Spec
- «Empieza cuando la tanda A esté en dev» (issue): es una condición de arranque, no un requisito. Está confirmada
  (issue.md §Respuestas RF-67 · P2) y medida en el checkout (§2, «Premisa medida»).

# Spec · bloque 5/6 · kit, ambientes y replica:check en el gate (tarea 162)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-82 · C1». -->

- **Bloque:** 5/6 · **RF:** RF-82 · **Base:** no

---

<!-- 01-spec-RF-82.md -->
# Spec · tarea 162 · bloque 5 · RF-82 · kit del caso, ambientes y `replica:check` en el gate

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #162 (tanda B, bloque 5 de 6)
- **Rehecha con las respuestas del issue** (`issue.md` §Respuestas, RF-82 · P1 y P2; además RF-67 · P2, RF-68 · P2 y
  RF-69 · P2, que tocan a este bloque).

## 1. Objetivo
El runner de la réplica lee el caso a recorrer desde una carpeta de datos (`replica/casos/<caso>/kit/`) y lo valida
antes de abrir el navegador: si falta un archivo o un campo, termina en `NO CORRIÓ` y lo nombra. Se deja el primer kit
(`diagnostico-califica-agenda`, con un celular ficticio para que llegue a la agenda), el caso vigente, el perfil de los
dos ambientes y el paso `replica:check` del gate, para que las pruebas de `replica/` corran en cada PR. Un caso nuevo se
agrega solo con datos.

## 2. Contexto (fuentes)
- Spec RF-82 (§7.4): kit en `replica/casos/<caso>/kit/` con `ficha.json` (lo que debe verse y quedar guardado, con la
  clave de `src/content` de cada texto, la columna de la migración de cada dato, la propiedad de §2.1.1 de cada campo
  del espejo, los eventos del Pixel, el recordatorio que toca y el segmento, distinguiendo `null` de cadena vacía),
  `recorrido.json` (oferta, contacto, UTM, decisión de cookies, respuestas, cita, horas de prueba y campo trampa) y
  `README.md` (pistas y lista cerrada de diferencias esperadas); `replica/casos/vigente.json` declara el caso de la
  corrida automática; el kit se valida antes de abrir el navegador y lo que falte se nombra. Criterio: cinco casos de
  `replica/kit.test.mjs` («sin ficha termina en NO CORRIÓ nombrando el archivo», «sin la decisión de cookies nombra el
  campo», «`null` no es lo mismo que vacío», «un kit nuevo completo se recorre sin ningún cambio de código», «un caso
  vigente sin kit no lanza la corrida y lo dice en el motivo»).
- Spec RF-67 (§7.2): los tres resultados y sus códigos (`ETAPA LISTA` 0, `DETENIDO` 3, `NO CORRIÓ` 1) y la primera
  línea del resumen `RESULTADO: `. RF-68: los nombres de las seis etapas (`entrada`, `contacto`, `preguntas`, `cita`,
  `recordatorios`, `correos`).
- Spec RN-34 (§7.9): «cada texto de la ficha cita su clave de `src/content` (RF-82)». RN-35: la lista de diferencias
  esperadas es cerrada y vive en el README del kit. RN-30: marca del runner (email del dominio de réplica, sin buzón).
  RN-28 y §7.1 («`production` es de solo lectura, sin excepción»).
- Spec RF-24 (§1.2): quien califica deja su celular antes de ver la agenda. Validación del celular en la app:
  `telefonoSchema` de `src/lib/lead.ts` (línea 61; normaliza y exige `^\+\d{8,15}$`, línea 64).
- Spec RNF-09 (§4): ante cualquier duda, el runner no escribe. RNF-10: sin dependencias, solo Node 22.
- Valores de la ficha del primer kit: RF-76 (tras `contacto`: `paso_embudo = contacto`, `calificacion = pendiente`,
  `consentimiento_marketing` igual al caso; en el espejo `iapro_paso_embudo = contacto` y `lifecyclestage = lead`),
  RF-77 («califica llega a la agenda con `calificacion = califica`»), RF-19 (§2.3: `PageView`, `Lead`, `Schedule`),
  RF-18 (el Pixel solo con cookies aceptadas), RF-79 («a 23 horas reservada hace 4 toca el de 24h con su asunto», «a 30
  minutos toca el de 1h»), RF-80 y RF-62 («sin la casilla de marketing … el segmento queda en ninguna»).
- **Respuestas del responsable** (`issue.md` §Respuestas):
  - RF-82 · P1: el dominio de réplica es `replica.invalid` y la fila centinela usa el email propuesto en la pregunta
    (`centinela@replica.invalid`; el filtro de datos del issue lo muestra como `[EMAIL]`). Nunca tiene buzón, el
    validador de email de la app lo acepta y en `dev` no llega ni a HubSpot ni a Brevo.
  - RF-82 · P2: esta tanda agrega `contacto.celular` ficticio al primer kit, porque la app lo exige para ver la agenda
    (RF-24); la tanda C lo usa en la etapa `preguntas`. El valor concreto de la respuesta quedó filtrado como
    `[TELÉFONO]`: esta spec fija un valor inventado y obvio, `+56900000000`.
  - RF-67 · P2: la tanda A está en `dev` desde el 1-ene (PR #211, commit `fbab216`).
  - RF-68 · P2: RF-81 es de #163 (manda el plan); `replica/etapas/` no se crea en esta tanda.
  - RF-69 · P2: RF-67 deja `correr({ argv, abrirNavegador, fetchImpl, reloj, cargarEtapa })`.
  - INT-1 · P2: el email de cada corrida es `<caso>-<AAAAMMDD>-<HHMM>@<marca>`; `marca` sale de `ambientes.json` (C13).
- Diseño (no normativo; manda la Spec): `docs/replica-autonoma/01-diseno-construccion.md` §4 y §4.1 (atributos de
  `ambientes.json`), §4.3 (la URL y la clave del Supabase de pruebas son secretos del hosting), §7.1 (campos de la
  ficha), §7.2 (campos del recorrido), §7.3 y D8 (caso vigente inicial `diagnostico-califica-agenda`), §9.4 (la lista
  cerrada de diferencias esperadas), §13 (el lector de kit se prueba en el gate, paso `replica:check`) y §16.3 (kit
  mínimo y `recorrido.json` mínimo). `docs/replica-autonoma/02-plan-construccion-tandas.md` §4 Tanda B y línea 41
  (el módulo del lector se llama `replica/kit.mjs`).
- Pedido: `issue.md:16` (orden 5 «lector y validador de kit, ambientes.json y el primer kit» y 6 «pnpm replica:check y
  su paso en gate.completo») e `issue.md:17` («factory.config.json … agregar el paso replica:check a gate.completo y
  las reglas de riesgo de replica/** (medio, excepto_tests: true); validar con node scripts/fabrica/config.mjs
  validar»). La recepción pone todo esto en el bloque 5 (`00-recepcion.md` §Bloques).
- `docs/brain/infra-y-cuentas.md` §1: dirección de `dev` (`https://sitioembudoventa-dev.up.railway.app`) y de
  `production` (`iapro.cl`). `src/config/publico.ts`: `calendlyUrl` y `calendlyUrlEscritura`.
- En el mapa no hay ⚠ para RF-24, RF-82, RN-34 ni RN-35. No hay `CLAUDE.md` en `replica/` ni RO del tema
  (`contexto.md`). **Premisa medida** (FA-48, 1-ene-2027): `replica/` no existe (Glob `replica/**` vacío);
  `factory.config.json` tiene hoy 15 reglas en `riesgo.reglas_proyecto` y `gate.completo` sin `replica:check`; el
  `package.json` de la raíz no tiene `replica:check`.
- Bloques vecinos: el bloque 1 (RF-67, RF-68) crea `replica/runner.mjs` con `correr(...)`, `replica/package.json` y
  `replica/Dockerfile`; el bloque 2 (RF-74) las barreras y deja `ambientes.json` a este bloque (`01-spec-RF-74.md`
  línea 121, «→ #162 bloque 5 · RF-82»); RF-69 deja a este bloque leer el origen desde `ambientes.json`
  (`01-spec-RF-69.md` línea 78); INT-1 une el orden argumentos → `cargarKit` → guardia (`01-spec-INT-1.md` línea 56) y
  usa `kit.recorrido.contacto.nombre` (línea 61).

## 3. Alcance
**SÍ**
- `replica/kit.mjs` exporta `cargarKit(caso, { raiz })` (raíz por defecto: `replica/casos`, resuelta junto al módulo)
  que lee los tres archivos del kit y devuelve `{ ok: true, kit: { ficha, recorrido, readme } }` o
  `{ ok: false, faltantes: [...] }`, con una entrada por cada archivo o campo que falta o no sirve, cada una con la ruta
  del archivo relativa a la raíz y, si aplica, el campo.
- Valida el nombre del caso antes de leer nada: solo minúsculas, dígitos y guiones (`^[a-z0-9]+(-[a-z0-9]+)*$`); otro
  valor da `ok: false` nombrando el valor, sin leer fuera de la raíz.
- Valida `recorrido.json`: los ocho campos `oferta`, `contacto`, `utm`, `cookies`, `respuestas`, `cita`,
  `recordatorios` y `bot` presentes y distintos de `null`; `cookies` vale `aceptar` o `rechazar`; `bot` es booleano.
- Valida `ficha.json`: las seis secciones `pantallas` (lista no vacía), `supabase`, `hubspot`, `pixel`,
  `recordatorios` y `correos` presentes; las claves de `supabase` y de `hubspot` son nombres de etapa de RF-68; cada
  texto y cada botón de `pantallas[].textos` y `pantallas[].botones` trae `clave`, un texto que empieza con
  `src/content/`.
- Valida `README.md`: existe y trae los encabezados `## Pistas` y `## Diferencias esperadas`.
- La lectura conserva `null` y `""` tal cual vienen en el JSON: ninguno se normaliza al otro y ninguno cuenta como
  faltante dentro de `supabase` ni de `hubspot`.
- `replica/kit.mjs` exporta `leerVigente({ raiz })`: lee `vigente.json` y devuelve `{ ok: true, caso }` si el caso
  declarado tiene un kit que `cargarKit` acepta, o `{ ok: false, motivo }` con el archivo o el caso que falta.
- `replica/runner.mjs` llama a `cargarKit` con el `--caso` recibido, después de leer los argumentos y antes de abrir el
  navegador o llamar a la red; si da `ok: false`, termina en `NO CORRIÓ` (código 1) con los faltantes en la causa.
- El primer kit `replica/casos/diagnostico-califica-agenda/kit/` (ficha, recorrido y README), con
  `contacto.celular` ficticio `+56900000000` en el recorrido (Respuesta RF-82 · P2), y `replica/casos/vigente.json` con
  ese caso.
- `replica/ambientes.json` con los perfiles `dev` y `production` (diseño §4.1), con la marca `replica.invalid` y la
  fila centinela `centinela@replica.invalid` (Respuesta RF-82 · P1), sin ningún secreto ni la dirección del Supabase de
  pruebas.
- Script `replica:check` en el `package.json` de la raíz, que corre con `node --test` todas las pruebas
  `replica/**/*.test.mjs`, sin dependencias nuevas.
- `factory.config.json`: `replica:check` entra en `gate.completo` justo después de `test`, y `riesgo.reglas_proyecto`
  suma una regla `replica/**` de nivel `medio` con `excepto_tests: true`.

**NO**
- Exigir `contacto.celular` en el validador del kit o usarlo para llenar el paso del celular en la pantalla (→ #163 ·
  Spec §7.3 RF-77; lo pide con palabras la respuesta del responsable: `issue.md:31`, «La tanda C lo usa en la etapa
  preguntas»). RF-82 no lo nombra en la lista del recorrido; aquí solo viaja en el primer kit. `#163` aún no tiene spec.
- Comprobar que cada respuesta del recorrido esté en el catálogo de su oferta (`src/lib/lead.ts`,
  `src/lib/ofertas/`) e importar esos catálogos desde `replica/` (→ #163 · Spec RF-81 §7.3; `issue.md:23`, Respuesta
  RF-68 · P2 «RF-81 es de #163», y el plan `docs/replica-autonoma/02-plan-construccion-tandas.md:230`, «Requisitos: …
  RF-81»).
- Comparar los textos de la pantalla con los literales de `src/content` o la fila releída con la ficha (→ #163 · Spec
  RF-70 §7.2, `02-plan-construccion-tandas.md:230`) y la comparación por controles con excepciones del kit (→ #165 ·
  Spec RF-86 §7.6, `02-plan-construccion-tandas.md:260`).
- Los ocho kits restantes de diseño §7.3 (→ #164 · Spec RF-83 §7.4; `02-plan-construccion-tandas.md:246`, «5 los ocho
  kits restantes») y la vía por fixture `src/lib/replica/via-fixture.test.ts` con `pnpm replica:referencia` (→ #164 ·
  Spec RF-83).
- Que el decisor use `leerVigente` para decidir si corre (→ #165 · Spec RF-84 §7.5; `issue.md:20`, Respuesta RF-67 ·
  P1, y `02-plan-construccion-tandas.md:260`). Aquí solo existe la función y su prueba.
- Las barreras que leen `ambientes.json` (B-01, B-03, B-04, B-05, B-09) y la guardia: las construye el bloque 2 de esta
  tanda (RF-74 · Spec §7.2) y las engancha INT-1. Este bloque no cambia `replica/barreras.mjs` ni sus pruebas.
- Armar el email de la corrida `<caso>-<AAAAMMDD>-<HHMM>@<marca>` (INT-1 de esta tanda, `issue.md:33`): aquí solo se
  deja `marca` en `ambientes.json`.
- Crear `replica/runner.mjs`, `replica/package.json` o `replica/Dockerfile` (bloque 1, RF-67). Aquí solo se agrega la
  llamada a `cargarKit` en el runner.
- Comprobar la marca del lead (nombre «Réplica…», dominio de réplica) dentro del validador del kit: es la barrera B-05
  del bloque 2 (RF-74, RN-30).
- Crear la fila centinela en el Supabase de pruebas: es un paso de la última tanda
  (`docs/replica-autonoma/04-sesiones-y-ultima-tanda.md`, paso 5), fuera del repo.
- Cambiar `gate.liviano`, `gate.entorno`, otra clave de `factory.config.json` o cualquiera de las 15 reglas que ya
  existen; tocar `vitest.config.mts`, `tsconfig.json` o `eslint.config.mjs`.
- Crear `replica/casos/<caso>/replica/comparacion.md` (lo deja la comparación, → #165 · RF-86).
- Cambiar `src/`, `supabase/`, `docs/replica-autonoma/`, `docs/brain/` o la Spec (`docs/_md/`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `replica/kit.mjs` | crear | `cargarKit` y `leerVigente` (§3 SÍ), sin dependencias: solo `node:fs`, `node:path` y `node:url` |
| `replica/kit.test.mjs` | crear | pruebas de C1 a C13 con `node:test` y `node:assert/strict`, con carpetas temporales para los kits de prueba |
| `replica/runner.mjs` | modificar | lo crea el bloque 1 (RF-67): llamar a `cargarKit` antes de abrir el navegador y terminar en `NO CORRIÓ` con los faltantes |
| `replica/casos/diagnostico-califica-agenda/kit/ficha.json` | crear | ficha del primer caso (C11, C12) |
| `replica/casos/diagnostico-califica-agenda/kit/recorrido.json` | crear | recorrido de diseño §16.3 más `contacto.celular` (C1) |
| `replica/casos/diagnostico-califica-agenda/kit/README.md` | crear | `## Pistas` y `## Diferencias esperadas` (C12) |
| `replica/casos/vigente.json` | crear | `{ "caso": "diagnostico-califica-agenda" }` (C10) |
| `replica/ambientes.json` | crear | perfiles `dev` y `production` (C13) |
| `package.json` | modificar | script `replica:check` (C14) |
| `factory.config.json` | modificar | `replica:check` en `gate.completo` y la regla `replica/**` en `riesgo.reglas_proyecto` (C15) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 162`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

Todas las pruebas de este bloque corren con `node --test replica/kit.test.mjs` (Node 22, sin instalar nada), sin red y
con los kits de prueba en carpetas temporales (`fs.mkdtemp` bajo `os.tmpdir()`).

**Del cambio:**
- **C1** · Dado el kit `replica/casos/diagnostico-califica-agenda/kit/` del repo · Cuando se llama
  `cargarKit("diagnostico-califica-agenda")` con la raíz por defecto · Entonces devuelve `ok: true`, sin `faltantes`;
  `kit.recorrido` es igual en profundidad (`deepStrictEqual`) a
  `{ "oferta": "diagnostico", "contacto": { "nombre": "Réplica califica-agenda", "empresa": "Réplica SpA", "celular": "+56900000000", "consentimientoMarketing": false }, "utm": { "source": "ig_bio", "medium": "social" }, "cookies": "aceptar", "respuestas": { "rol": "dueno", "tamano": "11-50", "proceso": "documentos", "plazo": "este_mes" }, "cita": { "inicio_en_horas": 48, "reservada_hace_horas": 0, "cancelar": false }, "recordatorios": [{ "inicio_en_horas": 23, "reservada_hace_horas": 4 }, { "inicio_en_minutos": 30 }], "bot": false }`
  (diseño §16.3 más el celular); y `kit.recorrido.contacto.celular` cumple `/^\+\d{8,15}$/` (la forma que exige
  `telefonoSchema`, `src/lib/lead.ts` línea 64)
  · **Respuesta:** issue.md §Respuestas RF-82 · P2
  · **Verifica:** `replica/kit.test.mjs` › «C1 · el primer kit se carga completo»
- **C2** · Dado una raíz temporal con `caso-sin-ficha/kit/recorrido.json` y `caso-sin-ficha/kit/README.md` copiados del
  primer kit y sin `ficha.json` · Cuando se llama `cargarKit("caso-sin-ficha", { raiz })` · Entonces devuelve
  `ok: false`, una entrada de `faltantes` contiene el texto `caso-sin-ficha/kit/ficha.json` y ninguna nombra
  `recorrido.json` ni `README.md`.
  · **Verifica:** `replica/kit.test.mjs` › «C2 · sin ficha nombra el archivo»
- **C3** · Dado que no existe `replica/casos/caso-que-no-existe/`, un `abrirNavegador` espía que cuenta sus llamadas y
  un `fetchImpl` espía que cuenta sus llamadas y rechaza · Cuando se llama `correr({ argv: ["--caso",
  "caso-que-no-existe", "--etapa", "todo", "--ambiente", "dev"], abrirNavegador, fetchImpl })` de `replica/runner.mjs`
  (la entrada programática de RF-67) · Entonces devuelve `resultado: "NO CORRIÓ"` y `codigo: 1`, la primera línea del
  resumen empieza con `RESULTADO: NO CORRIÓ`, el resumen contiene `caso-que-no-existe/kit/ficha.json`, y
  `abrirNavegador` y `fetchImpl` tienen 0 llamadas.
  · **Respuesta:** issue.md §Respuestas RF-69 · P2 (firma de `correr`)
  · **Verifica:** `replica/kit.test.mjs` › «C3 · sin ficha termina en NO CORRIÓ nombrando el archivo»
- **C4** · Dado una raíz temporal con una copia del primer kit en `caso-recorrido` a la que se le quita, en cada
  intento, uno de los ocho campos `oferta`, `contacto`, `utm`, `cookies`, `respuestas`, `cita`, `recordatorios` y `bot`
  del `recorrido.json`, y dos intentos más con `"cookies": null` y `"cookies": "tal vez"` · Cuando se llama
  `cargarKit("caso-recorrido", { raiz })` en cada intento · Entonces cada uno devuelve `ok: false` y una entrada de
  `faltantes` contiene `recorrido.json` y el nombre del campo quitado (`cookies` en los dos últimos).
  · **Verifica:** `replica/kit.test.mjs` › «C4 · sin la decisión de cookies nombra el campo»
- **C5** · Dado una copia del primer kit en `caso-ficha` a la que se le quita, en cada intento, una de las secciones
  `pantallas`, `supabase`, `hubspot`, `pixel`, `recordatorios` y `correos` de `ficha.json`; un intento con
  `"pantallas": []`; uno con una clave `pago` dentro de `supabase`; y uno con el `README.md` sin el encabezado
  `## Diferencias esperadas` · Cuando se llama `cargarKit("caso-ficha", { raiz })` en cada intento · Entonces cada uno
  devuelve `ok: false` y una entrada de `faltantes` contiene el archivo (`ficha.json` o `README.md`) y la sección, la
  clave `pago` o el encabezado que falta.
  · **Verifica:** `replica/kit.test.mjs` › «C5 · una sección de la ficha o del README que falta se nombra»
- **C6** · Dado una copia del primer kit en `caso-clave` donde (a) el segundo texto de la primera pantalla no trae
  `clave` y (b) en otro intento su `clave` vale `landing.pasoContacto.titulo` (sin `src/content/`) · Cuando se llama
  `cargarKit("caso-clave", { raiz })` en cada intento · Entonces cada uno devuelve `ok: false` y una entrada de
  `faltantes` contiene `ficha.json` y `pantallas[0].textos[1].clave`.
  · **Verifica:** `replica/kit.test.mjs` › «C6 · un texto de la ficha sin su clave de src/content se nombra»
- **C7** · Dado una copia del primer kit en `caso-nulos` cuya ficha trae en `supabase.contacto` además
  `"telefono": null` y `"utm_campaign": ""` (con el resto del kit igual) · Cuando se llama
  `cargarKit("caso-nulos", { raiz })` · Entonces devuelve `ok: true`, `kit.ficha.supabase.contacto.telefono` es `null`
  (`strictEqual`), `kit.ficha.supabase.contacto.utm_campaign` es `""` (`strictEqual`) y `JSON.stringify(kit.ficha)`
  contiene `"telefono":null` y `"utm_campaign":""`.
  · **Verifica:** `replica/kit.test.mjs` › «C7 · null no es lo mismo que vacío»
- **C8** · Dado una raíz temporal con una copia byte a byte del primer kit bajo el nombre `caso-nuevo-prueba` ·
  Cuando se llama `cargarKit("caso-nuevo-prueba", { raiz })` · Entonces devuelve `ok: true` y su `kit` es igual en
  profundidad al de `cargarKit("diagnostico-califica-agenda")`; y ningún archivo `.mjs` de `replica/` que no sea prueba
  nombra un caso: `grep -rl --exclude-dir=.fabrica --include='*.mjs' "diagnostico-califica-agenda" replica/ | grep -v '\.test\.mjs$'`
  no imprime nada.
  · **Verifica:** `replica/kit.test.mjs` › «C8 · un kit nuevo completo se carga sin ningún cambio de código» y el
  comando `grep` de arriba (salida vacía).
- **C9** · Dado los nombres de caso `../ambientes`, `Caso Con Espacios` y `""` · Cuando se llama `cargarKit(<nombre>)`
  con cada uno · Entonces cada uno devuelve `ok: false` con una entrada de `faltantes` que nombra el valor recibido
  (`""` se nombra como «vacío») y ninguno devuelve la propiedad `kit`.
  · **Verifica:** `replica/kit.test.mjs` › «C9 · un nombre de caso inválido no lee ningún archivo»
- **C10** · Dado (a) la raíz por defecto del repo; (b) una raíz temporal con `vigente.json` = `{ "caso": "caso-sin-kit" }`
  y sin la carpeta `caso-sin-kit/`; (c) una raíz temporal sin `vigente.json` · Cuando se llama `leerVigente({ raiz })`
  en cada una (sin `raiz` en (a)) · Entonces (a) devuelve `{ ok: true, caso: "diagnostico-califica-agenda" }`; (b)
  `ok: false` con un `motivo` que contiene `caso-sin-kit` y `ficha.json`; (c) `ok: false` con un `motivo` que contiene
  `vigente.json`.
  · **Verifica:** `replica/kit.test.mjs` › «C10 · un caso vigente sin kit no lanza la corrida y lo dice en el motivo»
- **C11** · Dado la ficha del primer kit · Cuando se lee con `cargarKit("diagnostico-califica-agenda")` · Entonces:
  `supabase.contacto` trae `paso_embudo: "contacto"`, `calificacion: "pendiente"` y `consentimiento_marketing: false`
  (RF-76); `supabase.preguntas.calificacion` es `"califica"` (RF-77); `hubspot.contacto` trae
  `iapro_paso_embudo: "contacto"` y `lifecyclestage: "lead"` (RF-76); `pixel` trae los eventos `PageView`, `Lead` y
  `Schedule`, cada uno con `intentado: true` (RF-18, RF-19; cookies `aceptar`); `recordatorios` trae
  `{ inicio_en_horas: 23, reservada_hace_horas: 4, tipo: "24h" }` y `{ inicio_en_minutos: 30, tipo: "1h" }`, cada uno
  con un `asunto_clave` que empieza con `src/content/recordatorios.ts#` (RF-79); y `correos` es
  `{ segmento: "ninguna", en_cola: false }` (RF-62, RF-80).
  · **Verifica:** `replica/kit.test.mjs` › «C11 · la ficha del primer kit trae los valores que fija la Spec»
- **C12** · Dado el primer kit · Cuando la prueba recorre su ficha y su README · Entonces (a) cada `clave` y cada
  `asunto_clave` tiene la forma `src/content/<archivo>.ts#<ruta>`, ese archivo existe y el primer tramo de `<ruta>`
  (antes del primer `.`) aparece como `export const <nombre>` o `export function <nombre>` en él; (b) cada columna
  usada como clave dentro de `supabase.<etapa>` aparece como palabra en algún archivo de `supabase/migrations/*.sql`;
  (c) cada propiedad usada como clave dentro de `hubspot.<etapa>` aparece en el archivo de la Spec
  (`docs/_md/Embudo_iapro_Especificacion_v*.md`); (d) la sección `## Diferencias esperadas` del README contiene
  `guardadoEnHubSpot`, `hubspot_intento_en`, `Calendly`, `intentados`, `TBD-08` y `D10`, y no contiene `TBD-21` (la
  fila de `/escritura` de diseño §9.4 no aplica a la oferta `diagnostico`); (e) la sección `## Pistas` trae al menos
  una línea que empieza con `- `.
  · **Verifica:** `replica/kit.test.mjs` › «C12 · cada dato del primer kit cita su fuente»
- **C13** · Dado `replica/ambientes.json` · Cuando la prueba lo lee con `JSON.parse` · Entonces sus claves de primer
  nivel son exactamente `dev` y `production`; `dev` trae `nombre: "dev"`, `direccion:
  "https://sitioembudoventa-dev.up.railway.app"`, `perfil: "escribe"`, `centinela: { email: "centinela@replica.invalid",
  supabase: "ok" }`, `marca: "replica.invalid"`, `topes: { corridas_por_dia: 6 }`, `freno: "REPLICA_PAUSA"`,
  `calendly_url` con `diagnostico` y `escritura` iguales a `calendlyUrl` y `calendlyUrlEscritura` de
  `src/config/publico.ts` (leídos como texto del archivo, sin importarlo), y `correos: false`; `production` trae
  `nombre: "production"`, `direccion: "https://iapro.cl"` y `perfil: "solo_lectura"`; y el texto del archivo no
  contiene `supabase.co`, `sb_secret_`, `sb_publishable_` ni ninguna clave cuyo nombre termine en `_TOKEN`, `_SECRET` o
  `_KEY`.
  · **Respuesta:** issue.md §Respuestas RF-82 · P1 (dominio y centinela)
  · **Verifica:** `replica/kit.test.mjs` › «C13 · ambientes.json trae los dos perfiles y ningún secreto»
- **C14** · Dado el cambio aplicado · Cuando se corre `pnpm replica:check` en la raíz · Entonces termina con código 0,
  su salida incluye los nombres «C1 · el primer kit se carga completo» y «C13 · ambientes.json trae los dos perfiles y
  ningún secreto» y la cuenta de fallos es 0; y el script de `package.json` empieza con `node --test` y no llama a
  `vitest` ni a `pnpm install`.
  · **Verifica:** `pnpm replica:check` (código 0) y `node -e "const s=require('./package.json').scripts['replica:check']; process.exit(/^node --test /.test(s) && !/vitest|install/.test(s) ? 0 : 1)"` (código 0).
- **C15** · Dado el cambio aplicado · Cuando se corre `node scripts/fabrica/config.mjs validar` y
  `node scripts/fabrica/config.mjs ver --clave gate.completo` · Entonces el primero termina con código 0 y el segundo
  imprime `["typecheck","lint","test","replica:check","test:hooks","brain:check","spec:check","build"]` (en ese orden,
  con o sin espacios); `gate.liviano` sigue siendo `["test:hooks","brain:check","spec:check"]`; y
  `riesgo.reglas_proyecto` tiene 16 reglas: las 15 de hoy sin cambios y una más con `nivel: "medio"`,
  `patron: "replica/**"`, `excepto_tests: true` y un `motivo` no vacío.
  · **Verifica:** los dos comandos de arriba, `node scripts/fabrica/config.mjs ver --clave riesgo.reglas_proyecto` y
  `git diff origin/dev...HEAD -- factory.config.json ':(exclude).fabrica'` (solo líneas agregadas en `gate.completo`
  y en `riesgo.reglas_proyecto`, ninguna borrada).

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. Este bloque no escribe en ninguna base, no llama al orquestador ni a un servicio y sus
  pruebas corren sin red (RN-32: navegador y `fetch` simulados en C3). Lo delicado es `ambientes.json`: si alguien
  pusiera ahí la URL o la clave del Supabase de pruebas, quedarían en el repo (diseño §4.3); C13 lo vigila. El celular
  del kit es inventado (`+56900000000`) y solo llegará al proyecto de pruebas de `dev` cuando la tanda C construya la
  etapa que lo usa; nunca a `production` (RN-28).
- **Riesgo de seguridad:** el nombre del caso llega por la línea de comandos y arma una ruta de archivo; C9 impide leer
  fuera de `replica/casos` (RF-67 también rechaza ese nombre antes, en la lectura de argumentos).
- **Nivel esperado: alto.** Lo suben `factory.config.json` y `package.json` (contrato de riesgo, `referencia.md`; los
  aprueba `<responsable>`). El resto de `replica/**` queda medio por la regla nueva de C15 (los `*.test.mjs` no, por
  `excepto_tests`). `replica/Dockerfile`, del bloque 1, ya es alto por la regla `**/Dockerfile` de
  `scripts/fabrica/riesgo.mjs` (duda 3 de la recepción). Consecuencia que conviene saber: con la regla `replica/**` en
  medio, un PR que solo agregue un kit también sale medio, no bajo como dice diseño §5.1 «Fase 1».
- **Riesgo de choque entre bloques:** `replica/runner.mjs` lo crea el bloque 1 y lo tocan también otros bloques e INT-1;
  aquí solo se agrega la llamada a `cargarKit` después de los argumentos y antes de abrir el navegador, el orden que
  fija `01-spec-INT-1.md` línea 56.
- **Tanda A:** ya está en `dev` (Respuesta RF-67 · P2). Este bloque no depende de ella: no lee `replica_corridas`,
  `hubspot_espejo` ni el bucket.
- **S1** · `dev.correos` vale `false` · fuente: diseño D10 y §9.4 («la etapa de correos se omite: §2.7 todavía no
  está en dev»); en la Spec, RF-65 y RF-66 de §2.7 siguen `pendiente`. La tanda D (#164, RF-80) puede encenderla.
- **S2** · La lista cerrada de diferencias esperadas vive solo en el README, no en la ficha · fuente: RN-35 (la Spec
  manda) y RF-82 (el README la trae); diseño §7.1 pone además un campo `esperadas` en la ficha, y no se exige.
- **S3** · Forma de la ficha: `pantallas` es una lista de `{ pantalla, textos: [{ clave }], botones: [{ clave }] }`;
  `supabase` y `hubspot` van por etapa de RF-68 con la columna o la propiedad como clave; `pixel` es una lista de
  `{ evento, intentado }`; `recordatorios` es una lista de `{ …horas de prueba, tipo, asunto_clave }`; `correos` es
  `{ segmento, en_cola }` · fuente: diseño §6 (contrato de etapa: `pixel: [{ evento, intentado }]`) y §7.1. La ficha
  del primer kit trae como mínimo las etapas `contacto` y `preguntas` en `supabase` y `contacto` en `hubspot`; las de
  `cita`, `recordatorios` y `correos` las completa la tanda D cuando construya esas etapas.
- **S4** · La causa de `NO CORRIÓ` del runner incluye la ruta del archivo que falta relativa a la raíz de casos (C3) ·
  fuente: RF-82 («lo que falte se nombra») y RF-74 («toda causa en español simple y sin el valor de ningún secreto»):
  el kit no tiene secretos.
- **S5** · `replica:check` corre `node --test "replica/**/*.test.mjs"` (Node 22 acepta patrones en `--test`, igual que
  `test:hooks` del mismo `package.json`, línea 12) · fuente: RNF-10 (sin dependencias) y Spec §7.2, cuyas pruebas son
  `replica/*.test.mjs`, que `vitest.config.mts` no incluye (solo `src/**/*.test.ts`).
- **S6** · El valor del celular del primer kit es `+56900000000` · fuente: Respuesta RF-82 · P2 (pide un celular
  ficticio; su valor quedó filtrado como `[TELÉFONO]` en `issue.md`) y `telefonoSchema` (`src/lib/lead.ts` líneas 48 a
  64: `900000000` se normaliza a `+56900000000`, que cumple `^\+\d{8,15}$`). Si Sergio quiere el valor exacto que
  escribió, basta cambiar `recorrido.json` y C1.

## 7. Preguntas abiertas
Ninguna: RF-82 · P1 y P2 quedaron respondidas en el issue y aplicadas en C1, C13 y §3.

## 8. Fuera de la Spec
- La regla de riesgo `replica/**` (medio, `excepto_tests: true`) de `factory.config.json`: la Spec no la pide; la
  ordena el pedido (`issue.md:17`) y es configuración de la fábrica, no un comportamiento del producto. Entra al SÍ
  porque el pedido la trae con su forma exacta y porque `factory.config.json` se toca igual por el paso del gate
  (diseño §13).
- `contacto.celular` en el recorrido: RF-82 no lo lista entre los campos del recorrido; entra al primer kit por la
  Respuesta RF-82 · P2 y por RF-24, sin que el validador lo exija (§3 NO).

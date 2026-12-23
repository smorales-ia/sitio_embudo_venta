# Spec · bloque 1/3 · enlace con token saas (tarea 125)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-54 · C1». -->

- **Bloque:** 1/3 · **RF:** RF-54 · **Base:** no

---

<!-- 01-spec-RF-54.md -->
# Spec · tarea 125 · RF-54 · enlace de entrada al SaaS: token `l` en los correos SE y UTM propios en gracias y descarte (bloque 1 de la tanda D)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #125 · **Bloque:** 1/3 «enlace con token saas»
- **Vuelta de respuestas:** reescrita entera con la sección «Respuestas» de `issue.md` (RF-54 · P1 y P2), DF-047.

## 1. Objetivo
Todos los botones «Probar gratis» al SaaS de la oferta `escritura` usan el mismo enlace de entrada de RF-54
(`<SaaS>/crear-cuenta?origen=embudo…`). En los correos de la secuencia SE, que arma el servidor y conocen al lead, el
enlace suma el token `l=<id del lead>.<firma>` con el propósito `saas`, para que la conversión (RF-55, bloque 2)
encuentre al lead sin recibir su email por la URL. La landing, el descarte y `/escritura/gracias` siguen sin `l`; los
dos últimos pasan a `crear-cuenta?origen=embudo` con su propio `utm_content`. Ningún dato personal viaja en el enlace.

## 2. Contexto (fuentes)
- Spec §6.7 · **RF-54** (formato `<saasEscrituraUrl>/crear-cuenta?origen=embudo&l=<token>&utm_source=…&utm_medium=…&utm_campaign=…&utm_content=…`;
  token `<id del lead>.<firma>` derivado de `N8N_HMAC_SECRET` con propósito `saas`, «como RN-13»; nunca email ni nombre;
  «sin lead (visita anónima) va sin `l`»; «Lo usan la landing, el descarte, `/escritura/gracias`, los correos SE y las
  respuestas automáticas»; criterios «lleva token y UTM, nunca el email», «sin lead no lleva l», «el token se verifica
  con el propósito saas y no con el de agendar»).
- Spec §2.6 · **RN-13** (token `<id>.<firma>` con clave derivada de `N8N_HMAC_SECRET`, distinto por uso; ninguna URL
  lleva email ni nombre).
- Spec §6.6 · **RF-53** («enlaces con token (RN-13) a `/agendar`, `/email/baja` y al SaaS (RF-54)»).
- Spec §6.7 · **RN-21** («El SaaS no recibe datos personales del embudo: solo el token y los UTM»; su grep es del bloque 2).
- Spec §6.4 · **RN-17** (el descarte «todavía no es el momento» ofrece la prueba gratis) y §6.5 · **RF-49**
  (`/escritura/gracias` con el botón de prueba gratis).
- Diseño `docs/embudo-escritura/01-diseno-construccion.md` §9.1 (líneas 219–222: mismo formato; «quien llega desde una
  red sin ser lead va sin `l`»).
- **Respuestas de Sergio** (`issue.md` §Respuestas):
  - **RF-54 · P1:** el botón de `/escritura/gracias` y el del descarte van **sin `l`**, igual que una visita anónima;
    RF-55 une por email; manda la Spec RF-54 («sin lead va sin `l`») sobre el diseño §9.1.
  - **RF-54 · P2:** los dos pasan a `<SaaS>/crear-cuenta?origen=embudo&utm_*`, con el mismo mecanismo de UTM del
    proyecto; `utm_content` = `escritura-gracias` (botón de `/escritura/gracias`) y `escritura-descarte` (descarte
    «todavía no es el momento»); «el resto de los `utm_*` sigue la convención de la landing». Responde también la P2 de
    `.fabrica/tareas/74/01-spec-INT-1.md` (línea 353).
- Specs hermanas que dejan esto a RF-54: `.fabrica/tareas/escritura-c/01-spec-RF-53.md` (NO: «el parámetro `l=<token>`
  del enlace al SaaS y el propósito `saas` del token (→ Tanda D · Spec RF-54)»; S: «al llegar RF-54, el botón suma `l=`
  sin cambiar nada más») y `.fabrica/tareas/74/01-spec-RF-45.md` S3 («el enlace con token para un lead conocido lo suma
  quien construya RF-54 en ese mismo archivo»).
- Skill `stack-app` §Pantalla y servidor (secretos solo en el servidor) y skill `plataforma-automatizacion` §Reglas
  (toda URL lleva sus UTM y su `utm_content` propio; nunca un dato personal; enlaces de correo con token `<id>.<firma>`).
- Issue #125, cuerpo: «Falta solo el token `l`: agregar `"saas"` a `USOS_TOKEN` de `src/lib/email/token.ts` y firmar
  `lead.id` con ese uso, como ya se hace con `agendar` y `baja`. Nunca el email ni el nombre en la URL.»
- Sin adjuntos. Sin ⚠ del mapa en RF-54 ni RN-13.

**Medición de la premisa (FA-48, 23-dic-2026, sin cambios frente a la vuelta anterior):**
- `src/lib/enlaces-saas.ts` arma solo el caso anónimo (`enlacePruebaEscritura`, sin `l`) y lo importan piezas del
  navegador (`src/components/escritura/BotonPruebaEscritura.tsx`, `"use client"`; `src/lib/ofertas/escritura.ts`). La
  guardia `src/lib/integracion-escritura.test.ts` › «C5 · ninguna pieza del navegador importa el servidor ni lee un
  secreto» lo lista como pieza del navegador. Por eso el token no se firma ahí: se firma en el servidor y
  `enlaces-saas.ts` lo recibe ya armado.
- `src/lib/email/token.ts:11`: `USOS_TOKEN = ["agendar", "baja"]`; usa `node:crypto`.
- `src/lib/correos/secuencia-escritura.ts:428` arma el botón al SaaS a mano, sin `l` (comentario S6, línea 404), y
  `secuencia-escritura.test.ts` › «C12 · botón al SaaS sin token y caso solo confirmado» exige hoy que no haya `l=`.
- `src/lib/ofertas/escritura.ts:51`: el descarte «todavía no es el momento» va a `<saasUrl>/crear-cuenta` sin `origen`
  ni UTM (lo exige `src/lib/ofertas/escritura.test.ts` › «C8 · no es el momento lleva a la prueba gratis», línea 155).
- `src/lib/escritura-gracias.ts:37-41`: el botón de `/escritura/gracias` va a la raíz del SaaS tal cual (lo exige
  `src/lib/escritura.test.ts` › «C6 · el botón de prueba va a la URL del SaaS», línea 223); la página le pasa
  `urlSaasEscritura(process.env.NEXT_PUBLIC_SAAS_ESCRITURA_URL)` (`src/app/escritura/gracias/page.tsx:21`).
- Precedente del mecanismo de UTM: `src/lib/escritura-videos.ts:56-63` (`enlacesVideos`, RF-56) pone su propio
  `utm_content` sobre los UTM del sitio (`utmSitio`, `src/lib/sitio.ts:21`: `sitio_web` · `referral`).

## 3. Alcance
**SÍ**
- `src/lib/email/token.ts`: `USOS_TOKEN` pasa a `["agendar", "baja", "saas"]`. Un token `saas` no vale para `agendar`
  ni para `baja`, y viceversa (mismo mecanismo de RN-13, sin otro secreto).
- `src/lib/enlaces-saas.ts` exporta `enlaceEntradaSaas(entrada: { utm: Utm | null; token?: string | null }, base?: string): string`
  (`Utm` de `@/lib/lead`; `base` con el mismo valor por omisión y la misma resolución que `enlacePruebaEscritura`, vía
  `urlSaasEscritura`). Devuelve `<url del SaaS>/crear-cuenta?origen=embudo[&l=<token>][&utm_source=…&utm_medium=…&utm_campaign=…&utm_content=…]`,
  en ese orden, con solo los `utm_*` que traiga `utm`.
- `l` va solo si `token` tiene la forma `<id>.<firma>` que acepta `leerToken` (id numérico de 1 a 20 dígitos o uuid,
  punto, 16 a 32 caracteres base64url); cualquier otro valor (vacío, `null`, un email, un nombre) se omite y el enlace
  sale como el de una visita anónima.
- `enlaces-saas.ts` sigue siendo pieza del navegador: no importa `node:crypto` ni `@/lib/email/token`, no lee
  `N8N_HMAC_SECRET` ni ninguna variable que no sea `NEXT_PUBLIC_*`.
- `enlacePruebaEscritura` (botón de la landing, visita anónima) conserva su salida actual, sin `l` aunque la URL de la
  visita traiga un `l`.
- Correos SE: `armarSalidaSecuencia` arma el botón al SaaS con `enlaceEntradaSaas`, token
  `firmarToken(lead.id, "saas", secreto)` y los UTM del correo (`email` · `se` · `secuencia-se` · `se-e<n>`); el resto
  del correo no cambia. Se actualiza el comentario S6 de la línea 404.
- Descarte «todavía no es el momento»: `descarteEscritura("no_es_momento", saasUrl)` devuelve como `href`
  `<saasUrl sin «/» final>/crear-cuenta?origen=embudo&utm_source=sitio_web&utm_medium=referral&utm_content=escritura-descarte`,
  sin `l` (Respuesta RF-54 · P1 y P2). Sus textos y el descarte «no es para ti» (`/escritura/videos`) no cambian.
- `/escritura/gracias`: `armarGracias({ videoId, saasUrl })` devuelve en `prueba.href`
  `<saasUrl sin «/» final>/crear-cuenta?origen=embudo&utm_source=sitio_web&utm_medium=referral&utm_content=escritura-gracias`,
  sin `l` (Respuesta RF-54 · P1 y P2). Con `saasUrl` vacío o ausente, `prueba` sigue siendo `null`; el texto del botón,
  los pasos y el video no cambian. `escritura-gracias.ts` sigue sin leer `process.env`.
- Pruebas existentes que hoy fijan el comportamiento viejo y se actualizan (sin borrar sus otras aserciones):
  - `secuencia-escritura.test.ts` › «C12 · botón al SaaS sin token y caso solo confirmado»: deja de exigir la ausencia
    de `l=` y de comparar la URL sin token; conserva «ningún dato personal en la URL» y el caso solo confirmado.
  - `ofertas/escritura.test.ts` › «C8 · no es el momento lleva a la prueba gratis»: el `href` esperado pasa a ser el de
    C8 de esta spec.
  - `escritura.test.ts` › «C6 · el botón de prueba va a la URL del SaaS»: el `href` esperado pasa a ser el de C9 de esta
    spec.

**NO**
- Firmar el token en el navegador o llevar `N8N_HMAC_SECRET` a un archivo que importe un componente: el secreto es solo
  del servidor (Spec RNF-02; skill `stack-app`). Un secreto expuesto es bloqueante.
- Dar `l` a la landing, al descarte o a `/escritura/gracias`, o hacer que `POST /api/lead` devuelva un token: Sergio lo
  descartó (Respuesta RF-54 · P1: abriría una fuga, cualquiera que mandara un email ajeno recibiría el token de ese lead).
- Llevar los UTM de la visita al descarte o a `/escritura/gracias` (pasarlos por `Funnel.tsx` o leer `searchParams` en
  la página): ver §6 S8. `src/components/funnel/**`, `src/components/escritura/**` y `src/app/escritura/**` no se
  tocan; el comentario de `src/app/escritura/gracias/page.tsx:16` («tal cual hasta RF-54») queda como está y lo puede
  corregir INT-1 o una tarea de pantalla.
- `POST /api/conversion`, leer el token `saas` del lado del embudo, `CONVERSION_HMAC_SECRET`, la tolerancia de 5 min en
  `src/lib/firma.ts` y el grep de RN-21 sobre `conversion.ts`: bloque 2 de esta misma tanda (`01-spec-RF-55.md`,
  `01-spec-RN-21.md`; Spec §6.7 RF-55, RN-21).
- Las respuestas automáticas en redes (Spec §6.9 RF-59): no existen (sin `src/content/social.ts`); es la tanda E, sin
  número de issue (recepción «Pedidos hermanos»). Cuando se construya usará `enlaceEntradaSaas`.
- Cambiar la celda «Estado» de RF-54 en `docs/_md/` y regenerar `docs/brain/spec-mapa.md`: ningún bloque lo hace; queda
  como paso del responsable en INT-1 (Respuesta RN-21 · P1 e INT-1 · P1).
- Cambiar `firmarToken`/`leerToken`, `ETIQUETA_CLAVE`, el largo de la firma o la forma del id: los tokens `agendar` y
  `baja` ya enviados deben seguir valiendo.
- `src/lib/email/token.test.ts`, `src/config/publico.ts`, `src/lib/utm.ts`, `src/lib/sitio.ts`,
  `src/lib/escritura-videos.ts`, `src/content/escritura.ts`: sin cambios.
- La secuencia S1 (`src/lib/email/`, salvo `token.ts`), `src/lib/salidas.ts`, `n8n/**`, migraciones: sin cambios.
- La medición RN-20 del clic al SaaS (compara el origen de `SAAS_ESCRITURA_URL`, que no cambia): sin cambios.
- Actualizar `docs/embudo-escritura/01-diseno-construccion.md` §9.1 (todavía sugiere `l` en `/escritura/gracias`): es
  documento de producto; queda en la captura de aprendizaje para Sergio.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/email/token.ts` | modificar | `"saas"` en `USOS_TOKEN`; comentario de cabecera con los tres usos |
| `src/lib/enlaces-saas.ts` | modificar | exporta `enlaceEntradaSaas` (token ya armado, validado por forma); sin `node:crypto` ni `@/lib/email/token`; comentario de cabecera |
| `src/lib/enlaces-saas.test.ts` | crear | C1 a C4, C8 y C9 |
| `src/lib/correos/secuencia-escritura.ts` | modificar | el botón al SaaS de SE con `enlaceEntradaSaas` y `firmarToken(lead.id, "saas", secreto)`; comentario S6 |
| `src/lib/correos/secuencia-escritura.test.ts` | modificar | C5 nuevo; el caso C12 de la tanda C sin la aserción «sin `l=`» |
| `src/lib/ofertas/escritura.ts` | modificar | `href` del descarte «todavía no es el momento» con el enlace de entrada y `utm_content=escritura-descarte` |
| `src/lib/ofertas/escritura.test.ts` | modificar | el caso «C8 · no es el momento lleva a la prueba gratis» con el `href` nuevo |
| `src/lib/escritura-gracias.ts` | modificar | `prueba.href` con el enlace de entrada y `utm_content=escritura-gracias` |
| `src/lib/escritura.test.ts` | modificar | el caso «C6 · el botón de prueba va a la URL del SaaS» con el `href` nuevo |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 125`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/125/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de este bloque; en los tests, `SECRETO` es un valor inventado generado en el test,
`UUID = "11111111-1111-4111-8111-111111111111"` y el email de ejemplo `ana.prueba@ejemplo.cl`):
- **C1** · Dado `token = firmarToken(UUID, "saas", SECRETO)`, `utm = { source: "email", medium: "se", campaign: "secuencia-se", content: "se-e3" }`
  y `base = "https://saas.ejemplo.cl/"` · Cuando se llama `enlaceEntradaSaas({ utm, token }, base)` · Entonces devuelve
  exactamente `https://saas.ejemplo.cl/crear-cuenta?origen=embudo&l=<token>&utm_source=email&utm_medium=se&utm_campaign=secuencia-se&utm_content=se-e3`
  (con `<token>` el valor firmado), y `new URL(...)` no tiene parámetros `email`, `nombre` ni `telefono`
  · **Verifica:** `src/lib/enlaces-saas.test.ts` › «C1 · lleva token y UTM, nunca el email»
- **C2** · Dado `utm = { source: "email", content: "se-e3" }`, `base = "https://saas.ejemplo.cl"` y, uno por uno, los
  tokens `"ana.prueba@ejemplo.cl"`, `"ana.prueba@ejemplo.cl.abcdefghijklmnop"`, `"Ana Prueba"`, `"123"` y
  `` `${UUID}.corta` `` · Cuando se llama `enlaceEntradaSaas({ utm, token }, base)` · Entonces cada resultado es
  exactamente `https://saas.ejemplo.cl/crear-cuenta?origen=embudo&utm_source=email&utm_content=se-e3` (sin `l`) y no
  contiene `@`, `%40`, `ana.prueba` ni `Ana`
  · **Verifica:** `src/lib/enlaces-saas.test.ts` › «C2 · nunca el email: un token sin forma de token no entra»
- **C3** · Dado `token` igual a `undefined`, `null` y `""` · Cuando se llama
  `enlaceEntradaSaas({ utm: { source: "sitio_web", medium: "referral", content: "escritura" }, token }, "https://juridico.iapro.cl")`
  y `enlaceEntradaSaas({ utm: null, token }, "https://juridico.iapro.cl")` · Entonces devuelven
  `https://juridico.iapro.cl/crear-cuenta?origen=embudo&utm_source=sitio_web&utm_medium=referral&utm_content=escritura`
  y `https://juridico.iapro.cl/crear-cuenta?origen=embudo`; y `enlacePruebaEscritura("?utm_source=ig&utm_content=reel-1&l=x", "https://saas.ejemplo.cl/")`
  sigue devolviendo `https://saas.ejemplo.cl/crear-cuenta?origen=embudo&utm_source=ig&utm_content=reel-1`
  · **Verifica:** `src/lib/enlaces-saas.test.ts` › «C3 · sin lead no lleva l»
- **C4** · Dado `t = firmarToken(UUID, "saas", SECRETO)` · Cuando se lee con `leerToken` · Entonces
  `leerToken(t, "saas", SECRETO) === UUID`, `leerToken(t, "agendar", SECRETO) === null`,
  `leerToken(t, "baja", SECRETO) === null`, `leerToken(firmarToken(UUID, "agendar", SECRETO), "saas", SECRETO) === null`,
  `leerToken(t, "saas", "otro-secreto-de-prueba") === null` y `USOS_TOKEN` es `["agendar", "baja", "saas"]`
  · **Verifica:** `src/lib/enlaces-saas.test.ts` › «C4 · el token se verifica con el propósito saas y no con el de agendar»
- **C5** · Dado el lead `{ id: UUID, email: "ana.prueba@ejemplo.cl", nombre: "Ana Prueba", empresa: "Estudio Prueba", operaciones_mes: "6-15" }`,
  `sitio` y `secreto = SECRETO`, y sin `NEXT_PUBLIC_SAAS_ESCRITURA_URL` · Cuando se llama
  `armarSalidaSecuencia({ lead, numero, sitio, secreto })` con `numero` 3 y con 4 · Entonces `texto` contiene, y `html`
  contiene (con `&` o `&amp;`), `https://juridico.iapro.cl/crear-cuenta?origen=embudo&l=<firmarToken(UUID, "saas", SECRETO)>&utm_source=email&utm_medium=se&utm_campaign=secuencia-se&utm_content=se-e<numero>`;
  el valor de `l` de esa URL cumple `leerToken(l, "saas", SECRETO) === UUID` y `leerToken(l, "agendar", SECRETO) === null`;
  y ninguna URL de `https://juridico.iapro.cl` del correo contiene `@`, `%40`, `ana.prueba`, `Ana%20Prueba` ni `Ana+Prueba`
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «RF-54 · C5 · el botón al SaaS de SE lleva el token saas»
- **C6** · Dado el bloque construido · Cuando se corre
  `grep -nE "node:crypto|@/lib/email/token|N8N_HMAC_SECRET|process\.env\.N8N" src/lib/enlaces-saas.ts src/lib/ofertas/escritura.ts src/lib/escritura-gracias.ts`
  · Entonces no imprime nada (código de salida 1): ningún archivo que importa el navegador firma ni lee el secreto.
  Además sigue en verde `src/lib/integracion-escritura.test.ts` › «C5 · ninguna pieza del navegador importa el servidor
  ni lee un secreto» (no se modifica). Se verifica con grep porque es una propiedad del texto de los archivos, no de su
  salida · **Verifica:** el grep de arriba (medido con la herramienta Grep sobre los tres archivos actuales: sin
  coincidencias) y `pnpm test`
- **C7** · Dado `NEXT_PUBLIC_SAAS_ESCRITURA_URL` sin valor y luego con `https://saas.ejemplo.cl` · Cuando se arman los
  botones de prueba gratis de la landing, del descarte y de `/escritura/gracias` · Entonces ninguno trae el parámetro
  `l`, `email`, `nombre` ni `telefono` y todos empiezan con la URL del SaaS
  · **Respuesta:** issue.md §Respuestas RF-54 · P1
  · **Verifica:** `src/lib/integracion-escritura.test.ts` › «C15 · los tres botones de prueba gratis usan la misma URL del SaaS sin datos personales» (existente, sin cambios, en verde)
- **C8** · Dado `saasUrl` igual a `"https://saas.ejemplo.cl"` y a `"https://saas.ejemplo.cl/"` · Cuando se llama
  `descarteEscritura("no_es_momento", saasUrl)` · Entonces su `href` es exactamente
  `https://saas.ejemplo.cl/crear-cuenta?origen=embudo&utm_source=sitio_web&utm_medium=referral&utm_content=escritura-descarte`,
  `new URL(href).searchParams.has("l")` es `false`, y `titulo`, `texto` y `boton` son los de `descarte.noEsMomento` de
  `src/content/escritura.ts`; además `descarteEscritura("no_es_para_ti", saasUrl).href` sigue siendo `/escritura/videos`
  y `flujoDe("escritura").descarte.noEsMomento.href`, sin `NEXT_PUBLIC_SAAS_ESCRITURA_URL`, es
  `https://juridico.iapro.cl/crear-cuenta?origen=embudo&utm_source=sitio_web&utm_medium=referral&utm_content=escritura-descarte`
  · **Respuesta:** issue.md §Respuestas RF-54 · P2
  · **Verifica:** `src/lib/enlaces-saas.test.ts` › «C8 · el descarte va al enlace de entrada con utm_content=escritura-descarte»
- **C9** · Dado `saasUrl` igual a `"https://saas.ejemplo.cl"` y a `"https://saas.ejemplo.cl/"`, y `videoId` igual a
  `undefined` y a `"abcdefghijk"` · Cuando se llama `armarGracias({ videoId, saasUrl })` · Entonces `prueba` es
  exactamente `{ texto: "Probar gratis 14 días mientras esperas", href: "https://saas.ejemplo.cl/crear-cuenta?origen=embudo&utm_source=sitio_web&utm_medium=referral&utm_content=escritura-gracias" }`
  y `new URL(prueba.href).searchParams.has("l")` es `false`; y con `saasUrl` igual a `undefined` y a `""`, `prueba` es
  `null` · **Respuesta:** issue.md §Respuestas RF-54 · P2
  · **Verifica:** `src/lib/enlaces-saas.test.ts` › «C9 · gracias va al enlace de entrada con utm_content=escritura-gracias»

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno irreversible en este bloque: no escribe en Supabase, ni en HubSpot, ni en la cola, ni en
  n8n. Cambia el contenido de los correos SE que salen por la cola (`salidas`, destino `correo`): tras el merge, los
  correos 3 y 4 de SE de producción llevan `l=<uuid>.<firma>` (sin datos personales). Cambia el destino de dos botones
  públicos (descarte y gracias), que siguen yendo al mismo SaaS.
- **Riesgo de seguridad:** que el constructor importe `@/lib/email/token` en `enlaces-saas.ts` (o en
  `ofertas/escritura.ts` o `escritura-gracias.ts`) para firmar ahí: metería `node:crypto` en el bundle del navegador y
  tentaría a leer `N8N_HMAC_SECRET` fuera del servidor (C6 lo impide). El token no vence (igual que los de RN-13): quien
  tenga el correo puede reusar el enlace; RF-55 lo usa solo para encontrar al lead.
- **Nivel esperado:** **bajo** por contrato (solo `src/lib/**` y tests; ninguno está en `riesgo.reglas_proyecto` de
  `factory.config.json`). El revisor-riesgo puede subirlo a **medio** por juicio si considera que cambiar un enlace de
  un correo que se envía en producción es cambiar lo que sale por la cola (skill `plataforma-automatizacion`). La tanda
  completa sale **media** por el bloque 2 (`src/app/api/conversion/route.ts`, `src/app/api/**`); `docs/_md/**` no entra
  en ningún bloque (Respuesta RN-21 · P1).
- **S1** · El token se arma en el servidor y `enlaces-saas.ts` lo recibe como dato. Fuente: Spec RF-54 («arma el
  enlace») + skill `stack-app` (secretos solo en el servidor) + `integracion-escritura.test.ts` C5 (el archivo es pieza
  del navegador).
- **S2** · Solo SE conoce al lead al armar el enlace con el secreto a mano; la landing, el descarte y
  `/escritura/gracias` van sin `l` y RF-55 une por email si la persona usa el mismo email en el SaaS. Fuente: Respuesta
  RF-54 · P1; Spec RF-54 («sin lead … va sin `l`») y RF-55 («busca el lead por token y, si no, por email»).
- **S3** · En SE el botón al SaaS aparece en los correos 3 y 4 (lo que mide hoy C12 de `secuencia-escritura.test.ts`,
  línea 381). Si el constructor ve que otro número también lo trae, C5 se aplica igual a ese número.
- **S4** · El SaaS ignora `l` hasta que su propio issue lo use (`smorales-ia/SASS`, diseño §9.3): el enlace sigue abriendo
  `/crear-cuenta`. Fuente: issue #125 («El lado del SaaS se construye en smorales-ia/SASS con su propio issue»). No se
  puede verificar desde aquí.
- **S5** · El orden de los parámetros es el de la Spec RF-54 (`origen`, `l`, `utm_source`, `utm_medium`,
  `utm_campaign`, `utm_content`); `utmToParams` ya respeta el orden de los UTM (`src/lib/utm.ts:10`).
- **S6** · El bloque 2 (RF-55) leerá el token con `leerToken(token, "saas", N8N_HMAC_SECRET)`; este bloque solo deja el
  uso `saas` disponible. Fuente: Spec RF-54 y RF-55.
- **S7** · El redactor no tiene consola: el grep de C6 se midió con la herramienta Grep sobre los tres archivos actuales
  (sin coincidencias, 23-dic-2026); lo corren el gate y el auditor después del cambio.
- **S8** · «El resto de los `utm_*` sigue la convención de la landing» (Respuesta RF-54 · P2) se lee como los UTM que
  la landing usa para los enlaces del propio sitio, `utmSitio` (`utm_source=sitio_web`, `utm_medium=referral`, sin
  `utm_campaign`; `src/lib/sitio.ts:21`), con el `utm_content` que fijó Sergio, igual que `enlacesVideos` de RF-56
  (`src/lib/escritura-videos.ts:57`) cuando la visita no trae UTM. No se arrastran los UTM de la visita: el descarte se
  arma fijo en `flujoEscritura` (`src/lib/ofertas/escritura.ts:61-64`) y `/escritura/gracias` no lee la URL, así que
  arrastrarlos exigiría tocar `Funnel.tsx` (compartido con la oferta `diagnostico`) y la página; además, quien llega a
  esos dos botones ya es lead y su origen queda en `leads.utm_*` (RF-15, skill `plataforma-datos`). Si Sergio quiere
  los UTM de la visita, es un cambio de pantalla en otra tarea.
- **S9** · `integracion-escritura.test.ts` › «C15» sigue en verde sin tocarlo: solo exige que los tres botones empiecen
  con la URL del SaaS (el descarte, con `/crear-cuenta`) y no traigan `l`, `email`, `nombre`, `telefono` ni `@`
  (líneas 783-820), y los dos `href` nuevos lo cumplen.

## 7. Preguntas abiertas
- Ninguna. Las dos de la vuelta anterior (P1 y P2) quedaron resueltas por `issue.md` §Respuestas RF-54 · P1 y P2 y
  están aplicadas en §3, C7, C8 y C9.

## 8. Fuera de la Spec
- Nada de RF-54. La nota del issue sobre corregir el «Estado» de RF-56 y RN-22 en Spec §6.8, y el de RF-54 en §6.7, no
  la hace ningún bloque: INT-1 la deja como paso del responsable (Respuestas RN-21 · P1 e INT-1 · P1).

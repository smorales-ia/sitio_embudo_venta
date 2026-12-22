# Spec · tarea 125 · RF-54 · enlace de entrada al SaaS con el token `l` (bloque 1 de la tanda D)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #125 · **Bloque:** 1/3 «enlace con token saas»

## 1. Objetivo
Cuando el embudo ya conoce al lead (hoy, solo en los correos de la secuencia SE, que arma el servidor), el botón
«Probar gratis» al SaaS lleva un token `l=<id del lead>.<firma>` firmado con el propósito `saas`, para que la
conversión (RF-55, bloque 2) encuentre al lead sin recibir su email por la URL. Quien no es lead conocido sigue yendo
sin `l`. Ningún dato personal viaja en el enlace.

## 2. Contexto (fuentes)
- Spec §6.7 · **RF-54** (formato `<saasEscrituraUrl>/crear-cuenta?origen=embudo&l=<token>&utm_source=…&utm_medium=…&utm_campaign=…&utm_content=…`;
  token `<id del lead>.<firma>` derivado de `N8N_HMAC_SECRET` con propósito `saas`, «como RN-13»; nunca email ni nombre;
  sin lead va sin `l`; criterios «lleva token y UTM, nunca el email», «sin lead no lleva l», «el token se verifica con el
  propósito saas y no con el de agendar»).
- Spec §2.6 · **RN-13** (token `<id>.<firma>` con clave derivada de `N8N_HMAC_SECRET`, distinto por uso; ninguna URL
  lleva email ni nombre).
- Spec §6.6 · **RF-53** («enlaces con token (RN-13) a `/agendar`, `/email/baja` y al SaaS (RF-54)»).
- Spec §6.7 · **RN-21** («El SaaS no recibe datos personales del embudo: solo el token y los UTM»; su grep es del bloque 2).
- Diseño `docs/embudo-escritura/01-diseno-construccion.md` §9.1 (mismo formato; «quien llega desde una red sin ser lead
  va sin `l`»).
- Specs hermanas que dejan esto a RF-54: `.fabrica/tareas/escritura-c/01-spec-RF-53.md` (NO, línea 68: «el parámetro
  `l=<token>` del enlace al SaaS y el propósito `saas` del token (→ Tanda D · Spec RF-54)»; S en línea 209: «al llegar
  RF-54, el botón suma `l=` sin cambiar nada más») y `.fabrica/tareas/74/01-spec-RF-45.md` S3 (línea 209: «el enlace con
  token para un lead conocido lo suma quien construya RF-54 en ese mismo archivo»).
- Skill `stack-app` §Pantalla y servidor (sin sesión de usuario; secretos solo en el servidor) y skill
  `plataforma-automatizacion` §Reglas (enlaces de correo con token `<id>.<firma>`, nunca un dato personal).
- Issue #125, cuerpo: «Falta solo el token `l`: agregar `"saas"` a `USOS_TOKEN` de `src/lib/email/token.ts` y firmar
  `lead.id` con ese uso, como ya se hace con `agendar` y `baja`. Nunca el email ni el nombre en la URL.»
- Sin adjuntos. Sin ⚠ del mapa en RF-54 ni RN-13.

**Medición de la premisa (FA-48, 22-dic-2026):**
- `src/lib/enlaces-saas.ts` arma solo el caso anónimo (`enlacePruebaEscritura`, sin `l`) y **lo importa un componente
  del navegador** (`src/components/escritura/BotonPruebaEscritura.tsx`, `"use client"`) y `src/lib/ofertas/escritura.ts`
  (corre en el navegador). La guardia `src/lib/integracion-escritura.test.ts` › «C5 · ninguna pieza del navegador importa
  el servidor ni lee un secreto» lo lista como pieza del navegador. Por eso el token no se firma ahí: se firma en el
  servidor y `enlaces-saas.ts` lo recibe ya armado (resuelve la primera duda de la recepción).
- `src/lib/email/token.ts`: `USOS_TOKEN = ["agendar", "baja"]`; usa `node:crypto`.
- `src/lib/correos/secuencia-escritura.ts:428` arma el botón al SaaS a mano, sin `l` (comentario S6 de la línea 404), y
  `secuencia-escritura.test.ts` › «C12 · botón al SaaS sin token y caso solo confirmado» exige hoy que no haya `l=`.
- El único lugar de la app que conoce el lead **y** tiene el secreto al armar un enlace al SaaS es la secuencia SE.
  `POST /api/lead` responde solo `{ ok: true }` (`src/app/api/lead/route.ts:22`): la landing, el descarte y
  `/escritura/gracias` no conocen el id del lead (ver §7 P1).
- Las respuestas automáticas (RF-59) no existen: no hay `src/content/social.ts` ni `src/app/api/social/`.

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
- `enlacePruebaEscritura` (visita anónima) conserva su salida actual, sin `l` aunque la URL de la visita traiga un `l`.
- Correos SE: `armarSalidaSecuencia` arma el botón al SaaS con `enlaceEntradaSaas`, token
  `firmarToken(lead.id, "saas", secreto)` y los UTM del correo (`email` · `se` · `secuencia-se` · `se-e<n>`); el resto
  del correo no cambia. Se actualiza el comentario S6 de la línea 404.
- `secuencia-escritura.test.ts`: el caso «C12 · botón al SaaS sin token y caso solo confirmado» deja de exigir la
  ausencia de `l=` y de comparar la URL sin token; conserva todo lo demás (ningún dato personal en la URL, caso solo
  confirmado). El nuevo comportamiento lo prueba C5.

**NO**
- Firmar el token en el navegador o llevar `N8N_HMAC_SECRET` a un archivo que importe un componente: el secreto es solo
  del servidor (Spec RNF-02; skill `stack-app`). Un secreto expuesto es bloqueante.
- Dar `l` a la landing, al descarte o a `/escritura/gracias`: el navegador no conoce el lead; hacerlo exige que
  `POST /api/lead` devuelva un token (ver §7 P1). Esos tres botones no cambian en este bloque.
- Cambiar el destino o los UTM del descarte («todavía no es el momento», hoy `<SaaS>/crear-cuenta`) o de
  `/escritura/gracias` (hoy la raíz del SaaS): `src/lib/ofertas/escritura.ts`, `src/lib/escritura-gracias.ts` y
  `src/app/escritura/gracias/page.tsx` no se tocan (ver §7 P2).
- `POST /api/conversion`, leer el token `saas` del lado del embudo, `CONVERSION_HMAC_SECRET`, la tolerancia de 5 min en
  `src/lib/firma.ts` y el grep de RN-21 sobre `conversion.ts`: bloque 2 de esta misma tanda (`01-spec-RF-55.md`,
  `01-spec-RN-21.md`; Spec §6.7 RF-55, RN-21).
- Las respuestas automáticas en redes (Spec §6.9 RF-59): no existen todavía (sin `src/content/social.ts`); es otra RF,
  fuera de esta tanda (recepción «Pedidos hermanos», tanda E sin número de issue). Cuando se construya usará
  `enlaceEntradaSaas`.
- Cambiar la celda «Estado» de RF-54 en `docs/_md/` y regenerar `docs/brain/spec-mapa.md`: no es de este bloque (lo
  decide la spec INT-1 de la tanda; recepción «Dudas», quinto punto).
- Cambiar `firmarToken`/`leerToken`, `ETIQUETA_CLAVE`, el largo de la firma o la forma del id: los tokens `agendar` y
  `baja` ya enviados deben seguir valiendo.
- `src/lib/email/token.test.ts`, `src/config/publico.ts`, `src/lib/utm.ts`, `src/lib/sitio.ts`: sin cambios.
- La secuencia S1 (`src/lib/email/`, salvo `token.ts`), `src/lib/salidas.ts`, `n8n/**`, migraciones: sin cambios.
- La medición RN-20 del clic al SaaS (compara el origen de `SAAS_ESCRITURA_URL`, que no cambia): sin cambios.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/email/token.ts` | modificar | `"saas"` en `USOS_TOKEN`; comentario de cabecera con los tres usos |
| `src/lib/enlaces-saas.ts` | modificar | exporta `enlaceEntradaSaas` (token ya armado, validado por forma); sin `node:crypto` ni `@/lib/email/token` |
| `src/lib/enlaces-saas.test.ts` | crear | C1 a C4 |
| `src/lib/correos/secuencia-escritura.ts` | modificar | el botón al SaaS de SE con `enlaceEntradaSaas` y `firmarToken(lead.id, "saas", secreto)`; comentario S6 |
| `src/lib/correos/secuencia-escritura.test.ts` | modificar | C5 nuevo; el caso C12 de la tanda C sin la aserción «sin `l=`» |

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
  `grep -nE "node:crypto|@/lib/email/token|N8N_HMAC_SECRET|process\.env\.N8N" src/lib/enlaces-saas.ts` · Entonces no
  imprime nada (código de salida 1): el archivo que importa el navegador no firma ni lee el secreto. Además sigue en verde
  `src/lib/integracion-escritura.test.ts` › «C5 · ninguna pieza del navegador importa el servidor ni lee un secreto»
  (no se modifica). Se verifica con grep porque es una propiedad del texto del archivo, no de su salida
  · **Verifica:** el grep de arriba (hoy, antes del cambio, tampoco imprime nada) y `pnpm test`
- **C7** · Dado `NEXT_PUBLIC_SAAS_ESCRITURA_URL` sin valor y luego con `https://saas.ejemplo.cl` · Cuando se arman los
  botones de prueba gratis de la landing, del descarte y de `/escritura/gracias` · Entonces ninguno trae el parámetro
  `l`, `email`, `nombre` ni `telefono` (los tres siguen sin lead conocido, §3 NO)
  · **Verifica:** `src/lib/integracion-escritura.test.ts` › «C15 · los tres botones de prueba gratis usan la misma URL del SaaS sin datos personales» (existente, sin cambios, en verde)

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno irreversible en este bloque: no escribe en Supabase, ni en HubSpot, ni en la cola, ni en
  n8n. Cambia el contenido de los correos SE que salen por la cola (`salidas`, destino `correo`): tras el merge, los
  correos 3 y 4 de SE de producción llevan `l=<uuid>.<firma>` (sin datos personales).
- **Riesgo de seguridad:** que el constructor importe `@/lib/email/token` en `enlaces-saas.ts` para firmar ahí: metería
  `node:crypto` en el bundle del navegador y tentaría a leer `N8N_HMAC_SECRET` fuera del servidor (C6 lo impide). El
  token no vence (igual que los de RN-13): quien tenga el correo puede reusar el enlace; RF-55 lo usa solo para
  encontrar al lead.
- **Nivel esperado:** **bajo** por contrato (solo `src/lib/**` y tests; ninguno está en `riesgo.reglas_proyecto` de
  `factory.config.json`). El revisor-riesgo puede subirlo a **medio** por juicio si considera que cambiar un enlace de
  un correo que se envía en producción es cambiar lo que sale por la cola (skill `plataforma-automatizacion`). La tanda
  completa sale **alta** o **media** por el bloque 2 (`src/app/api/conversion/route.ts`) y, si INT-1 lo incluye, por
  `docs/_md/**`.
- **S1** · El token se arma en el servidor y `enlaces-saas.ts` lo recibe como dato. Fuente: Spec RF-54 («arma el
  enlace») + skill `stack-app` (secretos solo en el servidor) + `integracion-escritura.test.ts` C5 (el archivo es pieza
  del navegador).
- **S2** · Hoy solo SE conoce al lead al armar el enlace; la landing, el descarte y `/escritura/gracias` cuentan como
  visita sin lead conocido y van sin `l`; si la persona usa el mismo email en el SaaS, RF-55 la encuentra por email.
  Fuente: Spec RF-54 («sin lead … va sin `l`») y RF-55 («busca el lead por token y, si no, por email»);
  `src/app/api/lead/route.ts:22`. Ver P1.
- **S3** · En SE el botón al SaaS aparece en los correos 3 y 4 (lo que mide hoy C12 de `secuencia-escritura.test.ts`,
  línea 381). Si el constructor ve que otro número también lo trae, C5 se aplica igual a ese número.
- **S4** · El SaaS ignora `l` hasta que su propio issue lo use (`smorales-ia/SASS`, diseño §9.3): el enlace sigue abriendo
  `/crear-cuenta`. Fuente: issue #125 («El lado del SaaS se construye en smorales-ia/SASS con su propio issue»). No se
  puede verificar desde aquí.
- **S5** · El orden de los parámetros es el de la Spec RF-54 (`origen`, `l`, `utm_source`, `utm_medium`,
  `utm_campaign`, `utm_content`); `utmToParams` ya respeta el orden de los UTM (`src/lib/utm.ts:10`).
- **S6** · El bloque 2 (RF-55) leerá el token con `leerToken(token, "saas", N8N_HMAC_SECRET)`; este bloque solo deja el
  uso `saas` disponible. Fuente: Spec RF-54 y RF-55.
- **S7** · El redactor no tiene consola: el grep de C6 se midió con la herramienta Grep sobre el archivo actual (sin
  coincidencias, 22-dic-2026); lo corren el gate y el auditor después del cambio.

## 7. Preguntas abiertas
- P1 · ¿El botón «Probar gratis» de `/escritura/gracias` (y el del descarte) debe llevar `l`? El diseño §9.1 y el plan
  de tandas §5 («enlace con token y UTM en landing, gracias, correos y respuestas») lo sugieren, pero el navegador no
  sabe quién es el lead (`POST /api/lead` responde solo `{ ok: true }`): habría que devolverle un token tras guardar el
  contacto, y cualquiera que mande un email ajeno a `/api/lead` recibiría el token de ese lead y podría marcarlo
  `prueba` en RF-55. Mientras, van sin `l` y RF-55 los une por email (S2) · **Bloquea:** no · **Se resuelve con:**
  decisión de Sergio; Spec RF-54 («sin lead (visita anónima) va sin `l`») frente a diseño §9.1.
- P2 · El descarte «todavía no es el momento» va a `<SaaS>/crear-cuenta` sin `origen` ni UTM y `/escritura/gracias` a la
  raíz del SaaS, no al enlace de entrada de RF-54 (el issue los da por hechos). ¿Se pasan a
  `crear-cuenta?origen=embudo&utm_*` y con qué `utm_content` cada uno? Es la misma P2 de
  `.fabrica/tareas/74/01-spec-INT-1.md` (línea 353), que quedó sin respuesta · **Bloquea:** no · **Se resuelve con:**
  Spec RF-54 (formato y «lo usan … el descarte, `/escritura/gracias`») + valor de `utm_content` que fije Sergio (la Spec
  deja «…»).

## 8. Fuera de la Spec
- Nada de RF-54. La nota del issue sobre corregir el «Estado» de RF-56 y RN-22 en Spec §6.8 no es de este requisito:
  queda para la spec INT-1 de la tanda (recepción «Dudas», quinto punto).

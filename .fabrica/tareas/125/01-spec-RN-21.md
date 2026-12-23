# Spec · tarea 125 · bloque 2 · RN-21 · el embudo no cobra, no crea cuentas y no le pasa datos personales al SaaS

Estado: LISTA

- **Interfaz:** `APP` · **Tipo:** feat · **Scope:** `embudo-iapro` · **Issue:** #125 (tanda D, bloque 2 de 3, junto con RF-55)
- **Versión:** reescrita con las «Respuestas» del issue (`issue.md` §Respuestas, 23-dic-2026). Aplican a esta spec
  RN-21 · P1 (C7, §3 NO) y RN-21 · P2 (C6, §6); RF-54 · P1 y P2 y RF-55 · P2 ajustan los datos de C1 y C3.

## 1. Objetivo

Dejar comprobado, con pruebas que corren en el gate, que la relación del embudo con el SaaS «Escritura en un clic» es
solo el enlace de entrada (RF-54) y el webhook de conversión (RF-55): el embudo nunca cobra, nunca crea la cuenta, nunca
guarda contraseñas ni datos de pago y el SaaS no recibe del embudo ningún dato personal, solo el token y los UTM. Es
para Sergio (ley 21.719) y para quien conecte un SaaS futuro con el mismo contrato.

## 2. Contexto (fuentes)

- **Spec §6.7 · RN-21** (línea 338, por el mapa; sin ⚠): la regla y su criterio verificable:
  `grep -r "mercadopago\|tarjeta\|password" src/lib/enlaces-saas.ts src/lib/conversion.ts` no encuentra nada, y
  `src/lib/enlaces-saas.test.ts` («nunca el email»).
- **Spec §6.7 · RF-54** (línea 333): el enlace `<saasEscrituraUrl>/crear-cuenta?origen=embudo&l=<token>&utm_*`; el
  token es `<id del lead>.<firma>` con propósito `saas` y nunca lleva email ni nombre; sin lead va sin `l`. Lo construye
  el bloque 1 de esta tanda con `enlaceEntradaSaas({ utm, token }, base)` (`01-spec-RF-54.md` §3 SÍ).
- **Spec §6.7 · RF-55** (línea 334): `POST /api/conversion` firmado con `CONVERSION_HMAC_SECRET` (503 sin secreto),
  cuerpo `{ saas, evento, idExterno, email, plan?, token?, privacidadAceptadaEn? }` validado con zod, fila en
  `conversiones`, `lead_eventos`, salida `crm` y salida de la secuencia. Lo construye este mismo bloque con
  `manejarConversion(deps)` de `src/lib/conversion.ts` y la ruta delgada `src/app/api/conversion/route.ts`
  (`01-spec-RF-55.md` §3 SÍ).
- **Spec §6.7** (línea 329): el pago (Mercado Pago), la prueba sin tarjeta, `/precios` y la bienvenida viven en el
  SaaS; «el embudo solo entrega y recibe».
- **Spec §3 · RF-60** (línea 203, pendiente): la política de privacidad dirá que el embudo recibe del SaaS el estado de
  la cuenta (email y plan). **Spec §4 · RNF-07** (línea 215): `CONVERSION_HMAC_SECRET` solo en el servidor.
- `CLAUDE.md` línea 50 (innegociable 1): un proveedor nuevo de datos se agrega a `content/legal/privacidad.md` antes de
  usarlo.
- `docs/embudo-escritura/01-diseno-construccion.md` §9 (enlace y webhook son todo el contrato; el pago y la cuenta son
  del SaaS) y §15 («El SaaS no recibe datos del embudo (solo el token)»).
- `supabase/migrations/20261214120000_embudo_escritura.sql` líneas 95–104: columnas de `conversiones` (`id`, `saas`,
  `evento`, `id_externo`, `email`, `plan`, `recibido_en`); ninguna para contraseña ni pago.
- `supabase/migrations/20261216120000_lead_por_email.sql`: la búsqueda por email devuelve, entre otros, `nombre`,
  `empresa` y `telefono` del lead (por eso C5 vigila que no vuelvan al SaaS).
- `src/lib/salidas.ts:642-693`: `encolarSalida` y `encolarMoverNegocio` mandan a `salidas` solo `destino`, `tipo`,
  `clave`, `carga` y `lead_id`; la carga del negocio es `{ etapa }`.
- **Pedido:** `issue.md:14` (requisitos RF-54, RF-55, RN-21), `issue.md:16` (RN-21 va en el bloque 2 con RF-55),
  `issue.md:30` («El embudo nunca cobra ni crea cuentas: solo el enlace de entrada y el webhook de conversión»).
- **Respuestas** (`issue.md` §Respuestas): **RN-21 · P1** (`issue.md:39`: el cambio de «Estado» en `docs/_md/**` y
  `pnpm spec:mapa` no van en ningún bloque; INT-1 lo deja como paso del responsable) · **RN-21 · P2** (`issue.md:40`:
  primero se publica el párrafo de RF-60 y después se pone el secreto; mientras tanto la ruta responde 503 y no recibe
  nada) · **RF-54 · P1 y P2** (`issue.md:34-35`: los botones de `/escritura/gracias` y del descarte van sin `l`, a
  `crear-cuenta?origen=embudo&utm_*` con `utm_content` `escritura-gracias` y `escritura-descarte`) · **RF-55 · P2**
  (`issue.md:37`: sin `crm_negocio_id`, `cuenta_creada` y `plan_contratado` encolan la salida `negocio` con carga
  `{ etapa }`).
- **Skills de proyecto:** `stack-app` (cada Route Handler valida con zod e ignora campos desconocidos; tests co-ubicados
  en `src/lib/`), `plataforma-datos` y `plataforma-automatizacion` (`fetch` simulado siempre), `reglas-proyecto`
  (ley 21.719: ningún dato personal en una URL).
- **Premisa medida (FA-48, 23-dic-2026):** `src/lib/enlaces-saas.ts` hoy solo arma el enlace anónimo
  (`enlacePruebaEscritura`) y el de precios, y no contiene `mercadopago`, `tarjeta` ni `password` (Grep sin
  coincidencias, también sin distinguir mayúsculas). `src/lib/enlaces-saas.test.ts`, `src/lib/conversion.ts`,
  `src/lib/conversion.test.ts` y `src/app/api/conversion/route.ts` **no existen** (Glob): el primero lo crea RF-54
  (bloque 1) y los tres últimos RF-55 (este bloque). `src/content/escritura.ts` y `src/content/email-escritura.ts`
  dicen «sin tarjeta» (textos de interfaz): no son archivos de esta regla y no se tocan.

## 3. Alcance

**SÍ**

- El enlace al SaaS que arma `src/lib/enlaces-saas.ts` (con lead vía `enlaceEntradaSaas`, sin lead vía
  `enlaceEntradaSaas` con `token: null` —los botones de gracias y descarte— y anónimo vía `enlacePruebaEscritura`) solo
  lleva los parámetros `origen`, `l` (solo con lead) y `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`; ningún
  valor lleva el email, el nombre ni el teléfono.
- `src/lib/enlaces-saas.ts` y `src/lib/conversion.ts` no contienen `mercadopago`, `tarjeta` ni `password` (ni en el
  código ni en los comentarios).
- `POST /api/conversion` no guarda ni reenvía una contraseña o un dato de pago que el SaaS mande de más: esos campos se
  ignoran y no aparecen en ninguna llamada a Supabase ni en los logs.
- `POST /api/conversion` no llama al SaaS ni a un medio de pago: el embudo solo recibe.
- La respuesta de `POST /api/conversion` no devuelve al SaaS datos personales del lead que el embudo ya tenía (nombre,
  empresa, teléfono).
- Sin `CONVERSION_HMAC_SECRET` la conversión no recibe nada: 503, sin ninguna llamada a Supabase y sin dejar en los logs
  lo que el SaaS mandó (es el estado de producción hasta que se publique RF-60).

**NO**

- Agregar el token `l`, el propósito `saas` en `src/lib/email/token.ts`, los UTM de los botones de gracias y descarte o
  cambiar cómo se arma la URL (→ #125 bloque 1 · `01-spec-RF-54.md` §3 SÍ · Spec §6.7 RF-54). Este bloque solo prueba lo
  que el bloque 1 dejó; si C1 o C2 fallan por el enlace, el arreglo mínimo va en `src/lib/enlaces-saas.ts` (fila de §4).
- La firma, el esquema zod, las etapas, la idempotencia, `lead_eventos`, la creación del negocio y las salidas de la
  conversión (→ #125 este mismo bloque · `01-spec-RF-55.md` §3 SÍ · Spec §6.7 RF-55). RN-21 no agrega comportamiento:
  solo vigila lo que RF-55 construye.
- Tocar `src/lib/firma.ts`, `src/lib/email/token.ts`, `src/lib/salidas.ts`, `src/lib/correos/secuencia-escritura.ts`
  o cualquier migración: no hacen falta para esta regla.
- Cambiar los textos «sin tarjeta» de `src/content/escritura.ts` y `src/content/email-escritura.ts`: son textos de
  interfaz y RN-21 no los nombra.
- El párrafo de la política de privacidad sobre lo que el embudo recibe del SaaS (RF-60 · Spec §3, tanda E, que este
  pedido no trae, `issue.md:14`); no se toca `content/legal/`. Su orden frente al secreto es un paso del responsable
  (§6 · Respuesta RN-21 · P2).
- Cambiar la columna «Estado» de RN-21 (ni de ninguna fila) en `docs/_md/` y regenerar `docs/brain/spec-mapa.md`: no va
  en este bloque ni en ningún otro de la tanda; lo hace una sesión del responsable al publicar a `main` (C7 ·
  `issue.md` §Respuestas RN-21 · P1 e INT-1 · P1).
- La etiqueta de Google Ads (TBD-19, `issue.md:30`) y el lado del SaaS (`smorales-ia/SASS`, `issue.md:30`).
- Pantalla: no hay interfaz nueva ni acción de usuario, así que no aplica la Regla D ni hay texto nuevo en `src/content/`.

## 4. Archivos a tocar

| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/enlaces-saas.test.ts` | modificar | test de C1. El archivo lo crea el bloque 1 (RF-54); si al construir no existiera, se crea aquí |
| `src/lib/conversion.test.ts` | modificar | tests de C2 a C6. Lo crea RF-55 en este mismo bloque |
| `src/lib/conversion.ts` | modificar | lo crea RF-55 en este bloque; RN-21 solo exige que cumpla C2 a C6 (sin lógica propia) |
| `src/app/api/conversion/route.ts` | modificar | lo crea RF-55 en este bloque; RN-21 solo exige que no agregue nada que rompa C3 a C6 |
| `src/lib/enlaces-saas.ts` | modificar | sin cambio previsto: solo si C1 o C2 fallan con lo que dejó el bloque 1 |

## 5. Criterios de aceptación

**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 125`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no se toca ninguna plantilla copia de producción).

**Datos de las pruebas** (inventados): lead `11111111-1111-4111-8111-111111111111` con email `ana@empresa-prueba.cl`,
nombre «Ana Prueba», empresa «Notaría Prueba» y teléfono `+56 9 1111 1111`; `CONVERSION_HMAC_SECRET` y
`N8N_HMAC_SECRET` generados en el test con `randomBytes` (nunca escritos en el archivo); Supabase
`{ url: "https://supabase.ejemplo.cl", key: <valor inventado> }`; reloj, `sleep` y logger simulados. «Fetch simulado»
responde según URL y método: `POST …/rest/v1/rpc/lead_por_email` responde
`[{ "id": "11111111-1111-4111-8111-111111111111", "oferta": "escritura", "etapa_venta": "demo_hecha", "email": "ana@empresa-prueba.cl", "nombre": "Ana Prueba", "empresa": "Notaría Prueba", "telefono": "+56 9 1111 1111" }]`;
un GET a `…/rest/v1/leads?` responde ese mismo lead sin `crm_negocio_id`; el GET a `conversiones` responde `[]`; las
escrituras responden 201 o 204.

**Del cambio:**

- **C1** · Dado `token = firmarToken("11111111-1111-4111-8111-111111111111", "saas", N8N_HMAC_SECRET de prueba)`, la
  base `https://saas.ejemplo.cl` y la búsqueda de la visita
  `?utm_source=ig&utm_content=reel-1&email=ana%40empresa-prueba.cl&nombre=Ana%20Prueba&telefono=%2B56911111111` ·
  Cuando se arman tres enlaces: `enlaceEntradaSaas({ utm: { source: "email", medium: "se", campaign: "secuencia-se", content: "se-e3" }, token }, base)`,
  `enlaceEntradaSaas({ utm: { source: "sitio_web", medium: "referral", content: "escritura-gracias" }, token: null }, base)`
  y `enlacePruebaEscritura(<esa búsqueda>, base)` · Entonces en los tres las claves de la consulta son un subconjunto de
  `origen`, `l`, `utm_source`, `utm_medium`, `utm_campaign` y `utm_content`; ninguno contiene `@` ni `%40`; ningún
  parámetro salvo `l` contiene `ana`, `Ana`, `Prueba` ni `911111111`; el primero trae `l` con la forma
  `11111111-1111-4111-8111-111111111111.<firma base64url>` (un solo punto, nada más) y los otros dos no traen `l`
  · **Respuesta:** issue.md §Respuestas RF-54 · P1 y P2 (gracias y descarte sin `l`)
  · **Verifica:** `src/lib/enlaces-saas.test.ts` › «RN-21 · C1 · nunca el email»
- **C2** · Dado el texto de `src/lib/enlaces-saas.ts` y de `src/lib/conversion.ts` · Cuando se buscan las palabras
  `mercadopago`, `tarjeta` y `password` sin distinguir mayúsculas · Entonces no hay ninguna coincidencia en ninguno de
  los dos archivos (código ni comentarios)
  · **Verifica:** `src/lib/conversion.test.ts` › «RN-21 · C2 · sin cobro ni contraseñas en el código», y el comando de
  la Spec `grep -r "mercadopago\|tarjeta\|password" src/lib/enlaces-saas.ts src/lib/conversion.ts` no imprime nada y
  sale con código 1 (con código 2 falta uno de los archivos: también es FAIL)
- **C3** · Dado los datos de las pruebas · Cuando se llama `manejarConversion` con el cuerpo, firmado con
  `CONVERSION_HMAC_SECRET` y vigente,
  `{ "saas": "escritura", "evento": "cuenta_creada", "idExterno": "cuenta-prueba-1", "email": "ana@empresa-prueba.cl", "password": "Clave-Prueba-123", "tarjeta": "4111 1111 1111 1111", "cvv": "987" }`
  · Entonces el `status` es el mismo que con ese cuerpo sin `password`, `tarjeta` ni `cvv`; ninguna URL ni ningún cuerpo
  de las llamadas a `fetch` (tampoco los `POST` a `…/rest/v1/salidas?on_conflict=clave`) contiene `password`,
  `tarjeta`, `cvv`, `Clave-Prueba-123`, `4111 1111 1111 1111` ni `4111111111111111`; ninguna línea del logger contiene
  esos textos; y el `POST` a `https://supabase.ejemplo.cl/rest/v1/conversiones` no lleva ninguna clave fuera de `saas`,
  `evento`, `id_externo`, `email`, `plan` y `recibido_en`
  · **Verifica:** `src/lib/conversion.test.ts` › «RN-21 · C3 · no guarda contraseñas ni datos de pago»
- **C4** · Dado los datos de las pruebas · Cuando se llama `manejarConversion`, firmados, con los eventos
  `cuenta_creada`, `plan_contratado` (con `"plan": "plan-prueba"`) y `cuenta_cancelada` del mismo email, cada uno con su
  `idExterno` · Entonces todas las llamadas a `fetch` van a `https://supabase.ejemplo.cl/`; ninguna va a
  `juridico.iapro.cl` (la URL del SaaS de `src/config/publico.ts`) ni a un host que contenga `mercadopago`: el embudo no
  crea la cuenta ni cobra
  · **Verifica:** `src/lib/conversion.test.ts` › «RN-21 · C4 · el embudo solo recibe: no llama al SaaS ni a un medio de pago»
- **C5** · Dado los datos de las pruebas · Cuando se llama `manejarConversion`, firmado, con el evento `cuenta_creada`
  sin `password`, `tarjeta` ni `cvv` · Entonces `JSON.stringify(body)` de la respuesta no contiene `Ana Prueba`,
  `Notaría Prueba`, `+56 9 1111 1111`, `911111111` ni `ana@empresa-prueba.cl`
  · **Verifica:** `src/lib/conversion.test.ts` › «RN-21 · C5 · la respuesta no le devuelve al SaaS datos del lead»
- **C6** · Dado `secreto` sin valor (`CONVERSION_HMAC_SECRET` ausente) y el cuerpo de C3 firmado con un secreto de
  prueba · Cuando se llama `manejarConversion` · Entonces responde `{ status: 503, body: { ok: false } }`, el fetch
  simulado no se llama ni una vez y ninguna línea del logger contiene `ana@empresa-prueba.cl`, `Clave-Prueba-123`,
  `4111 1111 1111 1111` ni `cuenta-prueba-1`: hasta que el responsable ponga el secreto, el embudo no recibe ni guarda
  nada del SaaS
  · **Respuesta:** issue.md §Respuestas RN-21 · P2
  · **Verifica:** `src/lib/conversion.test.ts` › «RN-21 · C6 · sin secreto no recibe nada del SaaS»
- **C7** · Dado la rama de la tanda con este bloque construido · Cuando se corre
  `git diff --name-only origin/dev...HEAD -- 'docs/_md' 'docs/brain/spec-mapa.md' ':(exclude).fabrica'` · Entonces no
  imprime nada: ni la Spec ni su mapa cambian en la tanda (el «Estado» de RN-21 lo cambia el responsable al publicar)
  · **Respuesta:** issue.md §Respuestas RN-21 · P1
  · **Verifica:** el comando de arriba, salida vacía. Es un comando y no un test porque mide el diff de la rama, no el
  comportamiento del código

## 6. Riesgos y supuestos

- **Riesgo de datos (irreversible):** este bloque no escribe nada por sí mismo; las escrituras en `leads`,
  `conversiones`, `lead_eventos` y `salidas` del Supabase iapro de **PRODUCCIÓN** son de RF-55 y solo ocurren cuando el
  SaaS llame con el secreto real (`service_role` no puede borrar filas de `conversiones`). Las pruebas usan `fetch`
  simulado y secretos generados en el test (innegociable 3 de `CLAUDE.md`, `issue.md:28`); nunca llaman a
  `<ref>.supabase.co`, a HubSpot ni al SaaS. No hay escrituras al orquestador (n8n).
- **Riesgo de seguridad:** C3 cierra la puerta a que un campo de más del SaaS (contraseña, tarjeta) termine en la base,
  en la cola o en un log; C1, a que el enlace lleve un dato personal en la URL (ley 21.719); C6, a que el embudo reciba
  algo antes de tener el aviso legal. `CONVERSION_HMAC_SECRET` nunca en el repo ni en los tests (RNF-07).
- **Riesgo legal (ley 21.719) y paso del responsable, en este orden** (Respuesta RN-21 · P2, `CLAUDE.md` innegociable 1,
  Spec RF-60):
  1. Publicar en `content/legal/privacidad.md` el párrafo de RF-60 que dice que el embudo recibe del SaaS el email y el
     plan (tanda E, fuera de esta tanda).
  2. **Después**, Sergio entra a Railway → proyecto `embudo-iapro` → ambiente `production` → servicio de la app →
     «Variables» → «New Variable», nombre `CONVERSION_HMAC_SECRET`, con el mismo valor que el SaaS (diseño §14).
  Mientras no esté el secreto, la ruta responde 503 y no recibe nada (C6): es el comportamiento esperado en el
  intertanto, no una falla.
- **Nivel de riesgo esperado: medio** para este bloque, por `src/app/api/conversion/route.ts` (capa de servidor,
  `src/app/api/**`) y por el juicio de `plataforma-automatizacion` (un Route Handler nuevo que recibe webhooks, al menos
  medio). Lo subiría a **alto** tocar `docs/_md/**`, `content/legal/**`, una migración o un `CLAUDE.md`; ninguno está en
  §4 y C7 vigila que la Spec no cambie (Respuesta RN-21 · P1).
- **S1** · `enlaceEntradaSaas` y `src/lib/enlaces-saas.test.ts` los deja el bloque 1 (RF-54), que va antes
  (`issue.md:16`); la firma de la función es la de `01-spec-RF-54.md` §3. Si el bloque 1 la nombró distinto o quedó
  parcial, C1 se prueba con la función del enlace con lead que haya y el arreglo mínimo va en `src/lib/enlaces-saas.ts`.
- **S2** · La búsqueda de C2 en vitest no distingue mayúsculas (más estricta que el `grep` de la Spec, que sí distingue):
  RN-21 prohíbe contraseñas y datos de pago sin importar cómo se escriban. Un comentario como «sin tarjeta» en esos dos
  archivos también falla.
- **S3** · El esquema zod de RF-55 ignora los campos desconocidos (skill `stack-app` §Pantalla y servidor), así que un
  cuerpo con `password` o `tarjeta` de más recibe el mismo `status` que sin ellos (C3), sin que RN-21 fije cuál es.
- **S4** · `conversiones` guarda el email que manda el SaaS (columna `email`, línea 100 de la migración): es lo que el
  SaaS informa, no algo que el embudo le entregue, y RN-21 no lo prohíbe.
- **S5** · La salida `negocio` que RF-55 encola para un lead sin `crm_negocio_id` (Respuesta RF-55 · P2) lleva carga
  `{ etapa }` y va a la cola `salidas` de Supabase, no al SaaS: C3 y C4 la cubren igual que a `mover_negocio`. Lo que
  la cola mande después a HubSpot no es el SaaS y queda fuera de RN-21.

## 7. Preguntas abiertas

Ninguna. Las dos de la versión anterior (RN-21 · P1 y P2) las respondió el responsable y quedaron en C7 y C6.

## 8. Fuera de la Spec

- Una lista de palabras prohibidas más amplia («contraseña», «Mercado Pago» con espacio, «cvv», «webpay») en la
  búsqueda de C2: la Spec nombra solo `mercadopago`, `tarjeta` y `password`.
- Extender la búsqueda de C2 a `src/app/api/conversion/route.ts` u otros archivos: la Spec nombra solo
  `src/lib/enlaces-saas.ts` y `src/lib/conversion.ts`.

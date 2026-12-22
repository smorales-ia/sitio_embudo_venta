# Spec · tarea 125 · bloque 2 · RN-21 · el embudo no cobra, no crea cuentas y no le pasa datos personales al SaaS

Estado: LISTA

- **Interfaz:** `APP` · **Tipo:** feat · **Scope:** `embudo-iapro` · **Issue:** #125 (tanda D, bloque 2 de 3, junto con RF-55)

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
  el bloque 1 de esta tanda.
- **Spec §6.7 · RF-55** (línea 334): `POST /api/conversion` firmado con `CONVERSION_HMAC_SECRET`, cuerpo
  `{ saas, evento, idExterno, email, plan?, token?, privacidadAceptadaEn? }` validado con zod, fila en `conversiones`,
  `lead_eventos`, salida `crm` y salida de la secuencia. Lo construye este mismo bloque.
- **Spec §6.7** (línea 329): el pago (Mercado Pago), la prueba sin tarjeta, `/precios` y la bienvenida viven en el
  SaaS; «el embudo solo entrega y recibe».
- **Spec §4 · RNF-07** (línea 215): `CONVERSION_HMAC_SECRET` solo en el servidor.
- `docs/embudo-escritura/01-diseno-construccion.md` §9 (líneas 215–234: enlace y webhook son todo el contrato; el pago
  y la cuenta son del SaaS) y §15 (líneas 410–412: «El SaaS no recibe datos del embudo (solo el token)»).
- `supabase/migrations/20261214120000_embudo_escritura.sql` líneas 95–104: columnas de `conversiones` (`id`, `saas`,
  `evento`, `id_externo`, `email`, `plan`, `recibido_en`); ninguna para contraseña ni pago.
- `supabase/migrations/20261216120000_lead_por_email.sql`: la búsqueda por email devuelve `nombre`, `empresa` y
  `telefono` del lead (por eso C5 vigila que no vuelvan al SaaS).
- **Pedido:** `issue.md:14` (requisitos RF-54, RF-55, RN-21), `issue.md:16` (RN-21 va en el bloque 2 con RF-55),
  `issue.md:30` («El embudo nunca cobra ni crea cuentas: solo el enlace de entrada y el webhook de conversión»).
- **Skills de proyecto:** `stack-app` (cada Route Handler valida con zod e ignora campos desconocidos; tests co-ubicados
  en `src/lib/`), `plataforma-datos` y `plataforma-automatizacion` (`fetch` simulado siempre), `reglas-proyecto`
  (ley 21.719: ningún dato personal en una URL).
- **Premisa medida (FA-48):** `src/lib/enlaces-saas.ts` hoy solo arma el enlace anónimo y no contiene `mercadopago`,
  `tarjeta` ni `password` (Grep sin coincidencias, también sin distinguir mayúsculas); `src/lib/enlaces-saas.test.ts`,
  `src/lib/conversion.ts`, `src/lib/conversion.test.ts` y `src/app/api/conversion/route.ts` **no existen**: el primero
  lo crea RF-54 (bloque 1) y los tres últimos RF-55 (este bloque). La prueba del enlace anónimo que ya existe es
  `src/lib/escritura.test.ts` › «RF-45 · C5» (descarta `email` y `l` de la búsqueda) y no cubre el enlace con lead.
  `src/content/escritura.ts` y `src/content/email-escritura.ts` dicen «sin tarjeta» (textos de interfaz): no son
  archivos de esta regla y no se tocan.

## 3. Alcance

**SÍ**

- El enlace al SaaS que arma `src/lib/enlaces-saas.ts`, con lead y sin lead, solo lleva los parámetros `origen`, `l` (solo
  con lead) y `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`; ningún valor lleva el email, el nombre ni el
  teléfono, aunque la búsqueda de la visita los traiga.
- `src/lib/enlaces-saas.ts` y `src/lib/conversion.ts` no contienen `mercadopago`, `tarjeta` ni `password` (ni en el
  código ni en los comentarios).
- `POST /api/conversion` no guarda ni reenvía una contraseña o un dato de pago que el SaaS mande de más: esos campos se
  ignoran y no aparecen en ninguna llamada a Supabase ni en los logs.
- `POST /api/conversion` no llama al SaaS ni a un medio de pago: el embudo solo recibe.
- La respuesta de `POST /api/conversion` no devuelve al SaaS datos personales del lead que el embudo ya tenía (nombre,
  empresa, teléfono).

**NO**

- Agregar el token `l`, el propósito `saas` en `src/lib/email/token.ts` o cambiar cómo se arma la URL (→ bloque 1 · RF-54
  · `issue.md:16`). Este bloque solo prueba lo que el bloque 1 dejó; si C1 o C2 fallan por el enlace, el arreglo mínimo
  va en `src/lib/enlaces-saas.ts` (fila de §4).
- La firma, el esquema zod, las etapas, la idempotencia, `lead_eventos` y las salidas de la conversión (→ RF-55, este
  mismo bloque · Spec §6.7 · `issue.md:16`). RN-21 no agrega comportamiento: solo vigila lo que RF-55 construye.
- Tocar `src/lib/firma.ts`, `src/lib/email/token.ts`, `src/lib/salidas.ts`, `src/lib/correos/secuencia-escritura.ts`
  o cualquier migración: no hacen falta para esta regla.
- Cambiar los textos «sin tarjeta» de `src/content/escritura.ts` y `src/content/email-escritura.ts`: son textos de
  interfaz y RN-21 no los nombra.
- El párrafo de la política de privacidad sobre lo que el embudo recibe del SaaS (otra RF: RF-60 · Spec §3, que este
  pedido no trae, `issue.md:14`); no se toca `content/legal/` (ver P2).
- Cambiar la columna «Estado» de RN-21 en `docs/_md/` y regenerar el mapa (riesgo alto; ver P1).
- La etiqueta de Google Ads (TBD-19, `issue.md:30`) y el lado del SaaS (`smorales-ia/SASS`, `issue.md:30`).
- Pantalla: no hay interfaz nueva ni acción de usuario, así que no aplica la Regla D ni hay texto nuevo en `src/content/`.

## 4. Archivos a tocar

| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/enlaces-saas.test.ts` | modificar | test de C1. El archivo lo crea el bloque 1 (RF-54); si al construir no existiera, se crea aquí |
| `src/lib/conversion.test.ts` | modificar | tests de C2 a C5. Lo crea RF-55 en este mismo bloque |
| `src/lib/conversion.ts` | modificar | lo crea RF-55 en este bloque; RN-21 solo exige que cumpla C2 a C5 (sin lógica propia) |
| `src/app/api/conversion/route.ts` | modificar | lo crea RF-55 en este bloque; RN-21 solo exige que cumpla C3 a C5 |
| `src/lib/enlaces-saas.ts` | modificar | sin cambio previsto: solo si C1 o C2 fallan con lo que dejó el bloque 1 |

## 5. Criterios de aceptación

**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 125`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no se toca ninguna plantilla copia de producción).

**Del cambio:**

- **C1** · Dado el lead con id `11111111-1111-4111-8111-111111111111` (email `ana@empresa-prueba.cl`, nombre
  «Ana Prueba», teléfono `+56 9 1111 1111`), un secreto de prueba generado en el test, la base
  `https://saas.ejemplo.cl` y la búsqueda
  `?utm_source=ig&utm_content=reel-1&email=ana%40empresa-prueba.cl&nombre=Ana%20Prueba&telefono=%2B56911111111` ·
  Cuando se arma el enlace al SaaS con ese lead (la función de RF-54 en `src/lib/enlaces-saas.ts`) y, aparte, el enlace
  anónimo `enlacePruebaEscritura` con la misma búsqueda · Entonces en los dos enlaces las claves de la consulta son un
  subconjunto de `origen`, `l`, `utm_source`, `utm_medium`, `utm_campaign` y `utm_content`; ninguno contiene `@` ni
  `%40`; ningún parámetro salvo `l` contiene `ana`, `Ana`, `Prueba` ni `911111111`; el enlace con lead trae `l` con la
  forma `11111111-1111-4111-8111-111111111111.<firma base64url>` (un solo punto, nada más) y el anónimo no trae `l`
  · **Verifica:** `src/lib/enlaces-saas.test.ts` › «RN-21 · C1 · nunca el email»
- **C2** · Dado el texto de `src/lib/enlaces-saas.ts` y de `src/lib/conversion.ts` · Cuando se buscan las palabras
  `mercadopago`, `tarjeta` y `password` sin distinguir mayúsculas · Entonces no hay ninguna coincidencia en ninguno de
  los dos archivos (código ni comentarios)
  · **Verifica:** `src/lib/conversion.test.ts` › «RN-21 · C2 · sin cobro ni contraseñas en el código», y el comando de
  la Spec `grep -r "mercadopago\|tarjeta\|password" src/lib/enlaces-saas.ts src/lib/conversion.ts` no imprime nada y
  sale con código 1 (con código 2 falta uno de los archivos: también es FAIL)
- **C3** · Dado `CONVERSION_HMAC_SECRET` con un valor de prueba generado en el test, Supabase configurado con
  `https://supabase.ejemplo.cl`, el reloj simulado y la búsqueda del lead por email (`rpc/lead_por_email`) que devuelve
  `{ id: "11111111-1111-4111-8111-111111111111", oferta: "escritura", etapa_venta: "demo_hecha", email:
  "ana@empresa-prueba.cl", nombre: "Ana Prueba", empresa: "Notaría Prueba", telefono: "+56 9 1111 1111" }` · Cuando
  llega a `POST /api/conversion`, firmado y vigente, el cuerpo
  `{ "saas": "escritura", "evento": "cuenta_creada", "idExterno": "cuenta-prueba-1", "email": "ana@empresa-prueba.cl",
  "password": "Clave-Prueba-123", "tarjeta": "4111 1111 1111 1111", "cvv": "987" }` · Entonces el código HTTP es el
  mismo que con ese cuerpo sin `password`, `tarjeta` ni `cvv`; ninguna URL ni ningún cuerpo de las llamadas a `fetch`
  contiene `password`, `tarjeta`, `cvv`, `Clave-Prueba-123`, `4111 1111 1111 1111` ni `4111111111111111`; ninguna
  línea del logger contiene esos textos; y el `POST` a `https://supabase.ejemplo.cl/rest/v1/conversiones` no lleva
  ninguna clave fuera de `saas`, `evento`, `id_externo`, `email`, `plan` y `recibido_en`
  · **Verifica:** `src/lib/conversion.test.ts` › «RN-21 · C3 · no guarda contraseñas ni datos de pago»
- **C4** · Dado el mismo estado de C3 · Cuando llegan a `POST /api/conversion`, firmados, los eventos `cuenta_creada`,
  `plan_contratado` (con `"plan": "plan-prueba"`) y `cuenta_cancelada` del mismo email, cada uno con su `idExterno` ·
  Entonces ninguna llamada a `fetch` va a `juridico.iapro.cl` (la URL del SaaS de `src/config/publico.ts`) ni a un host
  que contenga `mercadopago`: el embudo no crea la cuenta ni cobra
  · **Verifica:** `src/lib/conversion.test.ts` › «RN-21 · C4 · el embudo solo recibe: no llama al SaaS ni a un medio de pago»
- **C5** · Dado el mismo estado de C3 · Cuando llega a `POST /api/conversion`, firmado, el evento `cuenta_creada` sin
  `password`, `tarjeta` ni `cvv` · Entonces el cuerpo de la respuesta (como texto) no contiene `Ana Prueba`,
  `Notaría Prueba`, `+56 9 1111 1111` ni `911111111`
  · **Verifica:** `src/lib/conversion.test.ts` › «RN-21 · C5 · la respuesta no le devuelve al SaaS datos del lead»

## 6. Riesgos y supuestos

- **Riesgo de datos (irreversible):** este bloque no escribe nada por sí mismo; las escrituras en `leads`,
  `conversiones`, `lead_eventos` y `salidas` del Supabase de **producción** son de RF-55 y solo ocurren cuando el SaaS
  llame con el secreto real. Las pruebas usan `fetch` simulado y un secreto generado en el test (innegociable 3 de
  `CLAUDE.md`, `issue.md:28`); nunca llaman a `<ref>.supabase.co` ni al SaaS. No hay escrituras al orquestador (n8n).
- **Riesgo de seguridad:** C3 cierra la puerta a que un campo de más del SaaS (contraseña, tarjeta) termine en la base o
  en un log; C1, a que el enlace lleve un dato personal en la URL (ley 21.719). `CONVERSION_HMAC_SECRET` nunca en el
  repo ni en los tests (RNF-07); el valor de prueba se genera en el test (por ejemplo con `randomBytes`).
- **Nivel de riesgo esperado: medio** para este bloque, por `src/app/api/conversion/route.ts` (capa de servidor,
  `src/app/api/**`) y por el juicio de `plataforma-automatizacion` (un Route Handler nuevo que recibe webhooks, al menos
  medio). Lo subiría a **alto** tocar `docs/_md/**` (el cambio de «Estado» de P1), `content/legal/**` o una migración;
  ninguno está en §4. La tanda completa puede salir alta si INT-1 toca la Spec.
- **S1** · `src/lib/enlaces-saas.test.ts` y la función del enlace con lead los deja el bloque 1 (RF-54), que va antes
  (`issue.md:16`); el nombre de esa función lo fija la spec de RF-54. Si el bloque 1 quedó parcial, C1 se prueba con lo
  que haya y el arreglo mínimo va en `src/lib/enlaces-saas.ts`.
- **S2** · La búsqueda de C2 en vitest no distingue mayúsculas (más estricta que el `grep` de la Spec, que sí distingue):
  RN-21 prohíbe contraseñas y datos de pago sin importar cómo se escriban. Un comentario como «sin tarjeta» en esos dos
  archivos también falla.
- **S3** · El esquema zod de RF-55 ignora los campos desconocidos (skill `stack-app` §Pantalla y servidor), así que un
  cuerpo con `password` o `tarjeta` de más recibe el mismo código que sin ellos (C3), sin que RN-21 fije cuál es.
- **S4** · `conversiones` guarda el email que manda el SaaS (columna `email`, línea 100 de la migración): es lo que el
  SaaS informa, no algo que el embudo le entregue, y RN-21 no lo prohíbe.

## 7. Preguntas abiertas

- P1 · ¿El cambio de «Estado» a construido de RF-54, RF-55 y RN-21 en la Spec (y la corrección de RF-56 y RN-22 en
  §6.8 que pide `issue.md:18`) va todo junto en la spec de integración de esta tanda (INT-1), con `pnpm spec:mapa` en el
  mismo commit? · **Bloquea:** no · **Se resuelve con:** `issue.md:18` y la práctica de la tanda C (su spec INT-1 §8 lo
  dejó fuera); este bloque no lo toca.
- P2 · ¿Sergio pone `CONVERSION_HMAC_SECRET` en Railway production solo después de publicar el párrafo de la política
  que dice que el embudo recibe del SaaS el email y el plan (RF-60)? · **Bloquea:** no · **Se resuelve con:**
  `CLAUDE.md` innegociable 1 («un proveedor nuevo de datos se agrega a `content/legal/privacidad.md` antes de usarlo»)
  y Spec RF-60; sin el secreto la ruta responde 503 (RF-55) y no recibe nada.

## 8. Fuera de la Spec

- Una lista de palabras prohibidas más amplia («contraseña», «Mercado Pago» con espacio, «cvv», «webpay») en la
  búsqueda de C2: la Spec nombra solo `mercadopago`, `tarjeta` y `password`.
- Extender la búsqueda de C2 a `src/app/api/conversion/route.ts` u otros archivos: la Spec nombra solo
  `src/lib/enlaces-saas.ts` y `src/lib/conversion.ts`.

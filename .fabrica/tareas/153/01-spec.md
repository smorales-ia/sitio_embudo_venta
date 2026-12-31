# Spec · bloque 4/5 · medición de S2, S3 y S4 en el webhook de Brevo (tarea 153)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-97 · C1». -->

- **Bloque:** 4/5 · **RF:** RF-97 · **Base:** no

---

<!-- 01-spec-RF-97.md -->
# Spec · tarea 153 · RF-97 · medición de los correos de S2, S3 y S4 en el webhook de Brevo

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #153 (tanda, bloque 4 de 5)
- **Vuelta de respuestas** (`· respuestas: issue.md`, DF-047): spec reescrita entera. Las cuatro respuestas del issue
  son de RF-66 (P1 a P4: casillas, textos, lead existente y banco del boletín) y ninguna toca el webhook ni los
  códigos; lo que cambia aquí es el rebote de S2 a S4 (C4), que el bloque de integración pidió corregir antes de
  construir (§2).

## 1. Objetivo
Que `POST /api/email/brevo` mida los eventos de los correos de S2, S3 y S4 igual que los de S1 y SE. Hoy esos
eventos se acusan con 200 sin escribir nada: no queda su fila en `correo_eventos`, el interés no se mueve y, lo más
grave, una baja o una queja de spam avisada por Brevo no retira el consentimiento de marketing (ley 21.719), y un
rebote duro no saca a nadie. El cambio es solo de servidor: la persona no ve nada distinto.

## 2. Contexto (fuentes)
- **Spec RF-97** (§2.7): reconocer las etiquetas `s2-e<n>`, `s3-e<n>` y `s4-e<n>` igual que las de S1 y SE, en
  `codigoCorreoDelEvento` y `secuenciaDelCodigo` (`src/lib/correos/secuencia-escritura.ts`). Sin migración:
  `correo_eventos.codigo` es texto libre. El enlace de baja del pie (`POST /api/email/baja`) sigue funcionando. Sus
  tres casos de prueba nombrados están en C1, C2 y C9.
- **Spec RF-36** (§2.6): webhook con `Authorization: Bearer <BREVO_WEBHOOK_TOKEN>`; lo que no es de una secuencia se
  acusa con 200 sin escribir. **RF-37**: la baja deja `correo_estado = baja` y `consentimiento_marketing = false`.
- **Spec RN-12** (§2.6): el clic cuenta desde 2 minutos después del envío y no en la baja ni en la política;
  clic en `/agendar` o 2 clics o más → `caliente`, otro clic → `tibio`. **RN-14**: spam y baja ponen el
  consentimiento en `false`.
- **Spec RN-27** (§2.7): la baja manda; un rebote no la pisa (C4 deja fuera `baja`).
- **Spec §2.7** (párrafo de entrada): diseño, textos y medición en `docs/campana-marketing/01-diseno-construccion.md`.
  **§2.7.1**: cada enlace lleva `utm_content=<código del correo>`, con los textos de ese diseño §6.
- **Diseño** `docs/campana-marketing/01-diseno-construccion.md`: §3 línea 120 (transición «cualquiera → fuera · Baja,
  rebote duro o queja de spam»), §6.1 a §6.3 (`s2-e1`, `s2-e2`, `s2-e3`), §6.4 (`s3-c<n>`), §6.5 (`s3-invita`), §6.6
  (`boletin-<aaaa-mm>`, el mismo para S4 y el pie), §6.7 (`aviso-asistencia`: «No es marketing»), §4 (fila
  `correo_ultima_apertura`) y §7 («Bajas por segmento»).
- **Choque de nombres (sin ⚠ en el mapa, encontrado al leer):** RF-97 llama a los códigos de S3 y S4 `s3-e<n>` y
  `s4-e<n>`; el diseño §6.4 a §6.6 los llama `s3-c<n>`, `s3-invita` y `boletin-<aaaa-mm>`. La spec del bloque 2
  (`01-spec-RF-65.md` §6 S1) construye S3 con `s3-e<n>`; la del bloque 3 (RF-66) nombra el boletín
  `boletin-<aaaa-mm>`. Esta spec no elige: el webhook reconoce las dos familias (C7, C8) y la duda sigue en §7 · P1
  (las respuestas del issue no la contestaron).
- **Rebote de S2 a S4 (corrección pedida por el bloque de integración):** `01-spec-INT-1.md` §7 P1 y su C5 y C6
  midieron que el filtro `correo_estado=eq.activo` que hoy lleva el rebote (`aplicarSalidaSe`,
  `secuencia-escritura.ts:410`) no calza con S2 ni S3: S3 no cambia el estado al enviar (`01-spec-RF-65.md` §6 S5 y
  S6) y está en curso con estado nulo, `terminado`, `agendo`, `activo` o `pausado`; en S2 el estado es `agendo` o
  `terminado`; el paso a `s3` no cambia el estado (`src/lib/correos/segmentos.ts:166-181`). Con ese filtro el rebote
  duro de S2 o S3 no cambiaría ninguna fila y S3 seguiría escribiendo a una dirección que rebota. Manda el diseño §3
  línea 120 («cualquiera → fuera»), dentro de RF-97 («igual que las de S1 y SE»: el rebote saca a quien sigue en su
  secuencia). C4 lo construye en este bloque, con el nombre de caso que fija `01-spec-INT-1.md` C6, para que la
  integración no tenga que deshacerlo.
- **Código medido hoy (FA-48, nada construido aún en esta tanda):** `secuencia-escritura.ts:696-739` solo acepta
  `^se-e[1-5]$` y `^s1-e[1-7]$`; `secuenciaDelCodigo` devuelve `se` para todo lo que no es S1; `salidaSe` (línea
  326) marca el rebote y la conversión con `soloActivo`; `codigoDeLaBaja` (líneas 378-381) rotula como `se` o
  `se-e<paso>` la baja de cualquier lead que no está en `s1`; `medirEventoSe` (línea 866) escribe
  `correo_ultima_apertura` solo para `s1`. `codigoCorreoS2` existe en `src/content/email-campana.ts:62`; los códigos
  de S3 y S4 los crean los bloques 2 y 3 de esta tanda.
- Origen: el bloque 3 de la tanda B (#152) quedó PARCIAL porque `codigoCorreoDelEvento` no reconocía `s2-e<n>`
  (`docs/campana-marketing/02-plan-construccion-tandas.md` §4, Tanda C).
- Skills: `plataforma-datos` (Supabase por PostgREST, email en el cuerpo y nunca en la URL; nunca HubSpot desde aquí)
  y `plataforma-automatizacion` (§Firmas y webhooks; n8n pone la etiqueta desde `salida.etiqueta`, `salidas.ts:273`).
- RO-03 no aplica (no hay textos nuevos). Sin ADR del tema. Sin adjuntos.

## 3. Alcance
**SÍ**
- Reconocer como códigos medidos `s2-e1` a `s2-e3`; los de S3 del diseño (`s3-c<n>`, `s3-invita`) y de la Spec
  (`s3-e<n>`); los de S4 del diseño (`boletin-<aaaa-mm>`) y de la Spec (`s4-e<n>`), en `tags` (lista) y en `tag`
  (texto o lista en JSON), como ya pasa con S1 y SE.
- Asociar cada código a su segmento (`s2`, `s3`, `s4`; `boletin-*` es `s4`) para el filtro del rebote duro.
- Rebote duro de un correo de S2, S3 o S4: saca a quien sigue en ese segmento y no tiene un estado de salida
  (`correo_estado` nulo, `activo`, `terminado`, `agendo` o `pausado`; nunca pisa `baja`, `rebote`, `queja` ni
  `convertido`). El rebote de S1 y SE y la conversión (RF-55) siguen con `correo_estado=eq.activo`.
- Clic que cuenta: fila en `correo_eventos` y `correo_clics`, `correo_ultimo_clic` e `interes` en `leads` (RN-12),
  con los mismos filtros de seguridad que S1.
- Queja de spam y baja avisadas por Brevo: `correo_estado` y `consentimiento_marketing = false`, sin condición de
  segmento ni de estado.
- Apertura de S2, S3 y S4: su fila en `correo_eventos` y `correo_ultima_apertura`, como S1.
- Una etiqueta que no es de ninguna secuencia medida (incluido `aviso-asistencia`) se sigue acusando con 200 sin
  llamar a nada.
- La baja por el enlace del pie (`POST /api/email/baja`) de un lead de `s2`, `s3` o `s4` deja su fila de
  `correo_eventos` con el código de su segmento y no con uno de SE; S1 y SE quedan como hoy.
- Supabase caído con un evento de S2, S3 o S4: 502 para que Brevo reintente, sin datos personales en el log.

**NO**
- Ninguna migración ni columna nueva (RF-97: `correo_eventos.codigo` es texto libre).
- Reactivar a quien está `pausado` en S3 cuando hace clic (RF-65, bloque 2 de esta tanda · Spec §2.7; está en el SÍ
  de `01-spec-RF-65.md`, «La reactivación»): aquí el clic solo queda escrito en `correo_ultimo_clic` y
  `correo_eventos`.
- Elegir o crear los códigos de S3 y S4, ni sus textos (RF-65 y RF-66, bloques 2 y 3 de esta tanda · Spec §2.7,
  §2.7.1).
- El formulario del pie, su alta por `POST /api/lead` y qué pasa con un lead que ya existe (RF-66, bloque 3 de esta
  tanda · Spec §2.7 · issue.md §Respuestas RF-66 · P1 a P3).
- Cambiar `codigoSeDelEvento`: sigue aceptando solo `se-e<n>` (prueba existente en
  `src/lib/correos/secuencia-escritura.test.ts:649-655`).
- Cambiar el filtro de la conversión del SaaS (`tipo = convertido`, RF-55) ni el rebote de S1 y SE.
- Tocar HubSpot, el adaptador `src/lib/proveedores/hubspot-crm.ts`, la cola `src/lib/salidas.ts`, el workflow
  `embudo-salidas` ni la ruta `src/app/api/email/brevo/route.ts` (ya pasa todo a `manejarEventoBrevo`).
- Medir el aviso de asistencia al dueño (`aviso-asistencia`): no es marketing (diseño §6.7).
- Cambiar los códigos, el filtro o la salida de S1 y SE: sus pruebas actuales siguen en verde sin editarlas.
- Refactorizar `medirEventoSe` o renombrarla.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/correos/secuencia-escritura.ts` | modificar | patrones de los códigos de S2, S3 y S4 en `codigoCorreoDelEvento`; `SecuenciaMedida` y `secuenciaDelCodigo` con `s2`, `s3` y `s4`; la condición del rebote de `aplicarSalidaSe` para `s2` a `s4`; apertura de S2 a S4 como la de S1; `codigoDeLaBaja` con el segmento |
| `src/lib/email/rutas.ts` | modificar | solo los comentarios que nombran las secuencias medidas (líneas 83 y 114-119); sin cambio de lógica |
| `src/lib/email/rutas.test.ts` | modificar | pruebas de C1 a C11 (un `describe` «RF-97 · …») |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 153`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos de todas las pruebas: Supabase simulado con `fetch` (como `mundoS1` de `rutas.test.ts`), lead
inventado `00000000-0000-4000-8000-000000000097` con email `persona@empresa-prueba.cl`, `correo_estado = activo`
(salvo que el caso diga otro), `correo_clics = 0`, `interes = frio` y `correo_ultimo_envio` 10 minutos antes del
evento; Bearer válido y `HUBSPOT_TOKEN` simulado presente. «La URL» de un `PATCH` se compara ya pasada por
`decodeURIComponent`.

- **C1** · Dado un lead en `s2` · Cuando llega a `manejarEventoBrevo` un evento `click` con `tags: ["s2-e1"]` y
  `link` a `https://sitio-prueba.cl/agendar?t=x` · Entonces responde 200; hay 1 POST a `/rest/v1/rpc/lead_correo_por_email`
  con cuerpo `{ p_email: "persona@empresa-prueba.cl" }`; 1 POST a `/rest/v1/correo_eventos` con cuerpo exacto
  `{ lead_id, codigo: "s2-e1", tipo: "clic", enlace, en }`; 1 PATCH a `/rest/v1/leads?id=eq.<uuid>` con
  `{ correo_clics: 1, correo_ultimo_clic: <fecha del evento>, interes: "caliente" }`; 0 llamadas a `api.hubapi.com` y
  ninguna URL contiene `@` ni `%40`
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RF-97 · C1 · un evento de `s2-e1` deja su fila en `correo_eventos`»
- **C2** · Dado un lead en `s3` · Cuando llega un evento `unsubscribed` con `tags: ["s3-e1"]`, y en otras pasadas con
  `["s3-c1"]` y con `["s3-invita"]` · Entonces cada uno responde 200, deja 1 fila en `correo_eventos` con su `codigo` y
  `tipo: "baja"`, y 1 PATCH cuya URL es exactamente `/rest/v1/leads?id=eq.<uuid>` (sin filtro de `correo_secuencia`
  ni de `correo_estado`) con cuerpo exacto `{ correo_estado: "baja", consentimiento_marketing: false }`
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RF-97 · C2 · la baja de un correo de S3 retira el consentimiento de marketing»
- **C3** · Dado un lead en `s2` y otro en `s4` · Cuando llega un evento `spam` con `tags: ["s2-e2"]` y otro con
  `tags: ["boletin-2027-01"]` · Entonces cada uno responde 200, deja su fila con `tipo: "queja"` y su `codigo`, y un
  PATCH a `/rest/v1/leads?id=eq.<uuid>`, sin filtro de segmento ni de estado, con cuerpo exacto
  `{ correo_estado: "queja", consentimiento_marketing: false }`
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RF-97 · C3 · una queja de S2 o del boletín retira el consentimiento»
- **C4** · Dado el lead en cada uno de estos casos: `s2` con `correo_estado = terminado` y `tags: ["s2-e2"]`; `s3`
  con estado nulo y `["s3-e1"]`; `s3` con `pausado` y `["s3-c1"]`; `s4` con `activo` y `["boletin-2027-01"]` ·
  Cuando llega `hard_bounce` a `manejarEventoBrevo` · Entonces cada caso responde 200 y hace 1 PATCH con cuerpo exacto
  `{ correo_estado: "rebote" }` cuya URL contiene `id=eq.<uuid>`, `correo_secuencia=eq.s2`, `eq.s3`, `eq.s3` y
  `eq.s4` (en ese orden de casos) y
  `or=(correo_estado.is.null,correo_estado.not.in.(baja,rebote,queja,convertido))`, y no contiene
  `correo_estado=eq.activo`; y con `["s1-e2"]` y con `["se-e2"]` la URL sigue conteniendo `correo_secuencia=eq.s1`
  o `correo_secuencia=eq.se` y `correo_estado=eq.activo`, sin `or=`
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RF-97 · C4 · el rebote duro saca a quien sigue en su segmento sin estado de salida»
- **C5** · Dado un lead en `s3` · Cuando llega `opened` con `tags: ["s3-e2"]` (y en otras pasadas con `["s2-e1"]` y
  `["boletin-2027-01"]`) · Entonces responde 200, deja 1 fila con `tipo: "apertura"` y su `codigo`, y 1 PATCH a
  `/rest/v1/leads?id=eq.<uuid>` con cuerpo exacto `{ correo_ultima_apertura: <fecha del evento> }`; ningún PATCH
  toca `correo_clics` ni `interes`
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RF-97 · C5 · la apertura de S2, S3 y S4 queda como la de S1»
- **C6** · Dado un lead en `s3` con `correo_ultimo_envio` 1 minuto antes del evento · Cuando llega `click` con
  `tags: ["s3-e1"]` y `link` a `https://sitio-prueba.cl/agendar?t=x` · Entonces responde 200, hay 1 búsqueda por RPC,
  0 POST a `correo_eventos` y 0 PATCH a `leads` (filtro de seguridad de RN-12)
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RF-97 · C6 · un clic de S3 a menos de 2 minutos no cuenta»
- **C7** · Dado un lead en `s4` · Cuando llega `click` con `tags: ["s4-e1"]` y `link` a `https://sitio-prueba.cl/blog`,
  y después `hard_bounce` con `tag: "s3-e1"` (texto) · Entonces el clic deja su fila con `codigo: "s4-e1"` y un PATCH
  con `{ correo_clics: 1, correo_ultimo_clic: <fecha>, interes: "tibio" }`; el rebote, un PATCH cuya URL contiene
  `correo_secuencia=eq.s3` (los nombres literales de RF-97)
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RF-97 · C7 · los códigos `s3-e<n>` y `s4-e<n>` de la Spec también se miden»
- **C8** · Dado cada código de esta lista: `s1-e1` a `s1-e7`, `se-e1` a `se-e5`, `codigoCorreoS2(1)` a
  `codigoCorreoS2(3)`, `s3-e1`, `s3-e12`, `s3-c1`, `s3-c12`, `s3-invita`, `s4-e1`, `boletin-2027-01`,
  `boletin-2027-12`, y además cada código de S3 y S4 que exporte `src/content/email-campana.ts` tras los bloques 2 y
  3 · Cuando se llama `codigoCorreoDelEvento({ tags: [codigo] })` y
  `codigoCorreoDelEvento({ tag: JSON.stringify([codigo]) })` · Entonces las dos devuelven exactamente `codigo`
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RF-97 · C8 · todo código que sale por la cola se reconoce en el webhook»
- **C9** · Dado un lead en `s3` · Cuando llega `click` (y en otra pasada `spam`) con `tags` igual a cada uno de
  `["aviso-asistencia"]`, `["s5-e1"]`, `["boletin"]`, `["boletin-2027-13"]` y `["s3-x"]` · Entonces cada uno responde
  200 y el `fetch` simulado no se llamó ninguna vez; y `codigoSeDelEvento({ tags: ["s2-e1"] })` es `null`
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RF-97 · C9 · una etiqueta desconocida se sigue acusando sin escribir»
- **C10** · Dado Supabase que responde 503 a toda llamada · Cuando llega `spam` con `tags: ["s3-e1"]` · Entonces
  responde 502, 0 PATCH a `leads`, y `logger.error` recibe un JSON con `evento: "email_supabase_fallido"` y
  `ruta: "/api/email/brevo"` que no contiene `persona@empresa-prueba.cl` ni el enlace
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RF-97 · C10 · Supabase caído con un evento de S3 responde 502»
- **C11** · Dado un token de baja válido (`firmarToken(<uuid>, "baja", <secreto>)`) y el PATCH de Supabase que devuelve
  la fila con `correo_secuencia = "s3"` y `correo_paso = 2` (en otras pasadas: `s2` con `correo_paso = null` y `s4`
  con `correo_paso = null`) · Cuando se llama `manejarBaja` · Entonces responde 200, el PATCH a
  `/rest/v1/leads?id=eq.<uuid>` lleva `{ correo_estado: "baja", consentimiento_marketing: false }` y la fila de
  `correo_eventos` es exactamente `{ lead_id, codigo: "s3", tipo: "baja" }` (`"s2"` y `"s4"` en las otras pasadas),
  nunca `se` ni `se-e2`; con `s1` y `correo_paso = 3` sigue siendo `s1-e3`, y con `se` y `correo_paso = 2`, `se-e2`
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RF-97 · C11 · la baja del pie de S2, S3 y S4 queda con el código de su segmento»

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible en producción):** con esto, cada baja, queja y rebote que Brevo avise de un correo
  de S2, S3 o S4 escribe en `leads` de Supabase producción (`correo_estado`, `consentimiento_marketing = false` en la
  baja y la queja) y el trigger `leads_crm_cambio` encola la copia al CRM. Es lo que la ley pide; el riesgo está al
  revés: un patrón que calce una etiqueta ajena (por ejemplo `aviso-asistencia`) retiraría el consentimiento de
  alguien que no lo pidió (C9 lo cubre), y con el filtro nuevo del rebote (C4) un rebote duro de S2 a S4 **sí cambia**
  a `rebote` a quien está en ese segmento con estado nulo, `terminado`, `agendo`, `activo` o `pausado`, y eso deja de
  escribirle. Lo contienen el filtro por `correo_secuencia` (un rebote de S3 no toca a quien ya pasó a SE) y la
  exclusión de `baja`, `rebote`, `queja` y `convertido`. El rebote no toca el consentimiento. Ninguna prueba toca
  Supabase, HubSpot ni Brevo de verdad. No hay escrituras al orquestador (n8n no cambia).
- **Nivel esperado:** por el script, **bajo** (`src/lib/correos/secuencia-escritura.ts` y `src/lib/email/rutas.ts` no
  están en `riesgo.reglas_proyecto` ni bajo `src/app/api/**`; los tests van aparte). Por juicio, la tanda entera es
  **alto**: `docs/campana-marketing/02-plan-construccion-tandas.md` línea 38 («Riesgo alto siempre»: correo
  saliente, privacidad y una secuencia viva que el gate no verifica), y RF-66 de esta tanda toca `POST /api/lead`.
  Lo subiría además tocar `src/lib/salidas.ts` (medio) o `n8n/workflows/**` (alto), que esta spec deja fuera.
- **Seguridad:** el webhook ya verifica el Bearer antes de leer el cuerpo (`rutas.ts:125-126`); este cambio no lo
  mueve. El email sigue viajando solo en el cuerpo del RPC.
- **S1** · Los correos de S3 y S4 llevan como etiqueta de Brevo su código: `embudo-salidas` la toma de
  `salida.etiqueta` (`src/lib/salidas.ts:273`) y el armado de S2 ya pone `etiqueta: codigo`
  (`src/lib/correos/secuencia-diagnostico.ts:431`); RF-65 · C1 pide `carga.etiqueta: "s3-e1"`. Si los bloques 2 o 3
  pusieran otra etiqueta, C8 lo detecta.
- **S2** · S2 tiene tres correos (`s2-e1` a `s2-e3`): Spec RF-64 y `secuencia-diagnostico.ts:227`.
- **S3** · La apertura de S2 a S4 escribe `correo_ultima_apertura` como la de S1 porque la copia al CRM de
  `iapro_email_ultima_apertura` vale para `s1` a `s4` (`src/lib/proveedores/hubspot-crm.ts:105` y `:156`; diseño §4,
  fila `correo_ultima_apertura`) y RF-97 pide tratarlos «igual que las de S1».
- **S4** · El código de la fila de una baja por el enlace, cuando el lead no está en `s1` ni en `se`, es el nombre de
  su segmento: es la convención que ya usa `codigoDeLaBaja` para S1 y SE sin paso (`secuencia-escritura.ts:379-380`)
  y la que deja leer el diseño §7 «Bajas por segmento». S2 a S4 no tienen un código por paso (RF-65 no escribe
  `correo_paso`, `01-spec-RF-65.md` §3 NO).
- **S5** · El bloque 4 se construye después de los bloques 2 y 3: los códigos de S3 y S4 que exporten ya existen
  cuando corre la prueba de C8. Si alguno quedó PARCIAL, C8 se cumple con la lista literal.
- **S6** · El filtro del rebote de S2 a S4 va en el `PATCH` (como el de hoy) y su conjunto de estados excluidos es
  `ESTADOS_FUERA` (`secuencia-escritura.ts:67`), el mismo que usan `segmentos.ts:132` y la entrada a SE; el `or` con
  `is.null` hace falta porque en PostgREST `not.in` no deja pasar el estado nulo. Fuente: diseño §3 línea 120 y
  `01-spec-INT-1.md` C5 y C6.

## 7. Preguntas abiertas
- P1 · ¿Los códigos (y `utm_content`) de los correos de S3 y S4 son los del diseño §6.4 a §6.6 (`s3-c<n>`,
  `s3-invita`, `boletin-<aaaa-mm>`) o los de RF-97 (`s3-e<n>`, `s4-e<n>`)? · **Bloquea:** no (el webhook reconoce las
  dos familias, C7 y C8; RF-65 construye S3 con `s3-e<n>` y RF-66 el boletín con `boletin-<aaaa-mm>`; queda por
  decidir si la otra familia se retira de la Spec o del diseño) · **Se resuelve con:** Spec RF-97 contra
  `docs/campana-marketing/01-diseno-construccion.md` §6.4 a §6.6, decisión de Sergio.

## 8. Fuera de la Spec
- Una prueba guardiana permanente que obligue a toda secuencia futura a registrar su código en el webhook (la
  propuso el revisor de riesgo de la tanda B como prevención): C8 la cubre para los códigos de hoy; extenderla a
  secuencias nuevas no lo pide la Spec.

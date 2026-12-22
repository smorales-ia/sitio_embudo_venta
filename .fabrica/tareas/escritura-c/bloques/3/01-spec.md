# Spec · bloque 3/6 · secuencia SE: entrada, mínimos y armado de 5 correos (tarea escritura-c)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-53 · C1». -->

- **Bloque:** 3/6 · **RF:** RF-53 · **Base:** no

---

<!-- 01-spec-RF-53.md -->
# Spec · tarea escritura-c · RF-53 · Secuencia de correo SE (5 correos) de la oferta `escritura`

Estado: LISTA

- **Interfaz:** `APP` · **Tipo:** feat · **Scope:** `embudo-iapro` · **Issue:** `escritura-c` (sin número en GitHub: la cabecera de `issue.md` explica por qué)
- **Tanda:** bloque 3 de 6 («secuencia SE: entrada, mínimos y armado de 5 correos»), solo RF-53.

## 1. Objetivo

Que un estudio que calificó en `/escritura/empezar`, aceptó recibir correos y no agendó reciba la secuencia SE de 5
correos (`se-e1` a `se-e5`) que la app decide y arma leyendo Supabase, y que n8n solo transporta por la cola de salida.
El estado de la secuencia queda únicamente en Supabase (`leads.correo_*`, `correo_eventos`), sin tocar la S1 del
Diagnóstico.

## 2. Contexto (fuentes)

- **Spec RF-53** (§6.6): quién entra, los días de cada correo, el mínimo entre correos, el horario hábil, los textos, los
  enlaces con token, la salida por la cola (`correo`, tipo `secuencia`) y la etiqueta `se-e<n>`.
- **Spec RN-11** (§2.6): los correos salen de lunes a viernes, de 9:00 a 18:00, hora de Chile.
- **Spec RN-13** (§2.6): los enlaces llevan token `<id>.<firma>` derivado de `N8N_HMAC_SECRET`, distinto para agendar y
  para la baja; ninguna URL lleva el email ni el nombre.
- **Spec RF-44** (§6.3) y **RN-16** (§6.3): la cola `salidas`, su clave idempotente, y que nadie se queda sin avanzar si
  Supabase o la red fallan.
- **Spec RN-15** (§6.3) y **RN-19** (§6.6): la app decide y n8n transporta; un lead está en una sola secuencia a la vez.
- **Spec §6.1** («El cerebro es Supabase», «Posicionamiento fijo»): nunca «IA que redacta», nunca proveedores de IA,
  nunca cifras sin validar.
- **Diseño** `docs/embudo-escritura/01-diseno-construccion.md` §12.7 (los 5 correos: código, cuándo, asunto literal,
  idea del cuerpo, rótulo del botón y pie legal igual a S1) y §6 (la pasada de la cola cada 10 min; horario hábil solo
  para el correo de marketing).
- **Skills de proyecto:** `plataforma-automatizacion` (la app decide, la cola `salidas`, la clave recalculable, los UTM
  de cada enlace, el guardián `n8n-sin-negocio.test.ts`), `plataforma-datos` (Supabase es el cerebro; el estado de SE
  vive solo en Supabase; PostgREST con `fetch`), `reglas-proyecto` (textos literales en `src/content/`, tuteo, español
  de Chile), `stack-app` (tests co-ubicados, `fetch` y reloj simulados).
- **Código medido** (premisa, FA-48): `src/lib/salidas.ts` ya tiene `encolarSalida`, `armarSalida` para `correo` (con
  `etiqueta`) y la pasada firmada `manejarPendientesSalidas`; `src/lib/avisos.ts` (RF-48) es el precedente de cómo se
  encola un correo; `src/content/email-s1.ts` tiene el armado en texto y HTML y el pie legal; `src/lib/email/secuencia.ts`
  tiene `enHorarioHabil` (RN-11) ya probado; `src/content/email-escritura.ts` hoy solo trae los correos de la cita
  (§12.6): **los cinco de §12.7 no existen**; `src/lib/email/token.ts` solo firma ids numéricos de HubSpot;
  `supabase/migrations/20261214120000_embudo_escritura.sql` ya trae `leads.correo_*`, `interes`, `citas` y
  `correo_eventos` (no hace falta migración nueva).

## 3. Alcance

**SÍ**

- Decidir en la app, leyendo Supabase, qué correo de SE le toca a cada lead de la oferta `escritura` (entrada, rama «no
  agendó», rama `demo_hecha`, mínimo de días y horario hábil).
- Armar los 5 correos con sus textos (asunto y botón literales del diseño §12.7), su pie legal igual al de la S1 y sus
  enlaces con token y UTM.
- Encolar cada correo como salida `correo` de tipo `secuencia`, con clave idempotente y etiqueta `se-e<n>`.
- Marcar en Supabase el envío: `leads.correo_secuencia`, `correo_paso`, `correo_estado`, `correo_ultimo_envio`
  (y `correo_clics = 0`, `interes = frio` en el primero) y una fila `correo_eventos` de tipo `enviado`.
- Correr esa pasada dentro de `POST /api/salidas/pendientes` (la que n8n ya llama cada 10 minutos), sin ruta ni workflow
  nuevos.
- Aceptar el id del lead de Supabase (uuid) en el token de los enlaces, sin cambiar los tokens numéricos de la S1.

**NO**

- Medir el clic, mover `interes` a `tibio` o `caliente` y su decaimiento a 7 y 30 días, y escribir en `correo_eventos`
  los eventos de Brevo (→ bloque 4 de la tanda, `01-spec-RN-20.md` · Spec RN-20 · `00-recepcion.md` §Bloques).
- La salida de la secuencia (agendó, convirtió, baja, rebote o spam), la baja global y el `consentimiento_marketing =
  false` (→ bloque 5 de la tanda, `01-spec-RN-19.md` · Spec RN-19 · `00-recepcion.md` §Bloques). Esta spec solo **lee**
  `correo_estado` para no escribirle a quien ya salió.
- Leer el token de un lead de Supabase en `/agendar` y en `/email/baja` (hoy resuelven el contacto en HubSpot): el
  camino de lectura va con la baja (→ bloque 5, `01-spec-RN-19.md` · Spec RN-19).
- El negocio en el CRM y sus movimientos (→ bloque 1, `01-spec-RF-51.md` · Spec RF-51) y las etapas que vuelven del CRM
  (→ bloque 2, `01-spec-RF-52.md` · Spec RF-52, RN-18).
- El parámetro `l=<token>` del enlace al SaaS y el propósito `saas` del token (→ Tanda D · Spec RF-54 ·
  `docs/embudo-escritura/02-plan-construccion-tandas.md` §4 «Tanda D», que le asigna `enlaces-saas.ts` «en landing,
  gracias, correos y respuestas»). En los correos el botón al SaaS usa el enlace sin token (S6).
- Tocar la secuencia S1 (`src/lib/email/secuencia.ts`, `src/lib/email/rutas.ts`, los textos de `src/content/email-s1.ts`,
  las propiedades `iapro_email_*` de HubSpot): sigue en HubSpot hasta TBD-20 (issue · Spec §2.6).
- Propiedades nuevas en HubSpot (D3, skill `plataforma-datos`), migraciones nuevas, workflows nuevos o cambios en
  `n8n/workflows/**` y `n8n/codigo/**`.
- Cambiar el límite de 50 salidas por pasada ni el de 5 intentos de la cola (Spec RF-44).
- Dependencias nuevas y refactor de `src/lib/salidas.ts` más allá del enganche de la pasada.

## 4. Archivos a tocar

| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/correos/secuencia-escritura.ts` | crear | Decisión pura (`siguienteCorreoSe`), armado de la salida (`armarSalidaSecuencia`) y la pasada (`pasadaSecuenciaEscritura`): lee `leads` con sus `citas` y `lead_eventos` por PostgREST, encola y marca |
| `src/lib/correos/secuencia-escritura.test.ts` | crear | Tests de C1..C14, con `fetch`, reloj y logger simulados |
| `src/content/email-escritura.ts` | modificar | Los 5 correos `se-e1..se-e5` (asunto y botón literales del diseño §12.7) y `armarCorreoSe(numero, datos)` |
| `src/content/email-s1.ts` | modificar | Exportar los ayudantes de armado ya existentes (escape, bloques, pie legal) para reutilizarlos; ningún texto de la S1 cambia |
| `src/lib/email/token.ts` | modificar | `firmarToken`/`leerToken` aceptan además el id uuid del lead de Supabase; los ids numéricos siguen igual |
| `src/lib/email/token.test.ts` | modificar | Caso del uuid y que un token de un uso no sirve para el otro |
| `src/lib/salidas.ts` | modificar | `manejarPendientesSalidas` recibe `sitio` y corre la pasada de la secuencia en la misma pasada (como ya hace con `crm`) |
| `src/lib/salidas.test.ts` | modificar | C13 y C14 (la pasada corre la secuencia; sin `sitio` sigue respondiendo 200) |
| `src/app/api/salidas/pendientes/route.ts` | modificar | Pasa `sitio: urlSitio()` y `secreto` a la pasada |

## 5. Criterios de aceptación

**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar escritura-c`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no se toca ninguna plantilla copia de producción).

**Del cambio:**

- **C1** · Dado un lead de `leads` con `oferta = escritura`, `calificacion = califica`, `consentimiento_marketing =
  true`, `correo_estado` vacío, `creado_en` hace 3 horas y ninguna fila de `citas` en estado `agendada` ni `hecha` ·
  Cuando corre `pasadaSecuenciaEscritura` un martes a las 10:00 de Chile · Entonces encola **una** salida con
  `destino = "correo"`, `tipo = "secuencia"`, `clave = "secuencia:<id del lead>:se-e1"`, `lead_id = <id del lead>` y una
  carga con `destinatario`, `asunto`, `html`, `texto`, `cabeceras` y `etiqueta = "se-e1"`, y la lectura de `leads` lleva
  `oferta=eq.escritura` y `limit=50`
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «C1 · quién entra a SE recibe se-e1»
- **C2** · Dado un lead por cada causa de exclusión (`oferta = diagnostico`; `calificacion = no_es_para_ti`;
  `consentimiento_marketing = false`; una `cita` en `agendada`; una `cita` en `hecha` sin `etapa_venta = demo_hecha`;
  `creado_en` hace 1 hora; `creado_en` hace 8 días; `correo_estado = baja`) · Cuando corre la pasada un martes a las
  10:00 de Chile · Entonces no se encola ninguna salida y no se escribe ninguna columna `correo_*` de esos leads
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «C2 · quién no entra a SE»
- **C3** · Dado el lead de C1 y la salida `secuencia:<id>:se-e1` ya encolada · Cuando corre la pasada otra vez 10 minutos
  después · Entonces vuelve a usar exactamente esa clave con `Prefer: resolution=ignore-duplicates`, el `PATCH` de
  `leads` deja `correo_secuencia = "se"`, `correo_paso = 1`, `correo_estado = "activo"`, `correo_ultimo_envio` = la hora
  de la pasada, `correo_clics = 0`, `interes = "frio"`, y se inserta una fila en `correo_eventos` con
  `codigo = "se-e1"` y `tipo = "enviado"`
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «C3 · idempotente por clave y marca en Supabase»
- **C4** · Dado un lead con `correo_secuencia = "se"`, `correo_estado = "activo"`, `correo_paso = 1` y
  `correo_ultimo_envio` hace 3 días · Cuando corre la pasada en horario hábil · Entonces encola
  `secuencia:<id>:se-e2` con etiqueta `se-e2` y deja `correo_paso = 2`; con `correo_ultimo_envio` hace 2 días no encola
  nada
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «C4 · se-e2 a los 3 días»
- **C5** · Dado un lead con `correo_paso = 2` y `correo_ultimo_envio` hace 7 días · Cuando corre la pasada en horario
  hábil · Entonces encola `secuencia:<id>:se-e3` y deja `correo_paso = 3` con `correo_estado = "terminado"`; con
  `correo_paso = 3` la pasada siguiente no encola nada (la rama «no agendó» quedó cerrada)
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «C5 · se-e3 a los 7 días y cierra la rama»
- **C6** · Dado un lead con `etapa_venta = "demo_hecha"`, su fila más reciente de `lead_eventos` con
  `etapa_venta = "demo_hecha"` hace 2 días, `correo_estado = "agendo"` (y también el caso `terminado`), sin
  `etapa_venta` posterior `prueba` ni `cliente` · Cuando corre la pasada en horario hábil · Entonces encola
  `secuencia:<id>:se-e4` con etiqueta `se-e4` y deja `correo_paso = 4` y `correo_estado = "activo"`; con
  `correo_estado = "baja"`, `"rebote"` o `"queja"` no encola nada
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «C6 · rama demo hecha manda se-e4»
- **C7** · Dado un lead con `correo_paso = 4` y `correo_ultimo_envio` hace 7 días · Cuando corre la pasada en horario
  hábil · Entonces encola `secuencia:<id>:se-e5` y deja `correo_paso = 5` con `correo_estado = "terminado"`; con
  `etapa_venta = "prueba"` no encola nada
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «C7 · se-e5 a los 7 días y nunca con prueba»
- **C8** · Dado un lead que pasó a `demo_hecha` hace 2 días y cuyo `correo_ultimo_envio` fue ayer · Cuando corre la
  pasada en horario hábil · Entonces no encola `se-e4`; con `correo_ultimo_envio` hace 2 días sí lo encola (mínimo de 2
  días entre correos)
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «C8 · nunca dos correos con menos de 2 días»
- **C9** · Dado el lead de C1 · Cuando corre la pasada un sábado a las 10:00, un martes a las 08:30 y un viernes a las
  18:30 de Chile · Entonces no encola ninguna salida ni escribe ninguna columna `correo_*`; a las 09:00 del martes sí
  encola `se-e1`
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «C9 · RN-11 horario hábil de Chile»
- **C10** · Dado `docs/embudo-escritura/01-diseno-construccion.md` §12.7 · Cuando se arman los cinco correos · Entonces
  el asunto de cada uno y el rótulo de su botón («Agendar una demo», «Agendar una demo», «Crear mi cuenta gratis»,
  «Crear mi cuenta gratis», «Agendar 15 minutos») están tal cual en §12.7, el pie legal trae el enlace de baja, el de la
  política de privacidad y los datos de `src/config/empresa.ts`, y ningún texto (asunto, HTML ni texto plano) contiene
  «IA que redacta» ni el nombre de un proveedor de IA (`OpenAI`, `Anthropic`, `Claude`, `GPT`, `Gemini`)
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «C10 · asuntos y botones literales del diseño §12.7»
- **C11** · Dado un lead con id `11111111-1111-4111-8111-111111111111`, nombre «Ana Prueba» y
  `N8N_HMAC_SECRET = "secreto-de-prueba"` · Cuando se arma `se-e1` con el sitio `https://ejemplo.cl` · Entonces el
  cuerpo trae `https://ejemplo.cl/agendar?t=<token>&utm_source=email&utm_medium=se&utm_campaign=secuencia-se&utm_content=se-e1`,
  el pie y la cabecera `List-Unsubscribe` traen `https://ejemplo.cl/email/baja?t=<token de baja>` con
  `List-Unsubscribe-Post: List-Unsubscribe=One-Click`, `leerToken(<token>, "agendar", "secreto-de-prueba")` devuelve el
  id del lead, ese mismo token con el uso `"baja"` devuelve `null`, y ninguna URL del correo contiene el email ni el
  nombre
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «C11 · enlaces con token y UTM, sin datos personales»
    y `src/lib/email/token.test.ts` › «C11 · firma y lee el id uuid de un lead de Supabase»
- **C12** · Dado el lead de C11 · Cuando se arman `se-e3` y `se-e4` · Entonces el botón apunta a
  `https://juridico.iapro.cl/crear-cuenta?origen=embudo&utm_source=email&utm_medium=se&utm_campaign=secuencia-se&utm_content=se-e3`
  (y `se-e4` con su propio `utm_content`), sin el parámetro `l=` y sin email ni nombre; y `se-e2` armado con el caso del
  estudio en `confirmado: false` trae el bloque genérico y no menciona Valparaíso
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «C12 · botón al SaaS sin token y caso solo confirmado»
- **C13** · Dado un lead cuyo nombre es `Ana <script>alert(1)</script>` · Cuando se arma cualquiera de los cinco
  correos · Entonces el HTML trae `&lt;script&gt;` y no contiene `<script>`
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «C13 · lo que viene del lead va escapado»
- **C14** · Dado que Supabase responde 500 al encolar la salida de `se-e1` · Cuando corre
  `POST /api/salidas/pendientes` con firma válida · Entonces la ruta responde 200 con las salidas `correo` y `social`
  que sí leyó, el lead queda sin `correo_paso` (se reintenta en la pasada siguiente) y el log trae
  `{"evento":"secuencia_no_encolada","clave":"secuencia:<id>:se-e1","lead_id":"<id>","codigo":"se-e1","status":500}`
  sin el email ni el nombre
  · **Verifica:** `src/lib/salidas.test.ts` › «C14 · si Supabase falla la pasada sigue y el lead no avanza»
- **C15** · Dado `urlSitio()` sin valor (sin `SITIO_URL` ni `RAILWAY_PUBLIC_DOMAIN`) · Cuando corre
  `POST /api/salidas/pendientes` con firma válida · Entonces responde 200 (nunca 503), no encola ninguna salida
  `secuencia` y el log trae `{"evento":"secuencia_sin_config","falta":"sitio"}`
  · **Verifica:** `src/lib/salidas.test.ts` › «C15 · sin sitio la cola sigue funcionando»
- **C16** · Dado el diff de la rama contra `dev` · Cuando se miran los textos de la S1 · Entonces
  `git diff origin/dev...HEAD -- 'src/content/email-s1.ts' ':(exclude).fabrica'` no muestra ninguna línea eliminada
  (ninguna que empiece con `-` fuera de la cabecera del diff) y `pnpm vitest run src/lib/email` queda en verde
  · **Verifica:** el comando de arriba y `pnpm vitest run src/lib/email`

## 6. Riesgos y supuestos

- **Riesgo de datos (irreversible):** un correo encolado se envía y no se puede retirar. Lo acotan la clave
  `secuencia:<id del lead>:se-e<n>` (recalculable, `ignore-duplicates`), los 5 intentos de la cola y el mínimo de 2 días.
  La pasada escribe en `leads` (`correo_*`, `interes`) e inserta en `salidas` y `correo_eventos` del proyecto real
  cuando corre en Railway; en los tests, `fetch` y el reloj van siempre simulados.
- **Riesgo de seguridad:** el token no lleva datos personales (RN-13) y `BREVO_API_KEY` no entra a la app (vive solo en
  n8n); los logs nombran la clave, el lead y el código, nunca el email, el nombre ni el cuerpo.
- **Nivel esperado: medio.** Ya suben solos `src/lib/salidas.ts` (`riesgo.reglas_proyecto`) y `src/app/api/**`
  (`herramientas[]`). Subiría a **alto** si apareciera una migración (`supabase/migrations/**`) o un cambio en
  `n8n/workflows/**` o `n8n/codigo/**`: esta spec no los toca.
- **S1** · Las columnas `leads.correo_*`, `interes`, `citas` y `correo_eventos` ya existen y están aplicadas en
  producción (`supabase/migrations/20261214120000_embudo_escritura.sql`, Spec RF-42 «construido»): no hace falta
  migración. `lead_eventos` registra cada cambio de `etapa_venta` por trigger y `service_role` puede leerla.
- **S2** · La pasada de SE corre dentro de `POST /api/salidas/pendientes` (cada 10 minutos), como ya corre la pasada
  `crm`: el diseño §13 no crea ninguna ruta nueva para la secuencia y §6 pone el horario hábil del correo de marketing
  del lado de la app. Así no hay workflow nuevo ni cambio en `embudo-salidas` (su etiqueta ya viaja en la carga,
  `armarSalida`).
- **S3** · El correo se encola **antes** de marcar el lead. Si el `PATCH` de `leads` falla, la pasada siguiente vuelve a
  intentar con la misma clave: no se manda dos veces (Spec RF-44) y el lead no se queda atrás para siempre.
- **S4** · La rama `demo_hecha` (se-e4 y se-e5) admite a quien ya había salido por agendar (`correo_estado = agendo`) o
  terminado la rama anterior, porque RF-53 dice «quien llega a `demo_hecha` sin `prueba` recibe `se-e4`» y a `demo_hecha`
  solo se llega habiendo agendado; «nadie revive» (RN-19) se aplica a `baja`, `rebote`, `queja` y `convertido`.
- **S5** · El momento desde el que se cuentan los 2 días de `se-e4` es la fila más reciente de `lead_eventos` con
  `etapa_venta = demo_hecha` (la cita en estado `hecha` no la escribe ninguna pieza de esta tanda).
- **S6** · El botón al SaaS de `se-e3` y `se-e4` usa `urlSaasEscritura` de `src/lib/enlaces-saas.ts` con `origen=embudo`
  y los UTM del correo, **sin** el parámetro `l=<token>`: ese enlace con token es RF-54 (Tanda D,
  `docs/embudo-escritura/02-plan-construccion-tandas.md` §4). Al llegar RF-54, el botón suma `l=` sin cambiar nada más.
- **S7** · El token de los enlaces de SE usa el id uuid del lead de Supabase, porque `leads` no guarda el id del contacto
  de HubSpot y el estado de SE vive solo en Supabase (Spec RF-53). Se mantiene la forma de RN-13 (`<id>.<firma>`), la
  clave derivada de `N8N_HMAC_SECRET` y los dos usos separados; los tokens numéricos de la S1 siguen válidos.
- **S8** · El correo se encola con `encolarSalida` directamente, como el precedente de RF-48 (`src/lib/avisos.ts`), y no
  con `ProveedorCorreo.enviar`: esa interfaz devuelve un `idExterno` de un envío, que en este camino lo hace n8n
  (skill `plataforma-automatizacion`, §Adaptadores).
- **S9** · El cuerpo de cada correo se redacta desde la «idea del cuerpo» de §12.7 (el diseño fija el asunto y el botón,
  no el párrafo), con el posicionamiento de §6.1 y sin ninguna cifra que el diseño no traiga. Sergio corrige en la
  revisión (`CLAUDE.md` §Cómo trabajar 7; issue §Respuestas: autorizó construir sin la pausa).
- **S10** · `se-e1` nombra el tiempo por operación con la respuesta `operaciones_mes` del propio lead y el «menos de 5
  minutos» que ya fija el asunto de §12.7; no inventa cuántas horas toma hoy una escritura («nunca cifras sin validar»,
  Spec §6.1).

## 7. Preguntas abiertas

- P1 · ¿El cuerpo redactado de los cinco correos queda como está o Sergio reescribe algún párrafo? · **Bloquea:** no ·
  **Se resuelve con:** el diseño §12.7 fija asunto, botón y la idea; lo demás se revisa en el PR (S9).
- P2 · `se-e1` promete «la cuenta: tiempo por operación hoy vs. con el sistema». ¿Con qué cifra de «hoy» se hace esa
  cuenta? · **Bloquea:** no · **Se resuelve con:** mientras no haya una cifra validada, se escribe sin número (S10,
  Spec §6.1 «nunca cifras sin validar»).
- P3 · ¿El caso del estudio de Valparaíso de `se-e2` ya está confirmado por el cliente? · **Bloquea:** no ·
  **Se resuelve con:** Spec RF-53 («el caso de `se-e2` solo con `confirmado: true`; mientras, el bloque genérico»),
  aplicado en C12.
- P4 · ¿La SE debe pausarse cuando `etapa_venta = perdido`? · **Bloquea:** no · **Se resuelve con:** RN-19 no lo nombra;
  esta spec no lo agrega y queda cubierto por la salida de la secuencia del bloque 5.

## 8. Fuera de la Spec

- Una vista o panel para ver en qué correo va cada lead (la Spec solo pide la vista `embudo_metrica`, RF-50).
- Reenviar un correo a mano o pausar la secuencia desde el CRM: la Spec no lo pide y HubSpot no automatiza nada por su
  cuenta (skill `plataforma-automatizacion`).
- Pasar la S1 del Diagnóstico al mismo modelo de Supabase: es TBD-20 y necesita su propio issue.

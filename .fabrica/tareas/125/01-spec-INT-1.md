# Spec · tarea 125 · INT-1 · integración de la tanda D (cierre en línea: enlace con token al SaaS y webhook de conversión)

Estado: LISTA

- **Interfaz:** `APP` · **Tipo:** feat · **Scope:** `embudo-iapro` · **Issue:** #125 (tanda D, bloque 3 de 3: integración)

## 1. Objetivo

Probar junto lo que los bloques 1 (RF-54) y 2 (RF-55 y RN-21) construyeron por separado: que un estudio que está en la
secuencia SE reciba el correo con el botón al SaaS firmado para él, haga clic, cree su cuenta y contrate, y que el
aviso del SaaS lo encuentre por ese mismo token, avance su etapa, lo saque de la secuencia y mueva su negocio en el CRM
una sola vez por etapa, sin que el SaaS reciba un dato personal ni el embudo cobre nada. No agrega comportamiento: une y
verifica. Es para Sergio, que ve la venta cerrada en línea sin tocar nada.

## 2. Contexto (fuentes)

- **Specs de la tanda** (esta spec las cita por `RF-xx · Cn` y no las redefine): `.fabrica/tareas/125/01-spec-RF-54.md`
  (bloque 1: `"saas"` en `USOS_TOKEN`, `enlaceEntradaSaas`, el botón de SE con `l`), `.fabrica/tareas/125/01-spec-RF-55.md`
  (bloque 2: `manejarConversion` y `POST /api/conversion`, tolerancia de 300 s solo en esa ruta, etapas, `mover_negocio`,
  salida `convertido` de SE, fila de `conversiones` al final) y `.fabrica/tareas/125/01-spec-RN-21.md` (bloque 2: sin
  cobro ni contraseñas, el SaaS no recibe datos personales).
- **Spec §6.7 · RF-54** (el enlace `<saasEscrituraUrl>/crear-cuenta?origen=embudo&l=<token>&utm_*`, token con propósito
  `saas` derivado de `N8N_HMAC_SECRET`; sin lead va sin `l`), **RF-55** (el webhook de conversión: firma con
  `CONVERSION_HMAC_SECRET` y 5 minutos de tolerancia, busca por token y si no por email, crea el lead, etapas,
  idempotente por `saas + evento + idExterno`, `lead_eventos`, salida `crm` y salida de la secuencia) y **RN-21** (el
  embudo no cobra ni crea cuentas; el SaaS solo recibe el token y los UTM). Leídas por el mapa, sin ⚠.
- **Spec §6.1** (decisión «El embudo no cobra ni crea cuentas»: entrega con un enlace con token y recibe por webhook) y
  **§6.2** (la ruta vive en `src/app/api/conversion/route.ts`).
- **Spec §6.5 · RF-51** (los cambios de `etapa_venta` a `prueba`, `cliente` o `perdido` por RF-55 mueven el negocio por la
  cola) y **RN-18** (las etapas solo avanzan; `perdido` también por RF-55 con `cuenta_cancelada`).
- **Spec §6.6 · RF-53** (correos SE con enlaces con token «al SaaS (RF-54)»; `se-e4` a quien llega a `demo_hecha` sin
  `prueba`, `se-e5` a los 7 días), **RN-19** (sale de SE quien crea la cuenta o contrata: `convertido`; nadie revive) y
  **RN-20** (un clic en el enlace del SaaS deja `caliente`).
- **Spec §6.3 · RF-42** (tabla `conversiones` con `unique (saas, evento, id_externo)`; triggers de `leads` que escriben
  `lead_eventos` y encolan la copia al CRM), **RF-44** (cola `salidas`, clave idempotente) y **RN-16** (si Supabase o el
  CRM fallan nadie se bloquea y nada se pierde). **Spec §4 · RNF-07** (`CONVERSION_HMAC_SECRET` solo en el servidor).
- **Spec §2.6 · RN-13** (token `<id>.<firma>` distinto por uso) y **RF-36** (el aviso de Brevo con su Bearer).
- **Diseño** `docs/embudo-escritura/01-diseno-construccion.md` §9 (el contrato embudo → SaaS: el SaaS conserva `l` y lo
  devuelve como `token`) y §15 (todo webhook se verifica sobre el cuerpo crudo antes de leerlo).
- **Skills de proyecto:** `plataforma-datos` (Supabase primero; el email nunca en la URL), `plataforma-automatizacion`
  (la cola `salidas`; el destino `crm` lo entrega la app; firmas y su tolerancia; la guardia
  `src/lib/n8n-sin-negocio.test.ts`), `reglas-proyecto` (la persona siempre avanza; ley 21.719), `stack-app` (sin sesión
  de usuario; tests co-ubicados en `src/lib/`; `fetch` y reloj simulados).
- **Código medido (premisa, FA-48, 22-dic-2026):**
  - `src/lib/integracion-seguimiento.test.ts` (tanda C) ya trae el modelo de Supabase en memoria (filtros de PostgREST,
    `rpc/lead_por_email` y `rpc/lead_correo_por_email`, triggers `leads_evento_cambio` y `leads_crm_cambio`), el
    `ProveedorCrm` doble por `vi.mock("@/lib/proveedores/elegir")` y las ayudas para llamar las rutas reales; no modela
    la tabla `conversiones` ni el `POST` a `leads`. Esta spec reutiliza ese patrón en un archivo nuevo.
  - `n8n/codigo/salidas.mjs` exporta `firmar(crypto, cuerpo, secreto, ahoraMs)` (mismo formato `t=…,v1=…` que
    `src/lib/firma.ts`) y `mensajeBrevoSalida` (`subject`, `htmlContent`, `textContent`, `headers`, `tags`).
  - `src/lib/correos/secuencia-escritura.ts`: `se-e3` y `se-e4` llevan el botón «Crear mi cuenta gratis» al SaaS
    (`src/content/email-escritura.ts:333` y `:350`); `marcaDelEnvio` deja `activo` tras `se-e4` y `terminado` tras
    `se-e3`; `siguienteCorreoSe` no manda nada a `prueba` ni `cliente` ni a un estado `convertido`; `transicionSe` saca de
    SE al `activo` que llegó a `prueba` o `cliente`; RN-20 mide un clic en el enlace del SaaS por su origen
    (`ORIGEN_SAAS`, línea 653).
  - `src/lib/salidas.ts`: `verificarEntrada` de `/api/salidas/*` usa `verificarFirma` sin tolerancia propia (180 s);
    `entregarNegocio` mueve el negocio con `crm.moverNegocio(crm_negocio_id, etapa)` y, sin `crm_negocio_id`, suma un
    intento con «El lead no tiene negocio en el CRM».
  - `src/lib/email/rutas.ts`: `leadDelToken` solo acepta el uso `agendar` (línea 535) y la baja solo el uso `baja`
    (línea 469).
  - `src/lib/conversion.ts`, `src/lib/conversion.test.ts`, `src/app/api/conversion/route.ts`, `src/lib/firma.test.ts` y
    `src/lib/enlaces-saas.test.ts` todavía no existen: los crean los bloques 1 y 2.
- **Spec y candado:** `docs/_md/**` está en la tabla `FIJAS` del candado del constructor (`.claude/hooks/candado.mjs:107`,
  «la Spec y las fuentes canónicas»), y la Spec define «construido» como «está en `main`» (Spec, portada, línea 18).
  Por eso esta spec no cambia la columna «Estado» (§3 NO y §6).
- **Issue #125**, cuerpo: requisitos RF-54, RF-55, RN-21; «La Spec §6.8 todavía los marca "pendiente": corrige ese
  estado» (RF-56 y RN-22, ya en producción por #106); `CONVERSION_HMAC_SECRET` generado en el test; sin migración nueva.
  El issue no trae «Respuestas»: ningún criterio cambia por ellas. Sin adjuntos.

## 3. Alcance

**SÍ**

- Un test de integración nuevo que recorre, con un modelo de Supabase en memoria (con la tabla `conversiones` y su llave
  única `saas + evento + id_externo`, el `POST` a `leads` y los triggers de alta y de cambio de `leads`), el
  `ProveedorCrm`, el reloj, el logger y `fetch` simulados, y las rutas reales (`/api/salidas/pendientes`,
  `/api/email/brevo`, `/api/email/baja` y `/api/conversion`), el camino completo de la tanda: correo `se-e4` con el botón
  al SaaS → clic medido → cuenta creada con el token del enlace → plan contratado → aviso repetido → cuenta cancelada.
- El camino de la visita anónima (el botón de la landing va sin `l`): la conversión encuentra al lead por email o lo
  crea, y eso no dispara ningún correo ni ningún movimiento de negocio.
- Las cuatro clases de integración (skill `spec-factory` §Tanda): `navegación` (C1), `estados` (C2 y C3), `permisos`
  (C4) y `documentos` (C5).
- Comprobar que la unión no duplica ni pierde: un aviso repetido del SaaS no escribe nada, cada etapa mueve el negocio
  una sola vez, `convertido` nunca recibe otro correo de SE y un Supabase o un CRM caídos no dejan la conversión a medias
  (C6).
- Comprobar que lo que la tanda no debía cambiar sigue en verde: las tandas A, B y C, la guardia de n8n y la tolerancia
  compartida de 180 s de las rutas de n8n (C4 y C7).

**NO**

- Rehacer o corregir un bloque: si un criterio de RF-54, RF-55 o RN-21 falla, se arregla en su bloque, no aquí.
- Cualquier comportamiento nuevo. Si para que dos bloques calcen faltara una regla, va a §7 como pregunta.
- Tocar `src/lib/enlaces-saas.ts`, `src/lib/email/token.ts`, `src/lib/conversion.ts`, `src/app/api/conversion/route.ts`,
  `src/lib/firma.ts`, `src/lib/correos/secuencia-escritura.ts`, `src/lib/salidas.ts`, `src/lib/email/rutas.ts`,
  `src/content/**`, `supabase/migrations/**`, `n8n/workflows/**` ni `n8n/codigo/**`: son de los bloques 1 y 2 o de
  tandas anteriores.
- Modificar `src/lib/integracion-seguimiento.test.ts`, `src/lib/integracion-escritura.test.ts` ni
  `src/lib/integracion-cerebro.test.ts`: sirven de red y se corren tal cual (C7). El nuevo test copia el modelo en memoria
  que necesita; no lo importa de otro test.
- Cambiar la columna «Estado» de RF-54, RF-55 y RN-21 (§6.7) o corregir la de RF-56 y RN-22 (§6.8) en
  `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`, y regenerar `docs/brain/spec-mapa.md`: `docs/_md/**` está bajo el
  candado del constructor (`.claude/hooks/candado.mjs:107`) y riesgo alto por contrato; además RF-54, RF-55 y RN-21 no
  estarán en `main` al cerrar el PR a `dev` (Spec, línea 18). Queda como paso del responsable (§6).
- Dar `l` a los botones de la landing, del descarte y de `/escritura/gracias`, o cambiar su destino (Spec RF-54; la spec
  de RF-54 lo deja en su §7 P1 y P2, sin respuesta): aquí solo se comprueba que siguen sin `l`.
- La página `/escritura/videos` y la regla de los scripts de Google (→ #106 · Spec §6.8 RF-56 y RN-22: ya construidas y
  en producción; no se vuelven a construir ni se vuelve a poner el desvío de `next.config.ts`).
- El párrafo de la política de privacidad sobre lo que el embudo recibe del SaaS (Spec §3 RF-60, tanda E sin número de
  issue, `docs/embudo-escritura/02-plan-construccion-tandas.md` §Tanda E): no se toca `content/legal/`.
- El lado del SaaS (`smorales-ia/SASS`, su propio issue) y la etiqueta de Google Ads (TBD-19).
- Llamar de verdad a HubSpot, a Brevo, al SaaS (`juridico.iapro.cl`) o al Supabase de producción, o poner
  `CONVERSION_HMAC_SECRET` en Railway: son pasos del responsable (§6).

## 4. Archivos a tocar

| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/integracion-conversion.test.ts` | crear | tests de C1 a C6: el recorrido de la tanda con Supabase en memoria (con `conversiones`), el `ProveedorCrm`, el reloj, el logger y `fetch` simulados, y las rutas reales |

## 5. Criterios de aceptación

**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 125`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/125/` · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (el diff no toca ninguna plantilla copia de producción).

**Datos de las pruebas** (inventados): lead `11111111-1111-4111-8111-111111111111` (`LEAD`), email
`cliente.prueba@ejemplo.cl`, nombre «Ana Prueba», estudio «Estudio Prueba», teléfono `+56911111111`, negocio `9001`;
Supabase `https://abcdefghijklmnopqrst.supabase.co`; sitio `https://ejemplo.cl`; `N8N_HMAC_SECRET` y
`CONVERSION_HMAC_SECRET` generados en el test con `randomBytes` (dos valores distintos, nunca escritos en el archivo),
`BREVO_WEBHOOK_TOKEN` inventado, sin `HUBSPOT_TOKEN` y sin `NEXT_PUBLIC_SAAS_ESCRITURA_URL` (el SaaS es
`https://juridico.iapro.cl`). Los cuerpos para `/api/conversion` se firman con `firmar` de `n8n/codigo/salidas.mjs` y
`CONVERSION_HMAC_SECRET`; los de `/api/salidas/pendientes`, con `N8N_HMAC_SECRET`. **Lead de partida** («el lead de
C1»): `oferta = "escritura"`, `calificacion = "califica"`, `consentimiento_marketing = true`, `etapa_venta = "demo_hecha"`,
`crm_negocio_id = "9001"`, `correo_secuencia = "se"`, `correo_paso = 1`, `correo_estado = "agendo"`,
`correo_ultimo_envio = 2026-12-17T13:00:00.000Z`, `correo_clics = 0`, `interes = "frio"`, `hubspot_sincronizado = false`,
creado 30 días antes, y una fila de `lead_eventos` con `etapa_venta = "demo_hecha"` del `2026-12-20T13:00:00.000Z`.
Las horas `13:00Z` a `14:10Z` son las 10:00 a 11:10 de Chile, en días hábiles (martes 22, miércoles 23, lunes 28 y
miércoles 30 de diciembre de 2026).

**Del cambio:**

- **C1** · Dado el lead de C1 · Cuando corren (1) `POST /api/salidas/pendientes` a las `2026-12-22T13:00:00.000Z` y otra a
  las `13:10`, (2) de la salida `correo` con `etiqueta = "se-e4"` que devuelve la segunda se toma, en su `texto`, la URL
  que empieza con `https://juridico.iapro.cl/` y su parámetro `l`, (3) llega a `POST /api/email/brevo`, con el Bearer
  correcto, `{"event":"click","email":"cliente.prueba@ejemplo.cl","tags":["se-e4"],"link":<esa URL>}` a las `13:30`, y
  (4) llega a `POST /api/conversion` a las `14:00` el cuerpo firmado
  `{"saas":"escritura","evento":"cuenta_creada","idExterno":"cuenta-prueba-1","email":"cliente.prueba@ejemplo.cl","token":<ese l>}`
  · Entonces la URL es exactamente
  `https://juridico.iapro.cl/crear-cuenta?origen=embudo&l=<l>&utm_source=email&utm_medium=se&utm_campaign=secuencia-se&utm_content=se-e4`;
  tras el clic el lead queda con `interes = "caliente"` y `correo_clics = 1`; la conversión responde
  `{ status: 200, body: { ok: true } }` y en esa llamada no hay ninguna petición a `…/rest/v1/rpc/lead_por_email` (el
  lead se encontró por el token del enlace) y el lead queda con `etapa_venta = "prueba"` y `correo_estado = "convertido"`
  · **Integración:** navegación (une RF-54 · C5 con RN-20 de la tanda C y con RF-55 · C9 y C16; el «salto» es el enlace
  del correo al SaaS y su vuelta por el webhook, ver §6 S1) · **Verifica:** `src/lib/integracion-conversion.test.ts` ›
  «INT-1 · C1 · del botón del correo al SaaS y de vuelta por el token»
- **C2** · Dado el lead de C1 después de los pasos de C1 · Cuando corren, en este orden, `POST /api/salidas/pendientes`
  a las `2026-12-22T14:10:00.000Z`; `POST /api/conversion` con `evento: "plan_contratado"`, `idExterno: "pago-prueba-1"`,
  `plan: "mensual"` y el mismo `token` a las `2026-12-23T13:00:00.000Z`; la pasada de las `13:10`; el mismo cuerpo de
  `plan_contratado` otra vez, con firma nueva, a las `13:20`; `POST /api/conversion` con `evento: "cuenta_cancelada"`,
  `idExterno: "cuenta-prueba-1"` y el mismo `token` a las `2026-12-28T13:00:00.000Z`; la pasada de las `13:10`; y una
  última pasada a las `2026-12-30T13:00:00.000Z` · Entonces el lead recorre `etapa_venta`: `demo_hecha` → `prueba` →
  `cliente` → `perdido` y termina con `saas_plan = "mensual"`, `correo_estado = "convertido"` y `correo_paso = 4`;
  `lead_eventos` del lead tiene exactamente cuatro filas, con `etapa_venta` en orden `demo_hecha`, `prueba`, `cliente` y
  `perdido`; `conversiones` tiene exactamente tres filas (`cuenta_creada`/`cuenta-prueba-1`, `plan_contratado`/`pago-prueba-1`
  y `cuenta_cancelada`/`cuenta-prueba-1`, todas con `saas = "escritura"`); las salidas del lead cuya clave no empieza con
  `crm:` son exactamente `secuencia:<LEAD>:se-e4`, `mover_negocio:<LEAD>:prueba`, `mover_negocio:<LEAD>:cliente` y
  `mover_negocio:<LEAD>:perdido`, las tres de `mover_negocio` en estado `hecha`; `moverNegocio` del CRM doble recibió
  exactamente `("9001", "prueba")`, `("9001", "cliente")` y `("9001", "perdido")`, en ese orden, y `crearNegocio` ninguna
  llamada; el aviso repetido de las `13:20` responde `{ status: 200, body: { ok: true } }` sin ningún `POST` ni `PATCH` a
  Supabase; la pasada del 30 (cuando sin conversión le tocaría `se-e5`) no encola ninguna salida `correo` para el lead;
  cada respuesta de `/api/conversion` es exactamente `{ ok: true }`; y en toda la prueba ninguna llamada a `fetch` va a
  `juridico.iapro.cl`, a un host que contenga `mercadopago`, a `api.hubapi.com`, a `api.brevo.com` ni a
  `graph.facebook.com` · **Integración:** estados (une RF-55 · C8, C9, C11, C13, C15, C16 y C17 con RF-51 y RN-18 de la
  tanda C, RN-19 y RN-21 · C4 y C5) · **Verifica:** `src/lib/integracion-conversion.test.ts` › «INT-1 · C2 · la venta
  recorre prueba, cliente y perdido, y el negocio se mueve una vez por etapa»
- **C3** · Dado, en un escenario, el lead de C1 pero con `etapa_venta = "demo_agendada"` y, en otro, una base sin ningún
  lead con `cliente.prueba@ejemplo.cl`, y el enlace anónimo `enlacePruebaEscritura("?utm_source=ig&utm_content=reel-1")`
  (el botón de la landing) · Cuando llega a `POST /api/conversion`, firmado, un `cuenta_creada` sin `token` (en el
  segundo escenario con `privacidadAceptadaEn: "2026-12-22T13:58:00.000Z"`) y después corre `POST /api/salidas/pendientes`
  a las `2026-12-22T14:10:00.000Z` · Entonces el enlace anónimo no tiene el parámetro `l`; en el primer escenario hay un
  `POST` a `…/rest/v1/rpc/lead_por_email` con cuerpo `{ "p_email": "cliente.prueba@ejemplo.cl" }`, el lead queda en
  `prueba` y se encola `mover_negocio:<LEAD>:prueba`; en el segundo, `leads` suma exactamente una fila con
  `email = "cliente.prueba@ejemplo.cl"`, `oferta = "escritura"`, `consentimiento_marketing = false`,
  `privacidad_aceptada_en = "2026-12-22T13:58:00.000Z"` y `etapa_venta = "prueba"`, y para ese lead no hay ninguna salida
  cuya clave no empiece con `crm:` (ni `mover_negocio` ni `secuencia`), tampoco después de la pasada; en ninguno de los dos
  una URL pedida contiene `cliente.prueba` ni `%40` · **Integración:** estados (une RF-54 · C3 y C7 con RF-55 · C10 y C18 y
  su S8) · **Verifica:** `src/lib/integracion-conversion.test.ts` › «INT-1 · C3 · la visita anónima se une por email o
  crea el lead sin correos ni negocio»
- **C4** · Dado el lead de C1 y el `l` de su correo `se-e4` (obtenido como en C1) · Cuando se llaman (a)
  `POST /api/conversion` con el cuerpo de C1 firmado con `N8N_HMAC_SECRET`, (b) `POST /api/salidas/pendientes` firmado
  con `CONVERSION_HMAC_SECRET`, (c) `POST /api/conversion` con el cuerpo de C1 firmado con `t` = ahora − 200 s y
  `POST /api/salidas/pendientes` firmado con `t` = ahora − 200 s, (d) `POST /api/conversion` sin `CONVERSION_HMAC_SECRET`
  en el ambiente, (e) `leadDelToken(<l>, …)` con `N8N_HMAC_SECRET` y Supabase configurado y (f) `POST /api/email/baja` con
  `t = <l>` desde la página (`origen=pagina`) · Entonces (a) y (b) responden 401 sin ninguna llamada a
  `https://abcdefghijklmnopqrst.supabase.co`; en (c) la conversión responde 200 y la pasada responde 401 (los 300 s valen
  solo para `/api/conversion`); (d) responde 503 sin ninguna llamada a Supabase; (e) devuelve `{ ok: false }`, sin leer
  el lead (un token `saas` no abre la agenda); y (f) no deja ningún `PATCH` a `…/rest/v1/leads` y el lead sigue con
  `consentimiento_marketing = true` (un token `saas` no da de baja) · **Integración:** permisos (une RF-55 · C1, C2 y C3
  con RF-54 · C4 y con las puertas de n8n y de la baja de la tanda C; esta interfaz no tiene rol ni sesión, ver §6 S2) ·
  **Verifica:** `src/lib/integracion-conversion.test.ts` › «INT-1 · C4 · cada puerta exige su secreto y el token saas
  solo sirve para la conversión»
- **C5** · Dado el lead de C1 · Cuando la salida `correo` de `se-e4` que devuelve la segunda pasada de C1 se pasa por
  `mensajeBrevoSalida` de `n8n/codigo/salidas.mjs` y después corren los cuatro avisos de C1 y C2 · Entonces el mensaje
  para Brevo tiene `subject` = «Tu operación, ahora en tu cuenta», `tags` = `["se-e4"]`, `headers` con
  `List-Unsubscribe` y `List-Unsubscribe-Post`; su `textContent` contiene la URL de entrada de C1 y su `htmlContent` la
  contiene con `&` o con `&amp;`; el `l` de esa URL cumple `leerToken(l, "saas", N8N_HMAC_SECRET) === LEAD` y
  `leerToken(l, "agendar", N8N_HMAC_SECRET) === null`, y el `t` del enlace de baja del encabezado `List-Unsubscribe` es
  distinto de `l`; ninguna URL de `https://juridico.iapro.cl` del correo contiene `@`, `%40`, `cliente.prueba`,
  `Ana%20Prueba`, `Ana+Prueba` ni `911111111`; y ningún aviso del SaaS (C1 y C2) encola una salida con destino `correo` o
  `social` · **Integración:** documentos (une RF-54 · C5 y RN-21 · C1 con RF-53 de la tanda C y RF-44) · **Verifica:**
  `src/lib/integracion-conversion.test.ts` › «INT-1 · C5 · el correo con el botón al SaaS sale armado para Brevo y la
  conversión no dispara correos»
- **C6** · Dado el lead de C1 tras los pasos (1) a (3) de C1 · Cuando (a) el `POST` a `…/rest/v1/conversiones` responde
  500 dos veces al primer aviso `cuenta_creada` y el SaaS manda el mismo cuerpo otra vez, con firma nueva, a las `14:05`;
  y (b) en la pasada de las `14:10` `moverNegocio` rechaza con `new Error("HubSpot respondió 500 al mover el negocio")` y
  en la pasada de las `14:20` responde bien · Entonces el primer aviso responde `{ status: 502, body: { ok: false } }` y el
  reintento `{ status: 200, body: { ok: true } }`; al final `conversiones` tiene exactamente una fila de
  `cuenta_creada`/`cuenta-prueba-1`, `lead_eventos` una sola fila `prueba` para el lead y la cola una sola salida
  `mover_negocio:<LEAD>:prueba`; la pasada de las `14:10` responde 200 y deja esa salida `pendiente` con `intentos = 1`, y
  la de las `14:20` la deja `hecha` con `moverNegocio` llamado dos veces en total, las dos con `("9001", "prueba")`; y
  ninguna línea que recibió el logger en todo el caso contiene `cliente.prueba@ejemplo.cl`, «Ana Prueba», el valor de `l`
  ni el de ninguno de los dos secretos · **Verifica:** `src/lib/integracion-conversion.test.ts` › «INT-1 · C6 · con
  Supabase o el CRM caídos la conversión se completa sin duplicar»
- **C7** · Dado el diff de la rama contra la de integración · Cuando corren
  `pnpm vitest run src/lib/integracion-conversion.test.ts src/lib/integracion-seguimiento.test.ts src/lib/integracion-escritura.test.ts src/lib/integracion-cerebro.test.ts src/lib/n8n-sin-negocio.test.ts src/lib/enlaces-saas.test.ts src/lib/conversion.test.ts src/lib/firma.test.ts src/lib/email src/lib/correos src/lib/salidas.test.ts src/lib/salidas-rutas.test.ts src/lib/crm-etapas.test.ts src/lib/calendly-webhook.test.ts src/lib/escritura.test.ts`
  y `git diff origin/dev...HEAD -- 'src/lib/integracion-seguimiento.test.ts' 'src/lib/integracion-escritura.test.ts' 'src/lib/integracion-cerebro.test.ts' 'src/lib/n8n-sin-negocio.test.ts' ':(exclude).fabrica'`
  · Entonces el primero termina sin ningún `failed` (incluidos `integracion-escritura.test.ts` › «C5 · ninguna pieza del
  navegador importa el servidor ni lee un secreto» y «C15 · los tres botones de prueba gratis usan la misma URL del SaaS
  sin datos personales») y el segundo no imprime nada: la tanda no rompió las tandas A, B y C ni cambió sus redes
  · **Verifica:** los dos comandos exactos de arriba

## 6. Riesgos y supuestos

- **Riesgo de datos (irreversible):** esta spec no escribe en ninguna parte: su único archivo es un test con `fetch`, el
  reloj y el logger simulados y un Supabase **en memoria**; nunca toca el proyecto `embudo-iapro` de producción, el
  portal `52065410` de HubSpot, el n8n **iapro · PRODUCCIÓN** ni el SaaS. Lo irreversible lo traen los bloques: RF-55
  inserta en `leads` y en `conversiones` (donde `service_role` solo tiene `select, insert`: una fila mala se queda) y
  encola movimientos de negocio hacia HubSpot; RF-54 cambia el botón de los correos `se-e3` y `se-e4` que salen por la
  cola. Esta spec existe para medir que nada se escribe ni se mueve dos veces (C2, C6).
- **Riesgo de seguridad:** ninguno nuevo. Los dos secretos se generan en el test; C4 prueba que cada puerta solo acepta
  su secreto y que la ventana de 300 s no se extiende a las rutas de n8n; C5 y C6 prueban que el enlace y los logs no
  llevan el email, el nombre, el token ni un secreto.
- **Nivel esperado: medio** para la tanda completa: lo fija `src/app/api/conversion/route.ts` (`src/app/api/**`, capa de
  servidor) y el juicio de `plataforma-automatizacion` («un Route Handler nuevo que reciba webhooks → al menos medio»);
  este bloque por sí solo sería `bajo` (un test co-ubicado) y no baja el de la tanda. Lo subiría a **alto** tocar
  `docs/_md/**` (el cambio de «Estado», que esta spec deja fuera), `supabase/migrations/**`, `n8n/**`, `content/legal/**`
  o un `CLAUDE.md`; ninguno está en §4 de ninguna spec de la tanda. El revisor-riesgo puede subirlo por juicio si
  considera que el botón de los correos SE es «lo que sale por la cola».
- **Pasos del responsable (Sergio), fuera del PR:**
  1. Cuando la tanda llegue a `main`: en la Spec, columna «Estado» de RF-54, RF-55 y RN-21 (§6.7) a «construido» con la
     fecha, y corregir RF-56 y RN-22 (§6.8) a «construido», como pide el issue; después `pnpm spec:mapa` en el mismo
     commit. Lo hace una sesión suya: la fábrica no puede escribir `docs/_md/**`.
  2. `CONVERSION_HMAC_SECRET` en Railway → proyecto `embudo-iapro` → ambiente `production` → servicio de la app →
     «Variables» → «New Variable», con el mismo valor que en el SaaS, **después** de publicar el párrafo de privacidad de
     RF-60 (tanda E). Hasta entonces la ruta responde 503 y no guarda nada.
  3. Crear el issue del lado del SaaS en `smorales-ia/SASS` (plan de tandas §5, último issue) si aún no existe.
- **S1 · `navegación` sin pantallas:** la tanda no crea ni cambia pantallas (RF-54 deja igual la landing, el descarte y
  `/escritura/gracias`), así que la clase `navegación` se verifica con el único salto real que la tanda agrega: el botón
  del correo `se-e4` lleva al SaaS con `l`, y el SaaS lo devuelve como `token` en el webhook (diseño §9; RF-55 «busca el
  lead por token»). Que el SaaS conserve `l` lo construye su propio issue y no se puede verificar aquí.
- **S2 · `permisos` sin roles:** esta interfaz no tiene sesión de usuario ni roles (skill `stack-app` §Pantalla y
  servidor), así que la clase `permisos` se verifica con lo que protege cada puerta: la firma con su secreto y su
  tolerancia, y la separación de usos del token (C4), como hizo la integración de la tanda C.
- **S3 · El orden de los bloques es 1 → 2:** el test usa `enlaceEntradaSaas` (RF-54) solo a través del correo que arma la
  pasada, y `manejarConversion` (RF-55) solo a través de su ruta. Si un bloque quedó PARCIAL, el criterio que lo une falla
  y lo dice: no se arregla aquí (§3 NO).
- **S4 · El modelo en memoria no es la base:** la llave única de `conversiones` y los triggers `leads_evento_alta`,
  `leads_crm_alta`, `leads_evento_cambio` y `leads_crm_cambio` se simulan en el test, como ya hace
  `src/lib/integracion-seguimiento.test.ts`; su texto real está en las migraciones ya aplicadas
  (`supabase/migrations/20261214120000_embudo_escritura.sql`, `supabase/migrations/20261128200000_leads.sql`). Si el
  modelo y la migración se separan, manda la migración.
- **S5 · `perdido` no revive la secuencia:** tras `cuenta_cancelada` el lead queda `convertido` en SE (RN-19: «nadie
  revive») y no vuelve a recibir correos (C2, pasada del 30). Que la cancelación lo saque también de SE cuando todavía
  estaba `activo` es la P1 de la spec de RF-55, sin respuesta: C2 no depende de ella porque el lead ya salió por
  `cuenta_creada`.
- **S6 · El clic en el SaaS cuenta como `caliente`:** RN-20 compara el origen del enlace con el de `SAAS_ESCRITURA_URL`;
  RF-54 solo agrega la ruta, `l` y los UTM, así que el origen no cambia (C1). Fuente: `01-spec-RF-54.md` §3 NO, última
  línea.

## 7. Preguntas abiertas

- P1 · El issue pide corregir el «Estado» de RF-56 y RN-22 en Spec §6.8 y la tanda deja hechos RF-54, RF-55 y RN-21, pero
  la fábrica no puede escribir `docs/_md/**` (candado del constructor). ¿Lo hace una sesión tuya al pasar la tanda a
  `main`, junto con las filas de la tanda C (RF-51, RF-52, RN-18, RF-53, RN-19, RN-20), que también siguen
  «pendiente»? · **Bloquea:** no · **Se resuelve con:** Spec, portada línea 18 («construido» = está en `main`) y
  `.claude/hooks/candado.mjs:107`; queda en §6 como paso del responsable.
- P2 · Un lead que convierte después de recibir `se-e3` (el último de la rama «no agendó») queda con
  `correo_estado = "terminado"`, no `convertido`, porque RF-55 solo saca de SE a un `activo`. No recibe más correos igual
  (`siguienteCorreoSe` no manda nada a `prueba` ni `cliente`), pero la métrica de «qué correo trajo la conversión» no lo
  distingue. ¿Basta así? · **Bloquea:** no · **Se resuelve con:** Spec RN-19 (solo pide sacar de SE) y RF-50 (la vista
  `embudo_metrica` no mira la secuencia).

## 8. Fuera de la Spec

- Una prueba de extremo a extremo con el SaaS real (`juridico.iapro.cl`), HubSpot, Brevo o el Supabase de producción: la
  fábrica nunca habla con producción (skills `plataforma-datos` y `plataforma-automatizacion`) y la Spec no pide ese
  ambiente.
- Un aviso a Sergio cuando llega una conversión (correo o mensaje): la Spec no lo pide (igual que la spec de RF-55 §8).
- Una medición de «qué correo trajo la cuenta» (análoga a `correo_agendo_desde`): RN-19 y RN-20 no la piden (ver P2).

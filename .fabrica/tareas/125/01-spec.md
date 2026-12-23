# Spec · bloque 3/3 · integración (tarea 125)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «INT-1 · C1». -->

- **Bloque:** 3/3 · **RF:** INT-1 · **Base:** no

---

<!-- 01-spec-INT-1.md -->
# Spec · tarea 125 · INT-1 · integración de la tanda D (cierre en línea: enlace con token al SaaS y webhook de conversión)

Estado: LISTA

- **Interfaz:** `APP` · **Tipo:** feat · **Scope:** `embudo-iapro` · **Issue:** #125 (tanda D, bloque 3 de 3: integración)
- **Vuelta de respuestas:** reescrita entera con la sección «Respuestas» de `issue.md` (DF-047). Aplican a esta spec
  INT-1 · P1 y P2, RN-21 · P1 y P2, RF-54 · P1 y P2 y RF-55 · P1, P2 y P3, todas ya aplicadas también en las specs de
  los bloques 1 y 2.

## 1. Objetivo

Probar junto lo que los bloques 1 (RF-54) y 2 (RF-55 y RN-21) construyeron por separado. Un estudio que está en la
secuencia SE recibe el correo con el botón al SaaS firmado para él, hace clic, crea su cuenta y contrata. El aviso del
SaaS lo encuentra por ese token, avanza su etapa, lo saca de la secuencia y crea o mueve su negocio en el CRM una sola
vez por etapa. La visita anónima (landing, `/escritura/gracias`, descarte) llega sin token y se une por email. El SaaS no
recibe ningún dato personal y el embudo no cobra nada. No agrega comportamiento: une y verifica. Es para Sergio, que ve en
el pipeline la venta cerrada en línea, con demo o sin ella, sin tocar nada.

## 2. Contexto (fuentes)

- **Specs de la tanda** (esta spec las cita por `RF-xx · Cn` y no las redefine):
  - `.fabrica/tareas/125/01-spec-RF-54.md` (bloque 1): `"saas"` en `USOS_TOKEN`, `enlaceEntradaSaas`, el botón de los
    correos `se-e3` y `se-e4` con `l` (C5), y los botones de `/escritura/gracias` y del descarte hacia
    `crear-cuenta?origen=embudo` sin `l`, con `utm_content` `escritura-gracias` (C9) y `escritura-descarte` (C8).
  - `.fabrica/tareas/125/01-spec-RF-55.md` (bloque 2): `manejarConversion` y `POST /api/conversion`, tolerancia de
    300 s solo en esa ruta (C3, C4), etapas (C9 a C14), `mover_negocio` con negocio (C15), salida `negocio` sin negocio
    (C16, C19), salida `convertido` de SE solo para `cuenta_creada` y `plan_contratado` (C17), 422 sin privacidad (C20),
    fila de `conversiones` al final (C18).
  - `.fabrica/tareas/125/01-spec-RN-21.md` (bloque 2): sin cobro ni contraseñas, el SaaS no recibe datos personales, 503
    sin secreto (C6) y la Spec sin cambios en la rama (C7).
- **Respuestas de Sergio** (`issue.md` §Respuestas), que mandan sobre la versión anterior de esta spec:
  - **INT-1 · P1:** el cambio de «Estado» en la Spec lo hace una sesión de Sergio al publicar la tanda a `main`, junto
    con las filas pendientes de la tanda C (RF-51, RF-52, RN-18, RF-53, RN-19, RN-20) y la corrección de RF-56 y RN-22 en
    §6.8; queda en §6 como paso del responsable con la lista exacta de filas (C8 y §6).
  - **INT-1 · P2:** basta así. Quien convierte después de `se-e3` queda `terminado`, no recibe más correos y la conversión
    queda en `conversiones` y en `lead_eventos` (C7).
  - **RN-21 · P1:** ni INT-1 ni ningún bloque tocan `docs/_md/**` ni corren `pnpm spec:mapa` (C8).
  - **RN-21 · P2:** primero el párrafo de RF-60 en `content/legal/privacidad.md`, después `CONVERSION_HMAC_SECRET` en
    Railway production; mientras tanto la ruta responde 503 (C4 (d) y §6).
  - **RF-54 · P1 y P2:** `/escritura/gracias` y el descarte van sin `l`, a `crear-cuenta?origen=embudo&utm_*` con
    `utm_content` `escritura-gracias` y `escritura-descarte` (C3).
  - **RF-55 · P1:** `cuenta_cancelada` no saca de SE (C2).
  - **RF-55 · P2:** sin `crm_negocio_id`, `cuenta_creada` y `plan_contratado` encolan la salida `negocio`
    (`negocio:<lead.id>`, carga `{ etapa }`); con `cuenta_cancelada` y sin negocio, nada. Amplía RF-51 (C3 y C7; §6 S7).
  - **RF-55 · P3:** `privacidadAceptadaEn` es obligatorio cuando el lead no existe; 422 sin escribir (C3).
- **Spec §6.7 · RF-54** (enlace `<saasEscrituraUrl>/crear-cuenta?origen=embudo&l=<token>&utm_*`, token con propósito
  `saas` derivado de `N8N_HMAC_SECRET`; sin lead va sin `l`; lo usan la landing, el descarte, `/escritura/gracias` y los
  correos SE), **RF-55** (firma con `CONVERSION_HMAC_SECRET` y 5 minutos de tolerancia, busca por token y si no por
  email, crea el lead, etapas, idempotente por `saas + evento + idExterno`, `lead_eventos`, salida `crm` y salida de la
  secuencia) y **RN-21** (el embudo no cobra ni crea cuentas; el SaaS solo recibe el token y los UTM). Leídas por el mapa,
  sin ⚠.
- **Spec §6.1** (decisión «El embudo no cobra ni crea cuentas») y **§6.2** (la ruta vive en
  `src/app/api/conversion/route.ts`).
- **Spec §6.5 · RF-51** (negocio por la cola: tipo `negocio` que crea, `mover_negocio` que mueve a `prueba`, `cliente` o
  `perdido` por RF-55; el id en `leads.crm_negocio_id`) y **RN-18** (las etapas solo avanzan; `perdido` también por
  RF-55 con `cuenta_cancelada`).
- **Spec §6.6 · RF-53** (correos SE con enlace al SaaS con token; `se-e3` cierra la rama «no agendó», `se-e4` a quien
  llega a `demo_hecha`, `se-e5` a los 7 días), **RN-19** (sale de SE quien crea la cuenta o contrata: `convertido`; nadie
  revive) y **RN-20** (un clic en el enlace del SaaS deja `caliente`).
- **Spec §6.3 · RF-42** (tabla `conversiones` con `unique (saas, evento, id_externo)`; triggers de `leads` que escriben
  `lead_eventos` y encolan la copia al CRM), **RF-44** (cola `salidas`, clave idempotente) y **RN-16** (si Supabase o el
  CRM fallan nadie se bloquea y nada se pierde). **Spec §4 · RNF-07** (`CONVERSION_HMAC_SECRET` solo en el servidor).
- **Spec §2.6 · RN-13** (token `<id>.<firma>` distinto por uso) y **RF-36** (el aviso de Brevo con su Bearer).
- **Diseño** `docs/embudo-escritura/01-diseno-construccion.md` §9 (el SaaS conserva `l` y lo devuelve como `token`) y §15
  (todo webhook se verifica sobre el cuerpo crudo antes de leerlo).
- **Skills de proyecto:** `plataforma-datos` (Supabase primero; el email nunca en la URL; cambiar qué se escribe en HubSpot
  es al menos medio), `plataforma-automatizacion` (la cola `salidas`; el destino `crm` lo entrega la app; firmas y su
  tolerancia; la guardia `src/lib/n8n-sin-negocio.test.ts`), `reglas-proyecto` (la persona siempre avanza; ley 21.719),
  `stack-app` (sin sesión de usuario; tests co-ubicados en `src/lib/`; `fetch` y reloj simulados).
- **Código medido (premisa, FA-48, 23-dic-2026):**
  - `src/lib/integracion-seguimiento.test.ts` (tanda C) trae el modelo de Supabase en memoria (filtros de PostgREST,
    `rpc/lead_por_email` y `rpc/lead_correo_por_email` en la línea 213, triggers de `leads`), el `ProveedorCrm` doble por
    `vi.mock("@/lib/proveedores/elegir")` (línea 48; `crearNegocio` responde `{ idExterno: "9001" }`, línea 54) y las
    ayudas para llamar las rutas reales; no modela la tabla `conversiones` ni el `POST` a `leads`. Esta spec reutiliza ese
    patrón en un archivo nuevo.
  - `n8n/codigo/salidas.mjs` exporta `firmar(crypto, cuerpo, secreto, ahoraMs)` y
    `mensajeBrevoSalida(salida, remitente, responderA)` (línea 53).
  - `src/lib/correos/secuencia-escritura.ts`: `marcaDelEnvio` deja `terminado` tras `se-e3` y `activo` tras `se-e4`
    (línea 224); la rama «no agendó» pide 7 días desde el último envío para `se-e3` (`ESPERA_DIAS_SE`, línea 45);
    `siguienteCorreoSe` no manda nada a `prueba` ni `cliente` (línea 183); la clave del correo es
    `secuencia:<lead>:se-e<n>` (línea 476); RN-20 mide el clic al SaaS por su origen (`ORIGEN_SAAS`, línea 653).
  - `src/lib/salidas.ts`: `entregarNegocio` (línea 307) con tipo `negocio` llama `crm.crearNegocio(lead, etapa)` y guarda
    el id en `leads.crm_negocio_id` con `crm_negocio_id=is.null`; con tipo `mover_negocio` y sin negocio suma un intento
    con «El lead no tiene negocio en el CRM» (línea 284); la pasada del CRM ordena por `creado_en.asc` (línea 379);
    `encolarMoverNegocio` usa la clave `mover_negocio:<lead>:<etapa>` (línea 686).
  - `src/lib/conversion.ts`, `src/lib/conversion.test.ts`, `src/app/api/conversion/route.ts`, `src/lib/firma.test.ts`,
    `src/lib/enlaces-saas.test.ts` y `src/lib/integracion-conversion.test.ts` todavía no existen (Glob): los cinco
    primeros los crean los bloques 1 y 2; el último, esta spec.
- **Spec y candado:** `docs/_md/**` está en la tabla `FIJAS` del candado del constructor (`.claude/hooks/candado.mjs:107`)
  y la Spec define «construido» como «está en `main`» (portada, línea 18).
- Sin adjuntos.

## 3. Alcance

**SÍ**

- Un test de integración nuevo que recorre, con un modelo de Supabase en memoria (con la tabla `conversiones` y su llave
  única `saas + evento + id_externo`, el `POST` a `leads` y los triggers de alta y de cambio de `leads`), el
  `ProveedorCrm`, el reloj, el logger y `fetch` simulados, y las rutas reales (`/api/salidas/pendientes`,
  `/api/email/brevo`, `/api/email/baja` y `/api/conversion`), el camino completo de la tanda: correo `se-e4` con el botón
  al SaaS → clic medido → cuenta creada con el token del enlace → plan contratado → aviso repetido → cuenta cancelada.
- El camino de la visita anónima: los botones de la landing, de `/escritura/gracias` y del descarte van sin `l` con su
  `utm_content`; la conversión encuentra al lead por email o lo crea con su negocio en la etapa de la conversión; sin
  privacidad aceptada no guarda nada.
- El camino del lead que convierte sin demo y después de `se-e3`: sigue `terminado`, su negocio se crea en `prueba` y la
  conversión queda registrada.
- Las cuatro clases de integración (skill `spec-factory` §Tanda): `navegación` (C1), `estados` (C2, C3 y C7), `permisos`
  (C4) y `documentos` (C5).
- Comprobar que la unión no duplica ni pierde: un aviso repetido del SaaS no escribe nada, cada etapa mueve el negocio una
  sola vez, el negocio se crea una sola vez, `convertido` y `terminado` nunca reciben otro correo de SE, y un Supabase o un
  CRM caídos no dejan la conversión a medias (C6).
- Comprobar que lo que la tanda no debía cambiar sigue en verde: las tandas A, B y C, la guardia de n8n, la tolerancia
  compartida de 180 s de las rutas de n8n, y la Spec, su mapa y los textos legales sin cambios en la rama (C4 y C8).

**NO**

- Rehacer o corregir un bloque: si un criterio de RF-54, RF-55 o RN-21 falla, se arregla en su bloque, no aquí.
- Cualquier comportamiento nuevo. Si para que dos bloques calcen faltara una regla, va a §7 como pregunta.
- Tocar `src/lib/enlaces-saas.ts`, `src/lib/email/token.ts`, `src/lib/conversion.ts`, `src/app/api/conversion/route.ts`,
  `src/lib/firma.ts`, `src/lib/correos/secuencia-escritura.ts`, `src/lib/ofertas/escritura.ts`,
  `src/lib/escritura-gracias.ts`, `src/lib/salidas.ts`, `src/lib/email/rutas.ts`, `src/content/**`,
  `supabase/migrations/**`, `n8n/workflows/**` ni `n8n/codigo/**`: son de los bloques 1 y 2 o de tandas anteriores.
- Modificar `src/lib/integracion-seguimiento.test.ts`, `src/lib/integracion-escritura.test.ts` ni
  `src/lib/integracion-cerebro.test.ts`: sirven de red y se corren tal cual (C8). El test nuevo copia el modelo en memoria
  que necesita; no lo importa de otro test.
- Cambiar la columna «Estado» de cualquier fila en `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` o regenerar
  `docs/brain/spec-mapa.md`: lo hace una sesión de Sergio al publicar la tanda a `main` (Respuestas INT-1 · P1 y
  RN-21 · P1); queda como paso del responsable (§6).
- Dar `l` a los botones de la landing, del descarte o de `/escritura/gracias`, o hacer que `POST /api/lead` devuelva un
  token (Respuesta RF-54 · P1): aquí solo se comprueba que siguen sin `l`.
- La página `/escritura/videos` y la regla de los scripts de Google (→ #106 · Spec §6.8 RF-56 y RN-22: ya construidas y
  en producción; no se vuelven a construir ni se vuelve a poner el desvío de `next.config.ts`).
- El párrafo de la política de privacidad sobre lo que el embudo recibe del SaaS (Spec §3 RF-60, tanda E sin número de
  issue): no se toca `content/legal/`. Su orden frente al secreto es un paso del responsable (§6).
- Atribuir la conversión a un correo de SE (Respuesta INT-1 · P2: es otra RF de medición).
- El lado del SaaS (`smorales-ia/SASS`, su propio issue, donde va también «no reintentar ante 4xx») y la etiqueta de
  Google Ads (TBD-19).
- Llamar de verdad a HubSpot, a Brevo, al SaaS (`juridico.iapro.cl`) o al Supabase de producción, o poner
  `CONVERSION_HMAC_SECRET` en Railway: son pasos del responsable (§6).

## 4. Archivos a tocar

| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/integracion-conversion.test.ts` | crear | tests de C1 a C7: el recorrido de la tanda con Supabase en memoria (con `conversiones` y el `POST` a `leads`), el `ProveedorCrm`, el reloj, el logger y `fetch` simulados, y las rutas reales |

## 5. Criterios de aceptación

**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 125`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/125/` · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (el diff no toca ninguna plantilla copia de producción).

**Datos de las pruebas** (inventados):
- Supabase `https://abcdefghijklmnopqrst.supabase.co`; sitio `https://ejemplo.cl`; `N8N_HMAC_SECRET` y
  `CONVERSION_HMAC_SECRET` generados en el test con `randomBytes` (dos valores distintos, nunca escritos en el archivo);
  `BREVO_WEBHOOK_TOKEN` inventado; sin `HUBSPOT_TOKEN` y sin `NEXT_PUBLIC_SAAS_ESCRITURA_URL` (el SaaS es
  `https://juridico.iapro.cl`). El `ProveedorCrm` doble responde `crearNegocio` con `{ idExterno: "9001" }`.
- Los cuerpos para `/api/conversion` se firman con `firmar` de `n8n/codigo/salidas.mjs` y `CONVERSION_HMAC_SECRET`; los
  de `/api/salidas/pendientes`, con `N8N_HMAC_SECRET`.
- **Lead de C1** (`LEAD = 11111111-1111-4111-8111-111111111111`): email `cliente.prueba@ejemplo.cl`, nombre «Ana
  Prueba», estudio «Estudio Prueba», teléfono `+56911111111`, `oferta = "escritura"`, `calificacion = "califica"`,
  `consentimiento_marketing = true`, `etapa_venta = "demo_hecha"`, `crm_negocio_id = "9001"`, `correo_secuencia = "se"`,
  `correo_paso = 1`, `correo_estado = "agendo"`, `correo_ultimo_envio = 2026-12-17T13:00:00.000Z`, `correo_clics = 0`,
  `interes = "frio"`, `hubspot_sincronizado = false`, creado 30 días antes, y una fila de `lead_eventos` con
  `etapa_venta = "demo_hecha"` del `2026-12-20T13:00:00.000Z`.
- **Lead de C7** (`LEAD7 = 22222222-2222-4222-8222-222222222222`): email `otra.prueba@ejemplo.cl`, nombre «Bea Prueba»,
  `oferta = "escritura"`, `calificacion = "califica"`, `consentimiento_marketing = true`, `etapa_venta = "calificado"`,
  `crm_negocio_id = null`, sin citas, `correo_secuencia = "se"`, `correo_paso = 2`, `correo_estado = "activo"`,
  `correo_ultimo_envio = 2026-12-14T13:00:00.000Z`, `correo_clics = 0`, `interes = "frio"`, creado el
  `2026-12-08T13:00:00.000Z`.
- Las horas `13:00Z` a `14:20Z` son las 10:00 a 11:20 de Chile, en días hábiles (martes 22, miércoles 23, lunes 28 y
  miércoles 30 de diciembre de 2026).

**Del cambio:**

- **C1** · Dado el lead de C1 · Cuando corren (1) `POST /api/salidas/pendientes` a las `2026-12-22T13:00:00.000Z` y otra a
  las `13:10`, (2) de la salida `correo` con `etiqueta = "se-e4"` que devuelve alguna de las dos pasadas se toma, en su
  `texto`, la URL que empieza con `https://juridico.iapro.cl/` y su parámetro `l`, (3) llega a `POST /api/email/brevo`,
  con el Bearer correcto, `{"event":"click","email":"cliente.prueba@ejemplo.cl","tags":["se-e4"],"link":<esa URL>}` a las
  `13:30`, y (4) llega a `POST /api/conversion` a las `14:00` el cuerpo firmado
  `{"saas":"escritura","evento":"cuenta_creada","idExterno":"cuenta-prueba-1","email":"cliente.prueba@ejemplo.cl","token":<ese l>}`
  · Entonces la URL es exactamente
  `https://juridico.iapro.cl/crear-cuenta?origen=embudo&l=<l>&utm_source=email&utm_medium=se&utm_campaign=secuencia-se&utm_content=se-e4`;
  tras el clic el lead queda con `interes = "caliente"` y `correo_clics = 1`; la conversión responde
  `{ status: 200, body: { ok: true } }`, en esa llamada no hay ninguna petición a `…/rest/v1/rpc/lead_por_email` (el lead
  se encontró por el token del enlace) y el lead queda con `etapa_venta = "prueba"` y `correo_estado = "convertido"`
  · **Integración:** navegación (une RF-54 · C5 con RN-20 de la tanda C y con RF-55 · C9 y C17; el «salto» es el enlace
  del correo al SaaS y su vuelta por el webhook, ver §6 S1) · **Verifica:** `src/lib/integracion-conversion.test.ts` ›
  «INT-1 · C1 · del botón del correo al SaaS y de vuelta por el token»
- **C2** · Dado el lead de C1 después de los pasos de C1 · Cuando corren, en este orden, `POST /api/salidas/pendientes`
  a las `2026-12-22T14:10:00.000Z`; `POST /api/conversion` con `evento: "plan_contratado"`, `idExterno: "pago-prueba-1"`,
  `plan: "mensual"` y el mismo `token` a las `2026-12-23T13:00:00.000Z`; la pasada de las `13:10`; el mismo cuerpo de
  `plan_contratado` otra vez, con firma nueva, a las `13:20`; `POST /api/conversion` con `evento: "cuenta_cancelada"`,
  `idExterno: "cuenta-prueba-1"` y el mismo `token` a las `2026-12-28T13:00:00.000Z`; la pasada de las `13:10`; y una
  última pasada a las `2026-12-30T13:00:00.000Z` · Entonces el lead recorre `etapa_venta`: `demo_hecha` → `prueba` →
  `cliente` → `perdido` y termina con `saas_plan = "mensual"`, `correo_estado = "convertido"` y `correo_paso = 4`; el
  aviso `cuenta_cancelada` no deja ningún `PATCH` cuyo cuerpo lleve `correo_estado`; `lead_eventos` del lead tiene
  exactamente cuatro filas, con `etapa_venta` en orden `demo_hecha`, `prueba`, `cliente` y `perdido`; `conversiones` tiene
  exactamente tres filas (`cuenta_creada`/`cuenta-prueba-1`, `plan_contratado`/`pago-prueba-1` y
  `cuenta_cancelada`/`cuenta-prueba-1`, todas con `saas = "escritura"`); las salidas del lead cuya clave no empieza con
  `crm:` son exactamente `secuencia:<LEAD>:se-e4`, `mover_negocio:<LEAD>:prueba`, `mover_negocio:<LEAD>:cliente` y
  `mover_negocio:<LEAD>:perdido`, las tres de `mover_negocio` en estado `hecha`; `moverNegocio` del CRM doble recibió
  exactamente `("9001", "prueba")`, `("9001", "cliente")` y `("9001", "perdido")`, en ese orden, y `crearNegocio` ninguna
  llamada; el aviso repetido de las `13:20` responde `{ status: 200, body: { ok: true } }` sin ningún `POST` ni `PATCH` a
  Supabase; la pasada del 30 (cuando sin conversión le tocaría `se-e5`) no encola ninguna salida `correo` para el lead;
  cada respuesta de `/api/conversion` es exactamente `{ ok: true }`; y en toda la prueba ninguna llamada a `fetch` va a
  `juridico.iapro.cl`, a un host que contenga `mercadopago`, a `api.hubapi.com`, a `api.brevo.com` ni a
  `graph.facebook.com` · **Respuesta:** issue.md §Respuestas RF-55 · P1 (la cancelación no toca SE) · **Integración:**
  estados (une RF-55 · C8, C11, C13, C15, C17 y C18 con RF-51 y RN-18 de la tanda C, RN-19 y RN-21 · C4 y C5) ·
  **Verifica:** `src/lib/integracion-conversion.test.ts` › «INT-1 · C2 · la venta recorre prueba, cliente y perdido, y el
  negocio se mueve una vez por etapa»
- **C3** · Dado tres escenarios —(i) el lead de C1 pero con `etapa_venta = "demo_agendada"`; (ii) una base sin ningún lead
  con `cliente.prueba@ejemplo.cl`; (iii) esa misma base vacía— y los tres botones de una visita sin lead:
  `enlacePruebaEscritura("?utm_source=ig&utm_content=reel-1")` (landing), `armarGracias({ saasUrl: "https://juridico.iapro.cl" }).prueba.href`
  (`/escritura/gracias`) y `flujoDe("escritura").descarte.noEsMomento.href` (descarte) · Cuando llega a
  `POST /api/conversion`, firmado, un `cuenta_creada` sin `token` —en (ii) con
  `privacidadAceptadaEn: "2026-12-22T13:58:00.000Z"`, en (i) y (iii) sin ese campo— y después corre
  `POST /api/salidas/pendientes` a las `2026-12-22T14:10:00.000Z` · Entonces:
  - los tres botones son exactamente
    `https://juridico.iapro.cl/crear-cuenta?origen=embudo&utm_source=ig&utm_content=reel-1`,
    `https://juridico.iapro.cl/crear-cuenta?origen=embudo&utm_source=sitio_web&utm_medium=referral&utm_content=escritura-gracias`
    y
    `https://juridico.iapro.cl/crear-cuenta?origen=embudo&utm_source=sitio_web&utm_medium=referral&utm_content=escritura-descarte`,
    ninguno con el parámetro `l` (Respuesta RF-54 · P1 y P2);
  - en (i) hay un `POST` a `…/rest/v1/rpc/lead_por_email` con cuerpo `{ "p_email": "cliente.prueba@ejemplo.cl" }`, el lead
    queda en `prueba`, se encola `mover_negocio:<LEAD>:prueba` y la pasada llama `moverNegocio("9001", "prueba")`;
  - en (ii) `leads` suma exactamente una fila (`<NUEVO>`, el id que devuelve el modelo) con
    `email = "cliente.prueba@ejemplo.cl"`, `oferta = "escritura"`, `consentimiento_marketing = false`,
    `privacidad_aceptada_en = "2026-12-22T13:58:00.000Z"` y `etapa_venta = "prueba"`; las salidas de ese lead cuya clave
    no empieza con `crm:` son exactamente `negocio:<NUEVO>`, con carga `{ "etapa": "prueba" }` (ninguna `mover_negocio`
    ni `secuencia`); tras la pasada `crearNegocio` se llamó exactamente una vez, con etapa `"prueba"`, esa salida quedó
    `hecha` y el lead con `crm_negocio_id = "9001"` (Respuesta RF-55 · P2);
  - en (iii) responde `{ status: 422, body: { ok: false } }`, `leads`, `salidas` y `conversiones` quedan con las mismas
    filas que antes y `crearNegocio` no se llama (Respuesta RF-55 · P3);
  - en ninguno de los tres una URL pedida contiene `cliente.prueba` ni `%40`
  · **Respuesta:** issue.md §Respuestas RF-54 · P1 y P2, RF-55 · P2 y P3 · **Integración:** estados (une RF-54 · C3, C8 y
  C9 con RF-55 · C10, C15, C16, C19 y C20 y con `entregarNegocio` de RF-51) · **Verifica:**
  `src/lib/integracion-conversion.test.ts` › «INT-1 · C3 · la visita sin lead se une por email o crea el lead con su
  negocio, y sin privacidad no guarda nada»
- **C4** · Dado el lead de C1 y el `l` de su correo `se-e4` (obtenido como en C1) · Cuando se llaman (a)
  `POST /api/conversion` con el cuerpo de C1 firmado con `N8N_HMAC_SECRET`, (b) `POST /api/salidas/pendientes` firmado
  con `CONVERSION_HMAC_SECRET`, (c) `POST /api/conversion` con el cuerpo de C1 firmado con `t` = ahora − 200 s y
  `POST /api/salidas/pendientes` firmado con `t` = ahora − 200 s, (d) `POST /api/conversion` sin `CONVERSION_HMAC_SECRET`
  en el ambiente, (e) `leadDelToken(<l>, …)` con `N8N_HMAC_SECRET` y Supabase configurado y (f) `POST /api/email/baja` con
  `t = <l>` desde la página (`origen=pagina`) · Entonces (a) y (b) responden 401 sin ninguna llamada a
  `https://abcdefghijklmnopqrst.supabase.co`; en (c) la conversión responde 200 y la pasada responde 401 (los 300 s valen
  solo para `/api/conversion`); (d) responde 503 sin ninguna llamada a Supabase (el estado de producción hasta que Sergio
  ponga el secreto); (e) devuelve `{ ok: false }`, sin leer el lead (un token `saas` no abre la agenda); y (f) no deja
  ningún `PATCH` a `…/rest/v1/leads` y el lead sigue con `consentimiento_marketing = true` (un token `saas` no da de baja)
  · **Respuesta:** issue.md §Respuestas RN-21 · P2 (en (d)) · **Integración:** permisos (une RF-55 · C1, C2 y C3 y
  RN-21 · C6 con RF-54 · C4 y con las puertas de n8n y de la baja de la tanda C; esta interfaz no tiene rol ni sesión, ver
  §6 S2) · **Verifica:** `src/lib/integracion-conversion.test.ts` › «INT-1 · C4 · cada puerta exige su secreto y el token
  saas solo sirve para la conversión»
- **C5** · Dado el lead de C1 · Cuando la salida `correo` de `se-e4` que devuelve la pasada de C1 se pasa por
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
- **C7** · Dado el lead de C7 · Cuando corren (1) `POST /api/salidas/pendientes` a las `2026-12-22T13:00:00.000Z` y otra a
  las `13:10`, (2) de la salida `correo` con `etiqueta = "se-e3"` que devuelve alguna de las dos pasadas se toma el `l` de
  la URL que empieza con `https://juridico.iapro.cl/`, (3) llega a `POST /api/conversion` a las `14:00` el cuerpo firmado
  `{"saas":"escritura","evento":"cuenta_creada","idExterno":"cuenta-prueba-7","email":"otra.prueba@ejemplo.cl","token":<ese l>}`,
  y (4) corren la pasada de las `14:10` y una a las `2026-12-30T13:00:00.000Z` · Entonces tras (1) el lead queda con
  `correo_paso = 3` y `correo_estado = "terminado"`; la conversión responde `{ status: 200, body: { ok: true } }` sin
  ninguna petición a `…/rest/v1/rpc/lead_por_email`; el lead queda con `etapa_venta = "prueba"` y sigue con
  `correo_estado = "terminado"` y `correo_paso = 3` (no pasa a `convertido`); `lead_eventos` tiene una fila
  `etapa_venta = "prueba"` para `LEAD7`; `conversiones` tiene exactamente una fila `cuenta_creada`/`cuenta-prueba-7`; las
  salidas de `LEAD7` cuya clave no empieza con `crm:` son exactamente `secuencia:<LEAD7>:se-e3` y `negocio:<LEAD7>` (carga
  `{ "etapa": "prueba" }`); tras la pasada de las `14:10` `crearNegocio` se llamó exactamente una vez, con un lead de email
  `otra.prueba@ejemplo.cl` y etapa `"prueba"`, la salida `negocio:<LEAD7>` quedó `hecha` con `id_externo = "9001"`, el lead
  quedó con `crm_negocio_id = "9001"` y `moverNegocio` no se llamó; y la pasada del 30 no encola ninguna salida `correo`
  para `LEAD7` · **Respuesta:** issue.md §Respuestas INT-1 · P2 y RF-55 · P2 · **Integración:** estados (une RF-54 · C5
  con RF-55 · C9, C16, C17 y C18, RN-19 y `entregarNegocio` de RF-51) · **Verifica:**
  `src/lib/integracion-conversion.test.ts` › «INT-1 · C7 · quien convierte tras se-e3 sigue terminado y su negocio nace en
  prueba»
- **C8** · Dado el diff de la rama contra la de integración · Cuando corren
  `pnpm vitest run src/lib/integracion-conversion.test.ts src/lib/integracion-seguimiento.test.ts src/lib/integracion-escritura.test.ts src/lib/integracion-cerebro.test.ts src/lib/n8n-sin-negocio.test.ts src/lib/enlaces-saas.test.ts src/lib/conversion.test.ts src/lib/firma.test.ts src/lib/email src/lib/correos src/lib/ofertas src/lib/salidas.test.ts src/lib/salidas-rutas.test.ts src/lib/salidas-n8n.test.ts src/lib/crm-etapas.test.ts src/lib/calendly-webhook.test.ts src/lib/escritura.test.ts`,
  `git diff origin/dev...HEAD -- 'src/lib/integracion-seguimiento.test.ts' 'src/lib/integracion-escritura.test.ts' 'src/lib/integracion-cerebro.test.ts' 'src/lib/n8n-sin-negocio.test.ts' ':(exclude).fabrica'`
  y `git diff --name-only origin/dev...HEAD -- 'docs/_md' 'docs/brain/spec-mapa.md' 'content/legal' ':(exclude).fabrica'`
  · Entonces el primero termina sin ningún `failed` (incluidos `integracion-escritura.test.ts` › «C5 · ninguna pieza del
  navegador importa el servidor ni lee un secreto» y «C15 · los tres botones de prueba gratis usan la misma URL del SaaS
  sin datos personales»); el segundo no imprime nada (la tanda no cambió las redes de las tandas A, B y C); y el tercero no
  imprime nada (ni la Spec, ni su mapa, ni los textos legales cambian en la rama: el «Estado» lo cambia una sesión de
  Sergio al publicar) · **Respuesta:** issue.md §Respuestas INT-1 · P1 y RN-21 · P1 (en el tercer comando) ·
  **Verifica:** los tres comandos exactos de arriba; son comandos y no tests porque miden la suite y el diff de la rama

## 6. Riesgos y supuestos

- **Riesgo de datos (irreversible):** esta spec no escribe en ninguna parte: su único archivo es un test con `fetch`, el
  reloj y el logger simulados y un Supabase **en memoria**; nunca toca el proyecto `embudo-iapro` de producción, el portal
  `52065410` de HubSpot, el n8n **iapro · PRODUCCIÓN** ni el SaaS. Lo irreversible lo traen los bloques: RF-55 inserta en
  `leads` y en `conversiones` (donde `service_role` solo tiene `select, insert`: una fila mala se queda) y encola crear y
  mover negocios hacia HubSpot (un negocio creado no se borra solo); RF-54 cambia el botón de los correos `se-e3` y `se-e4`
  que salen por la cola y el destino de dos botones públicos. Esta spec existe para medir que nada se escribe, se crea ni
  se mueve dos veces (C2, C3, C6, C7).
- **Riesgo de seguridad:** ninguno nuevo. Los dos secretos se generan en el test; C4 prueba que cada puerta solo acepta su
  secreto y que la ventana de 300 s no se extiende a las rutas de n8n; C3, C5 y C6 prueban que los enlaces, las URL pedidas
  y los logs no llevan el email, el nombre, el token ni un secreto.
- **Nivel esperado: medio** para la tanda completa: lo fija `src/app/api/conversion/route.ts` (`src/app/api/**`, capa de
  servidor) y el juicio de `plataforma-automatizacion` («un Route Handler nuevo que reciba webhooks → al menos medio») y de
  `plataforma-datos` (la tanda encola crear y mover negocios en HubSpot: «al menos medio»). Este bloque por sí solo sería
  `bajo` (un test co-ubicado) y no baja el de la tanda. Lo subiría a **alto** tocar `docs/_md/**`,
  `supabase/migrations/**`, `n8n/**`, `content/legal/**` o un `CLAUDE.md`; ninguno está en §4 de ninguna spec de la tanda
  y C8 vigila los tres primeros de la lista de documentos. El revisor-riesgo puede subirlo por juicio si considera que el
  botón de los correos SE es «lo que sale por la cola».
- **Pasos del responsable (Sergio), fuera del PR, en este orden:**
  1. **Al publicar la tanda a `main`** (Respuesta INT-1 · P1), una sesión suya cambia en
     `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` la columna «Estado» a «construido» (con la fecha) de estas filas, y
     después corre `pnpm spec:mapa` y commitea el mapa en el mismo commit:
     - §6.7 (esta tanda): **RF-54**, **RF-55** y **RN-21**;
     - §6.8 (corrección que pide el issue; ya en producción por #106): **RF-56** y **RN-22**;
     - §6.5 y §6.6 (tanda C, que siguen «pendiente»): **RF-51**, **RF-52**, **RN-18**, **RF-53**, **RN-19** y **RN-20**.
       En la de RF-51, además, la ampliación de la Respuesta RF-55 · P2: el negocio también nace en «Prueba» o «Cliente»
       cuando el lead llega por el SaaS sin haber agendado (S7).
  2. Publicar en `content/legal/privacidad.md` el párrafo de RF-60 que dice que el embudo recibe del SaaS el email y el
     plan (tanda E, fuera de esta tanda) · Respuesta RN-21 · P2.
  3. **Después** del paso 2: Railway → proyecto `embudo-iapro` → ambiente `production` → servicio de la app →
     «Variables» → «New Variable», nombre `CONVERSION_HMAC_SECRET`, con el mismo valor que en el gestor de secretos del
     SaaS. Hasta entonces la ruta responde 503 y no guarda nada (C4 (d)): es el comportamiento esperado.
  4. En el issue del lado del SaaS (`smorales-ia/SASS`, plan de tandas §5, último issue; crearlo si aún no existe):
     conservar `l` y devolverlo como `token`, mandar siempre `privacidadAceptadaEn` para un lead nuevo y **no reintentar
     ante 4xx**, solo ante 5xx (Respuesta RF-55 · P3).
- **S1 · `navegación` sin pantallas:** la tanda no crea pantallas; solo cambia el destino de dos botones existentes
  (gracias y descarte, C3). La clase `navegación` se verifica con el único salto que la tanda agrega de punta a punta: el
  botón del correo `se-e4` lleva al SaaS con `l`, y el SaaS lo devuelve como `token` en el webhook (diseño §9; RF-55 «busca
  el lead por token»). Que el SaaS conserve `l` lo construye su propio issue y no se puede verificar aquí.
- **S2 · `permisos` sin roles:** esta interfaz no tiene sesión de usuario ni roles (skill `stack-app` §Pantalla y
  servidor), así que la clase `permisos` se verifica con lo que protege cada puerta: la firma con su secreto y su
  tolerancia, y la separación de usos del token (C4), como hizo la integración de la tanda C.
- **S3 · El orden de los bloques es 1 → 2:** el test usa `enlaceEntradaSaas` (RF-54) solo a través del correo que arma la
  pasada y de los botones, y `manejarConversion` (RF-55) solo a través de su ruta. Si un bloque quedó PARCIAL, el criterio
  que lo une falla y lo dice: no se arregla aquí (§3 NO).
- **S4 · El modelo en memoria no es la base:** la llave única de `conversiones`, el `POST` a `leads` con
  `return=representation` y los triggers `leads_evento_alta`, `leads_crm_alta`, `leads_evento_cambio` y
  `leads_crm_cambio` se simulan en el test, como ya hace `src/lib/integracion-seguimiento.test.ts`; su texto real está en
  las migraciones ya aplicadas (`supabase/migrations/20261214120000_embudo_escritura.sql`,
  `supabase/migrations/20261128200000_leads.sql`). Si el modelo y la migración se separan, manda la migración.
- **S5 · La cancelación no toca SE:** tras `cuenta_cancelada` el lead sigue `convertido` (RN-19: «nadie revive») y no
  vuelve a recibir correos (C2, pasada del 30). Fuente: Respuesta RF-55 · P1 y `01-spec-RF-55.md` C17.
- **S6 · El clic en el SaaS cuenta como `caliente`:** RN-20 compara el origen del enlace con el de `SAAS_ESCRITURA_URL`;
  RF-54 solo agrega la ruta, `l` y los UTM, así que el origen no cambia (C1). Fuente: `01-spec-RF-54.md` §3 NO.
- **S7 · Amplía RF-51** (Respuesta RF-55 · P2, que pide anotarlo como supuesto): con esta tanda un lead que llega a
  `prueba` o `cliente` por el SaaS sin negocio también lo tiene, creado directamente en esa etapa (C3 (ii), C7). Fuente:
  `01-spec-RF-55.md` S8. La fila de RF-51 la actualiza la sesión de Sergio (paso 1).
- **S8 · Quien convierte tras `se-e3` sigue `terminado`:** RF-55 solo saca de SE a un `activo` (`01-spec-RF-55.md` C17,
  `aplicarSalidaSe` con `soloActivo`); no recibe más correos porque `siguienteCorreoSe` no manda nada a `prueba` ni
  `cliente`, y el dato queda en `conversiones` y `lead_eventos` (C7). Fuente: Respuesta INT-1 · P2.
- **S9 · Los botones sin lead usan los UTM del sitio:** gracias y descarte llevan `utm_source=sitio_web` y
  `utm_medium=referral` con su `utm_content` (C3). Fuente: `01-spec-RF-54.md` S8 y C8/C9, que interpretan «la convención de
  la landing» de la Respuesta RF-54 · P2; si el bloque 1 la construye distinto, manda su spec y C3 se ajusta en esta
  carpeta, no en el bloque.

## 7. Preguntas abiertas

- Ninguna. Las dos de la versión anterior (INT-1 · P1 y P2) quedaron resueltas por `issue.md` §Respuestas y están
  aplicadas en C7, C8 y §6. La P1 de `01-spec-RF-55.md` (clave `negocio:<lead.id>` compartida con Calendly) es de ese
  bloque; C3 y C7 usan leads que nunca agendaron por Calendly y no dependen de ella.

## 8. Fuera de la Spec

- Una prueba de extremo a extremo con el SaaS real (`juridico.iapro.cl`), HubSpot, Brevo o el Supabase de producción: la
  fábrica nunca habla con producción (skills `plataforma-datos` y `plataforma-automatizacion`) y la Spec no pide ese
  ambiente.
- Un aviso a Sergio cuando llega una conversión (correo o mensaje): la Spec no lo pide (igual que `01-spec-RF-55.md` §8).
- Una medición de «qué correo trajo la cuenta» (análoga a `correo_agendo_desde`): Respuesta INT-1 · P2, es otra RF de
  medición.

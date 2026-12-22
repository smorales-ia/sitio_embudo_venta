# Spec · bloque 6/6 · integración (tarea escritura-c)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «INT-1 · C1». -->

- **Bloque:** 6/6 · **RF:** INT-1 · **Base:** no

---

<!-- 01-spec-INT-1.md -->
# Spec · tarea escritura-c · INT-1 · integración de la tanda C (seguimiento: negocio en el CRM y secuencia SE)

Estado: LISTA

- **Interfaz:** `APP` · **Tipo:** feat · **Scope:** `embudo-iapro` · **Issue:** `escritura-c` (tanda C, bloque 6 de 6: integración)

## 1. Objetivo

Probar junto lo que los cinco bloques de la tanda construyeron por separado: que un estudio de la oferta `escritura`
recorra entero el seguimiento —entra a la secuencia SE, agenda la demo, su negocio aparece en el pipeline del CRM, la
etapa que el responsable mueve a mano vuelve al cerebro, eso dispara el correo que toca, el clic se mide y la baja lo
saca— sin que ninguna pieza pise a otra ni se mande nada dos veces. No agrega comportamiento: une y verifica.

## 2. Contexto (fuentes)

- **Specs de la tanda** (`.fabrica/tareas/escritura-c/01-spec-RF-51.md`, `01-spec-RF-52.md`, `01-spec-RN-18.md`,
  `01-spec-RF-53.md`, `01-spec-RN-20.md`, `01-spec-RN-19.md`), cada una con sus criterios: esta spec los cita por
  `RF-xx · Cn` y no los redefine.
- **Spec §6.5 · RF-51** (el negocio en «Demo agendada» por la cola y `leads.crm_negocio_id`), **RF-52**
  (`POST /api/crm/etapas` firmado, cada hora) y **RN-18** (el orden de las etapas; la app nunca retrocede).
- **Spec §6.6 · RF-53** (quién entra a SE, los días, el mínimo, el horario hábil, la etiqueta `se-e<n>`, los enlaces con
  token), **RN-19** (una sola secuencia; sale quien agenda, convierte, se da de baja, rebota o marca spam; nadie revive)
  y **RN-20** (medición por clic con las reglas de RN-12; `interes` en `leads`, eventos en `correo_eventos`).
- **Spec §6.3 · RF-42** (las columnas y tablas de la oferta, y los triggers de `leads` que registran el cambio en
  `lead_eventos` y encolan la copia al CRM), **RF-43 / RNF-08** (toda herramienta por su adaptador), **RF-44** (la cola
  `salidas`, su clave idempotente, 50 por pasada y 5 intentos), **RN-15** (la app decide, n8n transporta) y **RN-16**
  (nadie se queda sin avanzar).
- **Spec §6.4 · RF-47 y RF-48** (ya construidos en `dev`): el webhook de Calendly pone `etapa_venta = demo_agendada`,
  guarda la cita y encola la salida `negocio`; es la puerta de entrada de todo lo que esta spec recorre.
- **Spec §2.6 · RN-12** (qué clic cuenta y el decaimiento), **RF-36** (el webhook de Brevo con su Bearer) y **RF-37**
  (la baja nunca ocurre con un GET). **Spec §2.5**: Supabase es la fuente principal.
- **Diseño** `docs/embudo-escritura/01-diseno-construccion.md` §12.7 (los cinco correos: código, asunto literal y rótulo
  del botón) y §6 (la pasada de la cola cada 10 minutos; `embudo-crm-etapas` cada hora).
- **Skills de proyecto:** `plataforma-datos` (Supabase primero, HubSpot copia; sin propiedades nuevas, D3; el email
  siempre en el cuerpo), `plataforma-automatizacion` (la cola `salidas`, las firmas, la guardia
  `src/lib/n8n-sin-negocio.test.ts`, el destino `crm` lo entrega la app), `reglas-proyecto` (textos literales de
  `src/content/`, la persona siempre sigue avanzando), `stack-app` (sin sesión de usuario; tests co-ubicados en
  `src/lib/`, `fetch` y reloj simulados).
- **Código medido** (premisa, FA-48): `src/lib/integracion-cerebro.test.ts` (tanda A) y
  `src/lib/integracion-escritura.test.ts` (tanda B) ya traen el modelo en memoria de Supabase y de HubSpot que esta
  spec reutiliza como patrón; `n8n/codigo/salidas.mjs` exporta `firmar` y `mensajeBrevoSalida` (lo que `embudo-salidas`
  manda a Brevo) y los dos tests de integración ya los importan; `manejarPendientesSalidas`, `manejarEventoBrevo`,
  `manejarBaja` y `leadDelToken` existen (`src/lib/salidas.ts`, `src/lib/email/rutas.ts`); `agendaDeOferta` y
  `rutaGracias` existen (`src/lib/calendly.ts`); los textos de las dos pantallas están en `src/content/landing.ts`
  (`agendaCorreo`, `bajaCorreo`).
- **Issue de la tanda, sección «Respuestas»:** la única respuesta de Sergio es la autorización a construir la tanda sin
  la pausa de revisión de las specs; no responde ninguna pregunta de contenido, así que no cambia ningún criterio.

## 3. Alcance

**SÍ**

- Un test de integración nuevo que recorre, con un modelo de Supabase en memoria y el `ProveedorCrm`, el reloj y
  `fetch` simulados, el camino completo de la tanda: SE → demo agendada → negocio en el CRM → etapa que vuelve del CRM
  → correo de la rama `demo_hecha` → clic medido → baja.
- Las cuatro clases de integración (skill `spec-factory` §Tanda): `navegación` (C5), `permisos` (C6), `estados`
  (C1, C2 y C7) y `documentos` (C3 y C4).
- Comprobar que la unión no duplica ni pierde: un evento de Brevo deja **una** sola fila en `correo_eventos`, una etapa
  que vuelve del CRM **no** encola ninguna salida al CRM y una salida ya `hecha` no se vuelve a entregar.
- Comprobar que las piezas que la tanda no toca siguen igual: la secuencia S1 del Diagnóstico, la guardia de n8n y las
  pruebas de las tandas A y B.

**NO**

- Rehacer o corregir un bloque: si un criterio de un bloque falla, se arregla en ese bloque, no aquí.
- Cualquier comportamiento nuevo. Si para que dos bloques calcen faltara una regla, va a §7 como pregunta, no a §5
  como criterio.
- Tocar `src/lib/salidas.ts`, `src/lib/correos/secuencia-escritura.ts`, `src/lib/crm-etapas.ts`, `src/lib/etapas.ts`,
  `src/lib/email/rutas.ts`, `src/app/api/**`, `src/content/**`, `supabase/migrations/**`, `n8n/workflows/**` ni
  `n8n/codigo/**`: son de los bloques 1 a 5 (`01-spec-RF-51.md`, `01-spec-RF-52.md`, `01-spec-RN-18.md`,
  `01-spec-RF-53.md`, `01-spec-RN-20.md`, `01-spec-RN-19.md`).
- Modificar `src/lib/integracion-cerebro.test.ts` (lo toca RF-51 con su C11) ni
  `src/lib/integracion-escritura.test.ts` (tanda B): sirven de red y se corren tal cual.
- `POST /api/conversion`, el enlace con token al SaaS y el disparo de `convertido` (→ Tanda D, sin número de issue aún ·
  Spec §6.7 RF-54 y RF-55): aquí `convertido` solo se prueba con el estado dado, como ya hace `01-spec-RN-19.md` (su
  C4 y su S6).
- `embudo-publicaciones`, el webhook de Meta y las respuestas en redes (→ Tanda E · Spec §6.8 y §6.9).
- Llamar de verdad a HubSpot, a Brevo, a Calendly, a Meta o al Supabase de producción, importar o activar un workflow en
  el n8n **iapro · PRODUCCIÓN**, y crear el pipeline «Escritura en un clic» o sus etapas: son pasos del responsable
  (`docs/embudo-escritura/06-videos-y-sesiones.md`).
- Capturas de pantalla como prueba: las fotos del PR ayudan a mirar, no reemplazan al test (skill `spec-factory` §Tanda).

## 4. Archivos a tocar

| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/integracion-seguimiento.test.ts` | crear | tests de C1 a C8: el recorrido completo de la tanda con Supabase en memoria, el `ProveedorCrm`, el reloj, el logger y `fetch` simulados |

## 5. Criterios de aceptación

**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar escritura-c`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (el diff no toca ninguna plantilla copia de producción).

**Del cambio** (valores inventados: lead `11111111-1111-4111-8111-111111111111`, email `cliente.prueba@ejemplo.cl`,
nombre «Ana Prueba», estudio «Estudio Prueba», negocio `9001`, Supabase `https://abcdefghijklmnopqrst.supabase.co`,
secreto `prueba-prueba-prueba`; el reloj arranca el martes `2026-12-15T13:00:00.000Z`, las 10:00 de Chile):

- **C1** · Dado un lead de `leads` con `oferta = "escritura"`, `calificacion = "califica"`,
  `consentimiento_marketing = true`, `etapa_venta = null`, `correo_estado` vacío, `crm_negocio_id = null`, `creado_en`
  tres horas antes y sin filas en `citas`, y un `ProveedorCrm` simulado cuyo `crearNegocio` devuelve
  `{ idExterno: "9001" }` · Cuando corren en este orden, sobre el mismo estado en memoria, (1) `POST /api/salidas/pendientes`
  firmado a las `2026-12-15T13:00:00.000Z`, (2) `POST /api/calendly` con `invitee.created` de la demo a las
  `2026-12-15T14:00:00.000Z`, (3) otra pasada de `POST /api/salidas/pendientes` a las `2026-12-15T14:10:00.000Z`,
  (4) `POST /api/crm/etapas` firmado a las `2026-12-16T13:00:00.000Z` con el negocio `9001` en la etiqueta «Demo hecha»
  y (5) una última pasada de `POST /api/salidas/pendientes` el viernes `2026-12-18T13:00:00.000Z` · Entonces el lead
  recorre `etapa_venta`: `null` → `demo_agendada` (paso 2) → `demo_hecha` (paso 4), sus `correo_*` recorren
  `{ correo_secuencia: "se", correo_paso: 1, correo_estado: "activo", interes: "frio" }` (paso 1) →
  `{ correo_estado: "agendo", correo_agendo_desde: "se-e1" }` (paso 3) →
  `{ correo_paso: 4, correo_estado: "activo" }` (paso 5), `crm_negocio_id` queda en `"9001"` (paso 3), `lead_eventos`
  tiene exactamente dos filas cuyo `etapa_venta` es, en orden, `"demo_agendada"` y `"demo_hecha"`, y las salidas
  encoladas para ese lead son exactamente las claves `secuencia:<id>:se-e1`, `negocio:<id>` y `secuencia:<id>:se-e4`
  (ninguna de tipo `mover_negocio`) · **Integración:** estados (une RF-51 · C3 con RF-52 · C6, RF-53 · C1, C3 y C6, y
  RN-19 · C3) · **Verifica:** `src/lib/integracion-seguimiento.test.ts` › «INT-1 · C1 · el lead recorre las etapas y
  los correos de la tanda»
- **C2** · Dado el lead de C1 al final de su recorrido (`etapa_venta = "demo_hecha"`, `crm_negocio_id = "9001"`) ·
  Cuando llega `POST /api/crm/etapas` firmado con el negocio `9001` en la etiqueta «Demo agendada» y después otro con la
  etiqueta «Cliente» · Entonces la primera llamada responde `{ status: 200, body: { ok: true, negocios: 1, aplicados: 0 } }`
  y no deja ningún `PATCH` a `…/rest/v1/leads`; la segunda deja un `PATCH` con `{"etapa_venta":"cliente"}` y responde
  `{ ok: true, negocios: 1, aplicados: 1 }`; `lead_eventos` suma una sola fila (`"cliente"`), `etapa_venta` nunca vuelve
  a `demo_agendada` y en ninguna de las dos llamadas hay un `POST` a `…/rest/v1/salidas` de tipo `negocio` o
  `mover_negocio` ni una llamada a `crearNegocio` o `moverNegocio` · **Integración:** estados (une RN-18 · C3 con
  RF-52 · C7 y C10) · **Verifica:** `src/lib/integracion-seguimiento.test.ts` › «INT-1 · C2 · lo que vuelve del CRM
  avanza pero nunca retrocede ni rebota al CRM»
- **C3** · Dado un lead por cada correo de la secuencia, en el estado que a cada uno le toca (`se-e1` recién entrado;
  `se-e2` con `correo_paso = 1` y `correo_ultimo_envio` hace 3 días; `se-e3` con `correo_paso = 2` hace 7 días; `se-e4`
  con `etapa_venta = "demo_hecha"` hace 2 días; `se-e5` con `correo_paso = 4` hace 7 días) · Cuando corre
  `POST /api/salidas/pendientes` en horario hábil y después se pasa cada salida `correo` armada por
  `mensajeBrevoSalida` del bloque puro `n8n/codigo/salidas.mjs` · Entonces cada carga trae `destinatario`, `asunto`,
  `html`, `texto`, `cabeceras` y `etiqueta`, el mensaje para Brevo queda con `tags` igual a `["se-e1"]` … `["se-e5"]`,
  `subject` igual al asunto literal del diseño §12.7 que fija `src/content/email-escritura.ts` y `headers` con
  `List-Unsubscribe` y `List-Unsubscribe-Post`; ninguna URL del HTML ni del texto contiene `cliente.prueba@ejemplo.cl`
  ni «Ana Prueba»; y en toda la prueba no hay ninguna llamada a `api.brevo.com`, `api.hubapi.com` ni
  `graph.facebook.com` · **Integración:** documentos (une RF-53 · C4 a C7, C10 y C11 con RF-44) · **Verifica:**
  `src/lib/integracion-seguimiento.test.ts` › «INT-1 · C3 · los cinco correos salen armados y etiquetados para Brevo»
- **C4** · Dado el estado del paso 3 de C1 (salida `negocio` ya `hecha` con `id_externo: "9001"` y el lead con
  `crm_negocio_id = "9001"`) · Cuando corren otras dos pasadas de `POST /api/salidas/pendientes` firmadas · Entonces
  `crearNegocio` sigue con **una** sola llamada en total, su argumento de etapa fue `"demo_agendada"`, el negocio quedó
  asociado al contacto del email del lead, no hay ningún `PATCH` nuevo a `leads?id=eq.<id>` con `crm_negocio_id`, cada
  pasada responde `{ status: 200, body: { salidas: [] } }` y ninguna salida de la cola pasa de `hecha` a otro estado
  · **Integración:** documentos (une RF-51 · C3, C4 y C9 con RF-44) · **Verifica:**
  `src/lib/integracion-seguimiento.test.ts` › «INT-1 · C4 · el negocio del CRM se crea una sola vez»
- **C5** · Dado el correo `se-e1` armado en C3 para el lead de C1 · Cuando se toma de su cuerpo el enlace del botón y el
  enlace de baja del pie, se resuelve el `t` del primero con `leadDelToken` y se manda `POST /api/email/baja` con el `t`
  del segundo (`origen=pagina`) · Entonces el enlace del botón es
  `https://ejemplo.cl/agendar?t=<token>&utm_source=email&utm_medium=se&utm_campaign=secuencia-se&utm_content=se-e1`,
  `leadDelToken` devuelve `{ ok: true }` con `oferta = "escritura"`, `agendaDeOferta("escritura", …)` devuelve la URL de
  `publico.calendlyUrlEscritura` y `rutaGracias("escritura")` devuelve `"/escritura/gracias"` (lo que la página de la
  agenda muestra y adonde lleva al reservar), y la baja responde 303 a `/email/baja?listo=1`, la vista que muestra
  `bajaCorreo.listoTitulo` = «Listo, ya no te escribiremos» · **Integración:** navegación (une RN-19 · C5 y C7 con
  RF-53 · C11) · **Verifica:** `src/lib/integracion-seguimiento.test.ts` › «INT-1 · C5 · del correo a la agenda y del
  pie a la baja»
- **C6** · Dado el secreto `prueba-prueba-prueba` en `N8N_HMAC_SECRET`, el Bearer de Brevo configurado y el lead de C1 ·
  Cuando se llama `POST /api/crm/etapas` y `POST /api/salidas/pendientes` sin el encabezado `X-Iapro-Firma` y con una
  firma de hace 600 segundos, `POST /api/email/brevo` sin `Authorization` y con otro Bearer, y `POST /api/email/baja`
  con un token firmado para el uso `agendar` · Entonces las cuatro primeras responden 401; la de `/api/email/baja` no
  deja ningún `PATCH` a `…/rest/v1/leads` ni cambia `consentimiento_marketing` de nadie; en ninguno de esos casos hay
  una llamada a `https://abcdefghijklmnopqrst.supabase.co` ni al `ProveedorCrm`; con `N8N_HMAC_SECRET` sin valor
  `POST /api/crm/etapas` responde 503; y con el token del uso `baja`, `leadDelToken` devuelve `{ ok: false }`, que es lo
  que hace a la página mostrar `agendaCorreo.noValidoTitulo` = «Este enlace ya no sirve» con el botón «Ir al
  diagnóstico» · **Integración:** permisos (une RF-52 · C1 y C2 con RN-19 · C6 y C7 y RF-36; esta interfaz no tiene rol
  ni sesión, ver §6 S1) · **Verifica:** `src/lib/integracion-seguimiento.test.ts` › «INT-1 · C6 · cada puerta exige su
  credencial y cada token su uso»
- **C7** · Dado el lead de C1 con `correo_secuencia = "se"`, `correo_paso = 4`, `correo_estado = "activo"`,
  `correo_ultimo_envio` el viernes `2026-12-18T13:00:00.000Z`, `correo_clics = 0` e `interes = "frio"` · Cuando llegan a
  `POST /api/email/brevo`, con el Bearer correcto, el evento
  `{"event":"click","email":"cliente.prueba@ejemplo.cl","tags":["se-e4"],"link":"https://ejemplo.cl/agendar?t=1.x"}` a
  las `2026-12-18T15:00:00.000Z` y después el evento `{"event":"unsubscribed","tags":["se-e4"]}`, y más tarde corre
  `POST /api/salidas/pendientes` el viernes `2026-12-25T13:00:00.000Z` · Entonces tras el clic el lead queda con
  `{ correo_clics: 1, interes: "caliente" }` y `correo_eventos` suma una fila `{ codigo: "se-e4", tipo: "clic" }`; tras
  la baja queda con `{ correo_estado: "baja", consentimiento_marketing: false }` y `correo_eventos` suma **exactamente
  una** fila `{ codigo: "se-e4", tipo: "baja" }` (ninguna repetida) con un solo `PATCH` a `leads`; la pasada del 25 no
  encola `secuencia:<id>:se-e5` ni ninguna otra salida `correo` para ese lead; y en todo el caso la app no hace ningún
  `POST` a `…/rest/v1/salidas` con destino `crm` (esa copia la encola el trigger `leads_crm_cambio`)
  · **Integración:** estados (une RN-20 · C2 con RN-19 · C10 y C11 y RF-53 · C7) · **Verifica:**
  `src/lib/integracion-seguimiento.test.ts` › «INT-1 · C7 · el clic se mide, la baja saca al lead y nada se escribe dos
  veces»
- **C8** · Dado el mismo lead activo en SE y, en escenarios separados, (a) un `ProveedorCrm` cuyo
  `negociosModificadosDesde` rechaza con `new Error("HubSpot respondió 500 al buscar negocios")`, (b) un Supabase que
  responde 500 al encolar la salida de `se-e2` y (c) `SUPABASE_URL` sin valor al llegar `POST /api/email/baja` desde la
  página (`origen=pagina`) · Cuando corren `POST /api/crm/etapas` firmado, la pasada `POST /api/salidas/pendientes`
  firmada y esa baja · Entonces (a) responde `{ status: 502, body: { ok: false } }` sin tocar `leads`, (b) responde 200
  con las salidas que sí leyó y el lead sigue con su `correo_paso` anterior, y (c) responde 303 a
  `/email/baja?t=<token>&error=1`, la vista que muestra `bajaCorreo.error` = «No pudimos completar la baja. Inténtalo de
  nuevo en unos minutos o escríbenos a contacto@iapro.cl.»; en los tres, ninguna línea que recibió el logger contiene
  `cliente.prueba@ejemplo.cl`, «Ana Prueba», `prueba-prueba-prueba` ni `sb_secret_` · **Verifica:**
  `src/lib/integracion-seguimiento.test.ts` › «INT-1 · C8 · con el CRM o Supabase caídos nadie se queda sin avanzar»
- **C9** · Dado el diff de la rama contra la de integración · Cuando corren
  `pnpm vitest run src/lib/integracion-seguimiento.test.ts src/lib/integracion-cerebro.test.ts src/lib/integracion-escritura.test.ts src/lib/n8n-sin-negocio.test.ts src/lib/email src/lib/correos src/lib/etapas.test.ts src/lib/crm-etapas.test.ts src/lib/salidas.test.ts src/lib/calendly-webhook.test.ts`
  y `git diff origin/dev...HEAD -- 'src/lib/email/secuencia.ts' 'src/content/email-s1.ts' ':(exclude).fabrica'` ·
  Entonces el primero termina sin ningún `failed` y el segundo no muestra ninguna línea eliminada (ninguna que empiece
  con `-` fuera de la cabecera del diff): la tanda no cambió la secuencia S1 del Diagnóstico ni rompió las tandas A y B
  · **Verifica:** los dos comandos exactos de arriba

## 6. Riesgos y supuestos

- **Riesgo de datos (irreversible):** esta spec no escribe en ninguna parte: su único archivo es un test con `fetch`, el
  reloj y el logger simulados y un modelo de Supabase **en memoria**; nunca toca el proyecto `embudo-iapro` de
  producción, el portal `52065410` de HubSpot ni el n8n **iapro · PRODUCCIÓN**. Lo irreversible lo traen los bloques:
  las migraciones de RF-51 y RN-20 (las aplica el responsable, RO-02), el negocio creado en el CRM y cada correo
  encolado, que una vez enviado no se retira. Esta spec existe justo para medir que no se manda nada dos veces (C4, C7).
- **Riesgo de seguridad:** ninguno nuevo. El test no lee variables de entorno reales; los secretos de los casos son
  inventados (`prueba-prueba-prueba`, `sb_secret_x`) y C8 verifica que ningún log lleve el email, el nombre ni una
  clave. Las cuatro puertas de la tanda se prueban rechazando sin su credencial (C6).
- **Nivel esperado: alto**, por la tanda completa: lo fijan `n8n/workflows/**` y `n8n/codigo/**` (RF-52) y
  `supabase/migrations/**` (RF-51 y RN-20), altos por `riesgo.reglas_proyecto` de `factory.config.json`; también suben
  `src/app/api/**` y `src/lib/salidas.ts` a medio. Este bloque por sí solo sería `bajo` (un test co-ubicado) y **no
  baja** el nivel de la tanda: riesgo y auditoría se evalúan una sola vez sobre todo (referencia §Tanda). Sin
  auto-merge: lo mergea el responsable.
- **S1 · `permisos` sin roles:** esta interfaz no tiene sesión de usuario ni roles (skill `stack-app` §Pantalla y
  servidor: «la landing es pública y no hay sesión ni middleware»), así que la clase `permisos` se verifica como lo que
  sí protege cada puerta: la firma `X-Iapro-Firma` de `/api/crm/etapas` y `/api/salidas/pendientes`, el Bearer de
  `/api/email/brevo` y la separación de usos del token de los enlaces (C6).
- **S2 · Una sola búsqueda y una sola fila por evento:** los bloques 4 y 5 tocan los dos `manejarEventoBrevo`
  (`01-spec-RN-20.md` §4 y `01-spec-RN-19.md` §4) y cada uno declara que, si el otro ya dejó el despacho por etiqueta,
  él solo suma lo suyo. La integración asume que un mismo evento de Brevo se resuelve con **una** búsqueda del lead y
  deja **una** fila en `correo_eventos` y un solo `PATCH` (C7): cada tipo de evento tiene un solo camino
  (`click` y `opened` por el bloque 4, `hard_bounce`, `spam` y `unsubscribed` por el bloque 5), y por eso conviven
  `rpc/lead_por_email` y `rpc/lead_correo_por_email` sin llamarse las dos para el mismo evento.
- **S3 · El orden de construcción es el de los bloques** (1 → 5): la pasada de `POST /api/salidas/pendientes` termina
  haciendo tres cosas en la misma corrida —entregar las salidas `crm` (RF-51), aplicar las salidas de SE (RN-19) y
  elegir el correo que toca (RF-53)—. C1 prueba ese orden tal como queda: primero las salidas de la secuencia, después
  el correo nuevo, porque si no un lead que agendó podría recibir otro correo en la misma pasada
  (`01-spec-RN-19.md` §3 SÍ: «la pasada aplique esas salidas antes de elegir el correo que toca»).
- **S4 · La rama `demo_hecha` admite a quien ya agendó** (`correo_estado = "agendo"`): lo fija `01-spec-RF-53.md` S4
  desde Spec RF-53 («quien llega a `demo_hecha` sin `prueba` recibe `se-e4`»), y por eso en C1 el mismo lead que salió
  por agendar vuelve a `activo` en el paso 5. «Nadie revive» (RN-19) se aplica a `baja`, `rebote`, `queja` y
  `convertido`, no a `agendo`.
- **S5 · Las etapas que vuelven del CRM no mueven el negocio:** `01-spec-RF-52.md` §3 NO («lo que vino del CRM no se le
  devuelve al CRM») y su C10; por eso en C1 y C2 no aparece ninguna salida `mover_negocio`, aunque `etapa_venta` llegue
  a `cliente`. Quien la encola es `POST /api/conversion` en la Tanda D (Spec §6.7 RF-55).
- **S6 · El modelo en memoria no es la base:** los triggers `leads_evento_cambio` y `leads_crm_cambio` se simulan en el
  test (como ya hace `src/lib/integracion-cerebro.test.ts` con `leads_crm_alta`); su texto real se verifica en la
  migración de RF-42, ya aplicada. Si el modelo y la migración se separaran, manda la migración.
- **S7 · Las dos migraciones de la tanda (RF-51 y RN-20) todavía no están aplicadas en producción** cuando el PR entra a
  `dev`: el test no las necesita (el modelo en memoria acepta `crm_negocio_id` y la función de lectura), pero el paso
  del responsable sigue siendo aplicarlas antes de que esto corra en `main` (RO-02).
- **S8 · Las fechas de los casos son días hábiles de Chile:** el 15, el 16, el 18 y el 25 de diciembre de 2026 son
  martes, miércoles, viernes y viernes, y las horas elegidas (`13:00Z` = 10:00 y `15:00Z` = 12:00) caen dentro de las
  9:00–18:00 de RN-11, para que el horario hábil no sea lo que explique un correo que no salió (Spec RN-11 ·
  `01-spec-RF-53.md` C9).

## 7. Preguntas abiertas

- P1 · Si un lead sale de SE (`agendo`, `baja`) mientras su salida `correo` de tipo `secuencia` sigue `pendiente` en la
  cola, ese correo se envía igual hasta 10 minutos después. ¿Hace falta un estado `cancelada` en `salidas`? ·
  **Bloquea:** no · **Se resuelve con:** Spec RF-44 no tiene ese estado y RN-19 no lo pide (misma pregunta en
  `01-spec-RN-19.md` P2); queda para el PR como pendiente.
- P2 · El recorrido de C1 deja al mismo lead con `correo_agendo_desde = "se-e1"` y después activo otra vez en `se-e4`.
  ¿Sergio quiere ver esos dos momentos separados en alguna parte, o basta con `correo_eventos`? · **Bloquea:** no ·
  **Se resuelve con:** Spec RN-19 solo exige guardar el último correo al salir; la vista `embudo_metrica` (RF-50) no
  mira la secuencia.
- P3 · ¿La pasada de `POST /api/salidas/pendientes` (cada 10 minutos, hasta 50 salidas) aguanta la secuencia SE, las
  salidas `crm` y los avisos juntos cuando haya volumen? · **Bloquea:** no · **Se resuelve con:** Spec RF-44 fija los
  límites y no pide medirlos; con el volumen del MVP no se mide hasta tener datos reales.

## 8. Fuera de la Spec

- Una prueba de extremo a extremo contra las herramientas reales (HubSpot, Brevo, Calendly, Meta) o contra el Supabase
  de producción: la fábrica nunca habla con producción (skills `plataforma-datos` y `plataforma-automatizacion`) y la
  Spec no pide ese ambiente.
- Un panel o informe que muestre el recorrido de un lead por la tanda (la Spec solo pide la vista `embudo_metrica`,
  RF-50, que no cuenta correos ni clics).
- Marcar la columna «Estado» de RF-51, RF-52, RN-18, RF-53, RN-19 y RN-20 como construido en `docs/_md/` y regenerar el
  mapa: el cierre formal de la oferta va en otra tanda (`docs/embudo-escritura/02-plan-construccion-tandas.md` §4,
  Tanda E) y la Spec no está en §4 de ninguna spec de esta tanda.

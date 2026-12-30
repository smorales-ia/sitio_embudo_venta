# Spec · tarea 151 · INT-1 · integración de la tanda A de la campaña (un solo motor, segmentos y frecuencia)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #151 (tanda, bloque 4 de 4: integración)

## 1. Objetivo
Probar juntas las piezas que los bloques 1 a 3 construyen por separado: el estado de S1 que vive hoy en HubSpot se copia
a Supabase una sola vez y antes de que nadie decida; la misma pasada de la cola calcula el segmento, manda el correo de
S1 o de SE que toca, respeta los 2 días entre correos y deja la copia en HubSpot con valores que HubSpot acepta; y los
enlaces y eventos del correo vuelven a Supabase. No agrega comportamiento: une y verifica. Es para Sergio, que necesita
que nadie de S1 pierda su paso ni reciba un correo repetido.

## 2. Contexto (fuentes)
- **Specs de la tanda** (esta spec las cita por `<RF> · Cn` y no las redefine):
  - `.fabrica/tareas/151/01-spec-RF-61.md` (bloque 1): migración con el trigger `leads_crm_cambio` rehecho (C2), la
    función `importar_estado_s1` (C3) y la fila `crm:importar_estado_s1` (C4); `estadoCorreoS1()` del adaptador (C5); la
    importación en la pasada `crm` (C6, C7); S1 no decide sin la importación `hecha` (C8); el motor de S1 (C9 a C15); la
    copia al CRM (C17 a C19); RF-36 y RF-37 de S1 en Supabase (C20 a C23).
  - `.fabrica/tareas/151/01-spec-RF-62.md` (bloque 2): `segmentoDe` (C1 a C5), `pasadaSegmentos` y su `PATCH` (C6, C7),
    la app no escribe `lead_eventos` ni `salidas` (C8), `correo_secuencia` en los triggers (C9, C10), la misma pasada de la
    cola (C13), `ninguna` no cierra SE (C15).
  - `.fabrica/tareas/151/01-spec-RN-24.md` (bloque 2): precedencia y `transicionSegmento` (C1 a C14); en especial agendar
    → `s2` con `correo_agendo_desde` (C5), `s3` y `s4` (C8), terminó S1 → `s3` (C9).
  - `.fabrica/tareas/151/01-spec-RN-25.md` (bloque 3): `puedeRecibirMarketing` (C1) en S1 (C2, C5, C6) y en SE (C4).
- **Spec §2.7** · RF-61, RF-62, RN-24, RN-25 (leídas por el mapa; las cuatro «pendiente»; el mapa marca RF-61 como
  «retirada» por error, ver `01-spec-RF-61.md` P6). **Spec §2.6** · RN-09 a RN-14, RF-36 a RF-38 (siguen valiendo) y el
  aviso del retiro de RF-34 y RF-35. **Spec §2.1.1** (líneas 109 a 117): opciones de las 9 propiedades de correo.
  **Spec §6.3** · RF-44 (cola `salidas`, `armarSalida`, entrega `crm` por la app), RN-15, RN-16. **Spec §6.6** · RF-53,
  RN-19, RN-20.
- **Pedido** (cuerpo del issue, «Notas»): «Nadie puede perder su paso en la secuencia: la migración copia … antes de que
  el motor nuevo decida»; los recordatorios no cuentan para RN-25; todo con `fetch` y reloj simulados. Diseño
  `docs/campana-marketing/01-diseno-construccion.md` §1 («Regla de la tanda A»), §2 (la pasada: segmento, correo, cola),
  §3 (transiciones), §4 («Copia al CRM») y §10 (trampas). Plan `docs/campana-marketing/02-plan-construccion-tandas.md`
  §4 «Tanda A · Lo que no se rompe» y §6 fila A («nadie queda en el paso 0»).
- **Lo que las demás specs dejan a esta** (Grep `INT-1` e `integración` en `.fabrica/tareas/151/01-spec-*.md`):
  - `01-spec-RF-62.md` §6: que la copia no mande a `iapro_email_secuencia` un valor que no es opción (p. ej. `se`) → C5.
  - `01-spec-RN-24.md` S6: que el motor de S1 tome como entrada a quien tiene `correo_secuencia = 's1'` y
    `correo_estado` nulo → C1.
  - `01-spec-RN-25.md` P1: que la copia al CRM exista → C5.
  - Ninguna spec de otra tarea deja nada a #151 (Grep `→ #151` en `.fabrica/tareas/*/01-spec*.md`: solo las de esta
    tarea). Las tandas B y C (#152, #153) no tienen carpeta todavía.
- **Código medido (FA-48, 30-dic-2026):**
  - `manejarPendientesSalidas` (`src/lib/salidas.ts:482-549`) lee primero las salidas `correo` y `social`, después corre
    `pasadaCrm` (línea 530) y al final la pasada de SE (líneas 534-546): lo que una pasada encola sale en la siguiente.
  - `pasadaCrm` entrega `upsert_contacto` con `crm.upsertContacto(leads)` salvo que `naceHecha` (líneas 359-364 y
    416-433); sin CRM la salida espera (línea 419).
  - `armarSalida` (líneas 229-258) conserva `etiqueta`; `mensajeBrevoSalida` de `n8n/codigo/salidas.mjs:19-30` la manda
    como `tags`.
  - `src/app/api/salidas/pendientes/route.ts` crea el CRM con `crearProveedorCrm(process.env, …)`
    (`src/lib/proveedores/elegir.ts:50-66`: `hubspot` sin `HUBSPOT_TOKEN` → `null`) y el sitio con `urlSitio()`
    (`SITIO_URL`, `src/config/publico.ts:51-56`).
  - `leadDelToken` (`src/lib/email/rutas.ts:529-571`) ya resuelve un token con uuid en Supabase; `manejarBaja`
    (líneas 464-501) responde 400 a un token que no es de baja.
  - Los modelos de Supabase en memoria con triggers de `leads` ya existen en `src/lib/integracion-conversion.test.ts`
    (líneas 172-230) y `src/lib/integracion-seguimiento.test.ts` (líneas 165-200), con las listas de columnas copiadas a
    mano (patrón, no se importa).
- **Spec y candado:** `docs/_md/**` está en `FIJAS` (`.claude/hooks/candado.mjs:107`): ningún agente marca las filas.
- Sin adjuntos, sin ADR del tema. RO-04 y RO-06 (`docs/brain/reglas/salidas.md`) ya las cubren `01-spec-RF-61.md` C7 y C15.

## 3. Alcance
**SÍ**
- Un test de integración nuevo con:
  - un Supabase en memoria: tablas `leads`, `citas`, `salidas`, `correo_eventos` y `lead_eventos`, los filtros de
    PostgREST que usan las rutas, los incrustados (`citas(...)`, `leads(...)`), `on_conflict`, `rpc/importar_estado_s1`
    y `rpc/lead_correo_por_email`;
  - los dos triggers de `leads` simulados con las listas de columnas **leídas** de la migración de RF-61 (no copiadas a
    mano), para que una diferencia entre la migración y el código falle aquí;
  - un HubSpot simulado detrás del `fetch` global, que rechaza con 400 un upsert con un valor que no es opción;
  - `fetch`, reloj (`vi.setSystemTime`) y logger simulados, y las rutas reales: `src/app/api/salidas/pendientes/route.ts`,
    `src/app/api/salidas/hecha/route.ts`, `src/app/api/email/brevo/route.ts` y `src/app/api/email/baja/route.ts`, más
    `leadDelToken` (RF-38).
- Las cuatro clases (skill `spec-factory` §Tanda): `estados` (C1 a C5), `documentos` (C6), `navegación` (C7) y
  `permisos` (C8).
- Con Supabase caído nada se pierde en silencio ni se filtra un dato de la persona o un secreto (C9).
- Lo que la tanda no debía cambiar sigue igual y en verde, y la Spec y su mapa no cambian en la rama (C10).
- Lo mínimo para unir, solo si C1 o C3 fallan por el orden de las pasadas: que la importación del estado de S1 ocurra
  antes de que la pasada de segmentos o la de S1 escriban a un lead que la importación todavía no copió (§4, §6).

**NO**
- Rehacer o corregir un bloque: si un criterio de RF-61, RF-62, RN-24 o RN-25 falla, se arregla en su bloque.
- Cualquier comportamiento nuevo: otro segmento, otro correo, otra columna, otra propiedad u opción de HubSpot, otra
  ruta o un workflow de n8n (Spec §2.7; diseño D4 y D8).
- Los correos de S2, S3, S4 y el boletín, la asistencia y la baja definitiva (RF-63 a RF-66, RN-26, RN-27): son de las
  tandas B y C del plan (`02-plan-construccion-tandas.md:94-111`) y no están en la línea «Requisitos» del pedido.
- Cambiar la columna «Estado» de RF-61, RF-62, RN-24, RN-25, RF-34 y RF-35 en
  `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` o correr `pnpm spec:mapa`: `docs/_md/**` está bajo candado; lo hace
  una sesión de Sergio al publicar la tanda (§6, P2).
- Tocar la migración, `src/lib/proveedores/**`, `src/lib/email/**`, `src/lib/correos/secuencia-diagnostico.ts`,
  `src/lib/correos/frecuencia.ts`, `src/lib/correos/motor.ts`, `src/content/**`, `n8n/**`, los recordatorios ni las
  migraciones aplicadas.
- Modificar `src/lib/integracion-cerebro.test.ts`, `integracion-escritura.test.ts`, `integracion-seguimiento.test.ts`,
  `integracion-conversion.test.ts` ni `integracion-redes.test.ts`: se corren tal cual (C10).
- Aplicar la migración en Supabase, despublicar `embudo-email-envios` en el n8n **iapro** · **PRODUCCIÓN** o hablar con
  HubSpot real: pasos de Sergio (§6).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/integracion-campana.test.ts` | crear | tests de C1 a C9: recorrido de la tanda con Supabase y HubSpot en memoria, triggers leídos de la migración, reloj y logger simulados y las rutas reales |
| `src/lib/salidas.ts` | modificar | solo si C1 o C3 fallan por el orden: en `manejarPendientesSalidas`, la pasada `crm` (que hace la importación) corre antes que la de segmentos y la de S1, y la de segmentos no escribe mientras la salida `importar_estado_s1` exista sin estar `hecha` |
| `src/lib/correos/segmentos.ts` | modificar | solo si C1 falla porque `pasadaSegmentos` guarda solo `correo_secuencia`: guarda lo que devuelve `transicionSegmento` (`01-spec-RN-24.md` S7) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 151`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/151/` · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (esta spec no toca plantillas copia de producción).

**Datos de las pruebas** (inventados):
- `AHORA` = martes 29-dic-2026 13:00Z (10:00 en Chile). «P1» = `POST /api/salidas/pendientes` firmado a `AHORA`; «P2» y
  «P3», la misma llamada a `AHORA` + 10 y + 20 minutos. Después de cada pasada, cada salida `correo` que la ruta devolvió
  se confirma en `POST /api/salidas/hecha` con `idExterno` `brevo-<n>`.
- Supabase `https://abcdefghijklmnopqrst.supabase.co`; `SITIO_URL` = `https://sitio-prueba.cl`; `HUBSPOT_TOKEN`,
  `N8N_HMAC_SECRET`, `BREVO_WEBHOOK_TOKEN` y `SUPABASE_SECRET_KEY` se generan en el test con `randomBytes` (cuatro valores
  distintos, nunca escritos en el archivo).
- **Leads sembrados** (`oferta = diagnostico` salvo Gloria; `consentimiento_marketing = true` salvo Eva; `proceso_principal`
  y `tamano_empresa` = el primer valor de `PROCESOS` y `TAMANOS` de `src/lib/lead.ts`; `hubspot_sincronizado = true` y
  `hubspot_intento_en = creado_en`; todas las columnas `correo_*` e `interes` en `null`; ids
  `00000000-0000-4000-8000-0000000000NN`):

  | NN | Nombre · email | calificacion | creado_en | Otro |
  |---|---|---|---|---|
  | 01 | Ana Prueba · `ana@ejemplo.cl` | califica | AHORA − 3 h | `telefono = +56900000000` |
  | 02 | Beto Prueba · `beto@ejemplo.cl` | califica | AHORA − 20 días | — |
  | 03 | Carla Prueba · `carla@ejemplo.cl` | no_es_momento | AHORA − 1 día | — |
  | 04 | Dani Prueba · `dani@ejemplo.cl` | no_es_para_ti | AHORA − 1 día | — |
  | 05 | Eva Prueba · `eva@ejemplo.cl` | califica | AHORA − 3 h | `consentimiento_marketing = false` |
  | 06 | Felipe Prueba · `felipe@ejemplo.cl` | califica | AHORA − 10 días | una cita `agendada`, `inicio` = AHORA + 2 días |
  | 07 | Gloria Prueba · `gloria@ejemplo.cl` | califica | AHORA − 3 h | `oferta = escritura` |
  | 08 | Iván Prueba · `ivan@ejemplo.cl` | califica | AHORA − 4 días | — |

- **HubSpot simulado** (estado del motor viejo): la búsqueda `POST …/crm/v3/objects/contacts/search` devuelve, en una sola
  página, los contactos con `iapro_email_estado`:
  - Beto (id `102`): `s1`, paso `"3"`, `activo`, último envío AHORA − 2 días − 1 hora, último clic AHORA − 2 días, clics
    `"1"`, interés `tibio`;
  - Felipe (id `106`): `s1`, paso `"3"`, `activo`, último envío AHORA − 4 días, clics `"0"`, interés `frio`;
  - Iván (id `108`): `s1`, paso `"2"`, `activo`, último envío AHORA − 1 día, clics `"0"`, interés `frio`;
  - Zoe (id `110`, `zoe@ejemplo.cl`): `s1`, paso `"5"`, `activo`, sin fila en `leads`.

  El batch upsert `POST …/crm/v3/objects/contacts/batch/upsert` responde 200, salvo que una propiedad
  `iapro_email_secuencia`, `iapro_email_estado`, `iapro_interes` o `iapro_email_paso` traiga un valor fuera de Spec §2.1.1
  (`s1 · s2 · s3 · s4 · ninguna`; `activo · terminado · agendo · baja · rebote · queja · pausado`; `frio · tibio ·
  caliente`; `"0"` a `"7"`): entonces responde 400, como HubSpot, que hace fallar el upsert entero.
- **Triggers del modelo:** un `PATCH` o la RPC que cambia en `leads` una columna nombrada como
  `old.<col> is distinct from new.<col>` en el **último** `create trigger leads_crm_cambio` de
  `supabase/migrations/20261230120000_campana_segmentos.sql` encola una salida `crm` `upsert_contacto` `pendiente` con
  clave `crm:<id>:<microsegundos>`; una que cambia una columna del último `create trigger leads_evento_cambio` del mismo
  archivo agrega a `lead_eventos` una fila con `lead_id`, `paso_embudo`, `calificacion`, `etapa_venta`, `oferta` y
  `correo_secuencia` del lead. El modelo nace con la fila `crm:importar_estado_s1` que inserta esa migración
  (`01-spec-RF-61.md` C4), y su `rpc/importar_estado_s1` hace lo que dice `01-spec-RF-61.md` C3.

**Del cambio:**
- **C1** · Dado el modelo recién sembrado y `HUBSPOT_TOKEN` presente · Cuando corren P1 y P2 · Entonces:
  - la salida `crm:importar_estado_s1` queda `hecha` y HubSpot recibió **una sola** búsqueda de contactos en las dos
    pasadas;
  - Beto queda `correo_secuencia = s1`, `correo_paso = 3`, `correo_estado = activo`, `correo_clics = 1`,
    `interes = tibio` y `correo_ultimo_envio` = el de HubSpot; Iván, `s1`, paso `2`, `activo`; ninguno de los dos tiene
    una salida con clave `secuencia:<su id>:%`;
  - Felipe queda `correo_secuencia = s2`, `correo_estado = agendo`, `correo_agendo_desde = s1-e3` y `correo_paso = 3`, sin
    ninguna salida `secuencia:<su id>:%`;
  - Ana tiene exactamente una salida, `secuencia:<id de Ana>:s1-e1` (`destino = correo`, `tipo = secuencia`), y queda
    `correo_secuencia = s1`, `correo_paso = 1`, `correo_estado = activo`, `correo_clics = 0`, `interes = frio`;
  - Gloria tiene exactamente una salida, `secuencia:<id de Gloria>:se-e1`, y queda `correo_secuencia = se`;
  - no existe ningún lead con `zoe@ejemplo.cl` y ningún log contiene un email.

  · **Integración:** estados (une RF-61 · C3, C5, C6, C8, C9 y C14 (a) con RF-62 · C1 y C13 y RN-24 · C3 y C5)
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C1 · la importación llega antes que el segmento y S1 sigue donde iba»
- **C2** · Dado el estado final de C1 · Cuando se lee el modelo · Entonces Carla queda `correo_secuencia = s3`, Dani `s4`
  y Eva `ninguna`, cada una con exactamente una fila en `lead_eventos` con ese `correo_secuencia`; Felipe tiene una fila
  con `correo_secuencia = s2`; ninguna de las tres tiene una salida `correo`; Gloria no tiene ninguna fila de
  `lead_eventos` con `correo_secuencia` en `s1 · s2 · s3 · s4 · ninguna`; y la app no hizo ningún `POST` a
  `/rest/v1/lead_eventos` (las filas las dejó el trigger)
  · **Integración:** estados (une RF-62 · C6, C8 y C9 con RN-24 · C1 y C8 y RF-61 · C2)
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C2 · cada segmento queda guardado con su fila de historial»
- **C3** · Dado el modelo recién sembrado y **sin** `HUBSPOT_TOKEN` en P1 · Cuando corre P1 y después, con el token
  puesto, P2 y P3 · Entonces (diseño §1 «Regla de la tanda A»; plan §6, fila A):
  - tras P1: la salida `crm:importar_estado_s1` sigue `pendiente` con 0 intentos, no hay ninguna salida con clave
    `secuencia:%:s1-e%`, queda el log `s1_esperando_importacion` y Beto, Felipe e Iván siguen con `correo_paso` y
    `correo_estado` en `null`;
  - tras P3: Iván queda `correo_secuencia = s1`, `correo_paso = 2`, `correo_estado = activo`; Beto, `s1`, paso `3`;
    Felipe, `s2`, `agendo`, `s1-e3`;
  - en ninguna de las tres pasadas existe una salida `secuencia:<id de Iván>:s1-e1`, `…:s1-e2`,
    `secuencia:<id de Beto>:s1-e1` a `…:s1-e3` ni `secuencia:<id de Felipe>:s1-e%`.

  · **Integración:** estados (une RF-61 · C3, C7 y C8 con RF-62 · C13 y RN-24 · C3)
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C3 · si la importación se atrasa, nadie pierde su paso ni recibe un correo repetido»
- **C4** · Dado el estado final de C1 · Cuando corre la pasada cada día a las 13:00Z (10:00 en Chile) desde el 30-dic-2026
  hasta el 5-feb-2027, ambos incluidos, confirmando las salidas `correo` como en «Datos» · Entonces, mirando las salidas
  `destino = correo` y `tipo = secuencia` de cada lead por `creado_en`:
  - entre dos salidas seguidas del mismo lead hay al menos 172 800 000 ms (RN-25), y ninguna se creó un sábado ni un
    domingo en hora de Chile (RN-11);
  - Ana tiene `s1-e1` a `s1-e7`, cada una una vez y en ese orden, con al menos 2, 2, 3, 3, 4 y 7 días entre la anterior y
    la de los correos 2 a 7 (RN-10); Beto, solo `s1-e4` a `s1-e7`; Iván, solo `s1-e3` a `s1-e7`;
  - Gloria tiene solo códigos `se-e<n>`, cada uno una vez, el primero `se-e1`;
  - Carla, Dani, Eva y Felipe no tienen ninguna;
  - al final, Ana, Beto e Iván quedan `correo_estado = terminado` y `correo_secuencia = s3`, cada uno con una fila de
    `lead_eventos` con `correo_secuencia = s3`.

  · **Integración:** estados (une RF-61 · C11 y C12, RN-25 · C2, C4 y C5 y RN-24 · C9)
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C4 · seis semanas de pasadas: nunca dos correos en menos de 2 días y S1 termina en s3»
- **C5** · Dado el estado final de C1 · Cuando corre P3 · Entonces:
  - ninguna salida `crm` está `fallida` ni tiene `intentos` mayor que 0, y HubSpot no respondió ningún 400;
  - en el último upsert que HubSpot recibió de cada email: Ana trae `iapro_email_secuencia: "s1"`,
    `iapro_email_paso: "1"`, `iapro_email_estado: "activo"`, `iapro_email_clics: "0"` e `iapro_interes: "frio"`; Felipe,
    `"s2"`, `"agendo"` e `iapro_email_agendo_desde: "s1-e3"`; Carla, `iapro_email_secuencia: "s3"`; Dani, `"s4"`; Eva,
    `"ninguna"`;
  - el upsert de Gloria, si lo hubo, no trae ninguna propiedad `iapro_email_*` ni `iapro_interes`;
  - ningún upsert trae `iapro_email_ultima_apertura`, y ningún email aparece en una URL hacia `api.hubapi.com`.

  · **Integración:** estados (une RF-61 · C2, C17, C18 y C19 con RF-62 · C10 y RN-24 · C5 y C8)
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C5 · la copia al CRM lleva el segmento y el estado con valores que HubSpot acepta»
- **C6** · Dado el estado final de C1 · Cuando (1) se toman de la respuesta de P2 las salidas `correo` de Ana y de Gloria y
  se pasan por `mensajeBrevoSalida(salida, "marketing@ejemplo.cl", "respuestas@ejemplo.cl")` de `n8n/codigo/salidas.mjs`;
  (2) se confirman en `POST /api/salidas/hecha`; (3) llega a `POST /api/email/brevo`, con el Bearer válido, el evento
  `{ event: "click", email: <to[0].email del mensaje de Ana>, tags: <tags de ese mensaje>, link: <la URL /agendar de su
  htmlContent>, ts_event: <10 minutos después de su envío, en segundos> }`; y (4) corre P3 · Entonces:
  - el mensaje de Ana tiene `to[0].email = "ana@ejemplo.cl"`, `tags: ["s1-e1"]`, `subject` igual al `asunto` que da
    `armarCorreoS1(1, …)` con los datos de Ana, y `headers` con `List-Unsubscribe` y `List-Unsubscribe-Post`; ni el
    mensaje ni la carga de su salida contienen `+56900000000`;
  - el mensaje de Gloria tiene `tags: ["se-e1"]`;
  - tras (2) las dos salidas quedan `hecha` y P3 no las devuelve;
  - (3) responde 200, `correo_eventos` tiene la fila `codigo = s1-e1`, `tipo = clic` de Ana, Ana queda `correo_clics = 1`
    e `interes = caliente`, y esa llamada no hizo ningún `fetch` a `api.hubapi.com`;
  - tras (4), el último upsert de Ana en HubSpot trae `iapro_interes: "caliente"` e `iapro_email_clics: "1"`.

  · **Integración:** documentos (une RF-61 · C9, C17 y C20 con RF-44 `armarSalida` y el transporte de `embudo-salidas`)
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C6 · el correo de S1 sale armado para Brevo y su clic vuelve a Supabase y a la copia»
- **C7** · Dado el estado tras C6 · Cuando (1) se toma la única URL que empieza con `https://sitio-prueba.cl/agendar?t=`
  del `htmlContent` de Ana y se llama `leadDelToken(<su t>, …)` con el secreto y el Supabase del modelo; (2) se toma la
  única URL que empieza con `https://sitio-prueba.cl/email/baja?t=` y se hace `POST /api/email/baja` con el formulario
  `t=<su t>&origen=pagina`; y (3) corre la pasada siguiente · Entonces:
  - la URL de (1) trae `utm_source=email`, `utm_medium=s1`, `utm_campaign=secuencia-s1` y `utm_content=s1-e1`, y
    `leadDelToken` devuelve `{ ok: true, nombre: "Ana Prueba", email: "ana@ejemplo.cl", oferta: "diagnostico" }`;
  - ninguna URL del mensaje contiene `ana@ejemplo.cl` ni `Ana`;
  - (2) responde 303 con `Location: /email/baja?listo=1`, Ana queda `correo_estado = baja` y
    `consentimiento_marketing = false`, y `correo_eventos` tiene su fila `codigo = s1-e1`, `tipo = baja`;
  - tras (3), Ana queda `correo_secuencia = ninguna`, no tiene ninguna salida `correo` nueva, y la pasada siguiente a esa
    deja en HubSpot su upsert con `iapro_email_estado: "baja"`, `iapro_email_secuencia: "ninguna"` e
    `iapro_consentimiento_marketing: "false"`.

  · **Integración:** navegación (une RF-61 · C13 y C22 con RF-38, RF-62 · C2 y RN-24 · C1; el salto es del correo a
  `/agendar` y a `/email/baja`, ver §6 S1)
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C7 · los enlaces del correo llevan a la agenda de Ana y la baja la saca de todo»
- **C8** · Dado el estado final de C1 · Cuando se llaman:
  - (a) `POST /api/salidas/pendientes` con `X-Iapro-Firma` calculada con el valor de `BREVO_WEBHOOK_TOKEN`;
  - (b) `POST /api/email/brevo` con el evento de C6 (3) y `Authorization: Bearer <N8N_HMAC_SECRET>`;
  - (c) `POST /api/email/baja?t=<el t de agendar de Ana>`;
  - (d) `leadDelToken(<el t de baja de Ana>, …)`.

  · Entonces (a) y (b) responden 401 sin ninguna llamada a `https://abcdefghijklmnopqrst.supabase.co` ni a
  `api.hubapi.com`; (c) responde 400 y Ana sigue con `consentimiento_marketing = true`; (d) devuelve `{ ok: false }`; el
  modelo queda igual que antes de las cuatro llamadas; y `src/app/api/email/pendientes/route.ts` y
  `src/app/api/email/enviado/route.ts` no existen.
  · **Integración:** permisos (une RF-61 · C24, RF-36, RF-37, RF-38 y RN-13 con la firma de RF-44; la interfaz no tiene
  roles ni sesión, ver §6 S2)
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C8 · cada puerta acepta solo su firma o su token»
- **C9** · Dado el estado final de C1 y el `fetch` hacia Supabase respondiendo 500 a todo · Cuando se llaman
  `POST /api/salidas/pendientes` firmado, `POST /api/email/brevo` con el evento de C6 (3) y el Bearer válido, y
  `POST /api/email/baja?t=<el t de baja de Ana>` · Entonces las tres responden 502 y ninguna lanza; no hay ninguna llamada
  a `api.hubapi.com`; y ninguna línea que recibieron `console.log` ni `console.error` contiene `ana@ejemplo.cl`,
  `Ana Prueba`, `+56900000000` ni el valor de ninguno de los cuatro secretos
  · **Integración:** estados (camino de error: RN-16 y RO-06, une RF-61 · C15 y C20 con RF-62 · C11)
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C9 · con Supabase caído todo responde 502 sin datos de la persona ni secretos»
- **C10** · Dado la rama con los cuatro bloques · Cuando corren, después de
  `test -d node_modules || pnpm install --frozen-lockfile`:
  - `pnpm vitest run src/lib/integracion-campana.test.ts src/lib/correos src/lib/migracion-campana-segmentos.test.ts src/lib/salidas.test.ts src/lib/salidas-rutas.test.ts src/lib/salidas-n8n.test.ts src/lib/proveedores src/lib/email src/lib/n8n-sin-negocio.test.ts src/lib/recordatorios.test.ts src/lib/recordatorios-n8n.test.ts src/lib/integracion-cerebro.test.ts src/lib/integracion-escritura.test.ts src/lib/integracion-seguimiento.test.ts src/lib/integracion-conversion.test.ts src/lib/integracion-redes.test.ts`;
  - `git diff --name-only origin/dev...HEAD -- 'n8n' 'src/content' 'src/lib/recordatorios.ts' 'src/lib/avisos.ts' 'src/app/api/recordatorios' 'src/app/api/email/brevo/route.ts' 'src/app/api/email/baja/route.ts' 'src/app/agendar' 'src/lib/email/token.ts' 'src/lib/hubspot.ts' 'src/lib/registroLead.ts' 'supabase/migrations/20261128200000_leads.sql' 'supabase/migrations/20261214120000_embudo_escritura.sql' 'src/lib/integracion-cerebro.test.ts' 'src/lib/integracion-escritura.test.ts' 'src/lib/integracion-seguimiento.test.ts' 'src/lib/integracion-conversion.test.ts' 'src/lib/integracion-redes.test.ts' ':(exclude).fabrica'`;
  - `git diff --name-only origin/dev...HEAD -- 'docs/_md' 'docs/brain/spec-mapa.md' ':(exclude).fabrica'`.

  · Entonces el primero termina sin ningún `failed`; el segundo no imprime nada (los textos de S1, n8n, los
  recordatorios y avisos de la cita, las rutas de RF-36 a RF-38, las migraciones aplicadas y las integraciones de las
  tandas anteriores no cambian); y el tercero no imprime nada (la Spec y su mapa los cambia Sergio, P2).
  · **Verifica:** los tres comandos exactos de arriba; son comandos y no tests porque miden la suite y el diff de la rama.

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** esta spec no escribe en ninguna parte: un test con Supabase y HubSpot en memoria,
  `fetch`, reloj y logger simulados; nunca toca el proyecto `embudo-iapro` de producción, el portal real ni el n8n
  **iapro** · **PRODUCCIÓN**. Lo irreversible lo traen los bloques: la migración escribe en `leads` de producción, la
  pasada de S1 manda correos reales que no se deshacen y la copia escribe en el único portal de HubSpot. Esta spec existe
  para medir que nadie recibe un correo repetido (C3, C4), que nadie pierde su paso (C1, C3) y que ningún upsert falla por
  un valor que no es opción (C5).
- **Riesgo que esta integración encontró al medir (FA-48), y por qué §4 trae dos archivos «solo si»:**
  - `01-spec-RF-62.md` hace correr `pasadaSegmentos` en cada pasada firmada sin esperar la importación, y
    `importar_estado_s1` solo copia a filas con `correo_secuencia` y `correo_estado` nulos (`01-spec-RF-61.md` C3). Si el
    segmento escribe `s1` en Iván (RN-09, creado hace 4 días) antes de que la importación termine, la importación lo salta
    y el motor de S1 le vuelve a mandar `s1-e1`. C3 lo mide. Un arreglo en `salidas.ts` o `segmentos.ts` tiene que dejar en
    verde `01-spec-RF-61.md` C8 y `01-spec-RF-62.md` C13 (cuyo `fetch` simulado puede no tener la fila de la importación):
    por eso §4 dice «mientras la salida exista sin estar `hecha`», no «sin fila».
  - `01-spec-RF-62.md` §3 dice que `pasadaSegmentos` hace `PATCH` con `{ correo_secuencia }`, y `01-spec-RN-24.md` S7
    dice que usa `transicionSegmento`. Si la pasada de segmentos corre antes que la de S1 y solo guarda
    `correo_secuencia`, Felipe queda `s2` sin `agendo` ni `correo_agendo_desde` (RN-14). C1 lo mide sin fijar el orden.
  - Las dos precedencias de `segmentoDe` (`01-spec-RF-62.md` §3 y `01-spec-RN-24.md` §3) no son iguales: RF-62 deja en
    `null` a quien está `activo` en SE, y RN-24 deja en `null` a quien rebotó, se quejó, se dio de baja o convirtió.
    Ningún criterio de un bloque contradice al otro, y el bloque 2 los cumple los dos. Aquí no hay criterio nuevo: la
    suite de C10 corre los dos.
- **Nivel esperado: alto** para la tanda, por `supabase/migrations/20261230120000_campana_segmentos.sql` (RF-61,
  `riesgo.reglas_proyecto`); además `src/lib/salidas.ts` y `src/lib/supabase.ts` (medio), `src/app/api/**` con dos
  archivos borrados (medio) y `src/lib/**/*hubspot*`. Este bloque solo (un test co-ubicado) sería `bajo`; si toca
  `src/lib/salidas.ts`, `medio`. No baja el de la tanda. Nunca auto-merge: el PR lo mezcla Sergio.
- **Pasos del responsable (Sergio), fuera del PR, en este orden:**
  1. Aplicar en el Supabase de producción `supabase/migrations/20261230120000_campana_segmentos.sql` y pasar su fila de
     `docs/brain/migraciones-aplicadas.md` a `aplicada` (RO-02), **antes** de que el código llegue a `main`: así la salida
     `importar_estado_s1` ya existe cuando corra la primera pasada nueva.
  2. Mezclar el PR. La primera pasada nueva copia el estado de S1 desde HubSpot (el log `s1_importado` dice cuántos
     contactos no tenían fila en `leads`, `01-spec-RF-61.md` S8) y recién entonces S1 decide.
  3. Cuando la pasada nueva responda bien, despublicar `embudo-email-envios` en el n8n **iapro** · **PRODUCCIÓN**
     (diseño §9.2). Hasta entonces recibe 404 cada 10 minutos sin enviar nada (plan §4).
  4. Una sesión suya cambia en `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` la columna «Estado» de RF-61, RF-62,
     RN-24 y RN-25 (§2.7) a «construido» (con la fecha) y la de RF-34 y RF-35 (§2.6) a «retirada», ajusta el texto de
     RN-13 al token del uuid (`01-spec-RF-61.md` P3) y corre `pnpm spec:mapa` (que hoy marca mal RF-61,
     `01-spec-RF-61.md` P6), con el mapa en el mismo commit.
- **S1 · `navegación` sin pantallas nuevas:** la tanda no crea pantallas; los saltos que cambian son los del correo de S1
  hacia `/agendar` y `/email/baja`, que ahora se resuelven por el uuid del lead en Supabase (`01-spec-RF-61.md` S2). C7
  los recorre con el correo que de verdad sale por la cola.
- **S2 · `permisos` sin roles:** la interfaz no tiene sesión ni roles (skill `stack-app` §Pantalla y servidor); la clase
  se verifica con lo que protege cada puerta: la firma HMAC de n8n, el Bearer de Brevo y los dos tokens de RN-13, que no
  se cruzan (C8), como en `.fabrica/tareas/142/01-spec-INT-1.md` S2.
- **S3 · El modelo en memoria no es la base:** filtros de PostgREST, `on_conflict`, la RPC y los triggers se simulan
  como en `src/lib/integracion-conversion.test.ts`; si el modelo y la migración se separan, manda la migración. Las listas
  de columnas de los triggers salen del archivo de la migración justo para no copiarlas a mano.
- **S4 · Fechas y feriados:** C4 mide mínimos («al menos»), no fechas exactas, así que un feriado o el orden interno de
  la pasada no lo cambian. La única fecha que fija es que nada sale sábado ni domingo (RN-11).
- **S5 · El orden de los bloques es 1 → 3:** si un bloque quedó PARCIAL, el criterio que lo une falla y lo dice; no se
  arregla aquí, salvo los dos casos «solo si» de §4 (§3 NO).

## 7. Preguntas abiertas
- P1 · ¿Basta con que la migración se aplique antes de mezclar a `main` (§6, paso 1)? Si el código llegara antes, la pasada
  de segmentos escribiría sin que exista la fila de la importación, y C3 no lo cubre. · **Bloquea:** no · **Se resuelve
  con:** RO-02 (`docs/brain/migraciones-aplicadas.md`) y diseño §9.1.
- P2 · La tanda termina RF-61, RF-62, RN-24 y RN-25 y retira RF-34 y RF-35, pero `docs/_md/**` está bajo candado para
  todo agente. Queda como paso 4 de Sergio, igual que en las tandas D y E. ¿Basta así? · **Bloquea:** no · **Se resuelve
  con:** `.claude/hooks/candado.mjs:107`; precedente `.fabrica/tareas/142/01-spec-INT-1.md` P3.

## 8. Fuera de la Spec
- Poner al día las skills de proyecto tras la tanda: `plataforma-datos` dice que las 9 `iapro_email_*` «las escribe solo
  `src/lib/email/rutas.ts`» y que el estado de S1 «sigue en HubSpot hasta TBD-20»; `plataforma-automatizacion` lista
  `embudo-email-envios` y RF-34 y RF-35 entre los workflows y rutas de hoy. `.claude/` está fuera del alcance de la
  fábrica: lo recoge el bibliotecario o Sergio.
- Poner al día `docs/email/secuencia-s1.md` y `docs/brain/infra-y-cuentas.md` con el motor nuevo (`01-spec-RF-61.md` §8).
- Una prueba con Supabase, HubSpot, Brevo o n8n reales: la fábrica nunca habla con producción.

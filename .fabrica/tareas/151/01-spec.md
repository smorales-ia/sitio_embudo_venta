# Spec · bloque 4/4 · integración (tarea 151)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «INT-1 · C1». -->

- **Bloque:** 4/4 · **RF:** INT-1 · **Base:** no

---

<!-- 01-spec-INT-1.md -->
# Spec · tarea 151 · INT-1 · integración de la tanda A de la campaña (un solo motor, segmentos y frecuencia)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #151 (tanda, bloque 4 de 4: integración)
- **Versión:** spec rehecha con las «Respuestas» del issue (`issue.md:18-35`, DF-047) y alineada con las specs vigentes
  de los bloques. `01-spec-RN-24.md` se rehízo para calzar con `01-spec-RF-62.md` y renumeró sus criterios (C1 a C19):
  esta versión cita los números nuevos. Con eso se cerró el choque que la versión anterior dejaba en §7 P1, y C6 se rehízo
  porque la entrada a SE desde `s3` ahora cuenta la ventana desde `leads.creado_en` (`01-spec-RF-62.md` C7 y S3).
- **Vuelta 2:** solo suma en §3 NO la excepción de `src/lib/integracion-cerebro.test.ts` (dos aserciones que el bloque 1
  ajusta). Para que C12 no la contradiga, ese archivo sale del segundo comando de C12 y sigue en el primero.

## 1. Objetivo
Probar juntas las piezas que los bloques 1 a 3 construyen por separado:
- el estado de S1, que hoy vive en HubSpot, se copia a Supabase una sola vez y antes de que nadie decida;
- la misma pasada de la cola calcula el segmento, manda el correo de S1 o de SE que toca y respeta los 2 días entre
  correos, también cuando una persona pasa del Diagnóstico a SE y vuelve;
- la copia en HubSpot lleva valores que HubSpot acepta, y los clics, aperturas y bajas vuelven a Supabase;
- el código puede llegar antes que la migración sin romper nada.

No agrega comportamiento: une y verifica. Es para Sergio, que necesita que nadie de S1 pierda su paso ni reciba un
correo repetido.

## 2. Contexto (fuentes)
- **Specs de la tanda** (esta spec las cita por `<RF> · Cn` y no las redefine):
  - `.fabrica/tareas/151/01-spec-RF-61.md` (bloque 1): migración con 6 columnas y el trigger `leads_crm_cambio` rehecho
    (C1, C2); la función `importar_estado_s1` (C3); la fila `crm:importar_estado_s1` y su registro RO-02 (C4);
    `estadoCorreoS1()` (C5); la importación en la pasada `crm` (C6, C7); S1 no decide sin la importación `hecha` (C8); el
    motor de S1 (C9 a C15); la copia al CRM con `iapro_email_ultima_apertura` (C17 a C19); RF-36 y RF-37 de S1 en
    Supabase (C20 a C23); el retiro de RF-34 y RF-35 (C24 a C26).
  - `.fabrica/tareas/151/01-spec-RF-62.md` (bloque 2): `segmentoDe` (C1 a C5), la excepción de SE y la vuelta a `s3`
    (C6), la entrada a SE desde `s3`, `s4` o `ninguna` con la ventana desde `creado_en` (C7 y S3), `pasadaSegmentos` y su
    `PATCH` (C8, C9), la app no escribe `lead_eventos` ni `salidas` (C10), los triggers (C11, C12), espera la importación
    (C13), sin la migración (C14), Supabase caído (C15, C16), la misma pasada de la cola y su orden (C17, C18).
  - `.fabrica/tareas/151/01-spec-RN-24.md` (bloque 2): la lista de precedencia y `transicionSegmento` (C1 a C17); en
    especial sin consentimiento → `ninguna` (C1), la oferta `escritura` no se toca (C2), entrada a `s1` por RN-09 (C3),
    D9 (C4 y C16), quien va en S1 sigue (C5), agendar → `s2` con `correo_agendo_desde` (C6), `s3` y `s4` por calificación
    (C9), terminó S1 → `s3` (C10), la vuelta de SE no se deshace (C17), la pasada guarda la transición completa (C18) y
    espera la importación (C19).
  - `.fabrica/tareas/151/01-spec-RN-25.md` (bloque 3): `puedeRecibirMarketing` (C1) en S1 (C2, C5, C6) y en SE, incluida
    la entrada `se-e1` (C4).
- **Spec §2.7** · RF-61, RF-62, RN-24, RN-25 (por el mapa, las cuatro «pendiente»). La fila de RF-61 del mapa de esta
  rama todavía dice «retirada», y RN-13 todavía dice «`<id de HubSpot>`»: el PR #158 corrige las dos cosas
  (**Respuesta:** issue.md §Respuestas RF-61 · P3 y P6). Se tratan como corregidas.
- **Spec §2.6** · RN-09 a RN-14 y RF-36 a RF-38, que siguen valiendo, y el retiro de RF-34 y RF-35. **Spec §2.1.1**:
  opciones de las 9 propiedades de correo. **Spec §6.3** · RF-44 (cola `salidas`, `armarSalida`, entrega `crm` por la
  app), RN-15 y RN-16. **Spec §6.6** · RF-53, RN-19 y RN-20.
- **Respuestas del responsable** (`issue.md` §Respuestas), que mandan sobre la versión anterior de esta spec:
  - **INT-1 · P1**: basta con que la migración se aplique antes de mezclar a `main` y quede anotada en
    `docs/brain/migraciones-aplicadas.md` (RO-02). Además, si las columnas nuevas no existen todavía, la pasada de
    segmentos no escribe nada y deja su evento en los logs: el código puede llegar primero sin romper nada → C4.
  - **INT-1 · P2**: la Spec la actualiza una sesión local al cerrar la tanda, no Sergio. El candado de `docs/_md/**` se
    queda como está → §3 NO y §6.
  - **RF-61 · P2**: `iapro_email_ultima_apertura` no se congela: la columna `correo_ultima_apertura` la escribe la
    medición y la cola la copia → C1, C7 y C8.
  - **RF-62 · P1 y RN-24 · P1** (D9): quien califica, aceptó marketing, no tiene cita y quedó fuera de la ventana de
    RN-09 entra a `s3` → C1 a C3.
  - **RF-62 · P2** (D10): quien está en `s3` o `s4` y pide `escritura` y califica entra a SE, y al terminar vuelve a
    `s3`; RN-25 impide dos correos con menos de 2 días → C6.
  - **RF-61 · P4 y RN-25 · P1**: la copia al CRM es de RF-61 y esta spec prueba que existe → C7.
  - **RF-61 · P5**: las tandas B y C son #152 y #153.
- **Pedido** (cuerpo del issue, «Notas», `issue.md:16`): «Nadie puede perder su paso en la secuencia: la migración copia
  … antes de que el motor nuevo decida»; los recordatorios no cuentan para RN-25; todo con `fetch` y reloj simulados.
  Diseño `docs/campana-marketing/01-diseno-construccion.md` §1 («Regla de la tanda A»), §2, §3, §4 («Copia al CRM») y
  §10. Plan `docs/campana-marketing/02-plan-construccion-tandas.md` §4 «Tanda A · Lo que no se rompe» y §6, fila A.
- **Lo que las demás specs dejan a esta** (Grep `INT-1` e `integración` en `.fabrica/tareas/151/01-spec-R*.md`):
  - `01-spec-RN-24.md` S6 y `01-spec-RF-61.md` S5: que el motor de S1 tome como entrada a quien tiene
    `correo_secuencia = 's1'` y `correo_estado` nulo → C1 (Ana).
  - `01-spec-RN-25.md` §2 y `01-spec-RF-61.md` §2 (RF-61 · P4): que la copia al CRM exista → C7.
  - Ninguna spec de otra tarea deja nada a #151 (Grep `→ #151` en `.fabrica/tareas`: solo esta carpeta). #152 y #153 no
    tienen carpeta todavía (Glob `.fabrica/tareas/15[23]/*`: sin resultados).
- **Código medido (FA-48, 30-dic-2026):**
  - `manejarPendientesSalidas` (`src/lib/salidas.ts:482-549`) lee primero las salidas `correo` y `social`, después corre
    `pasadaCrm` (línea 530) y al final la pasada de SE (líneas 534-546): lo que una pasada encola sale en la siguiente.
  - `pasadaCrm` (líneas 367-436): si su lectura falla, deja el log y sigue sin tocar ninguna salida (línea 386); sin CRM,
    la salida espera sin gastar intentos (líneas 405 y 419).
  - SE: `TOTAL_CORREOS_SE = 5` (`src/content/email-escritura.ts:241`); `ESPERA_DIAS_SE = { 2: 3, 3: 7, … }`, y al encolar
    `se-e3` el lead queda `terminado` (`src/lib/correos/secuencia-escritura.ts:47` y `:227-231`). La entrada `se-e1` pide
    `correo_estado` nulo y la ventana de 2 horas a 7 días desde `creado_en` (`:205-213`); la lectura de SE filtra
    `oferta=eq.escritura` y `calificacion=eq.califica` (`:141-142`).
  - `armarSalida` conserva `etiqueta`, y `mensajeBrevoSalida(salida, remitente, responderA)` de
    `n8n/codigo/salidas.mjs:19` la manda como `tags`.
  - `manejarBaja` (`src/lib/email/rutas.ts:464-501`) responde 400 a un token que no es de baja y deriva un uuid a
    Supabase (línea 472); `leadDelToken` está en la línea 529. `armarCorreoS1` está en `src/content/email-s1.ts:372`.
  - Los modelos de Supabase en memoria con triggers de `leads` ya existen en `src/lib/integracion-conversion.test.ts` y
    `src/lib/integracion-seguimiento.test.ts` (patrón; no se importan).
- Sin adjuntos ni ADR del tema. RO-04 y RO-06 (`docs/brain/reglas/salidas.md`) ya las cubren `01-spec-RF-61.md` C7 y C15.

## 3. Alcance
**SÍ**
- Un test de integración nuevo con:
  - un Supabase en memoria con las tablas `leads`, `citas`, `salidas`, `correo_eventos` y `lead_eventos`, los filtros de
    PostgREST que usan las rutas, los incrustados (`citas(...)`, `leads(...)`, `lead_eventos(...)`), `on_conflict`,
    `rpc/importar_estado_s1` y `rpc/lead_correo_por_email`;
  - los triggers de `leads` simulados con las listas de columnas **leídas** del archivo de la migración (no copiadas a
    mano), para que una diferencia entre la migración y el código falle aquí;
  - un HubSpot simulado detrás del `fetch` global, que rechaza con 400 un upsert con un valor que no es opción;
  - `fetch`, reloj (`vi.setSystemTime`) y logger simulados, y las rutas reales:
    `src/app/api/salidas/pendientes/route.ts`, `src/app/api/salidas/hecha/route.ts`,
    `src/app/api/email/brevo/route.ts` y `src/app/api/email/baja/route.ts`, más `leadDelToken` (RF-38).
- Las cuatro clases (skill `spec-factory` §Tanda): `estados` (C1 a C7 y C11), `documentos` (C8), `navegación` (C9) y
  `permisos` (C10).
- Con Supabase caído nada se pierde en silencio ni se filtra un dato de la persona o un secreto (C11).
- Lo que la tanda no debía cambiar sigue igual y en verde (C12).

**NO**
- Rehacer o corregir un bloque: si un criterio de RF-61, RF-62, RN-24 o RN-25 falla, se arregla en su bloque. Esta spec
  no trae ningún archivo de código: el orden de la pasada y guardar la transición completa ya son criterios de los
  bloques (`01-spec-RF-62.md` C13, C17 y C18; `01-spec-RN-24.md` C18 y C19).
- Cualquier comportamiento nuevo: otro segmento, otro correo, otra columna, otra propiedad u opción de HubSpot, otra ruta
  o un workflow de n8n (Spec §2.7; diseño D4 y D8).
- Los correos de S2, S3, S4 y el boletín, la asistencia y la baja definitiva (→ #152 · Spec §2.7 RF-63, RF-64, RN-26;
  → #153 · Spec §2.7 RF-65, RF-66, RN-27). Sus issues los piden con palabras: «Requisitos: RF-63, RF-64, RN-26» y
  «Requisitos: RF-65, RF-66, RN-27», copiados en `docs/campana-marketing/02-plan-construccion-tandas.md:157` y `:175`
  (**Respuesta:** RF-61 · P5).
- Cambiar la columna «Estado» de las filas en `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` o correr
  `pnpm spec:mapa`: lo hace una sesión local al cerrar la tanda, y el candado de `docs/_md/**` sigue igual
  (**Respuesta:** INT-1 · P2).
- Modificar `src/lib/integracion-escritura.test.ts`, `integracion-seguimiento.test.ts`, `integracion-conversion.test.ts`
  ni `integracion-redes.test.ts`: se corren tal cual (C12).
- Modificar `src/lib/integracion-cerebro.test.ts` más allá de su **única excepción**, que hace el bloque 1 (su fila va en
  la §4 de `01-spec-RF-61.md`) porque la tanda vuelve falsas dos de sus aserciones:
  - su C13 (línea 673) deja de exigir el texto literal `tipo=in.(upsert_contacto,negocio,mover_negocio)` y pasa a exigir
    que la lista de `tipo=in.(…)` contenga `upsert_contacto`, `negocio` y `mover_negocio`, con la misma forma de
    `src/lib/salidas.test.ts:361-362`, porque `01-spec-RF-61.md` C6 y C7 suman `importar_estado_s1` a esa lista;
  - su C9 (líneas 682-728) lee también `supabase/migrations/20261230120000_campana_segmentos.sql` (con su `try/catch`,
    como la migración de negocios) y la suma a la condición «existe», porque `01-spec-RF-61.md` C1 crea ahí
    `leads.correo_ultima_apertura` y C19 la lee en la pasada `crm`.

  Nada más del archivo cambia, el barrido de C9 no se afloja, y el archivo se corre como los demás (primer comando de
  C12). Fuente: pendientes 1 a 3 de la aprobación de la vuelta 1 de esta tarea.
- Aplicar la migración en Supabase, despublicar `embudo-email-envios` en el n8n **iapro** · **PRODUCCIÓN** o hablar con
  HubSpot real: pasos de Sergio (§6).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/integracion-campana.test.ts` | crear | tests de C1 a C11: recorrido de la tanda con Supabase y HubSpot en memoria, triggers leídos de la migración, reloj y logger simulados y las rutas reales |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 151`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/151/` · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (esta spec no toca plantillas copia de producción).

**Datos de las pruebas** (inventados):
- `AHORA` = martes 29-dic-2026 13:00Z (10:00 en Chile). «P1» = `POST /api/salidas/pendientes` firmado a `AHORA`; «P2» y
  «P3», la misma llamada a `AHORA` + 10 y + 20 minutos. Después de cada pasada, cada salida `correo` que la ruta devolvió
  se confirma en `POST /api/salidas/hecha` con `idExterno` `brevo-<n>`.
- Supabase `https://abcdefghijklmnopqrst.supabase.co`; `SITIO_URL` = `https://sitio-prueba.cl`. `HUBSPOT_TOKEN`,
  `N8N_HMAC_SECRET`, `BREVO_WEBHOOK_TOKEN` y `SUPABASE_SECRET_KEY` se generan en el test con `randomBytes`: cuatro
  valores distintos, nunca escritos en el archivo.
- **Leads sembrados.** Valores comunes, salvo que la tabla diga otra cosa:
  - `oferta = diagnostico` y `consentimiento_marketing = true`;
  - `proceso_principal` y `tamano_empresa` = el primer valor de `PROCESOS` y `TAMANOS` de `src/lib/lead.ts`;
  - `etapa_venta` nulo; `hubspot_sincronizado = true` y `hubspot_intento_en = creado_en`;
  - todas las columnas `correo_*` e `interes` en `null`;
  - id `00000000-0000-4000-8000-0000000000NN`;
  - por cada lead, la fila de alta de `lead_eventos` que deja el trigger de alta (`lead_id`, `oferta`, `paso_embudo`,
    `calificacion`, `creado_en` = el del lead, `correo_secuencia` nulo).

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
  | 09 | Hugo Prueba · `hugo@ejemplo.cl` | califica | AHORA − 30 días | sin estado de S1 en HubSpot (D9) |
  | 10 | Olga Prueba · `olga@ejemplo.cl` | califica | AHORA − 40 días | — |

- **HubSpot simulado** (estado del motor viejo): la búsqueda `POST …/crm/v3/objects/contacts/search` devuelve, en una sola
  página, los contactos con `iapro_email_estado`:
  - Beto (id `102`): `s1`, paso `"3"`, `activo`, último envío AHORA − 2 días − 1 hora, última apertura AHORA − 2 días,
    último clic AHORA − 2 días, clics `"1"`, interés `tibio`;
  - Felipe (id `106`): `s1`, paso `"3"`, `activo`, último envío AHORA − 4 días, clics `"0"`, interés `frio`;
  - Iván (id `108`): `s1`, paso `"2"`, `activo`, último envío AHORA − 1 día, clics `"0"`, interés `frio`;
  - Olga (id `111`): `s1`, paso `"7"`, `terminado`, último envío AHORA − 1 día, clics `"0"`, interés `frio`;
  - Zoe (id `110`, `zoe@ejemplo.cl`): `s1`, paso `"5"`, `activo`, sin fila en `leads`.

  El batch upsert `POST …/crm/v3/objects/contacts/batch/upsert` responde 200, salvo que una propiedad
  `iapro_email_secuencia`, `iapro_email_estado`, `iapro_interes` o `iapro_email_paso` traiga un valor fuera de Spec §2.1.1
  (`s1 · s2 · s3 · s4 · ninguna`; `activo · terminado · agendo · baja · rebote · queja · pausado`; `frio · tibio ·
  caliente`; `"0"` a `"7"`). En ese caso responde 400, como HubSpot, que hace fallar el upsert entero.
- **Triggers del modelo:**
  - un `PATCH` o la RPC que cambia en `leads` una columna nombrada como `old.<col> is distinct from new.<col>` en el
    **último** `create trigger leads_crm_cambio` de `supabase/migrations/20261230120000_campana_segmentos.sql` encola una
    salida `crm` `upsert_contacto` `pendiente` con clave `crm:<id>:<microsegundos>`;
  - uno que cambia una columna del último `create trigger leads_evento_cambio` del mismo archivo agrega a `lead_eventos`
    una fila con `lead_id`, `paso_embudo`, `calificacion`, `etapa_venta`, `oferta`, `correo_secuencia` y `creado_en` =
    la hora del reloj;
  - el modelo nace con la fila `crm:importar_estado_s1` que inserta esa migración (`01-spec-RF-61.md` C4), y su
    `rpc/importar_estado_s1` hace lo que dice `01-spec-RF-61.md` C3.
- **«Modelo sin la migración»** (solo C4): sin la fila `crm:importar_estado_s1`, con los triggers leídos de
  `supabase/migrations/20261214120000_embudo_escritura.sql`, y sin las 6 columnas nuevas de `leads` ni
  `lead_eventos.correo_secuencia`. Una petición cuyo `select`, filtro o cuerpo nombre una de esas columnas responde 400
  con `{"code":"42703","message":"column … does not exist"}`, como PostgREST.

**Del cambio:**
- **C1** · Dado el modelo recién sembrado y `HUBSPOT_TOKEN` presente · Cuando corren P1 y P2 · Entonces:
  - la salida `crm:importar_estado_s1` queda `hecha`, y HubSpot recibió **una sola** búsqueda de contactos en las dos
    pasadas;
  - Beto queda `correo_secuencia = s1`, `correo_paso = 3`, `correo_estado = activo`, `correo_clics = 1`,
    `interes = tibio`, y `correo_ultimo_envio` y `correo_ultima_apertura` iguales a los de HubSpot;
  - Iván queda `s1`, paso `2`, `activo`;
  - ni Beto ni Iván tienen una salida con clave `secuencia:<su id>:%`;
  - Felipe queda `correo_secuencia = s2`, `correo_estado = agendo`, `correo_agendo_desde = s1-e3` y `correo_paso = 3`, sin
    ninguna salida `secuencia:<su id>:%`;
  - Olga queda `correo_secuencia = s3`, `correo_paso = 7` y `correo_estado = terminado`;
  - Hugo queda `correo_secuencia = s3`, con `correo_paso` y `correo_estado` en `null`;
  - Ana tiene exactamente una salida, `secuencia:<id de Ana>:s1-e1` (`destino = correo`, `tipo = secuencia`), y queda
    `correo_secuencia = s1`, `correo_paso = 1`, `correo_estado = activo`, `correo_clics = 0`, `interes = frio`;
  - Gloria tiene exactamente una salida, `secuencia:<id de Gloria>:se-e1`, y queda `correo_secuencia = se`;
  - no existe ningún lead con `zoe@ejemplo.cl`, y ningún log contiene un email.

  · **Respuesta:** issue.md §Respuestas RF-61 · P1 y P2; RF-62 · P1; RN-24 · P1
  · **Integración:** estados (une RF-61 · C3, C5, C6, C8, C9 y C14 (a) con RF-62 · C1, C2, C8 y C17, y RN-24 · C3, C4,
  C5, C6, C10 y C18)
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C1 · la importación llega antes que el segmento y S1 sigue donde iba»
- **C2** · Dado el estado final de C1 · Cuando se lee el modelo · Entonces:
  - Carla queda `correo_secuencia = s3`, Dani `s4` y Eva `ninguna`, cada una con exactamente una fila de `lead_eventos`
    con ese `correo_secuencia`;
  - Felipe tiene una fila con `correo_secuencia = s2`, y Hugo y Olga una con `s3`;
  - ninguno de Carla, Dani, Eva, Hugo ni Olga tiene una salida `correo`;
  - Gloria no tiene ninguna fila de `lead_eventos` con `correo_secuencia` en `s1 · s2 · s3 · s4 · ninguna`;
  - la app no hizo ningún `POST` a `/rest/v1/lead_eventos`: las filas las dejó el trigger.

  · **Integración:** estados (une RF-62 · C8, C10 y C11 con RN-24 · C1, C2, C4 y C9, y RF-61 · C2)
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C2 · cada segmento queda guardado con su fila de historial»
- **C3** · Dado el modelo recién sembrado y **sin** `HUBSPOT_TOKEN` en P1 · Cuando corre P1 y después, con el token
  puesto, P2 y P3 · Entonces (diseño §1 «Regla de la tanda A»; plan §6, fila A):
  - tras P1:
    - la salida `crm:importar_estado_s1` sigue `pendiente` con 0 intentos;
    - no hay ninguna salida con clave `secuencia:%:s1-e%`;
    - ningún lead con `oferta = diagnostico` tiene `correo_secuencia` distinto de `null`, y Beto, Felipe, Iván y Olga
      siguen con `correo_paso` y `correo_estado` en `null`;
    - quedan los logs `segmentos_esperando_importacion` y `s1_esperando_importacion`;
  - tras P3:
    - Iván queda `correo_secuencia = s1`, `correo_paso = 2`, `correo_estado = activo`;
    - Beto, `s1`, paso `3`, `activo` (no `s3`, aunque se creó hace 20 días);
    - Felipe, `s2`, `agendo`, `s1-e3`; Olga, `s3`, paso `7`, `terminado`;
  - en ninguna de las tres pasadas existe una salida `secuencia:<id de Iván>:s1-e1` o `…:s1-e2`, ni
    `secuencia:<id de Beto>:s1-e1` a `…:s1-e3`, ni `secuencia:<id de Felipe>:s1-e%`, ni `secuencia:<id de Olga>:s1-e%`.

  · **Respuesta:** issue.md §Respuestas RF-62 · P1 (D9: sin la espera, Beto pasaría a `s3` y la importación lo saltaría)
  · **Integración:** estados (une RF-61 · C3, C7 y C8 con RF-62 · C13 y RN-24 · C5 y C19)
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C3 · si la importación se atrasa, nadie pierde su paso ni recibe un correo repetido»
- **C4** · Dado el «Modelo sin la migración», con los leads y HubSpot sembrados y `HUBSPOT_TOKEN` presente · Cuando corre
  P1 · Entonces:
  - responde 200 con `body.salidas`;
  - no hubo ningún `PATCH` a `/rest/v1/leads` cuyo cuerpo nombre `correo_secuencia` con un valor `s1`, `s2`, `s3`, `s4` o
    `ninguna`, ni ningún `POST` a `/rest/v1/rpc/importar_estado_s1`;
  - no existe ninguna salida con clave `secuencia:%:s1-e%`;
  - ninguna salida `crm` que existía antes de P1 cambió de `estado` ni de `intentos`;
  - quedan los logs `segmentos_esperando_importacion` (o `segmentos_sin_migracion`) y `s1_esperando_importacion`;
  - Gloria tiene exactamente una salida, `secuencia:<id de Gloria>:se-e1`: SE, que ya está en producción, sigue igual.

  · **Respuesta:** issue.md §Respuestas INT-1 · P1 («así el código puede llegar primero sin romper nada»)
  · **Integración:** estados (une RF-62 · C13 y C14 con RF-61 · C8 (b), el riesgo de orden de despliegue de RF-61 §6 y
  el de RN-25 §6)
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C4 · el código puede llegar antes que la migración sin escribir nada ni parar SE»
- **C5** · Dado el estado final de C1 · Cuando corre la pasada cada día a las 13:00Z (10:00 en Chile) desde el 30-dic-2026
  hasta el 5-feb-2027, ambos incluidos, confirmando las salidas `correo` como en «Datos» · Entonces, mirando las salidas
  `destino = correo` y `tipo = secuencia` de cada lead por `creado_en`:
  - entre dos salidas seguidas del mismo lead hay al menos 172 800 000 ms (RN-25), y ninguna se creó un sábado ni un
    domingo en hora de Chile (RN-11);
  - Ana tiene `s1-e1` a `s1-e7`, cada una una vez y en ese orden, con al menos 2, 2, 3, 3, 4 y 7 días entre la anterior y
    la de los correos 2 a 7 (RN-10);
  - Beto tiene solo `s1-e4` a `s1-e7`, e Iván solo `s1-e3` a `s1-e7`;
  - Gloria tiene solo códigos `se-e<n>`, cada uno una vez, el primero `se-e1`;
  - Carla, Dani, Eva, Felipe, Hugo y Olga no tienen ninguna;
  - al final, Ana, Beto e Iván quedan `correo_estado = terminado` y `correo_secuencia = s3`, cada uno con una fila de
    `lead_eventos` con `correo_secuencia = s3`;
  - Felipe sigue `s2` con `agendo` aunque su cita ya pasó (`01-spec-RN-24.md` §3, regla 6: «alguna cita `agendada` o
    `hecha` → `s2`»), y Gloria queda `correo_secuencia = se` (`01-spec-RF-62.md` C6 (e): terminó SE sin haber estado en
    `s3` ni `s4`).

  · **Integración:** estados (une RF-61 · C11 y C12, RN-25 · C2, C4 y C5, RN-24 · C8 y C10, y RF-62 · C6 (e))
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C5 · seis semanas de pasadas: nunca dos correos en menos de 2 días y S1 termina en s3»
- **C6** · Dado el estado final de C1 (Carla en `s3`, creada hace 1 día y sin ningún correo; Olga en `s3`, creada hace 40
  días, con su último correo de S1 a AHORA − 1 día) · Cuando:
  1. a AHORA + 1 hora, el modelo cambia a Carla y a Olga `oferta = escritura`, `calificacion = califica` y
     `etapa_venta = calificado` (como queda la fila de una persona que pide la otra oferta y califica; el trigger agrega
     a cada una su fila de `lead_eventos` con `oferta = escritura`);
  2. corre la pasada a AHORA + 3 horas 10 minutos (martes, 13:10 en Chile);
  3. corre la pasada cada día a las 13:10Z desde el 30-dic-2026 hasta el 22-ene-2027, confirmando las salidas `correo`.

  · Entonces:
  - tras (2), existe la salida `secuencia:<id de Carla>:se-e1` y Carla queda `correo_secuencia = se`,
    `correo_estado = activo`, `correo_paso = 1`;
  - Carla tiene exactamente `se-e1`, `se-e2` y `se-e3`, cada una una vez y en ese orden, con al menos 172 800 000 ms entre
    dos seguidas (RN-25), y ninguna salida `s1-e%`;
  - al final, Carla queda `correo_secuencia = s3` y `correo_estado = terminado`; tiene una fila de `lead_eventos` con
    `correo_secuencia = se`, y la última fila, por `creado_en`, tiene `s3`;
  - ningún upsert que HubSpot recibió de Carla mientras su `correo_secuencia` era `se` trae una propiedad `iapro_email_*`
    ni `iapro_interes`, y el último trae `iapro_email_secuencia: "s3"` e `iapro_email_estado: "terminado"`;
  - Olga no tiene ninguna salida `se-e%` ni ninguna `s1-e%` nueva, y al final sigue `correo_secuencia = s3`,
    `correo_paso = 7` y `correo_estado = terminado` (no entra a SE: su `correo_estado` no es nulo y su lead tiene más de 7
    días);
  - HubSpot no respondió ningún 400.

  · **Respuesta:** issue.md §Respuestas RF-62 · P2 (D10)
  · **Integración:** estados (une RF-62 · C6 (c) y C7 con RN-24 · C2 (c) y C17, RN-25 · C4 y RF-61 · C17 y C18)
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C6 · de s3 a SE y de vuelta a s3; quien no cumple la entrada se queda en s3»
- **C7** · Dado el estado final de C1 · Cuando corre P3 · Entonces:
  - ninguna salida `crm` está `fallida` ni tiene `intentos` mayor que 0, y HubSpot no respondió ningún 400;
  - en el último upsert que HubSpot recibió de cada email:
    - Ana trae `iapro_email_secuencia: "s1"`, `iapro_email_paso: "1"`, `iapro_email_estado: "activo"`,
      `iapro_email_clics: "0"` e `iapro_interes: "frio"`;
    - Beto trae `iapro_email_ultima_apertura` con la misma fecha que la última apertura sembrada en HubSpot, en ISO 8601;
    - Felipe trae `"s2"`, `"agendo"` e `iapro_email_agendo_desde: "s1-e3"`;
    - Carla trae `iapro_email_secuencia: "s3"`, Dani `"s4"`, Eva `"ninguna"`, Hugo `"s3"` y Olga `"s3"` con
      `iapro_email_estado: "terminado"`;
  - el upsert de Gloria, si lo hubo, no trae ninguna propiedad `iapro_email_*` ni `iapro_interes`;
  - ningún email aparece en una URL hacia `api.hubapi.com`.

  · **Respuesta:** issue.md §Respuestas RF-61 · P2 y P4; RN-25 · P1
  · **Integración:** estados (une RF-61 · C2, C17, C18 y C19 con RF-62 · C12 y RN-24 · C4 y C6)
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C7 · la copia al CRM lleva el segmento y el estado con valores que HubSpot acepta»
- **C8** · Dado el estado final de C1 · Cuando:
  1. se toman de la respuesta de P2 las salidas `correo` de Ana y de Gloria y se pasan por
     `mensajeBrevoSalida(salida, "marketing@ejemplo.cl", "respuestas@ejemplo.cl")` de `n8n/codigo/salidas.mjs`;
  2. se confirman en `POST /api/salidas/hecha`;
  3. llegan a `POST /api/email/brevo`, con el Bearer válido, dos eventos de Ana: `{ event: "opened", email: <to[0].email
     del mensaje de Ana>, tags: <tags de ese mensaje>, ts_event: <5 minutos después de su envío, en segundos> }` y
     `{ event: "click", email: <el mismo>, tags: <los mismos>, link: <la URL /agendar de su htmlContent>, ts_event: <10
     minutos después de su envío, en segundos> }`;
  4. corre P3.

  · Entonces:
  - el mensaje de Ana tiene `to[0].email = "ana@ejemplo.cl"`, `tags: ["s1-e1"]`, `subject` igual al `asunto` que da
    `armarCorreoS1(1, …)` con los datos de Ana, y `headers` con `List-Unsubscribe` y `List-Unsubscribe-Post`;
  - ni el mensaje ni la carga de la salida de Ana contienen `+56900000000`;
  - el mensaje de Gloria tiene `tags: ["se-e1"]`;
  - tras (2), las dos salidas quedan `hecha` y P3 no las devuelve;
  - en (3), las dos llamadas responden 200; `correo_eventos` tiene las filas `codigo = s1-e1` con `tipo = apertura` y con
    `tipo = clic` de Ana; Ana queda `correo_ultima_apertura` = la fecha del evento `opened`, `correo_clics = 1` e
    `interes = caliente`; y ninguna de las dos hizo un `fetch` a `api.hubapi.com`;
  - tras (4), el último upsert de Ana en HubSpot trae `iapro_interes: "caliente"`, `iapro_email_clics: "1"` e
    `iapro_email_ultima_apertura` con la fecha del evento `opened` en ISO 8601.

  · **Respuesta:** issue.md §Respuestas RF-61 · P2
  · **Integración:** documentos (une RF-61 · C9, C17, C20 y C21 (e) con RF-44 `armarSalida` y el transporte de
  `embudo-salidas`)
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C8 · el correo de S1 sale armado para Brevo y su apertura y su clic vuelven a Supabase y a la copia»
- **C9** · Dado el estado tras C8 · Cuando:
  1. se toma la única URL que empieza con `https://sitio-prueba.cl/agendar?t=` del `htmlContent` de Ana y se llama
     `leadDelToken(<su t>, …)` con el secreto y el Supabase del modelo;
  2. se toma la única URL que empieza con `https://sitio-prueba.cl/email/baja?t=` y se hace `POST /api/email/baja` con el
     formulario `t=<su t>&origen=pagina`;
  3. corre la pasada siguiente, y después otra.

  · Entonces:
  - la URL de (1) trae `utm_source=email`, `utm_medium=s1`, `utm_campaign=secuencia-s1` y `utm_content=s1-e1`, y
    `leadDelToken` devuelve `{ ok: true, nombre: "Ana Prueba", email: "ana@ejemplo.cl", oferta: "diagnostico" }`;
  - ninguna URL del mensaje contiene `ana@ejemplo.cl` ni `Ana`;
  - (2) responde 303 con `Location: /email/baja?listo=1`, Ana queda `correo_estado = baja` y
    `consentimiento_marketing = false`, y `correo_eventos` tiene su fila `codigo = s1-e1`, `tipo = baja`;
  - tras (3), Ana queda `correo_secuencia = ninguna` y no tiene ninguna salida `correo` nueva, y el último upsert de Ana
    en HubSpot trae `iapro_email_estado: "baja"`, `iapro_email_secuencia: "ninguna"` e
    `iapro_consentimiento_marketing: "false"`.

  · **Respuesta:** issue.md §Respuestas RF-61 · P3 (el token firma el uuid del lead)
  · **Integración:** navegación (une RF-61 · C13 y C22 con RF-38, RF-62 · C3 y RN-24 · C1; el salto es del correo a
  `/agendar` y a `/email/baja`, ver §6 S1)
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C9 · los enlaces del correo llevan a la agenda de Ana y la baja la saca de todo»
- **C10** · Dado el estado final de C1 · Cuando se llaman:
  - (a) `POST /api/salidas/pendientes` con `X-Iapro-Firma` calculada con el valor de `BREVO_WEBHOOK_TOKEN`;
  - (b) `POST /api/email/brevo` con el evento `click` de C8 (3) y `Authorization: Bearer <N8N_HMAC_SECRET>`;
  - (c) `POST /api/email/baja?t=<el t de agendar de Ana>`;
  - (d) `leadDelToken(<el t de baja de Ana>, …)`.

  · Entonces:
  - (a) y (b) responden 401, sin ninguna llamada a `https://abcdefghijklmnopqrst.supabase.co` ni a `api.hubapi.com`;
  - (c) responde 400, y Ana sigue con `consentimiento_marketing = true`;
  - (d) devuelve `{ ok: false }`;
  - el modelo queda igual que antes de las cuatro llamadas;
  - `src/app/api/email/pendientes/route.ts` y `src/app/api/email/enviado/route.ts` no existen.

  · **Integración:** permisos (une RF-61 · C24, RF-36, RF-37, RF-38 y RN-13 con la firma de RF-44; la interfaz no tiene
  roles ni sesión, ver §6 S2)
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C10 · cada puerta acepta solo su firma o su token»
- **C11** · Dado el estado final de C1 y el `fetch` hacia Supabase respondiendo 500 a todo · Cuando se llaman
  `POST /api/salidas/pendientes` firmado, `POST /api/email/brevo` con el evento `click` de C8 (3) y el Bearer válido, y
  `POST /api/email/baja?t=<el t de baja de Ana>` · Entonces:
  - las tres responden 502 y ninguna lanza;
  - no hay ninguna llamada a `api.hubapi.com`;
  - ninguna línea que recibieron `console.log` ni `console.error` contiene `ana@ejemplo.cl`, `Ana Prueba`,
    `+56900000000` ni el valor de ninguno de los cuatro secretos.

  · **Integración:** estados (camino de error: RN-16 y RO-06; une RF-61 · C15 y C20 con RF-62 · C15)
  · **Verifica:** `src/lib/integracion-campana.test.ts` › «INT-1 · C11 · con Supabase caído todo responde 502 sin datos de la persona ni secretos»
- **C12** · Dado la rama con los cuatro bloques · Cuando corren, después de
  `test -d node_modules || pnpm install --frozen-lockfile`:
  - `pnpm vitest run src/lib/integracion-campana.test.ts src/lib/correos src/lib/migracion-campana-segmentos.test.ts src/lib/salidas.test.ts src/lib/salidas-rutas.test.ts src/lib/salidas-n8n.test.ts src/lib/proveedores src/lib/email src/lib/n8n-sin-negocio.test.ts src/lib/recordatorios.test.ts src/lib/recordatorios-n8n.test.ts src/lib/avisos.test.ts src/lib/integracion-cerebro.test.ts src/lib/integracion-escritura.test.ts src/lib/integracion-seguimiento.test.ts src/lib/integracion-conversion.test.ts src/lib/integracion-redes.test.ts`;
  - `git diff --name-only origin/dev...HEAD -- 'n8n' 'src/content' 'src/lib/recordatorios.ts' 'src/lib/avisos.ts' 'src/app/api/recordatorios' 'src/app/api/email/brevo/route.ts' 'src/app/api/email/baja/route.ts' 'src/app/agendar' 'src/lib/email/token.ts' 'src/lib/hubspot.ts' 'src/lib/registroLead.ts' 'supabase/migrations/20261128200000_leads.sql' 'supabase/migrations/20261214120000_embudo_escritura.sql' 'src/lib/integracion-escritura.test.ts' 'src/lib/integracion-seguimiento.test.ts' 'src/lib/integracion-conversion.test.ts' 'src/lib/integracion-redes.test.ts' ':(exclude).fabrica'`.

  · Entonces:
  - el primero termina sin ningún `failed` (incluye `src/lib/integracion-cerebro.test.ts`, con la excepción de §3 NO);
  - el segundo no imprime nada: no cambian los textos de S1 y de SE, n8n, los recordatorios y avisos de la cita, las
    rutas de RF-36 a RF-38, las migraciones aplicadas ni las integraciones de las tandas anteriores.
    `src/lib/integracion-cerebro.test.ts` no va en este comando: lo modifica el bloque 1 (§3 NO).

  · **Verifica:** los dos comandos exactos de arriba. Son comandos y no tests porque miden la suite y el diff de la rama.

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** esta spec no escribe en ninguna parte. Es un test con Supabase y HubSpot en
  memoria, con `fetch`, reloj y logger simulados; nunca toca el proyecto `embudo-iapro` de producción, el portal real ni el
  n8n **iapro** · **PRODUCCIÓN**. Lo irreversible lo traen los bloques:
  - la migración escribe en `leads` de producción;
  - la pasada de S1 y la de SE mandan correos reales que no se deshacen;
  - la copia escribe en el único portal de HubSpot;
  - con D9, la primera pasada pasa a `s3` a todos los `califica` con consentimiento que no tienen nada por delante.

  Esta spec existe para medir que nadie recibe un correo repetido ni dos en menos de 2 días (C3, C5, C6), que nadie
  pierde su paso (C1, C3), que el código puede llegar antes que la migración (C4) y que ningún upsert falla por un valor
  que no es opción (C6, C7).
- **Nivel esperado: alto** para la tanda, por `supabase/migrations/20261230120000_campana_segmentos.sql` (RF-61,
  `riesgo.reglas_proyecto`). Suben además a medio `src/lib/salidas.ts`, `src/lib/supabase.ts`, `src/app/api/**` (dos
  archivos borrados) y `src/lib/**/*hubspot*`. Este bloque solo (un test co-ubicado) sería `bajo`; no baja el de la
  tanda. Nunca auto-merge: el PR lo mezcla Sergio.
- **Pasos fuera del PR, en este orden:**
  1. Sergio aplica en el Supabase de producción `supabase/migrations/20261230120000_campana_segmentos.sql` y pasa su fila
     de `docs/brain/migraciones-aplicadas.md` a `aplicada` (RO-02), **antes** de mezclar a `main` (**Respuesta:** INT-1 ·
     P1). Si el código llegara antes, C4 mide que nada se escribe y que SE sigue.
  2. Sergio mezcla el PR. La primera pasada nueva copia el estado de S1 desde HubSpot (el log `s1_importado` dice
     cuántos contactos no tenían fila en `leads`, `01-spec-RF-61.md` S10) y recién entonces deciden el segmento y S1.
  3. Cuando la pasada nueva responda bien, Sergio despublica `embudo-email-envios` en el n8n **iapro** · **PRODUCCIÓN**
     (diseño §9.2). Hasta entonces recibe 404 cada 10 minutos sin enviar nada (plan §4).
  4. Una sesión local, al cerrar la tanda, cambia en la Spec la columna «Estado» de RF-61, RF-62, RN-24 y RN-25 (§2.7) a
     «construido» y la de RF-34 y RF-35 (§2.6) a «retirada», suma D9 y D10 al texto de RN-24 y corre `pnpm spec:mapa`
     (**Respuesta:** INT-1 · P2). RN-13 y el mapa de RF-61 ya los corrige el PR #158 (**Respuesta:** RF-61 · P3 y P6).
- **S1 · `navegación` sin pantallas nuevas:** la tanda no crea pantallas. Los saltos que cambian son los del correo de S1
  hacia `/agendar` y `/email/baja`, que ahora se resuelven por el uuid del lead en Supabase (`01-spec-RF-61.md` S2). C9
  los recorre con el correo que de verdad sale por la cola.
- **S2 · `permisos` sin roles:** la interfaz no tiene sesión ni roles (skill `stack-app` §Pantalla y servidor). La clase
  se verifica con lo que protege cada puerta: la firma HMAC de n8n, el Bearer de Brevo y los dos tokens de RN-13, que no
  se cruzan (C10), como en `.fabrica/tareas/142/01-spec-INT-1.md` S2.
- **S3 · El modelo en memoria no es la base:** filtros de PostgREST, `on_conflict`, la RPC y los triggers se simulan
  como en `src/lib/integracion-conversion.test.ts`. Si el modelo y la migración se separan, manda la migración. Las
  listas de columnas de los triggers salen del archivo de la migración justo para no copiarlas a mano.
- **S4 · Fechas y feriados:** C5 y C6 miden mínimos («al menos»), no fechas exactas, así que un feriado o el orden
  interno de la pasada no los cambian. La única fecha que fijan es que nada sale sábado ni domingo (RN-11).
- **S5 · El orden de los bloques es 1 → 3:** si un bloque quedó PARCIAL, el criterio que lo une falla y lo dice; no se
  arregla aquí (§3 NO).
- **S6 · Quién entra a SE desde `s3` en C6.** Con las specs vigentes del bloque 2, la entrada a SE desde `s3`, `s4` o
  `ninguna` conserva todas las condiciones de RF-53: `correo_estado` nulo y la ventana de 2 horas a 7 días desde
  `leads.creado_en` (`01-spec-RF-62.md` C7 y S3; `01-spec-RN-24.md` §3 NO). Por eso C6 usa a Carla (en `s3` por
  `no_es_momento`, creada hace 1 día, sin correos) para el viaje de ida y vuelta, y a Olga (40 días, `terminado`) para
  el caso que no entra. La versión anterior de esta spec usaba a Olga para la ida, contando la ventana desde que pidió
  `escritura`: esa lectura salió de `01-spec-RN-24.md` cuando se alineó con RF-62. La pregunta de si la ventana debería
  contarse desde que pidió `escritura` sigue abierta en `01-spec-RF-62.md` §7 P1 («Bloquea: no»); si Sergio la contesta
  al revés, C6 se rehace. `etapa_venta = calificado` en el paso (1) es el valor que usan `01-spec-RF-62.md` C6 y
  `01-spec-RN-24.md` C18; con `etapa_venta` nulo C6 da lo mismo (S4 de RF-62: «SE terminó» solo excluye `prueba`,
  `cliente` y `demo_*` con menos de 5 correos).
- **S7 · RN-25 entre las dos ofertas, en el recorrido real.** Como la entrada a SE pide `correo_estado` nulo (S6), en la
  tanda A nadie que ya recibió un correo de S1 puede entrar a SE: la importación y el motor de S1 siempre dejan un
  `correo_estado`. Por eso C6 mide la regla de 2 días sobre todos los correos de Carla, de las dos ofertas, y no puede
  armar un choque real entre un correo de S1 y `se-e1`. Ese borde lo cubre `01-spec-RN-25.md` C4 con su fixture (una
  entrada a SE con `correo_ultimo_envio` de hace 1 día). Cuando #153 mande correos a `s3` y `s4`, el choque será posible
  y lo medirá esa tanda (RN-25 S5). Fuente: `src/lib/correos/secuencia-escritura.ts:205-213`; Respuesta RF-62 · P2.
- **S8 · `registrarLead` no se llama en C6:** el cambio de oferta se escribe directo en el modelo, porque `POST /api/lead`
  habla con HubSpot por RF-15, y eso ya lo prueban las integraciones de las tandas anteriores (C12).

## 7. Preguntas abiertas
- Ninguna propia. La P1 de la versión anterior (`01-spec-RF-62.md` y `01-spec-RN-24.md` definían distinto «viene del
  Diagnóstico», «SE terminó» y el caso sin consentimiento) quedó resuelta: `01-spec-RN-24.md` se rehízo y ahora remite
  esas tres piezas a RF-62 (su §2, su §3 NO y su §6 «Coordinación dentro del bloque 2»). INT-1 depende de la pregunta
  abierta `01-spec-RF-62.md` §7 P1 solo por C6 (S6).

## 8. Fuera de la Spec
- Poner al día las skills de proyecto tras la tanda:
  - `plataforma-datos` dice que las 9 `iapro_email_*` «las escribe solo `src/lib/email/rutas.ts`» y que el estado de S1
    «sigue en HubSpot hasta TBD-20»;
  - `plataforma-automatizacion` lista `embudo-email-envios` y RF-34 y RF-35 entre los workflows y rutas de hoy.

  `.claude/` está fuera del alcance de la fábrica: lo recoge el bibliotecario o Sergio.
- Poner al día `docs/email/secuencia-s1.md` y `docs/brain/infra-y-cuentas.md` con el motor nuevo (`01-spec-RF-61.md` §8).
- Una prueba con Supabase, HubSpot, Brevo o n8n reales: la fábrica nunca habla con producción.

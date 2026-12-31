# Spec · bloque 4/4 · integración (tarea 152)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «INT-1 · C1». -->

- **Bloque:** 4/4 · **RF:** INT-1 · **Base:** no

---

<!-- 01-spec-INT-1.md -->
# Spec · tarea 152 · INT-1 · integración de la tanda B (S2, asistencia en un clic y correos de la cita)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #152 (tanda, bloque 4 de 4: integración)

## 1. Objetivo
Probar juntas las piezas que los bloques 1 a 3 construyen por separado. El recorrido completo es este:
- desde la reserva hasta el fin de la cita no sale ningún correo de marketing;
- a los 30 minutos del fin le llega a Sergio el aviso;
- su clic en `/cita/asistencia` deja la marca;
- la rama de S2 manda justo lo que la pantalla le prometió (un correo, dos o ninguno);
- al terminar, el lead pasa a `s3`.

Además une lo que dos bloques se dejaron uno al otro: quien reagenda tiene que poder marcarse de nuevo en la reunión
nueva, porque si no S2 de su segunda cita nunca sale.

## 2. Contexto (fuentes)
- **Specs de la tanda** (esta spec las cita por `<RF> · Cn` y no las redefine):
  - `.fabrica/tareas/152/01-spec-RF-64.md` (bloque 1, base). Los textos y sus funciones son `armarCorreoS2(n, datos)`
    (C2 a C9), `armarAvisoAsistencia(datos)` (C10) y `pantallaAsistencia` (C11). Los botones de la pantalla y los del
    aviso salen del mismo arreglo (C11).
  - `.fabrica/tareas/152/01-spec-RF-63.md` (bloque 2). Trae el uso de token `"asistencia"` (C1) y la pasada del aviso
    dentro de `POST /api/salidas/pendientes`, con clave `aviso_asistencia:<id de la cita>` y `asistio_aviso_en` (C2 a C9).
    Después vienen `manejarAsistencia` con su `PATCH` condicionado a `asistio=is.null` (C10 a C14), la ruta
    `POST /api/cita/asistencia` con su 303 (C15) y `armarPantallaAsistencia` (C16).
  - `.fabrica/tareas/152/01-spec-RN-26.md` (bloque 3). Trae la rama S2 de `pasadaSecuenciaDiagnostico`: silencio (C1),
    asistió (C2), no asistió (C3), sin marca (C4), los 15 días (C5), enlaces y cabeceras (C6), quién no recibe (C7), RN-11
    y RN-25 (C8), reagendar (C9) y el fallo al encolar (C10).
- **Spec §2.7**: RF-63, RF-64 y RN-26, más RN-24 (`s2` y «terminó S2 → `s3`») y RN-25. **§2.7.1**: textos, y cada enlace
  con `utm_source=email`, `utm_medium=<segmento>` y `utm_content=<código>`. **§1.1**: la fila `/cita/asistencia` («solo
  para el dueño, con token firmado»). **§2.6**: RN-11, RN-13, RF-37 (baja) y RF-38 (`/agendar`). **§6.3**: RF-44 (cola
  `salidas`, `armarSalida`), RN-16. Por el mapa, sin ⚠ en RF-63, RF-64 ni RN-26.
- **Diseño** `docs/campana-marketing/01-diseno-construccion.md`:
  - §3: línea 102, «Reagenda → vuelve a S2 desde cero · termina → S3»; línea 113, «Reprograma la cita · El contador de
    S2 vuelve a 0»; líneas 122-124, la asistencia no cambia el segmento y a los 15 días pasa a S3 igual.
  - §4, línea 138: `asistio_aviso_en` existe «que el aviso salga una sola vez por cita».
  - §5: dos clics dejan una sola marca, y el `GET` no escribe.
  - §6.7: el aviso no es marketing y no lleva baja.
  - §6.8, líneas 328-338: las cinco pantallas. «Ya estaba marcada» dice «Esta reunión ya tenía respuesta», y las
    promesas de cada pantalla son «En un par de horas le llega el resumen», «Le vamos a escribir dos veces» y «Si no
    marcas nada, no se le escribe».
- **Cuerpo del issue** («Notas»): «un token de baja o de agenda no sirve para marcar asistencia, y al revés tampoco», «un
  GET nunca marca nada», «sale una sola vez por cita (asistio_aviso_en) y no lleva enlace de baja», «S2 no manda NADA
  entre la reserva y el fin de la cita», «a los 15 días el lead pasa a S3 igual», «Todo con fetch y reloj simulados».
- **Lo que las specs de la tanda dejan a esta:**
  - `01-spec-RN-26.md` §7 P2: «INT-1 tiene que unir RF-63 con C9 de esta spec».
  - `01-spec-RF-63.md` §7 P1: quién vuelve a dejar marcable la asistencia cuando la persona reagenda. Se responde con
    C7 y con §3 SÍ.
  - Lo que #151 deja a #152 (Grep `→ #152`: el paso de `s2` a `s3` al terminar S2 o a los 15 días sin marca,
    `01-spec-RF-62.md:120` y `01-spec-RN-24.md:114`) lo construyen RN-26 · C2, C3 y C5 con `segmentos.ts:135`, y esta
    spec lo recorre en C4 a C6.
- **Código medido (FA-48):**
  - `manejarPendientesSalidas` (`src/lib/salidas.ts:591-677`) hace la pasada en este orden: primero lee y arma las
    salidas `correo` y `social`, después `pasadaCrm`, `pasadaSegmentos` y al final, con `sitio` y `secreto`,
    `pasadaSecuenciaDiagnostico`. Por eso lo que una pasada encola sale armado en la siguiente.
  - `segmentoDe` (`src/lib/correos/segmentos.ts:135`): `s2` + `terminado` → `s3`, salvo con una cita futura.
  - `armarSalida` (`salidas.ts:256-274`): `cabeceras` vacías → `{}`, y `etiqueta` → `tags` en `mensajeBrevoSalida`
    (`n8n/codigo/salidas.mjs:19`).
  - `manejarBaja` (`src/lib/email/rutas.ts:185-191`) responde 400 a un token que no es de baja, y `leadDelToken`
    (`:264-271`) solo acepta el de agendar.
  - `src/lib/integracion-campana.test.ts:830` (INT-1 de #151) exige que Felipe, con una cita `agendada` el 31-dic-2026
    y sin marca, siga `s2`/`agendo` el 5-feb-2027. RN-26 · C5 lo deja `terminado` a los 15 días y `segmentos.ts:135` lo
    pasa a `s3`, así que esa aserción se vuelve falsa con esta tanda.
  - El modelo de Supabase en memoria, con los triggers leídos de la migración, está en `integracion-campana.test.ts`
    (líneas 61-200). Es el patrón; no se importa, porque es un archivo de pruebas.
- Sin adjuntos ni ADR del tema. La sección «Respuestas» del issue está vacía. RO-06 (`docs/brain/reglas/salidas.md`):
  encolar antes de marcar.

## 3. Alcance
**SÍ**
- Un test de integración nuevo, `src/lib/integracion-asistencia.test.ts`, con estas piezas:
  - un Supabase en memoria con las tablas `leads`, `citas`, `salidas`, `correo_eventos` y `lead_eventos`, los filtros de
    PostgREST que usan las rutas (`eq`, `is`, `in`, `lt`, `gte`, `or`), los incrustados (`citas(...)`,
    `correo_eventos(...)`) y `on_conflict` con `ignore-duplicates`;
  - el trigger `leads_evento_cambio` simulado con la lista de columnas leída de
    `supabase/migrations/20261230120000_campana_segmentos.sql`, como en `integracion-campana.test.ts`;
  - `fetch` global, reloj (`vi.setSystemTime`) y logger simulados, con `CRM_PROVEEDOR=ninguno`;
  - las rutas reales `src/app/api/salidas/pendientes/route.ts`, `src/app/api/salidas/hecha/route.ts`,
    `src/app/api/cita/asistencia/route.ts` y `src/app/api/email/baja/route.ts`, más `armarPantallaAsistencia`,
    `leadDelToken` y `mensajeBrevoSalida`.
- Las cuatro clases de la skill `spec-factory` §Tanda: `estados` (C1, C4, C5, C6, C7, C11 y C12), `documentos` (C2 y
  C8), `navegación` (C3 y C9) y `permisos` (C10).
- **La unión que falta (RF-63 · C11 con RN-26 · C9):** la marca de asistencia es **por reunión**. En
  `manejarAsistencia` (`src/lib/correos/asistencia.ts`):
  - cuando el `PATCH` condicionado a `asistio=is.null` no cambia ninguna fila y la lectura del lead muestra
    `asistio_aviso_en` posterior a `asistio_en`, la marca leída es de una reunión anterior (después de ella salió un
    aviso nuevo);
  - en ese caso se escribe la nueva con un segundo `PATCH` condicionado a `asistio_en=eq.<valor leído>`, para que dos
    clics simultáneos dejen una sola marca, y responde `estado = "marcada"`;
  - en cualquier otro caso responde `"ya_marcada"`, como hoy.

  Fuente: diseño §6.8 «Esta reunión ya tenía respuesta», §4 línea 138 y §3 líneas 102 y 113; Spec RF-63 («cada cita
  `agendada`» tiene su aviso con dos botones). Sigue valiendo RF-63 · C10 y C11 para la misma reunión.
- `src/lib/integracion-campana.test.ts`: solo la aserción de Felipe de su C5 (línea 830) pasa a lo que dice RF-64 («Al
  terminar, pasa a S3») con RN-26 · C5 (C12).
- Lo que la tanda no debía cambiar sigue igual y en verde (C13).

**NO**
- Rehacer un bloque. Si falla un criterio de RF-64, RF-63 o RN-26 que esta spec no cambia, se arregla en su bloque.
  Del código de un bloque, esta spec solo toca la condición de «ya marcada» de `manejarAsistencia` (§3 SÍ).
- Borrar o volver a nulo `asistio` al reagendar desde `src/lib/calendly-webhook.ts`, ni escribir `asistio*` desde la
  pasada del aviso o desde S2. La unión se hace solo en la marca.
- Cualquier comportamiento nuevo: otro correo, otro texto, otra columna, una migración, una propiedad u opción de HubSpot,
  otra ruta o un workflow de n8n (Spec §2.7: «ni ningún workflow nuevo de n8n»).
- Los correos de S3 que siguen a S2 (→ #153 · Spec §2.7 RF-65; su cuerpo, copiado en
  `docs/campana-marketing/02-plan-construccion-tandas.md:176`, pide «2 S3 cada 15 días»). Aquí solo se mide que el lead
  llega a `s3`.
- Cambiar otra línea de `src/lib/integracion-campana.test.ts` o cualquier línea de las demás integraciones
  (`integracion-cerebro`, `-escritura`, `-seguimiento`, `-conversion`, `-redes`). Si otra prueba existente falla por la
  tanda, es hallazgo para el aprobador, no se ajusta aquí.
- Cambiar la columna «Estado» de RF-63, RF-64 y RN-26 en `docs/_md/` o correr `pnpm spec:mapa` (candado de `docs/_md/**`;
  lo hace una sesión local al cerrar la tanda, §6).
- Encender nada: configurar `EMAIL_AVISOS_DUENO` en Railway es un paso de Sergio (§6).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/integracion-asistencia.test.ts` | crear | tests de C1 a C11: recorrido de la tanda con Supabase en memoria, reloj, logger y las rutas reales |
| `src/lib/correos/asistencia.ts` | modificar | solo la condición de «ya marcada» de `manejarAsistencia`: marca por reunión (§3 SÍ) |
| `src/lib/integracion-campana.test.ts` | modificar | solo la aserción de Felipe en su C5 (línea 830), que pasa a `s3` (C12) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 152`; no se repiten abajo):
CE1 el diff solo trae archivos de §4, de las §4 de los bloques 1 a 3 y de `.fabrica/tareas/152/` · CE2 ninguna línea
agregada con un secreto · CE3 `brain:check` sin errores · CE4 no aplica (no hay plantillas copia de producción).

**Datos de las pruebas** (inventados):

*Configuración*
- Supabase: `https://abcdefghijklmnopqrst.supabase.co`.
- Variables de entorno, con `vi.stubEnv`: `SITIO_URL = https://sitio-prueba.cl`, `EMAIL_AVISOS_DUENO = dueno@ejemplo.cl`
  y `CRM_PROVEEDOR = ninguno`.
- `N8N_HMAC_SECRET` y `SUPABASE_SECRET_KEY` se generan en el test con `randomBytes`, nunca escritos en el archivo.
- El modelo nace con la salida `crm:importar_estado_s1` en estado `hecha`.

*Leads*
- Valores comunes: `oferta = diagnostico`, `calificacion = califica`, `consentimiento_marketing = true`,
  `proceso_principal = documentos`, `tamano_empresa = 2-10`, `correo_secuencia = s1`, `correo_estado = activo`,
  `correo_paso = 3`, `correo_ultimo_envio = 2026-12-22T13:00:00Z`, `asistio`, `asistio_en` y `asistio_aviso_en` nulos,
  y `telefono = +56900000000`.
- Ids `00000000-0000-4000-8000-0000000000NN`:

  | NN | Nombre · email · empresa | Cita (`agendada`, creada el 2026-12-24T12:00:00Z) |
  |---|---|---|
  | 01 | Ana Prueba · `ana@ejemplo.cl` · Empresa Prueba | `CITA_A`, inicio 2026-12-28T13:00:00Z (lunes 10:00 en Chile) |
  | 02 | Beto Prueba · `beto@ejemplo.cl` · Taller Prueba | `CITA_B`, mismo inicio |
  | 03 | Carla Prueba · `carla@ejemplo.cl` · Estudio Prueba | `CITA_C`, mismo inicio |
  | 04 | Dani Prueba · `dani@ejemplo.cl` · Oficina Prueba | `CITA_D1`, mismo inicio. El 2026-12-29T13:00:00Z el modelo suma `CITA_D2`, inicio 2027-01-04T13:00:00Z (lunes) |

*Acciones*
- **«P(t)»** = `POST /api/salidas/pendientes` firmado a la hora `t`. Después, cada salida `correo` que devolvió se
  confirma en `POST /api/salidas/hecha` con `idExterno` `brevo-<n>`.
- **«Clic(lead, r, t)»** se hace a la hora `t`:
  1. se toma la URL del botón `r` (`si` o `no`) del HTML del último aviso `aviso_asistencia` de ese lead;
  2. se llama a `armarPantallaAsistencia` con sus parámetros de búsqueda;
  3. se hace `POST /api/cita/asistencia` con el formulario `t=<su t>&r=<r>&origen=pagina`.

*Horas (todas en hora hábil de Chile)*
- T0 2026-12-24T14:00Z · T1 2026-12-28T13:20Z · T2 14:00Z · T3 14:10Z · clics a las 14:20Z · T4 15:20Z · T5 15:40Z · T6
  15:50Z.
- T7 2026-12-30T14:00Z · T8 2026-12-31T14:00Z · T9 2026-12-31T14:10Z.
- T10 2027-01-04T14:00Z · T11 14:10Z · T12 15:40Z · T13 15:50Z.
- T14 2027-01-12T13:25Z · T15 13:35Z · T16 13:45Z.

*Atajos*
- «Códigos S2 de X» = las claves `secuencia:<id de X>:s2-e%` de `salidas`, ordenadas por `creado_en`.
- «Avisos de X» = las salidas con `tipo = aviso_asistencia` y `lead_id` de X.

**Del cambio:**
- **C1** · Dado el modelo recién sembrado · Cuando corren P(T0) y P(T1) · Entonces:
  - tras P(T0), los cuatro leads quedan `correo_secuencia = s2`, `correo_estado = agendo` y `correo_agendo_desde = s1-e3`;
  - en las dos pasadas no existe ninguna salida con clave `secuencia:%` ni ninguna con `tipo = aviso_asistencia`;
  - ninguna llamada de `fetch` va a una URL que contenga `recordatorio` o `api.hubapi.com`.

  · **Integración:** estados (une RN-24 de #151 y `segmentos.ts` con RN-26 · C1 y RF-63 · C3)
  · **Verifica:** `src/lib/integracion-asistencia.test.ts` › «INT-1 · C1 · desde la reserva hasta el fin de la cita no sale nada»
- **C2** · Dado el estado tras C1 · Cuando corren P(T2) y P(T3), y la salida de aviso de Ana que devuelve P(T3) se pasa
  por `mensajeBrevoSalida(salida, "marketing@ejemplo.cl", "respuestas@ejemplo.cl")` · Entonces:
  - P(T2) deja una sola salida de aviso por lead, con clave `aviso_asistencia:<id de su cita>`, y cada lead queda con
    `asistio_aviso_en = 2026-12-28T14:00:00.000Z`;
  - P(T3) no crea ninguna salida de aviso nueva y devuelve las cuatro armadas;
  - el mensaje de Ana tiene:
    - `to[0].email = "dueno@ejemplo.cl"`, `tags: ["aviso-asistencia"]` y `headers` igual a `{}`;
    - `subject` «¿Asistió Ana de Empresa Prueba?»;
  - su `textContent`:
    - contiene «Ana Prueba», `ana@ejemplo.cl`, «Cotizaciones, contratos o documentos», «2 a 10» y «10:00»;
    - contiene «Sí, asistió: » y «No llegó: », cada uno seguido de una URL que empieza con
      `https://sitio-prueba.cl/cita/asistencia?` y lleva `r=si` o `r=no`, `utm_source=email` y
      `utm_content=aviso-asistencia`;
    - su última línea no vacía es «Si no aprietas nada, no se le manda ningún correo.»;
  - los dos rótulos son los dos elementos de `pantallaAsistencia.antes.botones`;
  - ni el mensaje ni la carga de la salida contienen `+56900000000`, `/email/baja` ni «date de baja».

  · **Integración:** documentos (une RF-64 · C10 y C11 con RF-63 · C2, C4, C5 y C6, y RF-44 `armarSalida`)
  · **Verifica:** `src/lib/integracion-asistencia.test.ts` › «INT-1 · C2 · el aviso sale una vez por cita, armado para Brevo y sin baja»
- **C3** · Dado el estado tras C2 · Cuando se hacen Clic(Ana, si, 14:20Z) y Clic(Beto, no, 14:20Z), y a T4
  Clic(Ana, no, T4) · Entonces:
  - en los tres clics, `armarPantallaAsistencia` con los parámetros del enlace devuelve el título «¿Asistió a la
    reunión?», el texto de `pantallaAsistencia.antes` y los botones «Sí, asistió» y «No llegó»;
  - el clic de Ana responde 303 con `Location` `/cita/asistencia?resultado=asistio`, y `armarPantallaAsistencia` con
    `resultado=asistio` da «Listo, quedó como asistió»;
  - el de Beto responde 303 con `Location` `/cita/asistencia?resultado=no_llego`, y esa pantalla da «Listo, quedó como no
    llegó»;
  - el segundo de Ana responde 303 con `Location` `/cita/asistencia?resultado=ya_marcada`, y esa pantalla da «Ya estaba
    marcada»;
  - el modelo queda así:
    - Ana con `asistio = true` y `asistio_en = 2026-12-28T14:20:00.000Z`, igual que antes del segundo clic;
    - Beto con `asistio = false`;
    - ninguno cambió `correo_estado` ni `consentimiento_marketing`.

  · **Integración:** navegación (une RF-63 · C6, C10, C11, C15 y C16 con RF-64 · C11; el salto es del correo a
  `/cita/asistencia` y de su formulario a la pantalla de resultado)
  · **Verifica:** `src/lib/integracion-asistencia.test.ts` › «INT-1 · C3 · del botón del aviso a la pantalla de resultado»
- **C4** · Dado el estado tras C3 · Cuando corren P(T4), P(T5), P(T6) y, siguiendo el calendario de «Datos», todas las
  pasadas hasta P(T16) · Entonces:
  - P(T4) no crea ninguna salida `secuencia:<Ana>:%`;
  - P(T5) crea `secuencia:<Ana>:s2-e1:<CITA_A>`, deja a Ana `correo_estado = terminado` y agrega a `correo_eventos`
    `{ codigo: "s2-e1", tipo: "enviado" }`;
  - P(T6) la devuelve armada, y Ana queda `correo_secuencia = s3`, con una fila de `lead_eventos` con
    `correo_secuencia = s3`;
  - al final, los códigos S2 de Ana son exactamente `["s2-e1"]` y Ana tiene un solo aviso.

  Así se cumple lo que promete la pantalla `asistio` («En un par de horas le llega el resumen»).

  · **Integración:** estados (une RF-63 · C10 con RN-26 · C2, RF-64 · C2 y `segmentos.ts:135`)
  · **Verifica:** `src/lib/integracion-asistencia.test.ts` › «INT-1 · C4 · asistió: un resumen y pasa a s3»
- **C5** · Dado el estado tras C3 · Cuando corren las pasadas de T4 a T16 · Entonces:
  - Beto recibe `s2-e2` en P(T5) con clave `secuencia:<Beto>:s2-e2:<CITA_B>`;
  - P(T7) no crea nada para él;
  - P(T8) crea `secuencia:<Beto>:s2-e3:<CITA_B>` y lo deja `correo_estado = terminado`;
  - tras P(T9), Beto queda `correo_secuencia = s3`, con su fila de `lead_eventos`;
  - al final, sus códigos S2 son exactamente `["s2-e2", "s2-e3"]` y tiene un solo aviso.

  Así se cumple lo que promete la pantalla `noLlego` («Le vamos a escribir dos veces … y después lo dejamos tranquilo»).

  · **Integración:** estados (une RF-63 · C10 con RN-26 · C3 y RF-64 · C4 y C5)
  · **Verifica:** `src/lib/integracion-asistencia.test.ts` › «INT-1 · C5 · no llegó: dos correos y pasa a s3»
- **C6** · Dado el estado tras C3 (Carla sin clic) · Cuando corren las pasadas de T4 a T16 · Entonces:
  - Carla no tiene ningún código S2 y tiene un solo aviso;
  - tras P(T14) sigue `correo_secuencia = s2` y `correo_estado = agendo`;
  - P(T15) le hace un `PATCH` con cuerpo exacto `{ "correo_estado": "terminado" }`;
  - tras P(T16), Carla queda `correo_secuencia = s3`, con su fila de `lead_eventos`.

  Así se cumplen el aviso («Si no aprietas nada, no se le manda ningún correo.») y el diseño §3 («a los 15 días pasa a
  S3 igual»).

  · **Integración:** estados (une RF-63 · C4 con RN-26 · C4 y C5 y `segmentos.ts:135`)
  · **Verifica:** `src/lib/integracion-asistencia.test.ts` › «INT-1 · C6 · sin clic no sale nada y a los 15 días pasa a s3»
- **C7** · Dado el estado tras C3 más Clic(Dani, no, 14:20Z) · Cuando corren las pasadas de T4 a T16, con
  Clic(Dani, si, T7) y Clic(Dani, si, 2027-01-04T14:20Z) · Entonces:
  - P(T5) crea `secuencia:<Dani>:s2-e2:<CITA_D1>`;
  - el clic de T7, antes de la reunión nueva, responde 303 con `resultado=ya_marcada`, y Dani sigue con `asistio = false`
    y su `asistio_en` de 2026-12-28;
  - P(T8) no crea `s2-e3` para Dani, porque su cita actual es `CITA_D2`, que es futura;
  - P(T10) crea la salida `aviso_asistencia:<CITA_D2>`, y su `asistio_aviso_en` queda `2027-01-04T14:00:00.000Z`;
  - el clic de las 14:20Z del 4 de enero responde 303 con `resultado=asistio`, y Dani queda `asistio = true` y
    `asistio_en = 2027-01-04T14:20:00.000Z`;
  - cada `PATCH` de la marca lleva en su URL `asistio=is.null` o `asistio_en=eq.`;
  - P(T12) crea `secuencia:<Dani>:s2-e1:<CITA_D2>`;
  - tras P(T13), Dani queda `correo_secuencia = s3`;
  - al final, los códigos S2 de Dani son exactamente `["s2-e2", "s2-e1"]` y tiene exactamente dos avisos.

  · **Integración:** estados (une RF-63 · C4 y C11 con RN-26 · C9; diseño §3 líneas 102 y 113, y §6.8 «Esta reunión ya
  tenía respuesta»)
  · **Verifica:** `src/lib/integracion-asistencia.test.ts` › «INT-1 · C7 · quien reagenda se marca de nuevo y recibe S2 de su cita nueva»
- **C8** · Dado las salidas de S2 que devolvieron P(T6) y P(T9) · Cuando se pasan por `mensajeBrevoSalida` · Entonces:
  - el mensaje `s2-e1` de Ana tiene `to[0].email = "ana@ejemplo.cl"` y `tags: ["s2-e1"]`;
  - su `subject` es «Ana, lo que vimos hoy y por dónde partir»;
  - sus `headers` traen `List-Unsubscribe` con `https://sitio-prueba.cl/api/email/baja?t=` y `List-Unsubscribe-Post`;
  - su `htmlContent` contiene «date de baja con un clic»;
  - los de Beto tienen `subject` «Beto, ¿lo dejamos para otro día?» (`s2-e2`) y «Última vez que te escribo por esto»
    (`s2-e3`);
  - cada uno de los de Beto lleva en `htmlContent` (con `&amp;` cambiado por `&`) una URL que empieza con
    `https://sitio-prueba.cl/agendar?t=`, con `utm_source=email`, `utm_medium=s2` y su `utm_content`;
  - ningún mensaje de S2 va a `dueno@ejemplo.cl`, ningún aviso va a un email de lead, y ninguna carga de `salidas`
    contiene `+56900000000`.

  · **Integración:** documentos (une RF-64 · C2, C4, C5 y C7 con RN-26 · C2, C3 y C6, y RF-44 `armarSalida`)
  · **Verifica:** `src/lib/integracion-asistencia.test.ts` › «INT-1 · C8 · los correos de S2 salen armados para Brevo, con baja y UTM»
- **C9** · Dado el mensaje `s2-e2` de Beto de C8 · Cuando se toma su URL `https://sitio-prueba.cl/agendar?t=…` y se llama
  a `leadDelToken(<su t>, …)` con el secreto y el Supabase del modelo · Entonces devuelve
  `{ ok: true, nombre: "Beto Prueba", email: "beto@ejemplo.cl", oferta: "diagnostico" }`, y ninguna URL de los mensajes
  de C2 y C8 (sin el valor de `t=`) contiene `@`, `%40`, «Ana» ni «Beto».

  · **Integración:** navegación (une RN-26 · C6 con RF-38; el salto es de `s2-e2` a `/agendar`)
  · **Verifica:** `src/lib/integracion-asistencia.test.ts` › «INT-1 · C9 · el botón de reagendar lleva a la agenda de quien no llegó»
- **C10** · Dado el estado tras C9 (cada `t` sale de los mensajes de C2, C8 y C9) · Cuando se llaman:
  - (a) `POST /api/cita/asistencia` con el formulario `origen=pagina` y el `t` de agendar de Beto, y lo mismo con el `t`
    de baja de Ana;
  - (b) `POST /api/cita/asistencia` con el `t` de agendar de Beto y sin `origen`;
  - (c) `POST /api/email/baja?t=<el t del aviso de Ana>`;
  - (d) `leadDelToken(<el t del aviso de Ana>, …)`;
  - (e) `armarPantallaAsistencia` con el enlace del aviso de Ana;
  - (f) `POST /api/salidas/pendientes` con `X-Iapro-Firma` calculada con otra clave.

  · Entonces:
  - (a) responde 303 a `/cita/asistencia?resultado=invalido`;
  - (b) responde 401;
  - (c) responde 400;
  - (d) devuelve `{ ok: false }`;
  - (e) no hace ninguna llamada de `fetch`;
  - (f) responde 401 sin ninguna llamada a `https://abcdefghijklmnopqrst.supabase.co`;
  - el modelo queda igual que antes de las seis llamadas (Ana sigue `consentimiento_marketing = true`);
  - el módulo `src/app/api/cita/asistencia/route.ts` no exporta `GET`.

  · **Integración:** permisos (une RF-63 · C1, C12, C15 y C16 con RN-13, RF-37, RF-38 y la firma de RF-44; la interfaz
  no tiene sesión ni roles, ver §6 S1)
  · **Verifica:** `src/lib/integracion-asistencia.test.ts` › «INT-1 · C10 · cada token abre solo su puerta y el GET no escribe»
- **C11** · Dado el estado tras C1 y el `fetch` hacia Supabase respondiendo 500 a todo · Cuando:
  1. corre P(T2);
  2. vuelve Supabase y corren P(T2 + 1 min) y P(T3);
  3. Supabase cae otra vez y se hace Clic(Ana, si, 14:20Z);
  4. vuelve Supabase y se repite el clic.

  · Entonces:
  - P(T2) responde 502, sin escribir ningún `asistio_aviso_en`;
  - tras (2), Ana tiene exactamente un aviso, con clave `aviso_asistencia:<CITA_A>`;
  - el clic de (3) responde 303 con `Location` `/cita/asistencia?t=<el mismo t>`, y `armarPantallaAsistencia` con eso
    vuelve a «¿Asistió a la reunión?» con sus dos botones;
  - el clic de (4) responde 303 con `resultado=asistio`;
  - ninguna línea que recibieron `console.log` ni `console.error` contiene un email de lead, `dueno@ejemplo.cl`, «Ana
    Prueba», `+56900000000` ni el valor de los dos secretos.

  · **Integración:** estados (camino de error: RN-16 y RO-06; une RF-63 · C9, C14 y C15)
  · **Verifica:** `src/lib/integracion-asistencia.test.ts` › «INT-1 · C11 · con Supabase caído nada se marca ni se duplica y Sergio puede reintentar»
- **C12** · Dado `src/lib/integracion-campana.test.ts` con la tanda B · Cuando corre su caso «INT-1 · C5 · seis semanas
  de pasadas…» · Entonces:
  - Felipe termina con `correo_secuencia = s3`, `correo_estado = terminado` y una fila de `lead_eventos` con
    `correo_secuencia = s3`;
  - sigue sin códigos de correo (`codigosDe(FELIPE)` igual a `[]`, la aserción de la línea 825);
  - el caso pasa.

  Además, con `git diff origin/dev...HEAD -- src/lib/integracion-campana.test.ts ':(exclude).fabrica'`, cada línea que
  empieza con `+` o `-` (sin las cabeceras `+++` y `---`) contiene `FELIPE`.

  · **Integración:** estados (une RN-26 · C5 con `segmentos.ts:135` y el INT-1 de #151; Spec RF-64 «Al terminar, pasa a
  S3»)
  · **Verifica:** `pnpm vitest run src/lib/integracion-campana.test.ts` en verde y ese `git diff`
- **C13** · Dado la rama con los cuatro bloques · Cuando corren, después de
  `test -d node_modules || pnpm install --frozen-lockfile`, estos dos comandos:
  - `pnpm vitest run src/lib/integracion-asistencia.test.ts src/lib/integracion-campana.test.ts src/lib/correos src/content/email-campana.test.ts src/content/email-s1.test.ts src/lib/email src/lib/enlaces-saas.test.ts src/lib/salidas.test.ts src/lib/salidas-rutas.test.ts src/lib/salidas-n8n.test.ts src/lib/n8n-sin-negocio.test.ts src/lib/recordatorios.test.ts src/lib/recordatorios-n8n.test.ts src/lib/avisos.test.ts src/lib/calendly-webhook.test.ts src/lib/integracion-cerebro.test.ts src/lib/integracion-escritura.test.ts src/lib/integracion-seguimiento.test.ts src/lib/integracion-conversion.test.ts src/lib/integracion-redes.test.ts`
  - `git diff --name-only origin/dev...HEAD -- 'n8n' 'supabase/migrations' 'content/legal' 'docs/_md' 'src/lib/recordatorios.ts' 'src/content/recordatorios.ts' 'src/lib/avisos.ts' 'src/lib/calendly-webhook.ts' 'src/lib/correos/segmentos.ts' 'src/lib/correos/frecuencia.ts' 'src/lib/correos/motor.ts' 'src/lib/correos/secuencia-escritura.ts' 'src/content/email-escritura.ts' 'src/app/api/email' 'src/app/agendar' 'src/lib/integracion-cerebro.test.ts' 'src/lib/integracion-escritura.test.ts' 'src/lib/integracion-seguimiento.test.ts' 'src/lib/integracion-conversion.test.ts' 'src/lib/integracion-redes.test.ts' ':(exclude).fabrica'`

  · Entonces:
  - el primero termina sin ningún `failed`;
  - el segundo no imprime nada: no cambian n8n, las migraciones, los legales, la Spec, los recordatorios y avisos de la
    cita (RN-26: «un correo de marketing nunca reemplaza a un recordatorio ni al revés»), el segmento, RN-25, SE, las
    rutas de §2.6, `/agendar` ni las integraciones de las tandas anteriores.

  · **Verifica:** los dos comandos exactos de arriba. Son comandos y no tests porque miden la suite y el diff de la rama.

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** esta spec solo agrega un test en memoria y la condición de la marca; nunca habla
  con el proyecto `embudo-iapro`, con el n8n **iapro** · **PRODUCCIÓN** ni con Brevo. Lo irreversible lo traen los
  bloques, y en producción se ve así:
  - cada aviso es un correo real a Sergio;
  - cada clic escribe `leads.asistio`;
  - cada salida `secuencia` de S2 es un correo real a un lead.

  Con la unión de §3, un clic en un aviso **puede reemplazar** la marca de una reunión anterior del mismo lead, pero
  solo si después de esa marca salió un aviso nuevo. Lo contienen el `PATCH` condicionado a `asistio_en=eq.<valor
  leído>` y la marca válida de RN-26 (`asistio_en` ≥ inicio de la cita actual).
- **Nivel esperado:** **medio** por el script. Lo suben `src/app/api/cita/asistencia/route.ts` y
  `src/app/api/salidas/pendientes/route.ts` (`src/app/api/**`), y `src/lib/salidas.ts` (`riesgo.reglas_proyecto`).
  - El juicio del revisor-riesgo puede subirlo a **alto**: la tanda cambia lo que la cola manda (skill
    `plataforma-automatizacion`, «revisor-riesgo»), y el plan `docs/campana-marketing/02-plan-construccion-tandas.md` §1
    pide tratarla como alta porque el gate no verifica el correo que sale.
  - Este bloque solo sería bajo para el script (`src/lib/correos/**` y tests) y medio por juicio, porque cambia qué
    escribe el clic.
  - Lo subiría tocar `supabase/migrations/**`, `n8n/**`, `docs/_md/**` o `docs/brain/INDICE.md`.
- **Pasos fuera del PR:**
  1. Sergio pone `EMAIL_AVISOS_DUENO` en las variables de Railway de producción, si aún no está. Sin ella no sale ningún
     aviso (RF-63 · C8) y, sin marca, S2 no manda nada y a los 15 días el lead pasa a `s3`.
  2. Al encenderse, la primera pasada manda un aviso por cada cita del Diagnóstico que terminó en las últimas 72 horas
     (`01-spec-RF-63.md` §6, S1).
  3. Al cerrar la tanda, una sesión local cambia en la Spec la columna «Estado» de RF-63, RF-64 y RN-26 (§2.7) y corre
     `pnpm spec:mapa`.
- **S1 · `permisos` sin roles:** la interfaz no tiene sesión ni roles (skill `stack-app` §Pantalla y servidor). La Spec
  §1.1 dice «solo para el dueño, con token firmado». La clase se verifica con lo que protege cada puerta: el token de
  asistencia, los de agendar y de baja, que no se cruzan, y la firma HMAC de la cola (C10). Es el mismo criterio que
  `.fabrica/tareas/151/01-spec-INT-1.md` S2.
- **S2 · La marca es por reunión y se reconoce por el aviso:** una marca es de una reunión anterior si después de ella
  salió un aviso nuevo (`asistio_aviso_en` > `asistio_en`). Así no hace falta que el token lleve el id de la cita: RN-13
  firma solo el id del lead. Fuente: diseño §4 línea 138 y §6.8. Un clic tardío en el aviso de la reunión anterior,
  hecho después de que salió el aviso de la nueva, marca la nueva. Es el caso raro y queda en P1.
- **S3 · El modelo en memoria no es la base:** filtros, incrustados y `on_conflict` se simulan como en
  `src/lib/integracion-campana.test.ts`. Si el modelo y la migración se separan, manda la migración: por eso las columnas
  del trigger se leen del archivo.
- **S4 · Fechas:** todas las horas caen de lunes a viernes entre 9:00 y 18:00 de Chile, y ninguna es feriado (el 25 de
  diciembre y el 1 de enero quedan fuera del calendario de pasadas de «Datos»). Si el calendario de feriados de RN-11
  marcara otro día, la pasada siguiente hábil hace lo mismo, y los criterios miden «al final» y no la fecha exacta, salvo
  los cortes de T4/T5, T7/T8 y T14/T15, que son a propósito.
- **S5 · Orden de los bloques:** si un bloque quedó PARCIAL, el criterio que lo une falla y lo dice; no se arregla aquí
  (§3 NO), salvo la unión de la marca, que es de esta spec.

## 7. Preguntas abiertas
- P1 · Si Sergio aprieta tarde el botón del aviso de una reunión anterior, después de que ya salió el aviso de la
  reunión nueva del mismo lead, ese clic marca la reunión nueva (S2). ¿Basta así, o el enlace del aviso tiene que
  nombrar su reunión? · **Bloquea:** no · **Se resuelve con:** diseño §6.8 («Puede que … sea de otra reunión») y Spec
  RN-13 (el token firma el lead). Hoy el token no lleva la cita.
- P2 · El aviso usa en el asunto el primer nombre («¿Asistió Ana de …?», diseño §6) y en el cuerpo el nombre completo
  («Ana Prueba», RF-63 · C5), y `armarAvisoAsistencia` recibe un solo `nombre` (RF-64 · C10). C2 exige las dos cosas a
  la vez. Quién corta la primera palabra lo decide el constructor del bloque 1 o 2. · **Bloquea:** no · **Se resuelve
  con:** diseño §6 («`{nombre}` es la primera palabra») y §6.7.

## 8. Fuera de la Spec
- Un segundo aviso cuando una reunión queda varios días sin marcar, o una pantalla para corregir una marca equivocada:
  ni la Spec ni el diseño lo piden.
- Medir la «Respuesta de asistencia» y las «Reagendadas desde S2» (diseño §7): son lecturas de Sergio sobre Supabase,
  sin código en esta tanda.
- Poner al día la skill `plataforma-automatizacion` (su tabla de la cola no nombra el tipo `aviso_asistencia` ni la rama
  S2). `.claude/` está fuera del alcance de la fábrica: lo recoge el bibliotecario o Sergio.

# Spec · tarea 153 · INT-1 · integración de la tanda C (S3, la baja manda y la medición de S2 a S4)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #153 (tanda, bloque 5 de 5: integración)

## 1. Objetivo
Probar juntas, con un Supabase en memoria y las rutas reales, las piezas que los bloques 1, 2 y 4 construyen por
separado:
- quien está en `s3` recibe un correo cada 15 días y, en el quinto, la invitación;
- n8n le pone a cada correo una etiqueta que el webhook de Brevo reconoce;
- el clic que avisa Brevo reactiva a quien estaba en pausa;
- la baja y la queja avisadas por Brevo, o la baja hecha con el enlace del correo, lo sacan de todo hasta que vuelva a
  marcar la casilla.

También une lo que dos bloques se dejan uno al otro: un rebote duro de un correo de S3 tiene que sacar a la persona,
aunque su estado no sea `activo`.

## 2. Contexto (fuentes)
- **Specs de la tanda** (esta spec las cita por `<RF> · Cn` y no las redefine):
  - `.fabrica/tareas/153/01-spec-RN-27.md` (bloque 1, base). Cubre:
    - la baja que se queda sin la casilla (C1, C2);
    - la vuelta con la casilla marcada otra vez, en la pasada de segmentos (C3, C5);
    - que `rebote`, `queja`, `convertido` y SE no cambien (C4);
    - el celular, que nunca sale (C6);
    - los textos de S3 y su prueba «tal cual» (C7): la invitación (C8), el quincenal sin agenda (C9) y la elección del
      contenido `n` entre los confirmados, con el genérico mientras no haya ninguno (C10, C11).
  - `.fabrica/tareas/153/01-spec-RF-65.md` (bloque 2). Trae la pasada de S3 dentro de `pasadaSecuenciaDiagnostico`:
    - el primer correo al entrar a `s3` (C1) y los 15 días (C2);
    - la invitación en `n` = 5, 9… (C3) y el quincenal sin `/agendar` (C4);
    - la rotación `((q − 1) mod N) + 1` (C5);
    - la pausa (C6), quien está pausado no recibe (C7), y la reactivación por clic (C8) o por el formulario (C9);
    - quién recibe (C10), RN-25 y RN-11 (C11), Supabase caído (C12), el fallo al encolar (C13) y el tope (C14).
    - Códigos `s3-e<n>` y clave `secuencia:<id>:s3-e<n>` (S1).
  - `.fabrica/tareas/153/01-spec-RF-97.md` (bloque 4). Mide `s2-e<n>`, `s3-e<n>`, `s3-c<n>`, `s3-invita`, `s4-e<n>` y
    `boletin-<aaaa-mm>` en `POST /api/email/brevo`:
    - clic (C1, C6, C7), baja (C2), queja (C3), rebote solo con `correo_estado=eq.activo` (C4) y apertura (C5);
    - el reconocimiento de cada código (C8) y lo que no se mide (C9);
    - Supabase caído (C10) y la baja por el enlace con el código de su segmento (C11).
  - `.fabrica/tareas/153/01-spec-RF-66.md` (bloque 3) está **BLOQUEADO** (P1 a P4 para Sergio): S4, el boletín y el
    alta desde el pie no tienen criterios todavía. Esta spec no los recorre (§3 NO).
- **Spec §2.7**: RF-65, RF-97, RN-27, RN-24 («`s3` … quien terminó S1 o S2 sin agendar … entra por el correo
  quincenal, nunca por la invitación») y RN-25. **§2.7.1**: textos, UTM y `confirmado`. **§2.6**: RN-11, RN-12 (clic
  válido), RN-13 (token), RN-14, RF-36, RF-37 y RF-38. **§6.3**: RF-44 y RN-16. **§1.3**: RN-05. Por el mapa, sin ⚠
  en RF-65, RF-97 ni RN-27.
- **Diseño** `docs/campana-marketing/01-diseno-construccion.md`. La Spec §2.7 lo cita como fuente:
  - §3: línea 103, S3 «Agenda → S2 · 90 días sin ningún clic → `pausado` · baja → fuera»; líneas 116-117, la pausa y
    la vuelta a `activo`; línea 120, «cualquiera → fuera · Baja, rebote duro o queja de spam»;
  - §6.4 y §6.5: el quincenal y la invitación.
- **Cuerpo del issue** («Notas»): «S3 … rota los casos … sin repetir, y vuelve a empezar», «Los correos quincenales de
  S3 NO llevan botón de agenda: el cierre va solo en s3-invita, cada 2 meses», «La baja manda: con correo_estado = baja
  nadie vuelve a entrar a ningún segmento aunque llene el formulario de nuevo», «Todo con fetch y reloj simulados».
- **Lo que otras specs dejan a esta** (Grep `→ #153` y las §7 de la tanda):
  - `01-spec-RF-65.md` §6 S9: «el bloque de integración prueba el camino completo» del clic que reactiva (C3).
  - `.fabrica/tareas/152/01-spec-INT-1.md:106`: los correos de S3 que siguen a S2 (C2).
  - `.fabrica/tareas/151/01-spec-RF-62.md:117` y `:123`, el motor de S3 y la baja definitiva (C1, C4 y C8).
  - El alta del boletín y los textos de S4 (`151/01-spec-RF-62.md:123`, `152/01-spec-RF-64.md:59`) son de RF-66,
    bloqueada.
- **Código medido (FA-48):**
  - `manejarPendientesSalidas` (`src/lib/salidas.ts:645-677`) corre `pasadaCrm`, después `pasadaSegmentos` y al final
    `pasadaSecuenciaDiagnostico`. Por eso un lead que la pasada lleva a `s3` recibe su primer correo de S3 en esa
    misma pasada.
  - `aplicarSalidaSe` (`src/lib/correos/secuencia-escritura.ts:410`) condiciona el rebote duro a
    `correo_secuencia=eq.<seg>&correo_estado=eq.activo`, y RF-97 · C4 lo extiende igual a `s2`, `s3` y `s4`. Pero
    quien está en S3 casi nunca está `activo`:
    - RF-65 · S5 y S6: S3 no cambia el estado al enviar, y está en curso con estado nulo, `terminado`, `agendo` o
      `activo`;
    - `segmentos.ts:166-181`: el paso a `s3` no cambia el estado.
    - En S2 el estado es `agendo` o `terminado`.

    Con el filtro de RF-97 · C4, el rebote duro de un correo de S2 o de S3 no cambia ninguna fila, y S3 le seguiría
    escribiendo cada 15 días a una dirección que rebota. El diseño §3 (línea 120) dice «cualquiera → fuera». Esta es la
    unión que falta (§3 SÍ, C5 y C6).
  - Al ser tocados de verdad por S3, `src/lib/integracion-campana.test.ts` (INT-1 de #151) deja de cumplirse:
    - las líneas 736-738 exigen que Carla, Hugo y Olga, ya en `s3`, no tengan ninguna salida `correo`;
    - la 771 y la 866 exigen que Olga no tenga ninguna clave;
    - la 825 exige que Carla, Felipe, Hugo y Olga no tengan códigos;
    - la 814, la 817 y la 818 exigen que Ana, Beto e Iván, que terminan S1 y pasan a `s3`, tengan solo `s1-e<n>`;
    - la 847 y la 852: en su C6 Carla recibe `s3-e1` en P1 y, por RN-25, el `se-e1` de AHORA + 3 h 10 min ya no sale
      (`puedeRecibirMarketing` en `secuencia-escritura.ts:233`).

    `01-spec-RF-65.md` §4 no lista ese archivo (C11, §7 P1).
  - `toLeadRow` (`src/lib/supabase.ts:27-63`) escribe `calificacion` y `consentimiento_marketing` y ninguna columna
    `correo_*`. `leadDelContacto` (`src/lib/embudo.ts:88-106`) manda `calificacion: "pendiente"`, y la segunda llamada
    (`leadDeLasPreguntas`) la reemplaza.
  - El modelo de Supabase en memoria, con los triggers leídos de la migración, está en
    `src/lib/integracion-asistencia.test.ts` y en `integracion-campana.test.ts`. Sirve de patrón y no se importa. Los
    eventos de Brevo tienen la forma de `eventosBrevoDeAna` (`integracion-campana.test.ts:627-638`).
- Sin adjuntos ni ADR del tema. La sección «Respuestas» del issue está vacía. RO-06 (`docs/brain/reglas/salidas.md`):
  encolar antes de marcar.

## 3. Alcance
**SÍ**
- Un test de integración nuevo, `src/lib/integracion-campana-s3.test.ts`, con estas piezas:
  - un Supabase en memoria con las tablas `leads`, `citas`, `salidas`, `correo_eventos` y `lead_eventos`;
  - los filtros de PostgREST que usan las rutas (`eq`, `is`, `in`, `not`, `lt`, `gte`, `or`, `like`), los incrustados
    y `on_conflict`: `ignore-duplicates` para `salidas` y `merge-duplicates` por `email` para `leads`;
  - la función `lead_correo_por_email`;
  - los triggers `leads_evento_cambio` y `leads_crm_cambio`, con las columnas leídas de
    `supabase/migrations/20261230120000_campana_segmentos.sql`;
  - `fetch` global, reloj (`vi.setSystemTime`) y logger simulados, con `CRM_PROVEEDOR=ninguno`;
  - las rutas reales `src/app/api/salidas/pendientes/route.ts`, `src/app/api/salidas/hecha/route.ts`,
    `src/app/api/email/brevo/route.ts`, `src/app/api/email/baja/route.ts` y `src/app/api/lead/route.ts`, más
    `leadDelToken`, `codigoCorreoDelEvento` y `mensajeBrevoSalida`.
- Las cuatro clases de la skill `spec-factory` §Tanda:
  - `estados`: C1 a C5 y C10;
  - `documentos`: C7;
  - `navegación`: C8;
  - `permisos`: C9.
- **La unión que falta (RF-97 · C4 con RF-65 · S5 y S6; diseño §3 línea 120):** el rebote duro avisado por Brevo de
  un correo de `s2`, `s3` o `s4` saca a quien sigue en ese segmento sin estado de salida. Eso es `correo_estado` nulo,
  `activo`, `terminado`, `agendo` o `pausado`, pero no `baja`, `rebote`, `queja` ni `convertido`. El `PATCH` lleva la
  condición en el filtro. Para `s1` y `se` todo sigue igual (`correo_estado=eq.activo`).
  - Se hace en `aplicarSalidaSe` (`src/lib/correos/secuencia-escritura.ts`).
  - La aserción de RF-97 · C4 en `src/lib/email/rutas.test.ts` pasa a decir esto (C6).
  - Si el bloque 4 ya lo construyó así porque su spec se corrigió antes, esos dos archivos no cambian aquí.
- **Las integraciones anteriores que S3 vuelve falsas** (`integracion-campana.test.ts` de #151 e
  `integracion-asistencia.test.ts` de #152) se ajustan solo donde el envío real de S3 contradice una aserción:
  - en los leads que llegan a `s3`, los códigos `s3-e<n>` se miden aparte, sin borrar lo que dicen de los demás
    códigos;
  - en el C6 de `integracion-campana.test.ts`, el momento de la primera pasada de SE de Carla o la fecha final de su
    `cadaDia` se corre lo justo para que se cumpla RN-25. Sigue recibiendo `se-e1`, `se-e2` y `se-e3`, y vuelve a
    `s3` (C11).
- Lo que la tanda no debía cambiar sigue igual y en verde (C12).

**NO**
- Rehacer un bloque. Si falla un criterio de RN-27, RF-65 o RF-97 que esta spec no cambia, se arregla en su bloque.
  Del código de un bloque, esta spec solo toca la condición del rebote de `aplicarSalidaSe` (§3 SÍ).
- S4, el boletín mensual, el formulario del pie y su alta por `POST /api/lead`
  (→ #153 bloque 3 · Spec §2.7 RF-66; están en el SÍ de `.fabrica/tareas/153/01-spec-RF-66.md:42-54`, que está
  BLOQUEADO). Cuando Sergio responda, esta spec se reescribe con `· respuestas: issue.md` y suma su recorrido.
- Cualquier comportamiento nuevo: otro correo, otro texto, otro caso en el catálogo, otra columna, una migración, una
  propiedad u opción de HubSpot, otra ruta o un workflow de n8n (Spec §2.7: «ni ningún workflow nuevo de n8n»).
- Elegir entre `s3-e<n>` y `s3-c<n>`/`s3-invita`: manda lo que construye RF-65 (`s3-e<n>`, su S1). Esta spec solo
  exige que el webhook reconozca la etiqueta que de verdad sale.
- Cambiar otra línea de `integracion-campana.test.ts` o `integracion-asistencia.test.ts` fuera de la regla de §3 SÍ,
  o cualquier línea de las demás integraciones (`integracion-cerebro`, `-escritura`, `-seguimiento`, `-conversion`,
  `-redes`).
- Cambiar la columna «Estado» de RF-65, RF-97 y RN-27 en `docs/_md/` o correr `pnpm spec:mapa`. Lo hace una sesión
  local al cerrar la tanda (§6).
- Encender nada: aplicar la migración `20261230120000` en producción y confirmar los casos son pasos de la última
  tanda (plan `docs/campana-marketing/02-plan-construccion-tandas.md` §1).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/integracion-campana-s3.test.ts` | crear | tests de C1 a C5 y C7 a C10: recorrido de la tanda con Supabase en memoria, reloj, logger y las rutas reales |
| `src/lib/correos/secuencia-escritura.ts` | modificar | solo la condición del rebote duro de `aplicarSalidaSe` para `s2`, `s3` y `s4` (§3 SÍ) |
| `src/lib/email/rutas.test.ts` | modificar | solo el caso «RF-97 · C4 …», que pasa a C6 de esta spec |
| `src/lib/integracion-campana.test.ts` | modificar | solo las aserciones que el envío de S3 vuelve falsas (C11) |
| `src/lib/integracion-asistencia.test.ts` | modificar | solo las aserciones que el envío de S3 vuelve falsas (C11), si las hay |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 153`; no se repiten abajo):
CE1 el diff solo trae archivos de §4, de las §4 de los bloques 1 a 4 y de `.fabrica/tareas/153/` · CE2 ninguna línea
agregada con un secreto · CE3 `brain:check` sin errores · CE4 no aplica (no hay plantillas copia de producción).

**Datos de las pruebas** (inventados):

*Configuración*
- Supabase: `https://abcdefghijklmnopqrst.supabase.co`.
- Variables de entorno, con `vi.stubEnv`: `SITIO_URL = https://sitio-prueba.cl` y `CRM_PROVEEDOR = ninguno`.
- `N8N_HMAC_SECRET`, `SUPABASE_SECRET_KEY` y `BREVO_WEBHOOK_TOKEN` se generan en el test con `randomBytes`. Nunca se
  escriben en el archivo.
- El modelo nace con la salida `crm:importar_estado_s1` en estado `hecha`.

*Leads*
- Valores comunes:
  - `oferta = diagnostico`, `calificacion = no_es_momento`, `consentimiento_marketing = true` y
    `fecha_consentimiento = 2026-09-01T13:00:00Z`;
  - `proceso_principal = atencion`, `tamano_empresa = 2-10` y `creado_en = 2026-09-01T13:00:00Z`;
  - `correo_secuencia = s3`, con `correo_estado`, `correo_paso`, `correo_ultimo_envio` y `correo_ultimo_clic`
    nulos;
  - sin citas y `telefono = +56900000000`.
- Ids `00000000-0000-4000-8000-0000000000NN`:

  | NN | Nombre · email · empresa | Distinto de lo común |
  |---|---|---|
  | 01 | Ana Prueba · `ana@ejemplo.cl` · Empresa Prueba | — |
  | 02 | Beto Prueba · `beto@ejemplo.cl` · Taller Prueba | En `correo_eventos`, `s3-e1` a `s3-e6` `enviado` el 2026-10-05, 10-20, 11-04, 11-19, 12-04 y 12-21 (a las 13:00Z), y `correo_ultimo_envio = 2026-12-21T13:00:00Z` |
  | 03 | Carla Prueba · `carla@ejemplo.cl` · Estudio Prueba | — |
  | 04 | Dani Prueba · `dani@ejemplo.cl` · Oficina Prueba | — |
  | 05 | Eva Prueba · `eva@ejemplo.cl` · Tienda Prueba | `calificacion = califica`, `correo_secuencia = s2`, `correo_estado = terminado`, `correo_ultimo_envio = 2026-12-31T13:00:00Z` y una cita `agendada` con inicio 2026-12-21T13:00:00Z |

*Acciones*
- **«P(d)»** = `POST /api/salidas/pendientes` firmado a las 13:00Z del día `d` (10:00 en Chile). Después, cada salida
  `correo` que devolvió se confirma en `POST /api/salidas/hecha` con `idExterno` `brevo-<n>`.
- **«Mensaje(X, código)»** = `mensajeBrevoSalida(salida, "marketing@ejemplo.cl", "respuestas@ejemplo.cl")` de la
  salida de X con clave `secuencia:<id de X>:<código>`.
- **«Brevo(evento, X, código, t, enlace?)»** = `POST /api/email/brevo` con `Authorization: Bearer
  <BREVO_WEBHOOK_TOKEN>` y el cuerpo `{ event, email: Mensaje.to[0].email, tags: Mensaje.tags, ts_event: t / 1000,
  link? }`. Es la forma de `eventosBrevoDeAna`. Para Beto, cuyo `s3-e5` no salió por la cola, `email` es
  `beto@ejemplo.cl` y `tags` es `["s3-e5"]`.
- **«Formulario(X, casilla, t)»** = dos `POST /api/lead` a la hora `t`:
  1. el cuerpo de `leadDelContacto({ nombre, email, empresa, consentimientoMarketing: casilla }, <t en ISO>, null,
     "diagnostico")`;
  2. el de `leadDeLasPreguntas(email, { rol: "dueno", tamano: "2-10", proceso: "atencion", plazo: "explorando" },
     "no_es_momento", "diagnostico")`.

*Calendario de la «fase 1»* (P(d) cada día del 2027-01-04 al 2027-03-05, sin feriados de Chile en ese tramo; la pasada
decide sola los fines de semana). Las acciones entre pasadas son estas:

| Momento (UTC) | Acción |
|---|---|
| A1 · 2027-01-05T15:00Z | Brevo(`unsubscribed`, Carla, `s3-e1`, A1) |
| A2 · 2027-01-05T15:05Z | Brevo(`hard_bounce`, Dani, `s3-e1`, A2) |
| A3 · 2027-01-06T15:00Z | Brevo(`click`, Beto, `s3-e5`, A3, `https://sitio-prueba.cl/agendar?t=prueba`) |
| A4 · 2027-01-12T15:00Z | Brevo(`hard_bounce`, Carla, `s3-e1`, A4) |
| A5 · 2027-01-18T14:00Z | Formulario(Carla, `false`, A5) |
| A6 · 2027-02-01T14:00Z | Formulario(Carla, `true`, A6) |
| A7 · 2027-03-05T15:00Z | Brevo(`click`, Ana, `s3-e5`, A7, la URL `https://sitio-prueba.cl/agendar?t=…` del HTML de Mensaje(Ana, `s3-e5`)) |

*Atajos*
- «Códigos de X» = el tercer tramo de las claves `secuencia:<id de X>:%` de `salidas`, ordenadas por `creado_en`.
- «Fecha de un código» = el día UTC de `creado_en` de su salida.

**Del cambio:**
- **C1** · Dado el calendario de la fase 1 · Cuando corre hasta P(2027-03-05) y después A7 · Entonces:
  - los códigos de Ana son exactamente `["s3-e1", "s3-e2", "s3-e3", "s3-e4", "s3-e5"]`, con fechas 2027-01-04,
    01-19, 02-03, 02-18 y 03-05;
  - `correo_eventos` tiene, para Ana, una fila `{ codigo, tipo: "enviado" }` por cada uno de esos códigos;
  - durante toda la fase Ana sigue `correo_secuencia = s3` y `correo_estado` nulo, sin `PATCH` a `correo_paso`;
  - tras A7, la respuesta es 200, hay una fila `{ codigo: "s3-e5", tipo: "clic" }` y Ana queda con `correo_clics = 1`,
    `correo_ultimo_clic = 2027-03-05T15:00:00.000Z` e `interes = caliente`.

  · **Integración:** estados (une RF-65 · C1, C2 y C3 con RF-97 · C1 y C8, y RN-27 · C8)
  · **Verifica:** `src/lib/integracion-campana-s3.test.ts` › «INT-1 · C1 · S3 cada 15 días y la invitación en el quinto, medidos por el webhook»
- **C2** · Dado el modelo recién sembrado · Cuando corre P(2027-01-04) · Entonces:
  - Eva queda `correo_secuencia = s3`, con una fila de `lead_eventos` con `correo_secuencia = s3`;
  - en esa misma pasada se crea `secuencia:<Eva>:s3-e1`, y es la única salida de S3 de Eva ese día;
  - ni su `carga.html` ni su `carga.texto` contienen `/agendar`.

  · **Integración:** estados (une el paso de S2 a S3 de #152, `segmentos.ts:135` y RN-24 «nunca por la invitación», con
  RF-65 · C1 y C4)
  · **Verifica:** `src/lib/integracion-campana-s3.test.ts` › «INT-1 · C2 · quien termina S2 entra a S3 por el quincenal»
- **C3** · Dado el calendario de la fase 1 · Cuando corre completo · Entonces:
  - P(2027-01-04) le hace a Beto un `PATCH` con cuerpo exacto
    `{ "correo_estado": "pausado", "correo_pausado_en": "2027-01-04T13:00:00.000Z" }` y no crea ninguna salida suya;
  - P(01-05) y P(01-06) no crean nada para Beto;
  - A3 responde 200, deja la fila `{ codigo: "s3-e5", tipo: "clic" }` y `correo_ultimo_clic = 2027-01-06T15:00:00.000Z`;
  - P(01-07) lo deja `correo_estado = activo` sin crear ninguna salida;
  - los códigos nuevos de Beto en la fase son exactamente `["s3-e7", "s3-e8", "s3-e9", "s3-e10"]`, con fechas
    2027-01-08, 01-25, 02-09 y 02-24;
  - solo la carga de `s3-e9` contiene `https://sitio-prueba.cl/agendar?t=`;
  - Beto no vuelve a quedar `pausado`.

  · **Integración:** estados (une RF-65 · C6, C7, C8 y C3 con RF-97 · C1 y C7: el clic que escribe el bloque 4 es el
  que lee el bloque 2)
  · **Verifica:** `src/lib/integracion-campana-s3.test.ts` › «INT-1 · C3 · la pausa a los 90 días y el clic de Brevo que la reactiva»
- **C4** · Dado el calendario de la fase 1 · Cuando corre completo · Entonces:
  - A1 responde 200, deja la fila `{ codigo: "s3-e1", tipo: "baja" }` y deja a Carla `correo_estado = baja` y
    `consentimiento_marketing = false`;
  - tras P(01-06) Carla queda `correo_secuencia = ninguna`, con su fila de `lead_eventos`;
  - ninguna salida `secuencia:<Carla>:%` tiene `creado_en` entre A1 y P(2027-02-02);
  - los dos cuerpos de A5 hacia `/rest/v1/leads` no tienen ninguna clave que empiece con `correo_`, y tras P(01-19)
    Carla sigue `baja`, `ninguna` y `consentimiento_marketing = false`;
  - tras A6 y P(02-02), Carla queda `correo_estado` nulo, `correo_secuencia = s3`, `consentimiento_marketing = true`
    y `fecha_consentimiento = 2027-02-01T14:00:00.000Z`;
  - en P(02-02) se crea `secuencia:<Carla>:s3-e2`;
  - al final, sus códigos son exactamente `["s3-e1", "s3-e2", "s3-e3", "s3-e4"]`, con fechas 2027-01-04, 02-02, 02-17
    y 03-04.

  · **Integración:** estados (une RF-97 · C2 con RN-27 · C1, C3 y C5 y RF-65 · C10: el número sigue correlativo y nada
  sale durante la baja)
  · **Verifica:** `src/lib/integracion-campana-s3.test.ts` › «INT-1 · C4 · la baja de Brevo manda y solo la casilla marcada otra vez la levanta»
- **C5** · Dado el calendario de la fase 1 · Cuando corre completo · Entonces:
  - A2 responde 200 y hace un `PATCH` con cuerpo exacto `{ "correo_estado": "rebote" }` cuya URL contiene
    `id=eq.<Dani>` y `correo_secuencia=eq.s3` y no contiene `correo_estado=eq.activo`;
  - Dani queda `correo_estado = rebote` con `consentimiento_marketing = true`, y sus códigos son exactamente
    `["s3-e1"]`;
  - A4 responde 200 y Carla sigue `correo_estado = baja` y `consentimiento_marketing = false`: el rebote no pisa la
    baja.

  · **Integración:** estados (une RF-97 · C4 con RF-65 · S5 y S6 y RN-27 · C4; diseño §3 línea 120; es la unión de §3)
  · **Verifica:** `src/lib/integracion-campana-s3.test.ts` › «INT-1 · C5 · el rebote duro de un correo de S3 saca a quien no está activo»
- **C6** · Dado el lead de `01-spec-RF-97.md` (Supabase simulado, uuid `…0097`) en cada caso: `s2` con `correo_estado`
  `terminado` y `tags: ["s2-e2"]`; `s3` con estado nulo y `["s3-e1"]`; `s3` con `pausado` y `["s3-c1"]`; `s4` con
  `activo` y `["boletin-2027-01"]` · Cuando llega `hard_bounce` a `manejarEventoBrevo` · Entonces:
  - cada `PATCH` lleva cuerpo exacto `{ correo_estado: "rebote" }`, y su URL contiene `id=eq.<uuid>` y
    `correo_secuencia=eq.s2`, `eq.s3`, `eq.s3` y `eq.s4`, en ese orden, y no contiene `correo_estado=eq.activo`;
  - con `["s1-e2"]` y con `["se-e2"]`, la URL sigue conteniendo `correo_secuencia=eq.s1` o `eq.se` y
    `correo_estado=eq.activo`.

  · **Integración:** estados (reemplaza la aserción de `correo_estado=eq.activo` de RF-97 · C4 para `s2` a `s4`, §7 P1)
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RF-97 · C4 · el rebote duro saca a quien sigue en su segmento sin estado de salida»
- **C7** · Dado el estado tras C1 · Cuando se pasan por `mensajeBrevoSalida` las cinco salidas de Ana · Entonces:
  - cada mensaje tiene `to[0].email = "ana@ejemplo.cl"` y `tags` igual a `[<su código>]`;
  - `codigoCorreoDelEvento({ tags: mensaje.tags })` devuelve ese mismo código;
  - los de `s3-e1` a `s3-e4`:
    - no contienen `/agendar` en `htmlContent` ni en `textContent`;
    - contienen «Recibes esto porque pediste ideas y casos de automatización. Te das de baja en un clic abajo.»;
    - el `htmlContent` del quincenal q (q = 1 a 4) es igual al que arma `src/content/email-campana.ts` con el
      contenido número q − 1 del proceso `atencion` que elige la función de RN-27 · C10, con los mismos datos;
    - ninguno contiene `undefined` ni `NaN`;
  - el de `s3-e5`:
    - `subject` es «Ana, ¿lo vemos juntos en 30 minutos?»;
    - su `htmlContent`, con `&amp;` cambiado por `&`, lleva una URL que empieza con
      `https://sitio-prueba.cl/agendar?t=` con `utm_source=email`, `utm_medium=s3` y `utm_content=s3-e5`;
  - los cinco:
    - traen en `headers` un `List-Unsubscribe` con `https://sitio-prueba.cl/api/email/baja?t=` y
      `List-Unsubscribe-Post`;
    - ni ellos ni ninguna carga de `salidas` contienen `+56900000000`, `56900000000` ni `telefono`;
  - ninguna URL que recibió `fetch` en la fase 1 contiene `@` ni `%40`.

  · **Integración:** documentos (une RF-65 · C1, C3, C4 y C5 con RN-27 · C6, C8, C9 y C10, RF-97 · C8 y RF-44
  `armarSalida`)
  · **Verifica:** `src/lib/integracion-campana-s3.test.ts` › «INT-1 · C7 · los correos de S3 salen armados para Brevo con la etiqueta que el webhook reconoce»
- **C8** · Dado el estado tras C1 · Cuando:
  1. se toma el `t` de la URL `https://sitio-prueba.cl/agendar?t=…` de Mensaje(Ana, `s3-e5`) y se llama a
     `leadDelToken(<t>, …)` con el secreto y el Supabase del modelo;
  2. a las 2027-03-05T16:00Z se hace `POST` a la URL de `List-Unsubscribe` de ese mismo mensaje;
  3. corren P(d) del 2027-03-08 al 2027-03-12.

  · Entonces:
  - (1) devuelve `{ ok: true, nombre: "Ana Prueba", email: "ana@ejemplo.cl", oferta: "diagnostico" }`;
  - (2) responde 200, Ana queda `correo_estado = baja` y `consentimiento_marketing = false`, y `correo_eventos` tiene la
    fila exacta `{ lead_id: <Ana>, codigo: "s3", tipo: "baja" }`;
  - tras (3), Ana tiene los mismos cinco códigos de C1 y queda `correo_secuencia = ninguna`;
  - ninguna URL de los mensajes de Ana (sin el valor de `t=`) contiene `@`, `%40` ni «Ana».

  · **Integración:** navegación (une RF-65 · C3 con RN-27 · C8, RF-38 y `/agendar`; RF-97 · C11 con RN-27 · C1: el
  salto es del correo a `/agendar` y del correo a la baja)
  · **Verifica:** `src/lib/integracion-campana-s3.test.ts` › «INT-1 · C8 · el botón de la invitación lleva a la agenda y el de baja la saca de S3»
- **C9** · Dado el estado tras C1 (cada `t` sale de los mensajes de Ana) · Cuando se llaman:
  - (a) `POST /api/email/brevo` con un `unsubscribed` de Ana y `Authorization: Bearer otro-token`;
  - (b) `POST /api/email/baja?t=<el t de agendar de s3-e5>`;
  - (c) `leadDelToken(<el t de List-Unsubscribe de s3-e4>, …)`;
  - (d) `POST /api/salidas/pendientes` con `X-Iapro-Firma` calculada con otra clave.

  · Entonces:
  - (a) responde 401;
  - (b) responde 400;
  - (c) devuelve `{ ok: false }`;
  - (d) responde 401 sin ninguna llamada a `https://abcdefghijklmnopqrst.supabase.co`;
  - el modelo queda igual que antes de las cuatro llamadas (Ana sigue `consentimiento_marketing = true` y
    `correo_estado` nulo).

  · **Integración:** permisos (une RF-36, RN-13, RF-37, RF-38 y la firma de RF-44 con los enlaces de RF-65 · C3 y C4;
  la interfaz no tiene sesión ni roles, ver §6 S1)
  · **Verifica:** `src/lib/integracion-campana-s3.test.ts` › «INT-1 · C9 · cada token y cada firma abren solo su puerta»
- **C10** · Dado el modelo recién sembrado y el `fetch` hacia Supabase respondiendo 500 a todo · Cuando:
  1. corre P(2027-01-04);
  2. vuelve Supabase y corre P a las 2027-01-04T13:10Z;
  3. Supabase responde 503 y llega A1;
  4. vuelve Supabase y llega A1 otra vez.

  · Entonces:
  - (1) responde 502 sin crear ninguna salida `secuencia:%` ni escribir `correo_eventos`;
  - tras (2), Ana tiene exactamente una salida, con clave `secuencia:<Ana>:s3-e1`;
  - (3) responde 502 y Carla sigue `consentimiento_marketing = true`;
  - (4) responde 200 y Carla queda `baja` con `consentimiento_marketing = false`;
  - ninguna línea que recibieron `console.log` ni `console.error` en (1) a (4) contiene un email de lead, «Ana Prueba»,
    `+56900000000` ni el valor de los tres secretos.

  · **Integración:** estados (camino de error: RN-16 y RO-06; une RF-65 · C12 y C13 con RF-97 · C10)
  · **Verifica:** `src/lib/integracion-campana-s3.test.ts` › «INT-1 · C10 · con Supabase caído no se marca, no se duplica y Brevo puede reintentar»
- **C11** · Dado `src/lib/integracion-campana.test.ts` y `src/lib/integracion-asistencia.test.ts` con la tanda C ·
  Cuando corren · Entonces:
  - pasan los dos;
  - en `integracion-campana.test.ts`, para Ana, Beto e Iván los códigos que no son `s3-e<n>` siguen siendo
    exactamente `s1(1)`, `s1(4)` y `s1(3)`, y para Felipe, Hugo y Olga siguen siendo `[]`;
  - en su C6, Carla recibe exactamente `se-e1`, `se-e2` y `se-e3` y termina `correo_secuencia = s3`;
  - los `s3-e<n>` de cada lead tienen `n` correlativo desde 1 y separaciones de 2 días o más (RN-25);
  - en la salida de `git diff origin/dev...HEAD -- src/lib/integracion-campana.test.ts src/lib/integracion-asistencia.test.ts ':(exclude).fabrica'`,
    ninguna línea que empieza con `-` contiene `it(`: ningún caso se borra ni se renombra.

  · **Integración:** estados (une RF-65 · C1 con el INT-1 de #151 y el de #152)
  · **Verifica:** `pnpm vitest run src/lib/integracion-campana.test.ts src/lib/integracion-asistencia.test.ts` en verde
  y ese `git diff`
- **C12** · Dado la rama con los bloques de la tanda · Cuando corren, después de
  `test -d node_modules || pnpm install --frozen-lockfile`, estos dos comandos:
  - `pnpm vitest run src/lib/integracion-campana-s3.test.ts src/lib/integracion-campana.test.ts src/lib/integracion-asistencia.test.ts src/lib/correos src/content/email-campana.test.ts src/content/email-s1.test.ts src/lib/email src/lib/salidas.test.ts src/lib/salidas-rutas.test.ts src/lib/salidas-n8n.test.ts src/lib/n8n-sin-negocio.test.ts src/lib/lead.test.ts src/lib/supabase.test.ts src/lib/integracion-cerebro.test.ts src/lib/integracion-escritura.test.ts src/lib/integracion-seguimiento.test.ts src/lib/integracion-conversion.test.ts src/lib/integracion-redes.test.ts`
  - `git diff --name-only origin/dev...HEAD -- 'n8n' 'supabase/migrations' 'content/legal' 'docs/_md' 'src/lib/salidas.ts' 'src/app/api/email' 'src/app/api/salidas' 'src/app/agendar' 'src/lib/registroLead.ts' 'src/lib/hubspot.ts' 'src/lib/proveedores' 'src/lib/correos/frecuencia.ts' 'src/lib/correos/asistencia.ts' 'src/content/email-s1.ts' 'src/content/email-escritura.ts' 'src/lib/integracion-cerebro.test.ts' 'src/lib/integracion-escritura.test.ts' 'src/lib/integracion-seguimiento.test.ts' 'src/lib/integracion-conversion.test.ts' 'src/lib/integracion-redes.test.ts' ':(exclude).fabrica'`

  · Entonces:
  - el primero termina sin ningún `failed`;
  - el segundo no imprime nada: no cambian n8n, las migraciones, los legales, la Spec, la cola, las rutas de §2.6, la
    agenda, HubSpot y su adaptador, RN-25, la asistencia, los textos de S1 y SE ni las integraciones de las tandas
    anteriores.

  · **Verifica:** los dos comandos exactos de arriba. Son comandos y no tests porque miden la suite y el diff de la rama.

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** esta spec agrega un test en memoria y cambia la condición del rebote. Nunca habla
  con el proyecto `embudo-iapro`, con el n8n **iapro** · **PRODUCCIÓN** ni con Brevo. Lo irreversible lo traen los
  bloques, y en producción se ve así:
  - cada salida `secuencia` de S3 es un correo real a una persona;
  - cada baja, queja o rebote escribe en `leads` y el trigger `leads_crm_cambio` lo copia al CRM.

  Con la unión de §3, un rebote duro de un correo de S2 a S4 **sí cambia** a `rebote` el estado de quien está en ese
  segmento con estado nulo, `terminado`, `agendo`, `activo` o `pausado`. Eso deja de escribirle, y no se deshace solo.
  Lo contienen el filtro por `correo_secuencia` (un rebote de S3 no toca a quien ya pasó a SE) y la exclusión de
  `baja`, `rebote`, `queja` y `convertido` (C5 y C6). El consentimiento no se toca.
- **Nivel esperado:**
  - **bajo** por el script para los archivos de esta spec (`src/lib/correos/**` y tests). La tanda sube por juicio a
    **alto**: el plan `docs/campana-marketing/02-plan-construccion-tandas.md` §1 la fija «riesgo alto siempre» (correo
    saliente que el gate no verifica);
  - la skill `plataforma-automatizacion` («revisor-riesgo») pide al menos medio porque cambia lo que la cola manda y a
    quién saca un evento de Brevo;
  - lo subiría tocar `supabase/migrations/**`, `n8n/**`, `src/lib/salidas.ts`, `src/app/api/**` o `docs/_md/**`.
- **Pasos fuera del PR:**
  1. La migración `20261230120000_campana_segmentos.sql` se aplica en producción en la última tanda. Sin ella, S3 deja
     su línea de log y no manda nada (RF-65 · C12).
  2. Sergio confirma los casos del catálogo. Mientras tanto, todo quincenal sale con el bloque genérico (RN-27 · P1).
  3. Al cerrar la tanda, una sesión local cambia en la Spec la columna «Estado» de RF-65, RF-97 y RN-27 (§2.7) y corre
     `pnpm spec:mapa`.
- **Comandos de C11 y C12:** esta sesión no tiene terminal y no los pudo correr. Tienen la misma forma que el C13 de
  `.fabrica/tareas/152/01-spec-INT-1.md`, que el auditor de #152 corrió. La lista de rutas se comprobó con Glob.
- **S1 · `permisos` sin roles:** la interfaz no tiene sesión ni roles (skill `stack-app` §Pantalla y servidor). La
  clase se verifica con lo que protege cada puerta: el Bearer de Brevo, los tokens de agendar y de baja, que no se
  cruzan, y la firma HMAC de la cola (C9). Es el mismo criterio de `.fabrica/tareas/152/01-spec-INT-1.md` S1.
- **S2 · Fechas:** todas las pasadas son a las 10:00 de Chile, del 4 de enero al 12 de marzo de 2027. No hay feriados
  en ese tramo, y el cambio de hora de abril queda fuera. Si el calendario de feriados de RN-11 marcara otro día, la
  pasada hábil siguiente hace lo mismo, y las fechas de C1, C3 y C4 se corren lo mismo.
- **S3 · El contenido q − 1:** RF-65 numera el contenido desde 1 (`((q − 1) mod N) + 1`) y RN-27 · C10 elige el
  contenido `n` desde 0. Así, el quincenal q usa el `n` = q − 1 de RN-27. C7 lo compara con lo que arma
  `email-campana.ts` y no con un texto fijo, así que sigue valiendo cuando Sergio confirme casos.
- **S4 · El modelo en memoria no es la base:** filtros, incrustados y `on_conflict` se simulan como en
  `integracion-asistencia.test.ts`. Si el modelo y la migración se separan, manda la migración: por eso las columnas de
  los triggers se leen del archivo.
- **S5 · Orden de los bloques:** si un bloque quedó PARCIAL, el criterio que lo une falla y lo dice. No se arregla aquí
  (§3 NO), salvo la unión del rebote y el ajuste de C11, que son de esta spec.

## 7. Preguntas abiertas
- P1 · RF-97 · C4 exige `correo_estado=eq.activo` en el rebote de `s2`, `s3` y `s4`, y con eso el rebote de S2 y S3 casi
  nunca saca a nadie (§2, código medido). Esta spec lo une en C5 y C6. ¿Se corrige antes la spec del bloque 4, para que
  no construya algo que INT-1 tiene que deshacer? · **Bloquea:** no · **Se resuelve con:** diseño §3 línea 120
  («cualquiera → fuera») y Spec RF-97 («igual que las de S1 y SE»). Lo puede rehacer el redactor de RF-97 antes de
  construir.
- P2 · `01-spec-RF-65.md` §4 no lista `src/lib/integracion-campana.test.ts`, y S3 vuelve falsas nueve de sus aserciones
  (§2). En el gate del bloque 2 la suite queda en rojo, y su constructor no puede tocar ese archivo (CE1). Es lo mismo
  que dejó PARCIAL al bloque 3 de #152. ¿Se suma esa fila a la §4 de RF-65 antes de construir? · **Bloquea:** no (si no
  se suma, lo ajusta esta spec, C11) · **Se resuelve con:** `.fabrica/tareas/152/tanda.md` (causa del bloque 3) y
  `01-spec-RF-65.md` §4.
- P3 · Quien vuelve a marcar la casilla y deja el formulario en la primera pantalla queda con
  `calificacion = pendiente` (`leadDelContacto`). Así, la regla de RN-24 no le da segmento y sigue en `baja` aunque
  `consentimiento_marketing = true`. C4 recorre el formulario completo. ¿Basta así? · **Bloquea:** no · **Se resuelve
  con:** Spec RN-27 («solo vuelve si marca la casilla otra vez») y RN-24; `01-spec-RN-27.md` C3.

## 8. Fuera de la Spec
- El recorrido de S4 y del boletín, y el alta desde el pie: la Spec RF-66 los pide, pero su spec está bloqueada por
  decisiones de Sergio. Entran a esta spec cuando estén las respuestas (§3 NO).
- Poner al día la skill `plataforma-automatizacion` (su tabla de la cola no nombra S3) y la fila «Pausados de S3» del
  diseño §7. `.claude/` y el diseño están fuera del alcance de la fábrica.

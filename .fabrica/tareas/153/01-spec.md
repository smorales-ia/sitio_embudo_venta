# Spec · bloque 5/5 · integración (tarea 153)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «INT-1 · C1». -->

- **Bloque:** 5/5 · **RF:** INT-1 · **Base:** no

---

<!-- 01-spec-INT-1.md -->
# Spec · tarea 153 · INT-1 · integración de la tanda C (S3, S4 y el boletín, la baja manda y la medición de S2 a S4)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #153 (tanda, bloque 5 de 5: integración)
- **Rehecha con la sección «Respuestas» del issue** (DF-047): las cuatro respuestas (RF-66 · P1 a P4) destraban el
  bloque 3, así que esta spec suma el recorrido de S4, del boletín y del alta desde el pie (C6 a C9, C10 y C13). Las dos
  uniones que la versión anterior hacía con código ya las construyen los bloques: el rebote de S2 a S4 está en
  `01-spec-RF-97.md` C4 y el ajuste de las integraciones viejas en `01-spec-RF-65.md` C16 y `01-spec-RF-66.md` C25.
  Por eso esta spec ya no cambia código de la app.

## 1. Objetivo
Probar juntas, con un Supabase en memoria y las rutas reales, las piezas que los bloques 1 a 4 construyen por separado:
- quien está en `s3` recibe un correo cada 15 días y, en el quinto, la invitación; quien está en `s4` o se suscribe
  desde el pie recibe un boletín al mes, el mismo para todos;
- n8n le pone a cada correo una etiqueta que el webhook de Brevo reconoce, y el clic, la apertura, la baja, la queja y
  el rebote que avisa Brevo cambian lo que la pasada siguiente decide;
- la baja manda: solo vuelve quien marca la casilla otra vez, en `/empezar` o en el pie, y vuelve a su segmento sin
  perder su calificación.

## 2. Contexto (fuentes)
- **Specs de la tanda** (esta spec las cita por `<RF> · Cn` y no las redefine):
  - `.fabrica/tareas/153/01-spec-RN-27.md` (bloque 1, base): la baja que se queda sin la casilla (C1, C2); la vuelta
    con la casilla marcada otra vez en la pasada de segmentos (C3, C5), también desde el pie; `rebote`, `queja`,
    `convertido` y SE no cambian (C4); el celular nunca sale (C6); los textos de S3 (C7 a C9); el banco con
    `confirmado`, la rotación por proceso y la general (C10, C11, C13).
  - `.fabrica/tareas/153/01-spec-RF-65.md` (bloque 2): la pasada de S3 (C1, C2), la invitación en `n` = 5, 9… (C3), el
    quincenal sin `/agendar` (C4), la rotación (C5, C6), la pausa y la reactivación por clic o por la casilla (C7 a
    C10), quién recibe (C11), RN-25 y RN-11 (C12), Supabase caído (C13), el fallo al encolar (C14), el tope (C15) y el
    ajuste de las integraciones de #151 y #152 (C16). Códigos `s3-e<n>`, clave `secuencia:<id>:s3-e<n>` (S1).
  - `.fabrica/tareas/153/01-spec-RF-66.md` (bloque 3): el alta del pie por `POST /api/lead` (C1 a C3), el email nuevo
    (C4), el email que ya es lead (C5), Supabase caído (C6), el formulario (C7 a C12), los textos del boletín y la
    rotación general (C13 a C16), la pasada mensual de S4 (C17 a C24) y el ajuste de DANI (C25). Código
    `boletin-<aaaa-mm>` (S8).
  - `.fabrica/tareas/153/01-spec-RF-97.md` (bloque 4): `POST /api/email/brevo` mide `s2-e<n>`, `s3-e<n>`, `s3-c<n>`,
    `s3-invita`, `s4-e<n>` y `boletin-<aaaa-mm>`: clic (C1, C6, C7), baja (C2), queja (C3), rebote de S2 a S4 sin
    exigir `activo` (C4), apertura (C5), reconocimiento (C8), lo que no se mide (C9), Supabase caído (C10) y la baja por
    el enlace con el código de su segmento (C11).
- **Respuestas del issue** (`issue.md` §Respuestas), que mandan sobre la versión anterior de esta spec:
  - **RF-66 · P1**: el alta del pie lleva dos casillas, la de privacidad obligatoria y la de marketing. El cuerpo del
    alta trae `aceptaPrivacidad: true` (C6, C9). Manda sobre las «Notas» del issue («pide solo el email y la casilla de
    marketing»).
  - **RF-66 · P2**: textos y estados del formulario. Son de la pantalla y los prueba el bloque 3 (RF-66 · C9 a C11);
    esta spec no los repite.
  - **RF-66 · P3**: si el email ya es un lead, solo se guarda la casilla de marketing con su fecha; conserva su
    calificación y su segmento y recibe lo de su segmento, no el boletín (C8, C9).
  - **RF-66 · P4**: el boletín sale del mismo banco que rota S3, en el mismo orden para todos; quien viene del pie no
    tiene proceso y le toca la rotación general (C10).
- **Spec §2.7**: RF-65, RF-66, RF-97, RN-24 (`s3` por el quincenal, nunca por la invitación; `s4` para `no_es_para_ti`
  o el alta del boletín), RN-25 y RN-27. **§2.7.1**: textos, UTM y `confirmado`. **§2.6**: RN-11, RN-12, RN-13, RN-14,
  RF-36, RF-37 y RF-38. **§6.3**: RF-44 y RN-16. **§1.3**: RN-05. **§3**: RF-22. **§1**: RF-12 (campo trampa) y RF-17.
  **§5**: TBD-16, cerrado por RF-66. Por el mapa, sin ⚠ en RF-65, RF-66, RF-97 ni RN-27.
- **Diseño** `docs/campana-marketing/01-diseno-construccion.md` (la Spec manda sobre él): §3 línea 103 (S3), línea 104
  (S4), líneas 116-117 (pausa y vuelta) y línea 120 («cualquiera → fuera · Baja, rebote duro o queja de spam»); §6.4,
  §6.5 y §6.6 (quincenal, invitación y boletín).
- **Cuerpo del issue** («Notas»): «S3 … rota los casos … sin repetir, y vuelve a empezar», «Los correos quincenales de
  S3 NO llevan botón de agenda», «El boletín de S4 es el mismo del pie del sitio … nunca lleva oferta ni botón de
  agenda», «La baja manda: con correo_estado = baja nadie vuelve a entrar a ningún segmento aunque llene el formulario
  de nuevo», «Todo con fetch y reloj simulados».
- **Lo que otras specs dejan a esta** (Grep `→ #153` y las §6 y §7 de la tanda):
  - `01-spec-RF-65.md` §6 S9: «el bloque de integración prueba el camino completo» del clic que reactiva (C3).
  - `01-spec-RF-65.md` §7 P3: el ajuste de las integraciones viejas lo hace el bloque 2; esta spec solo lo retoma si un
    bloque lo dejó en rojo (§3 SÍ, C14).
  - `.fabrica/tareas/152/01-spec-INT-1.md:106`: los correos de S3 que siguen a S2 (C2).
  - `.fabrica/tareas/151/01-spec-RF-62.md:117` y `:123`: el motor de S3, el alta del boletín con `correo_secuencia =
    's4'` y la baja definitiva (C1, C4, C6, C9).
  - `.fabrica/tareas/151/01-spec-RN-25.md:86`: el boletín cuenta para RN-25 (C6, C14).
- **Código medido (FA-48, 31-dic-2026):**
  - `manejarPendientesSalidas` (`src/lib/salidas.ts:597-677`) corre `pasadaCrm`, después `pasadaSegmentos` y al final
    `pasadaSecuenciaDiagnostico`: el lead que la pasada de segmentos cambia recibe su correo en esa misma pasada.
  - `POST /api/lead` (`src/app/api/lead/route.ts`) acusa el campo trampa con `{ ok: true }` antes de validar, valida con
    `leadSchema` y llama a `registrarLead`. Sin `HUBSPOT_TOKEN`, `registrarLead` responde 202 aunque Supabase guarde
    (`src/lib/registroLead.ts:69-73`).
  - `segmentoDe` (`src/lib/correos/segmentos.ts:117-160`): `ninguna` sin consentimiento (línea 130), nadie revive desde
    `ESTADOS_FUERA` (línea 132, lo cambia RN-27), en `s3` solo una cita futura lo saca (línea 137) y
    `no_es_para_ti` da `s4` (línea 141).
  - Las búsquedas por email sin email en la URL: `rpc/lead_por_email`
    (`supabase/migrations/20261216120000_lead_por_email.sql`, la usa el alta del pie según RF-66 · C4) y
    `rpc/lead_correo_por_email` (`20261221120000_lead_correo_por_email.sql`, la usa el webhook de Brevo).
  - Los triggers de `leads`: `leads_evento_alta`, `leads_evento_cambio`, `leads_crm_alta` y `leads_crm_cambio`; las
    columnas de los dos últimos, en su versión de `20261230120000_campana_segmentos.sql`.
  - `mensajeBrevoSalida` (`n8n/codigo/salidas.mjs`, tipos en `salidas.d.mts:48`) arma el mensaje de Brevo desde la
    salida; `leadDelToken` y `manejarBaja` están en `src/lib/email/rutas.ts` (líneas 264 y 185).
  - El modelo de Supabase en memoria con los triggers leídos de la migración está en
    `src/lib/integracion-asistencia.test.ts` y en `src/lib/integracion-campana.test.ts`: sirve de patrón y no se
    importa. Los eventos de Brevo tienen la forma de `eventosBrevoDeAna` (`integracion-campana.test.ts:627-638`).
  - `src/lib/boletin.ts` (`leadDelBoletin`) y `src/components/BoletinPie.tsx` todavía no existen: los crea el bloque 3.
- RO-06 (`docs/brain/reglas/salidas.md`): encolar antes de marcar. Sin adjuntos ni ADR del tema.

## 3. Alcance
**SÍ**
- Un test de integración nuevo, `src/lib/integracion-campana-c.test.ts`, con estas piezas:
  - un Supabase en memoria con las tablas `leads`, `citas`, `salidas`, `correo_eventos` y `lead_eventos`; el alta en
    `leads` genera `id` y `creado_en` con el reloj simulado y deja `oferta = diagnostico` por defecto;
  - los filtros de PostgREST que usan las rutas (`eq`, `is`, `in`, `not`, `lt`, `gte`, `or`, `like`), los incrustados
    y `on_conflict`: `ignore-duplicates` para `salidas` y `merge-duplicates` por `email` para `leads`;
  - las funciones `lead_por_email` y `lead_correo_por_email`;
  - los triggers `leads_evento_alta`, `leads_evento_cambio`, `leads_crm_alta` y `leads_crm_cambio`, con las columnas
    leídas de las migraciones;
  - `fetch` global, reloj (`vi.setSystemTime`) y logger simulados, con `CRM_PROVEEDOR=ninguno` y sin `HUBSPOT_TOKEN`;
  - las rutas reales `src/app/api/salidas/pendientes/route.ts`, `src/app/api/salidas/hecha/route.ts`,
    `src/app/api/email/brevo/route.ts`, `src/app/api/email/baja/route.ts` y `src/app/api/lead/route.ts`, más
    `leadDelToken`, `codigoCorreoDelEvento`, `mensajeBrevoSalida`, `leadDelContacto`, `leadDeLasPreguntas` y
    `leadDelBoletin`.
- Las cuatro clases de la skill `spec-factory` §Tanda:
  - `estados`: C1 a C9 y C13;
  - `documentos`: C10;
  - `navegación`: C11;
  - `permisos`: C12.
- **Las integraciones anteriores** (`integracion-campana.test.ts` de #151 e `integracion-asistencia.test.ts` de #152)
  terminan en verde con S3 y S4 enviando de verdad (C14). Las ajustan los bloques 2 y 3 (RF-65 · C16, RF-66 · C25). Esta
  spec las toca solo si, con los dos bloques juntos, una aserción que S3 o el boletín vuelven falsa sigue en rojo, y con
  la misma regla de esos bloques: los códigos `s3-e<n>` y `boletin-<aaaa-mm>` se miden aparte, sin borrar lo que la
  aserción dice de los demás códigos, y ningún `it(` se borra ni cambia de nombre.
- Lo que la tanda no debía cambiar sigue igual y en verde (C15).

**NO**
- Rehacer un bloque o cambiar código de la app. Si falla un criterio de RN-27, RF-65, RF-66 o RF-97, se arregla en su
  bloque (§6 S5).
- Los textos, el aspecto y los estados del formulario del pie («Suscribiendo…», «Listo, te llega el próximo caso del
  mes.», los errores): son de pantalla y los prueba el bloque 3 (RF-66 · C9 a C12, Respuesta RF-66 · P2).
- Cualquier comportamiento nuevo: otro correo, otro texto, otro caso en el catálogo, otra columna, una migración, una
  propiedad u opción de HubSpot, otra ruta o un workflow de n8n (Spec §2.7: «ni ningún workflow nuevo de n8n»).
- Elegir entre `s3-e<n>` y `s3-c<n>`/`s3-invita`, o entre `s4-e<n>` y `boletin-<aaaa-mm>`: mandan los bloques 2 y 3.
  Esta spec solo exige que el webhook reconozca la etiqueta que de verdad sale.
- Cambiar una línea de `integracion-campana.test.ts` o `integracion-asistencia.test.ts` fuera de la regla de §3 SÍ, o
  cualquier línea de las demás integraciones (`integracion-cerebro`, `-escritura`, `-seguimiento`, `-conversion`,
  `-redes`).
- Cambiar la columna «Estado» de RF-65, RF-66, RF-97 y RN-27 o la fila de TBD-16 en `docs/_md/`, o correr
  `pnpm spec:mapa`. Lo hace una sesión local al cerrar la tanda (§6).
- Encender nada: aplicar la migración `20261230120000` en producción y confirmar los casos son pasos de la última
  tanda (plan `docs/campana-marketing/02-plan-construccion-tandas.md` §1).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/integracion-campana-c.test.ts` | crear | tests de C1 a C13: recorrido de la tanda con Supabase en memoria, reloj, logger y las rutas reales |
| `src/lib/integracion-campana.test.ts` | modificar | solo si, con los bloques 2 y 3 juntos, una aserción que S3 o el boletín vuelven falsa sigue en rojo (§3 SÍ, C14) |
| `src/lib/integracion-asistencia.test.ts` | modificar | ídem (§3 SÍ, C14) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 153`; no se repiten abajo):
CE1 el diff solo trae archivos de §4, de las §4 de los bloques 1 a 4 y de la carpeta de la tarea · CE2 ninguna línea
agregada con un secreto · CE3 `brain:check` sin errores · CE4 no aplica (no hay plantillas copia de producción).

**Datos de las pruebas** (inventados):

*Configuración*
- Supabase: `https://abcdefghijklmnopqrst.supabase.co`.
- Variables de entorno, con `vi.stubEnv`: `SITIO_URL = https://sitio-prueba.cl`, `CRM_PROVEEDOR = ninguno` y
  `HUBSPOT_TOKEN` vacío.
- `N8N_HMAC_SECRET`, `SUPABASE_SECRET_KEY` y `BREVO_WEBHOOK_TOKEN` se generan en el test con `randomBytes`. Nunca se
  escriben en el archivo.
- El modelo nace con la salida `crm:importar_estado_s1` en estado `hecha`.

*Leads sembrados*
- Valores comunes:
  - `oferta = diagnostico`, `calificacion = no_es_momento`, `consentimiento_marketing = true` y
    `fecha_consentimiento = 2026-09-01T13:00:00Z`;
  - `proceso_principal = atencion`, `tamano_empresa = 2-10` y `creado_en = 2026-09-01T13:00:00Z`;
  - `correo_secuencia = s3`, con `correo_estado`, `correo_paso`, `correo_ultimo_envio`, `correo_ultimo_clic`,
    `correo_pausado_en` y `boletin_ultimo_envio` nulos;
  - sin citas y `telefono = +56900000000`.
- Ids `00000000-0000-4000-8000-0000000000NN`:

  | NN | Nombre · email · empresa | Distinto de lo común |
  |---|---|---|
  | 01 | Ana Prueba · `ana@ejemplo.cl` · Empresa Prueba | — |
  | 02 | Beto Prueba · `beto@ejemplo.cl` · Taller Prueba | En `correo_eventos`, `s3-e1` a `s3-e6` `enviado` el 2026-10-05, 10-20, 11-04, 11-19, 12-04 y 12-21 (a las 13:00Z), y `correo_ultimo_envio = 2026-12-21T13:00:00Z` |
  | 03 | Carla Prueba · `carla@ejemplo.cl` · Estudio Prueba | — |
  | 04 | Dani Prueba · `dani@ejemplo.cl` · Oficina Prueba | — |
  | 05 | Eva Prueba · `eva@ejemplo.cl` · Tienda Prueba | `calificacion = califica`, `correo_secuencia = s2`, `correo_estado = terminado`, `correo_ultimo_envio = 2026-12-31T13:00:00Z` y una cita `agendada` con inicio 2026-12-21T13:00:00Z |
  | 06 | Fede Prueba · `fede@ejemplo.cl` · Bodega Prueba | `calificacion = no_es_para_ti`, `correo_secuencia = s4` y `proceso_principal` nulo |
  | 08 | Hugo Prueba · `hugo@ejemplo.cl` · Agencia Prueba | `correo_estado = pausado`, `correo_pausado_en = 2026-12-21T13:00:00Z`; en `correo_eventos`, `s3-e1` a `s3-e6` `enviado` el 2026-09-21, 10-06, 10-21, 11-05, 11-20 y 12-05 (a las 13:00Z), y `correo_ultimo_envio = 2026-12-05T13:00:00Z` |
  | 09 | Iris Prueba · `iris@ejemplo.cl` · Clínica Prueba | `correo_secuencia = ninguna`, `correo_estado = baja` y `consentimiento_marketing = false` |

- `gabi@ejemplo.cl` (Gabi) y `hana@ejemplo.cl` (Hana) no existen en el modelo: entran por el pie.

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
- **«Pie(email, t)»** = un `POST /api/lead` a la hora `t` con el cuerpo de
  `leadDelBoletin({ email, aceptaPrivacidad: true, consentimientoMarketing: true }, <t en ISO>)`. **«Pie sin
  marketing(email, t)»** = el mismo cuerpo con `consentimientoMarketing: false`.

*Calendario de la «fase 1»* (P(d) cada día del 2027-01-04 al 2027-03-05, sin feriados de Chile en ese tramo; la pasada
decide sola los fines de semana). Las acciones entre pasadas son estas:

| Momento (UTC) | Acción |
|---|---|
| A1 · 2027-01-05T15:00Z | Brevo(`unsubscribed`, Carla, `s3-e1`, A1) |
| A2 · 2027-01-05T15:05Z | Brevo(`hard_bounce`, Dani, `s3-e1`, A2) |
| F1 · 2027-01-05T16:00Z | Brevo(`opened`, Fede, `boletin-2027-01`, F1) |
| A3 · 2027-01-06T15:00Z | Brevo(`click`, Beto, `s3-e5`, A3, `https://sitio-prueba.cl/agendar?t=prueba`) |
| A4 · 2027-01-12T15:00Z | Brevo(`hard_bounce`, Carla, `s3-e1`, A4) |
| G1 · 2027-01-13T14:00Z | Pie(`gabi@ejemplo.cl`, G1) |
| A5 · 2027-01-18T14:00Z | Formulario(Carla, `false`, A5) |
| H1 · 2027-01-20T14:00Z | Pie(`hugo@ejemplo.cl`, H1) |
| I0 · 2027-01-26T14:00Z | Pie sin marketing(`iris@ejemplo.cl`, I0) |
| I1 · 2027-01-27T14:00Z | Pie(`iris@ejemplo.cl`, I1) |
| A6 · 2027-02-01T14:00Z | Formulario(Carla, `true`, A6) |
| F2 · 2027-02-02T15:00Z | Brevo(`spam`, Fede, `boletin-2027-02`, F2) |
| A7 · 2027-03-05T15:00Z | Brevo(`click`, Ana, `s3-e5`, A7, la URL `https://sitio-prueba.cl/agendar?t=…` del HTML de Mensaje(Ana, `s3-e5`)) |

*Atajos*
- «Códigos de X» = el tercer tramo de las claves `secuencia:<id de X>:%` de `salidas`, ordenadas por `creado_en`.
- «Fecha de un código» = el día UTC de `creado_en` de su salida.
- «El id de Gabi» = el `id` de la fila de `leads` con `email = gabi@ejemplo.cl`.

**Del cambio:**
- **C1** · Dado el calendario de la fase 1 · Cuando corre hasta P(2027-03-05) y después A7 · Entonces:
  - los códigos de Ana son exactamente `["s3-e1", "s3-e2", "s3-e3", "s3-e4", "s3-e5"]`, con fechas 2027-01-04,
    01-19, 02-03, 02-18 y 03-05;
  - `correo_eventos` tiene, para Ana, una fila `{ codigo, tipo: "enviado" }` por cada uno de esos códigos;
  - durante toda la fase Ana sigue `correo_secuencia = s3` y `correo_estado` nulo, sin `PATCH` a `correo_paso`;
  - tras A7, la respuesta es 200, hay una fila `{ codigo: "s3-e5", tipo: "clic" }` y Ana queda con `correo_clics = 1`,
    `correo_ultimo_clic = 2027-03-05T15:00:00.000Z` e `interes = caliente`.

  · **Integración:** estados (une RF-65 · C1, C2 y C3 con RF-97 · C1 y C8, y RN-27 · C8)
  · **Verifica:** `src/lib/integracion-campana-c.test.ts` › «INT-1 · C1 · S3 cada 15 días y la invitación en el quinto, medidos por el webhook»
- **C2** · Dado el modelo recién sembrado · Cuando corre P(2027-01-04) · Entonces:
  - Eva queda `correo_secuencia = s3`, con una fila de `lead_eventos` con `correo_secuencia = s3`;
  - en esa misma pasada se crea `secuencia:<Eva>:s3-e1`, y es la única salida de S3 de Eva ese día;
  - ni su `carga.html` ni su `carga.texto` contienen `/agendar`.

  · **Integración:** estados (une el paso de S2 a S3 de #152, `segmentos.ts:135` y RN-24 «nunca por la invitación», con
  RF-65 · C1 y C4)
  · **Verifica:** `src/lib/integracion-campana-c.test.ts` › «INT-1 · C2 · quien termina S2 entra a S3 por el quincenal»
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

  · **Integración:** estados (une RF-65 · C7, C8, C9 y C3 con RF-97 · C1 y C7: el clic que escribe el bloque 4 es el
  que lee el bloque 2)
  · **Verifica:** `src/lib/integracion-campana-c.test.ts` › «INT-1 · C3 · la pausa a los 90 días y el clic de Brevo que la reactiva»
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

  · **Integración:** estados (une RF-97 · C2 con RN-27 · C1, C3 y C5 y RF-65 · C11: el número sigue correlativo y nada
  sale durante la baja)
  · **Verifica:** `src/lib/integracion-campana-c.test.ts` › «INT-1 · C4 · la baja de Brevo manda y solo la casilla marcada otra vez la levanta»
- **C5** · Dado el calendario de la fase 1 · Cuando corre completo · Entonces:
  - A2 responde 200 y hace un `PATCH` con cuerpo exacto `{ "correo_estado": "rebote" }` cuya URL, pasada por
    `decodeURIComponent`, contiene `id=eq.<Dani>` y `correo_secuencia=eq.s3` y no contiene `correo_estado=eq.activo`;
  - Dani queda `correo_estado = rebote` con `consentimiento_marketing = true`, y sus códigos son exactamente
    `["s3-e1"]`;
  - A4 responde 200 y Carla sigue `correo_estado = baja` y `consentimiento_marketing = false`: el rebote no pisa la
    baja.

  · **Integración:** estados (une RF-97 · C4 con RF-65 · S5 y S6 y RN-27 · C4; diseño §3 línea 120)
  · **Verifica:** `src/lib/integracion-campana-c.test.ts` › «INT-1 · C5 · el rebote duro de un correo de S3 saca a quien no está activo»
- **C6** · Dado el calendario de la fase 1 · Cuando corre completo · Entonces:
  - G1 responde 202 con `{ ok: true, guardadoEnSupabase: true }`, y su primera llamada a Supabase es un `POST` a
    `/rest/v1/rpc/lead_por_email` con cuerpo `{ p_email: "gabi@ejemplo.cl" }`;
  - tras G1, la fila de Gabi tiene `calificacion = no_es_para_ti`, `correo_secuencia = s4`, `paso_embudo = contacto`,
    `consentimiento_marketing = true`, `fecha_consentimiento = 2027-01-13T14:00:00.000Z`, `correo_estado` nulo y
    `telefono`, `nombre`, `empresa`, `rol` y `proceso_principal` nulos, y `lead_eventos` tiene su fila de alta;
  - ninguna pasada le cambia `correo_secuencia`;
  - los códigos de Gabi son exactamente `["boletin-2027-01", "boletin-2027-02", "boletin-2027-03"]`, con fechas
    2027-01-14, 02-01 y 03-01, y tras cada uno su `boletin_ultimo_envio` es el `creado_en` de esa salida;
  - ningún código de Gabi empieza con `s1-`, `s2-` ni `s3-`.

  · **Integración:** estados (une RF-66 · C2, C4, C17 y C19 con RN-24 y RF-62 de #151: la fila que deja el alta es la
  que lee la pasada mensual)
  · **Respuesta:** issue.md §Respuestas RF-66 · P1 (el alta trae la privacidad aceptada)
  · **Verifica:** `src/lib/integracion-campana-c.test.ts` › «INT-1 · C6 · el alta del pie entra a s4 y recibe un boletín al mes»
- **C7** · Dado el calendario de la fase 1 · Cuando corre completo · Entonces:
  - los códigos de Fede son exactamente `["boletin-2027-01", "boletin-2027-02"]`, con fechas 2027-01-04 y 02-01;
  - F1 responde 200, deja la fila `{ codigo: "boletin-2027-01", tipo: "apertura" }` y
    `correo_ultima_apertura = 2027-01-05T16:00:00.000Z`, sin cambiar `correo_clics` ni `interes`;
  - F2 responde 200, deja la fila `{ codigo: "boletin-2027-02", tipo: "queja" }` y a Fede `correo_estado = queja` y
    `consentimiento_marketing = false`;
  - tras P(02-03) Fede queda `correo_secuencia = ninguna` y sigue `queja`, y P(03-01) no crea ninguna salida suya.

  · **Integración:** estados (une RF-66 · C17 y C21 con RF-97 · C3, C5 y C8 y RN-27 · C4: la queja que escribe el
  bloque 4 apaga el boletín del bloque 3)
  · **Verifica:** `src/lib/integracion-campana-c.test.ts` › «INT-1 · C7 · S4 recibe el boletín y la queja de Brevo lo apaga»
- **C8** · Dado el calendario de la fase 1 · Cuando corre completo · Entonces:
  - P(01-04) a P(01-20) no crean ninguna salida de Hugo ni le hacen ningún `PATCH`;
  - H1 responde 202, hace exactamente un `PATCH` a `/rest/v1/leads?id=eq.<Hugo>` con cuerpo exacto
    `{ "consentimiento_marketing": true, "fecha_consentimiento": "2027-01-20T14:00:00.000Z" }` y ningún `POST` a
    `/rest/v1/leads`; Hugo sigue `calificacion = no_es_momento`, `correo_secuencia = s3` y `paso_embudo` igual que antes;
  - P(01-21) le hace un `PATCH` con cuerpo exacto `{ "correo_estado": "activo" }` y no crea ninguna salida suya;
  - sus códigos nuevos en la fase son exactamente `["s3-e7", "s3-e8", "s3-e9"]`, con fechas 2027-01-22, 02-08 y 02-23,
    y solo la carga de `s3-e9` contiene `https://sitio-prueba.cl/agendar?t=`;
  - ningún código de Hugo empieza con `boletin-` ni `s4-`.

  · **Integración:** estados (une RF-66 · C5 con RF-65 · C8, C9 y C10: la fecha que guarda el pie es la que reactiva S3)
  · **Respuesta:** issue.md §Respuestas RF-66 · P3 (solo la casilla con su fecha; conserva su segmento y recibe lo de
  su segmento, no el boletín)
  · **Verifica:** `src/lib/integracion-campana-c.test.ts` › «INT-1 · C8 · quien ya está en S3 y se suscribe desde el pie sigue en S3»
- **C9** · Dado el calendario de la fase 1 · Cuando corre completo · Entonces:
  - I0 responde 400 y no hace ninguna llamada a `https://abcdefghijklmnopqrst.supabase.co`;
  - tras I0 y P(01-26), Iris sigue `baja`, `ninguna` y `consentimiento_marketing = false`, sin salidas;
  - I1 responde 202 y hace exactamente un `PATCH` a `/rest/v1/leads?id=eq.<Iris>` con cuerpo exacto
    `{ "consentimiento_marketing": true, "fecha_consentimiento": "2027-01-27T14:00:00.000Z" }`;
  - P(01-28) le hace un `PATCH` con cuerpo exacto `{ "correo_secuencia": "s3", "correo_estado": null }` y en esa misma
    pasada crea `secuencia:<Iris>:s3-e1`;
  - al final sus códigos son exactamente `["s3-e1", "s3-e2", "s3-e3"]`, con fechas 2027-01-28, 02-12 y 03-01, y sigue
    `calificacion = no_es_momento`;
  - ningún código de Iris empieza con `boletin-` ni `s4-`.

  · **Integración:** estados (une RF-66 · C3 y C5 con RN-27 · C3 y C5 y RF-65 · C1: la baja manda en el pie igual que
  en `/empezar`)
  · **Respuesta:** issue.md §Respuestas RF-66 · P1 (sin la casilla no se guarda nada) y P3 (conserva su calificación)
  · **Verifica:** `src/lib/integracion-campana-c.test.ts` › «INT-1 · C9 · quien está en baja vuelve desde el pie solo con la casilla y a su segmento»
- **C10** · Dado el estado tras C1 · Cuando se pasan por `mensajeBrevoSalida` las cinco salidas de Ana, las tres de
  Gabi y las dos de Fede · Entonces:
  - cada mensaje tiene `to[0].email` igual al email de su lead y `tags` igual a `[<su código>]`, y
    `codigoCorreoDelEvento({ tags: mensaje.tags })` devuelve ese mismo código;
  - los de Ana `s3-e1` a `s3-e4`:
    - no contienen `/agendar` en `htmlContent` ni en `textContent`;
    - contienen «Recibes esto porque pediste ideas y casos de automatización. Te das de baja en un clic abajo.»;
    - el `htmlContent` del quincenal q (q = 1 a 4) es igual al que arma `src/content/email-campana.ts` con el
      contenido número q − 1 del proceso `atencion` que elige la función de RN-27 · C10, con los mismos datos;
  - el de Ana `s3-e5`: `subject` «Ana, ¿lo vemos juntos en 30 minutos?», y su `htmlContent`, con `&amp;` cambiado por
    `&`, lleva una URL que empieza con `https://sitio-prueba.cl/agendar?t=` con `utm_source=email`, `utm_medium=s3` y
    `utm_content=s3-e5`;
  - los de Gabi y Fede:
    - `subject` «Un caso real de IA aplicada a PyMEs · enero», «… · febrero» y «… · marzo» según su mes;
    - no contienen `/agendar`, «Elegir» ni «agendar» en `htmlContent` ni en `textContent`;
    - contienen «Recibes esto porque pediste casos de automatización. Te das de baja en un clic abajo.»;
    - el `textContent` de Gabi empieza con «Hola:» y el de Fede con «Hola Fede:»;
    - el `boletin-2027-01` de Gabi y el de Fede tienen el mismo `subject`, y sus `textContent`, sin la primera línea y
      sin las URL (`https://\S+`), son iguales; lo mismo con `boletin-2027-02`;
  - los diez:
    - traen en `headers` un `List-Unsubscribe` con `https://sitio-prueba.cl/api/email/baja?t=` y
      `List-Unsubscribe-Post`;
    - ni ellos ni ninguna carga de `salidas` contienen `+56900000000`, `56900000000`, `telefono` ni `undefined`;
  - ninguna URL que recibió `fetch` en la fase 1 contiene `@` ni `%40`.

  · **Integración:** documentos (une RF-65 · C1, C3, C4 y C5, RF-66 · C14, C15 y C18, RN-27 · C6, C8, C9, C10 y C13,
  RF-97 · C8 y RF-44 `armarSalida`)
  · **Respuesta:** issue.md §Respuestas RF-66 · P4 (el boletín del pie y el de S4 salen del mismo banco, iguales para
  todos)
  · **Verifica:** `src/lib/integracion-campana-c.test.ts` › «INT-1 · C10 · S3 y el boletín salen armados para Brevo con la etiqueta que el webhook reconoce»
- **C11** · Dado el estado tras C1 · Cuando:
  1. se toma el `t` de la URL `https://sitio-prueba.cl/agendar?t=…` de Mensaje(Ana, `s3-e5`) y se llama a
     `leadDelToken(<t>, …)` con el secreto y el Supabase del modelo;
  2. a las 2027-03-05T16:00Z se hace `POST` a la URL de `List-Unsubscribe` de ese mismo mensaje;
  3. a las 2027-03-05T16:30Z se hace `POST` a la URL de `List-Unsubscribe` de Mensaje(Gabi, `boletin-2027-03`);
  4. corren P(d) del 2027-03-08 al 2027-03-12.

  · Entonces:
  - (1) devuelve `{ ok: true, nombre: "Ana Prueba", email: "ana@ejemplo.cl", oferta: "diagnostico" }`;
  - (2) responde 200, Ana queda `correo_estado = baja` y `consentimiento_marketing = false`, y `correo_eventos` tiene la
    fila exacta `{ lead_id: <Ana>, codigo: "s3", tipo: "baja" }`;
  - (3) responde 200, Gabi queda `correo_estado = baja` y `consentimiento_marketing = false`, y `correo_eventos` tiene
    la fila exacta `{ lead_id: <el id de Gabi>, codigo: "s4", tipo: "baja" }`;
  - tras (4), Ana tiene los mismos cinco códigos de C1 y Gabi los mismos tres de C6, y las dos quedan
    `correo_secuencia = ninguna`;
  - ninguna URL de los mensajes de Ana y de Gabi (sin el valor de `t=`) contiene `@`, `%40`, «Ana» ni «gabi».

  · **Integración:** navegación (une RF-65 · C3 con RN-27 · C8, RF-38 y `/agendar`; RF-97 · C11 con RN-27 · C1 y RF-66
  · C18: el salto es del correo a `/agendar` y del correo a la baja)
  · **Verifica:** `src/lib/integracion-campana-c.test.ts` › «INT-1 · C11 · el botón de la invitación lleva a la agenda y la baja del correo saca de S3 y de S4»
- **C12** · Dado el estado tras C1 (cada `t` sale de los mensajes de Ana) · Cuando se llaman:
  - (a) `POST /api/email/brevo` con un `unsubscribed` de Ana y `Authorization: Bearer otro-token`;
  - (b) `POST /api/email/baja?t=<el t de agendar de s3-e5>`;
  - (c) `leadDelToken(<el t de List-Unsubscribe de s3-e4>, …)`;
  - (d) `POST /api/salidas/pendientes` con `X-Iapro-Firma` calculada con otra clave;
  - (e) `POST /api/lead` con el cuerpo de Pie(`otro@ejemplo.cl`, …) más `website: "x"`.

  · Entonces:
  - (a) responde 401;
  - (b) responde 400;
  - (c) devuelve `{ ok: false }`;
  - (d) responde 401 sin ninguna llamada a `https://abcdefghijklmnopqrst.supabase.co`;
  - (e) responde 200 con `{ ok: true }` sin ninguna llamada a Supabase, y el modelo no tiene ninguna fila con
    `otro@ejemplo.cl`;
  - el modelo queda igual que antes de las cinco llamadas (Ana sigue `consentimiento_marketing = true` y
    `correo_estado` nulo).

  · **Integración:** permisos (une RF-36, RN-13, RF-37, RF-38, la firma de RF-44 y el campo trampa de RF-12 con los
  enlaces de RF-65 · C3 y C4 y el alta de RF-66 · C1; la interfaz no tiene sesión ni roles, ver §6 S1)
  · **Verifica:** `src/lib/integracion-campana-c.test.ts` › «INT-1 · C12 · cada token, cada firma y el campo trampa abren solo su puerta»
- **C13** · Dado el modelo recién sembrado y el `fetch` hacia Supabase respondiendo 500 a todo · Cuando:
  1. corre P(2027-01-04);
  2. vuelve Supabase y corre P a las 2027-01-04T13:10Z;
  3. Supabase responde 503 y llega A1;
  4. vuelve Supabase y llega A1 otra vez;
  5. Supabase responde 500 y llega Pie(`hana@ejemplo.cl`, 2027-01-04T15:30Z).

  · Entonces:
  - (1) responde 502 sin crear ninguna salida `secuencia:%` ni escribir `correo_eventos`;
  - tras (2), Ana tiene exactamente una salida, con clave `secuencia:<Ana>:s3-e1`, y Fede exactamente una, con clave
    `secuencia:<Fede>:boletin-2027-01`;
  - (3) responde 502 y Carla sigue `consentimiento_marketing = true`;
  - (4) responde 200 y Carla queda `baja` con `consentimiento_marketing = false`;
  - (5) responde 202 con `{ ok: true, guardadoEnSupabase: false }`, no hay ningún `POST` a `/rest/v1/leads`, el modelo
    no tiene ninguna fila con `hana@ejemplo.cl` y `console.error` recibe una línea JSON con
    `evento: "lead_supabase_fallido"`;
  - ninguna línea que recibieron `console.log` ni `console.error` en (1) a (5) contiene «Ana Prueba», `+56900000000`
    ni el valor de los tres secretos, ni un email de lead salvo la línea `lead_supabase_fallido` y la de
    `lead_sin_hubspot` de (5), que son el respaldo del lead (RF-17).

  · **Integración:** estados (camino de error: RN-16, RF-17 y RO-06; une RF-65 · C13 y C14, RF-66 · C6 y C23 con
  RF-97 · C10)
  · **Verifica:** `src/lib/integracion-campana-c.test.ts` › «INT-1 · C13 · con Supabase caído no se marca, no se duplica y nadie se queda esperando»
- **C14** · Dado `src/lib/integracion-campana.test.ts` y `src/lib/integracion-asistencia.test.ts` con los bloques 1 a 4
  construidos · Cuando corren · Entonces:
  - pasan los dos;
  - en «INT-1 · C2» de `integracion-campana.test.ts`, las salidas `correo` de Carla, Hugo y Olga solo tienen códigos
    `s3-e<n>`, las de Dani solo `boletin-<aaaa-mm>`, y Eva sigue sin ninguna;
  - en su «INT-1 · C5», los códigos que no son `s3-e<n>` ni `boletin-<aaaa-mm>` siguen siendo exactamente `s1(1)`,
    `s1(4)` y `s1(3)` para Ana, Beto e Iván, y `[]` para Carla, Dani, Eva, Felipe, Hugo y Olga; todos los de Dani
    cumplen `/^boletin-\d{4}-\d{2}$/`, sin dos del mismo mes;
  - en su «INT-1 · C6», Carla recibe exactamente `se-e1`, `se-e2` y `se-e3` y termina `correo_secuencia = s3`;
  - los `s3-e<n>` de cada lead tienen `n` correlativo desde 1, y entre dos correos de un mismo lead hay 2 días o más
    (RN-25);
  - en la salida de `git diff origin/dev...HEAD -- src/lib/integracion-campana.test.ts src/lib/integracion-asistencia.test.ts ':(exclude).fabrica'`,
    ninguna línea que empieza con `-` contiene `it(`: ningún caso se borra ni se renombra.

  · **Integración:** estados (une RF-65 · C16 y RF-66 · C25 con el INT-1 de #151 y el de #152)
  · **Verifica:** `pnpm vitest run src/lib/integracion-campana.test.ts src/lib/integracion-asistencia.test.ts` en verde
  y ese `git diff`
- **C15** · Dado la rama con los bloques de la tanda · Cuando corren, después de
  `test -d node_modules || pnpm install --frozen-lockfile`, estos dos comandos:
  - `pnpm vitest run src/lib/integracion-campana-c.test.ts src/lib/integracion-campana.test.ts src/lib/integracion-asistencia.test.ts src/lib/correos src/content/email-campana.test.ts src/content/email-s1.test.ts src/lib/email src/lib/salidas.test.ts src/lib/salidas-rutas.test.ts src/lib/salidas-n8n.test.ts src/lib/n8n-sin-negocio.test.ts src/lib/lead.test.ts src/lib/supabase.test.ts src/lib/registroLead.test.ts src/lib/hubspot.test.ts src/lib/boletin.test.ts src/lib/sitio.test.ts src/lib/integracion-cerebro.test.ts src/lib/integracion-escritura.test.ts src/lib/integracion-seguimiento.test.ts src/lib/integracion-conversion.test.ts src/lib/integracion-redes.test.ts`
  - `git diff --name-only origin/dev...HEAD -- 'n8n' 'supabase/migrations' 'content/legal' 'docs/_md' 'docs/decisiones-equipo.md' 'src/lib/salidas.ts' 'src/app/api' 'src/app/agendar' 'src/lib/proveedores' 'src/lib/correos/frecuencia.ts' 'src/lib/correos/asistencia.ts' 'src/lib/embudo.ts' 'src/lib/enviarLead.ts' 'src/content/landing.ts' 'src/content/email-s1.ts' 'src/content/email-escritura.ts' 'src/lib/integracion-cerebro.test.ts' 'src/lib/integracion-escritura.test.ts' 'src/lib/integracion-seguimiento.test.ts' 'src/lib/integracion-conversion.test.ts' 'src/lib/integracion-redes.test.ts' ':(exclude).fabrica'`

  · Entonces:
  - el primero termina sin ningún `failed`;
  - el segundo no imprime nada: no cambian n8n, las migraciones, los legales, la Spec, las decisiones del equipo, la
    cola, las rutas (`POST /api/lead` incluida), la agenda, los adaptadores, RN-25, la asistencia, el embudo y su envío,
    los textos de `/empezar`, de S1 y de SE, ni las integraciones de las tandas anteriores.

  · **Verifica:** los dos comandos exactos de arriba. Son comandos y no tests porque miden la suite y el diff de la rama.

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** esta spec solo agrega un test en memoria y, si hace falta, ajusta dos tests de
  integración. Nunca habla con el proyecto `embudo-iapro`, con el portal de HubSpot, con el n8n **iapro** ·
  **PRODUCCIÓN** ni con Brevo. Lo irreversible lo traen los bloques, y en producción se ve así:
  - cada salida `secuencia` de S3 y cada boletín es un correo real a una persona;
  - cada alta del pie escribe en `leads` (fila nueva, o la casilla y su fecha de un lead que ya existe) y en HubSpot, y
    los triggers `leads_crm_alta` y `leads_crm_cambio` encolan la copia al CRM;
  - cada baja, queja o rebote escribe en `leads`, y un rebote de S2 a S4 saca a quien sigue en ese segmento sin estado
    de salida (RF-97 · C4).

  Lo que este test protege: que un alta del pie no pise la calificación de nadie (C8, C9), que sin la casilla no se
  guarde nada (C9), que la baja y la queja apaguen todo (C4, C7, C11) y que una falla no duplique ni marque (C13).
- **Nivel esperado:**
  - **bajo** por el script para los archivos de esta spec (solo tests de `src/lib/`);
  - la tanda sube por los bloques: `src/lib/lead.ts` (medio por `riesgo.reglas_proyecto`), `src/lib/supabase.ts` y
    `src/lib/registroLead.ts` (medio, skill `plataforma-datos`) y `src/lib/hubspot.ts` si el bloque 3 lo toca (sube por
    `herramientas[]`);
  - por juicio, **alto**: el plan `docs/campana-marketing/02-plan-construccion-tandas.md` §1 la fija «riesgo alto
    siempre» (correo saliente y privacidad que el gate no verifica), y la skill `plataforma-automatizacion`
    («revisor-riesgo») pide al menos medio porque cambia lo que la cola manda y a quién saca un evento de Brevo;
  - lo subiría tocar `supabase/migrations/**`, `n8n/**`, `src/lib/salidas.ts`, `src/app/api/**`, `content/legal/` o
    `docs/_md/**` (C15 lo vigila).
- **Pasos fuera del PR:**
  1. La migración `20261230120000_campana_segmentos.sql` se aplica en producción en la última tanda. Sin ella, S3 y S4
     dejan su línea de log y no mandan nada (RF-65 · C13, RF-66 · C23).
  2. Sergio confirma los casos del banco. Mientras tanto, todo quincenal y todo boletín salen con el bloque genérico
     (RN-27 · P1).
  3. Al cerrar la tanda, una sesión local cambia en la Spec la columna «Estado» de RF-65, RF-66, RF-97 y RN-27 (§2.7)
     y corre `pnpm spec:mapa`.
- **Comandos de C14 y C15:** esta sesión no tiene terminal y no los pudo correr. Tienen la misma forma que el C13 de
  `.fabrica/tareas/152/01-spec-INT-1.md`, que el auditor de #152 corrió. Las rutas se comprobaron con Glob; las de
  `src/lib/boletin.test.ts` y `src/lib/boletin.ts` las crea el bloque 3 (`01-spec-RF-66.md` §4).
- **S1 · `permisos` sin roles:** la interfaz no tiene sesión ni roles (skill `stack-app` §Pantalla y servidor). La
  clase se verifica con lo que protege cada puerta: el Bearer de Brevo, los tokens de agendar y de baja, que no se
  cruzan, la firma HMAC de la cola y el campo trampa del alta (C12). Es el mismo criterio de
  `.fabrica/tareas/152/01-spec-INT-1.md` S1.
- **S2 · Fechas:** todas las pasadas son a las 10:00 de Chile, del 4 de enero al 12 de marzo de 2027. No hay feriados
  en ese tramo, y el cambio de hora de abril queda fuera. El 6 y el 27 de febrero de 2027 son sábado: por eso el
  `s3-e8` de Hugo cae el lunes 8 y el `s3-e3` de Iris el lunes 1 de marzo. Si el calendario de feriados de RN-11 marcara
  otro día, la pasada hábil siguiente hace lo mismo, y las fechas de C1, C3, C4, C6 a C9 se corren lo mismo.
- **S3 · El contenido q − 1:** RF-65 numera el contenido desde 1 y RN-27 · C10 elige el contenido `n` desde 0: el
  quincenal q usa el `n` = q − 1 de RN-27 (RF-65 §3 SÍ). C10 lo compara con lo que arma `email-campana.ts` y no con un
  texto fijo, así que sigue valiendo cuando Sergio confirme casos.
- **S4 · El modelo en memoria no es la base:** filtros, incrustados, funciones y `on_conflict` se simulan como en
  `integracion-asistencia.test.ts`. Si el modelo y la migración se separan, manda la migración: por eso las columnas de
  los triggers se leen del archivo.
- **S5 · Orden de los bloques:** si un bloque quedó PARCIAL, el criterio que lo une falla y lo dice. No se arregla aquí
  (§3 NO), salvo el ajuste de C14 en los dos tests de integración, con su regla.
- **S6 · El primer boletín:** Fede lo recibe en la primera pasada de enero y Gabi en la primera pasada hábil después de
  su alta, ese mismo mes (RF-66 §6 S7). Si el bloque 3 cambiara ese supuesto, las fechas de C6 y C7 cambian con él.

## 7. Preguntas abiertas
- P1 · Quien vuelve a marcar la casilla y deja el formulario de `/empezar` en la primera pantalla queda con
  `calificacion = pendiente` (`leadDelContacto`, `src/lib/embudo.ts:102`). Lo mismo le pasa a un lead `pendiente` que se
  suscribe desde el pie y conserva su calificación (Respuesta RF-66 · P3). En los dos casos RN-24 no le da segmento
  (`segmentos.ts:143`) y no recibe nada, ni S3 ni el boletín. C4 recorre el formulario completo y C9 usa un lead con
  calificación. ¿Basta así? · **Bloquea:** no · **Se resuelve con:** Spec RN-27, RN-24 y la Respuesta RF-66 · P3; es la
  misma pregunta que `01-spec-RF-66.md` §7 P3.

## 8. Fuera de la Spec
- Poner al día la skill `plataforma-automatizacion` (su tabla de la cola no nombra S3 ni el boletín) y la fila
  «Pausados de S3» del diseño §7. `.claude/` y el diseño están fuera del alcance de la fábrica.
- Confirmar el email del alta del pie antes de suscribir (doble opt-in): la Spec no lo pide (`01-spec-RF-66.md` §8).

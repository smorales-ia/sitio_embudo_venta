# Spec · bloque 2/5 · S3: cadencia, casos, invitación y pausa a 90 días (tarea 153)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-65 · C1». -->

- **Bloque:** 2/5 · **RF:** RF-65 · **Base:** no

---

<!-- 01-spec-RF-65.md -->
# Spec · tarea 153 · RF-65 · Segmento S3: un correo cada 15 días, la invitación cada 2 meses y la pausa a los 90 días

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #153 (tanda C, bloque 2 de 5)
- **Reescrita con las respuestas del issue** (DF-047). Las «Respuestas» del issue son de RF-66 (P1 a P4). Dos de ellas
  cambian esta spec: RF-66 · P4 (el banco que rota S3 tiene una rotación general para quien no tiene proceso) y RF-66 · P3
  (quien ya está en S3 y se suscribe desde el pie conserva su segmento). Además, `src/lib/integracion-campana.test.ts` e
  `integracion-asistencia.test.ts` entran a la §4 (INT-1 · P2 de la fase de specs).

## 1. Objetivo
Quien está en el segmento `s3` del Diagnóstico («todavía no es el momento», o terminó S1 o S2 sin agendar) recibe por
la cola de salida un correo cada 15 días con un caso y una idea de su proceso. A quien no tiene proceso le toca la
rotación general. Cada 2 meses recibe además la invitación al diagnóstico, con el enlace de `/agendar`. Si pasa 90 días
sin ningún clic válido, la app lo pausa sola y no le vuelve a escribir hasta que haga clic o vuelva a dejar su casilla
de marketing. Lo decide la app leyendo Supabase; n8n solo transporta.

## 2. Contexto (fuentes)
- **Spec RF-65** (§2.7): un correo cada 15 días, la invitación cada 2 meses con `/agendar`, la pausa
  (`correo_estado = pausado`) a los 90 días corridos sin clic válido, y la vuelta por clic o por el formulario. La Spec
  fija dónde se verifica: `src/lib/correos/secuencia-diagnostico.test.ts`, con los casos «S3 cada 15 días», «la
  invitación cada 2 meses», «se pausa a los 90 días sin clic» y «un clic la reactiva», todos con reloj simulado.
- **Spec §2.7** (intro): el mismo motor de RF-53; estado en Supabase (RN-15); sale por la cola `salidas` (RF-44) con
  `embudo-salidas`; sin propiedad nueva de HubSpot ni workflow nuevo de n8n.
- **Spec RN-24** (§2.7): quién está en `s3` (lo decide `src/lib/correos/segmentos.ts`, de #151). El lead viejo que
  califica «entra por el correo quincenal, nunca por la invitación». `s4` es de quien tiene `no_es_para_ti` o se
  suscribió al boletín.
- **Spec RN-25** (§2.7): un correo de marketing cada 2 días por persona, sumando todos los segmentos. RN-11 (horario
  hábil, §2.6) sigue valiendo. **Spec RN-26**: la ventana entre la reserva y el fin de la cita es de los recordatorios.
- **Spec RN-12** (§2.6): qué es un clic válido. Lo filtra la medición antes de escribir `leads.correo_ultimo_clic`.
- **Spec RN-13** (§2.6): enlaces con token `<id>.<firma>`, sin email ni nombre en la URL.
- **Spec RN-27** (§2.7): con `correo_estado = baja` nadie vuelve a un segmento; el celular nunca va a Brevo.
- **Spec RF-97** (§2.7): la medición reconoce las etiquetas `s3-e<n>`. La construye el bloque 4 de esta tanda.
- **Spec §2.7.1**: los textos viven en `src/content/email-campana.ts`, literales del diseño §6. Cada enlace lleva
  `utm_source=email`, `utm_medium=<segmento>` y `utm_content=<código del correo>`. Un caso real solo va con
  `confirmado: true`.
- **Respuestas del issue** (`issue.md` §Respuestas):
  - **RF-66 · P4**: «del mismo banco que rota S3, en el mismo orden para todos. Quien se suscribe desde el pie no tiene
    proceso, así que le toca la rotación general». El banco de S3 tiene entonces una rotación general para quien no
    tiene proceso, y el boletín usa ese mismo banco (C6).
  - **RF-66 · P3**: «solo se guarda la casilla de marketing con su fecha. Conserva su calificación y su segmento, y
    recibe lo de su segmento, no el boletín». Quien está en `s3` y se suscribe desde el pie sigue en S3 (C10).
- **Diseño** `docs/campana-marketing/01-diseno-construccion.md`:
  - §3: tabla de segmentos y transiciones `s3 → pausado` y `pausado → s3` con `correo_estado = activo`;
  - §4: `leads.correo_pausado_en`;
  - §6.4: el quincenal. Es una plantilla que recorre los contenidos sin repetir y vuelve a empezar, **sin botón de
    agenda**;
  - §6.5: la invitación y su asunto literal;
  - §10: el correo 7 de S1 y el primero de S3 pueden caer el mismo día, y lo ordena RN-25.
- **Cuerpo del issue** («Notas»):
  - «S3 no es una lista de correos distintos: es una plantilla que rota los casos e ideas … según
    iapro_proceso_principal, sin repetir, y vuelve a empezar al terminar»;
  - «Los correos quincenales de S3 NO llevan botón de agenda: el cierre va solo en s3-invita, cada 2 meses»;
  - «Todo con fetch y reloj simulados».
- **Spec hermana del bloque 1** (`.fabrica/tareas/153/01-spec-RN-27.md`): su SÍ trae los textos de S3, el catálogo por
  proceso con `confirmado` y la elección del contenido `n` (base 0) entre los confirmados, volviendo a empezar al
  terminar (C10 de RN-27). Su NO deja a este bloque la cadencia, el número de contenido de cada lead, los códigos y los
  enlaces con UTM («→ #153 bloque 2 · Spec RF-65 y §2.7.1»): están en el SÍ de abajo.
- **Spec hermana de integración** (`.fabrica/tareas/153/01-spec-INT-1.md` §2 y P2): mide que el envío real de S3 vuelve
  falsas unas aserciones de `src/lib/integracion-campana.test.ts`. Si este bloque no las ajusta, su gate queda en rojo
  sin que su constructor pueda tocar el archivo (CE1). Es lo que dejó PARCIAL al bloque 3 de #152
  (`.fabrica/tareas/152/tanda.md`).
- **Código medido (FA-48, 31-dic-2026):**
  - S3 no existe todavía: `pasadaSecuenciaDiagnostico` (`src/lib/correos/secuencia-diagnostico.ts:652-665`) corre solo
    `pasadaS1` y `pasadaS2`, y ningún archivo de `src/lib/correos/` arma un `s3-e<n>`.
  - Ya existen y se reutilizan: `entregarCorreo` (líneas 491-541, que encola y solo después marca, según RO-06),
    `armarSalidaCorreo` (líneas 400-433, con la baja, las cabeceras y `enlaceAgenda`) y `procesoDe` (línea 374, que
    devuelve `undefined` si el valor no es uno de `PROCESOS`).
  - `src/content/email-campana.ts` todavía no tiene textos de S3: los deja el bloque 1.
  - `manejarPendientesSalidas` (`src/lib/salidas.ts`) corre la pasada de segmentos antes de la del Diagnóstico.
  - `fecha_consentimiento` solo la escribe `toLeadRow` (`src/lib/supabase.ts:39`, FA-51).
- **Migración** `supabase/migrations/20261230120000_campana_segmentos.sql` (de #151): crea `correo_pausado_en`. En
  producción se aplica en la última tanda (plan `docs/campana-marketing/02-plan-construccion-tandas.md` §1).
- **RO-06** (`docs/brain/reglas/salidas.md`): encolar y, solo si quedó encolada, marcar. **RO-03**
  (`docs/brain/reglas/tests.md`): prueba «tal cual» de los textos.
- Mapa de la Spec: RF-65, RN-24, RN-25, RN-27 y RF-97 sin ⚠. Sin adjuntos.

## 3. Alcance
**SÍ**
- **La pasada de S3** corre dentro de `pasadaSecuenciaDiagnostico`, después de S1 y S2, con la misma compuerta de
  `importacionS1Hecha` y de horario hábil. Lee los leads con `correo_secuencia = s3` y sus envíos de S3
  (`correo_eventos`, `tipo = enviado`, código `s3-e<k>`), decide y encola. Su tope es propio: 50 correos por pasada.
- **Quién recibe S3:** `correo_secuencia = s3`, `consentimiento_marketing = true` y `correo_estado` nulo, `terminado`,
  `agendo` o `activo`. Quedan fuera:
  - `pausado`, salvo la reactivación de abajo;
  - `baja`, `rebote`, `queja` y `convertido`;
  - quien tiene una cita `agendada` con inicio futuro o sin inicio;
  - quien está en `s4` (recibe el boletín de RF-66, no S3).
- **La cadencia:** el primer correo de S3 sale apenas el lead está en `s3`, si RN-25 y RN-11 lo permiten. Cada
  siguiente sale a los 15 días corridos o más desde el último correo de S3 enviado.
- **El número de cada correo:** `n` = el mayor `k` de los `s3-e<k>` ya enviados + 1; sin ninguno, 1. La etiqueta, el
  código en `correo_eventos` y el `utm_content` son `s3-e<n>`. La clave de la salida es `secuencia:<id del lead>:s3-e<n>`.
- **La invitación:** el correo `n` = 5, 9, 13… (n ≥ 5 y n − 1 múltiplo de 4) es la invitación de §6.5, con el enlace a
  `/agendar` firmado (RN-13) y los UTM del segmento. Los demás son el quincenal de §6.4, sin enlace a `/agendar`.
- **La rotación del quincenal:**
  - los quincenales se numeran aparte, saltando las invitaciones: q = n − ⌊(n − 1) / 4⌋;
  - el quincenal q usa el contenido número q − 1 (base 0) que da la elección del bloque 1 para el proceso del lead.
    Esa elección salta los no confirmados, no repite hasta acabar la lista y vuelve a empezar;
  - un lead sin `proceso_principal`, o con un valor que no está en `PROCESOS`, recibe el contenido q − 1 de la
    **rotación general** del mismo banco: la elección del bloque 1 sin proceso, la misma que usa el boletín de RF-66.
- **Lo que queda al encolar:** `leads.correo_ultimo_envio = ahora` (ninguna otra columna de `leads`) y una fila
  `enviado` en `correo_eventos` con el código. Si encolar falla, no se marca nada (RO-06).
- **La pausa:** se cumple con al menos un correo de S3 enviado y 90 días corridos o más desde la fecha más reciente
  entre `correo_ultimo_clic`, `fecha_consentimiento` y el primer correo de S3 enviado. Entonces va un `PATCH` con
  `correo_estado = pausado` y `correo_pausado_en = ahora`, y en esa pasada no sale correo.
- **La reactivación:** un lead `pausado` cuyo `correo_ultimo_clic` o `fecha_consentimiento` es posterior a
  `correo_pausado_en` vuelve a `correo_estado = activo`. `fecha_consentimiento` cuenta igual si la escribió el formulario
  del embudo o el alta del pie de RF-66, que a quien ya está en `s3` solo le guarda la casilla con su fecha y le deja el
  segmento. En esa pasada no sale correo; en las siguientes sigue la cadencia con `n` correlativo.
- **Sin la columna de la migración** (error `42703`), la parte de S3 deja su línea en los logs y no hace nada. S1 y S2
  siguen.
- **El armado** del quincenal y de la invitación usa lo que deja el bloque 1 en `src/content/email-campana.ts`. Solo
  si al construir este bloque falta algo de eso, este bloque lo agrega ahí con su prueba «tal cual» (RO-03), sin rehacer
  lo que ya esté. Eso vale para la invitación (§6.5), el quincenal (§6.4), la elección del contenido por número o la
  rotación general sin proceso.
- **Las integraciones anteriores que S3 vuelve falsas:** se ajustan solo donde el envío real de S3 contradice una
  aserción de `src/lib/integracion-campana.test.ts` (INT-1 de #151) o de `src/lib/integracion-asistencia.test.ts`
  (INT-1 de #152).
  - En los leads que llegan a `s3`, los códigos `s3-e<n>` se miden aparte, sin borrar lo que esas aserciones dicen de
    los demás códigos.
  - En el C6 de `integracion-campana.test.ts`, la primera pasada de SE de Carla, o la fecha final de su `cadaDia`, se
    corre lo justo para cumplir RN-25. Carla sigue recibiendo `se-e1`, `se-e2` y `se-e3` y vuelve a `s3`.
  - Ningún `it(` se borra ni cambia de nombre.

**NO**
- Los textos de S3, S4 y el boletín, el catálogo de casos e ideas por proceso con su `confirmado`, la rotación general
  y el bloque genérico (→ #153 bloque 1 · Spec RN-27 y §2.7.1; en el SÍ de `.fabrica/tareas/153/01-spec-RN-27.md` §3),
  salvo el caso «solo si falta» del SÍ.
- La baja de RN-27 y la vuelta desde `baja` al marcar la casilla otra vez (→ #153 bloque 1 · Spec RN-27 §2.7; en el SÍ
  de `01-spec-RN-27.md` §3).
- S4, el boletín mensual, el formulario del pie y su alta por `POST /api/lead`, incluido qué guarda cuando el email ya
  es un lead (→ #153 bloque 3 · Spec RF-66 §2.7; en el SÍ de `.fabrica/tareas/153/01-spec-RF-66.md` §3, que se rehace
  con las Respuestas RF-66 · P1 a P4). Esta RF solo **lee** `fecha_consentimiento`.
- Reconocer `s3-e<n>` en `POST /api/email/brevo` y escribir el clic, la baja o la queja de un correo de S3 (→ #153
  bloque 4 · Spec RF-97 §2.7; en el SÍ de `.fabrica/tareas/153/01-spec-RF-97.md` §3). Esta RF solo **lee**
  `correo_ultimo_clic`.
- Cambiar quién entra o sale de `s3`: `src/lib/correos/segmentos.ts`, RF-62 y RN-24 de #151.
- Cambiar la cola (`src/lib/salidas.ts`), las rutas, n8n o la migración.
- El decaimiento del interés (RN-12) para los leads de `s3`, `correo_paso` y `correo_agendo_desde`: S3 no los escribe.
- Cambiar S1, S2 o SE; cambiar la Spec, el mapa o el diseño.
- Crear propiedades en HubSpot o tocar `content/legal/`.
- Cambiar las demás integraciones (`integracion-cerebro`, `-escritura`, `-seguimiento`, `-conversion`, `-redes`) o una
  línea de las dos de §4 fuera de la regla del SÍ.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/correos/secuencia-diagnostico.ts` | modificar | lectura de `s3`, decisión pura (cadencia, número, invitación, rotación, pausa, reactivación), armado con UTM y pasada S3 reutilizando `armarSalidaCorreo` y `entregarCorreo` |
| `src/lib/correos/secuencia-diagnostico.test.ts` | modificar | `describe("RF-65 · …")` con C1 a C15, con `fetch`, reloj y logger simulados |
| `src/lib/correos/motor.ts` | modificar | solo si una regla común (por ejemplo «cita agendada futura») se mueve aquí para no duplicarla |
| `src/content/email-campana.ts` | modificar | solo si falta lo del bloque 1 que nombra el SÍ («El armado») |
| `src/content/email-campana.test.ts` | modificar | solo junto con la fila de arriba: la prueba «tal cual» de lo agregado |
| `src/lib/integracion-campana.test.ts` | modificar | solo las aserciones que el envío real de S3 vuelve falsas (SÍ, último punto; C16) |
| `src/lib/integracion-asistencia.test.ts` | modificar | ídem, si alguna aserción de sus leads que pasan a `s3` queda falsa (C16) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 153`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica.

**Del cambio.** Datos comunes (inventados):
- `ahora` = `2027-01-12T13:00:00Z` (martes 10:00 en Chile); importación de S1 hecha; sitio `https://sitio-prueba.cl`.
- Lead «L»: `id: "lead-s3"`, `email: "ana@ejemplo.cl"`, `nombre: "Ana Prueba"`, `empresa: "Empresa Prueba"`,
  `telefono: "+56900000000"`, `proceso_principal: "atencion"`, `correo_secuencia: "s3"`, `correo_estado: null`,
  `consentimiento_marketing: true`, `fecha_consentimiento: "2026-09-01T13:00:00Z"`, `correo_ultimo_clic: null`, sin
  citas.
- «La pasada» = `pasadaSecuenciaDiagnostico` con `fetch` simulado (sin red), reloj fijo, logger simulado y un secreto de
  prueba.

- **C1** · Dado L sin ningún `s3-e<k>` enviado y `correo_ultimo_envio` = `2027-01-09T13:00:00Z` · Cuando corre la
  pasada · Entonces hay, en este orden:
  1. un `POST` a `salidas` con `destino: "correo"`, `tipo: "secuencia"`, `clave: "secuencia:lead-s3:s3-e1"` y
     `carga.etiqueta: "s3-e1"`;
  2. un `PATCH` a `leads?id=eq.lead-s3` con cuerpo exactamente `{ correo_ultimo_envio: "2027-01-12T13:00:00.000Z" }`;
  3. un `POST` a `correo_eventos` con `{ lead_id: "lead-s3", codigo: "s3-e1", tipo: "enviado", en:
     "2027-01-12T13:00:00.000Z" }`.

  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C1 · S3 cada 15 días: el primero sale al entrar»
- **C2** · Dado L con `s3-e1` enviado (y `correo_ultimo_envio`) en `2026-12-29T13:00:00Z`, 14 días antes · Cuando corre
  la pasada · Entonces no hay `POST` a `salidas`; y con lo mismo en `2026-12-28T13:00:00Z`, 15 días antes, hay uno con
  clave `secuencia:lead-s3:s3-e2` y etiqueta `s3-e2`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C2 · S3 cada 15 días: ni un día antes»
- **C3** · Dado L con `s3-e1` a `s3-e4` enviados, el último (y `correo_ultimo_envio`) en `2026-12-28T13:00:00Z` · Cuando
  corre la pasada · Entonces encola `s3-e5`, y en esa salida:
  - `carga.html` contiene `https://sitio-prueba.cl/agendar?t=` y
    `utm_source=email&amp;utm_medium=s3&amp;utm_content=s3-e5`;
  - `carga.asunto` es «Ana, ¿lo vemos juntos en 30 minutos?», y con `nombre` nulo es «¿Lo vemos juntos en 30 minutos?».

  Con `s3-e1` a `s3-e8` enviados, `s3-e9` también es la invitación.
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C3 · la invitación cada 2 meses»
- **C4** · Dado L con 0, 1, 2, 3 o 5 correos de S3 enviados (le toca `s3-e1`, `s3-e2`, `s3-e3`, `s3-e4` o `s3-e6`) ·
  Cuando corre la pasada · Entonces:
  - ni `carga.html` ni `carga.texto` contienen `/agendar`;
  - la carga trae el enlace `https://sitio-prueba.cl/email/baja?t=`;
  - la carga trae las cabeceras `List-Unsubscribe` (con `/api/email/baja?t=`) y
    `List-Unsubscribe-Post: List-Unsubscribe=One-Click`.

  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C4 · el quincenal no lleva botón de agenda»
- **C5** · Dado L con proceso `atencion` y un catálogo de prueba inyectado (por `vi.mock` de `@/content/email-campana`
  que conserva el armado real, o por una dependencia opcional de la pasada) con `atencion` = [A1, A2, A3] confirmados ·
  Cuando le tocan, una pasada tras otra, los correos n = 1 … 7 (n = 5 es la invitación) · Entonces el `carga.html` de
  cada quincenal es igual al que arma `email-campana.ts` con el contenido q − 1 de `atencion` y los mismos datos. Para
  n = 1, 2, 3, 4, 6 y 7 eso da q = 1, 2, 3, 4, 5 y 6, y los contenidos A1, A2, A3, A1, A2 y A3: los tres primeros son
  distintos y el cuarto repite el primero
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C5 · rota los contenidos del proceso sin repetir»
- **C6** · Dado L con `proceso_principal: null` (y en otro caso `"desconocido"`), el mismo catálogo de C5 y `s3-e1` ya
  enviado hace 15 días · Cuando corre la pasada · Entonces encola `s3-e2`, y su `carga.html` es igual al que arma
  `email-campana.ts` sin proceso con el contenido número 1 (base 0) de la rotación general, que es la elección del
  bloque 1 sin proceso; no es el de `atencion` ni el de otro proceso · **Respuesta:** issue.md §Respuestas RF-66 · P4
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C6 · sin proceso le toca la rotación general»
- **C7** · Dado L con `s3-e1` enviado en `2026-10-13T13:00:00Z` (91 días), `s3-e6` en `2026-12-28T13:00:00Z` y
  `correo_ultimo_clic: null` · Cuando corre la pasada · Entonces:
  - hay un `PATCH` a `leads` con filtro `id=eq.lead-s3` y `correo_secuencia=eq.s3` y cuerpo
    `{ correo_estado: "pausado", correo_pausado_en: "2027-01-12T13:00:00.000Z" }`, y no hay `POST` a `salidas`;
  - con `correo_ultimo_clic: "2026-10-15T13:00:00Z"` (89 días) no hay ese `PATCH` y sí encola `s3-e7`;
  - sin ningún `s3-e<k>` enviado no se pausa, aunque `fecha_consentimiento` tenga más de 90 días.

  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C7 · se pausa a los 90 días sin clic»
- **C8** · Dado L con `correo_estado: "pausado"`, `correo_pausado_en: "2027-01-02T13:00:00Z"`,
  `correo_ultimo_clic: "2026-12-20T13:00:00Z"` y `s3-e1` a `s3-e6` enviados hace más de 15 días · Cuando corre la pasada
  · Entonces no hay `POST` a `salidas` ni `PATCH` a `leads`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C8 · pausado no recibe nada»
- **C9** · Dado L como en C8 pero con `correo_ultimo_clic: "2027-01-11T13:00:00Z"` · Cuando corre la pasada · Entonces
  hay un `PATCH` a `leads?id=eq.lead-s3` (con `correo_estado=eq.pausado` en el filtro) con cuerpo
  `{ correo_estado: "activo" }`, y no hay `POST` a `salidas`. En la pasada siguiente, con la fila ya `activo` y
  `correo_ultimo_envio` de hace más de 2 días, encola `s3-e7`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C9 · un clic la reactiva»
- **C10** · Dado L como en C8 pero con `fecha_consentimiento: "2027-01-11T20:00:00Z"`: volvió a dejar la casilla de
  marketing, por el formulario del embudo o por el alta del pie, y sigue con `correo_secuencia: "s3"` y
  `calificacion: "no_es_momento"` · Cuando corre la pasada · Entonces hay el mismo `PATCH` a
  `{ correo_estado: "activo" }` de C9 y no hay `POST` a `salidas`. En la pasada siguiente encola `s3-e7` y ninguna salida
  con etiqueta que empiece con `boletin` ni `s4-` · **Respuesta:** issue.md §Respuestas RF-66 · P3
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C10 · volver a dejar la casilla la reactiva y sigue en S3»
- **C11** · Dado L con `s3-e1` enviado hace 20 días y, en cada caso, uno de estos cambios:
  - `correo_estado` `baja`, `rebote`, `queja` o `convertido`;
  - `consentimiento_marketing: false`;
  - `correo_secuencia` `s1`, `s2` o `s4`;
  - una cita `agendada` con `inicio: "2027-01-20T13:00:00Z"`.

  Cuando corre la pasada · Entonces no hay `POST` a `salidas` con etiqueta `s3-e<k>`. Con `correo_estado` `terminado`,
  `agendo` o `activo` sí encola `s3-e2`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C11 · quién recibe S3 y quién no»
- **C12** · Dado L sin correos de S3 y `correo_ultimo_envio: "2027-01-11T13:00:00Z"` (un día antes, de S1 u otra
  secuencia) · Cuando corre la pasada · Entonces no encola `s3-e1` (RN-25). Con `ahora` = `2027-01-16T13:00:00Z`
  (sábado), o con la importación de S1 sin hacer, no hay ningún `GET` de la lectura de S3
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C12 · RN-25, RN-11 y la importación también en S3»
- **C13** · Dado que la lectura de S3 responde 400 con `code: "42703"` (o 500) y S1 tiene un lead que recibe `s1-e1` ·
  Cuando corre la pasada · Entonces:
  - la pasada no lanza y S1 encola su `s1-e1`;
  - no hay `POST` a `salidas` con etiqueta `s3-e<k>`;
  - el logger recibe una línea JSON con `evento`: `secuencia_sin_migracion` con `secuencia: "s3"` para el 42703, y
    `secuencia_supabase_fallido` con `secuencia: "s3"` para el 500. La línea no trae el email ni el nombre.

  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C13 · si Supabase falla S3 no frena a nadie»
- **C14** · Dado L como en C1 y el `POST` a `salidas` respondiendo 500 en todos sus intentos · Cuando corre la pasada ·
  Entonces no hay `PATCH` a `leads` ni `POST` a `correo_eventos`. En la pasada siguiente, con la cola sana, la clave
  sigue siendo `secuencia:lead-s3:s3-e1`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C14 · un fallo al encolar no marca ni duplica»
- **C15** · Dado 51 leads como L, todos con `s3-e1` por delante · Cuando corre la pasada · Entonces:
  - hay exactamente 50 `POST` a `salidas` con etiqueta `s3-e1`;
  - en todos, las claves de `carga` son solo `destinatario`, `nombre`, `asunto`, `html`, `texto`, `cabeceras` y
    `etiqueta` (ninguna `telefono`);
  - ningún cuerpo contiene `+56900000000`;
  - ninguna URL pedida a Supabase contiene `@` ni `%40`.

  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C15 · tope de 50 y sin celular ni email en la URL»
- **C16** · Dado el bloque construido · Cuando corre `pnpm vitest run src/lib/integracion-campana.test.ts
  src/lib/integracion-asistencia.test.ts` · Entonces termina con código 0. Además,
  `git diff origin/dev...HEAD -- src/lib/integracion-campana.test.ts src/lib/integracion-asistencia.test.ts ':(exclude).fabrica' | grep -E '^-.*it\("INT-1'`
  no imprime nada: ningún caso se borró ni se renombró
  · **Verifica:** esos dos comandos. No es un test nuevo: mide que las integraciones de #151 y #152 siguen en verde con
  S3 enviando de verdad.

## 6. Riesgos y supuestos
- **Riesgo · datos y correo saliente:** la pasada escribe en `leads` (`correo_ultimo_envio`, `correo_estado`,
  `correo_pausado_en`), en `correo_eventos` y en `salidas`. Cada salida `correo` que entrega n8n es un correo real a una
  persona y no se deshace. En las pruebas todo es `fetch` simulado. En producción no corre de verdad hasta que se aplique
  la migración `20261230120000`: sin ella, C13 deja la línea de log y nada más.
- **Riesgo · un envío que no deja su fila `enviado`:** si el `POST` a `correo_eventos` falla después de encolar, la
  pasada siguiente calcula el mismo `n` y la clave repetida no encola nada. Ese lead queda sin S3 hasta que alguien mire
  el log `secuencia_sin_evento`. Es el mismo riesgo aceptado en S2 (RN-26 de #152); queda escrito.
- **Riesgo · tocar integraciones ajenas:** C16 permite cambiar aserciones de dos tests de integración de tandas
  cerradas. Lo contiene la regla del SÍ (solo lo que S3 contradice, sin borrar casos) y el grep de C16.
- **Nivel esperado:**
  - el script da **bajo**: solo `src/lib/`, `src/content/` y tests, salvo que el código pase de
    `frenos.limite_lineas_riesgo` líneas;
  - el revisor de riesgo lo sube al menos a **medio**, porque cambia lo que se encola en `salidas` (skill
    `plataforma-automatizacion`);
  - el plan de la campaña pide **alto** siempre (`docs/campana-marketing/02-plan-construccion-tandas.md` §1: correo
    saliente, privacidad y una secuencia viva que el gate no verifica);
  - lo subiría tocar `src/lib/salidas.ts` (medio), `supabase/migrations/**` o `n8n/**` (alto), y nada de eso está en §4.
- **S1 · Código `s3-e<n>`:** la Spec RF-97 dice que la medición reconoce `s3-e<n>`, y el diseño §6.4 y §6.5 usa
  `s3-c<n>` y `s3-invita`. El diseño dice en su cabecera que la Spec manda sobre él, así que el código, la etiqueta y el
  `utm_content` de S3 son `s3-e<n>`, con `n` correlativo. Con `s3-c<n>`, el bloque 4 no mediría esos correos: ni el clic
  que reactiva (C9) ni la baja que avisa Brevo. Ver P1; las Respuestas no la tocaron.
- **S2 · «Cada 2 meses» = el turno 5, 9, 13…:** con un correo cada 15 días, el quinto cae a los 60 días del primero. La
  invitación ocupa ese turno en vez de un quincenal, así la persona sigue recibiendo un correo cada 15 días (RN-25,
  diseño §10). La invitación nunca es el primer correo (RN-24, diseño §3). Ver P2; las Respuestas no la tocaron.
- **S3 · El primer quincenal sale al entrar a `s3`**, sin esperar 15 días desde el correo anterior de otra secuencia:
  diseño §10 («el correo 7 de S1 y el primero de S3 pueden caer el mismo día; por eso RN-25…»).
- **S4 · Desde cuándo se cuentan los 90 días:** desde la fecha más reciente entre el último clic válido, la última vez
  que dejó la casilla (`fecha_consentimiento`) y el primer correo de S3. Sin ningún correo de S3 enviado no hay pausa:
  nadie se pausa sin haber recibido nada. La Spec dice «90 días corridos sin ningún clic válido»; contar también la
  casilla evita que quien se reactiva por ella se vuelva a pausar en la misma pasada. Fuente: Spec RF-65 («o vuelva a
  entrar por el formulario»).
- **S5 · S3 no cambia `correo_estado` al enviar:** así quien está en `s3` con estado nulo sigue pudiendo entrar a SE
  (`SEGMENTOS_ABIERTOS_A_SE` en `src/lib/correos/secuencia-escritura.ts:80`; la entrada a SE exige estado nulo, RN-24).
  Solo la pausa (`pausado`) y la reactivación (`activo`, diseño §3) lo cambian.
- **S6 · Quién está en S3 en curso:** estado nulo, `terminado` (viene de S1, de S2 o de SE), `agendo` (canceló sin
  correos de S1 por delante) o `activo` (reactivado). Son los estados que deja hoy `transicionSegmento`
  (`src/lib/correos/segmentos.ts:166`), que no cambia el estado al pasar a `s3`.
- **S7 · Sin filtro por oferta:** quien vuelve de SE a `s3` tiene `oferta = escritura`, y la Spec RN-24 dice que vuelve a
  `s3`. S3 le escribe igual. Si no tiene proceso principal, le toca la rotación general (C6, Respuesta RF-66 · P4).
- **S8 · Lo que deja el bloque 1:** el armado del quincenal por número de contenido (base 0, que ya vuelve a empezar y
  salta los no confirmados), el armado de la invitación y la lista de contenidos por proceso con su `confirmado` y el
  bloque genérico, todo en `src/content/email-campana.ts`. Mientras el catálogo no tenga casos confirmados, cada
  quincenal sale con el bloque genérico (RN-27 · P1). Este bloque usa eso y solo agrega lo que falte (SÍ, «El armado»).
  Fuente: `.fabrica/tareas/153/01-spec-RN-27.md` §3 y C10.
- **S9 · Dependencia de RF-97:** un clic en un correo de S3 escribe `correo_ultimo_clic` solo cuando el bloque 4 esté
  construido. C9 se prueba con la fila simulada; el bloque de integración prueba el camino completo.
- **S10 · El quincenal casi no tiene enlaces que cuenten:** sus únicos enlaces propios son la baja y la política, y no
  cuentan por RN-12. En la práctica, el clic que evita la pausa viene de la invitación o de un enlace del caso. Así lo
  dicen el diseño §6.4 y §6.5; no se cambia aquí.
- **S11 · La rotación general es un número por lead, igual que la del proceso:** el contenido lo elige el número q de
  cada persona, y no el mes. Así quien recién entra a `s3` sin proceso empieza por el primero. «En el mismo orden para
  todos» (Respuesta RF-66 · P4) se cumple porque la lista y su orden son uno solo; cómo lo numera el boletín es de RF-66.

## 7. Preguntas abiertas
- P1 · ¿Los correos de S3 se etiquetan `s3-e<n>`, como dice la Spec RF-97, o `s3-c<n>` y `s3-invita`, como dice el
  diseño §6.4 y §6.5? · **Bloquea:** no · **Se resuelve con:** Spec RF-97, que manda sobre el diseño según su cabecera:
  `s3-e<n>` (S1). Si Sergio prefiere los del diseño, hay que cambiar también la Spec RF-97 y el bloque 4.
- P2 · La invitación cada 2 meses, ¿reemplaza al quincenal de ese turno (un correo cada 15 días en total) o se suma como
  un correo aparte? · **Bloquea:** no · **Se resuelve con:** Spec RN-25 y diseño §10, que cuidan la frecuencia: reemplaza
  (S2).
- P3 · La spec de integración (`01-spec-INT-1.md` §3 SÍ) también tiene en su SÍ el ajuste de
  `integracion-campana.test.ts` e `integracion-asistencia.test.ts`. Ahora lo hace este bloque (C16). ¿Lo deja INT-1 como
  «si el bloque 2 no lo hizo»? · **Bloquea:** no · **Se resuelve con:** la reescritura de `01-spec-INT-1.md` con
  `· respuestas: issue.md`, que ya prevé ese caso para el rebote («si el bloque 4 ya lo construyó así … esos dos
  archivos no cambian aquí»).

## 8. Fuera de la Spec
- Nada del issue queda fuera. Lo que pide para S3 está en la Spec RF-65 y §2.7.1 y en el diseño §6.4 y §6.5 que ella
  cita: la rotación sin repetir, el bloque genérico mientras el caso no esté confirmado y la invitación como único
  cierre. La rotación general para quien no tiene proceso sale de la Respuesta RF-66 · P4.

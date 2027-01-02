# Spec · bloque 3/4 · rama de S2 y silencio hasta el fin de la cita (tarea 152)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RN-26 · C1». -->

- **Bloque:** 3/4 · **RF:** RN-26 · **Base:** no

---

<!-- 01-spec-RN-26.md -->
# Spec · tarea 152 · bloque 3 · RN-26 · rama de S2 y silencio hasta el fin de la cita

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #152 (tanda B, bloque 3 de 4)

## 1. Objetivo
Quien agendó el Diagnóstico (segmento `s2`) no recibe ningún correo de marketing entre la reserva y el fin de su
cita, porque esa ventana es de los recordatorios. Después del fin, la app mira la marca de asistencia y decide qué
correos de S2 salen por la cola (`s2-e1`, o `s2-e2` y `s2-e3`) y cuándo termina S2 para que el segmento pase a `s3`.
Así quien agendó recibe lo que corresponde a lo que pasó en la reunión, sin depender de n8n ni del CRM.

## 2. Contexto (fuentes)
- Spec §2.7 · **RN-26** (S2 calla entre la reserva y el fin de la cita; un correo de marketing nunca reemplaza a un
  recordatorio ni al revés) y **RF-64** (las ramas: `asistio = true` → un correo a las 2 horas del fin;
  `asistio = false` → dos correos, a las 2 horas y a los 3 días, con el enlace de `/agendar`; sin respuesta a
  `asistio` después de 72 horas no sale ninguno; al terminar pasa a S3). RF-64 nombra las pruebas en
  `src/lib/correos/secuencia-diagnostico.test.ts` («S2 calla antes de la cita», «asistió: un solo correo», «no asistió:
  dos correos», «sin marca de asistencia no manda nada») y RN-26 nombra «RN-26».
- Spec §2.7 · RN-24 (`s2` = cita `agendada` o `hecha`; «terminó S2» lleva a `s3`) · RN-25 (un correo de marketing cada
  2 días por persona; RN-11 y RN-10 siguen valiendo) · RF-61 (el modelo de RF-53: cola `correo` tipo `secuencia`,
  horario hábil, tokens) · §2.7.1 (textos en `src/content/email-campana.ts`; cada enlace lleva `utm_source=email`,
  `utm_medium=<segmento>`, `utm_content=<código del correo>`).
- Spec §2.6 · RN-11 (lunes a viernes, 9:00 a 18:00, hora de Chile) · RN-13 (token `<id>.<firma>`, distinto para agendar
  y para la baja; ninguna URL lleva el email ni el nombre) · §2.4 RN-06, RN-07, RN-08 (los recordatorios).
- Diseño `docs/campana-marketing/01-diseno-construccion.md` (la Spec manda sobre él, línea 10): §3 fila S2 (línea 102:
  «Reagenda → vuelve a S2 desde cero · termina → S3»), transiciones (líneas 113 y 115), «La asistencia no cambia el
  segmento» y «a los 15 días pasa a S3 igual» (líneas 122-124); §5 (línea 156: la cita termina en su inicio + 30 min;
  línea 166); §6 (líneas 172-177: pie legal, baja y escape de §2.6.1); §6.1 a §6.3 (líneas 179-245: códigos, momentos
  y asuntos de `s2-e1`, `s2-e2`, `s2-e3`); §8 (línea 362: el celular nunca sale).
- Cuerpo del issue #152, «Notas»: «S2 no manda NADA entre la reserva y el fin de la cita (RN-26) … Sin respuesta de
  asistencia no sale ningún correo, y a los 15 días el lead pasa a S3 igual. Todo con fetch y reloj simulados.»
- Specs hermanas de la tanda A (#151): `01-spec-RN-24.md` S3 (línea 342: si #152 reusa `correo_paso` para S2 tiene que
  conservar la lectura de «le quedan correos»), S4 (línea 346: «terminó S2» = `correo_secuencia = 's2'` y
  `correo_estado = 'terminado'`), S5 (línea 348: entrar a `s2` deja `correo_estado = agendo`) y C11 (terminó S2 → `s3`;
  reagendar → `s2`); `01-spec-RF-62.md` línea 120 deja a #152 «el paso de `s2` a `s3` al terminar S2 o a los 15 días
  sin marca de asistencia».
- Código medido (FA-48): `src/lib/correos/secuencia-diagnostico.ts` solo tiene S1 (no hay rama S2); la regla 4 de
  `segmentos.ts` ya lleva `s2` + `terminado` a `s3`, y `transicionSegmento` deja `correo_estado` nulo o `agendo` al
  entrar a `s2`; `calendly-webhook.ts:77` y `:320`: una reprogramación crea otra fila en `citas` y cancela la vieja.
- RO-03 (`docs/brain/reglas/tests.md`) para los textos: es del bloque 1. RO-06 (`docs/brain/reglas/salidas.md`):
  encolar antes de marcar, con clave recalculable.
- Sin ⚠ en el mapa para RF-64 ni RN-26. Sin adjuntos. La sección «Respuestas» del issue está vacía.

## 3. Alcance
**SÍ**
- Una rama S2 dentro de la pasada del Diagnóstico (`pasadaSecuenciaDiagnostico`, que ya corre en
  `POST /api/salidas/pendientes`), para los leads con `correo_secuencia = 's2'`, `consentimiento_marketing = true` y
  `correo_estado` nulo o `agendo` («S2 en curso»). Con cualquier otro estado (`terminado`, `baja`, `rebote`, `queja`,
  `convertido`, `activo`, `pausado`) no encola ni escribe nada.
- **Cita actual:** entre las citas del lead con `estado` `agendada` o `hecha`, la de `inicio` más tardío. **Fin** =
  `inicio` + 30 minutos (diseño §5, línea 156). Sin cita actual o con `inicio` nulo, S2 calla.
- **Silencio (RN-26):** antes del fin + 2 horas de la cita actual no se encola ningún correo de S2, tenga la marca que
  tenga.
- **Marca válida:** `asistio` no nulo con `asistio_en` ≥ `inicio` de la cita actual y ≤ fin + 72 horas. Una marca
  anterior al inicio es de otra cita y no cuenta; una posterior a las 72 horas cuenta como «sin respuesta» (RF-64).
- **Lo ya enviado de S2 para la cita actual:** las filas de `correo_eventos` del lead con `tipo = enviado`, `codigo`
  `s2-e1`, `s2-e2` o `s2-e3` y `en` ≥ fin de la cita actual, leídas en la misma fila de `leads` (embed
  `correo_eventos(codigo,tipo,en)`). Lo enviado para una cita anterior no cuenta: reagendar empieza S2 desde cero.
- **Rama asistió** (`asistio = true`, marca válida): `s2-e1` desde el fin + 2 horas, una sola vez; al encolarlo, S2
  termina (`correo_estado = terminado`).
- **Rama no asistió** (`asistio = false`, marca válida): primero `s2-e2` desde el fin + 2 horas; después `s2-e3` desde
  el fin + 3 días, solo si `s2-e2` ya salió para esta cita; al encolar `s2-e3`, S2 termina.
- **Sin marca válida:** no sale ningún correo; desde el fin + 15 días S2 termina (`correo_estado = terminado`) sin
  encolar nada.
- Cada correo cumple RN-25 (`puedeRecibirMarketing` con `correo_ultimo_envio`) y RN-11 (la pasada ya no corre fuera del
  horario hábil).
- El correo se arma con los textos del bloque 1 (`src/content/email-campana.ts`), el primer nombre, la empresa y el
  proceso principal del lead: destinatario = email del lead, etiqueta = código, cabeceras `List-Unsubscribe` y
  `List-Unsubscribe-Post` iguales a las de S1; `s2-e2` y `s2-e3` llevan
  `<sitio>/agendar?t=<token agendar>&utm_source=email&utm_medium=s2&utm_content=<código>`. Ningún enlace lleva el email,
  el nombre ni el teléfono.
- Salida `correo` tipo `secuencia` con clave `secuencia:<id del lead>:<código>:<id de la cita actual>`; solo si quedó
  encolada, `PATCH` del lead (`correo_ultimo_envio`, y `correo_estado = terminado` en el último correo de la rama) y
  fila `correo_eventos` `{ lead_id, codigo, tipo: "enviado", en }` (RO-06, el mismo orden que S1).
- S2 nunca escribe `correo_paso`, `correo_agendo_desde`, `correo_secuencia`, `asistio`, `asistio_en` ni
  `asistio_aviso_en`.
- Camino de error (RN-16): si encolar falla, el lead no se marca ni se registra el evento, queda un log JSON con
  `lead_id` y código (sin email ni nombre) y la pasada sigue con los demás.

**NO**
- Los textos de `s2-e1`, `s2-e2`, `s2-e3` y su prueba «tal cual» en `src/content/email-campana.ts` (bloque 1 de esta
  tanda, RF-64). Este bloque solo los usa.
- El aviso al dueño, el token de asistencia, `POST /api/cita/asistencia` y la pantalla `/cita/asistencia` (bloque 2 de
  esta tanda, RF-63). Este bloque solo lee `asistio` y `asistio_en`.
- Mover el segmento: el paso de `s2` a `s3` lo hace `segmentos.ts` al ver `terminado` (#151, ya construido). No se
  toca `src/lib/correos/segmentos.ts`.
- Los correos de S3 que llegan después (→ #153 · Spec §2.7 RF-65; #153 aún no tiene spec y su cuerpo, copiado en
  `docs/campana-marketing/02-plan-construccion-tandas.md:176`, pide «2 S3 cada 15 días»).
- Los recordatorios de la cita (§2.4): `src/lib/recordatorios.ts` y `src/content/recordatorios.ts` no cambian.
- «Contrata o responde → fuera (lo marca Sergio)» (diseño §3, línea 102): no tiene requisito en la Spec (§8).
- Cambiar S1, SE, `frecuencia.ts`, `motor.ts`, `salidas.ts`, una migración, un workflow de n8n o `src/app/api/**`.
- Contar los correos de S2 en el tope de 50 por pasada de S1 o cambiar ese tope.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/correos/secuencia-diagnostico.ts` | modificar | rama S2 dentro de `pasadaSecuenciaDiagnostico`: lectura de los leads en S2 con `citas(id,estado,inicio)`, `asistio`, `asistio_en` y `correo_eventos(codigo,tipo,en)`; decisión, armado y entrega |
| `src/lib/correos/secuencia-diagnostico.test.ts` | modificar | `describe("RN-26 · S2 …")` con los casos C1..C10 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar <N>`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no hay plantillas copia de producción).

**Del cambio.** Datos comunes (inventados): lead `ID = 00000000-0000-4000-8000-000000000001`, email
`ana@empresa-prueba.cl`, nombre «Ana Prueba», empresa «Empresa Prueba», proceso `ventas`, teléfono `+56900000000`,
`oferta = diagnostico`, `calificacion = califica`, `consentimiento_marketing = true`, `correo_secuencia = 's2'`,
`correo_estado = 'agendo'`, `correo_paso = 3`, `correo_agendo_desde = 's1-e3'`, `interes` nulo, `correo_ultimo_envio =
2026-12-24T14:00:00Z`, una cita `{ id: CITA_1, estado: "agendada", inicio: 2026-12-28T13:00:00Z }` (lunes 10:00 de
Chile; fin 13:30Z) y `correo_eventos: []`. La pasada es `pasadaSecuenciaDiagnostico` con `importacionS1Hecha: true`,
`sitio = https://sitio-prueba.cl`, `secreto`, `fetch` simulado que devuelve esas filas a todo `GET /rest/v1/leads?` y
reloj inyectado. Todos los `ahora` caen en horario hábil de Chile salvo C8 (a). «Ninguna salida» = ningún
`POST /rest/v1/salidas`, ningún `PATCH /rest/v1/leads` y ningún `POST /rest/v1/correo_eventos` para ese lead.

- **C1** · Dado el lead común en cuatro casos: (a) `ahora` = 2026-12-21T14:00:00Z (cita futura, `asistio` nulo);
  (b) `ahora` = 2026-12-28T13:20:00Z (cita en curso); (c) `asistio = true`, `asistio_en` = 2026-12-28T14:10:00Z y
  `ahora` = 2026-12-28T15:29:00Z (fin + 1 h 59 min); (d) `asistio = true`, `asistio_en` = 2026-12-20T15:00:00Z (de otra
  cita), cita con `inicio` = 2027-01-04T13:00:00Z y `ahora` = 2026-12-29T13:00:00Z · Cuando corre la pasada · Entonces
  en los cuatro casos no hay ninguna salida para el lead, y ninguna llamada va a una URL que contenga `recordatorio` o
  `api.hubapi.com`.
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-26 · C1 · S2 calla antes de la cita»
- **C2** · Dado el lead común con `asistio = true` y `asistio_en` = 2026-12-28T14:10:00Z, en dos casos (`correo_estado`
  `agendo` y nulo) · Cuando corre la pasada con `ahora` = 2026-12-28T15:35:00Z · Entonces:
  - hay un solo `POST /rest/v1/salidas` con `destino: "correo"`, `tipo: "secuencia"`, `lead_id: ID`,
    `clave: "secuencia:<ID>:s2-e1:<CITA_1>"`, `carga.etiqueta: "s2-e1"`, `carga.destinatario: "ana@empresa-prueba.cl"`
    y `carga.asunto: "Ana, lo que vimos hoy y por dónde partir"`, y `carga.texto` contiene «Empresa Prueba»;
  - un solo `PATCH` del lead con cuerpo exacto `{ correo_ultimo_envio: "2026-12-28T15:35:00.000Z", correo_estado:
    "terminado" }` (sin `correo_paso` ni `correo_agendo_desde`);
  - un `POST /rest/v1/correo_eventos` con `{ lead_id: ID, codigo: "s2-e1", tipo: "enviado", en:
    "2026-12-28T15:35:00.000Z" }`;
  - con `nombre` nulo, el asunto es «Lo que vimos hoy y por dónde partir»;
  - con `correo_eventos: [{ codigo: "s2-e1", tipo: "enviado", en: "2026-12-28T15:35:00Z" }]` y la misma hora, ninguna
    salida.
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-26 · C2 · asistió: un solo correo»
- **C3** · Dado el lead común con `asistio = false` y `asistio_en` = 2026-12-28T14:10:00Z · Cuando corre la pasada en
  cuatro momentos · Entonces:
  - (i) sin eventos y `ahora` = 2026-12-28T15:35:00Z: una salida con clave `"secuencia:<ID>:s2-e2:<CITA_1>"`,
    `carga.etiqueta: "s2-e2"` y `carga.asunto: "Ana, ¿lo dejamos para otro día?"`; el `PATCH` es exactamente
    `{ correo_ultimo_envio: "2026-12-28T15:35:00.000Z" }`;
  - (ii) con el evento `s2-e2` en 2026-12-28T15:35:00Z, `correo_ultimo_envio` = 2026-12-28T15:35:00Z y `ahora` =
    2026-12-30T14:00:00Z (antes del fin + 3 días): ninguna salida;
  - (iii) lo mismo con `ahora` = 2026-12-31T14:00:00Z: una salida con clave `"secuencia:<ID>:s2-e3:<CITA_1>"`,
    `carga.etiqueta: "s2-e3"` y `carga.asunto: "Última vez que te escribo por esto"`; el `PATCH` es exactamente
    `{ correo_ultimo_envio: "2026-12-31T14:00:00.000Z", correo_estado: "terminado" }`;
  - (iv) sin eventos y `ahora` = 2026-12-31T14:00:00Z: la única salida es `s2-e2`, nunca `s2-e3`.
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-26 · C3 · no asistió: dos correos»
- **C4** · Dado el lead común con `ahora` = 2026-12-31T14:00:00Z en dos casos: (a) `asistio` y `asistio_en` nulos;
  (b) `asistio = true` con `asistio_en` = 2026-12-31T13:31:00Z (fin + 72 h + 1 min) · Cuando corre la pasada ·
  Entonces en los dos casos no hay ninguna salida para el lead.
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-26 · C4 · sin marca de asistencia no manda nada»
- **C5** · Dado el lead común con `asistio` nulo · Cuando corre la pasada con `ahora` = 2027-01-12T13:25:00Z (fin +
  14 días 23 h 55 min) y después con `ahora` = 2027-01-12T13:35:00Z · Entonces la primera no hace ningún `PATCH`, y la
  segunda hace un solo `PATCH` al lead con cuerpo exacto `{ correo_estado: "terminado" }`, sin ningún `POST` a
  `salidas` ni a `correo_eventos`. Con el caso (b) de C4 a esas dos horas pasa lo mismo.
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-26 · C5 · a los 15 días sin marca S2 termina»
- **C6** · Dado el lead común con `asistio = false` y `asistio_en` = 2026-12-28T14:10:00Z · Cuando la pasada encola
  `s2-e2` (`ahora` = 2026-12-28T15:35:00Z) y, en otra corrida con el evento `s2-e2`, `s2-e3` (`ahora` =
  2026-12-31T14:00:00Z) · Entonces, leyendo el HTML con `&amp;` cambiado por `&`:
  - el HTML de cada uno contiene `https://sitio-prueba.cl/agendar?t=<firmarToken(ID, "agendar", secreto)>`, y ese
    enlace lleva `utm_source=email`, `utm_medium=s2` y `utm_content=s2-e2` (o `s2-e3`);
  - `carga.cabeceras` es exactamente `{ "List-Unsubscribe": "<https://sitio-prueba.cl/api/email/baja?t=<firmarToken(ID,
    "baja", secreto)>>", "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }`, también en `s2-e1` (caso de C2);
  - ninguna URL del HTML, del texto ni de las cabeceras (sin el valor de `t=`) contiene `@`, `%40` ni «Ana»;
  - el JSON de la carga no contiene `+56900000000`.
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-26 · C6 · enlaces de S2 con token y UTM»
- **C7** · Dado el lead común con `asistio = true`, `asistio_en` = 2026-12-28T14:10:00Z y `ahora` =
  2026-12-28T15:35:00Z, en cinco variantes: (a) `consentimiento_marketing = false`; (b) `correo_estado = 'baja'`;
  (c) `correo_estado = 'terminado'`; (d) `correo_secuencia = 's3'`; (e) la única cita es `cancelada` · Cuando corre la
  pasada · Entonces ninguna variante tiene salida para el lead.
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-26 · C7 · quién no recibe S2»
- **C8** · Dado el lead común con `asistio = true` y `asistio_en` = 2026-12-28T14:10:00Z, en dos casos:
  (a) `ahora` = 2026-12-28T22:00:00Z (lunes 19:00 de Chile); (b) `correo_ultimo_envio` = 2026-12-27T13:00:00Z y `ahora`
  = 2026-12-28T15:35:00Z · Cuando corre la pasada · Entonces ninguno tiene salida; y en (b), con `ahora` =
  2026-12-29T13:05:00Z, sale `s2-e1`.
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-26 · C8 · RN-11 y RN-25 también en S2»
- **C9** · Dado el lead común con dos citas, `{ id: CITA_1, estado: "agendada", inicio: 2026-12-21T13:00:00Z }` y
  `{ id: CITA_2, estado: "agendada", inicio: 2026-12-28T13:00:00Z }`, `asistio = false`, `asistio_en` =
  2026-12-28T14:10:00Z y los eventos `s2-e2` (2026-12-21T15:35:00Z) y `s2-e3` (2026-12-24T14:00:00Z) · Cuando corre la
  pasada con `ahora` = 2026-12-28T15:35:00Z · Entonces hay una sola salida, con clave
  `"secuencia:<ID>:s2-e2:<CITA_2>"` y `carga.etiqueta: "s2-e2"`.
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-26 · C9 · reagendar vuelve a S2 desde cero»
- **C10** · Dado el caso (i) de C3 y el `fetch` simulado que responde 500 a `POST /rest/v1/salidas` · Cuando corre la
  pasada · Entonces no hay `PATCH` al lead ni `POST` a `correo_eventos`, y los logs tienen un JSON con `lead_id` y
  `s2-e2` que no contiene `ana@empresa-prueba.cl` ni «Ana»; y corriendo otra vez con `fetch` sano, la salida lleva la
  misma clave `"secuencia:<ID>:s2-e2:<CITA_1>"`.
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-26 · C10 · un fallo al encolar no marca ni duplica»
- **C11** · Dado el diff de la tarea · Cuando se corre
  `git diff origin/dev...HEAD --stat -- src/lib/recordatorios.ts src/content/recordatorios.ts src/lib/correos/segmentos.ts src/lib/correos/frecuencia.ts ':(exclude).fabrica'`
  · Entonces la salida está vacía: los recordatorios, el segmento y RN-25 no cambian (RN-26: «un correo de marketing
  nunca reemplaza a un recordatorio ni al revés»).
  · **Verifica:** ese comando (no es vitest: mide que el diff no toque esos archivos).

## 6. Riesgos y supuestos
- **Riesgo de datos:** la pasada escribe en el Supabase de producción (`leads`, `salidas`, `correo_eventos`) cada 10
  minutos, y cada salida `correo` termina en un correo real que n8n manda con Brevo: un error manda correos de más o a
  quien no debía, y eso no se deshace. Lo contienen la clave por cita (C2, C9, C10), el silencio (C1) y los estados que
  no reciben (C7). Las pruebas usan solo `fetch` simulado (skill `plataforma-datos`).
- **Nivel esperado:** el script da **bajo** para estos dos archivos (`src/lib/correos/**` no está en
  `riesgo.reglas_proyecto`); el juicio lo sube a **medio** porque cambia lo que la cola de salida manda (skill
  `plataforma-automatizacion`, «revisor-riesgo»). La tanda entera queda en medio por el `src/app/api/**` del bloque 2.
  Lo subiría a alto tocar `supabase/migrations/**`, `n8n/**` o `docs/_md/**`.
- **S1** · «Fin de la cita» = `inicio` + 30 minutos. Fuente: diseño §5, línea 156; el evento es de 30 min (skill
  `plataforma-automatizacion` §Calendly).
- **S2** · `s2-e2` sale a las 2 horas **del fin** (Spec RF-64: «a las 2 horas y a los 3 días», justo después de «a las
  2 horas del fin»), no «de la hora reservada» como dice el título del diseño §6.2 (línea 203): la Spec manda sobre el
  diseño (diseño, línea 10). Son 30 minutos de diferencia.
- **S3** · «Sin respuesta a `asistio` después de 72 horas, no sale ninguno» se cuenta desde el fin, y una marca que
  llega después de las 72 horas cuenta como sin respuesta (C4 b). Fuente: Spec RF-64; los asuntos de §6.1 y §6.2 hablan
  de «hoy». Ver P1.
- **S4** · Los 15 días se cuentan desde el fin de la cita, igual que las 72 horas. Fuente: diseño §3, líneas 122-124.
- **S5** · S2 no reusa `correo_paso`: lo enviado se lee de `correo_eventos`. Así se conserva la lectura de «le quedan
  correos de S1» de `segmentos.ts` (#151 `01-spec-RN-24.md` S3). Fuente: Spec RN-24 («quien cancela … vuelve a s1 si le
  quedan correos»).
- **S6** · Una marca de asistencia es de la cita actual si `asistio_en` ≥ su `inicio`: `asistio` vive en `leads`, una
  por lead, y reagendar no la borra. Fuente: diseño §3, línea 102 («Reagenda → vuelve a S2 desde cero») y §4, línea 136.
- **S7** · S2 corre dentro de `pasadaSecuenciaDiagnostico`, así que hereda su guarda de la importación de S1
  (`importacionS1Hecha`) y del horario hábil: el cierre a los 15 días (C5) también se guarda solo en horario hábil.
  Fuente: `src/lib/correos/secuencia-diagnostico.ts:362-369`.
- **S8** · Los textos y la función que arma cada correo los deja el bloque 1 (base). Si un asunto no calza con el
  diseño §6.1 a §6.3, gana el diseño (RO-03) y es hallazgo del bloque 1.

## 7. Preguntas abiertas
- P1 · Si Sergio marca la asistencia después de las 72 horas del fin, ¿no sale ningún correo (como se escribió, C4 b) o
  sale igual apenas marca? · **Bloquea:** no · **Se resuelve con:** Spec RF-64 («sin respuesta a `asistio` después de
  72 horas, no sale ninguno y el lead espera»).
- P2 · Para el bloque de integración: si el bloque 2 no deja marcar la asistencia de una cita nueva del mismo lead (por
  ejemplo, responde «Ya estaba marcada»), quien reagenda nunca recibe S2 de su segunda cita y pasa a `s3` a los 15
  días. INT-1 tiene que unir RF-63 con C9 de esta spec. · **Bloquea:** no · **Se resuelve con:** Spec RF-63 («el aviso
  sale una sola vez por cita») y diseño §3, línea 102.

## 8. Fuera de la Spec
- «Contrata o responde → fuera (lo marca Sergio)» (diseño §3, línea 102): la Spec no tiene un requisito ni un dato para
  esa salida de S2.

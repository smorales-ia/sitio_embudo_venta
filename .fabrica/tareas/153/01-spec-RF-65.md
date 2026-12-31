# Spec · tarea 153 · RF-65 · Segmento S3: un correo cada 15 días, la invitación cada 2 meses y la pausa a los 90 días

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #153 (tanda C, bloque 2 de 5)

## 1. Objetivo
Que quien está en el segmento `s3` del Diagnóstico («todavía no es el momento», o terminó S1 o S2 sin agendar) reciba
por la cola de salida un correo cada 15 días con un caso y una idea de su proceso, y cada 2 meses la invitación al
diagnóstico con el enlace de `/agendar`. Si pasa 90 días sin ningún clic válido, la app lo pausa sola y no le vuelve a
escribir hasta que haga clic o vuelva a llenar el formulario. Lo decide la app leyendo Supabase; n8n solo transporta.

## 2. Contexto (fuentes)
- **Spec RF-65** (§2.7): cadencia de 15 días, invitación cada 2 meses con `/agendar`, pausa (`correo_estado = pausado`)
  a los 90 días corridos sin clic válido, reactivación por clic o por el formulario. Verificación que fija la Spec:
  `src/lib/correos/secuencia-diagnostico.test.ts` («S3 cada 15 días», «la invitación cada 2 meses», «se pausa a los 90
  días sin clic», «un clic la reactiva»), con reloj simulado.
- **Spec §2.7** (intro): el mismo motor de RF-53; estado en Supabase (RN-15); sale por la cola `salidas` (RF-44) con
  `embudo-salidas`; sin propiedad nueva de HubSpot ni workflow nuevo de n8n.
- **Spec RN-24** (§2.7): quién está en `s3` (lo decide `src/lib/correos/segmentos.ts`, ya construido por #151); el lead
  viejo que califica «entra por el correo quincenal, nunca por la invitación».
- **Spec RN-25** (§2.7): un correo de marketing cada 2 días por persona, sumando todos los segmentos; RN-11 (horario
  hábil, §2.6) sigue valiendo. **Spec RN-26**: la ventana entre la reserva y el fin de la cita es de los recordatorios.
- **Spec RN-12** (§2.6): qué es un clic válido (lo filtra la medición antes de escribir `leads.correo_ultimo_clic`).
- **Spec RN-13** (§2.6): enlaces con token `<id>.<firma>`, sin email ni nombre en la URL.
- **Spec RN-27** (§2.7): con `correo_estado = baja` nadie vuelve a un segmento; el celular nunca va a Brevo.
- **Spec RF-97** (§2.7): la medición reconoce las etiquetas `s3-e<n>` (la construye el bloque 4 de esta tanda).
- **Spec §2.7.1**: textos en `src/content/email-campana.ts`, literales del diseño §6; cada enlace lleva
  `utm_source=email`, `utm_medium=<segmento>` y `utm_content=<código del correo>`; caso real solo con `confirmado: true`.
- **Diseño** `docs/campana-marketing/01-diseno-construccion.md`: §3 (tabla de segmentos y transiciones `s3 → pausado` y
  `pausado → s3` con `correo_estado = activo`), §4 (`leads.correo_pausado_en`), §6.4 (quincenal: plantilla que recorre
  los contenidos de `docs/contenido/guiones.md` sin repetir y vuelve a empezar; **sin botón de agenda**), §6.5
  (invitación, asunto literal), §10 (el correo 7 de S1 y el primero de S3 pueden caer el mismo día: lo ordena RN-25).
- **Migración** `supabase/migrations/20261230120000_campana_segmentos.sql` (de #151): crea `correo_pausado_en`; en
  producción se aplica en la última tanda (plan `docs/campana-marketing/02-plan-construccion-tandas.md` §1).
- **RO-06** (`docs/brain/reglas/salidas.md`): encolar y, solo si quedó encolada, marcar. **RO-03**
  (`docs/brain/reglas/tests.md`): prueba «tal cual» de los textos.
- Mapa de la Spec: RF-65, RN-24, RN-25, RN-27 y RF-97 sin ⚠.

## 3. Alcance
**SÍ**
- Una pasada de S3 dentro de `pasadaSecuenciaDiagnostico` (después de S1 y S2, con la misma compuerta de
  `importacionS1Hecha` y de horario hábil): lee los leads con `correo_secuencia = s3` y sus envíos de S3
  (`correo_eventos`, `tipo = enviado`, código `s3-e<k>`), decide y encola. Tope propio de 50 correos por pasada.
- Quién recibe S3: `correo_secuencia = s3`, `consentimiento_marketing = true` y `correo_estado` nulo, `terminado`,
  `agendo` o `activo`. Nunca `pausado` (salvo la reactivación de abajo), `baja`, `rebote`, `queja` ni `convertido`, y
  nunca quien tiene una cita `agendada` con inicio futuro (o sin inicio).
- La cadencia: el primer correo de S3 sale apenas el lead está en `s3` (RN-25 y RN-11 mediante); cada siguiente, a los
  15 días corridos o más desde el último correo de S3 enviado.
- El número de cada correo: `n` = el mayor `k` de los `s3-e<k>` ya enviados + 1 (sin ninguno, 1). Etiqueta, código en
  `correo_eventos` y `utm_content` = `s3-e<n>`; clave de la salida `secuencia:<id del lead>:s3-e<n>`.
- La invitación: el correo `n` = 5, 9, 13… (n ≥ 5 y n − 1 múltiplo de 4) es la invitación de §6.5, con el enlace a
  `/agendar` firmado (RN-13) y los UTM del segmento; los demás son el quincenal de §6.4, sin enlace a `/agendar`.
- La rotación: los quincenales se numeran aparte (q = 1, 2, 3… saltando las invitaciones) y el quincenal q usa el
  contenido `((q − 1) mod N) + 1` de la lista del proceso del lead (N = largo de esa lista): sin repetir hasta acabarla,
  y luego vuelve al primero.
- Lo que queda al encolar: `leads.correo_ultimo_envio = ahora` (nada más en `leads`) y una fila `enviado` en
  `correo_eventos` con el código; si encolar falla, no se marca nada (RO-06).
- La pausa: con al menos un correo de S3 enviado y 90 días corridos o más desde el más reciente entre
  `correo_ultimo_clic`, `fecha_consentimiento` y el primer correo de S3 enviado, `PATCH` a `correo_estado = pausado` y
  `correo_pausado_en = ahora`; en esa pasada no sale correo.
- La reactivación: un lead `pausado` con `correo_ultimo_clic` o `fecha_consentimiento` posterior a `correo_pausado_en`
  vuelve a `correo_estado = activo`; en esa pasada no sale correo, y en las siguientes sigue la cadencia con `n`
  correlativo.
- Sin la columna de la migración (error `42703`), la parte de S3 lo deja en los logs y no hace nada; S1 y S2 siguen.
- El armado del quincenal y de la invitación usa lo que deja el bloque 1 en `src/content/email-campana.ts`; solo si al
  construir este bloque falta la invitación (§6.5), el quincenal (§6.4) o la rotación por contenido, este bloque los
  agrega ahí con su prueba «tal cual» (RO-03), sin rehacer lo que ya esté.

**NO**
- Los textos de S3, S4 y el boletín y el catálogo de casos e ideas por proceso con su `confirmado` y su bloque genérico
  (bloque 1 de esta tanda, RN-27 · Spec §2.7.1), salvo el caso del último punto del SÍ.
- La baja de RN-27 y la vuelta desde `baja` al marcar la casilla otra vez (bloque 1 de esta tanda, RN-27 · Spec §2.7).
- S4, el boletín mensual y el alta desde el pie del sitio (bloque 3 de esta tanda, RF-66 · Spec §2.7).
- Reconocer `s3-e<n>` en `POST /api/email/brevo` y escribir el clic, la baja o la queja de un correo de S3 (bloque 4 de
  esta tanda, RF-97 · Spec §2.7). Esta RF solo **lee** `correo_ultimo_clic`.
- Cambiar quién entra o sale de `s3` (`src/lib/correos/segmentos.ts`, RF-62 y RN-24 de #151), la cola
  (`src/lib/salidas.ts`), las rutas, n8n o la migración.
- El decaimiento del interés (RN-12) para los leads de `s3`, `correo_paso` y `correo_agendo_desde`: S3 no los escribe.
- Cambiar S1, S2 o SE; cambiar la Spec, el mapa o el diseño.
- Crear propiedades en HubSpot o tocar `content/legal/`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/correos/secuencia-diagnostico.ts` | modificar | lectura de `s3`, decisión pura (cadencia, número, invitación, rotación, pausa, reactivación), armado con UTM y pasada S3 reutilizando `armarSalidaCorreo` y `entregarCorreo` |
| `src/lib/correos/secuencia-diagnostico.test.ts` | modificar | pruebas de C1 a C14 con `fetch`, reloj y logger simulados |
| `src/lib/correos/motor.ts` | modificar | solo si una regla común (por ejemplo «cita agendada futura») se mueve aquí para no duplicarla |
| `src/content/email-campana.ts` | modificar | solo si falta lo de §6.4 o §6.5 que deja el bloque 1 (ver el último punto del SÍ) |
| `src/content/email-campana.test.ts` | modificar | solo junto con la fila de arriba: la prueba «tal cual» de lo agregado |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 153`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica.

**Del cambio.** Datos comunes (inventados): `ahora` = `2027-01-12T13:00:00Z` (martes 10:00 en Chile); importación de S1
hecha; sitio `https://sitio-prueba.cl`. Lead «L» = `id: "lead-s3"`, `email: "ana@ejemplo.cl"`, `nombre: "Ana Prueba"`,
`empresa: "Empresa Prueba"`, `proceso_principal: "atencion"`, `correo_secuencia: "s3"`, `correo_estado: null`,
`consentimiento_marketing: true`, `fecha_consentimiento: "2026-09-01T13:00:00Z"`, `correo_ultimo_clic: null`, sin citas.
- **C1** · Dado L sin ningún `s3-e<k>` enviado y `correo_ultimo_envio` = `2027-01-09T13:00:00Z` · Cuando corre la
  pasada del Diagnóstico · Entonces hay un `POST` a `salidas` con `destino: "correo"`, `tipo: "secuencia"`,
  `clave: "secuencia:lead-s3:s3-e1"` y `carga.etiqueta: "s3-e1"`; después un `PATCH` a `leads?id=eq.lead-s3` con cuerpo
  exactamente `{ correo_ultimo_envio: "2027-01-12T13:00:00.000Z" }` y un `POST` a `correo_eventos` con
  `{ lead_id: "lead-s3", codigo: "s3-e1", tipo: "enviado", en: "2027-01-12T13:00:00.000Z" }`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C1 · S3 cada 15 días: el primero sale al entrar»
- **C2** · Dado L con `s3-e1` enviado (y `correo_ultimo_envio`) en `2026-12-29T13:00:00Z` (14 días) · Cuando corre la
  pasada · Entonces no hay `POST` a `salidas`; y dado lo mismo en `2026-12-28T13:00:00Z` (15 días), hay uno con clave
  `secuencia:lead-s3:s3-e2` y etiqueta `s3-e2`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C2 · S3 cada 15 días: ni un día antes»
- **C3** · Dado L con `s3-e1` a `s3-e4` enviados, el último (y `correo_ultimo_envio`) en `2026-12-28T13:00:00Z` ·
  Cuando corre la pasada · Entonces encola `s3-e5`, su `carga.html` contiene `https://sitio-prueba.cl/agendar?t=` y
  `utm_source=email&amp;utm_medium=s3&amp;utm_content=s3-e5`, y `carga.asunto` es «Ana, ¿lo vemos juntos en 30
  minutos?» (con `nombre` nulo: «¿Lo vemos juntos en 30 minutos?»); y con `s3-e1` a `s3-e8` enviados, `s3-e9` también
  es la invitación
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C3 · la invitación cada 2 meses»
- **C4** · Dado L con 0, 1, 2, 3 o 5 correos de S3 enviados (le toca `s3-e1`, `s3-e2`, `s3-e3`, `s3-e4` o `s3-e6`) ·
  Cuando corre la pasada · Entonces ni `carga.html` ni `carga.texto` contienen `/agendar`, y la carga trae el enlace
  `https://sitio-prueba.cl/email/baja?t=` y las cabeceras `List-Unsubscribe` (con `/api/email/baja?t=`) y
  `List-Unsubscribe-Post: List-Unsubscribe=One-Click`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C4 · el quincenal no lleva botón de agenda»
- **C5** · Dado L con proceso `atencion`, cuya lista en `src/content/email-campana.ts` tiene N contenidos · Cuando le
  tocan los quincenales q = 1 … N + 1 (con sus invitaciones intercaladas en n = 5, 9…) · Entonces el `html` del
  quincenal q es igual al que arma `email-campana.ts` con el contenido `((q − 1) mod N) + 1` y los mismos datos: los N
  primeros son todos distintos y el N + 1 repite el primero
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C5 · rota los contenidos del proceso sin repetir»
- **C6** · Dado L con `s3-e1` enviado en `2026-10-13T13:00:00Z` (91 días), `s3-e6` en `2026-12-28T13:00:00Z`,
  `correo_ultimo_clic: null` · Cuando corre la pasada · Entonces hay un `PATCH` a `leads` con filtro `id=eq.lead-s3` y
  `correo_secuencia=eq.s3` y cuerpo `{ correo_estado: "pausado", correo_pausado_en: "2027-01-12T13:00:00.000Z" }`, y no
  hay `POST` a `salidas`; con `correo_ultimo_clic: "2026-10-15T13:00:00Z"` (89 días) no hay ese `PATCH` y sí encola
  `s3-e7`; y sin ningún `s3-e<k>` enviado no se pausa aunque `fecha_consentimiento` tenga más de 90 días
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C6 · se pausa a los 90 días sin clic»
- **C7** · Dado L con `correo_estado: "pausado"`, `correo_pausado_en: "2027-01-02T13:00:00Z"`,
  `correo_ultimo_clic: "2026-12-20T13:00:00Z"` y `s3-e1` a `s3-e6` enviados hace más de 15 días · Cuando corre la pasada
  · Entonces no hay `POST` a `salidas` ni `PATCH` a `leads`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C7 · pausado no recibe nada»
- **C8** · Dado L como en C7 pero con `correo_ultimo_clic: "2027-01-11T13:00:00Z"` · Cuando corre la pasada ·
  Entonces hay un `PATCH` a `leads?id=eq.lead-s3` (con `correo_estado=eq.pausado` en el filtro) con cuerpo
  `{ correo_estado: "activo" }` y no hay `POST` a `salidas`; y en la pasada siguiente, con la fila ya `activo` y
  `correo_ultimo_envio` de hace más de 2 días, encola `s3-e7`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C8 · un clic la reactiva»
- **C9** · Dado L como en C7 pero con `fecha_consentimiento: "2027-01-11T20:00:00Z"` (volvió a llenar el formulario con
  la casilla de marketing) · Cuando corre la pasada · Entonces hay el mismo `PATCH` a `{ correo_estado: "activo" }` de C8
  y no hay `POST` a `salidas`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C9 · volver por el formulario la reactiva»
- **C10** · Dado L con `s3-e1` enviado hace 20 días y, en cada caso, uno de estos cambios: `correo_estado` `baja`,
  `rebote`, `queja` o `convertido`; `consentimiento_marketing: false`; `correo_secuencia` `s1`, `s2` o `s4`; una cita
  `agendada` con `inicio: "2027-01-20T13:00:00Z"` · Cuando corre la pasada · Entonces no hay `POST` a `salidas` con
  etiqueta `s3-e<k>`; y con `correo_estado` `terminado`, `agendo` o `activo` sí encola `s3-e2`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C10 · quién recibe S3 y quién no»
- **C11** · Dado L sin correos de S3 y `correo_ultimo_envio: "2027-01-11T13:00:00Z"` (un día antes, de S1 u otra
  secuencia) · Cuando corre la pasada · Entonces no encola `s3-e1` (RN-25); y con `ahora` = `2027-01-16T13:00:00Z`
  (sábado) o con la importación de S1 sin hacer, no hay ningún `GET` de la lectura de S3
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C11 · RN-25, RN-11 y la importación también en S3»
- **C12** · Dado que la lectura de S3 responde 400 con `code: "42703"` (o 500) y S1 tiene un lead que recibe `s1-e1` ·
  Cuando corre la pasada · Entonces la pasada no lanza, S1 encola su `s1-e1`, no hay `POST` a `salidas` con etiqueta
  `s3-e<k>`, y el logger recibe una línea JSON con `evento` (`secuencia_sin_migracion` con `secuencia: "s3"` para el
  42703; `secuencia_supabase_fallido` con `secuencia: "s3"` para el 500) sin el email ni el nombre
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C12 · si Supabase falla S3 no frena a nadie»
- **C13** · Dado L como en C1 y el `POST` a `salidas` respondiendo 500 en sus intentos · Cuando corre la pasada ·
  Entonces no hay `PATCH` a `leads` ni `POST` a `correo_eventos`; y en la pasada siguiente, con la cola sana, la clave
  sigue siendo `secuencia:lead-s3:s3-e1`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C13 · un fallo al encolar no marca ni duplica»
- **C14** · Dado 51 leads como L, todos con `s3-e1` por delante · Cuando corre la pasada · Entonces hay exactamente 50
  `POST` a `salidas` con etiqueta `s3-e1`; en todos, las claves de `carga` son solo `destinatario`, `nombre`, `asunto`,
  `html`, `texto`, `cabeceras` y `etiqueta` (ninguna `telefono`), y ninguna URL pedida a Supabase contiene `@`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RF-65 · C14 · tope de 50 y sin celular ni email en la URL»

## 6. Riesgos y supuestos
- **Riesgo · datos y correo saliente:** la pasada escribe en `leads` (`correo_ultimo_envio`, `correo_estado`,
  `correo_pausado_en`), en `correo_eventos` y en `salidas`; cada salida `correo` que n8n entrega es un correo real a una
  persona y no se deshace. En las pruebas todo es `fetch` simulado. En producción no corre de verdad hasta que se
  aplique la migración `20261230120000` (sin ella, C12 deja la línea de log y nada más).
- **Riesgo · un envío que no deja su fila `enviado`:** si el `POST` a `correo_eventos` falla tras encolar, la pasada
  siguiente calcula el mismo `n` y la clave repetida no encola nada: ese lead queda sin S3 hasta que alguien mire el
  log `secuencia_sin_evento`. Es el mismo riesgo aceptado en S2 (RN-26 de #152); se deja escrito.
- **Nivel esperado:** el script da `bajo` (solo `src/lib/` y `src/content/`, salvo que el código pase de 400 líneas).
  El revisor de riesgo lo sube al menos a `medio` (skill `plataforma-automatizacion`: cambia lo que se encola en
  `salidas`), y el plan de la campaña pide `alto` siempre (`docs/campana-marketing/02-plan-construccion-tandas.md` §1:
  correo saliente, privacidad y una secuencia viva que el gate no verifica).
- **S1 · Código `s3-e<n>`:** la Spec RF-97 dice que la medición reconoce `s3-e<n>`, y el diseño §6.4 y §6.5 usa
  `s3-c<n>` y `s3-invita`. El diseño dice que la Spec manda sobre él (cabecera), así que el código, la etiqueta y el
  `utm_content` de S3 son `s3-e<n>`, con `n` correlativo. Con `s3-c<n>` el bloque 4 no mediría esos correos: ni el clic
  que reactiva (C8) ni la baja que avisa Brevo. Ver P1.
- **S2 · «Cada 2 meses» = el turno 5, 9, 13…:** con un correo cada 15 días, el quinto cae a los 60 días del primero y la
  invitación ocupa ese turno en vez de un quincenal, así la persona sigue recibiendo un correo cada 15 días (RN-25,
  diseño §10). La invitación nunca es el primer correo (RN-24, diseño §3). Ver P2.
- **S3 · El primer quincenal sale al entrar a `s3`**, sin esperar 15 días desde el correo anterior de otra secuencia:
  diseño §10 («el correo 7 de S1 y el primero de S3 pueden caer el mismo día; por eso RN-25…»).
- **S4 · Desde cuándo se cuentan los 90 días:** desde el más reciente entre el último clic válido, la última vez que
  llenó el formulario (`fecha_consentimiento`, que solo escribe `toLeadRow` en `src/lib/supabase.ts:39`, FA-51) y el
  primer correo de S3. Sin ningún correo de S3 enviado no hay pausa: nadie se pausa sin haber recibido nada. La Spec
  dice «90 días corridos sin ningún clic válido»; contar también el formulario evita que quien se reactiva por él se
  vuelva a pausar en la misma pasada.
- **S5 · S3 no cambia `correo_estado` al enviar:** así quien está en `s3` con estado nulo sigue pudiendo entrar a SE
  (`SEGMENTOS_ABIERTOS_A_SE` en `src/lib/correos/secuencia-escritura.ts:80`; la entrada a SE exige estado nulo, RN-24).
  Solo la pausa (`pausado`) y la reactivación (`activo`, diseño §3) lo cambian.
- **S6 · Quién está en S3 en curso:** estado nulo, `terminado` (viene de S1, de S2 o de SE), `agendo` (canceló sin
  correos de S1 por delante) o `activo` (reactivado): son los que deja hoy `transicionSegmento`
  (`src/lib/correos/segmentos.ts:166`), que no cambia el estado al pasar a `s3`.
- **S7 · Sin filtro por oferta:** quien vuelve de SE a `s3` tiene `oferta = escritura` y la Spec RN-24 dice que vuelve
  a `s3`; S3 le escribe igual, con el proceso que tenga (sin proceso, el armado usa su variante por defecto).
- **S8 · Lo que deja el bloque 1:** el armado del quincenal por número de contenido y de la invitación, y la lista de
  contenidos por proceso (con su `confirmado` y el bloque genérico), en `src/content/email-campana.ts`. Este bloque los
  usa; solo si faltan los agrega (SÍ, último punto).
- **S9 · Dependencia de RF-97:** un clic en un correo de S3 escribe `correo_ultimo_clic` solo cuando el bloque 4 esté
  construido; C8 se prueba con la fila simulada y el bloque de integración prueba el camino completo.
- **S10 · El quincenal casi no tiene enlaces que cuenten** (su único enlace propio es la baja y la política, que no
  cuentan por RN-12): en la práctica, el clic que evita la pausa viene de la invitación o de un enlace del caso. Es lo
  que dice el diseño §6.4 y §6.5; no se cambia aquí.

## 7. Preguntas abiertas
- P1 · ¿Los correos de S3 se etiquetan `s3-e<n>`, como dice la Spec RF-97, o `s3-c<n>` y `s3-invita`, como dice el
  diseño §6.4 y §6.5? · **Bloquea:** no · **Se resuelve con:** Spec RF-97 (manda sobre el diseño, según su cabecera):
  `s3-e<n>` (S1). Si Sergio prefiere los del diseño, hay que cambiar también la Spec RF-97 y el bloque 4.
- P2 · La invitación cada 2 meses, ¿reemplaza al quincenal de ese turno (un correo cada 15 días en total) o se suma
  como un correo aparte? · **Bloquea:** no · **Se resuelve con:** Spec RN-25 y diseño §10, que cuidan la frecuencia:
  reemplaza (S2).

## 8. Fuera de la Spec
- Nada del issue queda fuera: lo que pide para S3 (rotación sin repetir, el bloque genérico mientras el caso no esté
  confirmado y la invitación como único cierre) está en la Spec RF-65 y §2.7.1 y en el diseño §6.4 y §6.5 que ella cita.

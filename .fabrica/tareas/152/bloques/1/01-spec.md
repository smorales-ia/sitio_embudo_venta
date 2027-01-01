# Spec · bloque 1/4 · textos de S2 y del aviso de asistencia (tarea 152)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-64 · C1». -->

- **Bloque:** 1/4 · **RF:** RF-64 · **Base:** sí

---

<!-- 01-spec-RF-64.md -->
# Spec · tarea 152 · bloque 1 · RF-64 · textos de S2, del aviso de asistencia y de `/cita/asistencia`

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #152 (tanda, bloque 1 de 4, base)

## 1. Objetivo
Dejar en `src/content/email-campana.ts` los textos literales que necesita la tanda B: los tres correos de S2
(`s2-e1`, `s2-e2` y `s2-e3`), el aviso de asistencia que le llega a Sergio y las cinco pantallas de `/cita/asistencia`,
con su prueba «tal cual» contra el diseño. Son la base: los bloques 2 (asistencia) y 3 (rama de S2) arman y envían
estos textos, pero no escriben ninguno propio.

## 2. Contexto (fuentes)
- Spec RF-64 (§2.7): S2 tiene un correo si asistió (resumen y próximos pasos) y dos si no asistió (para reagendar, con
  el enlace de `/agendar`).
- Spec §2.7.1: los textos viven en `src/content/email-campana.ts`, literales de
  `docs/campana-marketing/01-diseno-construccion.md` §6, con el mismo saludo, pie legal, baja y escape de HTML de §2.6.1,
  y las variantes por proceso principal (6). Desde ahí salen también las pantallas de `/cita/asistencia`.
- Spec §2.6.1 y `src/content/email-s1.ts`: el saludo, la firma, los bloques, el escape y el pie legal ya existen y se
  exportan para reutilizarlos (`email-s1.ts:401`), igual que hace `src/content/email-escritura.ts`.
- Spec RF-63 (§2.7): el aviso lleva el nombre, el email y dos botones, «Sí, asistió» y «No llegó».
- Diseño `docs/campana-marketing/01-diseno-construccion.md`: §6 (líneas 170 a 177: reglas de lectura, tono, `{nombre}` es
  el primer nombre, pie legal igual que en §2.6.1) · §6.1 `s2-e1` (179 a 201) · §6.2 `s2-e2` (203 a 223) · §6.3 `s2-e3`
  (225 a 245) · §6.7 aviso de asistencia (314 a 320: no es marketing y no lleva baja) · §6.8 pantallas (322 a 338).
- RO-03 (`docs/brain/reglas/tests.md`): la prueba «tal cual» compara cada texto con el documento del que de verdad
  sale. Aquí es uno solo: el diseño §6.
- Skill `reglas-proyecto` §Textos y tono: textos literales en `src/content/`, tuteo, sin exclamaciones.
- El mapa no marca ⚠ en RF-63, RF-64 ni RN-26.

## 3. Alcance
**SÍ**
- `s2-e1` (asistió): asunto con y sin nombre, vista previa, saludo, el párrafo de agradecimiento con la empresa, la lista
  numerada de 3 puntos, la frase por proceso (S1 de §6), el párrafo de cierre y la firma. Sin botón de agenda: el
  diseño no lo trae.
- `s2-e2` (no asistió, primer correo): asunto con y sin nombre, vista previa, cuerpo con «Una idea mientras tanto:» en
  negrita y el botón «Elegir otra hora» al enlace de agenda.
- `s2-e3` (no asistió, segundo correo): asunto, vista previa, cuerpo con el error común de su proceso (S2 de §6) y el
  botón «Elegir una hora» al enlace de agenda.
- Los tres correos de S2 llevan el pie legal de S1 con la baja y la política de privacidad, y escapan en el HTML lo que
  viene del lead.
- El código de cada correo (`s2-e1`, `s2-e2`, `s2-e3`), que el bloque 3 usa como `utm_content` y como etiqueta.
- El aviso de asistencia al dueño: asunto, los datos del lead con su rótulo, la hora de la cita, los dos botones y la
  línea final. Sin pie de marketing ni enlace de baja.
- Los textos de las cinco pantallas de `/cita/asistencia` (antes de marcar con sus dos botones, marcado «asistió»,
  marcado «no llegó», ya estaba marcada y enlace que no sirve). Los dos botones de la pantalla y del aviso salen del
  mismo texto.
- Exportar de `src/content/email-s1.ts` los errores del correo 3 (`ERRORES_CORREO_3`) para que `s2-e3` los reutilice
  sin copiarlos, sin cambiar ningún texto de S1.

**NO**
- Cuándo sale cada correo de S2 (2 horas después del fin, 3 días), el silencio entre la reserva y el fin de la cita,
  «sin marca no sale nada», el paso a S3 al terminar S2 o a los 15 días, y armar los enlaces de agenda con su token y sus
  UTM (`utm_source=email`, `utm_medium=s2`, `utm_content=<código>`) (→ #152 bloque 3 · RN-26 · Spec RF-64, RN-26 y
  §2.7.1; lo pide el cuerpo del issue, copiado en `docs/campana-marketing/02-plan-construccion-tandas.md:158`: «4 rama de
  S2 con s2-e1, s2-e2 y s2-e3»). Ver P5.
- El token de asistencia, cuándo se encola el aviso, la ruta `POST /api/cita/asistencia` y la pantalla
  `src/app/cita/asistencia/` que muestra estos textos (→ #152 bloque 2 · RF-63 · Spec RF-63; mismo cuerpo, misma
  línea: «2 aviso al dueño y token de asistencia · 3 POST /api/cita/asistencia y la pantalla /cita/asistencia»).
- Los textos de S3, S4 y el boletín (diseño §6.4 a §6.6) (→ #153 · Spec RF-65 y RF-66; su cuerpo, copiado en
  `docs/campana-marketing/02-plan-construccion-tandas.md:176`, pide «1 textos y rotación de casos por proceso (base)»).
- Cambiar un texto, un asunto o la lógica de S1 (`email-s1.ts`) o de la oferta `escritura` (`email-escritura.ts`).
- Escribir frases por proceso que el diseño no trae (P1, P2): ningún texto se inventa.
- Tocar la Spec, el diseño o `docs/brain/`; dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/content/email-campana.ts` | crear | textos de S2, del aviso y de las pantallas; armado de los correos y del aviso reutilizando los ayudantes de `email-s1.ts` |
| `src/content/email-campana.test.ts` | crear | pruebas de C1 a C10 |
| `src/content/email-s1.ts` | modificar | solo exportar `ERRORES_CORREO_3`; ningún texto cambia |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 152`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca `plantillas/produccion/**`).

**Del cambio** (solo lo propio de este bloque). Datos de ejemplo comunes: `DATOS` = nombre «Ana», empresa «Empresa
Prueba», proceso `documentos`, tamaño `11-50`, `enlaceAgenda` = `https://sitio-prueba.cl/agendar?t=1.abc&utm_content=s2-e2`,
`enlaceBaja` = `https://sitio-prueba.cl/email/baja?t=1.def`, `enlacePrivacidad` = `https://sitio-prueba.cl/legal/privacidad`
(la forma de `DatosCorreo` de `email-s1.ts`). Los correos se arman con `armarCorreoS2(numero, datos)` (1, 2 o 3), que
devuelve `{ asunto, vistaPrevia, texto, html }`; el aviso, con `armarAvisoAsistencia(datos)`, que devuelve
`{ asunto, texto, html }`; las pantallas son el objeto `pantallaAsistencia`.

- **C1** · Dado el diseño `docs/campana-marketing/01-diseno-construccion.md` leído del disco y normalizado (sin los
  marcadores `>` del inicio de línea, sin `**`, con `[texto](enlace)` reducido a `texto` y cada salto de línea con sus
  espacios convertido en un solo espacio) · Cuando se recorre cada texto fijo de `email-campana.ts` (asuntos, vistas
  previas, párrafos, ítems de la lista, rótulos de botón, línea final del aviso y los 11 textos de `pantallaAsistencia`),
  con `{nombre}` y `{empresa}` tal como los escribe el diseño · Entonces cada uno aparece en ese diseño normalizado; los
  textos que vienen de `email-s1.ts` (pie legal, firma, `ERRORES_CORREO_3`) no entran a esta prueba
  · **Verifica:** `src/content/email-campana.test.ts` › «RF-64 · C1 · cada texto de email-campana.ts está tal cual en el diseño §6»
- **C2** · Dado `DATOS` · Cuando se arma `armarCorreoS2(1, DATOS)` · Entonces el asunto es «Ana, lo que vimos hoy y por
  dónde partir», la vista previa es «Tu resumen en tres puntos y el siguiente paso.», el texto empieza con «Hola Ana:»,
  contiene «lo que conversamos sobre Empresa Prueba», la lista «1. La tarea que más horas te quita hoy.», «2. Cómo se
  puede hacer sin que nadie la repita a mano.» y «3. Por cuál conviene partir, y por qué esa primero.» en ese orden, la
  frase «En tu caso, el primer paso es juntar 10 documentos de los que más repites: con eso ya se puede armar la
  plantilla.», el párrafo que empieza «Si quieres avanzar, respóndeme este correo» y «Equipo iapro», y **no** contiene
  `enlaceAgenda` · **Verifica:** `src/content/email-campana.test.ts` › «RF-64 · C2 · s2-e1 asistió: resumen sin botón de agenda»
- **C3** · Dado `DATOS` con proceso `atencion`, y después con `datos`, `ventas`, `contenido`, `otro` y sin proceso ·
  Cuando se arma `armarCorreoS2(1, …)` · Entonces el texto no contiene «En tu caso, el primer paso» y, tras «3. Por cuál
  conviene partir, y por qué esa primero.», el bloque siguiente es el que empieza «Si quieres avanzar, respóndeme»
  (supuesto S1) · **Verifica:** `src/content/email-campana.test.ts` › «RF-64 · C3 · s2-e1 solo lleva la frase por proceso que el diseño escribe»
- **C4** · Dado `DATOS` · Cuando se arma `armarCorreoS2(2, DATOS)` · Entonces el asunto es «Ana, ¿lo dejamos para otro
  día?», la vista previa es «Tu hora quedó libre. Elegir otra toma un minuto.», el texto contiene «Te esperamos hoy y no
  alcanzaste a entrar. Pasa, no hay problema.», «las 3 tareas de Empresa Prueba que más horas se llevan», «Una idea
  mientras tanto: la tarea que más conviene automatizar» y «Elegir otra hora: » seguido de `enlaceAgenda`; el HTML
  contiene `<strong>Una idea mientras tanto:</strong>` y
  `href="https://sitio-prueba.cl/agendar?t=1.abc&amp;utm_content=s2-e2"` · **Verifica:** `src/content/email-campana.test.ts` › «RF-64 · C4 · s2-e2 no asistió: reagendar con el botón»
- **C5** · Dado `DATOS` con cada uno de los 6 valores de `PROCESOS` (`src/lib/lead.ts`) y sin proceso · Cuando se arma
  `armarCorreoS2(3, …)` · Entonces el asunto es «Última vez que te escribo por esto», la vista previa es «Dejo tu hora
  disponible para otra persona.», el texto contiene «No te escribo más por la reunión.», el bloque
  `ERRORES_CORREO_3[proceso].bloque` de `email-s1.ts` (el de `otro` si no hay proceso; supuesto S2), «Te voy a seguir
  escribiendo de vez en cuando» y «Elegir una hora: » seguido de `enlaceAgenda`
  · **Verifica:** `src/content/email-campana.test.ts` › «RF-64 · C5 · s2-e3 no asistió: el error común de su proceso y el último botón»
- **C6** · Dado `DATOS` con nombre «» y empresa «» · Cuando se arman los correos 1 a 3 · Entonces el texto de cada uno
  empieza con «Hola:», el asunto de `s2-e1` es «Lo que vimos hoy y por dónde partir», el de `s2-e2` es «¿Lo dejamos para
  otro día?», `s2-e1` contiene «sobre tu empresa,» y `s2-e2` contiene «las 3 tareas de tu empresa» (supuesto S3), y
  ninguno contiene la secuencia «de  », «sobre ,» ni «sobre  »
  · **Verifica:** `src/content/email-campana.test.ts` › «RF-64 · C6 · sin nombre ni empresa los textos siguen bien escritos»
- **C7** · Dado `DATOS` · Cuando se arma cada correo 1 a 3 · Entonces el texto contiene `enlaceBaja`, `enlacePrivacidad` y
  la razón social de `src/config/empresa.ts`, y el HTML contiene «date de baja con un clic» (el mismo pie de §2.6.1)
  · **Verifica:** `src/content/email-campana.test.ts` › «RF-64 · C7 · los tres correos llevan el pie legal con la baja»
- **C8** · Dado `DATOS` con nombre `<img src=x onerror="alert(1)">` y empresa `<b>Hack</b>` · Cuando se arman los correos
  1 a 3 y el aviso · Entonces ningún HTML contiene `<img src=x` ni `<b>Hack</b>` y todos contienen
  `&lt;b&gt;Hack&lt;/b&gt;` · **Verifica:** `src/content/email-campana.test.ts` › «RF-64 · C8 · escapa lo que viene del lead en el HTML»
- **C9** · Dado cada combinación de los 6 `PROCESOS` más «sin proceso», con y sin nombre y empresa · Cuando se arman los
  correos 1 a 3 y el aviso · Entonces el asunto, la vista previa y el texto no contienen `!`, `¡`, `{`, `}`,
  `[DATO REAL` ni `[Variante`; además `codigoCorreoS2(1)`, `(2)` y `(3)` devuelven `s2-e1`, `s2-e2` y `s2-e3`,
  `TOTAL_CORREOS_S2` vale 3 y `armarCorreoS2(4, DATOS)` lanza un error
  · **Verifica:** `src/content/email-campana.test.ts` › «RF-64 · C9 · sin exclamaciones ni marcadores, y solo tres correos»
- **C10** · Dado `{ nombre: "Ana", empresa: "Empresa Prueba", email: "prueba@ejemplo.cl", proceso: "documentos", tamano:
  "11-50", hora: "lunes 4 de enero, 10:00", enlaceAsistio: "https://sitio-prueba.cl/cita/asistencia?t=1.si",
  enlaceNoLlego: "https://sitio-prueba.cl/cita/asistencia?t=1.no" }` · Cuando se arma `armarAvisoAsistencia(…)` ·
  Entonces el asunto es «¿Asistió Ana de Empresa Prueba?»; el texto contiene, cada uno con su rótulo (supuesto S4),
  «Ana», «Empresa Prueba», «prueba@ejemplo.cl», «Cotizaciones, contratos o documentos», «11 a 50» (las etiquetas de
  `preguntas` de `src/content/landing.ts`) y «lunes 4 de enero, 10:00»; contiene «Sí, asistió: » seguido de
  `enlaceAsistio` y «No llegó: » seguido de `enlaceNoLlego`; su última línea es «Si no aprietas nada, no se le manda
  ningún correo.»; ni el texto ni el HTML contienen «date de baja», «Recibes este correo porque» ni `/email/baja`
  (diseño §6.7: no es marketing); y sin empresa el asunto es «¿Asistió Ana?» (supuesto S3)
  · **Verifica:** `src/content/email-campana.test.ts` › «RF-64 · C10 · el aviso de asistencia lleva los datos, los dos botones y no lleva baja»
- **C11** · Dado `pantallaAsistencia` · Cuando se leen sus cinco casos (`antes`, `asistio`, `noLlego`, `yaMarcada`,
  `invalido`) · Entonces cada uno tiene `titulo` y `texto` no vacíos; `antes.titulo` es «¿Asistió a la reunión?»,
  `yaMarcada.titulo` es «Ya estaba marcada», `invalido.titulo` es «Este enlace ya no sirve»; y `antes.botones` es
  `["Sí, asistió", "No llegó"]`, el mismo arreglo (`toBe`) que usan los botones de `armarAvisoAsistencia`
  · **Verifica:** `src/content/email-campana.test.ts` › «RF-64 · C11 · las pantallas de /cita/asistencia y los botones comparten el texto»
- **C12** · Dado el diff del bloque · Cuando se corre
  `git diff origin/dev...HEAD -- src/content/email-s1.ts ':(exclude).fabrica'` · Entonces cada línea que empieza con
  `+` o `-` (sin contar las cabeceras `+++` y `---`) contiene `ERRORES_CORREO_3`, y
  `pnpm vitest run src/content/email-s1.test.ts` termina en verde · **Verifica:** esos dos comandos (no hay prueba vitest
  que mire un diff; en esta sesión no hubo terminal para correr el primero)

## 6. Riesgos y supuestos
- **Riesgo:** ninguna escritura en la base, en HubSpot ni en n8n: son textos y funciones puras. Nada de secretos ni de
  `NEXT_PUBLIC_`. Nivel esperado del bloque: **bajo** (`src/content/**`, sin regla de `riesgo.reglas_proyecto`). La tanda
  entera sale al menos **medio** por los bloques 2 y 3 (`src/app/api/**`, `src/lib/salidas.ts`), y el plan
  (`docs/campana-marketing/02-plan-construccion-tandas.md` §1) pide tratarla como **alta** (correo saliente que el gate no
  verifica): el juicio del revisor-riesgo puede subirla, nunca bajarla. Lo subiría aquí cambiar un texto de S1 o de
  `escritura`, o tocar `content/legal/`.
- **Riesgo de producto:** estos textos los recibe una persona real cuando los bloques 2 y 3 los encolen. Por eso cada
  texto fijo pasa por C1 y ninguna frase por proceso se inventa (S1, S2).
- **S1** · La frase por proceso de `s2-e1` es la del ejemplo del diseño para `documentos` (§6.1, líneas 193 y 194). Para
  `atencion`, `datos`, `ventas`, `contenido`, `otro` y sin proceso el diseño no trae texto, así que el correo sale sin esa
  frase, como pide el propio diseño para un `[DATO REAL]` que falta: «si no hay dato se borra la frase entera» (§6, línea
  175). Fuente: diseño §6 y §6.1. Ver P1.
- **S2** · El «error común de su proceso» de `s2-e3` (§6.3, línea 236: «de los guiones de `docs/contenido/`») es el bloque
  ya aprobado de `ERRORES_CORREO_3` de `email-s1.ts` (líneas 110 a 141): sale de los mismos guiones del Pilar 3
  (`docs/contenido/guiones.md` v21, v22, v23, v25, v26 y v28) y Sergio lo aprobó con S1 el 4-dic-2026. Sin proceso va el
  de `otro`, igual que en S1 (`email-s1.ts:216`). Ver P2.
- **S3** · Sin empresa, «{empresa}» se cambia por «tu empresa» en `s2-e1` y `s2-e2`, como ya hace S1 (`email-s1.ts:183`
  a 187); sin nombre, el asunto usa la forma «Sin nombre» del diseño (§6.1 y §6.2) y el saludo es «Hola:» (S1). El
  aviso sin empresa quita « de {empresa}» del asunto. Ver P3.
- **S4** · Los rótulos del aviso son los nombres de los datos de §6.7 con mayúscula inicial («Nombre», «Empresa»,
  «Email», «Proceso principal», «Tamaño», «Hora de la cita»), como los de `avisoDueno` de `email-escritura.ts:42` a 56; el
  proceso y el tamaño se muestran con su etiqueta de `src/content/landing.ts`. La hora llega ya escrita en hora de Chile:
  la formatea el bloque 2. Ver P4.
- **S5** · El texto que trae `email-campana.ts` está en primera persona en `s2-e1` y `s2-e3` («respóndeme», «te escribo»)
  y firma «Equipo iapro»: es así en el diseño y no se corrige aquí.

## 7. Preguntas abiertas
- P1 · ¿Qué frase con «el primer paso concreto de su proceso» lleva `s2-e1` para `atencion`, `datos`, `ventas`,
  `contenido` y `otro`? El diseño solo escribe la de `documentos` · **Bloquea:** no (S1: mientras no estén, el correo sale
  sin esa frase) · **Se resuelve con:** Sergio las escribe en `docs/campana-marketing/01-diseno-construccion.md` §6.1, o
  responde en el issue que quedan así.
- P2 · ¿`s2-e3` reutiliza el error del correo 3 de S1 (puede repetir lo que la persona ya leyó si pasó por S1 antes de
  agendar) o lleva otro, más corto («en dos líneas», §6.3)? · **Bloquea:** no (S2) · **Se resuelve con:** respuesta de
  Sergio en el issue o el texto en el diseño §6.3.
- P3 · Sin empresa: ¿«tu empresa» en `s2-e1` y `s2-e2`, y el asunto del aviso «¿Asistió Ana?»? · **Bloquea:** no (S3) ·
  **Se resuelve con:** `email-s1.ts:183` a 187 (precedente aprobado).
- P4 · ¿Rótulos del aviso como en S4? · **Bloquea:** no · **Se resuelve con:** diseño §6.7 y `email-escritura.ts:42` a 56.
- P5 · Reparto de RF-64 en la tanda: este bloque lleva solo sus textos; el comportamiento que la Spec pone en RF-64 (un
  correo si asistió, dos si no, nada sin marca después de 72 horas, el paso a S3 y sus cuatro casos de
  `src/lib/correos/secuencia-diagnostico.test.ts`) tiene que estar en el SÍ de la spec de RN-26 (bloque 3), junto con el
  paso de `s2` a `s3` que dejan a #152 las specs de #151 (RF-62 y RN-24) · **Bloquea:** no · **Se resuelve con:** la tabla
  de bloques de la tanda (bloque 3, «rama de S2 y silencio hasta el fin de la cita») y el cuerpo del issue
  (`docs/campana-marketing/02-plan-construccion-tandas.md:158`).

## 8. Fuera de la Spec
- Nada del issue queda fuera: los textos de este bloque están en la Spec §2.7.1 y en el diseño §6. Solo faltan en el
  diseño las frases por proceso de P1 y P2 (no se inventan).

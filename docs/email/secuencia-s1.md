# Secuencia S1 · 7 correos para quien calificó y no agendó

28-nov-2026. Equipo: CRM y automatización, email marketing, entregabilidad, cumplimiento (ley 21.719) y arquitectura de la fábrica. Pedido de Sergio: una campaña de **7 correos** para los leads que llegan a HubSpot, con seguimiento automático y saber si los van leyendo.

Reemplaza los 4 correos de S1 de [decisiones-celular-recordatorios-email.md](../decisiones-celular-recordatorios-email.md) §3. Lo demás de esa sección sigue igual: Brevo gratis, n8n transporta, la app decide, y los segmentos S2, S3 y S4. Es parte de la tanda independiente de email marketing (issue #11, TBD-11).

Resumen:

| Tema | Decisión |
|---|---|
| Quién entra | Quien califica, marcó la casilla de marketing y lleva 2 h sin cita |
| Cuántos y cuándo | 7 correos en unas 3 semanas (mínimo 21 días), de lunes a viernes entre 9:00 y 18:00 |
| Cuándo sale | Agenda, se da de baja, rebota, lo marca como spam o pide por respuesta que no le escriban |
| Después | Si terminó los 7 sin agendar, pasa a S3: una idea o un caso cada 2 semanas (S3 se construye después, TBD-11) |
| Cómo se sabe si lee | Por el **clic**. La apertura se guarda, pero ninguna regla depende de ella |
| Dónde se ve | En HubSpot, con 9 propiedades nuevas y las vistas «Leads calientes» y «En secuencia» |
| Dónde está construido | Spec §2.6 (RF-34 a RF-39, RN-09 a RN-14): `src/lib/email/`, `src/content/email-s1.ts`, `/agendar`, `/email/baja` y el workflow `n8n/workflows/pruebas/embudo-email-envios.json` |

---

## 1. Reglas de la secuencia

### Entrada

La app decide quién entra, y solo entra quien cumple las tres condiciones:

1. `iapro_calificacion = califica`.
2. `iapro_consentimiento_marketing = true`.
3. Sin cita 2 horas después de dejar su contacto (`createdate` en HubSpot; las preguntas se responden minutos después): `iapro_cita_estado` no es `agendada`.

Nunca entra el celular: a Brevo solo viajan el email, el nombre, la empresa, el proceso principal y el tamaño.

### Calendario de envío

Los correos salen solo **de lunes a viernes, entre las 9:00 y las 18:00, hora de Chile**. Cada espera es un mínimo de días corridos desde el correo anterior **enviado**: el correo sale en la primera pasada de n8n (cada 10 minutos) dentro del horario en que ya se cumplió la espera.

| Correo | Espera mínima | Día aproximado |
|---|---|---|
| 1 | 2 h después de dejar su contacto, sin cita | d0 o d1 |
| 2 | 2 días desde el correo 1 | d2 |
| 3 | 2 días desde el correo 2 | d4 |
| 4 | 3 días desde el correo 3 | d7 |
| 5 | 3 días desde el correo 4 | d10 |
| 6 | 4 días desde el correo 5 | d14 |
| 7 | 7 días desde el correo 6 | d21 |

Ejemplo: alguien califica el martes a las 15:00. El correo 1 sale el martes a las 17:00 y el correo 2, el jueves a las 17:00. Si alguien califica el martes a las 17:00, el correo 1 sale el miércoles a las 9:00. Si califica un sábado, sale el lunes a las 9:00. Así nunca llegan dos correos con menos de 2 días entre ellos, que es el tope de la decisión de §3. Como los fines de semana corren las fechas, la serie dura 21 días o un poco más.

Solo entra quien se registró en los últimos 7 días: un lead antiguo no recibe de golpe «te falta elegir la hora».

### Salida

Antes de cada correo, la automatización revisa el estado del contacto. Sale de la secuencia apenas pasa una de estas cosas:

| Qué pasa | Cómo lo sabe | Estado que queda |
|---|---|---|
| Agenda | Webhook de Calendly (`POST /api/calendly`, ya en `dev`) → `iapro_cita_estado = agendada` | `agendo` y pasa a S2 |
| Se da de baja | Brevo | `baja` |
| Rebote duro | Brevo | `rebote` |
| Lo marca como spam | Brevo | `queja` |
| Responde pidiendo que no le escriban | Sergio lo da de baja en Brevo con un clic | `baja` |
| Recibió los 7 sin agendar | La app, al confirmar el correo 7 | `terminado` y pasa a S3 |
| 90 días sin ningún clic | La app (se construye con S3: S1 dura 3 semanas) | `pausado`: deja de recibir correos |

**Respuestas:** ningún correo pide responder, porque todos llevan a un clic y la meta es no contestar a mano. Igual, si alguien responde, la respuesta llega a contacto@iapro.cl. Si pide que no le escriban más, hay que darlo de baja en Brevo ese mismo día: es su derecho de oposición. Detectar esas respuestas en forma automática queda para después.

### El enlace para agendar

El lead ya llenó el formulario, así que el correo no lo devuelve a `/empezar` para partir de cero. Lleva a un enlace propio de la app, `…/agendar?t=<token>` (Spec RF-38).

- El token es firmado y no contiene datos personales: solo el ID del contacto en HubSpot (RN-13).
- La app reconoce al lead con el token y le muestra el calendario con su nombre y su email ya puestos. Hoy el formulario todavía pide el celular en el paso 1; cuando la pantalla propia del celular (RF-24) esté construida, `/agendar` la muestra antes del calendario.
- El lead no escribe nada dos veces.
- Las UTM del correo **no pisan** las `iapro_utm_*` del lead, que guardan de dónde llegó la primera vez (Instagram o Facebook): `/agendar` no escribe en HubSpot y la cita la guarda el webhook de Calendly. El último correo que recibió antes de agendar queda en `iapro_email_agendo_desde`.

En los textos aparece como `{enlace_agenda}`.

### UTM de cada enlace

`utm_source=email&utm_medium=s1&utm_campaign=secuencia-s1&utm_content=s1-e<n>`, donde `<n>` es el número del correo (1 a 7). Así la medición semanal separa qué correo trajo cada cita.

### Remitente y pie

- **Remitente:** «iapro», desde hola@correo.iapro.cl, y las respuestas llegan a contacto@iapro.cl. La firma es «Equipo iapro», sin la cara de nadie.
- **Por qué un subdominio (29-nov-2026):** Brevo pide que el dominio de envío no se use en otro servicio de correo, e iapro.cl ya lo usa Google Workspace. El marketing sale de `correo.iapro.cl`, autenticado en Brevo con sus propios registros (código de Brevo, 2 DKIM y DMARC). Si un envío masivo tuviera problemas, no afecta la llegada del correo diario de contacto@iapro.cl.
- **Pie de cada correo (literal):**

  > Recibes este correo porque marcaste «Quiero recibir ideas y casos de automatización por email» en el sitio de iapro. Si ya no quieres recibirlos, [date de baja con un clic]({enlace_baja}).
  >
  > [Política de privacidad]({enlace_privacidad}) · Para ejercer tus derechos sobre tus datos, escribe a contacto@iapro.cl.
  >
  > iapro SpA · San Martín 70, oficina 4, Concepción, Chile

- `{enlace_baja}` lleva a `/email/baja`, que pide apretar un botón para confirmar (RF-37). Cada correo trae además las cabeceras `List-Unsubscribe` y `List-Unsubscribe-Post`, así Gmail y otros lectores muestran su propio botón de baja en un clic.
- `{enlace_privacidad}` es `/legal/privacidad` del dominio vigente al momento del envío.
- La razón social, el domicilio y el correo de privacidad son los de `src/config/empresa.ts`.

---

## 2. Cómo se leen los textos

- `{nombre}` es la **primera palabra** del campo «Nombre» del formulario (`firstname` en HubSpot), con la primera letra en mayúscula. Si viene vacío, el saludo es «Hola:» y el asunto usa su versión sin nombre.
- `{empresa}` es el nombre de la empresa (`company`).
- **[Variante por proceso]** marca un bloque que cambia según `iapro_proceso_principal`, con sus 6 valores: `atencion`, `documentos`, `datos`, `ventas`, `contenido` y `otro`.
- **[Variante por tamaño]** cambia según `iapro_tamano_empresa`. En S1 solo hay `2-10`, `11-50`, `51-200` y `200+`, porque «Solo yo» nunca califica.
- `[DATO REAL: …]` lo completa Sergio antes del primer envío. Si no hay dato, se borra la frase completa: nunca va una cifra aproximada. Es la misma regla de los guiones.
- **Confirmar** marca un caso que Sergio tiene que confirmar, porque debe calzar con lo que iapro construyó. **Es requisito de envío:** mientras una variante no esté confirmada, ese proceso recibe el bloque genérico del mismo correo.
- **Consentimiento:** la casilla promete «ideas y casos». Por eso cada correo lleva una idea o un caso útil, y la invitación a agendar va al final, como cierre. Ningún correo es solo una invitación.
- El tono es el del proyecto: tuteo, español de Chile neutro, sin exclamaciones, sin jerga técnica y sin culpar a la persona. Nombres de clientes, nunca.

---

## 3. Los 7 correos

### Correo 1 · d0 · Te falta un paso

- **Asunto:** {nombre}, te falta elegir la hora · Sin nombre: Te falta elegir la hora de tu diagnóstico
- **Vista previa:** Tu diagnóstico está a un clic. Son 30 minutos.
- **Cuerpo:**

  > Hola {nombre}:
  >
  > Respondiste las preguntas del diagnóstico y tu empresa calza con lo que hacemos. Solo te faltó elegir la hora.
  >
  > En 30 minutos, por videollamada, revisamos contigo cómo trabaja {empresa} y te vas con un plan concreto:
  >
  > 1. Las 3 tareas que más horas le quitan a tu equipo.
  > 2. Cómo la IA puede hacer cada una.
  > 3. Por cuál te conviene partir.
  >
  > **Una idea mientras tanto:** antes de pensar en herramientas, anota durante una semana qué tareas se repiten todos los días. Esa lista suele ser el mejor punto de partida.
  >
  > Es gratis y no tienes que preparar nada técnico.
  >
  > **[Elegir mi hora]({enlace_agenda})**
  >
  > Equipo iapro

- **utm_content:** `s1-e1`

### Correo 2 · d2 · Así se ve resuelto

- **Asunto:** [Variante por proceso]
- **Vista previa:** Cómo se ve resuelto lo que hoy te quita horas.
- **Cuerpo:**

  > Hola {nombre}:
  >
  > En el formulario nos contaste qué te quita más horas. Así se ve una automatización de ese tipo.
  >
  > [Variante por proceso]
  >
  > Cada empresa tiene su forma de trabajar. Por eso partimos con un diagnóstico y no con una herramienta.
  >
  > **[Ver qué se puede hacer en {empresa}]({enlace_agenda})**
  >
  > Equipo iapro

- **Variantes por proceso:**

  | Proceso | Asunto | Bloque | Fuente |
  |---|---|---|---|
  | `atencion` | Lo que pasa con los mensajes de las once de la noche | Una empresa recibía las mismas preguntas por WhatsApp todo el día y también fuera de horario. Hoy un asistente responde lo frecuente con la información del negocio, ofrece horas y deja anotada la reserva. Lo que no sabe responder pasa a una persona, con el caso ordenado para la mañana. [DATO REAL: qué cambió, por ejemplo cuántos mensajes responde solo] | Guiones v13 y v17 · **Confirmar** |
  | `documentos` | El borrador que antes tomaba una mañana | En una notaría, cada escritura partía copiando datos a mano desde varios documentos. Hoy el borrador se arma solo con los datos del cliente y una persona lo revisa antes de firmar. Nadie firma algo que no leyó. [DATO REAL: tiempo antes y después] | Guiones v12 y v16 · **Confirmar** |
  | `datos` | Los antecedentes que nadie quería juntar | En tasaciones inmobiliarias, juntar los antecedentes de cada propiedad significaba ir de un sistema a otro y copiar en una planilla. Hoy se reúnen solos en una ficha y la persona revisa lo que falta. [DATO REAL: tiempo antes y después] | Guion v15 · **Confirmar** |
  | `ventas` | El segundo mensaje que nunca salía | En prospección, el primer contacto salía y el seguimiento se perdía entre otras tareas. Hoy la lista se arma con criterio, el primer mensaje sale a tiempo y el segundo se envía solo si no hubo respuesta. La persona entra cuando el cliente contesta. [DATO REAL: qué cambió en las respuestas o en las reuniones] | Guiones v14 y v18 · **Confirmar** |
  | `contenido` | Contenido sin partir de la hoja en blanco | Crear contenido para redes suele partir de cero cada semana. Una automatización puede ordenar las ideas en un calendario, preparar borradores con el tono de la marca y dejarlos listos para que una persona los revise y publique. La revisión humana no se salta. | Contado como posibilidad, no como caso · **Confirmar** que iapro lo ofrece |
  | `otro` | Lo que tienen en común 4 automatizaciones | Una recepcionista por WhatsApp, borradores de escrituras, antecedentes de tasaciones y seguimiento de ventas. Los cuatro casos parten igual: una tarea que se repite todas las semanas, con pasos claros, que alguien hace copiando y pegando. Si en tu empresa hay una tarea así, es una buena candidata para automatizar. | Guion v19 · **Confirmar** |
  | Genérico | Una tarea repetida, resuelta | Las tareas que mejor se automatizan se parecen: se repiten todas las semanas, siguen casi siempre los mismos pasos y alguien las hace copiando datos de un lugar a otro. Una automatización hace esa parte y deja a una persona revisando el resultado, no armándolo. | Para las variantes sin confirmar |

- **utm_content:** `s1-e2`

### Correo 3 · d4 · El error más común

- **Asunto:** [Variante por proceso]
- **Vista previa:** Antes de automatizar, conviene revisar esto.
- **Cuerpo:**

  > Hola {nombre}:
  >
  > Cuando una empresa intenta automatizar, hay un error que se repite. No es de las personas: es del orden en que se hacen las cosas.
  >
  > [Variante por proceso]
  >
  > En el diagnóstico revisamos tu proceso antes de hablar de herramientas, justamente para no caer en esto.
  >
  > **[Revisar mi proceso en 30 minutos]({enlace_agenda})**
  >
  > Equipo iapro

- **Variantes por proceso** (son criterio de iapro, no casos, así que no necesitan confirmación):

  | Proceso | Asunto | Bloque | Fuente |
  |---|---|---|---|
  | `atencion` | El asistente que no deja hablar con nadie | El error: poner un asistente que responde todo y no deja salir. El cliente pregunta algo distinto y queda dando vueltas. La corrección: definir desde el principio qué casos pasan a una persona y cómo se avisa. Un buen asistente sabe cuándo no responder. | Guion v23 |
  | `documentos` | Mandar sin revisar | El error: automatizar el documento completo y que salga directo al cliente. Un dato mal leído termina en un contrato o una cotización equivocada. La corrección: la automatización arma el borrador y una persona lo aprueba con un clic. Se ahorra el tiempo de copiar, no el de revisar. | Guion v25 |
  | `datos` | Automatizar el desorden | El error: automatizar una planilla que hoy cada persona llena a su manera. La automatización copia el desorden más rápido. La corrección: primero acordar qué datos van, dónde y en qué formato, y después automatizar. | Guion v21 |
  | `ventas` | Comprar la herramienta primero | El error: contratar un sistema de ventas antes de saber qué parte del seguimiento se cae. Se paga una herramienta que nadie usa. La corrección: mirar dónde se pierden los clientes de hoy y elegir la herramienta para ese problema. | Guion v22 |
  | `contenido` | Querer automatizarlo todo de una vez | El error: intentar automatizar ideas, textos, diseño y publicación al mismo tiempo. Nada queda bien y el equipo deja de usarlo. La corrección: partir por un solo paso, medirlo y sumar el siguiente cuando funcione. | Guion v26 |
  | `otro` | Cuando el proceso vive en la cabeza de una persona | El error: querer automatizar una tarea que solo una persona sabe hacer, sin que esté escrita. La corrección: primero se escribe el paso a paso con quien la hace. Muchas veces eso solo ya ordena el trabajo, y después se automatiza. | Guion v28 |

- **utm_content:** `s1-e3`

### Correo 4 · d7 · Haz la cuenta

- **Asunto:** ¿Cuántas horas al mes se van en esto?
- **Vista previa:** Una cuenta de 1 minuto con los números de tu empresa.
- **Cuerpo:**

  > Hola {nombre}:
  >
  > Pocas empresas saben cuánto tiempo les toma de verdad una tarea repetitiva. La cuenta es simple:
  >
  > **personas que la hacen × minutos al día × 20 días hábiles ÷ 60 = horas al mes**
  >
  > [Variante por tamaño]
  >
  > Es solo un ejemplo: tus números pueden ser otros. Lo importante es saber cuánto tiempo es, porque así se decide qué conviene automatizar primero.
  >
  > En el diagnóstico hacemos esa cuenta contigo para las 3 tareas que más horas te quitan.
  >
  > **[Hacer la cuenta con nosotros]({enlace_agenda})**
  >
  > Equipo iapro

- **Variantes por tamaño** (todas son aritmética de ejemplo, no resultados de iapro):

  | Tamaño | Bloque |
  |---|---|
  | `2-10` | Por ejemplo, si 2 personas dedican 45 minutos al día a responder las mismas preguntas o a copiar datos, son 30 horas al mes. |
  | `11-50` | Por ejemplo, si 5 personas dedican 1 hora al día a responder las mismas preguntas o a copiar datos, son 100 horas al mes. |
  | `51-200` y `200+` | Por ejemplo, si un equipo de 12 personas dedica 1 hora al día a responder las mismas preguntas o a copiar datos, son 240 horas al mes. |

  Verificación: 2 × 45 × 20 ÷ 60 = 30 h · 5 × 60 × 20 ÷ 60 = 100 h · 12 × 60 × 20 ÷ 60 = 240 h.

- **utm_content:** `s1-e4`

### Correo 5 · d10 · Qué pasa en los 30 minutos

- **Asunto:** Qué pasa en el diagnóstico (y qué no)
- **Vista previa:** Las preguntas que más nos hacen antes de agendar.
- **Cuerpo:**

  > Hola {nombre}:
  >
  > Antes de agendar, casi todos tienen las mismas dudas. Aquí van las respuestas.
  >
  > **¿Tengo que saber de tecnología?**
  > No. Hablamos de cómo trabaja tu equipo, no de herramientas ni de código.
  >
  > **¿Qué tengo que preparar?**
  > Nada. Si quieres, piensa en una o dos tareas que se repiten todas las semanas.
  >
  > **¿Me van a vender algo?**
  > El diagnóstico es gratis y te llevas el plan igual. Si después quieres que te ayudemos a implementarlo, te contamos cómo y cuánto costaría, sin compromiso.
  >
  > **¿Tengo que mostrar datos de mis clientes?**
  > No. Basta con que nos cuentes el proceso. Y una idea que sirve siempre: no pegues datos de clientes en una herramienta de IA sin revisar antes dónde quedan guardados.
  >
  > **¿Cuánto dura?**
  > 30 minutos, por videollamada, en el horario que elijas.
  >
  > **[Elegir mi hora]({enlace_agenda})**
  >
  > Equipo iapro

- **Confirmar:** que la respuesta a «¿Me van a vender algo?» calza con cómo Sergio cierra la llamada.
- **utm_content:** `s1-e5`

### Correo 6 · d14 · ¿Tu tarea está lista para automatizar?

- **Asunto:** 5 preguntas para saber si una tarea se puede automatizar
- **Vista previa:** Si respondes que sí a 3 o más, es una buena señal.
- **Cuerpo:**

  > Hola {nombre}:
  >
  > Piensa en la tarea que más horas le quita a tu equipo y responde estas 5 preguntas:
  >
  > 1. ¿Se repite todas las semanas?
  > 2. ¿Se hace casi siempre con los mismos pasos?
  > 3. ¿Alguien copia datos de un lugar a otro para hacerla?
  > 4. ¿Hay clientes esperando mientras se hace?
  > 5. Si la persona que la hace no está un día, ¿la tarea se atrasa?
  >
  > Si respondiste que sí a 3 o más, es una buena señal: esa tarea probablemente se puede automatizar, al menos en parte. Es el criterio práctico que usamos para elegir por dónde partir.
  >
  > En el diagnóstico la revisamos contigo y te decimos por dónde empezar.
  >
  > **[Revisar mi tarea en 30 minutos]({enlace_agenda})**
  >
  > Equipo iapro

- **utm_content:** `s1-e6`

### Correo 7 · d21 · Cierre de la serie

- **Asunto:** {nombre}, ¿lo dejamos para más adelante? · Sin nombre: ¿Dejamos tu diagnóstico para más adelante?
- **Vista previa:** Con este correo termina la serie sobre tu diagnóstico.
- **Cuerpo:**

  > Hola {nombre}:
  >
  > Con este correo termina la serie sobre tu diagnóstico. Te dejamos una última idea: si tuvieras que elegir una sola tarea para dejar de hacer a mano este año, ¿cuál sería? Esa es casi siempre la que conviene automatizar primero.
  >
  > Si quieres revisarla con nosotros, la agenda sigue abierta:
  >
  > **[Elegir mi hora]({enlace_agenda})**
  >
  > Si hoy no es el momento, está bien. Puedes volver a este correo cuando quieras: el botón de arriba sigue funcionando. Si prefieres no recibir más correos nuestros, puedes darte de baja abajo con un clic.
  >
  > Equipo iapro

- Después de este correo, el contacto queda `terminado`. El correo no promete una frecuencia porque S3 todavía no existe (TBD-11). Cuando se construya S3, este párrafo avisará cada cuánto llegan sus correos.
- **utm_content:** `s1-e7`

---

### Pantallas de `/agendar` y `/email/baja` (literal)

Viven en `src/content/landing.ts` (`agendaCorreo` y `bajaCorreo`).

| Pantalla | Elemento | Texto |
|---|---|---|
| `/agendar` | Título y texto | Los del paso de agenda de hoy: «Elige la hora de tu diagnóstico» y «Son 30 minutos por videollamada. Te llega la invitación a tu correo apenas reserves.» |
| `/agendar`, enlace que no sirve | Título | Este enlace ya no sirve |
| | Texto | Puede que esté incompleto. Responde las preguntas del diagnóstico y eliges tu hora al final: toma 1 minuto. |
| | Botón | Ir al diagnóstico (lleva a `/empezar`) |
| `/email/baja` | Título | ¿Dejas de recibir nuestros correos? |
| | Texto | Te escribimos ideas y casos de automatización porque lo pediste al dejar tus datos. Si ya no te sirven, confírmalo aquí. |
| | Botón | Sí, dejar de recibirlos |
| | Si falla | No pudimos completar la baja. Inténtalo de nuevo en unos minutos o escríbenos a contacto@iapro.cl. |
| | Enlace que no sirve | Este enlace no sirve para darte de baja. Escríbenos a contacto@iapro.cl y lo hacemos por ti. |
| `/email/baja`, listo | Título | Listo, ya no te escribiremos |
| | Texto | Te sacamos de la lista. Si tienes un diagnóstico agendado, igual te llegan los recordatorios de esa reunión. |

---

## 4. Seguimiento: saber si lee y qué hace

### Por qué el clic y no la apertura

La apertura se mide con una imagen invisible, y esa medición ya no es confiable:

- Apple Mail descarga las imágenes solo, para proteger la privacidad, aunque la persona nunca abra el correo.
- Gmail y otros servicios cargan las imágenes a través de su propio servidor, así que cuentan aperturas que la persona no hizo.
- Algunos lectores bloquean las imágenes, y esas aperturas reales no se cuentan.

**El clic sí es una acción de la persona.** Por eso las aperturas se guardan como referencia, pero ninguna regla de esta secuencia depende de ellas.

**Clics de robots:** en empresas, los filtros de seguridad del correo abren los enlaces antes que la persona, para revisarlos. La app descarta los clics que llegan menos de 2 minutos después del envío, y los del enlace de baja y de la política. El umbral se ajusta con los datos del primer mes. Por la misma razón, ningún enlace de los correos cambia algo con solo abrirse: la baja pide apretar un botón.

### Cómo viaja cada correo y cada evento (la app decide, n8n transporta)

Es el mismo patrón de los recordatorios de la cita. No hay automatizaciones armadas a mano en Brevo: los textos viven en el repo, con sus pruebas.

1. **Pasada.** El workflow `embudo-email-envios` de n8n llama cada 10 minutos a `POST /api/email/pendientes`, firmado con HMAC. La app guarda las salidas (quien agendó) y, en horario hábil, devuelve los correos que tocan, ya armados.
2. **Envío.** n8n envía cada correo con la API transaccional de Brevo, con la etiqueta `s1-e<n>` y las cabeceras de baja en un clic, y confirma con `POST /api/email/enviado`. La app avanza el paso en HubSpot. Si Brevo falla, n8n no confirma y la pasada siguiente lo vuelve a pedir.
3. **Eventos.** Brevo avisa cada apertura, clic, rebote duro, spam y baja **directo a la app**, en `POST /api/email/brevo`, con un token Bearer (`BREVO_WEBHOOK_TOKEN`). La app descarta los clics de robots, calcula el interés y lo escribe en HubSpot. Brevo marca aparte las aperturas por proxy, y esas no se registran.

Los webhooks entran a la app verificados (firma HMAC o Bearer) y validados con zod, como pide la skill `plataforma-automatizacion`.

### Propiedades nuevas en HubSpot

Se crean **antes** que el código, con el OK de Sergio, en el mismo grupo y con la etiqueta «Embudo iapro: …».

| Propiedad | Tipo | Valores | Para qué |
|---|---|---|---|
| `iapro_email_secuencia` | Selección | `s1`, `s2`, `s3`, `s4`, `ninguna` | En qué secuencia está |
| `iapro_email_paso` | Número | 0 a 7 | Último correo enviado |
| `iapro_email_estado` | Selección | `activo`, `terminado`, `agendo`, `baja`, `rebote`, `queja`, `pausado` | Por qué sigue o salió |
| `iapro_email_ultimo_envio` | Fecha y hora | — | Cuándo salió el último correo: de aquí se cuentan las esperas |
| `iapro_email_ultima_apertura` | Fecha y hora | — | Solo referencia (ver arriba) |
| `iapro_email_ultimo_clic` | Fecha y hora | — | Última acción real |
| `iapro_email_clics` | Número | — | Clics válidos acumulados |
| `iapro_email_agendo_desde` | Texto | `s1-e1` a `s1-e7` | El último correo que recibió antes de agendar |
| `iapro_interes` | Selección | `frio`, `tibio`, `caliente` | Lo calcula la app con la regla de abajo |

Son 9 propiedades nuevas. `iapro_asistio` (casilla), decidida en §3 para separar S2, se crea cuando se construya S2.

### Regla de interés (la calcula la app, solo con clics válidos)

| Interés | Regla |
|---|---|
| `caliente` | Hizo clic en `{enlace_agenda}`, o ya suma 2 clics o más |
| `tibio` | Hizo un primer clic en otro enlace, o era `caliente` y pasó 7 días sin clics |
| `frio` | Recién entra, o pasó 30 días sin clics |

Se recalcula con cada clic y en cada pasada de n8n. La regla es de partida: se ajusta con la medición del primer mes.

### Lo que Sergio ve en HubSpot, sin revisar nada a mano

- **Vista «Leads calientes»:** contactos con `iapro_interes = caliente` y sin `iapro_cita_estado = agendada`, ordenados por `iapro_email_ultimo_clic`. Son los que estuvieron a punto de agendar.
- **Vista «En secuencia»:** `iapro_email_estado = activo`, con la columna `iapro_email_paso`. Muestra en qué correo va cada uno.
- **Ficha de cada contacto:** las propiedades dicen en qué correo va, cuándo hizo clic por última vez y si sigue o salió.

Las vistas se crean en HubSpot, en el plan gratis, con filtros sobre esas propiedades.

### Limpieza de la lista

Cuando se construya S3: si alguien pasa 90 días sin un clic válido, pasa a `pausado` y deja de recibir correos. Así se protege la reputación del correo de iapro.cl: enviarle a quien nunca reacciona baja la llegada a la bandeja de entrada de todos. Se cuentan solo los clics, porque con las aperturas infladas la limpieza nunca pausaría a nadie.

---

## 5. Medición semanal

Va en el tablero semanal del roadmap, separada por correo (`s1-e1` a `s1-e7`) y por segmento.

| Indicador | Cómo se lee | Alerta |
|---|---|---|
| Entregados | Enviados menos rebotes | — |
| Tasa de clic | Clics válidos únicos ÷ entregados | Bajo 1 % en un correo durante 2 semanas: cambiar su asunto o su contenido |
| Citas desde el email | Citas con `iapro_email_agendo_desde`, por correo | Es el indicador que importa |
| Bajas | Bajas ÷ entregados | Sobre 1 % por envío: revisar la frecuencia o el correo |
| Marcas de spam | Quejas ÷ entregados | Según la guía de Google para remitentes, sobre 0,1 % hay que revisar y sobre 0,3 % Gmail empieza a castigar el dominio: se pausa la secuencia |
| Rebotes duros | Rebotes ÷ enviados | Sobre 2 %: revisar la validación del email en el formulario |
| Aperturas | Solo referencia | Ninguna decisión depende de esto |
| Consentimiento | Leads con la casilla marcada ÷ leads del paso 1 | Bajo 40 %: revisar el texto de la casilla. Quien no la marca no recibe ningún correo |

---

## 6. Antes del primer envío

Hecho:

- `HUBSPOT_TOKEN` en Railway production (Spec TBD-02, cerrado el 26-nov-2026).
- RF y reglas en la Spec (§2.6), el código de la app con sus pruebas, el workflow de n8n y Brevo en la política de privacidad (TBD-12). Mergeado en `dev` el 28-nov-2026 (PR #24).
- Las 9 propiedades de §4 en HubSpot (28-nov-2026). Con ellas, el plan gratis va en 9 de 10 propiedades personalizadas: queda 1, para `iapro_asistio` cuando se construya S2.
- En producción desde el 28-nov-2026 (PR #29, de `dev` a `main`), con el webhook de Calendly.
- Cuenta de Brevo con correo @iapro.cl y teléfono verificado (29-nov-2026).
- Los 4 registros DNS de `correo.iapro.cl` (tabla de abajo) en Cloudflare; Brevo marca el dominio «Autentificado» y el
  remitente «iapro» <hola@correo.iapro.cl> «Verificado», con DKIM y DMARC (4-dic-2026). La clave API está en n8n iapro ·
  PRODUCCIÓN (`BREVO_API_KEY`, 30-nov-2026).
- `BREVO_WEBHOOK_TOKEN` en la app (Railway lo generó con `${{secret(48)}}`) y el webhook saliente de Brevo «iapro embudo -
  eventos de email» hacia `https://iapro.cl/api/email/brevo`, autenticado con ese token y con los eventos Primera apertura,
  Abierto, Abertura única, Clicado, Hard bounce, Queja y Suscripción cancelada (4-dic-2026). Sin el token, la ruta responde 401.
- En n8n iapro · PRODUCCIÓN, la variable `EMAIL_REMITENTE_MARKETING` = `hola@correo.iapro.cl` y el workflow
  `embudo-email-envios` importado **sin publicar** (4-dic-2026).

Falta, en este orden:

| # | Qué | Quién |
|---|---|---|
| 1 | Confirmar los 6 casos del correo 2 (`CASOS_CORREO_2` en `src/content/email-s1.ts`): el que sea real pasa a `confirmado: true`. Lo que no se confirme sale con el bloque genérico | 🔴 Sergio confirma; el equipo edita |
| 2 | Visto bueno de Sergio a los 7 correos y publicar `embudo-email-envios` en n8n iapro · PRODUCCIÓN. Antes de eso no sale ningún correo | 🔴 Sergio aprueba; el equipo publica |
| 3 | Con el primer correo real, revisar en los logs del sitio que `/api/email/brevo` responda 200 (si responde 401, el token pegado en Brevo no coincide) | El equipo |

### Registros DNS de `correo.iapro.cl` (los entregó Brevo el 29-nov-2026)

No son secretos: quedan publicados en el DNS. En Cloudflare el «Nombre» va sin `.iapro.cl` al final, igual que en la tabla, y los CNAME van con la nube gris (solo DNS), sin proxy.

| Tipo | Nombre | Valor |
|---|---|---|
| TXT | `correo` | `brevo-code:9f96dcf0285adf135f45f13f670b8076` |
| CNAME | `brevo1._domainkey.correo` | `b1.correo-iapro-cl.dkim.brevo.com` |
| CNAME | `brevo2._domainkey.correo` | `b2.correo-iapro-cl.dkim.brevo.com` |
| TXT | `_dmarc.correo` | `v=DMARC1; p=none; rua=mailto:rua@dmarc.brevo.com` |

**Aparte, para el correo diario de iapro.cl:** el SPF de iapro.cl decía `v=spf1 include:spf.titan.email ~all`, aunque el correo está en Google Workspace. Al pasar el DNS a Cloudflare (3-dic-2026) quedó `v=spf1 include:_spf.google.com ~all`, que es lo correcto: no hay nada que hacer.

El plan gratis de Brevo agrega su logo al pie de cada correo y permite 300 envíos al día. La app pide como máximo 50 por pasada, así que alcanza de sobra para el volumen del Peldaño 1.

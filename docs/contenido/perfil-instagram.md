# Perfil que convierte: Instagram, Facebook y ManyChat

> **Nota (14-dic-2026):** el comentario → DM ya no se hace con ManyChat sino con n8n + API de Meta (Spec 0.4.0 RF-59, decisión D4 de `docs/embudo-escritura/01-diseno-construccion.md`). Lo demás de este documento sigue vigente.

Roadmap 80/20, **Fase 2** (entregables 2.2 a 2.8). Spec: TBD-05 (comentario → DM con ManyChat). Tanda 3 de [decisiones-equipo.md](../decisiones-equipo.md).

Todo lo de este documento está listo para copiar y pegar. Donde falta un dato real queda `[[FALTA: …]]`: no se publica nada con esa marca puesta. Al final están los [pasos en orden](#7-checklist-para-sergio) y las [preguntas abiertas](#preguntas-abiertas-para-sergio).

**Qué vendemos en todo el perfil:** el Diagnóstico de automatización con IA. Gratis, 30 minutos, por videollamada. La persona se lleva los 3 procesos de su empresa que más horas le quitan, qué automatización con IA resuelve cada uno y por cuál conviene empezar. No es una demo de venta de un software ni un curso.

**A quién le hablamos:** dueños y gerentes de pymes chilenas de servicios, de 2 a 200 personas, que pierden horas cada semana en tareas repetitivas y quieren resolverlo en los próximos 3 meses.

**Reglas de todo el perfil** (skill `reglas-proyecto` y pilares del motor de contenido):

- Tuteo, español de Chile neutro, sin jerga técnica, sin signos de exclamación, sin emojis o con uno como máximo.
- La promesa y la etiqueta son las mismas de la landing (`src/content/landing.ts`), palabra por palabra, para que quien llegue a `/empezar` reconozca lo que vio.
- Un solo destino: `/empezar`. Ningún otro enlace en la bio, los DMs ni el botón de Facebook.
- Ley 21.719: el CTA pide **solo la palabra DIAGNÓSTICO**. Nunca se pide el rubro, el teléfono ni el correo en comentarios o DMs; los datos se piden en la landing, con la casilla de privacidad. Si alguien deja datos personales en un comentario, se oculta el comentario.
- Sin nombres, logos ni capturas de clientes mientras no haya permiso por escrito. Los casos se cuentan por rubro.
- Nunca se inventa un número, un testimonio ni un resultado.

---

## Enlaces con UTM

Dominio de producción hoy: `https://sitioembudoventa-production.up.railway.app`.

> **`go.iapro.cl` sigue sin confirmar** (roadmap 1.4, Spec TBD-03): necesita sacar el DNS de HostGator. Mientras tanto se usa el dominio de Railway. Cuando `go.iapro.cl` funcione, hay que cambiar el dominio en todos los lugares de esta tabla (columna «Dónde se pega»). La ruta y los UTM no cambian.

| Uso | Enlace completo | Dónde se pega |
|---|---|---|
| Bio de Instagram | `https://sitioembudoventa-production.up.railway.app/empezar?utm_source=ig_bio&utm_medium=social` | Instagram → Editar perfil → Enlaces |
| DM por comentario en un Reel | `https://sitioembudoventa-production.up.railway.app/empezar?utm_source=ig_dm&utm_medium=social&utm_content=vNN` | ManyChat, una automatización por Reel (`vNN` = id del video, `v01` a `v30`) |
| DM por comentario en el post fijado 1 | `https://sitioembudoventa-production.up.railway.app/empezar?utm_source=ig_dm&utm_medium=social&utm_content=fijado1` | ManyChat, automatización «Fijado 1» |
| DM por comentario en el post fijado 2 | `https://sitioembudoventa-production.up.railway.app/empezar?utm_source=ig_dm&utm_medium=social&utm_content=fijado2` | ManyChat, automatización «Fijado 2» |
| DM por comentario en el post fijado 3 | `https://sitioembudoventa-production.up.railway.app/empezar?utm_source=ig_dm&utm_medium=social&utm_content=fijado3` | ManyChat, automatización «Fijado 3» |
| Respuesta a un DM nuevo en Instagram | `https://sitioembudoventa-production.up.railway.app/empezar?utm_source=ig_dm&utm_medium=social&utm_content=dm-nuevo` | ManyChat → Default Reply |
| Historias de la destacada «Diagnóstico» | `https://sitioembudoventa-production.up.railway.app/empezar?utm_source=ig_historia&utm_medium=social&utm_content=destacada-diagnostico` | Sticker de enlace de la historia |
| Historias de la destacada «Casos» | `https://sitioembudoventa-production.up.railway.app/empezar?utm_source=ig_historia&utm_medium=social&utm_content=destacada-casos` | Sticker de enlace de la historia |
| Historias de la destacada «Preguntas frecuentes» | `https://sitioembudoventa-production.up.railway.app/empezar?utm_source=ig_historia&utm_medium=social&utm_content=destacada-preguntas` | Sticker de enlace de la historia |
| Botón «Reservar» de Facebook | `https://sitioembudoventa-production.up.railway.app/empezar?utm_source=fb_reservar&utm_medium=social` | Página de Facebook → botón de acción |
| Respuesta a un mensaje nuevo en Facebook | `https://sitioembudoventa-production.up.railway.app/empezar?utm_source=fb_dm&utm_medium=social&utm_content=dm-nuevo` | Meta Business Suite → respuesta instantánea |
| Banner del sitio web | `https://sitioembudoventa-production.up.railway.app/empezar?utm_source=sitio_web&utm_medium=referral&utm_content=banner` | Sitio web (ver [sección 6](#6-banner-hacia-empezar-para-el-sitio-web-28)) |

Reglas de los enlaces:

- Solo UTM en la URL. Nunca el nombre, el usuario de Instagram ni otro dato de la persona.
- `utm_content` sin espacios, sin tildes y en minúsculas. Cada Reel tiene su propia automatización con su propio `utm_content`; si una automatización sirve a varias publicaciones se pierde el dato de qué video trajo a la persona.
- La app lee los UTM al entrar a `/empezar`, los guarda 30 días en el navegador y los deja en el contacto de HubSpot (`iapro_utm_source`, `iapro_utm_medium`, `iapro_utm_content`). La métrica de la semana se separa por `utm_content`.

> **Ojo, convención por cerrar:** la plantilla de guion del motor de contenido (PR #6, `docs/contenido/plantilla-guion.md`) propone para el DM `utm_source=ig&utm_medium=dm&utm_content=vNN`. Este documento usa `utm_source=ig_dm&utm_medium=social`, que es lo que pide el roadmap para la bio (`ig_bio`). Las dos sirven, pero tiene que quedar **una sola** antes de crear la primera automatización en ManyChat; si no, la métrica se parte en dos. Está en las [preguntas abiertas](#preguntas-abiertas-para-sergio).

---

## 1. Bio (2.3)

Instagram acepta hasta 150 caracteres en la presentación. Las tres variantes caben (los saltos de línea cuentan como un carácter). Elige una y pégala tal cual, con sus saltos de línea.

**Variante A (recomendada): promesa de la landing**

```text
Descubre qué tareas de tu empresa puede hacer la IA por ti.
Diagnóstico gratuito · 30 minutos · por videollamada
Agenda el tuyo aquí ↓
```

134 caracteres. Repite el titular y la etiqueta de `/empezar`: quien toca el enlace ve lo mismo arriba de la landing.

**Variante B: el dolor primero**

```text
¿Tu equipo pierde horas en WhatsApp, cotizaciones o planillas?
Te mostramos qué puede hacer la IA.
Diagnóstico gratuito de 30 min ↓
```

131 caracteres. Nombra las tareas de la pregunta «¿Qué te quita más horas hoy?» del formulario.

**Variante C: lo que se lleva y la palabra clave**

```text
IA para pymes de servicios.
En 30 min te decimos qué 3 procesos automatizar y por dónde empezar.
Gratis. Comenta DIAGNÓSTICO o agenda aquí ↓
```

140 caracteres. Úsala cuando todos los Reels publicados tengan su automatización en ManyChat, porque invita a comentar en cualquiera.

**Los demás campos del perfil**

| Campo | Qué poner |
|---|---|
| Nombre (el texto en negrita, entra en la búsqueda de Instagram) | `iapro · Automatización con IA` |
| Usuario | `@iapro.cl` (no cambia) |
| Categoría | La más cercana a consultoría para empresas que ofrezca Instagram (por ejemplo «Servicio de consultoría» o «Servicio empresarial») |
| Enlace | Uno solo: el de la bio de la tabla de enlaces, con título `Agenda tu diagnóstico gratis` |
| Botones de contacto (correo, llamar) | Ninguno por ahora: el único camino es el enlace. Ver pregunta abierta sobre el correo de contacto |

---

## 2. Tres posts fijados (2.4)

Carruseles de 1080 × 1350 px (4:5), sin cara, sin fotos de personas. Texto grande y una idea por lámina. Se diseñan en Canva con el wordmark «iapro» en texto mientras no haya logo en SVG.

Orden en el perfil, de izquierda a derecha: **1. Qué es el Diagnóstico · 2. Un caso · 3. Cómo agendar.** Instagram pone primero el último que fijas, así que se fijan en orden inverso: primero el 3, después el 2 y al final el 1.

Cada post tiene su propia automatización en ManyChat (`fijado1`, `fijado2`, `fijado3`), igual que un Reel. Caption sin enlaces: Instagram no los vuelve clicables y el DM los reemplaza.

### Post fijado 1 · Qué es el Diagnóstico

| Lámina | Texto grande | Texto chico |
|---|---|---|
| 1 (portada) | Descubre qué tareas de tu empresa puede hacer la IA por ti | Diagnóstico gratuito · 30 minutos · por videollamada |
| 2 | ¿Tu equipo pierde horas en esto? | Responder clientes por WhatsApp o correo · Cotizaciones, contratos o documentos · Ingresar datos y mantener planillas · Prospectar y hacer seguimiento de ventas |
| 3 | En 30 minutos revisamos tus procesos contigo | Por videollamada, con tu forma de trabajar de hoy |
| 4 | Te llevas tres cosas | 1. Los 3 procesos que más horas te quitan · 2. Cómo automatizar cada uno · 3. Por dónde empezar |
| 5 | Lo que no es | No es una demo de venta de un software. No es un curso. |
| 6 | Para quién es | Dueños y gerentes de empresas de servicios con equipo: inmobiliarias, estudios jurídicos y notarías, clínicas y consultas, distribuidoras, agencias y servicios |
| 7 (CTA) | Comenta DIAGNÓSTICO | Te enviamos el enlace para agendar · Diagnóstico gratuito · 30 min · por videollamada |

**Caption**

```text
Descubre qué tareas de tu empresa puede hacer la IA por ti.
En 30 minutos revisamos tus procesos contigo y te llevas los 3 que más horas te quitan, cómo automatizar cada uno y por dónde empezar.
Comenta DIAGNÓSTICO y te enviamos el enlace para agendar tu diagnóstico gratuito de 30 minutos.
```

### Post fijado 2 · Un caso

Hay dos casos con proyecto real: tasaciones (VProperty) y escrituras notariales (Fábrica Andrés). Se cuenta **uno** y por rubro, sin el nombre del cliente salvo que haya permiso por escrito. Abajo va con tasaciones; si se elige el de la notaría, se cambia el rubro de la lámina 1 y se completan los mismos `[[FALTA]]`.

Cada `[[FALTA]]` lo completa Sergio con un dato real. Si no hay dato, **se borra la lámina entera**, no se reemplaza por una cifra aproximada.

| Lámina | Texto grande | Texto chico |
|---|---|---|
| 1 (portada) | Así automatizó una empresa de tasaciones `[[FALTA: la tarea automatizada, en palabras de dueño, por ejemplo «el armado de sus informes»]]` | Caso real · contado por rubro |
| 2 | Antes | `[[FALTA: cómo se hacía la tarea a mano y quién la hacía]]` |
| 3 | Lo que costaba | `[[FALTA: tiempo, errores o atrasos que causaba; solo si es un dato confirmado]]` |
| 4 | Después | `[[FALTA: qué hace hoy la automatización, en pasos simples]]` |
| 5 | Quién revisa | `[[FALTA: confirmar si una persona revisa el resultado antes de enviarlo; si no aplica, se borra la lámina]]` |
| 6 | El resultado | `[[FALTA: resultado medido y confirmado por el cliente; si no hay, se borra la lámina]]` |
| 7 (CTA) | ¿Qué se podría automatizar en tu empresa? | Comenta DIAGNÓSTICO y te enviamos el enlace · Diagnóstico gratuito · 30 min · por videollamada |

Reglas del caso: imágenes recreadas con datos ficticios (nunca un documento real del cliente, ni borroso), sin logos ni capturas del cliente, sin «resultados garantizados».

**Caption**

```text
Una empresa de tasaciones dejó de [[FALTA: la tarea, en una frase]].
En el carrusel ves cómo se hacía antes y cómo funciona hoy.
Comenta DIAGNÓSTICO y te enviamos el enlace para agendar tu diagnóstico gratuito de 30 minutos.
```

### Post fijado 3 · Cómo agendar

| Lámina | Texto grande | Texto chico |
|---|---|---|
| 1 (portada) | Cómo agendar tu diagnóstico gratuito | 4 pasos · 30 minutos · por videollamada |
| 2 | 1. Comenta DIAGNÓSTICO | En esta publicación o en cualquier Reel. Te llega el enlace por mensaje. También está en la bio |
| 3 | 2. Deja tus datos y responde 4 preguntas cortas | Tu rol, cuántas personas trabajan en tu empresa, qué te quita más horas y cuándo te gustaría tenerlo resuelto |
| 4 | 3. Elige la hora de tu diagnóstico | Son 30 minutos por videollamada. Te llega la invitación a tu correo apenas reserves |
| 5 | 4. Antes de la llamada | Piensa en la tarea que más te gustaría dejar de hacer |
| 6 | Tus datos, cuidados | Los usamos según nuestra política de privacidad (ley 21.719). Los correos con ideas y casos son opcionales |
| 7 (CTA) | Comenta DIAGNÓSTICO | Te enviamos el enlace para agendar · Diagnóstico gratuito · 30 min · por videollamada |

Los textos de las láminas 3 y 4 son los de la landing: las cuatro preguntas del formulario y el texto del paso de agenda.

**Caption**

```text
Agendar tu diagnóstico toma unos minutos y no necesitas preparar nada técnico.
En el carrusel están los 4 pasos, desde el comentario hasta la videollamada.
Comenta DIAGNÓSTICO y te enviamos el enlace para agendar tu diagnóstico gratuito de 30 minutos.
```

---

## 3. Destacadas (2.5)

Historias de 1080 × 1920 px. Texto en el tercio central (Instagram tapa los bordes de arriba y abajo). Cada historia con CTA lleva el **sticker de enlace** con el enlace de su destacada (tabla de enlaces) y el texto del sticker `Agenda tu diagnóstico`.

Portadas de las destacadas: fondo de un solo color de la marca y una palabra corta encima, sin íconos de personas. Orden en el perfil: Diagnóstico · Casos · Preguntas.

### Destacada «Diagnóstico»

Nombre de la destacada: `Diagnóstico`

| Historia | Texto | Objeción que responde | Sticker de enlace |
|---|---|---|---|
| 1 | Descubre qué tareas de tu empresa puede hacer la IA por ti. Diagnóstico gratuito · 30 minutos · por videollamada | «¿Qué es esto?» | No |
| 2 | En 30 minutos revisamos tus procesos contigo. Te llevas los 3 que más horas te quitan, cómo automatizar cada uno y por dónde empezar | «¿Qué saco yo de la llamada?» | No |
| 3 | Es gratis. No es una demo de venta de un software ni un curso | «Me van a querer vender algo» | No |
| 4 | Es para dueños y gerentes de empresas de servicios con equipo y con ganas de resolverlo en los próximos meses | «¿Sirve para mi empresa?» | No |
| 5 | Agenda en unos minutos: dejas tus datos, respondes 4 preguntas y eliges la hora | «Debe ser complicado agendar» | Sí |

### Destacada «Casos»

Nombre de la destacada: `Casos`

Una historia por caso real, contado por rubro. Son los cuatro casos que nombran los pilares de contenido. Una historia con `[[FALTA]]` sin completar no se sube.

| Historia | Texto | Objeción que responde | Sticker de enlace |
|---|---|---|---|
| 1 | Casos reales, contados por rubro. Sin nombres de clientes | «¿Le ha funcionado a alguien?» | No |
| 2 | Tasaciones inmobiliarias: `[[FALTA: antes y después en una frase cada uno]]` | «¿Funciona en una inmobiliaria?» | No |
| 3 | Escrituras notariales: `[[FALTA: antes y después en una frase cada uno]]` | «¿Funciona en un estudio jurídico o notaría?» | No |
| 4 | Recepcionista por WhatsApp: `[[FALTA: rubro del cliente, antes y después en una frase cada uno]]` | «¿Y si mis clientes escriben fuera de horario?» | No |
| 5 | Prospección B2B: `[[FALTA: rubro del cliente, antes y después en una frase cada uno]]` | «¿Sirve para vender, no solo para atender?» | No |
| 6 | ¿Qué se podría automatizar en tu empresa? Lo vemos en 30 minutos, gratis | — | Sí |

Cuando se publique el carrusel del post fijado 2, se agrega a esta destacada como historia (compartir la publicación en tu historia).

### Destacada «Preguntas frecuentes»

Nombre de la destacada: `Preguntas` (Instagram corta los nombres largos debajo del círculo).

Una pregunta por historia: la pregunta arriba en grande y la respuesta abajo.

| Historia | Pregunta | Respuesta | Objeción |
|---|---|---|---|
| 1 | ¿Es gratis de verdad? | Sí. El diagnóstico es gratuito y dura 30 minutos | Precio |
| 2 | ¿Me van a vender un software? | No. No es una demo de venta de un software ni un curso. Revisamos tus procesos y te decimos qué conviene automatizar | Desconfianza |
| 3 | No sé nada de tecnología. ¿Me sirve igual? | Sí. Hablamos de tus tareas de todos los días, no de herramientas | Miedo a lo técnico |
| 4 | Mi empresa es chica. ¿Vale la pena? | El diagnóstico está pensado para equipos de 2 a 200 personas. Si trabajas solo, todavía no es el momento: te conviene seguirnos y ver casos | «Somos muy chicos» |
| 5 | ¿Qué tengo que preparar? | Nada técnico. Piensa en la tarea que más te gustaría dejar de hacer | Falta de tiempo |
| 6 | ¿Cómo es la llamada? | Son 30 minutos por videollamada. Te llega la invitación a tu correo apenas reserves | Logística |
| 7 | ¿Qué pasa con mis datos? | Los usamos según nuestra política de privacidad (ley 21.719). Nunca te pedimos datos por comentario ni por mensaje: solo en el formulario, con tu autorización | Privacidad |
| 8 | ¿Y si quiero implementar lo que salga? | En el diagnóstico vemos por cuál proceso conviene empezar. Si quieres seguir, te contamos cómo sería la implementación | «¿Y después qué?» |
| 9 | ¿Cómo agendo? | Toca el enlace o comenta DIAGNÓSTICO en cualquier Reel | — (con sticker de enlace) |

La respuesta 4 sigue la regla de descarte de la landing: con tamaño «Solo yo» el formulario muestra «Todavía no es el momento, y está bien».

---

## 4. Comentario → DM con ManyChat (2.6)

Se configura en ManyChat, no en este repo (skill `plataforma-automatizacion`). Reglas que vienen de esa skill:

- ManyChat **transporta**, no decide: solo manda el enlace. Quién califica lo decide el formulario de `/empezar`.
- Todo enlace que se manda lleva sus UTM y su `utm_content`. Ningún dato personal va en la URL.
- Cada flujo nuevo necesita tu OK antes de crearse. Si algún día se exporta un flujo al repo, va sin credenciales.

Los nombres de botones van en inglés porque es el idioma por defecto de ManyChat; si tu cuenta está en español, el botón está en el mismo lugar con el nombre traducido.

### 4.1 Automatización base (se repite por cada Reel y cada post fijado)

Nombre en ManyChat: `Reel v01 · DIAGNÓSTICO` (o `Fijado 1 · DIAGNÓSTICO`).

**Disparador**

| Ajuste | Valor |
|---|---|
| Canal y disparador | Instagram → **Post or Reel Comments** (comentarios en una publicación o Reel) |
| Publicación | **Specific Post or Reel** y eliges el Reel. Si la automatización se arma antes de publicar, **Next Post or Reel** (si tu cuenta lo ofrece) |
| Palabra clave | Comentario que **contiene** cualquiera de estas: `DIAGNÓSTICO` · `DIAGNOSTICO` · `diagnóstico` · `diagnostico` · `Diagnóstico` · `Diagnostico` |
| Respuesta pública al comentario | Activada, con las 4 variantes de abajo (ManyChat elige una al azar, así no parece copiada) |
| Pedir que te siga antes de mandar el enlace | **Desactivado**: suma un paso y en B2B espanta |

**Respuesta pública al comentario** (4 variantes, una por línea):

```text
Te lo enviamos por mensaje. Si no lo ves, revisa tus solicitudes de mensajes.
Listo, te escribimos por mensaje con el enlace.
Te mandamos el enlace por mensaje para que agendes tu diagnóstico.
Gracias por comentar. Te llega el enlace por mensaje.
```

**Mensaje de apertura** (el primer DM, con botón):

```text
Hola, gracias por comentar.
Te mando el enlace para agendar tu Diagnóstico gratuito de automatización con IA. Toca el botón de abajo.
```

Botón: `Quiero el enlace` (Instagram corta los botones de más de 20 caracteres).

Por qué un mensaje de apertura y no el enlace altiro: Meta deja mandar **un solo** mensaje privado a quien comenta, hasta que la persona responde. Cuando toca el botón se abre la conversación por 24 horas y recién ahí se puede mandar el enlace y, si no hace clic, el seguimiento. Sin este paso no hay seguimiento posible.

**Mensaje con el enlace** (se manda al tocar «Quiero el enlace»):

```text
Aquí está. En 30 minutos por videollamada revisamos tus procesos contigo y te llevas los 3 que más horas te quitan, cómo automatizar cada uno y por dónde empezar.
Primero dejas tus datos y respondes 4 preguntas cortas; después eliges la hora.
```

Botón con enlace: `Agendar diagnóstico` → abre el enlace del DM de la tabla, con el `utm_content` de **ese** Reel o post (por ejemplo `utm_content=v01`).

En el mismo botón, acción **Add Tag** `clic_enlace`. Así ManyChat sabe quién hizo clic y no le manda el seguimiento.

**Seguimiento si no hace clic**

| Paso | Ajuste |
|---|---|
| Espera | **Smart Delay** de 22 horas (tiene que quedar dentro de las 24 horas que abre el botón) |
| Condición | **Condition**: la persona **no** tiene la etiqueta `clic_enlace` |
| Si no la tiene | Manda el mensaje de abajo. Uno solo, nunca dos |
| Si la tiene | Fin |

```text
Te dejo de nuevo el enlace por si no alcanzaste a verlo. Son 30 minutos, gratis y por videollamada, y te llevas los 3 procesos que más horas le quitan a tu empresa.
```

Botón con enlace: `Agendar diagnóstico` → el mismo enlace del mensaje anterior (mismo `utm_content`), con la misma acción **Add Tag** `clic_enlace`.

### 4.2 Una automatización por publicación

1. Arma la primera (`Reel v01 · DIAGNÓSTICO`) completa y pruébala (ver 4.3).
2. Para cada Reel nuevo: en la lista de automatizaciones, menú **⋯** → **Duplicate**.
3. En la copia cambia solo tres cosas: el nombre (`Reel v02 · DIAGNÓSTICO`), la publicación del disparador y el `utm_content` del enlace en **los dos** botones (`v02`).
4. Los tres posts fijados se arman igual, con `fijado1`, `fijado2` y `fijado3`.

### 4.3 Prueba antes de dar por lista una automatización

Con una cuenta de Instagram que no sea la de iapro:

- [ ] Comentar `diagnostico` (sin tilde y en minúscula) en el Reel.
- [ ] Aparece una de las respuestas públicas bajo el comentario.
- [ ] Llega el mensaje de apertura (puede llegar a «Solicitudes de mensajes»).
- [ ] Al tocar «Quiero el enlace» llega el mensaje con el botón «Agendar diagnóstico».
- [ ] El botón abre `/empezar` y la dirección del navegador muestra `utm_content=` con el id correcto.
- [ ] Comentar otra palabra no dispara nada.
- [ ] Borrar el comentario de prueba al terminar.

---

## 5. Respuesta a DMs nuevos y botón «Reservar» de Facebook (2.7)

### 5.1 Instagram: respuesta automática a un DM nuevo

Se hace en ManyChat, no en Meta Business Suite, para que no lleguen dos respuestas al mismo mensaje. Si tienes activada una respuesta automática de Instagram en Business Suite, se apaga.

ManyChat → Automation → **Default Reply** (Instagram). Si te da a elegir la frecuencia, que se mande **una vez cada 24 horas** por persona, no a cada mensaje.

```text
Hola, gracias por escribir a iapro.
Si quieres saber qué tareas de tu empresa puede hacer la IA por ti, agenda aquí tu Diagnóstico gratuito: son 30 minutos por videollamada.
[[FALTA: qué decir sobre los mensajes de otros temas; ver pregunta abierta 6]]
```

Botón con enlace: `Agendar diagnóstico` → enlace «Respuesta a un DM nuevo en Instagram» (`utm_content=dm-nuevo`).

Para la última línea hay dos opciones, según cómo respondas la pregunta abierta 6:

- Si nadie va a leer los mensajes: `Si tu consulta es de otro tema, escríbenos a [[FALTA: correo de contacto que funcione]].`
- Si alguien los revisa: `Si tu consulta es de otro tema, déjala aquí y te respondemos por este mismo chat.`

### 5.2 Facebook: respuesta instantánea en Messenger

Meta Business Suite → **Bandeja de entrada** → **Automatizaciones** → **Respuesta instantánea** → activarla para Messenger y pegar:

```text
Hola, gracias por escribir a iapro.
Si quieres saber qué tareas de tu empresa puede hacer la IA por ti, agenda tu Diagnóstico gratuito de 30 minutos por videollamada aquí:
https://sitioembudoventa-production.up.railway.app/empezar?utm_source=fb_dm&utm_medium=social&utm_content=dm-nuevo
```

La respuesta instantánea de Messenger no tiene botón: el enlace va escrito. La última línea de otros temas es la misma de 5.1.

### 5.3 Facebook: botón «Reservar»

En la página de Facebook de iapro, debajo de la portada: **Agregar botón** (o **Editar botón** si ya hay uno) → **Reservar** → la opción de llevar a un sitio web → pega el enlace «Botón Reservar de Facebook» de la tabla (`utm_source=fb_reservar`). Si Facebook no ofrece «Reservar» con enlace externo, usa **Más información** con el mismo enlace.

---

## 6. Banner hacia `/empezar` para el sitio web (2.8)

Solo el texto. Hoy `iapro.cl` está suspendido en HostGator y la decisión del equipo es **no revivir el sitio viejo**: cuando el DNS pase a Cloudflare, `iapro.cl` apunta a esta misma app con una portada simple que lleva a `/empezar`. Este banner sirve para cualquier sitio que hoy esté en línea (ver pregunta abierta 7) y como texto de esa portada.

**Barra superior (una línea)**

```text
Diagnóstico gratuito de automatización con IA · 30 minutos · por videollamada   [Agendar diagnóstico]
```

**Banner en la portada**

```text
Título: Descubre qué tareas de tu empresa puede hacer la IA por ti
Texto: En 30 minutos revisamos tus procesos contigo y te llevas los 3 que más horas te quitan, cómo automatizar cada uno y por dónde empezar.
Botón: Agendar mi diagnóstico gratis
Línea chica: Gratis · 30 minutos · por videollamada. No es una demo de venta ni un curso.
```

Enlace del botón y de la barra: el de «Banner del sitio web» de la tabla.

---

## 7. Checklist para Sergio

Ordenada para hacerla en una o dos sentadas. **🔴 Solo tú** = necesita tu sesión, aceptar condiciones o pagar. **🟢 Claude** = lo puede hacer Claude con el navegador cuando le des el OK; tú no tocas nada.

### A. Instagram y Meta Business Suite (2.2)

- [ ] 🔴 **Confirmar que Instagram es cuenta profesional.** App de Instagram → tu perfil → **☰** → **Configuración y actividad** → **Tipo de cuenta y herramientas**. Si aparece **Cambiar a cuenta personal**, ya es profesional. Si aparece **Cambiar a cuenta profesional**, tócalo y elige **Empresa**.
- [ ] 🔴 **Confirmar el enlace con la página de Facebook.** El equipo ya vio `@iapro.cl` enlazado a la página `iapro.cl`; revísalo en business.facebook.com → **Configuración** → **Cuentas** → **Cuentas de Instagram**: tiene que aparecer `@iapro.cl`.
- [ ] 🔴 **Permitir el acceso a los mensajes** (sin esto ManyChat no puede mandar DMs). App de Instagram → **☰** → **Configuración y actividad** → **Mensajes y respuestas a historias** → **Herramientas conectadas** → activar **Permitir el acceso a los mensajes**.

### B. Perfil (2.3)

- [ ] 🔴 Elegir la variante de bio (A, B o C) y el nombre del perfil.
- [ ] 🔴 App de Instagram → **Editar perfil** → **Presentación**: pegar la bio. **Nombre**: pegar el nombre. **Enlaces** → **Agregar enlace externo**: pegar el enlace de la bio y el título `Agenda tu diagnóstico gratis`. Quitar cualquier otro enlace.

### C. Posts fijados y destacadas (2.4 y 2.5)

- [ ] 🔴 Completar los `[[FALTA]]` del caso (post 2 y destacada «Casos») o decir que se borran esas láminas.
- [ ] 🟢 Diseñar los 3 carruseles y las historias en Canva con estos textos.
- [ ] 🔴 Publicar los carruseles en orden 3, 2, 1. En cada uno: **⋯** → **Fijar en tu perfil**.
- [ ] 🔴 Subir las historias de cada destacada con su sticker de enlace (**Sticker** → **Enlace**). Después, en tu perfil, **Nueva** (el círculo con +) → elegir las historias → nombre de la destacada → elegir la portada.

### D. ManyChat (2.6 y 2.7)

- [ ] 🔴 Crear la cuenta en manychat.com → **Get Started** → elegir **Instagram** → iniciar sesión con Facebook y aceptar los permisos que pide para `@iapro.cl` y la página `iapro.cl`. Esto es lo único que solo tú puedes hacer en ManyChat.
- [ ] 🔴 Decidir el plan de ManyChat (ver pregunta abierta 8).
- [ ] 🔴 Dar el OK a los flujos de este documento (la skill pide tu OK antes de crear cada flujo nuevo; un OK a este documento sirve para todas las copias por Reel).
- [ ] 🟢 Armar la automatización base, probarla con la lista de 4.3 y duplicarla para los 3 posts fijados.
- [ ] 🟢 Armar la **Default Reply** de Instagram (5.1) y apagar la respuesta automática de Instagram en Business Suite si estaba activa.

### E. Facebook (2.7)

- [ ] 🟢 Activar la respuesta instantánea de Messenger en Meta Business Suite (5.2).
- [ ] 🟢 Poner el botón **Reservar** en la página con su enlace (5.3).

### F. Sitio web (2.8)

- [ ] 🔴 Decir si hay algún sitio en línea donde poner el banner (pregunta abierta 7). Si no hay, este paso espera a que `iapro.cl` apunte a la app.

### G. Cuando `go.iapro.cl` funcione

- [ ] 🟢 Cambiar el dominio en todos los lugares de la tabla de enlaces: bio, cada automatización de ManyChat (los dos botones), Default Reply, respuesta de Messenger, botón Reservar, stickers de las historias y banner.

---

## Preguntas abiertas para Sergio

1. **Convención de UTM del DM.** Este documento usa `utm_source=ig_dm&utm_medium=social&utm_content=vNN`; la plantilla de guion del PR #6 usa `utm_source=ig&utm_medium=dm&utm_content=vNN`. ¿Cuál queda? Recomendación: `ig_dm` + `social`, porque calza con `ig_bio` del roadmap y deja todo Instagram con el mismo `utm_medium`. La que se elija hay que dejarla igual en los dos documentos antes de la primera automatización.
2. **Caso del post fijado 2.** ¿Contamos tasaciones (VProperty) o escrituras notariales (Fábrica Andrés)? ¿Hay permiso por escrito para nombrar al cliente o va solo por rubro? Faltan el antes, el después y, si existe, un resultado medido (`[[FALTA]]` del post 2).
3. **Destacada «Casos».** Faltan el antes y el después de los cuatro casos (tasaciones, escrituras, recepcionista por WhatsApp, prospección B2B) y el rubro de los dos últimos. Los que no tengan dato no se suben.
4. **Dominio.** ¿Hay fecha para sacar el DNS de HostGator? Mientras tanto todo va con `sitioembudoventa-production.up.railway.app`.
5. **Correo de contacto.** La política de privacidad usa `contacto@iapro.cl`, pero el dominio está suspendido en HostGator. ¿Ese correo recibe mensajes hoy? Si no, ¿qué correo ponemos para consultas de otros temas?
6. **Mensajes de otros temas.** Tu objetivo es no responder a mano. Cuando alguien escribe algo que no es el diagnóstico (un proveedor, un postulante, una duda), ¿lo deja en el chat y alguien lo revisa cada cierto tiempo, o lo mandamos a un correo? Define la última línea de las respuestas automáticas (5.1 y 5.2).
7. **Sitio web para el banner.** El roadmap dice que tienes sitio web, pero `iapro.cl` está suspendido. ¿Hay otro sitio en línea (por ejemplo, otro dominio o una página de enlaces) donde poner el banner?
8. **Plan de ManyChat.** El comentario → DM básico funciona en el plan gratis, pero la espera de 22 horas con condición (el seguimiento) y las etiquetas pueden pedir el plan pago. ¿Pagas el plan si lo pide, o partimos sin seguimiento? Si se parte sin seguimiento, se borra ese paso del flujo y lo demás queda igual.
9. **Política de privacidad y ManyChat.** ManyChat guarda el usuario de Instagram de quien comenta. La política de privacidad lista HubSpot, Calendly y Meta como proveedores, pero no ManyChat. ¿Lo sumamos? Cambiar un texto legal lo apruebas tú y va en una tarea aparte.
10. **«Casos y tutoriales» en la landing.** Las pantallas de descarte dicen «en nuestro Instagram publicamos casos y tutoriales cada semana», pero los pilares de contenido excluyen los tutoriales paso a paso. ¿Cambiamos ese texto de la landing (otra tarea) o se publican algunos tutoriales?
11. **¿Con quién es la videollamada?** Las respuestas dicen «revisamos tus procesos contigo» sin nombre. ¿Quieres que la destacada diga quién hace la llamada, o lo dejamos como el equipo de iapro?
12. **Comentario → DM en Facebook.** Este paquete automatiza solo Instagram. ¿Quieres lo mismo en los Reels reciclados en Facebook más adelante? En ManyChat es otro canal (Messenger) y se configura aparte.

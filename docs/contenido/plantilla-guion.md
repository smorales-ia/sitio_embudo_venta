# Plantilla de guion para Reels sin cara

Parte del motor de contenido de iapro (roadmap, Fase 3, entregable 3.2; Spec, TBD-06). Todos los guiones de [guiones.md](guiones.md) siguen esta plantilla. Los pilares están en [pilares.md](pilares.md) y el orden de publicación en [calendario-mes-1.md](calendario-mes-1.md).

**Objetivo de cada video:** que un dueño o gerente de una pyme chilena de servicios comente DIAGNÓSTICO, reciba el enlace por DM y agende el Diagnóstico gratuito de 30 minutos en `/empezar`.

## Formato

| Elemento | Regla |
|---|---|
| Duración | 30 a 45 segundos. Nunca más de 45 |
| Formato | Vertical 9:16, 1080 × 1920 px, 30 cuadros por segundo |
| Persona en cámara | Nunca. Ni cara, ni manos, ni voz de Sergio |
| Voz | Voz IA (ElevenLabs), la misma del video de `/gracias`, para que la marca suene igual en todo el embudo |
| Largo de la voz | 90 a 120 palabras. A ritmo normal son entre 35 y 45 segundos |
| Subtítulos | Siempre quemados en el video (ver reglas abajo) |
| Música | Instrumental suave, por debajo de la voz. Sin canciones con letra |
| Cierre | Últimos 5 a 7 segundos con el CTA en pantalla y en la voz |

## Estructura

| Bloque | Tiempo | Qué hace | Qué se ve |
|---|---|---|---|
| 1. Gancho | 0 a 3 s | Una sola frase que nombra un dolor o una escena que el dueño reconoce. Es la primera frase de la voz y también el texto grande de la primera escena | La demo ya en movimiento o un texto grande sobre la pantalla. Nunca un logo ni una intro |
| 2. Problema | 3 a 10 s | Cuánto cuesta hoy la tarea: tiempo, errores, clientes que se van. Sin cifras inventadas | La tarea hecha a mano: la planilla, el chat sin responder, el documento a medias |
| 3. Demo o caso | 10 a 35 s | Cómo se ve resuelto. Pasos concretos, en orden, con palabras de dueño, no de ingeniero | Grabación de pantalla de la automatización funcionando |
| 4. CTA | 35 a 45 s | Comenta DIAGNÓSTICO | Texto fijo del CTA sobre la última imagen de la demo |

### El CTA

Siempre contiene las palabras «comenta DIAGNÓSTICO» y menciona que el diagnóstico es gratuito y dura 30 minutos. Elige una de estas cuatro versiones para la voz, literal:

- A: «Si quieres saber qué se puede automatizar en tu empresa, comenta DIAGNÓSTICO y te enviamos el enlace para agendar tu diagnóstico gratuito de 30 minutos.»
- B: «Comenta DIAGNÓSTICO y te enviamos por mensaje el enlace para agendar un diagnóstico gratuito de 30 minutos.»
- C: «¿Quieres ver cuáles son los 3 procesos que más horas le quitan a tu empresa? Comenta DIAGNÓSTICO y te enviamos el enlace. Son 30 minutos, gratis.»
- D: «Comenta DIAGNÓSTICO y te enviamos el enlace para agendar tu diagnóstico gratuito de 30 minutos.»

A y C son las más largas (unas 25 palabras): úsalas cuando el resto del guion es corto. B y D caben en cualquier guion.

Texto en pantalla del CTA, siempre igual:

> **Comenta DIAGNÓSTICO**
> Diagnóstico gratuito · 30 min · por videollamada

La segunda línea repite la etiqueta de la landing para que quien llegue a `/empezar` reconozca lo mismo que vio en el video.

### Texto de la publicación (caption)

Tres líneas, sin emojis o con uno como máximo:

1. El gancho, reescrito como pregunta o afirmación.
2. Una frase con lo que muestra el video.
3. «Comenta DIAGNÓSTICO y te enviamos el enlace para agendar tu diagnóstico gratuito de 30 minutos.»

Nada de enlaces en el caption: Instagram no los vuelve clicables y el DM los reemplaza.

## Qué se graba en pantalla

Todo es grabación de pantalla o texto animado. No hace falta cámara.

| Se graba | Ejemplos |
|---|---|
| Conversaciones de WhatsApp o correo | Un cliente pregunta de noche y recibe respuesta; un correo que se clasifica solo |
| Planillas | Google Sheets o Excel que se llena a medida que llegan datos |
| Documentos | Una cotización, un contrato o un borrador de escritura que se arma desde una plantilla |
| CRM y agenda | Un contacto que aparece en el CRM, una hora que queda en el calendario |
| Texto animado | Frases grandes, listas que aparecen una a una, un «antes» y un «después» lado a lado |

Reglas de grabación:

- **Solo datos ficticios.** Nombres, RUT, teléfonos, direcciones, montos y propiedades inventados para la demo. Nunca se muestra información de un cliente real, aunque esté borrosa. En demos de clínicas o consultas, ningún dato de salud, ni siquiera ficticio.
- **Sin nombres de clientes.** Los casos se cuentan por rubro: «una empresa de tasaciones», «una notaría», «una consulta», «una empresa B2B».
- **Acelerar está bien, pero se dice.** Si la demo va acelerada, aparece en una esquina «Acelerado ×4» (o el factor que sea).
- **Zoom a lo que importa.** La pantalla de un computador no se lee en vertical: graba en alta resolución y haz zoom al chat, la celda o el párrafo que cambia.
- **Cursor grande y visible**, con un resaltado suave al hacer clic.
- **Zona segura:** deja libres los 250 px de abajo y los 150 px del borde derecho, donde Instagram pone el texto y los botones.
- **Sin notificaciones** ni pestañas con nombres reales a la vista. Graba en un perfil de navegador limpio.

## Reglas de subtítulos

- Quemados en el video. No dependas de los subtítulos automáticos de Instagram.
- Se generan con Whisper y **se revisan a mano** antes de exportar: tildes, «iapro» en minúscula, «DIAGNÓSTICO» en mayúsculas.
- Máximo 2 líneas y unos 32 caracteres por línea.
- Ubicados en el tercio central de la pantalla, nunca en la zona segura de abajo.
- Letra sans serif gruesa, blanca con borde o caja oscura semitransparente, para que se lean sobre cualquier fondo.
- Una palabra clave por bloque puede ir resaltada en color (por ejemplo, el dolor del gancho o «DIAGNÓSTICO»).
- Sin punto final en cada bloque. Los signos de pregunta sí van, el de apertura y el de cierre.
- Sin signos de exclamación.

## Tono

- Tuteo, español de Chile neutro y profesional. Frases cortas.
- Sin jerga técnica: «se responde solo» en vez de «el bot procesa con un LLM»; «se llena sola» en vez de «se integra por API».
- Sin promesas exageradas: nada de «olvídate para siempre de…», «triplica tus ventas» ni «sin esfuerzo».
- La IA ayuda y una persona revisa cuando importa: contratos, escrituras, informes y cualquier documento que se firma.
- Sin culpar al dueño: el problema es el proceso, no la persona.

## Datos reales y cifras

- **Nunca se inventa un número, un testimonio ni un resultado.**
- Si un guion necesita una cifra, queda escrito `[DATO REAL: …]` con lo que hay que poner. Sergio lo completa antes de producir.
- Si no hay dato, se borra la frase completa. No se reemplaza por una cifra aproximada ni por «muchas horas» si no es cierto.

## Ley 21.719 (datos personales)

- El CTA pide **solo la palabra DIAGNÓSTICO**. Nunca se pide comentar el rubro, el problema, el teléfono, el correo ni ningún otro dato.
- No se invita a contar en los comentarios información de clientes, pacientes o trabajadores.
- El DM automático manda solo el enlace a `/empezar`. Los datos se piden en la landing, con la casilla de privacidad.
- Si alguien deja datos personales en un comentario, se oculta el comentario.

## Id del video y `utm_content`

Cada video tiene un id de tres caracteres: `v01` a `v30`. El id se usa en todo:

| Dónde | Ejemplo |
|---|---|
| Nombre del archivo exportado | `v01-whatsapp-fuera-de-horario.mp4` |
| Guion | `### v01 · …` en [guiones.md](guiones.md) |
| Calendario | Columna «Reel» de [calendario-mes-1.md](calendario-mes-1.md) |
| Enlace del DM de ManyChat para ese Reel | `…/empezar?utm_source=ig&utm_medium=dm&utm_content=v01` |

- `…` es el dominio de la app: hoy el que entrega Railway y, cuando el DNS salga de HostGator, `go.iapro.cl`.
- `utm_source=ig` y `utm_medium=dm` son fijos para todo lo que llega por el DM de Instagram.
- `utm_content` lleva el id del video, sin espacios ni tildes. Así la métrica de la semana (diagnósticos agendados por cada 100 visitas a `/empezar`) se separa por video y en HubSpot cada contacto queda con el video que lo trajo (`iapro_utm_content`).
- Cada Reel necesita su propia automatización en ManyChat con su enlace. Si una automatización sirve para varias publicaciones, se pierde el dato de qué video trajo a la persona.
- La palabra clave se acepta con y sin tilde, en mayúsculas o minúsculas: DIAGNÓSTICO, diagnóstico, DIAGNOSTICO, diagnostico.

Convenciones adicionales, a confirmar por Sergio porque no están en la Spec:

| Caso | Propuesta | Ejemplo |
|---|---|---|
| Carrusel derivado de un video | Id del video + `-car` | `utm_content=v01-car` |
| Variante de un video que funcionó | Id del video + letra | `utm_content=v04b` |
| Mismo Reel o carrusel publicado en Facebook | `utm_source=fb` | `…/empezar?utm_source=fb&utm_medium=dm&utm_content=v01` |

## Plantilla en blanco

Copia este bloque para cada guion nuevo.

```markdown
### vNN · Pilar N · Título interno

- **Pilar:** N. Nombre del pilar
- **Título interno:** …
- **Gancho (0 a 3 s):** «…»
- **Voz IA (NN palabras):**

  > Gancho. Problema. Demo o caso. CTA con «comenta DIAGNÓSTICO».

- **Pantalla, escena por escena:**

  | Escena | Tiempo | Qué se ve | Texto en pantalla |
  |---|---|---|---|
  | 1 | 0–3 s | … | Gancho |
  | 2 | 3–10 s | … | … |
  | 3 | 10–35 s | … | … |
  | 4 | 35–45 s | … | Comenta DIAGNÓSTICO · Diagnóstico gratuito · 30 min · por videollamada |

- **CTA:** versión A, B, C o D
- **utm_content:** `vNN`
- **Carrusel derivado:** …
```

## Lista de revisión antes de publicar

- [ ] Dura entre 30 y 45 segundos y la voz tiene entre 90 y 120 palabras.
- [ ] El gancho se entiende sin sonido en los primeros 3 segundos.
- [ ] No aparece ningún dato real de un cliente ni el nombre de un cliente.
- [ ] No queda ningún `[DATO REAL: …]` sin completar o sin borrar.
- [ ] Los subtítulos están revisados y no tapan la zona segura.
- [ ] Si la demo va acelerada, lo dice en pantalla.
- [ ] El CTA dice «comenta DIAGNÓSTICO» en la voz y en pantalla.
- [ ] La automatización de ManyChat de este Reel manda el enlace con su `utm_content`.

# Roadmap 80/20: venta orgánica automatizada de iapro

Objetivo: que Instagram y Facebook traigan leads de forma orgánica, que esos leads agenden el **Diagnóstico (Oferta 1)** solos y que el sistema los siga sin que tengas que aparecer en cámara ni responder a mano.

Base de este roadmap: tu descripción, [arquitectura-peldanos.md](arquitectura-peldanos.md) y los dos diagramas de la arquitectura óptima v3.

---

## El 20% que da el 80%

Si solo haces cinco cosas, que sean estas, en este orden:

1. **Una landing que capture y agende** (`/empezar` + Calendly). Es el Peldaño 1 de tu arquitectura, sin agregarle nada más.
2. **Un perfil que manda a esa landing**: bio con un solo enlace, tres posts fijados y destacadas que expliquen el Diagnóstico.
3. **Comentario → DM automático con el enlace**. En Instagram orgánico es la palanca que más multiplica los clics: el CTA del video pasa a ser "comenta DIAGNÓSTICO" en vez de "ve al link de la bio".
4. **Un motor de contenido sin cara**: tu editor de video + guiones por plantilla + voz IA + publicación programada. Un video al día con el mismo CTA.
5. **Seguimiento automático**: confirmación y recordatorios de la cita (bajan las ausencias) y una secuencia corta para quien dejó sus datos y no agendó.

Todo lo demás (calendario propio, A/B, GTM, Google Ads, video de ventas largo) espera a tener volumen. Está en la sección [Lo que no harías ahora](#lo-que-no-harías-ahora).

---

## Una decisión antes de empezar: la llamada

La Oferta 1 hoy es una **llamada de diagnóstico**. Todo el embudo puede funcionar sin ti hasta el momento de la cita, pero la llamada en sí necesita a alguien.

| Opción | Cómo funciona | Cuándo |
|---|---|---|
| A. Tú haces la llamada (recomendado al inicio) | El sistema hace todo lo demás; tu presencia se reduce a 30 min por cita calificada | Fases 1 a 5 |
| B. Un closer o socio hace la llamada | Le das guion, acceso a HubSpot y calendario propio en Calendly | Cuando tengas más citas de las que quieres atender |
| C. Diagnóstico automatizado | El formulario recoge datos del proceso, IA genera el informe y Carbone lo entrega en PDF; la llamada queda solo para vender la Oferta 2 | Fase 6, con las piezas del Core Platform (AI Gateway, Carbone) |

Recomendación 80/20: empieza con A. Una llamada en B2B convierte mucho más que cualquier automatización, y con pocos leads al inicio es poco tiempo. Pasa a B o C cuando el volumen lo justifique.

---

## Leyenda de la columna "¿Lo tengo?"

| Marca | Significado |
|---|---|
| ✅ Tengo | Me lo dijiste o está confirmado en los documentos de la carpeta |
| 🟡 Parcial / confirmar | Aparece en la arquitectura o como requisito, pero no hay evidencia de que esté operativo |
| ❌ No tengo | No existe en la carpeta ni lo mencionaste |

La carpeta solo tiene documentación y diagramas, todavía no hay código. Revisa las 🟡 y cámbialas a ✅ o ❌.

---

## Roadmap

Esfuerzo: **S** = horas, **M** = 1 a 3 días, **L** = una semana o más.

### Fase 0. Mensaje y oferta (semana 1)

Sin esto la landing y los videos no convierten, por bien hechos que estén.

| # | Entregable | Por qué importa | Impacto | Esfuerzo | ¿Lo tengo? |
|---|---|---|---|---|---|
| 0.1 | Oferta 1 (Diagnóstico) y Oferta 2 (Implementación) definidas | Es lo que vende el embudo | Alto | — | ✅ Tengo (arquitectura v3) |
| 0.2 | Cliente ideal en una frase y regla de descarte (quién no califica) | Define titular, preguntas del formulario y pantallas de descarte | Alto | S | ❌ No tengo (pendiente en arquitectura-peldanos) |
| 0.3 | Promesa del Diagnóstico: qué se lleva el cliente en 30 min | Es el titular de la landing y el gancho de cada video | Alto | S | ❌ No tengo |
| 0.4 | Duración de la llamada: 30 o 45 min | Decisión pendiente; recomiendo 30 min para el diagnóstico gratuito | Medio | S | 🟡 Pendiente de decidir |
| 0.5 | 3 pilares de contenido (p. ej. procesos que se automatizan, casos, errores comunes) | Ordena los guiones y evita improvisar cada día | Alto | S | ❌ No tengo |

### Fase 1. Landing de captura y agenda (semanas 1 y 2)

Es el **Peldaño 1** de [arquitectura-peldanos.md](arquitectura-peldanos.md). No le sumes piezas del Peldaño 2 todavía.

| # | Entregable | Por qué importa | Impacto | Esfuerzo | ¿Lo tengo? |
|---|---|---|---|---|---|
| 1.1 | Diseño técnico del embudo por peldaños | Ya sabes qué construir | Alto | — | ✅ Tengo |
| 1.2 | Evento de Calendly "Diagnóstico Gratuito iapro" conectado a calendario con videollamada | Es la agenda del embudo | Alto | S | ✅ Tengo (evento existente, confirmar videollamada) |
| 1.3 | Sitio web | Da credibilidad y puede enviar tráfico a la landing | Medio | — | ✅ Tengo |
| 1.4 | Subdominio `go.iapro.cl` apuntando a Railway | Enlace corto y propio para la bio | Medio | S | 🟡 Confirmar |
| 1.5 | App Next.js con `/empezar`, descarte, paso de Calendly y `/gracias` | Es la landing | Alto | M | ❌ No tengo (la carpeta no tiene código) |
| 1.6 | `POST /api/lead` que crea el contacto en HubSpot | Ningún lead se pierde, aunque no agende | Alto | S | ❌ No tengo |
| 1.7 | Cuenta y clave de HubSpot | Es tu CRM | Alto | S | 🟡 Confirmar (la arquitectura la pide) |
| 1.8 | Supabase, Doppler y Sentry | Copia propia de leads, secretos y errores. Recortable: en el MVP HubSpot basta como registro | Medio | S | 🟡 Confirmar (Core Platform v3) |
| 1.9 | Textos legales, banner de cookies y casilla de consentimiento (ley 21.719) | Obligatorio para captar datos en Chile | Alto | S | ❌ No tengo |
| 1.10 | Video corto previo a la llamada en `/gracias` (puede ser sin cara: pantalla + voz IA) | Sube la asistencia y llega a la llamada con el cliente educado | Medio | S | ❌ No tengo |
| 1.11 | Logos de clientes o casos (VProperty, Fábrica Andrés) | Prueba social en `/gracias` y en la landing | Medio | S | 🟡 Tienes los proyectos, faltan permisos y piezas gráficas |
| 1.12 | GA4 y Meta Pixel con evento `Schedule` | Sin esto no sabrás qué video trae citas | Alto | S | ❌ No tengo (IDs pendientes) |

### Fase 2. Perfil que convierte (semana 2)

| # | Entregable | Por qué importa | Impacto | Esfuerzo | ¿Lo tengo? |
|---|---|---|---|---|---|
| 2.1 | Cuentas de Instagram y Facebook | Canal de tráfico | Alto | — | ✅ Tengo |
| 2.2 | Instagram como cuenta profesional, enlazada a la página de Facebook en Meta Business Suite | Requisito para programar, ver métricas y automatizar DMs | Alto | S | 🟡 Confirmar |
| 2.3 | Bio con promesa + un solo enlace a `go.iapro.cl/empezar?utm_source=ig_bio` | Cada visita al perfil tiene un único destino | Alto | S | ❌ No tengo |
| 2.4 | 3 posts fijados: qué es el Diagnóstico, un caso, cómo agendar | Quien llega desde un Reel entiende la oferta en 10 segundos | Alto | S | ❌ No tengo |
| 2.5 | Destacadas: Diagnóstico, Casos, Preguntas frecuentes | Responden objeciones sin que tú contestes | Medio | S | ❌ No tengo |
| 2.6 | Comentario con palabra clave → DM automático con el enlace (ManyChat al inicio; N8N + API de Instagram después) | Multiplica clics y además empuja el alcance del video | Alto | S | ❌ No tengo |
| 2.7 | Respuesta automática a DMs nuevos y botón "Reservar" en Facebook con el mismo enlace | Nadie queda sin respuesta | Medio | S | ❌ No tengo |
| 2.8 | Banner o botón en tu sitio web hacia `/empezar` | Aprovecha el tráfico que ya tienes | Medio | S | ❌ No tengo |

### Fase 3. Motor de contenido sin tu presencia (semanas 2 a 4)

Formatos que no necesitan tu cara y venden bien en B2B: demo grabada en pantalla de una automatización, antes y después de un proceso, caso con números, error común y cómo se corrige.

| # | Entregable | Por qué importa | Impacto | Esfuerzo | ¿Lo tengo? |
|---|---|---|---|---|---|
| 3.1 | Editor de video a tu medida | Produce los videos | Alto | — | ✅ Tengo |
| 3.2 | Plantilla de guion: gancho de 3 s, problema, demo o caso, CTA "comenta DIAGNÓSTICO" | Cada video termina en la landing | Alto | S | ❌ No tengo |
| 3.3 | Banco de 30 guiones (10 por pilar), generados con IA y revisados por ti | Un mes de contenido en una sesión | Alto | M | ❌ No tengo |
| 3.4 | Voz IA (ElevenLabs) y subtítulos (Whisper) integrados en el editor | Elimina tu voz y tu cara del proceso | Alto | M | 🟡 En arquitectura ("Vídeos virales"); confirmar si es tu editor |
| 3.5 | Publicación programada en IG y FB (Blotato o Meta Business Suite) | Publicas sin estar presente | Alto | S | 🟡 En arquitectura (Blotato); confirmar |
| 3.6 | Cadencia fija: 1 Reel al día + 2 carruseles por semana, reciclados en FB | La constancia pesa más que la calidad de un video aislado | Alto | S | ❌ No tengo |
| 3.7 | UTM por video (`utm_content=<id_video>`) en el enlace del DM | Sabes qué video trae citas y repites lo que funciona | Medio | S | ❌ No tengo |

### Fase 4. Seguimiento automático (semanas 3 a 5)

| # | Entregable | Por qué importa | Impacto | Esfuerzo | ¿Lo tengo? |
|---|---|---|---|---|---|
| 4.1 | Confirmación + recordatorios 24 h y 1 h antes (workflows nativos de Calendly) | La forma más barata de bajar ausencias | Alto | S | ❌ No tengo |
| 4.2 | Aviso interno de cada reserva (correo o WhatsApp para ti) | Te enteras sin revisar nada | Medio | S | ❌ No tengo |
| 4.3 | Secuencia de 3 a 5 correos para leads que no agendaron (HubSpot o N8N + Gmail) | Recupera parte de los que abandonaron en el paso de la hora | Alto | M | ❌ No tengo |
| 4.4 | Etapas en HubSpot: Lead → Agendó → Asistió → Propuesta → Cliente | Ves el embudo completo y dónde se cae | Medio | S | 🟡 Confirmar |
| 4.5 | N8N en Elestio | Orquesta avisos, secuencias y la automatización de DMs propia | Medio | S | 🟡 En arquitectura; confirmar si está activo |
| 4.6 | Recordatorio por WhatsApp (recepcionista con Evolution) | Sube aún más la asistencia en Chile. Evolution usa una API no oficial de WhatsApp y puede acabar en bloqueo del número; usa un número dedicado | Medio | M | 🟡 En arquitectura (vertical Recepcionista) |

### Fase 5. Medir y ajustar (desde la semana 4, cada semana)

| # | Entregable | Por qué importa | Impacto | Esfuerzo | ¿Lo tengo? |
|---|---|---|---|---|---|
| 5.1 | Tablero semanal: vistas → visitas al perfil → clics → leads → agendas → asistencias → ventas | Un solo número para mejorar cada semana | Alto | S | ❌ No tengo |
| 5.2 | Revisión de 30 min a la semana: qué 3 videos trajeron más leads y hacer 3 variantes de cada uno | El 80/20 aplicado al contenido | Alto | S | ❌ No tengo |
| 5.3 | Pasar al Peldaño 2 solo si se cumple el disparador (ver abajo) | Evita construir antes de tener volumen | Medio | — | ✅ Diseño listo en arquitectura-peldanos |

Referencias para tu primera línea base (orientativas; mide las tuyas durante dos semanas antes de cambiar nada):

| Paso | Rango habitual con tráfico orgánico tibio |
|---|---|
| Visita a la landing → lead | 20 – 40 % |
| Lead → agenda | 30 – 50 % |
| Agenda → asistencia (con recordatorios) | 60 – 80 % |

### Fase 6. Sacarte también de la llamada (mes 3 en adelante)

| # | Entregable | Por qué importa | Impacto | Esfuerzo | ¿Lo tengo? |
|---|---|---|---|---|---|
| 6.1 | Guion de la llamada de diagnóstico grabado y documentado | Permite delegarla (opción B) | Alto | S | ❌ No tengo |
| 6.2 | Diagnóstico automatizado: formulario ampliado → IA (AI Gateway) → informe PDF (Carbone) → correo | Opción C: el diagnóstico deja de necesitar a una persona | Alto | L | 🟡 Piezas en Core Platform; el flujo no existe |
| 6.3 | Página `/video-sistema` con video de ventas sin cara | Vende la Oferta 2 a quien ya tiene su informe | Medio | M | ❌ No tengo (Peldaño 3) |

---

## Lo que no harías ahora

Está en tu arquitectura y está bien diseñado, pero aporta poco hasta que tengas volumen:

| Pieza | Peldaño | Cuándo activarla |
|---|---|---|
| Calendario propio con la API de Calendly, `/api/paso`, `/api/huecos` | 2 | Más de 20 leads por semana y querer medir abandono paso a paso |
| Upstash, Turnstile | 2 | Cuando aparezca spam o fallos de integración |
| Variantes A/B | 3 | Con al menos 100 visitas por variante a la semana |
| Google Tag Manager, Google Ads, Clarity | 3 | Si decides sumar tráfico pagado |
| Clerk | — | Nunca para la landing; es pública |

**Disparador para pasar al Peldaño 2:** cuatro semanas seguidas con más de 20 leads por semana, o cuando el aviso de reservas y la secuencia ya no se puedan llevar con Calendly y HubSpot solos.

---

## Calendario resumido

| Semana | Foco | Resultado al cierre |
|---|---|---|
| 1 | Fase 0 + inicio de Fase 1 | Mensaje, promesa y regla de descarte escritos; Next.js creado en Railway |
| 2 | Fase 1 + Fase 2 | Landing en `go.iapro.cl/empezar` recibiendo leads; perfil y DM automático listos |
| 3 | Fase 3 | 30 guiones y los primeros 7 videos programados |
| 4 | Fase 4 + inicio de Fase 5 | Recordatorios y secuencia activos; primer tablero semanal |
| 5 y 6 | Fase 5 | Línea base medida; variantes de los videos que más convierten |
| Mes 3+ | Fase 6 | Llamada delegada o diagnóstico automatizado |

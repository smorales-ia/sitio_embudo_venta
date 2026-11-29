# Decisiones del equipo para el Peldaño 1

Fecha: 25 de noviembre de 2026. Reemplaza el cuestionario de la etapa 1 y los textos de la etapa 2 de [plan-peldano-1.md](plan-peldano-1.md).

**Principio rector:** el proyecto avanza solo y a ti se te pide únicamente lo que nadie más puede hacer: iniciar sesión con tu identidad, pagar, aceptar condiciones o dar datos legales de tu empresa. Todo lo demás lo decide este equipo con valores por defecto, y tú puedes cambiar cualquiera después.

## El equipo

| Rol | De qué se hace cargo |
|---|---|
| Estratega B2B | Cliente ideal, oferta, promesa y regla de descarte |
| Especialista en conversión (CRO) | Titulares, formulario por pasos, preguntas y pantallas |
| Arquitecto de automatización | Recorte del stack, integraciones y qué se puede hacer sin ti |
| Asesor legal (ley 21.719) | Privacidad, cookies y consentimiento |
| Analista de medición | Eventos, UTM y qué métrica se mira cada semana |

## Lo que encontramos al revisar tus cuentas

| Hallazgo | Consecuencia |
|---|---|
| **iapro.cl está suspendido** en HostGator: el sitio muestra "Account Suspended" | Quien busca iapro desde Instagram ve una página caída. El DNS también está en HostGator, así que `go.iapro.cl` no se puede crear hoy |
| HubSpot (portal `iapro`) conectado a esta sesión | Puedo crear yo las propiedades del CRM. Pendiente: tiene zona horaria US/Eastern y moneda USD |
| Meta conectado: negocio `iapro.cl`, página `iapro.cl`, Instagram `@iapro.cl` enlazado a la página, cuenta publicitaria `qualitycl` | Puedo crear yo el Pixel del embudo. Ninguno de los 5 datasets actuales es de iapro |
| Repo `smorales-ia/sitio_embudo_venta` (privado) y `gh` con sesión iniciada | El código vive aquí; no hace falta otro repo |
| Node 22 y pnpm instalados; no están las CLI de Railway, Supabase, Doppler ni Sentry | Recortamos esas piezas en el MVP (ver abajo) |

## Decisiones de la etapa 1

| Tema | Decisión | Por qué |
|---|---|---|
| Duración de la llamada | **30 minutos** | Es el evento que ya tienes. En una llamada gratuita, 30 min baja la barrera para agendar y alcanza para detectar 3 oportunidades |
| Cliente ideal | **Dueños y gerentes de pymes chilenas de servicios, de 2 a 200 personas, que pierden horas cada semana en tareas repetitivas (WhatsApp, cotizaciones, documentos, planillas, seguimiento de ventas) y quieren resolverlo en los próximos 3 meses** | Calza con tus casos: tasaciones (VProperty), escrituras (Fábrica Andrés), recepcionista por WhatsApp y prospección B2B |
| Regla de descarte "no es para ti" | Rol = "Estudiante o quiero aprender IA para mí" | No compra la Oferta 2 |
| Regla de descarte "todavía no es el momento" | Tamaño = "Solo yo" **o** plazo = "Solo estoy explorando" | Sin equipo hay poco proceso que automatizar; sin plazo, la llamada no termina en venta |
| Quien es descartado | Igual queda en HubSpot, marcado como descartado y con el motivo | Sirve para una secuencia de nutrición futura; no se pierde nadie |
| Dominio | **Lanzar con el dominio que da Railway** y pasar a **`iapro.cl`** (sin `go.`) cuando el DNS esté fuera de HostGator. El enlace de la bio es **`iapro.cl/ig`**, que lleva a `/empezar` con `utm_source=ig_bio&utm_medium=social` | Actualizado el 28-nov-2026 tras la prueba de Sergio: el dominio de Railway se ve largo y ajeno en la bio y resta confianza. `iapro.cl/ig` es corto, muestra la marca y conserva la medición |
| Sitio caído | **No revivir el sitio viejo.** Cuando el DNS pase a Cloudflare, `iapro.cl` apunta a esta misma app (portada simple que lleva a `/empezar`) | Un solo sitio que mantener y que además convierte |
| Tono | Tuteo, español de Chile neutro, sin jerga técnica | Le hablas a dueños de pyme, no a ingenieros |

## Recorte del stack para el MVP

El objetivo es que tengas que crear la menor cantidad de cuentas posible. Cada pieza recortada vuelve en el Peldaño 2, cuando haya volumen.

| Pieza | Decisión | Qué la reemplaza |
|---|---|---|
| Supabase | **Dentro desde el 28-nov-2026** (decisión de Sergio): fuente principal de leads | Ver «Supabase como fuente principal» abajo. Antes: HubSpot era el registro y los fallos quedaban solo en los logs |
| Doppler | Fuera del MVP | Variables de entorno de Railway. Tú pegas el único secreto (token de HubSpot) directo ahí |
| Sentry | Fuera del MVP | Logs de Railway |
| GA4 | Fuera del MVP | Meta Pixel (el tráfico viene de Meta) + UTM guardados en cada contacto de HubSpot. GA4 se suma con Google Ads en el Peldaño 3 |
| Meta Pixel | **Dentro**, lo creo yo por el conector | — |
| Propiedades de HubSpot | **Dentro**, las creo yo por el conector | — |
| Calendly | Dentro, con el widget incrustado (sirve el plan gratis) | — |

Nota: los recordatorios automáticos de Calendly (fase 4 del roadmap) piden plan pago. Se resolverán con HubSpot o N8N en una tanda posterior.

### Supabase como fuente principal (28-nov-2026)

Sergio decidió que la copia propia y completa de cada lead viva en Supabase, antes que en HubSpot. Lo que decidió el equipo para hacerlo (Spec 0.3.0 §2.5):

| Tema | Decisión | Por qué |
|---|---|---|
| Orden | En cada `POST /api/lead`: primero Supabase, después HubSpot, en la misma llamada | Sin piezas nuevas en medio (ni n8n ni triggers hacia HubSpot): si la app guarda, los dos quedan al día en el mismo segundo |
| Si uno falla | El otro igual se intenta; la persona sigue avanzando y el lead queda en los logs. En Supabase queda `hubspot_sincronizado = false` para reenviarlo | Ninguna caída de un servicio pierde un lead ni frena el embudo |
| Tablas | `leads` (un registro por email, mismas columnas que HubSpot) y `lead_eventos` (historial de cada cambio de paso o calificación) | Permite medir el embudo paso a paso sin depender de los reportes de HubSpot |
| Acceso | Solo el servidor, con la clave secreta; RLS activo y sin políticas | Nadie desde el navegador puede leer ni escribir la tabla |
| Plan y región | Gratis, región São Paulo: proyecto `embudo-iapro` (ref `ymoppdobhtffxoojkskt`) en la organización `iapro-embudo` de la cuenta de Supabase con el correo @iapro.cl | Lo más cerca de Chile; el plan gratis alcanza de sobra. La cuenta de Gmail ya tenía sus 2 proyectos gratis ocupados con el trading |
| Pausa del plan gratis | Un servicio cron `supabase-despierto` en Railway (production) llama cada día a `GET /api/salud` (00:00 UTC, 21:00 en Chile) | El plan gratis se pausa tras 7 días sin uso. No va como workflow de GitHub (esa carpeta es de la fábrica) ni en n8n (el de iapro aún no existe) |
| Ambiente dev | Sin Supabase (como sin HubSpot): sus leads quedan en los logs | Un solo proyecto, el de producción, como HubSpot |
| Reenvío automático a HubSpot de lo pendiente | Queda para después (TBD-14) | Con el volumen actual se revisa a mano en la tabla |

## Oferta y promesa

- **Nombre:** Diagnóstico de automatización con IA (gratis, 30 min, por videollamada).
- **Qué se lleva el cliente:** los 3 procesos de su empresa que más horas consumen, qué automatización con IA resuelve cada uno y por cuál conviene empezar.
- **Qué no es:** no es una demo de venta de un software ni un curso.

## Textos de la landing `/empezar`

### Encabezado

- **Etiqueta superior:** Diagnóstico gratuito · 30 minutos · por videollamada
- **Titular:** Descubre qué tareas de tu empresa puede hacer la IA por ti
- **Subtítulo:** Revisamos contigo cómo trabaja tu empresa y te vas con un plan concreto:
- **Lista numerada bajo el subtítulo:** 1) Las 3 tareas que más horas le quitan a tu equipo · 2) Cómo la IA puede hacer cada una · 3) Por cuál te conviene partir
- **Descripción para buscadores y vista previa del enlace:** Videollamada gratis de 30 minutos: encontramos las 3 tareas que más horas le quitan a tu equipo, cómo la IA puede hacer cada una y por cuál conviene partir.
- *Cambio del 28-nov-2026:* el subtítulo anterior («…te llevas los 3 que más horas te quitan…») no se entendía: no quedaba claro qué eran «los 3».
- **Etiquetas de público:** Inmobiliarias · Estudios jurídicos y notarías · Clínicas y consultas · Distribuidoras · Agencias y servicios
- **Variante B del titular (para el A/B del Peldaño 3):** Tu equipo pierde horas en tareas que una IA ya puede hacer. Te mostramos cuáles.

### Paso 1: contacto

- Título: ¿A quién le enviamos la invitación?
- Campos: Nombre · Email de trabajo · WhatsApp (con +56 por defecto) · Empresa
- Casilla obligatoria: Acepto la [política de privacidad](/legal/privacidad).
- Casilla opcional, sin marcar: Quiero recibir ideas y casos de automatización por email.
- Botón: Continuar
- Al enviar se crea el contacto en HubSpot.

### Paso 2: preguntas (una por pantalla)

| # | Pregunta | Opciones | Descarte |
|---|---|---|---|
| 1 | ¿Cuál es tu rol? | Dueño/a o socio/a · Gerente o jefe/a de área · Trabajo en la empresa, sin decisión de compra · Estudiante o quiero aprender IA para mí | Última opción → "no es para ti" |
| 2 | ¿Cuántas personas trabajan en tu empresa? | Solo yo · 2 a 10 · 11 a 50 · 51 a 200 · Más de 200 | "Solo yo" → "todavía no" |
| 3 | ¿Qué te quita más horas hoy? | Responder clientes por WhatsApp o correo · Cotizaciones, contratos o documentos · Ingresar datos y mantener planillas · Prospectar y hacer seguimiento de ventas · Crear contenido para redes · Otra cosa | Ninguno |
| 4 | ¿Cuándo te gustaría tenerlo resuelto? | Este mes · En 1 a 3 meses · En 3 a 6 meses · Solo estoy explorando | "Solo estoy explorando" → "todavía no" |

### Paso 3: agenda

- Título: Elige la hora de tu diagnóstico
- Texto: Son 30 minutos por videollamada. Te llega la invitación a tu correo apenas reserves.
- Widget de Calendly con nombre y email precargados. Al reservar, pasa a `/gracias`.

### Pantalla "no es para ti"

- Título: Este diagnóstico es para empresas
- Texto: Lo diseñamos para dueños y equipos que quieren automatizar procesos de su negocio. Si quieres aprender a usar IA por tu cuenta, en nuestro Instagram publicamos casos y tutoriales cada semana.
- Botón: Ver @iapro.cl

### Pantalla "todavía no es el momento"

- Título: Todavía no es el momento, y está bien
- Texto: El diagnóstico rinde más cuando hay un equipo y un plazo para implementar. Te dejamos ideas y casos para que veas qué es posible; cuando estés listo, vuelves a este mismo enlace.
- Botón: Ver casos en Instagram

### `/gracias`

- Título: Listo, tu diagnóstico está agendado
- Pasos: 1) Revisa tu correo y acepta la invitación. 2) Mira este video de 2 minutos antes de la llamada. 3) Piensa en la tarea que más te gustaría dejar de hacer.
- Video: se muestra cuando exista; mientras tanto la sección no aparece.
- Prueba social: "Han automatizado procesos con iapro" + logos, solo cuando haya permisos.

### Pie de página

© iapro · Privacidad · Cookies

## Propiedades de HubSpot

Creadas por el conector el 25/11/2026 en el grupo "Información del contacto"; sus etiquetas empiezan por "Embudo iapro:" para encontrarlas juntas.

| Nombre interno | Tipo | Valores |
|---|---|---|
| `iapro_rol` | Selección | dueno · gerente · empleado · estudiante |
| `iapro_tamano_empresa` | Selección | 1 · 2-10 · 11-50 · 51-200 · 200+ |
| `iapro_proceso_principal` | Selección | atencion · documentos · datos · ventas · contenido · otro |
| `iapro_plazo` | Selección | este_mes · 1-3_meses · 3-6_meses · explorando |
| `iapro_calificacion` | Selección | pendiente · califica · no_es_para_ti · no_es_momento |
| `iapro_paso_embudo` | Selección | contacto · preguntas · agenda · agendado |
| `iapro_consentimiento_marketing` | Casilla | sí / no |
| `iapro_fecha_consentimiento` | Fecha y hora | — |
| `iapro_utm_source`, `iapro_utm_medium`, `iapro_utm_campaign`, `iapro_utm_content` | Texto | — |

Campos estándar usados: `firstname`, `email`, `phone`, `company`, `lifecyclestage = lead`.

## Medición

| Evento | Cuándo | Dónde |
|---|---|---|
| `PageView` | Al cargar, solo con consentimiento | Meta Pixel |
| `Lead` | Al terminar el paso 1 | Meta Pixel |
| `Schedule` | Al confirmar la reserva | Meta Pixel |

Métrica de la semana: **diagnósticos agendados por cada 100 visitas a `/empezar`**, separada por `utm_content` (el video que trajo a la persona).

## Lo único que necesitamos de ti

Ordenado para que lo hagas en una sola sentada de unos 30 minutos. Cada paso tiene su guía en [docs/guias/](guias/).

| # | Qué | Por qué solo tú | Tiempo |
|---|---|---|---|
| 1 | ✅ Hecho: Pixel `iapro-embudo` (ID `1647056123539279`) y propiedades de HubSpot creados | Son cambios en tus cuentas | — |
| 2 | Crear la cuenta de Railway, conectar el repo y pegar el token de HubSpot en sus variables | Es una cuenta con pago (US$5/mes) y un secreto | 15 min |
| 3 | Ajustar el evento de Calendly (30 min + Google Meet) y pasarme su enlace | Es tu calendario | 5 min |
| 4 | Darme razón social, RUT, domicilio y correo para solicitudes de datos | Lo exige la ley 21.719 en la política de privacidad | 2 min |

**Puede esperar, no frena el lanzamiento:**

- Decidir qué hacer con HostGator y mover el DNS a Cloudflare (guía lista; me necesitas solo para el último paso).
- Video previo a la llamada (te dejo el guion; lo haces con tu editor y voz IA).
- Logos de clientes con permiso.
- Logo en SVG. Mientras tanto uso el wordmark "iapro" en texto.

## Cómo seguimos: tandas

| Tanda | Qué hace el equipo | Qué te pide |
|---|---|---|
| 1 (esta) | Decisiones, textos, legales, app completa del Peldaño 1 con pruebas, guías | Los 4 pasos de arriba |
| 2 | Crea Pixel y propiedades, conecta Calendly y HubSpot, despliega en Railway, prueba de punta a punta | Una reserva de prueba desde tu celular |
| 3 | Perfil de Instagram: bio, 3 posts fijados y destacadas (diseños en Canva), comentario → DM automático | Conectar ManyChat a tu Instagram |
| 4 | Motor de contenido: 30 guiones, plantillas y calendario de publicación | Revisar los guiones en una sola pasada |
| 5 | Seguimiento: recordatorios de la cita y secuencia para quien no agendó | Nada nuevo |

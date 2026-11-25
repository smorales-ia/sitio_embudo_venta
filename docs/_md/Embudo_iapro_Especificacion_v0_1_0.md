**Embudo iapro · Especificación**

**v0.1.0** · Embudo de captación del Diagnóstico de automatización con IA de iapro (Peldaño 1). Única y normativa para la fábrica: si el código, un documento o un issue chocan con ella, manda la Spec (y se corrige el otro o se sube la versión de la Spec).

**Versión** 0.1.0 · 25-nov-2026 · Primera versión. Describe el Peldaño 1 ya construido (landing `/empezar`, `POST /api/lead` a HubSpot, agenda con Calendly, Meta Pixel con consentimiento, legales de la ley 21.719) y marca lo pendiente en §5.

# Nota metodológica

- **Fuentes.** Las decisiones de producto y los textos salen de `docs/decisiones-equipo.md` (25-nov-2026); el diseño por peldaños, de `docs/arquitectura-peldanos.md`; el orden de lo que viene, de `docs/roadmap-80-20.md`. Los textos literales de la interfaz viven en `src/content/landing.ts`: la Spec no los copia, los nombra.
- **Estado de cada requisito.** «construido» = está en `main` con su prueba o su criterio comprobable en el código; «pendiente» = aún no existe. Un pendiente no se construye sin su issue.
- **Criterios verificables.** Cada requisito dice cómo se comprueba: una prueba de vitest (co-ubicada en `src/lib/*.test.ts`), un comando, o una observación concreta en la app desplegada. Las pruebas nunca llaman a HubSpot, Calendly ni Meta reales: usan un `fetch` simulado.
- **IDs.** RF = requisito funcional, RN = regla de negocio, RNF = requisito no funcional, TBD = pendiente. Un ID nunca se reutiliza: lo que se retira queda marcado «retirada».

# 1. App · landing de captación

Interfaz única del proyecto (`APP` en `factory.config.json`). Pública, sin sesión: la visita llega desde Instagram o Facebook, casi siempre en el teléfono.

## 1.1 Rutas

| Ruta | Qué hace | Archivo |
|---|---|---|
| `/` | Redirige a `/empezar` conservando el query string (UTM) | `next.config.ts` |
| `/empezar` | Encabezado, paso de contacto, 4 preguntas, agenda o pantalla de descarte | `src/app/empezar/page.tsx`, `src/components/funnel/` |
| `POST /api/lead` | Recibe el lead y hace upsert del contacto en HubSpot (§2.1) | `src/app/api/lead/route.ts` |
| `/gracias` | Próximos pasos, video y logos opcionales | `src/app/gracias/page.tsx` |
| `/legal/privacidad`, `/legal/cookies` | Textos legales (§3) | `src/app/legal/` |

## 1.2 Requisitos funcionales

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-01 | La portada `/` lleva a `/empezar` sin perder los UTM | construido | `GET /?utm_source=x` responde una redirección temporal a `/empezar?utm_source=x` |
| RF-02 | Paso de contacto: nombre, email de trabajo, WhatsApp (con +56 por defecto) y empresa; casilla de privacidad obligatoria y casilla de marketing opcional sin marcar | construido | `src/lib/lead.test.ts` («contactoSchema»): acepta un contacto válido, normaliza email y teléfono y da mensajes en español por campo |
| RF-03 | Al enviar el contacto se crea el contacto en HubSpot con `paso = contacto` y `calificacion = pendiente` | construido | `src/lib/hubspot.test.ts` («mapea el paso 1 a propiedades estándar e iapro_*») |
| RF-04 | Cuatro preguntas, una por pantalla (rol, tamaño, proceso principal, plazo), con botón para volver; las opciones son exactamente los valores internos de las propiedades de HubSpot (§2.1.1) | construido | `src/lib/lead.test.ts` («cada pregunta usa exactamente los valores de la tabla de propiedades») |
| RF-05 | Al responder la última pregunta se califica en el navegador (RN-01 a RN-03) y se actualiza el contacto con respuestas, calificación y paso | construido | `src/lib/calificacion.test.ts` y `src/lib/hubspot.test.ts` («mapea las respuestas y la calificación sin reenviar datos de contacto») |
| RF-06 | Quien califica ve la agenda: widget de Calendly con nombre, email y UTM precargados | construido | `src/lib/calendly.test.ts` («arma la URL de Calendly con nombre, email y UTM») |
| RF-07 | Sin enlace de Calendly válido, el paso de agenda muestra «La agenda está en configuración» en vez del widget | construido | Con `calendlyUrl` vacío en `src/config/publico.ts` y sin `NEXT_PUBLIC_CALENDLY_URL`, el paso de agenda no carga el widget |
| RF-08 | Al confirmar la reserva (mensaje `calendly.event_scheduled` cuyo origen es calendly.com) se marca `paso = agendado`, se envía el evento `Schedule` y se pasa a `/gracias` | construido | `src/lib/calendly.test.ts` («solo acepta mensajes de calendly.com»); en producción, TBD-01 |
| RF-09 | Pantallas de descarte «no es para ti» y «todavía no es el momento» con su botón a Instagram | construido | Respondiendo «Estudiante» se ve la primera; «Solo yo» o «Solo estoy explorando», la segunda |
| RF-10 | `/gracias`: tres pasos; la sección del video aparece solo si hay ID de YouTube; la de logos, solo si hay logos | construido | Con `videoGraciasYoutubeId` vacío no aparece el video; con logos vacíos no aparece la prueba social |
| RF-11 | Los UTM de la URL se guardan 30 días en el navegador; si la persona vuelve con UTM nuevos, reemplazan a los guardados (último contacto) | construido | `src/lib/utm.test.ts` |
| RF-12 | Campo trampa (honeypot): si viene lleno, el servidor responde éxito sin guardar y el navegador no envía eventos al Pixel | construido | `src/lib/lead.test.ts` («honeypotLleno») |
| RF-13 | Al cambiar de pantalla, la vista sube al inicio y el foco va al título del paso | construido | Navegando con teclado, el foco queda en el título de cada paso |

## 1.3 Reglas de negocio

| ID | Regla | Estado | Criterio verificable |
|---|---|---|---|
| RN-01 | Rol «Estudiante o quiero aprender IA para mí» → «no es para ti». Tiene prioridad sobre RN-02 | construido | `src/lib/calificacion.test.ts` |
| RN-02 | Tamaño «Solo yo» o plazo «Solo estoy explorando» → «todavía no es el momento» | construido | `src/lib/calificacion.test.ts` |
| RN-03 | Quien es descartado igual queda en HubSpot, con `paso = preguntas` y el motivo en `iapro_calificacion`; el proceso principal nunca descarta | construido | `src/lib/calificacion.test.ts` («quien es descartado queda en 'preguntas'») |
| RN-04 | `lifecyclestage = lead` se envía solo al crear el contacto (paso de contacto), nunca en los pasos siguientes | construido | `src/lib/hubspot.test.ts` |
| RN-05 | Sin aceptar la política de privacidad no se guarda ningún dato de contacto | construido | `src/lib/lead.test.ts` («exige aceptar la privacidad en el paso de contacto») |

# 2. Integraciones

## 2.1 POST /api/lead y HubSpot

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-14 | El cuerpo se valida con zod: JSON ilegible o datos inválidos → 400 con los errores por campo; los campos desconocidos se descartan | construido | `src/lib/lead.test.ts` («leadSchema») |
| RF-15 | Upsert del contacto por email en el endpoint batch de contactos de HubSpot, con el token como Bearer; se llama 3 veces por lead (contacto, preguntas, agendado) y solo se envían las propiedades que vienen | construido | `src/lib/hubspot.test.ts` («buildUpsertBody», «solo envía las propiedades que vienen») |
| RF-16 | Reintenta en 429, 5xx y errores de red: 2 reintentos con espera de 500 y 1000 ms, respetando `Retry-After` (máximo 10 s); no reintenta otros 4xx; el 207 multiestado cuenta como fallo | construido | `src/lib/hubspot.test.ts` («upsertContact») |
| RF-17 | Sin `HUBSPOT_TOKEN` o tras el fallo definitivo, el lead completo queda en los logs (eventos `lead_sin_hubspot` o `lead_hubspot_fallido`) y se responde 202: el usuario nunca queda bloqueado | construido | `src/lib/hubspot.test.ts` («processLead») |

### 2.1.1 Propiedades de HubSpot

Creadas el 25-nov-2026 en el grupo «Información del contacto»; sus etiquetas empiezan con «Embudo iapro:». Los valores de selección son los de `src/lib/lead.ts`.

| Propiedad | Tipo | Valores |
|---|---|---|
| `iapro_rol` | Selección | dueno · gerente · empleado · estudiante |
| `iapro_tamano_empresa` | Selección | 1 · 2-10 · 11-50 · 51-200 · 200+ |
| `iapro_proceso_principal` | Selección | atencion · documentos · datos · ventas · contenido · otro |
| `iapro_plazo` | Selección | este_mes · 1-3_meses · 3-6_meses · explorando |
| `iapro_calificacion` | Selección | pendiente · califica · no_es_para_ti · no_es_momento |
| `iapro_paso_embudo` | Selección | contacto · preguntas · agenda · agendado |
| `iapro_consentimiento_marketing` | Casilla | true / false |
| `iapro_fecha_consentimiento` | Fecha y hora | ISO 8601 con zona |
| `iapro_utm_source`, `iapro_utm_medium`, `iapro_utm_campaign`, `iapro_utm_content` | Texto | hasta 200 caracteres |

Campos estándar: `firstname`, `email` (llave del upsert), `phone`, `company`, `lifecyclestage`.

## 2.2 Calendly

Evento «Diagnóstico Gratuito iapro» (30 minutos, videollamada), incrustado con el script oficial de Calendly; sirve el plan gratis. El enlace está en `src/config/publico.ts`. Requisitos: RF-06 a RF-08.

## 2.3 Meta Pixel y medición

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-18 | El Pixel «iapro-embudo» se carga solo si hay ID y la persona aceptó las cookies de medición; si después las rechaza, deja de enviar (`consent revoke`) | construido | Sin aceptar el banner, la página no pide `connect.facebook.net`; tras aceptar, sí |
| RF-19 | Eventos: `PageView` una vez por ruta, `Lead` al terminar el paso de contacto y `Schedule` al confirmar la reserva | construido | Con el Pixel cargado, la herramienta de eventos de Meta muestra los tres eventos en ese orden |

Métrica de la semana: diagnósticos agendados por cada 100 visitas a `/empezar`, separada por `utm_content`.

# 3. Privacidad y consentimiento (ley 21.719)

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RF-20 | Banner de cookies con aceptar y rechazar; la elección se guarda 6 meses en la cookie propia `iapro_consent` (SameSite=Lax, Secure en https) y se puede reabrir desde el pie de página | construido | `src/lib/consent.test.ts` |
| RF-21 | `/legal/privacidad` y `/legal/cookies` muestran `content/legal/*.md` con los datos de `src/config/empresa.ts`; un token sin valor queda a la vista para detectarlo; el RUT no se publica (decisión del dueño, 25-nov-2026) | construido | `src/lib/tokens.test.ts` |
| RF-22 | El consentimiento de marketing se guarda con su fecha y hora (`iapro_fecha_consentimiento`) | construido | `src/lib/hubspot.test.ts` («marca el consentimiento de marketing como 'true'») |

# 4. Requisitos no funcionales

| ID | Requisito | Estado | Criterio verificable |
|---|---|---|---|
| RNF-01 | Los valores públicos (Pixel, enlace de Calendly, video) viven en `src/config/publico.ts`; una variable `NEXT_PUBLIC_*` con valor tiene prioridad y queda fija al compilar | construido | `valorPublico` de `src/config/publico.ts` |
| RNF-02 | Único secreto: `HUBSPOT_TOKEN`, solo en el servidor y en las variables de Railway; nunca en el repo ni con prefijo `NEXT_PUBLIC_` | construido | El job `secretos` del gate (regla `hubspot-private-app-token` de `.github/gitleaks.toml`) no encuentra tokens |
| RNF-03 | Node 22 (`.nvmrc`), pnpm 9.15.9; Railway compila con `pnpm build` y arranca con `pnpm start` usando `PORT` | construido | El gate (`.github/workflows/gate.yml`) corre lint, tipos, pruebas y build en verde |
| RNF-04 | Las pruebas nunca llaman a servicios reales: HubSpot, Calendly y Meta van simulados | construido | `src/lib/hubspot.test.ts` usa un `fetch` simulado |
| RNF-05 | Español de Chile neutro, tuteo, sin jerga técnica en la interfaz | construido | Textos de `src/content/landing.ts` |
| RNF-06 | Pensada primero para el teléfono (375 px de ancho) | construido | `/empezar` y `/gracias` se usan completas a 375 px sin desplazamiento horizontal |

# 5. Pendientes

Lo que falta para que el embudo traiga y siga leads solo. Ninguno se construye sin su issue.

| ID | Pendiente | Estado | Criterio de cierre |
|---|---|---|---|
| TBD-01 | Prueba real de punta a punta en producción: reserva en Calendly desde un celular | pendiente | El contacto de prueba queda en HubSpot con las propiedades de §2.1.1, `paso = agendado`, y la invitación llega al correo |
| TBD-02 | Servicio de producción en Railway con `HUBSPOT_TOKEN` y dominio público | pendiente | `POST /api/lead` responde 200 (no 202) y los logs no muestran `lead_sin_hubspot` |
| TBD-03 | Dominio `go.iapro.cl` (requiere sacar el DNS de HostGator) | pendiente | `https://go.iapro.cl/empezar` abre la app con certificado válido |
| TBD-04 | Perfil de Instagram: bio con un solo enlace con UTM, 3 posts fijados y destacadas (tanda 3) | pendiente | La bio enlaza a `/empezar?utm_source=ig_bio` y los 3 posts están fijados |
| TBD-05 | Comentario con palabra clave → DM automático con el enlace, con ManyChat (tanda 3) | pendiente | Comentar la palabra clave en un Reel trae el DM con el enlace y su `utm_content` |
| TBD-06 | Motor de contenido sin cara: 30 guiones, plantillas y calendario de publicación (tanda 4) | pendiente | Hay 30 guiones revisados y publicaciones programadas por un mes |
| TBD-07 | Seguimiento: recordatorios de la cita y secuencia para quien no agendó, con HubSpot o n8n (tanda 5) | pendiente | Un lead que no agenda recibe la secuencia; uno que agenda recibe los recordatorios |
| TBD-08 | Video de 2 minutos para `/gracias` (guion en `docs/guion-video-gracias.md`) | pendiente | `videoGraciasYoutubeId` tiene valor y la sección se ve en `/gracias` |
| TBD-09 | Logos de clientes con permiso para la prueba social de `/gracias` | pendiente | Los logos aparecen en `/gracias` |
| TBD-10 | Zona horaria y moneda del portal de HubSpot (hoy US/Eastern y USD) | pendiente | Decisión del responsable aplicada en la configuración del portal |

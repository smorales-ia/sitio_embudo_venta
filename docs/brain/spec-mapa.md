# Mapa de la Spec · generado, no editar a mano

> Generado por `pnpm spec:mapa` (`scripts/brain/spec-mapa.mjs`) desde `docs/_md/Embudo_iapro_Especificacion_v0_2_0.md`. **No es especificación**: solo
> ubica. Para leer, usa `Read` con `offset` = línea inicial y `limit` = nº de líneas. Si algo choca, manda la Spec.
> Si este mapa no calza con la Spec, el CI falla (`--check`): regenéralo en el mismo commit que cambia la Spec.

- **Spec:** `docs/_md/Embudo_iapro_Especificacion_v0_2_0.md` · versión del cuerpo **0.2.0** · 210 líneas
- **sha256:** `e8f6777e19ed9ad5`
- **Portada + historial de versiones:** líneas 1–8; nota metodológica y cambios entre versiones: 9–15.
  Es historia (15 líneas): no la leas para construir; usa la tabla de versiones si necesitas una.

## Secciones

| § | Título | IF | Desde | Hasta | Líneas |
|---|---|---|---:|---:|---:|
| — | Nota metodológica |  | 9 | 15 | 7 |
| §1 | App · landing de captación | APP | 16 | 62 | 47 |
| §1.1 |   Rutas | APP | 20 | 32 | 13 |
| §1.2 |   Requisitos funcionales | APP | 33 | 52 | 20 |
| §1.3 |   Reglas de negocio | APP | 53 | 62 | 10 |
| §2 | Integraciones |  | 63 | 172 | 110 |
| §2.1 |   POST /api/lead y HubSpot |  | 65 | 108 | 44 |
| §2.1.1 |     Propiedades de HubSpot |  | 74 | 108 | 35 |
| §2.2 |   Calendly |  | 109 | 112 | 4 |
| §2.3 |   Meta Pixel y medición |  | 113 | 121 | 9 |
| §2.4 |   Recordatorios de la cita (n8n) |  | 122 | 146 | 25 |
| §2.4.1 |     Plantillas de los recordatorios |  | 140 | 146 | 7 |
| §2.5 |   Email marketing · secuencia S1 (Brevo y n8n) |  | 147 | 172 | 26 |
| §2.5.1 |     Textos de la secuencia S1 |  | 169 | 172 | 4 |
| §3 | Privacidad y consentimiento (ley 21.719) |  | 173 | 180 | 8 |
| §4 | Requisitos no funcionales |  | 181 | 191 | 11 |
| §5 | Pendientes |  | 192 | 210 | 19 |

## Historial de versiones (portada)

| Versión | Fecha | Línea |
|---|---|---:|
| 0.2.0 | 26-nov-2026 | 6 |
| 0.1.0 | 25-nov-2026 | 7 |

## IDs

Columnas: **Def.** = línea donde se define (fila de tabla o encabezado que empieza por el ID) y su §;
**§13** = línea en el índice de RN → § donde se enuncia (muchas RN se enuncian en prosa, sin fila propia);
**Citado en** = § que lo mencionan (×n); **hist** = menciones en portada y nota metodológica (líneas 1–15).
⚠ = más de una definición, ninguna, o estados distintos entre definiciones (revisar). Los `D-xx` de la Spec son decisiones pendientes
de §15: **no** son los `D-xx` del plan de IF-02 que cita `CLAUDE.md` (D-01, D-03, D-15). Y `RF-09` en el
repo/brain = extracción con Claude (SC07 en la Spec); `RF-09` de la Spec = acceso autenticado del tasador (§2.1).


### RF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RF-01 | La portada `/` lleva a `/empezar` sin perder los UTM |  | 37 (§1.2) |  |  |  |
| RF-02 | ~~Paso de contacto con WhatsApp~~ | retirada | 38 (§1.2 · retirada) |  |  | 1 |
| RF-03 | Al enviar el contacto se crea el contacto en HubSpot con `pa |  | 39 (§1.2) |  |  |  |
| RF-04 | Cuatro preguntas, una por pantalla (rol, tamaño, proceso pri |  | 40 (§1.2) |  |  |  |
| RF-05 | Al responder la última pregunta se califica en el navegador  |  | 41 (§1.2) |  | §1.2 · §2.1 |  |
| RF-06 | Quien califica ve la agenda: widget de Calendly con nombre,  |  | 42 (§1.2) |  | §2.2 |  |
| RF-07 | Sin enlace de Calendly válido, el paso de agenda muestra «La |  | 43 (§1.2) |  |  |  |
| RF-08 | Al confirmar la reserva (mensaje `calendly.event_scheduled`  |  | 44 (§1.2) |  | §2.2 |  |
| RF-09 | Pantallas de descarte «no es para ti» y «todavía no es el mo |  | 45 (§1.2) |  |  |  |
| RF-10 | `/gracias`: tres pasos; la sección del video aparece solo si |  | 46 (§1.2) |  |  |  |
| RF-11 | Los UTM de la URL se guardan 30 días en el navegador; si la  |  | 47 (§1.2) |  |  |  |
| RF-12 | Campo trampa (honeypot): si viene lleno, el servidor respond |  | 48 (§1.2) |  |  |  |
| RF-13 | Al cambiar de pantalla, la vista sube al inicio y el foco va |  | 49 (§1.2) |  |  |  |
| RF-14 | El cuerpo se valida con zod: JSON ilegible o datos inválidos |  | 69 (§2.1) |  |  |  |
| RF-15 | Upsert del contacto por email en el endpoint batch de contac |  | 70 (§2.1) |  | §1.2 |  |
| RF-16 | Reintenta en 429, 5xx y errores de red: 2 reintentos con esp |  | 71 (§2.1) |  |  |  |
| RF-17 | Sin `HUBSPOT_TOKEN` o tras el fallo definitivo, el lead comp |  | 72 (§2.1) |  |  |  |
| RF-18 | El Pixel «iapro-embudo» se carga solo si hay ID y la persona |  | 117 (§2.3) |  |  |  |
| RF-19 | Eventos: `PageView` una vez por ruta, `Lead` al terminar el  |  | 118 (§2.3) |  |  |  |
| RF-20 | Banner de cookies con aceptar y rechazar; la elección se gua |  | 177 (§3) |  |  |  |
| RF-21 | `/legal/privacidad` y `/legal/cookies` muestran `content/leg |  | 178 (§3) |  |  |  |
| RF-22 | El consentimiento de marketing se guarda con su fecha y hora |  | 179 (§3) |  |  |  |
| RF-23 | Paso de contacto: nombre, email de trabajo y empresa; casill |  | 50 (§1.2) |  | §1.2 | 1 |
| RF-24 | Quien califica ve, antes de la agenda, una pantalla propia p |  | 51 (§1.2) |  | §1.2 · §2.1 | 1 |
| RF-25 | `POST /api/calendly` recibe los webhooks `invitee.created` e |  | 128 (§2.4) |  | §2.5 · §5 |  |
| RF-26 | `GET /api/recordatorios/pendientes`, firmado con HMAC-SHA256 |  | 129 (§2.4) |  | §2.4 · §2.4.1 |  |
| RF-27 | `POST /api/recordatorios/enviado`, firmado igual, marca en H |  | 130 (§2.4) |  | §2.4 |  |
| RF-28 | Workflow de n8n `embudo-recordatorios`: cada 10 minutos llam |  | 131 (§2.4) |  |  |  |
| RF-29 | Sin `CALENDLY_WEBHOOK_SECRET` o `N8N_HMAC_SECRET`, los endpo |  | 132 (§2.4) |  | §5 |  |
| RF-30 | `POST /api/email/pendientes`, firmado con HMAC-SHA256 (`N8N_ |  | 153 (§2.5) |  | §2.5 ×2 | 1 |
| RF-31 | `POST /api/email/enviado`, firmado igual, con `{ email, corr |  | 154 (§2.5) |  | §2.5 ×2 |  |
| RF-32 | `POST /api/email/brevo` recibe los webhooks de Brevo con `Au |  | 155 (§2.5) |  | §2.5 ×2 |  |
| RF-33 | Baja: `/email/baja?t=<token>` muestra un botón que hace `POS |  | 156 (§2.5) |  | §1.1 · §2.5 |  |
| RF-34 | `/agendar?t=<token>` muestra el calendario precargado con el |  | 157 (§2.5) |  | §1.1 · §2.5 |  |
| RF-35 | Workflow de n8n `embudo-email-envios`: cada 10 minutos llama |  | 158 (§2.5) |  | §2.1.1 | 1 |

### RN

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RN-01 | Rol «Estudiante o quiero aprender IA para mí» → «no es para  |  | 57 (§1.3) |  | §1.2 |  |
| RN-02 | Tamaño «Solo yo» o plazo «Solo estoy explorando» → «todavía  |  | 58 (§1.3) |  | §1.3 |  |
| RN-03 | Quien es descartado igual queda en HubSpot, con `paso = preg |  | 59 (§1.3) |  | §1.2 |  |
| RN-04 | `lifecyclestage = lead` se envía solo al crear el contacto ( |  | 60 (§1.3) |  |  |  |
| RN-05 | Sin aceptar la política de privacidad no se guarda ningún da |  | 61 (§1.3) |  |  |  |
| RN-06 | Recordatorio de 24 h: toca entre 24 h y 3 h antes del inicio |  | 136 (§2.4) |  | §2.4 ×2 |  |
| RN-07 | Recordatorio de 1 h: toca dentro de los 60 minutos previos a |  | 137 (§2.4) |  | §2.4 ×2 |  |
| RN-08 | Los recordatorios son mensajes de servicio: no dependen del  |  | 138 (§2.4) |  |  |  |
| RN-09 | Entra a S1 quien tiene `iapro_calificacion = califica`, `iap |  | 162 (§2.5) |  | §2.5 ×2 | 1 |
| RN-10 | Cada correo espera un mínimo de días corridos desde el anter |  | 163 (§2.5) |  | §2.5 ×2 |  |
| RN-11 | Los correos salen de lunes a viernes, de 9:00 a 18:00, hora  |  | 164 (§2.5) |  | §2.5 ×2 |  |
| RN-12 | Se mide por el clic. Un clic no cuenta si llega menos de 2 m |  | 165 (§2.5) |  | §2.1.1 ×2 · §2.5 |  |
| RN-13 | Los enlaces de los correos llevan un token `<id de HubSpot>. |  | 166 (§2.5) |  | §2.5 |  |
| RN-14 | Quien agenda sale de la secuencia (`agendo`, con el último c |  | 167 (§2.5) |  | §2.5 ×2 | 1 |

### RNF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RNF-01 | Los valores públicos (Pixel, enlace de Calendly, video) vive |  | 185 (§4) |  |  |  |
| RNF-02 | Secretos solo en el servidor y en las variables de Railway ( |  | 186 (§4) |  |  |  |
| RNF-03 | Node 22 (`.nvmrc`), pnpm 9.15.9; Railway compila con `pnpm b |  | 187 (§4) |  |  |  |
| RNF-04 | Las pruebas nunca llaman a servicios reales: HubSpot, Calend |  | 188 (§4) |  |  |  |
| RNF-05 | Español de Chile neutro, tuteo, sin jerga técnica en la inte |  | 189 (§4) |  |  |  |
| RNF-06 | Pensada primero para el teléfono (375 px de ancho) |  | 190 (§4) |  |  |  |

### TBD

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| TBD-01 | Prueba real de punta a punta en producción: reserva en Calen |  | 198 (§5) |  | §1.2 |  |
| TBD-02 | Servicio de producción en Railway con `HUBSPOT_TOKEN` y domi |  | 199 (§5) |  |  |  |
| TBD-03 | Dominio `go.iapro.cl` (requiere sacar el DNS de HostGator) |  | 200 (§5) |  |  |  |
| TBD-04 | Perfil de Instagram: bio con un solo enlace con UTM, 3 posts |  | 201 (§5) |  |  |  |
| TBD-05 | Comentario con palabra clave → DM automático con el enlace,  |  | 202 (§5) |  |  |  |
| TBD-06 | Motor de contenido sin cara: 30 guiones, plantillas y calend |  | 203 (§5) |  |  |  |
| TBD-07 | ~~Seguimiento con HubSpot o n8n~~ | retirada | 204 (§5 · retirada) |  |  |  |
| TBD-08 | Video de 2 minutos para `/gracias` (guion en `docs/guion-vid |  | 205 (§5) |  |  |  |
| TBD-09 | Logos de clientes con permiso para la prueba social de `/gra |  | 206 (§5) |  |  |  |
| TBD-10 | Zona horaria y moneda del portal de HubSpot |  | 207 (§5) |  |  |  |
| TBD-11 | Email marketing por segmento con Brevo (plan gratis) y n8n,  |  | 208 (§5) |  | §2.5 · §5 ×2 | 2 |
| TBD-12 | Agregar Brevo a la tabla de proveedores de `content/legal/pr |  | 209 (§5) |  |  | 1 |

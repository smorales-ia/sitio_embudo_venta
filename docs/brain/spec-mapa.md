# Mapa de la Spec · generado, no editar a mano

> Generado por `pnpm spec:mapa` (`scripts/brain/spec-mapa.mjs`) desde `docs/_md/Embudo_iapro_Especificacion_v0_3_0.md`. **No es especificación**: solo
> ubica. Para leer, usa `Read` con `offset` = línea inicial y `limit` = nº de líneas. Si algo choca, manda la Spec.
> Si este mapa no calza con la Spec, el CI falla (`--check`): regenéralo en el mismo commit que cambia la Spec.

- **Spec:** `docs/_md/Embudo_iapro_Especificacion_v0_3_0.md` · versión del cuerpo **0.3.0** · 236 líneas
- **sha256:** `4b8d3dc13862a4bc`
- **Portada + historial de versiones:** líneas 1–12; nota metodológica y cambios entre versiones: 13–19.
  Es historia (19 líneas): no la leas para construir; usa la tabla de versiones si necesitas una.

## Secciones

| § | Título | IF | Desde | Hasta | Líneas |
|---|---|---|---:|---:|---:|
| — | Nota metodológica |  | 13 | 19 | 7 |
| §1 | App · landing de captación | APP | 20 | 72 | 53 |
| §1.1 |   Rutas | APP | 24 | 40 | 17 |
| §1.2 |   Requisitos funcionales | APP | 41 | 62 | 22 |
| §1.3 |   Reglas de negocio | APP | 63 | 72 | 10 |
| §2 | Integraciones |  | 73 | 193 | 121 |
| §2.1 |   POST /api/lead y HubSpot |  | 75 | 118 | 44 |
| §2.1.1 |     Propiedades de HubSpot |  | 84 | 118 | 35 |
| §2.5 |   Supabase (fuente principal de leads) |  | 119 | 129 | 11 |
| §2.2 |   Calendly |  | 130 | 133 | 4 |
| §2.3 |   Meta Pixel y medición |  | 134 | 142 | 9 |
| §2.4 |   Recordatorios de la cita (n8n) |  | 143 | 167 | 25 |
| §2.4.1 |     Plantillas de los recordatorios |  | 161 | 167 | 7 |
| §2.6 |   Email marketing · secuencia S1 (Brevo y n8n) |  | 168 | 193 | 26 |
| §2.6.1 |     Textos de la secuencia S1 |  | 190 | 193 | 4 |
| §3 | Privacidad y consentimiento (ley 21.719) |  | 194 | 201 | 8 |
| §4 | Requisitos no funcionales |  | 202 | 212 | 11 |
| §5 | Pendientes |  | 213 | 236 | 24 |

## Historial de versiones (portada)

| Versión | Fecha | Línea |
|---|---|---:|
| 0.3.0 | 28-nov-2026 | 9 |
| 0.2.0 | 26-nov-2026 | 10 |
| 0.1.0 | 25-nov-2026 | 11 |

## IDs

Columnas: **Def.** = línea donde se define (fila de tabla o encabezado que empieza por el ID) y su §;
**§13** = línea en el índice de RN → § donde se enuncia (muchas RN se enuncian en prosa, sin fila propia);
**Citado en** = § que lo mencionan (×n); **hist** = menciones en portada y nota metodológica (líneas 1–19).
⚠ = más de una definición, ninguna, o estados distintos entre definiciones (revisar). Los `D-xx` de la Spec son decisiones pendientes
de §15: **no** son los `D-xx` del plan de IF-02 que cita `CLAUDE.md` (D-01, D-03, D-15). Y `RF-09` en el
repo/brain = extracción con Claude (SC07 en la Spec); `RF-09` de la Spec = acceso autenticado del tasador (§2.1).


### RF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RF-01 | La portada `/` lleva a `/empezar` sin perder los UTM: es la  |  | 45 (§1.2) |  | §1.1 | 1 |
| RF-02 | ~~Paso de contacto con WhatsApp~~ | retirada | 48 (§1.2 · retirada) |  |  | 1 |
| RF-03 | Al enviar el contacto se crea el contacto en HubSpot con `pa |  | 49 (§1.2) |  |  |  |
| RF-04 | Cuatro preguntas, una por pantalla (rol, tamaño, proceso pri |  | 50 (§1.2) |  |  |  |
| RF-05 | Al responder la última pregunta se califica en el navegador  |  | 51 (§1.2) |  | §1.2 · §2.1 |  |
| RF-06 | Quien califica ve la agenda: widget de Calendly con nombre,  |  | 52 (§1.2) |  | §2.2 |  |
| RF-07 | Sin enlace de Calendly válido, el paso de agenda muestra «La |  | 53 (§1.2) |  |  |  |
| RF-08 | Al confirmar la reserva (mensaje `calendly.event_scheduled`  |  | 54 (§1.2) |  | §2.2 |  |
| RF-09 | Pantallas de descarte «no es para ti» y «todavía no es el mo |  | 55 (§1.2) |  |  |  |
| RF-10 | `/gracias`: tres pasos; la sección del video aparece solo si |  | 56 (§1.2) |  |  |  |
| RF-11 | Los UTM de la URL se guardan 30 días en el navegador; si la  |  | 57 (§1.2) |  |  |  |
| RF-12 | Campo trampa (honeypot): si viene lleno, el servidor respond |  | 58 (§1.2) |  |  |  |
| RF-13 | Al cambiar de pantalla, la vista sube al inicio y el foco va |  | 59 (§1.2) |  |  |  |
| RF-14 | El cuerpo se valida con zod: JSON ilegible o datos inválidos |  | 79 (§2.1) |  |  |  |
| RF-15 | Upsert del contacto por email en el endpoint batch de contac |  | 80 (§2.1) |  | §1.2 · §2.5 |  |
| RF-16 | Reintenta en 429, 5xx y errores de red: 2 reintentos con esp |  | 81 (§2.1) |  |  |  |
| RF-17 | Sin `HUBSPOT_TOKEN` o tras el fallo definitivo, el lead comp |  | 82 (§2.1) |  | §2.5 |  |
| RF-18 | El Pixel «iapro-embudo» se carga solo si hay ID y la persona |  | 138 (§2.3) |  |  |  |
| RF-19 | Eventos: `PageView` una vez por ruta, `Lead` al terminar el  |  | 139 (§2.3) |  |  |  |
| RF-20 | Banner de cookies con aceptar y rechazar; la elección se gua |  | 198 (§3) |  |  |  |
| RF-21 | `/legal/privacidad` y `/legal/cookies` muestran `content/leg |  | 199 (§3) |  |  |  |
| RF-22 | El consentimiento de marketing se guarda con su fecha y hora |  | 200 (§3) |  |  |  |
| RF-23 | Paso de contacto: nombre, email de trabajo y empresa; casill |  | 60 (§1.2) |  | §1.2 | 1 |
| RF-24 | Quien califica ve, antes de la agenda, una pantalla propia p |  | 61 (§1.2) |  | §1.2 · §2.1 | 1 |
| RF-25 | `POST /api/calendly` recibe los webhooks `invitee.created` e |  | 149 (§2.4) |  | §2.6 · §5 | 1 |
| RF-26 | `GET /api/recordatorios/pendientes`, firmado con HMAC-SHA256 |  | 150 (§2.4) |  | §2.4 ×2 · §2.4.1 |  |
| RF-27 | `POST /api/recordatorios/enviado`, firmado igual, marca en H |  | 151 (§2.4) |  | §2.4 |  |
| RF-28 | Workflow de n8n `embudo-recordatorios`: cada 10 minutos llam |  | 152 (§2.4) |  |  | 2 |
| RF-29 | Sin `CALENDLY_WEBHOOK_SECRET` o `N8N_HMAC_SECRET`, los endpo |  | 153 (§2.4) |  | §5 | 1 |
| RF-30 | Orden de cada llamada a `POST /api/lead`: primero el upsert  |  | 125 (§2.5) |  |  | 1 |
| RF-31 | Upsert en `leads` por email (`on_conflict=email`, `resolutio |  | 126 (§2.5) |  |  |  |
| RF-32 | Sin `SUPABASE_URL`/`SUPABASE_SECRET_KEY` (evento `lead_sin_s |  | 127 (§2.5) |  |  |  |
| RF-33 | `GET /api/salud` hace una consulta mínima a `leads` y respon |  | 128 (§2.5) |  | §1.1 | 1 |
| RF-34 | `POST /api/email/pendientes`, firmado con HMAC-SHA256 (`N8N_ |  | 174 (§2.6) |  | §2.6 ×2 | 1 |
| RF-35 | `POST /api/email/enviado`, firmado igual, con `{ email, corr |  | 175 (§2.6) |  | §2.6 ×2 |  |
| RF-36 | `POST /api/email/brevo` recibe los webhooks de Brevo con `Au |  | 176 (§2.6) |  | §2.6 ×2 |  |
| RF-37 | Baja: `/email/baja?t=<token>` muestra un botón que hace `POS |  | 177 (§2.6) |  | §1.1 · §2.6 |  |
| RF-38 | `/agendar?t=<token>` muestra el calendario precargado con el |  | 178 (§2.6) |  | §1.1 · §2.6 |  |
| RF-39 | Workflow de n8n `embudo-email-envios`: cada 10 minutos llama |  | 179 (§2.6) |  |  | 1 |
| RF-40 | `/documentos` es la landing de iapro Documentos de `docs/con |  | 46 (§1.2) |  | §1.1 | 1 |
| RF-41 | Las URL del WordPress viejo no dan error: `/about`, `/servic |  | 47 (§1.2) |  | §1.1 | 1 |

### RN

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RN-01 | Rol «Estudiante o quiero aprender IA para mí» → «no es para  |  | 67 (§1.3) |  | §1.2 |  |
| RN-02 | Tamaño «Solo yo» o plazo «Solo estoy explorando» → «todavía  |  | 68 (§1.3) |  | §1.3 |  |
| RN-03 | Quien es descartado igual queda en HubSpot, con `paso = preg |  | 69 (§1.3) |  | §1.2 |  |
| RN-04 | `lifecyclestage = lead` se envía solo al crear el contacto ( |  | 70 (§1.3) |  |  |  |
| RN-05 | Sin aceptar la política de privacidad no se guarda ningún da |  | 71 (§1.3) |  |  |  |
| RN-06 | Recordatorio de 24 h: toca entre 24 h y 3 h antes del inicio |  | 157 (§2.4) |  | §2.4 ×2 |  |
| RN-07 | Recordatorio de 1 h: toca dentro de los 60 minutos previos a |  | 158 (§2.4) |  | §2.4 ×2 |  |
| RN-08 | Los recordatorios son mensajes de servicio: no dependen del  |  | 159 (§2.4) |  |  |  |
| RN-09 | Entra a S1 quien tiene `iapro_calificacion = califica`, `iap |  | 183 (§2.6) |  | §2.6 ×2 | 1 |
| RN-10 | Cada correo espera un mínimo de días corridos desde el anter |  | 184 (§2.6) |  | §2.6 ×2 |  |
| RN-11 | Los correos salen de lunes a viernes, de 9:00 a 18:00, hora  |  | 185 (§2.6) |  | §2.6 ×2 |  |
| RN-12 | Se mide por el clic. Un clic no cuenta si llega menos de 2 m |  | 186 (§2.6) |  | §2.1.1 ×2 · §2.6 |  |
| RN-13 | Los enlaces de los correos llevan un token `<id de HubSpot>. |  | 187 (§2.6) |  | §2.6 |  |
| RN-14 | Quien agenda sale de la secuencia (`agendo`, con el último c |  | 188 (§2.6) |  | §2.6 ×2 | 1 |

### RNF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RNF-01 | Los valores públicos (Pixel, enlace de Calendly, video) vive |  | 206 (§4) |  |  |  |
| RNF-02 | Secretos solo en el servidor y en las variables de Railway ( |  | 207 (§4) |  |  |  |
| RNF-03 | Node 22 (`.nvmrc`), pnpm 9.15.9; Railway compila con `pnpm b |  | 208 (§4) |  |  |  |
| RNF-04 | Las pruebas nunca llaman a servicios reales: Supabase, HubSp |  | 209 (§4) |  |  |  |
| RNF-05 | Español de Chile neutro, tuteo, sin jerga técnica en la inte |  | 210 (§4) |  |  |  |
| RNF-06 | Pensada primero para el teléfono (375 px de ancho) |  | 211 (§4) |  |  |  |

### TBD

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| TBD-01 | Prueba real de punta a punta en producción: reserva en Calen |  | 219 (§5) |  | §1.2 |  |
| TBD-02 | Servicio de producción en Railway con `HUBSPOT_TOKEN` y domi |  | 220 (§5) |  |  |  |
| TBD-03 | Dominio `iapro.cl` (requiere sacar el DNS de HostGator; reem |  | 221 (§5) |  |  |  |
| TBD-04 | Perfil de Instagram: bio con un solo enlace con UTM, 3 posts |  | 222 (§5) |  |  |  |
| TBD-05 | Comentario con palabra clave → DM automático con el enlace,  |  | 223 (§5) |  |  |  |
| TBD-06 | Motor de contenido sin cara: 30 guiones, plantillas y calend |  | 224 (§5) |  |  |  |
| TBD-07 | ~~Seguimiento con HubSpot o n8n~~ | retirada | 225 (§5 · retirada) |  |  |  |
| TBD-08 | Video de 2 minutos para `/gracias` (guion en `docs/guion-vid |  | 226 (§5) |  |  |  |
| TBD-09 | Logos de clientes con permiso para la prueba social de `/gra |  | 227 (§5) |  |  |  |
| TBD-10 | Zona horaria y moneda del portal de HubSpot |  | 228 (§5) |  |  |  |
| TBD-11 | Email marketing por segmento con Brevo (plan gratis) y n8n,  |  | 229 (§5) |  | §2.1.1 · §2.6 · §5 ×2 | 2 |
| TBD-12 | Agregar Brevo a la tabla de proveedores de `content/legal/pr |  | 230 (§5) |  |  | 1 |
| TBD-13 | Proyecto de Supabase de producción con la migración aplicada |  | 231 (§5) |  |  |  |
| TBD-14 | Reenvío automático a HubSpot de los leads con `hubspot_sincr |  | 232 (§5) |  |  |  |
| TBD-15 | Llamada diaria a `GET /api/salud` de producción para que Sup |  | 233 (§5) |  |  |  |
| TBD-16 | Boletín mensual del footer del sitio («Un caso real de IA ap |  | 234 (§5) |  |  | 1 |
| TBD-17 | Video demo de `/documentos` (`docs/contenido/sitio-iapro-v3. |  | 235 (§5) |  |  | 1 |

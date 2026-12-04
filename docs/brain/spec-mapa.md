# Mapa de la Spec · generado, no editar a mano

> Generado por `pnpm spec:mapa` (`scripts/brain/spec-mapa.mjs`) desde `docs/_md/Embudo_iapro_Especificacion_v0_3_0.md`. **No es especificación**: solo
> ubica. Para leer, usa `Read` con `offset` = línea inicial y `limit` = nº de líneas. Si algo choca, manda la Spec.
> Si este mapa no calza con la Spec, el CI falla (`--check`): regenéralo en el mismo commit que cambia la Spec.

- **Spec:** `docs/_md/Embudo_iapro_Especificacion_v0_3_0.md` · versión del cuerpo **0.3.0** · 235 líneas
- **sha256:** `0f404788258ce1e6`
- **Portada + historial de versiones:** líneas 1–11; nota metodológica y cambios entre versiones: 12–18.
  Es historia (18 líneas): no la leas para construir; usa la tabla de versiones si necesitas una.

## Secciones

| § | Título | IF | Desde | Hasta | Líneas |
|---|---|---|---:|---:|---:|
| — | Nota metodológica |  | 12 | 18 | 7 |
| §1 | App · landing de captación | APP | 19 | 71 | 53 |
| §1.1 |   Rutas | APP | 23 | 39 | 17 |
| §1.2 |   Requisitos funcionales | APP | 40 | 61 | 22 |
| §1.3 |   Reglas de negocio | APP | 62 | 71 | 10 |
| §2 | Integraciones |  | 72 | 192 | 121 |
| §2.1 |   POST /api/lead y HubSpot |  | 74 | 117 | 44 |
| §2.1.1 |     Propiedades de HubSpot |  | 83 | 117 | 35 |
| §2.5 |   Supabase (fuente principal de leads) |  | 118 | 128 | 11 |
| §2.2 |   Calendly |  | 129 | 132 | 4 |
| §2.3 |   Meta Pixel y medición |  | 133 | 141 | 9 |
| §2.4 |   Recordatorios de la cita (n8n) |  | 142 | 166 | 25 |
| §2.4.1 |     Plantillas de los recordatorios |  | 160 | 166 | 7 |
| §2.6 |   Email marketing · secuencia S1 (Brevo y n8n) |  | 167 | 192 | 26 |
| §2.6.1 |     Textos de la secuencia S1 |  | 189 | 192 | 4 |
| §3 | Privacidad y consentimiento (ley 21.719) |  | 193 | 200 | 8 |
| §4 | Requisitos no funcionales |  | 201 | 211 | 11 |
| §5 | Pendientes |  | 212 | 235 | 24 |

## Historial de versiones (portada)

| Versión | Fecha | Línea |
|---|---|---:|
| 0.3.0 | 28-nov-2026 | 8 |
| 0.2.0 | 26-nov-2026 | 9 |
| 0.1.0 | 25-nov-2026 | 10 |

## IDs

Columnas: **Def.** = línea donde se define (fila de tabla o encabezado que empieza por el ID) y su §;
**§13** = línea en el índice de RN → § donde se enuncia (muchas RN se enuncian en prosa, sin fila propia);
**Citado en** = § que lo mencionan (×n); **hist** = menciones en portada y nota metodológica (líneas 1–18).
⚠ = más de una definición, ninguna, o estados distintos entre definiciones (revisar). Los `D-xx` de la Spec son decisiones pendientes
de §15: **no** son los `D-xx` del plan de IF-02 que cita `CLAUDE.md` (D-01, D-03, D-15). Y `RF-09` en el
repo/brain = extracción con Claude (SC07 en la Spec); `RF-09` de la Spec = acceso autenticado del tasador (§2.1).


### RF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RF-01 | La portada `/` lleva a `/empezar` sin perder los UTM: es la  |  | 44 (§1.2) |  | §1.1 | 1 |
| RF-02 | ~~Paso de contacto con WhatsApp~~ | retirada | 47 (§1.2 · retirada) |  |  | 1 |
| RF-03 | Al enviar el contacto se crea el contacto en HubSpot con `pa |  | 48 (§1.2) |  |  |  |
| RF-04 | Cuatro preguntas, una por pantalla (rol, tamaño, proceso pri |  | 49 (§1.2) |  |  |  |
| RF-05 | Al responder la última pregunta se califica en el navegador  |  | 50 (§1.2) |  | §1.2 · §2.1 |  |
| RF-06 | Quien califica ve la agenda: widget de Calendly con nombre,  |  | 51 (§1.2) |  | §2.2 |  |
| RF-07 | Sin enlace de Calendly válido, el paso de agenda muestra «La |  | 52 (§1.2) |  |  |  |
| RF-08 | Al confirmar la reserva (mensaje `calendly.event_scheduled`  |  | 53 (§1.2) |  | §2.2 |  |
| RF-09 | Pantallas de descarte «no es para ti» y «todavía no es el mo |  | 54 (§1.2) |  |  |  |
| RF-10 | `/gracias`: tres pasos; la sección del video aparece solo si |  | 55 (§1.2) |  |  |  |
| RF-11 | Los UTM de la URL se guardan 30 días en el navegador; si la  |  | 56 (§1.2) |  |  |  |
| RF-12 | Campo trampa (honeypot): si viene lleno, el servidor respond |  | 57 (§1.2) |  |  |  |
| RF-13 | Al cambiar de pantalla, la vista sube al inicio y el foco va |  | 58 (§1.2) |  |  |  |
| RF-14 | El cuerpo se valida con zod: JSON ilegible o datos inválidos |  | 78 (§2.1) |  |  |  |
| RF-15 | Upsert del contacto por email en el endpoint batch de contac |  | 79 (§2.1) |  | §1.2 · §2.5 |  |
| RF-16 | Reintenta en 429, 5xx y errores de red: 2 reintentos con esp |  | 80 (§2.1) |  |  |  |
| RF-17 | Sin `HUBSPOT_TOKEN` o tras el fallo definitivo, el lead comp |  | 81 (§2.1) |  | §2.5 |  |
| RF-18 | El Pixel «iapro-embudo» se carga solo si hay ID y la persona |  | 137 (§2.3) |  |  |  |
| RF-19 | Eventos: `PageView` una vez por ruta, `Lead` al terminar el  |  | 138 (§2.3) |  |  |  |
| RF-20 | Banner de cookies con aceptar y rechazar; la elección se gua |  | 197 (§3) |  |  |  |
| RF-21 | `/legal/privacidad` y `/legal/cookies` muestran `content/leg |  | 198 (§3) |  |  |  |
| RF-22 | El consentimiento de marketing se guarda con su fecha y hora |  | 199 (§3) |  |  |  |
| RF-23 | Paso de contacto: nombre, email de trabajo y empresa; casill |  | 59 (§1.2) |  | §1.2 | 1 |
| RF-24 | Quien califica ve, antes de la agenda, una pantalla propia p |  | 60 (§1.2) |  | §1.2 · §2.1 | 1 |
| RF-25 | `POST /api/calendly` recibe los webhooks `invitee.created` e |  | 148 (§2.4) |  | §2.6 · §5 | 1 |
| RF-26 | `GET /api/recordatorios/pendientes`, firmado con HMAC-SHA256 |  | 149 (§2.4) |  | §2.4 ×2 · §2.4.1 |  |
| RF-27 | `POST /api/recordatorios/enviado`, firmado igual, marca en H |  | 150 (§2.4) |  | §2.4 |  |
| RF-28 | Workflow de n8n `embudo-recordatorios`: cada 10 minutos llam |  | 151 (§2.4) |  |  | 1 |
| RF-29 | Sin `CALENDLY_WEBHOOK_SECRET` o `N8N_HMAC_SECRET`, los endpo |  | 152 (§2.4) |  | §5 | 1 |
| RF-30 | Orden de cada llamada a `POST /api/lead`: primero el upsert  |  | 124 (§2.5) |  |  | 1 |
| RF-31 | Upsert en `leads` por email (`on_conflict=email`, `resolutio |  | 125 (§2.5) |  |  |  |
| RF-32 | Sin `SUPABASE_URL`/`SUPABASE_SECRET_KEY` (evento `lead_sin_s |  | 126 (§2.5) |  |  |  |
| RF-33 | `GET /api/salud` hace una consulta mínima a `leads` y respon |  | 127 (§2.5) |  | §1.1 | 1 |
| RF-34 | `POST /api/email/pendientes`, firmado con HMAC-SHA256 (`N8N_ |  | 173 (§2.6) |  | §2.6 ×2 | 1 |
| RF-35 | `POST /api/email/enviado`, firmado igual, con `{ email, corr |  | 174 (§2.6) |  | §2.6 ×2 |  |
| RF-36 | `POST /api/email/brevo` recibe los webhooks de Brevo con `Au |  | 175 (§2.6) |  | §2.6 ×2 |  |
| RF-37 | Baja: `/email/baja?t=<token>` muestra un botón que hace `POS |  | 176 (§2.6) |  | §1.1 · §2.6 |  |
| RF-38 | `/agendar?t=<token>` muestra el calendario precargado con el |  | 177 (§2.6) |  | §1.1 · §2.6 |  |
| RF-39 | Workflow de n8n `embudo-email-envios`: cada 10 minutos llama |  | 178 (§2.6) |  |  | 1 |
| RF-40 | `/documentos` es la landing de iapro Documentos de `docs/con |  | 45 (§1.2) |  | §1.1 | 1 |
| RF-41 | Las URL del WordPress viejo no dan error: `/about`, `/servic |  | 46 (§1.2) |  | §1.1 | 1 |

### RN

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RN-01 | Rol «Estudiante o quiero aprender IA para mí» → «no es para  |  | 66 (§1.3) |  | §1.2 |  |
| RN-02 | Tamaño «Solo yo» o plazo «Solo estoy explorando» → «todavía  |  | 67 (§1.3) |  | §1.3 |  |
| RN-03 | Quien es descartado igual queda en HubSpot, con `paso = preg |  | 68 (§1.3) |  | §1.2 |  |
| RN-04 | `lifecyclestage = lead` se envía solo al crear el contacto ( |  | 69 (§1.3) |  |  |  |
| RN-05 | Sin aceptar la política de privacidad no se guarda ningún da |  | 70 (§1.3) |  |  |  |
| RN-06 | Recordatorio de 24 h: toca entre 24 h y 3 h antes del inicio |  | 156 (§2.4) |  | §2.4 ×2 |  |
| RN-07 | Recordatorio de 1 h: toca dentro de los 60 minutos previos a |  | 157 (§2.4) |  | §2.4 ×2 |  |
| RN-08 | Los recordatorios son mensajes de servicio: no dependen del  |  | 158 (§2.4) |  |  |  |
| RN-09 | Entra a S1 quien tiene `iapro_calificacion = califica`, `iap |  | 182 (§2.6) |  | §2.6 ×2 | 1 |
| RN-10 | Cada correo espera un mínimo de días corridos desde el anter |  | 183 (§2.6) |  | §2.6 ×2 |  |
| RN-11 | Los correos salen de lunes a viernes, de 9:00 a 18:00, hora  |  | 184 (§2.6) |  | §2.6 ×2 |  |
| RN-12 | Se mide por el clic. Un clic no cuenta si llega menos de 2 m |  | 185 (§2.6) |  | §2.1.1 ×2 · §2.6 |  |
| RN-13 | Los enlaces de los correos llevan un token `<id de HubSpot>. |  | 186 (§2.6) |  | §2.6 |  |
| RN-14 | Quien agenda sale de la secuencia (`agendo`, con el último c |  | 187 (§2.6) |  | §2.6 ×2 | 1 |

### RNF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RNF-01 | Los valores públicos (Pixel, enlace de Calendly, video) vive |  | 205 (§4) |  |  |  |
| RNF-02 | Secretos solo en el servidor y en las variables de Railway ( |  | 206 (§4) |  |  |  |
| RNF-03 | Node 22 (`.nvmrc`), pnpm 9.15.9; Railway compila con `pnpm b |  | 207 (§4) |  |  |  |
| RNF-04 | Las pruebas nunca llaman a servicios reales: Supabase, HubSp |  | 208 (§4) |  |  |  |
| RNF-05 | Español de Chile neutro, tuteo, sin jerga técnica en la inte |  | 209 (§4) |  |  |  |
| RNF-06 | Pensada primero para el teléfono (375 px de ancho) |  | 210 (§4) |  |  |  |

### TBD

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| TBD-01 | Prueba real de punta a punta en producción: reserva en Calen |  | 218 (§5) |  | §1.2 |  |
| TBD-02 | Servicio de producción en Railway con `HUBSPOT_TOKEN` y domi |  | 219 (§5) |  |  |  |
| TBD-03 | Dominio `iapro.cl` (requiere sacar el DNS de HostGator; reem |  | 220 (§5) |  |  |  |
| TBD-04 | Perfil de Instagram: bio con un solo enlace con UTM, 3 posts |  | 221 (§5) |  |  |  |
| TBD-05 | Comentario con palabra clave → DM automático con el enlace,  |  | 222 (§5) |  |  |  |
| TBD-06 | Motor de contenido sin cara: 30 guiones, plantillas y calend |  | 223 (§5) |  |  |  |
| TBD-07 | ~~Seguimiento con HubSpot o n8n~~ | retirada | 224 (§5 · retirada) |  |  |  |
| TBD-08 | Video de 2 minutos para `/gracias` (guion en `docs/guion-vid |  | 225 (§5) |  |  |  |
| TBD-09 | Logos de clientes con permiso para la prueba social de `/gra |  | 226 (§5) |  |  |  |
| TBD-10 | Zona horaria y moneda del portal de HubSpot |  | 227 (§5) |  |  |  |
| TBD-11 | Email marketing por segmento con Brevo (plan gratis) y n8n,  |  | 228 (§5) |  | §2.1.1 · §2.6 · §5 ×2 | 2 |
| TBD-12 | Agregar Brevo a la tabla de proveedores de `content/legal/pr |  | 229 (§5) |  |  | 1 |
| TBD-13 | Proyecto de Supabase de producción con la migración aplicada |  | 230 (§5) |  |  |  |
| TBD-14 | Reenvío automático a HubSpot de los leads con `hubspot_sincr |  | 231 (§5) |  |  |  |
| TBD-15 | Llamada diaria a `GET /api/salud` de producción para que Sup |  | 232 (§5) |  |  |  |
| TBD-16 | Boletín mensual del footer del sitio («Un caso real de IA ap |  | 233 (§5) |  |  | 1 |
| TBD-17 | Video demo de `/documentos` (`docs/contenido/sitio-iapro-v3. |  | 234 (§5) |  |  | 1 |

# Mapa de la Spec · generado, no editar a mano

> Generado por `pnpm spec:mapa` (`scripts/brain/spec-mapa.mjs`) desde `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`. **No es especificación**: solo
> ubica. Para leer, usa `Read` con `offset` = línea inicial y `limit` = nº de líneas. Si algo choca, manda la Spec.
> Si este mapa no calza con la Spec, el CI falla (`--check`): regenéralo en el mismo commit que cambia la Spec.

- **Spec:** `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` · versión del cuerpo **0.4.0** · 391 líneas
- **sha256:** `5d7b7bd24101e515`
- **Portada + historial de versiones:** líneas 1–15; nota metodológica y cambios entre versiones: 16–22.
  Es historia (22 líneas): no la leas para construir; usa la tabla de versiones si necesitas una.

## Secciones

| § | Título | IF | Desde | Hasta | Líneas |
|---|---|---|---:|---:|---:|
| — | Nota metodológica |  | 16 | 22 | 7 |
| §1 | App · landing de captación | APP | 23 | 76 | 54 |
| §1.1 |   Rutas | APP | 27 | 44 | 18 |
| §1.2 |   Requisitos funcionales | APP | 45 | 66 | 22 |
| §1.3 |   Reglas de negocio | APP | 67 | 76 | 10 |
| §2 | Integraciones |  | 77 | 221 | 145 |
| §2.1 |   POST /api/lead y HubSpot |  | 79 | 122 | 44 |
| §2.1.1 |     Propiedades de HubSpot |  | 88 | 122 | 35 |
| §2.5 |   Supabase (fuente principal de leads) |  | 123 | 133 | 11 |
| §2.2 |   Calendly |  | 134 | 137 | 4 |
| §2.3 |   Meta Pixel y medición |  | 138 | 146 | 9 |
| §2.4 |   Recordatorios de la cita (n8n) |  | 147 | 171 | 25 |
| §2.4.1 |     Plantillas de los recordatorios |  | 165 | 171 | 7 |
| §2.6 |   Email marketing · secuencia S1 (Brevo y n8n) |  | 172 | 197 | 26 |
| §2.6.1 |     Textos de la secuencia S1 |  | 194 | 197 | 4 |
| §2.7 |   Email marketing · un solo motor y los segmentos S2, S3 y S4 |  | 198 | 221 | 24 |
| §2.7.1 |     Textos de S2, S3, S4 y del aviso de asistencia |  | 218 | 221 | 4 |
| §3 | Privacidad y consentimiento (ley 21.719) |  | 222 | 230 | 9 |
| §4 | Requisitos no funcionales |  | 231 | 243 | 13 |
| §5 | Pendientes |  | 244 | 271 | 28 |
| §6 | Embudo de venta · Escritura en un clic (oferta `escritura`) |  | 272 | 391 | 120 |
| §6.1 |   Decisiones de partida y orden del embudo |  | 276 | 288 | 13 |
| §6.2 |   Rutas de la oferta |  | 289 | 302 | 14 |
| §6.3 |   Cerebro: Supabase, adaptadores y cola de salida |  | 303 | 315 | 13 |
| §6.4 |   Landing de venta, flujo por pasos, demo y avisos |  | 316 | 330 | 15 |
| §6.5 |   CRM: seguimiento del negocio |  | 331 | 341 | 11 |
| §6.6 |   Secuencia de correo de la oferta (SE) |  | 342 | 352 | 11 |
| §6.7 |   Contratación, pago y bienvenida en línea: contrato embudo → SaaS |  | 353 | 365 | 13 |
| §6.8 |   Página de videos |  | 366 | 375 | 10 |
| §6.9 |   Contenido y redes: video, publicación y respuesta automática |  | 376 | 387 | 12 |
| §6.10 |   Textos de la oferta |  | 388 | 391 | 4 |

## Historial de versiones (portada)

| Versión | Fecha | Línea |
|---|---|---:|
| 0.4.0 | 14-dic-2026 | 5 |
| 0.3.0 | 28-nov-2026 | 12 |
| 0.2.0 | 26-nov-2026 | 13 |
| 0.1.0 | 25-nov-2026 | 14 |

## IDs

Columnas: **Def.** = línea donde se define (fila de tabla o encabezado que empieza por el ID) y su §;
**§13** = línea en el índice de RN → § donde se enuncia (muchas RN se enuncian en prosa, sin fila propia);
**Citado en** = § que lo mencionan (×n); **hist** = menciones en portada y nota metodológica (líneas 1–22).
⚠ = más de una definición, ninguna, o estados distintos entre definiciones (revisar). Los `D-xx` de la Spec son decisiones pendientes
de §15: **no** son los `D-xx` del plan de IF-02 que cita `CLAUDE.md` (D-01, D-03, D-15). Y `RF-09` en el
repo/brain = extracción con Claude (SC07 en la Spec); `RF-09` de la Spec = acceso autenticado del tasador (§2.1).


### RF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RF-01 | La portada `/` lleva a `/empezar` sin perder los UTM: es la  |  | 49 (§1.2) |  | §1.1 | 1 |
| RF-02 | ~~Paso de contacto con WhatsApp~~ | retirada | 52 (§1.2 · retirada) |  |  | 1 |
| RF-03 | Al enviar el contacto se crea el contacto en HubSpot con `pa |  | 53 (§1.2) |  |  |  |
| RF-04 | Cuatro preguntas, una por pantalla (rol, tamaño, proceso pri |  | 54 (§1.2) |  |  |  |
| RF-05 | Al responder la última pregunta se califica en el navegador  |  | 55 (§1.2) |  | §1.2 · §2.1 |  |
| RF-06 | Quien califica ve la agenda: widget de Calendly con nombre,  |  | 56 (§1.2) |  | §2.2 |  |
| RF-07 | Sin enlace de Calendly válido, el paso de agenda muestra «La |  | 57 (§1.2) |  | §6.4 |  |
| RF-08 | Al confirmar la reserva (mensaje `calendly.event_scheduled`  |  | 58 (§1.2) |  | §2.2 · §6.4 |  |
| RF-09 | Pantallas de descarte «no es para ti» y «todavía no es el mo |  | 59 (§1.2) |  |  |  |
| RF-10 | `/gracias`: tres pasos; la sección del video aparece solo si |  | 60 (§1.2) |  |  |  |
| RF-11 | Los UTM de la URL se guardan 30 días en el navegador; si la  |  | 61 (§1.2) |  |  |  |
| RF-12 | Campo trampa (honeypot): si viene lleno, el servidor respond |  | 62 (§1.2) |  |  |  |
| RF-13 | Al cambiar de pantalla, la vista sube al inicio y el foco va |  | 63 (§1.2) |  |  |  |
| RF-14 | El cuerpo se valida con zod: JSON ilegible o datos inválidos |  | 83 (§2.1) |  |  |  |
| RF-15 | Upsert del contacto por email en el endpoint batch de contac |  | 84 (§2.1) |  | §1.2 · §2.5 · §6.3 |  |
| RF-16 | Reintenta en 429, 5xx y errores de red: 2 reintentos con esp |  | 85 (§2.1) |  |  |  |
| RF-17 | Sin `HUBSPOT_TOKEN` o tras el fallo definitivo, el lead comp |  | 86 (§2.1) |  | §2.5 · §6.3 |  |
| RF-18 | El Pixel «iapro-embudo» se carga solo si hay ID y la persona |  | 142 (§2.3) |  | §6.8 |  |
| RF-19 | Eventos: `PageView` una vez por ruta, `Lead` al terminar el  |  | 143 (§2.3) |  |  |  |
| RF-20 | Banner de cookies con aceptar y rechazar; la elección se gua |  | 226 (§3) |  |  |  |
| RF-21 | `/legal/privacidad` y `/legal/cookies` muestran `content/leg |  | 227 (§3) |  |  |  |
| RF-22 | El consentimiento de marketing se guarda con su fecha y hora |  | 228 (§3) |  | §2.7 |  |
| RF-23 | Paso de contacto: nombre, email de trabajo y empresa; casill |  | 64 (§1.2) |  | §1.2 | 1 |
| RF-24 | Quien califica ve, antes de la agenda, una pantalla propia p |  | 65 (§1.2) |  | §1.2 · §2.1 · §6.4 | 1 |
| RF-25 | `POST /api/calendly` recibe los webhooks `invitee.created` e |  | 153 (§2.4) |  | §2.6 · §5 · §6.4 | 1 |
| RF-26 | `GET /api/recordatorios/pendientes`, firmado con HMAC-SHA256 |  | 154 (§2.4) |  | §2.4 ×2 · §2.4.1 |  |
| RF-27 | `POST /api/recordatorios/enviado`, firmado igual, marca en H |  | 155 (§2.4) |  | §2.4 |  |
| RF-28 | Workflow de n8n `embudo-recordatorios`: cada 10 minutos llam |  | 156 (§2.4) |  | §6.4 | 2 |
| RF-29 | Sin `CALENDLY_WEBHOOK_SECRET` o `N8N_HMAC_SECRET`, los endpo |  | 157 (§2.4) |  | §5 | 1 |
| RF-30 | Orden de cada llamada a `POST /api/lead`: primero el upsert  |  | 129 (§2.5) |  |  | 1 |
| RF-31 | Upsert en `leads` por email (`on_conflict=email`, `resolutio |  | 130 (§2.5) |  |  |  |
| RF-32 | Sin `SUPABASE_URL`/`SUPABASE_SECRET_KEY` (evento `lead_sin_s |  | 131 (§2.5) |  | §6.3 |  |
| RF-33 | `GET /api/salud` hace una consulta mínima a `leads` y respon |  | 132 (§2.5) |  | §1.1 | 1 |
| RF-34 | `POST /api/email/pendientes`, firmado con HMAC-SHA256 (`N8N_ |  | 178 (§2.6) |  | §2.6 ×3 · §2.7 ×2 | 2 |
| RF-35 | `POST /api/email/enviado`, firmado igual, con `{ email, corr |  | 179 (§2.6) |  | §2.6 ×3 · §2.7 ×2 | 1 |
| RF-36 | `POST /api/email/brevo` recibe los webhooks de Brevo con `Au |  | 180 (§2.6) |  | §2.6 ×3 · §2.7 ×2 · §6.6 |  |
| RF-37 | Baja: `/email/baja?t=<token>` muestra un botón que hace `POS |  | 181 (§2.6) |  | §1.1 · §2.6 |  |
| RF-38 | `/agendar?t=<token>` muestra el calendario precargado con el |  | 182 (§2.6) |  | §1.1 · §2.6 ×2 · §2.7 |  |
| RF-39 | Workflow de n8n `embudo-email-envios`: cada 10 minutos llama |  | 183 (§2.6) |  |  | 1 |
| RF-40 | `/documentos` es la landing de iapro Documentos de `docs/con |  | 50 (§1.2) |  | §1.1 | 1 |
| RF-41 | Las URL del WordPress viejo no dan error: `/about`, `/servic |  | 51 (§1.2) |  | §1.1 | 1 |
| RF-42 | Migración `supabase/migrations/20261214120000_embudo_escritu |  | 307 (§6.3) |  | §6.1 · §6.4 | 2 |
| RF-43 | Adaptadores `src/lib/proveedores/`: interfaces `ProveedorCrm |  | 308 (§6.3) |  |  |  |
| RF-44 | Cola de salida: `POST /api/salidas/pendientes` (firma `X-Iap |  | 309 (§6.3) |  | §2.7 · §5 · §6.1 ×2 · §6.2 | 2 |
| RF-45 | `/escritura` es la landing de venta del diseño §7 con los te |  | 320 (§6.4) |  | §6.1 · §6.2 | 1 |
| RF-46 | `/escritura/empezar` reutiliza `Funnel` con la oferta: mismo |  | 321 (§6.4) |  | §6.1 · §6.2 |  |
| RF-47 | Agenda de la oferta con `calendlyUrlEscritura` de `src/confi |  | 322 (§6.4) |  | §6.1 · §6.5 |  |
| RF-48 | Al reservar se encolan dos correos transaccionales (`salidas |  | 323 (§6.4) |  |  |  |
| RF-49 | `/escritura/gracias`: tres pasos, la sección del video («Cóm |  | 324 (§6.4) |  | §6.1 · §6.2 |  |
| RF-50 | Vista `embudo_metrica` en la migración de RF-42: por mes (`A |  | 325 (§6.4) |  |  | 1 |
| RF-51 | Cada lead de la oferta con `etapa_venta = demo_agendada` tie |  | 335 (§6.5) |  | §6.1 | 1 |
| RF-52 | `POST /api/crm/etapas` (firma `X-Iapro-Firma`, `N8N_HMAC_SEC |  | 336 (§6.5) |  | §6.2 | 1 |
| RF-53 | Secuencia SE de 5 correos con el estado solo en Supabase (`l |  | 346 (§6.6) |  | §2.7 ×2 · §5 · §6.1 | 2 |
| RF-54 | `src/lib/enlaces-saas.ts` arma el enlace de entrada al SaaS: |  | 359 (§6.7) |  | §6.1 ×2 · §6.4 ×2 · §6.6 · §6.7 | 1 |
| RF-55 | `POST /api/conversion`, firmado con `X-Iapro-Firma` (HMAC-SH |  | 360 (§6.7) |  | §4 · §6.1 ×2 · §6.2 · §6.5 ×2 · §6.6 · §6.7 | 1 |
| RF-56 | `/escritura/videos` muestra los dos videos de YouTube con fa |  | 370 (§6.8) |  | §6.1 · §6.2 | 1 |
| RF-57 | Video de publicidad: guion de 45 a 60 s (dolor en 3 s, prueb |  | 380 (§6.9) |  | §6.1 | 1 |
| RF-58 | Publicar: `publicaciones` guarda cada publicación con su enl |  | 381 (§6.9) |  | §5 · §6.1 · §6.2 |  |
| RF-59 | Respuesta automática: `GET /api/social/meta` responde `hub.c |  | 382 (§6.9) |  | §3 · §4 · §5 · §6.1 ×2 · §6.2 | 3 |
| RF-60 | `content/legal/privacidad.md` lista a Meta también como prov |  | 229 (§3) |  | §6.9 | 1 |
| RF-61 | Un solo motor de correo (cierra TBD-20): la secuencia S1 (§2 | retirada | 204 (§2.7 · retirada) |  | §2.1.1 · §2.6 · §2.7 · §5 ×2 | 1 |
| RF-62 | `src/lib/correos/segmentos.ts` calcula el segmento de cada l |  | 205 (§2.7) |  | §2.1.1 |  |
| RF-63 | Asistencia a la reunión en un clic, sin tocar el CRM: 30 min |  | 206 (§2.7) |  | §1.1 · §2.1.1 |  |
| RF-64 | Segmento S2 (agendó): ningún correo antes de la cita (RN-26) |  | 207 (§2.7) |  |  |  |
| RF-65 | Segmento S3 (todavía no es el momento, o terminó S1 sin agen |  | 208 (§2.7) |  |  |  |
| RF-66 | Segmento S4 (no es para ti) y boletín mensual (cierra TBD-16 |  | 209 (§2.7) |  | §5 ×2 | 2 |

### RN

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RN-01 | Rol «Estudiante o quiero aprender IA para mí» → «no es para  |  | 71 (§1.3) |  | §1.2 |  |
| RN-02 | Tamaño «Solo yo» o plazo «Solo estoy explorando» → «todavía  |  | 72 (§1.3) |  | §1.3 |  |
| RN-03 | Quien es descartado igual queda en HubSpot, con `paso = preg |  | 73 (§1.3) |  | §1.2 |  |
| RN-04 | `lifecyclestage = lead` se envía solo al crear el contacto ( |  | 74 (§1.3) |  |  |  |
| RN-05 | Sin aceptar la política de privacidad no se guarda ningún da |  | 75 (§1.3) |  |  |  |
| RN-06 | Recordatorio de 24 h: toca entre 24 h y 3 h antes del inicio |  | 161 (§2.4) |  | §2.4 ×2 · §2.7 |  |
| RN-07 | Recordatorio de 1 h: toca dentro de los 60 minutos previos a |  | 162 (§2.4) |  | §2.4 ×2 · §2.7 |  |
| RN-08 | Los recordatorios son mensajes de servicio: no dependen del  |  | 163 (§2.4) |  | §2.7 |  |
| RN-09 | Entra a S1 quien tiene `iapro_calificacion = califica`, `iap |  | 187 (§2.6) |  | §2.6 ×2 · §2.7 ×2 | 1 |
| RN-10 | Cada correo espera un mínimo de días corridos desde el anter |  | 188 (§2.6) |  | §2.6 ×2 · §2.7 |  |
| RN-11 | Los correos salen de lunes a viernes, de 9:00 a 18:00, hora  |  | 189 (§2.6) |  | §2.6 ×2 · §2.7 · §6.6 |  |
| RN-12 | Se mide por el clic. Un clic no cuenta si llega menos de 2 m |  | 190 (§2.6) |  | §2.1.1 ×2 · §2.6 · §6.6 |  |
| RN-13 | Los enlaces de los correos llevan un token `<id de HubSpot>. |  | 191 (§2.6) |  | §2.6 · §2.7 · §6.6 · §6.7 |  |
| RN-14 | Quien agenda sale de la secuencia (`agendo`, con el último c |  | 192 (§2.6) |  | §2.6 ×2 · §2.7 | 1 |
| RN-15 | Toda decisión del embudo se calcula en la app a partir de Su |  | 313 (§6.3) |  | §2.7 · §5 | 1 |
| RN-16 | Si Supabase, el CRM, la agenda, el correo o la red fallan, l |  | 314 (§6.3) |  |  |  |
| RN-17 | Calificación de la oferta `escritura` (`src/lib/ofertas/escr |  | 329 (§6.4) |  |  |  |
| RN-18 | Las etapas solo avanzan en el orden `lead` → `calificado` →  |  | 340 (§6.5) |  | §6.5 |  |
| RN-19 | Un lead está en una sola secuencia a la vez. Sale de SE quie |  | 350 (§6.6) |  | §2.7 · §6.6 · §6.7 |  |
| RN-20 | Se mide por el clic con las reglas de RN-12, pero el estado  |  | 351 (§6.6) |  | §6.6 |  |
| RN-21 | El embudo nunca cobra, nunca crea cuentas ni guarda contrase |  | 364 (§6.7) |  |  |  |
| RN-22 | Ningún script de Google (YouTube, Ads) se carga sin una acci |  | 374 (§6.8) |  | §5 |  |
| RN-23 | De comentarios y mensajes se guardan solo el id de la plataf |  | 386 (§6.9) |  |  | 1 |
| RN-24 | Una persona está en un solo segmento a la vez y lo decide la |  | 213 (§2.7) |  | §2.7 ×2 · §5 | 1 |
| RN-25 | Frecuencia máxima de un correo de marketing cada 2 días por  |  | 214 (§2.7) |  |  |  |
| RN-26 | S2 no manda ningún correo entre la reserva y el fin de la ci |  | 215 (§2.7) |  | §2.7 ×2 |  |
| RN-27 | La baja manda: con `correo_estado = baja` la persona no vuel |  | 216 (§2.7) |  | §2.7 · §5 | 1 |

### RNF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RNF-01 | Los valores públicos (Pixel, enlace de Calendly, video) vive |  | 235 (§4) |  |  |  |
| RNF-02 | Secretos solo en el servidor y en las variables de Railway ( |  | 236 (§4) |  | §4 |  |
| RNF-03 | Node 22 (`.nvmrc`), pnpm 9.15.9; Railway compila con `pnpm b |  | 237 (§4) |  |  |  |
| RNF-04 | Las pruebas nunca llaman a servicios reales: Supabase, HubSp |  | 238 (§4) |  |  |  |
| RNF-05 | Español de Chile neutro, tuteo, sin jerga técnica en la inte |  | 239 (§4) |  |  |  |
| RNF-06 | Pensada primero para el teléfono (375 px de ancho) |  | 240 (§4) |  |  |  |
| RNF-07 | Secretos de §6, con la misma regla de RNF-02: `CONVERSION_HM |  | 241 (§4) |  | §4 | 1 |
| RNF-08 | Toda herramienta externa del embudo (CRM, agenda, correo, re |  | 242 (§4) |  | §6.1 | 1 |

### TBD

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| TBD-01 | Prueba real de punta a punta en producción: reserva en Calen |  | 250 (§5) |  | §1.2 |  |
| TBD-02 | Servicio de producción en Railway con `HUBSPOT_TOKEN` y domi |  | 251 (§5) |  |  |  |
| TBD-03 | Dominio `iapro.cl` (requiere sacar el DNS de HostGator; reem |  | 252 (§5) |  |  |  |
| TBD-04 | Perfil de Instagram: bio con un solo enlace con UTM, 3 posts |  | 253 (§5) |  |  |  |
| TBD-05 | ~~Comentario con palabra clave → DM automático con el enlace |  | 254 (§5) |  | §6.1 | 1 |
| TBD-06 | Motor de contenido sin cara: 30 guiones, plantillas y calend |  | 255 (§5) |  |  |  |
| TBD-07 | ~~Seguimiento con HubSpot o n8n~~ | retirada | 256 (§5 · retirada) |  |  |  |
| TBD-08 | Video de 2 minutos para `/gracias` (guion en `docs/guion-vid |  | 257 (§5) |  |  |  |
| TBD-09 | Logos de clientes con permiso para la prueba social de `/gra |  | 258 (§5) |  |  |  |
| TBD-10 | Zona horaria y moneda del portal de HubSpot |  | 259 (§5) |  |  |  |
| TBD-11 | ~~Email marketing por segmento con Brevo (plan gratis) y n8n |  | 260 (§5) |  | §2.7 · §5 ×2 | 3 |
| TBD-12 | Agregar Brevo a la tabla de proveedores de `content/legal/pr |  | 261 (§5) |  | §5 | 1 |
| TBD-13 | Proyecto de Supabase de producción con la migración aplicada |  | 262 (§5) |  |  |  |
| TBD-14 | ~~Reenvío automático a HubSpot de los leads con `hubspot_sin |  | 263 (§5) |  | §6.3 | 1 |
| TBD-15 | Llamada diaria a `GET /api/salud` de producción para que Sup |  | 264 (§5) |  |  |  |
| TBD-16 | ~~Boletín mensual del footer del sitio («Un caso real de IA  |  | 265 (§5) |  | §2.7 | 2 |
| TBD-17 | Video demo de `/documentos` (`docs/contenido/sitio-iapro-v3. |  | 266 (§5) |  |  | 1 |
| TBD-18 | Publicar en LinkedIn por API (RF-58) exige una app de Linked |  | 267 (§5) |  | §6.9 | 1 |
| TBD-19 | Etiqueta de conversión de Google Ads en `/escritura/videos`  |  | 268 (§5) |  | §6.8 |  |
| TBD-20 | ~~Migrar el estado de la secuencia S1 (§2.6) de las 9 propie |  | 269 (§5) |  | §2.7 | 1 |
| TBD-21 | Prueba social del cliente fundador en `/escritura` y `/escri |  | 270 (§5) |  | §6.4 | 1 |

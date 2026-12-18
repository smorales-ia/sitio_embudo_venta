# Mapa de la Spec · generado, no editar a mano

> Generado por `pnpm spec:mapa` (`scripts/brain/spec-mapa.mjs`) desde `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`. **No es especificación**: solo
> ubica. Para leer, usa `Read` con `offset` = línea inicial y `limit` = nº de líneas. Si algo choca, manda la Spec.
> Si este mapa no calza con la Spec, el CI falla (`--check`): regenéralo en el mismo commit que cambia la Spec.

- **Spec:** `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` · versión del cuerpo **0.4.0** · 365 líneas
- **sha256:** `a1b6220e65a4803e`
- **Portada + historial de versiones:** líneas 1–14; nota metodológica y cambios entre versiones: 15–21.
  Es historia (21 líneas): no la leas para construir; usa la tabla de versiones si necesitas una.

## Secciones

| § | Título | IF | Desde | Hasta | Líneas |
|---|---|---|---:|---:|---:|
| — | Nota metodológica |  | 15 | 21 | 7 |
| §1 | App · landing de captación | APP | 22 | 74 | 53 |
| §1.1 |   Rutas | APP | 26 | 42 | 17 |
| §1.2 |   Requisitos funcionales | APP | 43 | 64 | 22 |
| §1.3 |   Reglas de negocio | APP | 65 | 74 | 10 |
| §2 | Integraciones |  | 75 | 195 | 121 |
| §2.1 |   POST /api/lead y HubSpot |  | 77 | 120 | 44 |
| §2.1.1 |     Propiedades de HubSpot |  | 86 | 120 | 35 |
| §2.5 |   Supabase (fuente principal de leads) |  | 121 | 131 | 11 |
| §2.2 |   Calendly |  | 132 | 135 | 4 |
| §2.3 |   Meta Pixel y medición |  | 136 | 144 | 9 |
| §2.4 |   Recordatorios de la cita (n8n) |  | 145 | 169 | 25 |
| §2.4.1 |     Plantillas de los recordatorios |  | 163 | 169 | 7 |
| §2.6 |   Email marketing · secuencia S1 (Brevo y n8n) |  | 170 | 195 | 26 |
| §2.6.1 |     Textos de la secuencia S1 |  | 192 | 195 | 4 |
| §3 | Privacidad y consentimiento (ley 21.719) |  | 196 | 204 | 9 |
| §4 | Requisitos no funcionales |  | 205 | 217 | 13 |
| §5 | Pendientes |  | 218 | 245 | 28 |
| §6 | Embudo de venta · Escritura en un clic (oferta `escritura`) |  | 246 | 365 | 120 |
| §6.1 |   Decisiones de partida y orden del embudo |  | 250 | 262 | 13 |
| §6.2 |   Rutas de la oferta |  | 263 | 276 | 14 |
| §6.3 |   Cerebro: Supabase, adaptadores y cola de salida |  | 277 | 289 | 13 |
| §6.4 |   Landing de venta, flujo por pasos, demo y avisos |  | 290 | 304 | 15 |
| §6.5 |   CRM: seguimiento del negocio |  | 305 | 315 | 11 |
| §6.6 |   Secuencia de correo de la oferta (SE) |  | 316 | 326 | 11 |
| §6.7 |   Contratación, pago y bienvenida en línea: contrato embudo → SaaS |  | 327 | 339 | 13 |
| §6.8 |   Página de videos |  | 340 | 349 | 10 |
| §6.9 |   Contenido y redes: video, publicación y respuesta automática |  | 350 | 361 | 12 |
| §6.10 |   Textos de la oferta |  | 362 | 365 | 4 |

## Historial de versiones (portada)

| Versión | Fecha | Línea |
|---|---|---:|
| 0.4.0 | 14-dic-2026 | 5 |
| 0.3.0 | 28-nov-2026 | 11 |
| 0.2.0 | 26-nov-2026 | 12 |
| 0.1.0 | 25-nov-2026 | 13 |

## IDs

Columnas: **Def.** = línea donde se define (fila de tabla o encabezado que empieza por el ID) y su §;
**§13** = línea en el índice de RN → § donde se enuncia (muchas RN se enuncian en prosa, sin fila propia);
**Citado en** = § que lo mencionan (×n); **hist** = menciones en portada y nota metodológica (líneas 1–21).
⚠ = más de una definición, ninguna, o estados distintos entre definiciones (revisar). Los `D-xx` de la Spec son decisiones pendientes
de §15: **no** son los `D-xx` del plan de IF-02 que cita `CLAUDE.md` (D-01, D-03, D-15). Y `RF-09` en el
repo/brain = extracción con Claude (SC07 en la Spec); `RF-09` de la Spec = acceso autenticado del tasador (§2.1).


### RF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RF-01 | La portada `/` lleva a `/empezar` sin perder los UTM: es la  |  | 47 (§1.2) |  | §1.1 | 1 |
| RF-02 | ~~Paso de contacto con WhatsApp~~ | retirada | 50 (§1.2 · retirada) |  |  | 1 |
| RF-03 | Al enviar el contacto se crea el contacto en HubSpot con `pa |  | 51 (§1.2) |  |  |  |
| RF-04 | Cuatro preguntas, una por pantalla (rol, tamaño, proceso pri |  | 52 (§1.2) |  |  |  |
| RF-05 | Al responder la última pregunta se califica en el navegador  |  | 53 (§1.2) |  | §1.2 · §2.1 |  |
| RF-06 | Quien califica ve la agenda: widget de Calendly con nombre,  |  | 54 (§1.2) |  | §2.2 |  |
| RF-07 | Sin enlace de Calendly válido, el paso de agenda muestra «La |  | 55 (§1.2) |  | §6.4 |  |
| RF-08 | Al confirmar la reserva (mensaje `calendly.event_scheduled`  |  | 56 (§1.2) |  | §2.2 · §6.4 |  |
| RF-09 | Pantallas de descarte «no es para ti» y «todavía no es el mo |  | 57 (§1.2) |  |  |  |
| RF-10 | `/gracias`: tres pasos; la sección del video aparece solo si |  | 58 (§1.2) |  |  |  |
| RF-11 | Los UTM de la URL se guardan 30 días en el navegador; si la  |  | 59 (§1.2) |  |  |  |
| RF-12 | Campo trampa (honeypot): si viene lleno, el servidor respond |  | 60 (§1.2) |  |  |  |
| RF-13 | Al cambiar de pantalla, la vista sube al inicio y el foco va |  | 61 (§1.2) |  |  |  |
| RF-14 | El cuerpo se valida con zod: JSON ilegible o datos inválidos |  | 81 (§2.1) |  |  |  |
| RF-15 | Upsert del contacto por email en el endpoint batch de contac |  | 82 (§2.1) |  | §1.2 · §2.5 · §6.3 |  |
| RF-16 | Reintenta en 429, 5xx y errores de red: 2 reintentos con esp |  | 83 (§2.1) |  |  |  |
| RF-17 | Sin `HUBSPOT_TOKEN` o tras el fallo definitivo, el lead comp |  | 84 (§2.1) |  | §2.5 · §6.3 |  |
| RF-18 | El Pixel «iapro-embudo» se carga solo si hay ID y la persona |  | 140 (§2.3) |  | §6.8 |  |
| RF-19 | Eventos: `PageView` una vez por ruta, `Lead` al terminar el  |  | 141 (§2.3) |  |  |  |
| RF-20 | Banner de cookies con aceptar y rechazar; la elección se gua |  | 200 (§3) |  |  |  |
| RF-21 | `/legal/privacidad` y `/legal/cookies` muestran `content/leg |  | 201 (§3) |  |  |  |
| RF-22 | El consentimiento de marketing se guarda con su fecha y hora |  | 202 (§3) |  |  |  |
| RF-23 | Paso de contacto: nombre, email de trabajo y empresa; casill |  | 62 (§1.2) |  | §1.2 | 1 |
| RF-24 | Quien califica ve, antes de la agenda, una pantalla propia p |  | 63 (§1.2) |  | §1.2 · §2.1 · §6.4 | 1 |
| RF-25 | `POST /api/calendly` recibe los webhooks `invitee.created` e |  | 151 (§2.4) |  | §2.6 · §5 · §6.4 | 1 |
| RF-26 | `GET /api/recordatorios/pendientes`, firmado con HMAC-SHA256 |  | 152 (§2.4) |  | §2.4 ×2 · §2.4.1 |  |
| RF-27 | `POST /api/recordatorios/enviado`, firmado igual, marca en H |  | 153 (§2.4) |  | §2.4 |  |
| RF-28 | Workflow de n8n `embudo-recordatorios`: cada 10 minutos llam |  | 154 (§2.4) |  | §6.4 | 2 |
| RF-29 | Sin `CALENDLY_WEBHOOK_SECRET` o `N8N_HMAC_SECRET`, los endpo |  | 155 (§2.4) |  | §5 | 1 |
| RF-30 | Orden de cada llamada a `POST /api/lead`: primero el upsert  |  | 127 (§2.5) |  |  | 1 |
| RF-31 | Upsert en `leads` por email (`on_conflict=email`, `resolutio |  | 128 (§2.5) |  |  |  |
| RF-32 | Sin `SUPABASE_URL`/`SUPABASE_SECRET_KEY` (evento `lead_sin_s |  | 129 (§2.5) |  | §6.3 |  |
| RF-33 | `GET /api/salud` hace una consulta mínima a `leads` y respon |  | 130 (§2.5) |  | §1.1 | 1 |
| RF-34 | `POST /api/email/pendientes`, firmado con HMAC-SHA256 (`N8N_ |  | 176 (§2.6) |  | §2.6 ×2 | 1 |
| RF-35 | `POST /api/email/enviado`, firmado igual, con `{ email, corr |  | 177 (§2.6) |  | §2.6 ×2 |  |
| RF-36 | `POST /api/email/brevo` recibe los webhooks de Brevo con `Au |  | 178 (§2.6) |  | §2.6 ×2 · §6.6 |  |
| RF-37 | Baja: `/email/baja?t=<token>` muestra un botón que hace `POS |  | 179 (§2.6) |  | §1.1 · §2.6 |  |
| RF-38 | `/agendar?t=<token>` muestra el calendario precargado con el |  | 180 (§2.6) |  | §1.1 · §2.6 |  |
| RF-39 | Workflow de n8n `embudo-email-envios`: cada 10 minutos llama |  | 181 (§2.6) |  |  | 1 |
| RF-40 | `/documentos` es la landing de iapro Documentos de `docs/con |  | 48 (§1.2) |  | §1.1 | 1 |
| RF-41 | Las URL del WordPress viejo no dan error: `/about`, `/servic |  | 49 (§1.2) |  | §1.1 | 1 |
| RF-42 | Migración `supabase/migrations/20261214120000_embudo_escritu |  | 281 (§6.3) |  | §6.1 · §6.4 | 2 |
| RF-43 | Adaptadores `src/lib/proveedores/`: interfaces `ProveedorCrm |  | 282 (§6.3) |  |  |  |
| RF-44 | Cola de salida: `POST /api/salidas/pendientes` (firma `X-Iap |  | 283 (§6.3) |  | §5 · §6.1 ×2 · §6.2 | 2 |
| RF-45 | `/escritura` es la landing de venta del diseño §7 con los te |  | 294 (§6.4) |  | §6.1 · §6.2 | 1 |
| RF-46 | `/escritura/empezar` reutiliza `Funnel` con la oferta: mismo |  | 295 (§6.4) |  | §6.1 · §6.2 |  |
| RF-47 | Agenda de la oferta con `calendlyUrlEscritura` de `src/confi |  | 296 (§6.4) |  | §6.1 · §6.5 |  |
| RF-48 | Al reservar se encolan dos correos transaccionales (`salidas |  | 297 (§6.4) |  |  |  |
| RF-49 | `/escritura/gracias`: tres pasos, la sección del video («Cóm |  | 298 (§6.4) |  | §6.1 · §6.2 |  |
| RF-50 | Vista `embudo_metrica` en la migración de RF-42: por mes (`A |  | 299 (§6.4) |  |  | 1 |
| RF-51 | Cada lead de la oferta con `etapa_venta = demo_agendada` tie |  | 309 (§6.5) |  | §6.1 | 1 |
| RF-52 | `POST /api/crm/etapas` (firma `X-Iapro-Firma`, `N8N_HMAC_SEC |  | 310 (§6.5) |  | §6.2 | 1 |
| RF-53 | Secuencia SE de 5 correos con el estado solo en Supabase (`l |  | 320 (§6.6) |  | §5 · §6.1 | 1 |
| RF-54 | `src/lib/enlaces-saas.ts` arma el enlace de entrada al SaaS: |  | 333 (§6.7) |  | §6.1 ×2 · §6.4 ×2 · §6.6 · §6.7 | 1 |
| RF-55 | `POST /api/conversion`, firmado con `X-Iapro-Firma` (HMAC-SH |  | 334 (§6.7) |  | §4 · §6.1 ×2 · §6.2 · §6.5 ×2 · §6.6 · §6.7 | 1 |
| RF-56 | `/escritura/videos` muestra los dos videos de YouTube con fa |  | 344 (§6.8) |  | §6.1 · §6.2 | 1 |
| RF-57 | Video de publicidad: guion de 45 a 60 s (dolor en 3 s, prueb |  | 354 (§6.9) |  | §6.1 | 1 |
| RF-58 | Publicar: `publicaciones` guarda cada publicación con su enl |  | 355 (§6.9) |  | §5 · §6.1 · §6.2 |  |
| RF-59 | Respuesta automática: `GET /api/social/meta` responde `hub.c |  | 356 (§6.9) |  | §3 · §4 · §5 · §6.1 ×2 · §6.2 | 3 |
| RF-60 | `content/legal/privacidad.md` lista a Meta también como prov |  | 203 (§3) |  | §6.9 | 1 |

### RN

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RN-01 | Rol «Estudiante o quiero aprender IA para mí» → «no es para  |  | 69 (§1.3) |  | §1.2 |  |
| RN-02 | Tamaño «Solo yo» o plazo «Solo estoy explorando» → «todavía  |  | 70 (§1.3) |  | §1.3 |  |
| RN-03 | Quien es descartado igual queda en HubSpot, con `paso = preg |  | 71 (§1.3) |  | §1.2 |  |
| RN-04 | `lifecyclestage = lead` se envía solo al crear el contacto ( |  | 72 (§1.3) |  |  |  |
| RN-05 | Sin aceptar la política de privacidad no se guarda ningún da |  | 73 (§1.3) |  |  |  |
| RN-06 | Recordatorio de 24 h: toca entre 24 h y 3 h antes del inicio |  | 159 (§2.4) |  | §2.4 ×2 |  |
| RN-07 | Recordatorio de 1 h: toca dentro de los 60 minutos previos a |  | 160 (§2.4) |  | §2.4 ×2 |  |
| RN-08 | Los recordatorios son mensajes de servicio: no dependen del  |  | 161 (§2.4) |  |  |  |
| RN-09 | Entra a S1 quien tiene `iapro_calificacion = califica`, `iap |  | 185 (§2.6) |  | §2.6 ×2 | 1 |
| RN-10 | Cada correo espera un mínimo de días corridos desde el anter |  | 186 (§2.6) |  | §2.6 ×2 |  |
| RN-11 | Los correos salen de lunes a viernes, de 9:00 a 18:00, hora  |  | 187 (§2.6) |  | §2.6 ×2 · §6.6 |  |
| RN-12 | Se mide por el clic. Un clic no cuenta si llega menos de 2 m |  | 188 (§2.6) |  | §2.1.1 ×2 · §2.6 · §6.6 |  |
| RN-13 | Los enlaces de los correos llevan un token `<id de HubSpot>. |  | 189 (§2.6) |  | §2.6 · §6.6 · §6.7 |  |
| RN-14 | Quien agenda sale de la secuencia (`agendo`, con el último c |  | 190 (§2.6) |  | §2.6 ×2 | 1 |
| RN-15 | Toda decisión del embudo se calcula en la app a partir de Su |  | 287 (§6.3) |  | §5 | 1 |
| RN-16 | Si Supabase, el CRM, la agenda, el correo o la red fallan, l |  | 288 (§6.3) |  |  |  |
| RN-17 | Calificación de la oferta `escritura` (`src/lib/ofertas/escr |  | 303 (§6.4) |  |  |  |
| RN-18 | Las etapas solo avanzan en el orden `lead` → `calificado` →  |  | 314 (§6.5) |  | §6.5 |  |
| RN-19 | Un lead está en una sola secuencia a la vez. Sale de SE quie |  | 324 (§6.6) |  | §6.6 · §6.7 |  |
| RN-20 | Se mide por el clic con las reglas de RN-12, pero el estado  |  | 325 (§6.6) |  | §6.6 |  |
| RN-21 | El embudo nunca cobra, nunca crea cuentas ni guarda contrase |  | 338 (§6.7) |  |  |  |
| RN-22 | Ningún script de Google (YouTube, Ads) se carga sin una acci |  | 348 (§6.8) |  | §5 |  |
| RN-23 | De comentarios y mensajes se guardan solo el id de la plataf |  | 360 (§6.9) |  |  | 1 |

### RNF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RNF-01 | Los valores públicos (Pixel, enlace de Calendly, video) vive |  | 209 (§4) |  |  |  |
| RNF-02 | Secretos solo en el servidor y en las variables de Railway ( |  | 210 (§4) |  | §4 |  |
| RNF-03 | Node 22 (`.nvmrc`), pnpm 9.15.9; Railway compila con `pnpm b |  | 211 (§4) |  |  |  |
| RNF-04 | Las pruebas nunca llaman a servicios reales: Supabase, HubSp |  | 212 (§4) |  |  |  |
| RNF-05 | Español de Chile neutro, tuteo, sin jerga técnica en la inte |  | 213 (§4) |  |  |  |
| RNF-06 | Pensada primero para el teléfono (375 px de ancho) |  | 214 (§4) |  |  |  |
| RNF-07 | Secretos de §6, con la misma regla de RNF-02: `CONVERSION_HM |  | 215 (§4) |  | §4 | 1 |
| RNF-08 | Toda herramienta externa del embudo (CRM, agenda, correo, re |  | 216 (§4) |  | §6.1 | 1 |

### TBD

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| TBD-01 | Prueba real de punta a punta en producción: reserva en Calen |  | 224 (§5) |  | §1.2 |  |
| TBD-02 | Servicio de producción en Railway con `HUBSPOT_TOKEN` y domi |  | 225 (§5) |  |  |  |
| TBD-03 | Dominio `iapro.cl` (requiere sacar el DNS de HostGator; reem |  | 226 (§5) |  |  |  |
| TBD-04 | Perfil de Instagram: bio con un solo enlace con UTM, 3 posts |  | 227 (§5) |  |  |  |
| TBD-05 | ~~Comentario con palabra clave → DM automático con el enlace |  | 228 (§5) |  | §6.1 | 1 |
| TBD-06 | Motor de contenido sin cara: 30 guiones, plantillas y calend |  | 229 (§5) |  |  |  |
| TBD-07 | ~~Seguimiento con HubSpot o n8n~~ | retirada | 230 (§5 · retirada) |  |  |  |
| TBD-08 | Video de 2 minutos para `/gracias` (guion en `docs/guion-vid |  | 231 (§5) |  |  |  |
| TBD-09 | Logos de clientes con permiso para la prueba social de `/gra |  | 232 (§5) |  |  |  |
| TBD-10 | Zona horaria y moneda del portal de HubSpot |  | 233 (§5) |  |  |  |
| TBD-11 | Email marketing por segmento con Brevo (plan gratis) y n8n,  |  | 234 (§5) |  | §2.1.1 · §2.6 · §5 ×2 | 2 |
| TBD-12 | Agregar Brevo a la tabla de proveedores de `content/legal/pr |  | 235 (§5) |  |  | 1 |
| TBD-13 | Proyecto de Supabase de producción con la migración aplicada |  | 236 (§5) |  |  |  |
| TBD-14 | ~~Reenvío automático a HubSpot de los leads con `hubspot_sin |  | 237 (§5) |  | §6.3 | 1 |
| TBD-15 | Llamada diaria a `GET /api/salud` de producción para que Sup |  | 238 (§5) |  |  |  |
| TBD-16 | Boletín mensual del footer del sitio («Un caso real de IA ap |  | 239 (§5) |  |  | 1 |
| TBD-17 | Video demo de `/documentos` (`docs/contenido/sitio-iapro-v3. |  | 240 (§5) |  |  | 1 |
| TBD-18 | Publicar en LinkedIn por API (RF-58) exige una app de Linked |  | 241 (§5) |  | §6.9 | 1 |
| TBD-19 | Etiqueta de conversión de Google Ads en `/escritura/videos`  |  | 242 (§5) |  | §6.8 |  |
| TBD-20 | Migrar el estado de la secuencia S1 (§2.6) de las 9 propieda |  | 243 (§5) |  |  |  |
| TBD-21 | Prueba social del cliente fundador en `/escritura` y `/escri |  | 244 (§5) |  | §6.4 | 1 |

# Mapa de la Spec · generado, no editar a mano

> Generado por `pnpm spec:mapa` (`scripts/brain/spec-mapa.mjs`) desde `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`. **No es especificación**: solo
> ubica. Para leer, usa `Read` con `offset` = línea inicial y `limit` = nº de líneas. Si algo choca, manda la Spec.
> Si este mapa no calza con la Spec, el CI falla (`--check`): regenéralo en el mismo commit que cambia la Spec.

- **Spec:** `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` · versión del cuerpo **0.4.0** · 519 líneas
- **sha256:** `eedc3b16e6c8d202`
- **Portada + historial de versiones:** líneas 1–18; nota metodológica y cambios entre versiones: 19–25.
  Es historia (25 líneas): no la leas para construir; usa la tabla de versiones si necesitas una.

## Secciones

| § | Título | IF | Desde | Hasta | Líneas |
|---|---|---|---:|---:|---:|
| — | Nota metodológica |  | 19 | 25 | 7 |
| §1 | App · landing de captación | APP | 26 | 79 | 54 |
| §1.1 |   Rutas | APP | 30 | 47 | 18 |
| §1.2 |   Requisitos funcionales | APP | 48 | 69 | 22 |
| §1.3 |   Reglas de negocio | APP | 70 | 79 | 10 |
| §2 | Integraciones |  | 80 | 226 | 147 |
| §2.1 |   POST /api/lead y HubSpot |  | 82 | 125 | 44 |
| §2.1.1 |     Propiedades de HubSpot |  | 91 | 125 | 35 |
| §2.5 |   Supabase (fuente principal de leads) |  | 126 | 136 | 11 |
| §2.2 |   Calendly |  | 137 | 140 | 4 |
| §2.3 |   Meta Pixel y medición |  | 141 | 149 | 9 |
| §2.4 |   Recordatorios de la cita (n8n) |  | 150 | 174 | 25 |
| §2.4.1 |     Plantillas de los recordatorios |  | 168 | 174 | 7 |
| §2.6 |   Email marketing · secuencia S1 (Brevo y n8n) |  | 175 | 200 | 26 |
| §2.6.1 |     Textos de la secuencia S1 |  | 197 | 200 | 4 |
| §2.7 |   Email marketing · un solo motor y los segmentos S2, S3 y S4 |  | 201 | 226 | 26 |
| §2.7.1 |     Textos de S2, S3, S4 y del aviso de asistencia |  | 223 | 226 | 4 |
| §3 | Privacidad y consentimiento (ley 21.719) |  | 227 | 235 | 9 |
| §4 | Requisitos no funcionales |  | 236 | 252 | 17 |
| §5 | Pendientes |  | 253 | 284 | 32 |
| §6 | Embudo de venta · Escritura en un clic (oferta `escritura`) |  | 285 | 406 | 122 |
| §6.1 |   Decisiones de partida y orden del embudo |  | 289 | 304 | 16 |
| §6.2 |   Rutas de la oferta |  | 305 | 318 | 14 |
| §6.3 |   Cerebro: Supabase, adaptadores y cola de salida |  | 319 | 331 | 13 |
| §6.4 |   Landing de venta, flujo por pasos, demo y avisos |  | 332 | 346 | 15 |
| §6.5 |   CRM: seguimiento del negocio |  | 347 | 357 | 11 |
| §6.6 |   Secuencia de correo de la oferta (SE) |  | 358 | 368 | 11 |
| §6.7 |   Contratación, pago y bienvenida en línea: contrato embudo → SaaS |  | 369 | 381 | 13 |
| §6.8 |   Página de videos |  | 382 | 391 | 10 |
| §6.9 |   Contenido y redes: video, publicación y respuesta automática |  | 392 | 403 | 12 |
| §6.10 |   Textos de la oferta |  | 404 | 406 | 3 |
| §7 | Réplica autónoma del embudo (herramienta de verificación) |  | 407 | 519 | 113 |
| §7.1 |   Decisiones de partida |  | 424 | 436 | 13 |
| §7.2 |   Runner |  | 437 | 449 | 13 |
| §7.3 |   Etapas del recorrido |  | 450 | 461 | 12 |
| §7.4 |   Kit del caso y vía por fixture |  | 462 | 468 | 7 |
| §7.5 |   Corrida automática |  | 469 | 475 | 7 |
| §7.6 |   Comparación y ciclo de hallazgos |  | 476 | 483 | 8 |
| §7.7 |   Lo que hace una persona: inventario, verificación y reparación |  | 484 | 491 | 8 |
| §7.8 |   Cambios en la app que pide la réplica |  | 492 | 503 | 12 |
| §7.9 |   Reglas de negocio de la réplica |  | 504 | 519 | 16 |

## Historial de versiones (portada)

| Versión | Fecha | Línea |
|---|---|---:|
| 0.4.0 | 14-dic-2026 | 5 |
| 0.3.0 | 28-nov-2026 | 15 |
| 0.2.0 | 26-nov-2026 | 16 |
| 0.1.0 | 25-nov-2026 | 17 |

## IDs

Columnas: **Def.** = línea donde se define (fila de tabla o encabezado que empieza por el ID) y su §;
**§13** = línea en el índice de RN → § donde se enuncia (muchas RN se enuncian en prosa, sin fila propia);
**Citado en** = § que lo mencionan (×n); **hist** = menciones en portada y nota metodológica (líneas 1–25).
⚠ = más de una definición, ninguna, o estados distintos entre definiciones (revisar). Los `D-xx` de la Spec son decisiones pendientes
de §15: **no** son los `D-xx` del plan de IF-02 que cita `CLAUDE.md` (D-01, D-03, D-15). Y `RF-09` en el
repo/brain = extracción con Claude (SC07 en la Spec); `RF-09` de la Spec = acceso autenticado del tasador (§2.1).


### RF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RF-01 | La portada `/` lleva a `/empezar` sin perder los UTM: es la  |  | 52 (§1.2) |  | §1.1 | 1 |
| RF-02 | ~~Paso de contacto con WhatsApp~~ | retirada | 55 (§1.2 · retirada) |  |  | 1 |
| RF-03 | Al enviar el contacto se crea el contacto en HubSpot con `pa |  | 56 (§1.2) |  |  |  |
| RF-04 | Cuatro preguntas, una por pantalla (rol, tamaño, proceso pri |  | 57 (§1.2) |  |  |  |
| RF-05 | Al responder la última pregunta se califica en el navegador  |  | 58 (§1.2) |  | §1.2 · §2.1 |  |
| RF-06 | Quien califica ve la agenda: widget de Calendly con nombre,  |  | 59 (§1.2) |  | §2.2 |  |
| RF-07 | Sin enlace de Calendly válido, el paso de agenda muestra «La |  | 60 (§1.2) |  | §6.4 |  |
| RF-08 | Al confirmar la reserva (mensaje `calendly.event_scheduled`  |  | 61 (§1.2) |  | §2.2 · §6.4 |  |
| RF-09 | Pantallas de descarte «no es para ti» y «todavía no es el mo |  | 62 (§1.2) |  |  |  |
| RF-10 | `/gracias`: tres pasos; la sección del video aparece solo si |  | 63 (§1.2) |  |  |  |
| RF-11 | Los UTM de la URL se guardan 30 días en el navegador; si la  |  | 64 (§1.2) |  | §7.3 |  |
| RF-12 | Campo trampa (honeypot): si viene lleno, el servidor respond |  | 65 (§1.2) |  | §7.3 |  |
| RF-13 | Al cambiar de pantalla, la vista sube al inicio y el foco va |  | 66 (§1.2) |  |  |  |
| RF-14 | El cuerpo se valida con zod: JSON ilegible o datos inválidos |  | 86 (§2.1) |  |  |  |
| RF-15 | Upsert del contacto por email en el endpoint batch de contac |  | 87 (§2.1) |  | §1.2 · §2.5 · §6.3 |  |
| RF-16 | Reintenta en 429, 5xx y errores de red: 2 reintentos con esp |  | 88 (§2.1) |  |  |  |
| RF-17 | Sin `HUBSPOT_TOKEN` o tras el fallo definitivo, el lead comp |  | 89 (§2.1) |  | §2.5 · §6.3 |  |
| RF-18 | El Pixel «iapro-embudo» se carga solo si hay ID y la persona |  | 145 (§2.3) |  | §6.8 |  |
| RF-19 | Eventos: `PageView` una vez por ruta, `Lead` al terminar el  |  | 146 (§2.3) |  |  |  |
| RF-20 | Banner de cookies con aceptar y rechazar; la elección se gua |  | 231 (§3) |  |  |  |
| RF-21 | `/legal/privacidad` y `/legal/cookies` muestran `content/leg |  | 232 (§3) |  |  |  |
| RF-22 | El consentimiento de marketing se guarda con su fecha y hora |  | 233 (§3) |  | §2.7 |  |
| RF-23 | Paso de contacto: nombre, email de trabajo y empresa; casill |  | 67 (§1.2) |  | §1.2 | 1 |
| RF-24 | Quien califica ve, antes de la agenda, una pantalla propia p |  | 68 (§1.2) |  | §1.2 · §2.1 · §6.4 | 1 |
| RF-25 | `POST /api/calendly` recibe los webhooks `invitee.created` e |  | 156 (§2.4) |  | §2.6 · §5 · §6.4 | 1 |
| RF-26 | `GET /api/recordatorios/pendientes`, firmado con HMAC-SHA256 |  | 157 (§2.4) |  | §2.4 ×2 · §2.4.1 |  |
| RF-27 | `POST /api/recordatorios/enviado`, firmado igual, marca en H |  | 158 (§2.4) |  | §2.4 |  |
| RF-28 | Workflow de n8n `embudo-recordatorios`: cada 10 minutos llam |  | 159 (§2.4) |  | §6.4 | 2 |
| RF-29 | Sin `CALENDLY_WEBHOOK_SECRET` o `N8N_HMAC_SECRET`, los endpo |  | 160 (§2.4) |  | §5 | 1 |
| RF-30 | Orden de cada llamada a `POST /api/lead`: primero el upsert  |  | 132 (§2.5) |  |  | 1 |
| RF-31 | Upsert en `leads` por email (`on_conflict=email`, `resolutio |  | 133 (§2.5) |  |  |  |
| RF-32 | Sin `SUPABASE_URL`/`SUPABASE_SECRET_KEY` (evento `lead_sin_s |  | 134 (§2.5) |  | §6.3 |  |
| RF-33 | `GET /api/salud` hace una consulta mínima a `leads` y respon |  | 135 (§2.5) |  | §1.1 | 1 |
| RF-34 | `POST /api/email/pendientes`, firmado con HMAC-SHA256 (`N8N_ |  | 181 (§2.6) |  | §2.6 ×3 · §2.7 ×2 | 2 |
| RF-35 | `POST /api/email/enviado`, firmado igual, con `{ email, corr |  | 182 (§2.6) |  | §2.6 ×3 · §2.7 ×2 | 1 |
| RF-36 | `POST /api/email/brevo` recibe los webhooks de Brevo con `Au |  | 183 (§2.6) |  | §2.6 ×3 · §2.7 ×3 · §6.6 |  |
| RF-37 | Baja: `/email/baja?t=<token>` muestra un botón que hace `POS |  | 184 (§2.6) |  | §1.1 · §2.6 |  |
| RF-38 | `/agendar?t=<token>` muestra el calendario precargado con el |  | 185 (§2.6) |  | §1.1 · §2.6 ×2 · §2.7 |  |
| RF-39 | Workflow de n8n `embudo-email-envios`: cada 10 minutos llama |  | 186 (§2.6) |  |  | 1 |
| RF-40 | `/documentos` es la landing de iapro Documentos de `docs/con |  | 53 (§1.2) |  | §1.1 | 1 |
| RF-41 | Las URL del WordPress viejo no dan error: `/about`, `/servic |  | 54 (§1.2) |  | §1.1 | 1 |
| RF-42 | Migración `supabase/migrations/20261214120000_embudo_escritu |  | 323 (§6.3) |  | §6.1 · §6.3 · §6.4 | 3 |
| RF-43 | Adaptadores `src/lib/proveedores/`: interfaces `ProveedorCrm |  | 324 (§6.3) |  | §6.3 · §6.5 | 2 |
| RF-44 | Cola de salida: `POST /api/salidas/pendientes` (firma `X-Iap |  | 325 (§6.3) |  | §2.7 · §5 · §6.1 ×2 · §6.2 · §6.3 · §7.1 | 3 |
| RF-45 | `/escritura` es la landing de venta del diseño §7 con los te |  | 336 (§6.4) |  | §6.1 · §6.2 | 1 |
| RF-46 | `/escritura/empezar` reutiliza `Funnel` con la oferta: mismo |  | 337 (§6.4) |  | §6.1 · §6.2 |  |
| RF-47 | Agenda de la oferta con `calendlyUrlEscritura` de `src/confi |  | 338 (§6.4) |  | §6.1 ×2 · §6.5 · §7.3 |  |
| RF-48 | Al reservar se encolan dos correos transaccionales (`salidas |  | 339 (§6.4) |  |  |  |
| RF-49 | `/escritura/gracias`: tres pasos, la sección del video («Cóm |  | 340 (§6.4) |  | §6.1 · §6.2 |  |
| RF-50 | Vista `embudo_metrica` en la migración de RF-42: por mes (`A |  | 341 (§6.4) |  |  | 2 |
| RF-51 | Cada lead de la oferta con `etapa_venta = demo_agendada` tie |  | 351 (§6.5) |  | §6.1 | 2 |
| RF-52 | `POST /api/crm/etapas` (firma `X-Iapro-Firma`, `N8N_HMAC_SEC |  | 352 (§6.5) |  | §6.2 | 1 |
| RF-53 | Secuencia SE de 5 correos con el estado solo en Supabase (`l |  | 362 (§6.6) |  | §2.6 · §2.7 ×2 · §5 · §6.1 | 2 |
| RF-54 | `src/lib/enlaces-saas.ts` arma el enlace de entrada al SaaS: |  | 375 (§6.7) |  | §6.1 ×2 · §6.4 ×2 · §6.6 · §6.7 | 1 |
| RF-55 | `POST /api/conversion`, firmado con `X-Iapro-Firma` (HMAC-SH |  | 376 (§6.7) |  | §4 · §6.1 ×2 · §6.2 · §6.5 ×2 · §6.6 · §6.7 | 1 |
| RF-56 | `/escritura/videos` muestra los dos videos de YouTube con fa |  | 386 (§6.8) |  | §6.1 · §6.2 | 1 |
| RF-57 | Video de publicidad: guion de 45 a 60 s (dolor en 3 s, prueb |  | 396 (§6.9) |  | §6.1 | 1 |
| RF-58 | Publicar: `publicaciones` guarda cada publicación con su enl |  | 397 (§6.9) |  | §5 · §6.1 · §6.2 |  |
| RF-59 | Respuesta automática: `GET /api/social/meta` responde `hub.c |  | 398 (§6.9) |  | §3 · §4 · §5 · §6.1 ×2 · §6.2 | 3 |
| RF-60 | `content/legal/privacidad.md` lista a Meta también como prov |  | 234 (§3) |  | §6.9 | 1 |
| RF-61 | Un solo motor de correo (cierra TBD-20): la secuencia S1 (§2 |  | 207 (§2.7) |  | §2.1.1 · §2.6 ×3 · §2.7 ×3 · §5 ×2 | 1 |
| RF-62 | `src/lib/correos/segmentos.ts` calcula el segmento de cada l |  | 208 (§2.7) |  | §2.1.1 · §7.3 |  |
| RF-63 | Asistencia a la reunión en un clic, sin tocar el CRM: 30 min |  | 209 (§2.7) |  | §1.1 · §2.1.1 · §2.7 |  |
| RF-64 | Segmento S2 (agendó): ningún correo antes de la cita (RN-26) |  | 210 (§2.7) |  |  |  |
| RF-65 | Segmento S3 (todavía no es el momento, o terminó S1 sin agen |  | 211 (§2.7) |  |  |  |
| RF-66 | Segmento S4 (no es para ti) y boletín mensual (cierra TBD-16 |  | 212 (§2.7) |  | §5 ×2 | 2 |
| RF-67 | Servicio `replica` y línea de comandos: `node replica/runner |  | 441 (§7.2) |  |  | 1 |
| RF-68 | Etapas nombradas, encadenadas y extensibles: `entrada`, `con |  | 442 (§7.2) |  |  |  |
| RF-69 | Navegador a 375 px (RNF-06) con filtro de red: el ancho del  |  | 443 (§7.2) |  |  |  |
| RF-70 | Relectura y comparación por paso: cada dato que el runner es |  | 444 (§7.2) |  |  |  |
| RF-71 | Reanudación por el estado del lead, no por un archivo: con ` |  | 445 (§7.2) |  |  |  |
| RF-72 | Resumen legible y fila de datos: el resumen trae las seccion |  | 446 (§7.2) |  |  |  |
| RF-73 | Limpiador de secretos: ningún secreto ni firma calculada apa |  | 447 (§7.2) |  |  |  |
| RF-74 | Barreras antes de cada escritura, que fallan cerradas: ambie |  | 448 (§7.2) |  | §7.5 |  |
| RF-75 | Etapa `entrada`: abre la ruta de entrada de la oferta del ca |  | 454 (§7.3) |  |  |  |
| RF-76 | Etapa `contacto`: llena nombre, email de trabajo y empresa,  |  | 455 (§7.3) |  |  |  |
| RF-77 | Etapa `preguntas`: responde las cuatro preguntas del caso, c |  | 456 (§7.3) |  |  |  |
| RF-78 | Etapa `cita`: comprueba que la agenda carga en un `iframe` d |  | 457 (§7.3) |  |  |  |
| RF-79 | Etapa `recordatorios`: con citas puestas en las ventanas jus |  | 458 (§7.3) |  |  |  |
| RF-80 | Etapa `correos`: comprueba que la app segmenta bien al lead  |  | 459 (§7.3) |  |  |  |
| RF-81 | Recorrido por oferta: el recorrido del caso declara `oferta` |  | 460 (§7.3) |  |  |  |
| RF-82 | Kit del caso en `replica/casos/<caso>/kit/`: `ficha.json` (l |  | 466 (§7.4) |  | §7.9 |  |
| RF-83 | Vía por fixture: por cada caso de `replica/casos/` hay una p |  | 467 (§7.4) |  | §7.9 |  |
| RF-84 | Decisor de corrida: función pura, sin red ni secretos, alime |  | 473 (§7.5) |  |  |  |
| RF-85 | Limpieza programada de los datos de prueba: una rutina del p |  | 474 (§7.5) |  |  |  |
| RF-86 | Comparación con diez controles, cada uno exacto o con su tol |  | 480 (§7.6) |  |  |  |
| RF-87 | Clasificación de hallazgos y cierre: cada hallazgo lleva cat |  | 481 (§7.6) |  |  |  |
| RF-88 | Redactor de pedidos: convierte los hallazgos de una vuelta e |  | 482 (§7.6) |  | §7.7 |  |
| RF-89 | Inventario verificable en `replica/humano/inventario.json`:  |  | 488 (§7.7) |  |  |  |
| RF-90 | Verificación diaria de la configuración: una vez al día el v |  | 489 (§7.7) |  | §5 ×2 |  |
| RF-91 | Reparación en tres niveles: lo marcado `programa` lo arregla |  | 490 (§7.7) |  |  |  |
| RF-92 | `GET /api/salud` agrega `commit` con el valor de la variable |  | 499 (§7.8) |  |  | 1 |
| RF-93 | Adaptador `espejo` del CRM (RNF-08): `CRM_PROVEEDOR=espejo`  |  | 500 (§7.8) |  |  |  |
| RF-94 | `GET /api/salud` agrega el objeto `configuracion` con un boo |  | 501 (§7.8) |  |  |  |
| RF-95 | Suscripción idempotente del webhook de Calendly al arrancar: |  | 502 (§7.8) |  | §7.7 | 2 |
| RF-96 | Aviso al dueño cuando la copia del estado de S1 se rinde: si |  | 213 (§2.7) |  |  |  |
| RF-97 | Medición de los correos de S2, S3 y S4 (decidido por Sergio  |  | 214 (§2.7) |  |  |  |

### RN

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RN-01 | Rol «Estudiante o quiero aprender IA para mí» → «no es para  |  | 74 (§1.3) |  | §1.2 · §7.3 |  |
| RN-02 | Tamaño «Solo yo» o plazo «Solo estoy explorando» → «todavía  |  | 75 (§1.3) |  | §1.3 |  |
| RN-03 | Quien es descartado igual queda en HubSpot, con `paso = preg |  | 76 (§1.3) |  | §1.2 · §7.3 |  |
| RN-04 | `lifecyclestage = lead` se envía solo al crear el contacto ( |  | 77 (§1.3) |  |  |  |
| RN-05 | Sin aceptar la política de privacidad no se guarda ningún da |  | 78 (§1.3) |  | §7.3 |  |
| RN-06 | Recordatorio de 24 h: toca entre 24 h y 3 h antes del inicio |  | 164 (§2.4) |  | §2.4 ×2 · §2.7 · §7.3 |  |
| RN-07 | Recordatorio de 1 h: toca dentro de los 60 minutos previos a |  | 165 (§2.4) |  | §2.4 ×2 · §2.7 · §7.3 |  |
| RN-08 | Los recordatorios son mensajes de servicio: no dependen del  |  | 166 (§2.4) |  | §2.7 |  |
| RN-09 | Entra a S1 quien tiene `iapro_calificacion = califica`, `iap |  | 190 (§2.6) |  | §2.6 ×2 · §2.7 ×3 | 2 |
| RN-10 | Cada correo espera un mínimo de días corridos desde el anter |  | 191 (§2.6) |  | §2.6 ×2 · §2.7 |  |
| RN-11 | Los correos salen de lunes a viernes, de 9:00 a 18:00, hora  |  | 192 (§2.6) |  | §2.6 ×2 · §2.7 · §6.6 |  |
| RN-12 | Se mide por el clic. Un clic no cuenta si llega menos de 2 m |  | 193 (§2.6) |  | §2.1.1 ×2 · §2.6 · §2.7 · §6.6 |  |
| RN-13 | Los enlaces de los correos llevan un token `<id del lead>.<f |  | 194 (§2.6) |  | §2.6 · §2.7 · §6.6 · §6.7 |  |
| RN-14 | Quien agenda sale de la secuencia (`agendo`, con el último c |  | 195 (§2.6) |  | §2.6 ×2 · §2.7 | 1 |
| RN-15 | Toda decisión del embudo se calcula en la app a partir de Su |  | 329 (§6.3) |  | §2.7 · §5 · §6.3 ×2 | 2 |
| RN-16 | Si Supabase, el CRM, la agenda, el correo o la red fallan, l |  | 330 (§6.3) |  |  |  |
| RN-17 | Calificación de la oferta `escritura` (`src/lib/ofertas/escr |  | 345 (§6.4) |  | §7.3 |  |
| RN-18 | Las etapas solo avanzan en el orden `lead` → `calificado` →  |  | 356 (§6.5) |  | §6.5 |  |
| RN-19 | Un lead está en una sola secuencia a la vez. Sale de SE quie |  | 366 (§6.6) |  | §2.7 ×2 · §6.6 · §6.7 | 2 |
| RN-20 | Se mide por el clic con las reglas de RN-12, pero el estado  |  | 367 (§6.6) |  | §6.6 |  |
| RN-21 | El embudo nunca cobra, nunca crea cuentas ni guarda contrase |  | 380 (§6.7) |  |  |  |
| RN-22 | Ningún script de Google (YouTube, Ads) se carga sin una acci |  | 390 (§6.8) |  | §5 |  |
| RN-23 | De comentarios y mensajes se guardan solo el id de la plataf |  | 402 (§6.9) |  |  | 1 |
| RN-24 | Una persona está en un solo segmento a la vez y lo decide la |  | 218 (§2.7) |  | §2.7 ×2 · §5 · §7.3 | 3 |
| RN-25 | Frecuencia máxima de un correo de marketing cada 2 días por  |  | 219 (§2.7) |  |  |  |
| RN-26 | S2 no manda ningún correo entre la reserva y el fin de la ci |  | 220 (§2.7) |  | §2.7 ×2 |  |
| RN-27 | La baja manda: con `correo_estado = baja` la persona no vuel |  | 221 (§2.7) |  | §2.7 · §5 | 1 |
| RN-28 | Nada de prueba toca `production`, el proyecto `embudo-iapro` |  | 508 (§7.9) |  | §7.1 | 1 |
| RN-29 | El runner nunca reserva una hora en Calendly, nunca entrega  |  | 509 (§7.9) |  | §7.1 |  |
| RN-30 | Marca del runner: todo lead suyo lleva email del dominio de  |  | 510 (§7.9) |  |  |  |
| RN-31 | Toda acción del runner pasa por la pantalla. Las únicas exce |  | 511 (§7.9) |  | §7.1 |  |
| RN-32 | Ningún secreto aparece en ninguna salida de la réplica, y ni |  | 512 (§7.9) |  | §4 |  |
| RN-33 | Todo hallazgo tiene dueño y se arregla con una regla general |  | 513 (§7.9) |  |  |  |
| RN-34 | La ficha sale de la Spec y de `src/content`: si la Spec y la |  | 514 (§7.9) |  |  |  |
| RN-35 | La lista de diferencias que se esperan aunque todo esté bien |  | 515 (§7.9) |  |  |  |
| RN-36 | Un paso humano que no esté en el inventario con su verificac |  | 516 (§7.9) |  | §7.1 · §7.8 |  |
| RN-37 | Un hallazgo del runner no se cierra con la vía por fixture,  |  | 517 (§7.9) |  |  |  |
| RN-38 | Un paso por ejecución: el decisor decide y termina. Las corr |  | 518 (§7.9) |  |  | 1 |

### RNF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RNF-01 | Los valores públicos (Pixel, enlace de Calendly, video) vive |  | 240 (§4) |  |  |  |
| RNF-02 | Secretos solo en el servidor y en las variables de Railway ( |  | 241 (§4) |  | §4 |  |
| RNF-03 | Node 22 (`.nvmrc`), pnpm 9.15.9; Railway compila con `pnpm b |  | 242 (§4) |  |  |  |
| RNF-04 | Las pruebas nunca llaman a servicios reales: Supabase, HubSp |  | 243 (§4) |  | §7.9 |  |
| RNF-05 | Español de Chile neutro, tuteo, sin jerga técnica en la inte |  | 244 (§4) |  |  |  |
| RNF-06 | Pensada primero para el teléfono (375 px de ancho) |  | 245 (§4) |  | §7.2 |  |
| RNF-07 | Secretos de §6, con la misma regla de RNF-02: `CONVERSION_HM |  | 246 (§4) |  | §4 | 1 |
| RNF-08 | Toda herramienta externa del embudo (CRM, agenda, correo, re |  | 247 (§4) |  | §6.1 · §7.8 | 1 |
| RNF-09 | Réplica (§7). Falla cerrada, idempotencia por estado y decis |  | 248 (§4) |  |  | 1 |
| RNF-10 | Réplica (§7). El runner no agrega dependencias: solo Node 22 |  | 249 (§4) |  |  |  |
| RNF-11 | Réplica (§7). Aislamiento de secretos por ambiente: los de l |  | 250 (§4) |  |  |  |
| RNF-12 | Réplica (§7). Costo cero adicional (Supabase de pruebas en e |  | 251 (§4) |  |  | 1 |

### TBD

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| TBD-01 | Prueba real de punta a punta en producción: reserva en Calen |  | 259 (§5) |  | §1.2 · §7 |  |
| TBD-02 | Servicio de producción en Railway con `HUBSPOT_TOKEN` y domi |  | 260 (§5) |  |  |  |
| TBD-03 | Dominio `iapro.cl` (requiere sacar el DNS de HostGator; reem |  | 261 (§5) |  |  |  |
| TBD-04 | Perfil de Instagram: bio con un solo enlace con UTM, 3 posts |  | 262 (§5) |  |  |  |
| TBD-05 | ~~Comentario con palabra clave → DM automático con el enlace |  | 263 (§5) |  | §6.1 | 1 |
| TBD-06 | Motor de contenido sin cara: 30 guiones, plantillas y calend |  | 264 (§5) |  |  |  |
| TBD-07 | ~~Seguimiento con HubSpot o n8n~~ | retirada | 265 (§5 · retirada) |  |  |  |
| TBD-08 | Video de 2 minutos para `/gracias` (guion en `docs/guion-vid |  | 266 (§5) |  |  |  |
| TBD-09 | Logos de clientes con permiso para la prueba social de `/gra |  | 267 (§5) |  |  |  |
| TBD-10 | Zona horaria y moneda del portal de HubSpot |  | 268 (§5) |  |  |  |
| TBD-11 | ~~Email marketing por segmento con Brevo (plan gratis) y n8n |  | 269 (§5) |  | §2.7 · §5 ×2 | 3 |
| TBD-12 | Agregar Brevo a la tabla de proveedores de `content/legal/pr |  | 270 (§5) |  | §5 | 1 |
| TBD-13 | Proyecto de Supabase de producción con la migración aplicada |  | 271 (§5) |  |  |  |
| TBD-14 | ~~Reenvío automático a HubSpot de los leads con `hubspot_sin |  | 272 (§5) |  | §6.3 | 1 |
| TBD-15 | Llamada diaria a `GET /api/salud` de producción para que Sup |  | 273 (§5) |  |  |  |
| TBD-16 | ~~Boletín mensual del footer del sitio («Un caso real de IA  |  | 274 (§5) |  | §2.7 | 2 |
| TBD-17 | Video demo de `/documentos` (`docs/contenido/sitio-iapro-v3. |  | 275 (§5) |  |  | 1 |
| TBD-18 | Publicar en LinkedIn por API (RF-58) exige una app de Linked |  | 276 (§5) |  | §6.9 | 1 |
| TBD-19 | Etiqueta de conversión de Google Ads en `/escritura/videos`  |  | 277 (§5) |  | §6.8 |  |
| TBD-20 | ~~Migrar el estado de la secuencia S1 (§2.6) de las 9 propie |  | 278 (§5) |  | §2.7 | 1 |
| TBD-21 | Prueba social del cliente fundador en `/escritura` y `/escri |  | 279 (§5) |  | §6.4 | 1 |
| TBD-22 | Supabase de pruebas de la réplica (§7): proyecto `embudo-iap |  | 280 (§5) |  | §7.1 | 1 |
| TBD-23 | Servicio `replica` en el ambiente `dev` del hosting (§7): de |  | 281 (§5) |  |  |  |
| TBD-24 | n8n de iapro · PRUEBAS: hoy no existe (`docs/brain/infra-y-c |  | 282 (§5) |  |  |  |
| TBD-25 | Clave de solo lectura de la API del n8n de iapro · PRODUCCIÓ |  | 283 (§5) |  |  | 1 |

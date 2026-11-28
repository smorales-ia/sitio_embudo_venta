# Mapa de la Spec · generado, no editar a mano

> Generado por `pnpm spec:mapa` (`scripts/brain/spec-mapa.mjs`) desde `docs/_md/Embudo_iapro_Especificacion_v0_2_0.md`. **No es especificación**: solo
> ubica. Para leer, usa `Read` con `offset` = línea inicial y `limit` = nº de líneas. Si algo choca, manda la Spec.
> Si este mapa no calza con la Spec, el CI falla (`--check`): regenéralo en el mismo commit que cambia la Spec.

- **Spec:** `docs/_md/Embudo_iapro_Especificacion_v0_2_0.md` · versión del cuerpo **0.2.0** · 169 líneas
- **sha256:** `12f2f150cf1b5c55`
- **Portada + historial de versiones:** líneas 1–7; nota metodológica y cambios entre versiones: 8–14.
  Es historia (14 líneas): no la leas para construir; usa la tabla de versiones si necesitas una.

## Secciones

| § | Título | IF | Desde | Hasta | Líneas |
|---|---|---|---:|---:|---:|
| — | Nota metodológica |  | 8 | 14 | 7 |
| §1 | App · landing de captación | APP | 15 | 58 | 44 |
| §1.1 |   Rutas | APP | 19 | 28 | 10 |
| §1.2 |   Requisitos funcionales | APP | 29 | 48 | 20 |
| §1.3 |   Reglas de negocio | APP | 49 | 58 | 10 |
| §2 | Integraciones |  | 59 | 131 | 73 |
| §2.1 |   POST /api/lead y HubSpot |  | 61 | 93 | 33 |
| §2.1.1 |     Propiedades de HubSpot |  | 70 | 93 | 24 |
| §2.2 |   Calendly |  | 94 | 97 | 4 |
| §2.3 |   Meta Pixel y medición |  | 98 | 106 | 9 |
| §2.4 |   Recordatorios de la cita (n8n) |  | 107 | 131 | 25 |
| §2.4.1 |     Plantillas de los recordatorios |  | 125 | 131 | 7 |
| §3 | Privacidad y consentimiento (ley 21.719) |  | 132 | 139 | 8 |
| §4 | Requisitos no funcionales |  | 140 | 150 | 11 |
| §5 | Pendientes |  | 151 | 169 | 19 |

## Historial de versiones (portada)

| Versión | Fecha | Línea |
|---|---|---:|
| 0.2.0 | 26-nov-2026 | 5 |
| 0.1.0 | 25-nov-2026 | 6 |

## IDs

Columnas: **Def.** = línea donde se define (fila de tabla o encabezado que empieza por el ID) y su §;
**§13** = línea en el índice de RN → § donde se enuncia (muchas RN se enuncian en prosa, sin fila propia);
**Citado en** = § que lo mencionan (×n); **hist** = menciones en portada y nota metodológica (líneas 1–14).
⚠ = más de una definición, ninguna, o estados distintos entre definiciones (revisar). Los `D-xx` de la Spec son decisiones pendientes
de §15: **no** son los `D-xx` del plan de IF-02 que cita `CLAUDE.md` (D-01, D-03, D-15). Y `RF-09` en el
repo/brain = extracción con Claude (SC07 en la Spec); `RF-09` de la Spec = acceso autenticado del tasador (§2.1).


### RF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RF-01 | La portada `/` lleva a `/empezar` sin perder los UTM |  | 33 (§1.2) |  |  |  |
| RF-02 | ~~Paso de contacto con WhatsApp~~ | retirada | 34 (§1.2 · retirada) |  |  | 1 |
| RF-03 | Al enviar el contacto se crea el contacto en HubSpot con `pa |  | 35 (§1.2) |  |  |  |
| RF-04 | Cuatro preguntas, una por pantalla (rol, tamaño, proceso pri |  | 36 (§1.2) |  |  |  |
| RF-05 | Al responder la última pregunta se califica en el navegador  |  | 37 (§1.2) |  | §1.2 · §2.1 |  |
| RF-06 | Quien califica ve la agenda: widget de Calendly con nombre,  |  | 38 (§1.2) |  | §2.2 |  |
| RF-07 | Sin enlace de Calendly válido, el paso de agenda muestra «La |  | 39 (§1.2) |  |  |  |
| RF-08 | Al confirmar la reserva (mensaje `calendly.event_scheduled`  |  | 40 (§1.2) |  | §2.2 |  |
| RF-09 | Pantallas de descarte «no es para ti» y «todavía no es el mo |  | 41 (§1.2) |  |  |  |
| RF-10 | `/gracias`: tres pasos; la sección del video aparece solo si |  | 42 (§1.2) |  |  |  |
| RF-11 | Los UTM de la URL se guardan 30 días en el navegador; si la  |  | 43 (§1.2) |  |  |  |
| RF-12 | Campo trampa (honeypot): si viene lleno, el servidor respond |  | 44 (§1.2) |  |  |  |
| RF-13 | Al cambiar de pantalla, la vista sube al inicio y el foco va |  | 45 (§1.2) |  |  |  |
| RF-14 | El cuerpo se valida con zod: JSON ilegible o datos inválidos |  | 65 (§2.1) |  |  |  |
| RF-15 | Upsert del contacto por email en el endpoint batch de contac |  | 66 (§2.1) |  | §1.2 |  |
| RF-16 | Reintenta en 429, 5xx y errores de red: 2 reintentos con esp |  | 67 (§2.1) |  |  |  |
| RF-17 | Sin `HUBSPOT_TOKEN` o tras el fallo definitivo, el lead comp |  | 68 (§2.1) |  |  |  |
| RF-18 | El Pixel «iapro-embudo» se carga solo si hay ID y la persona |  | 102 (§2.3) |  |  |  |
| RF-19 | Eventos: `PageView` una vez por ruta, `Lead` al terminar el  |  | 103 (§2.3) |  |  |  |
| RF-20 | Banner de cookies con aceptar y rechazar; la elección se gua |  | 136 (§3) |  |  |  |
| RF-21 | `/legal/privacidad` y `/legal/cookies` muestran `content/leg |  | 137 (§3) |  |  |  |
| RF-22 | El consentimiento de marketing se guarda con su fecha y hora |  | 138 (§3) |  |  |  |
| RF-23 | Paso de contacto: nombre, email de trabajo y empresa; casill |  | 46 (§1.2) |  | §1.2 | 1 |
| RF-24 | Quien califica ve, antes de la agenda, una pantalla propia p |  | 47 (§1.2) |  | §1.2 · §2.1 | 1 |
| RF-25 | `POST /api/calendly` recibe los webhooks `invitee.created` e |  | 113 (§2.4) |  | §5 |  |
| RF-26 | `GET /api/recordatorios/pendientes`, firmado con HMAC-SHA256 |  | 114 (§2.4) |  | §2.4 · §2.4.1 |  |
| RF-27 | `POST /api/recordatorios/enviado`, firmado igual, marca en H |  | 115 (§2.4) |  | §2.4 |  |
| RF-28 | Workflow de n8n `embudo-recordatorios`: cada 10 minutos llam |  | 116 (§2.4) |  |  |  |
| RF-29 | Sin `CALENDLY_WEBHOOK_SECRET` o `N8N_HMAC_SECRET`, los endpo |  | 117 (§2.4) |  | §5 |  |

### RN

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RN-01 | Rol «Estudiante o quiero aprender IA para mí» → «no es para  |  | 53 (§1.3) |  | §1.2 |  |
| RN-02 | Tamaño «Solo yo» o plazo «Solo estoy explorando» → «todavía  |  | 54 (§1.3) |  | §1.3 |  |
| RN-03 | Quien es descartado igual queda en HubSpot, con `paso = preg |  | 55 (§1.3) |  | §1.2 |  |
| RN-04 | `lifecyclestage = lead` se envía solo al crear el contacto ( |  | 56 (§1.3) |  |  |  |
| RN-05 | Sin aceptar la política de privacidad no se guarda ningún da |  | 57 (§1.3) |  |  |  |
| RN-06 | Recordatorio de 24 h: toca entre 24 h y 3 h antes del inicio |  | 121 (§2.4) |  | §2.4 ×2 |  |
| RN-07 | Recordatorio de 1 h: toca dentro de los 60 minutos previos a |  | 122 (§2.4) |  | §2.4 ×2 |  |
| RN-08 | Los recordatorios son mensajes de servicio: no dependen del  |  | 123 (§2.4) |  |  |  |

### RNF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RNF-01 | Los valores públicos (Pixel, enlace de Calendly, video) vive |  | 144 (§4) |  |  |  |
| RNF-02 | Secretos solo en el servidor y en las variables de Railway ( |  | 145 (§4) |  |  |  |
| RNF-03 | Node 22 (`.nvmrc`), pnpm 9.15.9; Railway compila con `pnpm b |  | 146 (§4) |  |  |  |
| RNF-04 | Las pruebas nunca llaman a servicios reales: HubSpot, Calend |  | 147 (§4) |  |  |  |
| RNF-05 | Español de Chile neutro, tuteo, sin jerga técnica en la inte |  | 148 (§4) |  |  |  |
| RNF-06 | Pensada primero para el teléfono (375 px de ancho) |  | 149 (§4) |  |  |  |

### TBD

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| TBD-01 | Prueba real de punta a punta en producción: reserva en Calen |  | 157 (§5) |  | §1.2 |  |
| TBD-02 | Servicio de producción en Railway con `HUBSPOT_TOKEN` y domi |  | 158 (§5) |  |  |  |
| TBD-03 | Dominio `iapro.cl` (requiere sacar el DNS de HostGator; reem |  | 159 (§5) |  |  |  |
| TBD-04 | Perfil de Instagram: bio con un solo enlace con UTM, 3 posts |  | 160 (§5) |  |  |  |
| TBD-05 | Comentario con palabra clave → DM automático con el enlace,  |  | 161 (§5) |  |  |  |
| TBD-06 | Motor de contenido sin cara: 30 guiones, plantillas y calend |  | 162 (§5) |  |  |  |
| TBD-07 | ~~Seguimiento con HubSpot o n8n~~ | retirada | 163 (§5 · retirada) |  |  |  |
| TBD-08 | Video de 2 minutos para `/gracias` (guion en `docs/guion-vid |  | 164 (§5) |  |  |  |
| TBD-09 | Logos de clientes con permiso para la prueba social de `/gra |  | 165 (§5) |  |  |  |
| TBD-10 | Zona horaria y moneda del portal de HubSpot |  | 166 (§5) |  |  |  |
| TBD-11 | Email marketing por segmento con Brevo (plan gratis) y n8n,  |  | 167 (§5) |  | §5 ×2 | 1 |
| TBD-12 | Agregar Brevo a la tabla de proveedores de `content/legal/pr |  | 168 (§5) |  |  |  |

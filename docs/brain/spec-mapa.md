# Mapa de la Spec · generado, no editar a mano

> Generado por `pnpm spec:mapa` (`scripts/brain/spec-mapa.mjs`) desde `docs/_md/Embudo_iapro_Especificacion_v0_1_0.md`. **No es especificación**: solo
> ubica. Para leer, usa `Read` con `offset` = línea inicial y `limit` = nº de líneas. Si algo choca, manda la Spec.
> Si este mapa no calza con la Spec, el CI falla (`--check`): regenéralo en el mismo commit que cambia la Spec.

- **Spec:** `docs/_md/Embudo_iapro_Especificacion_v0_1_0.md` · versión del cuerpo **0.1.0** · 133 líneas
- **sha256:** `a7dd60c618912432`
- **Portada + historial de versiones:** líneas 1–6; nota metodológica y cambios entre versiones: 7–13.
  Es historia (13 líneas): no la leas para construir; usa la tabla de versiones si necesitas una.

## Secciones

| § | Título | IF | Desde | Hasta | Líneas |
|---|---|---|---:|---:|---:|
| — | Nota metodológica |  | 7 | 13 | 7 |
| §1 | App · landing de captación | APP | 14 | 55 | 42 |
| §1.1 |   Rutas | APP | 18 | 27 | 10 |
| §1.2 |   Requisitos funcionales | APP | 28 | 45 | 18 |
| §1.3 |   Reglas de negocio | APP | 46 | 55 | 10 |
| §2 | Integraciones |  | 56 | 97 | 42 |
| §2.1 |   POST /api/lead y HubSpot |  | 58 | 84 | 27 |
| §2.1.1 |     Propiedades de HubSpot |  | 67 | 84 | 18 |
| §2.2 |   Calendly |  | 85 | 88 | 4 |
| §2.3 |   Meta Pixel y medición |  | 89 | 97 | 9 |
| §3 | Privacidad y consentimiento (ley 21.719) |  | 98 | 105 | 8 |
| §4 | Requisitos no funcionales |  | 106 | 116 | 11 |
| §5 | Pendientes |  | 117 | 133 | 17 |

## Historial de versiones (portada)

| Versión | Fecha | Línea |
|---|---|---:|
| 0.1.0 | 25-nov-2026 | 5 |

## IDs

Columnas: **Def.** = línea donde se define (fila de tabla o encabezado que empieza por el ID) y su §;
**§13** = línea en el índice de RN → § donde se enuncia (muchas RN se enuncian en prosa, sin fila propia);
**Citado en** = § que lo mencionan (×n); **hist** = menciones en portada y nota metodológica (líneas 1–13).
⚠ = más de una definición, ninguna, o estados distintos entre definiciones (revisar). Los `D-xx` de la Spec son decisiones pendientes
de §15: **no** son los `D-xx` del plan de IF-02 que cita `CLAUDE.md` (D-01, D-03, D-15). Y `RF-09` en el
repo/brain = extracción con Claude (SC07 en la Spec); `RF-09` de la Spec = acceso autenticado del tasador (§2.1).


### RF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RF-01 | La portada `/` lleva a `/empezar` sin perder los UTM |  | 32 (§1.2) |  |  |  |
| RF-02 | Paso de contacto: nombre, email de trabajo, WhatsApp (con +5 |  | 33 (§1.2) |  |  |  |
| RF-03 | Al enviar el contacto se crea el contacto en HubSpot con `pa |  | 34 (§1.2) |  |  |  |
| RF-04 | Cuatro preguntas, una por pantalla (rol, tamaño, proceso pri |  | 35 (§1.2) |  |  |  |
| RF-05 | Al responder la última pregunta se califica en el navegador  |  | 36 (§1.2) |  |  |  |
| RF-06 | Quien califica ve la agenda: widget de Calendly con nombre,  |  | 37 (§1.2) |  | §2.2 |  |
| RF-07 | Sin enlace de Calendly válido, el paso de agenda muestra «La |  | 38 (§1.2) |  |  |  |
| RF-08 | Al confirmar la reserva (mensaje `calendly.event_scheduled`  |  | 39 (§1.2) |  | §2.2 |  |
| RF-09 | Pantallas de descarte «no es para ti» y «todavía no es el mo |  | 40 (§1.2) |  |  |  |
| RF-10 | `/gracias`: tres pasos; la sección del video aparece solo si |  | 41 (§1.2) |  |  |  |
| RF-11 | Los UTM de la URL se guardan 30 días en el navegador; si la  |  | 42 (§1.2) |  |  |  |
| RF-12 | Campo trampa (honeypot): si viene lleno, el servidor respond |  | 43 (§1.2) |  |  |  |
| RF-13 | Al cambiar de pantalla, la vista sube al inicio y el foco va |  | 44 (§1.2) |  |  |  |
| RF-14 | El cuerpo se valida con zod: JSON ilegible o datos inválidos |  | 62 (§2.1) |  |  |  |
| RF-15 | Upsert del contacto por email en el endpoint batch de contac |  | 63 (§2.1) |  |  |  |
| RF-16 | Reintenta en 429, 5xx y errores de red: 2 reintentos con esp |  | 64 (§2.1) |  |  |  |
| RF-17 | Sin `HUBSPOT_TOKEN` o tras el fallo definitivo, el lead comp |  | 65 (§2.1) |  |  |  |
| RF-18 | El Pixel «iapro-embudo» se carga solo si hay ID y la persona |  | 93 (§2.3) |  |  |  |
| RF-19 | Eventos: `PageView` una vez por ruta, `Lead` al terminar el  |  | 94 (§2.3) |  |  |  |
| RF-20 | Banner de cookies con aceptar y rechazar; la elección se gua |  | 102 (§3) |  |  |  |
| RF-21 | `/legal/privacidad` y `/legal/cookies` muestran `content/leg |  | 103 (§3) |  |  |  |
| RF-22 | El consentimiento de marketing se guarda con su fecha y hora |  | 104 (§3) |  |  |  |

### RN

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RN-01 | Rol «Estudiante o quiero aprender IA para mí» → «no es para  |  | 50 (§1.3) |  | §1.2 |  |
| RN-02 | Tamaño «Solo yo» o plazo «Solo estoy explorando» → «todavía  |  | 51 (§1.3) |  | §1.3 |  |
| RN-03 | Quien es descartado igual queda en HubSpot, con `paso = preg |  | 52 (§1.3) |  | §1.2 |  |
| RN-04 | `lifecyclestage = lead` se envía solo al crear el contacto ( |  | 53 (§1.3) |  |  |  |
| RN-05 | Sin aceptar la política de privacidad no se guarda ningún da |  | 54 (§1.3) |  |  |  |

### RNF

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| RNF-01 | Los valores públicos (Pixel, enlace de Calendly, video) vive |  | 110 (§4) |  |  |  |
| RNF-02 | Único secreto: `HUBSPOT_TOKEN`, solo en el servidor y en las |  | 111 (§4) |  |  |  |
| RNF-03 | Node 22 (`.nvmrc`), pnpm 9.15.9; Railway compila con `pnpm b |  | 112 (§4) |  |  |  |
| RNF-04 | Las pruebas nunca llaman a servicios reales: HubSpot, Calend |  | 113 (§4) |  |  |  |
| RNF-05 | Español de Chile neutro, tuteo, sin jerga técnica en la inte |  | 114 (§4) |  |  |  |
| RNF-06 | Pensada primero para el teléfono (375 px de ancho) |  | 115 (§4) |  |  |  |

### TBD

| ID | Título corto | Estado | Def. | §13 | Citado en | hist |
|---|---|---|---|---|---|---:|
| TBD-01 | Prueba real de punta a punta en producción: reserva en Calen |  | 123 (§5) |  | §1.2 |  |
| TBD-02 | Servicio de producción en Railway con `HUBSPOT_TOKEN` y domi |  | 124 (§5) |  |  |  |
| TBD-03 | Dominio `go.iapro.cl` (requiere sacar el DNS de HostGator) |  | 125 (§5) |  |  |  |
| TBD-04 | Perfil de Instagram: bio con un solo enlace con UTM, 3 posts |  | 126 (§5) |  |  |  |
| TBD-05 | Comentario con palabra clave → DM automático con el enlace,  |  | 127 (§5) |  |  |  |
| TBD-06 | Motor de contenido sin cara: 30 guiones, plantillas y calend |  | 128 (§5) |  |  |  |
| TBD-07 | Seguimiento: recordatorios de la cita y secuencia para quien |  | 129 (§5) |  |  |  |
| TBD-08 | Video de 2 minutos para `/gracias` (guion en `docs/guion-vid |  | 130 (§5) |  |  |  |
| TBD-09 | Logos de clientes con permiso para la prueba social de `/gra |  | 131 (§5) |  |  |  |
| TBD-10 | Zona horaria y moneda del portal de HubSpot (hoy US/Eastern  |  | 132 (§5) |  |  |  |

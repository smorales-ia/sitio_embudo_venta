# Embudo de venta de iapro (Peldaño 1)

App Next.js del embudo de captación del **Diagnóstico de automatización con IA** de iapro: formulario por pasos en `/empezar`, descarte en el navegador, agenda con Calendly, lead en HubSpot y página `/gracias`. Las decisiones y los textos vienen de [docs/decisiones-equipo.md](docs/decisiones-equipo.md).

## Qué hace

| Ruta | Función |
|---|---|
| `/` | Home de `iapro.cl` (copy en `docs/contenido/sitio-iapro-v3.md`): sus botones de agendar van a `/empezar` y conservan los UTM (RF-01) |
| `/documentos` | Landing de iapro Documentos; agendar la demo va a `/empezar` (RF-40) |
| `/ig`, `/about`, `/services`, `/contact`, `/blog`, `/abogados` | Redirecciones: `/ig` a `/empezar` con los UTM de la bio; las URL del WordPress viejo, a `/` o a `/documentos` (RF-41) |
| `/empezar` | Contacto → 4 preguntas → agenda, o pantallas "no es para ti" / "todavía no es el momento" |
| `POST /api/lead` | Upsert del contacto en HubSpot por email (3 llamadas: contacto, preguntas, agendado). Si HubSpot falla o no hay token, el lead queda en los logs y responde 202 |
| `POST /api/calendly` | Webhook de Calendly (reserva, reprogramación y cancelación) firmado en `Calendly-Webhook-Signature`: guarda la cita vigente en HubSpot (`iapro_cita_*`) y, al reservar o reprogramar, vacía las marcas de recordatorio. Sin firma válida responde 401; si HubSpot falla o no hay token, la cita queda en los logs y responde 202 |
| `GET /api/recordatorios/pendientes` | Para n8n, firmado en `X-Iapro-Firma`: devuelve los recordatorios de 24 h y de 1 h que tocan ahora, con asunto y cuerpo ya armados (`src/content/recordatorios.ts`) |
| `POST /api/recordatorios/enviado` | Para n8n, firmado igual: con `{ "email", "tipo" }` marca en HubSpot que el recordatorio se envió, solo si no estaba marcado |
| `POST /api/email/brevo` | Webhook de Brevo con `Authorization: Bearer <BREVO_WEBHOOK_TOKEN>`: aperturas, clics, rebotes, spam y bajas de los correos de la secuencia |
| `POST /api/email/baja` | Baja del email marketing: el botón de `/email/baja` y la baja en un clic del lector de correo |
| `/agendar?t=…` | Calendario para quien llega desde un correo de la secuencia, con su nombre y su email ya puestos |
| `/email/baja?t=…` | Confirmar la baja del email marketing con un botón |
| `/gracias` | Próximos pasos, video (si hay ID) y logos (si hay) |
| `/legal/privacidad`, `/legal/cookies` | Renderizan `content/legal/*.md` con los datos de `src/config/empresa.ts` |

Dónde se edita cada cosa:

- Textos: `src/content/landing.ts`
- Textos de los correos de recordatorio: `src/content/recordatorios.ts`
- Textos de los 7 correos de la secuencia S1: `src/content/email-s1.ts` (diseño en `docs/email/secuencia-s1.md`)
- Colores y tipografía: `src/styles/tokens.css`
- Datos legales de la empresa: `src/config/empresa.ts`
- Reglas de descarte: `src/lib/calificacion.ts`
- Mapeo a propiedades de HubSpot: `src/lib/hubspot.ts`

## Correrlo en local

Requisitos: Node 22 y pnpm 9.

```bash
pnpm install
cp .env.example .env.local   # opcional: sin variables la app funciona igual
pnpm dev                     # http://localhost:3000
```

Comandos de calidad (el gate de la fábrica, `.github/workflows/gate.yml`, los corre en cada PR a `dev` y `main` junto con `pnpm test:hooks`, `pnpm brain:check` y `pnpm spec:check`; ver `docs/brain/INDICE.md`):

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Variables de entorno

| Variable | Para qué | Si falta |
|---|---|---|
| `SUPABASE_URL` | URL del proyecto de Supabase (`https://<ref>.supabase.co`), la fuente principal de leads. Solo production | El lead se salta Supabase (evento `lead_sin_supabase` en los logs) y sigue a HubSpot |
| `SUPABASE_SECRET_KEY` | Clave secreta de Supabase (`sb_secret_…`). Secreto, solo production | Igual que sin `SUPABASE_URL` |
| `HUBSPOT_TOKEN` | Token de app privada de HubSpot (contactos: lectura y escritura). Secreto | El lead y la cita quedan solo en los logs; las rutas de recordatorios responden 502 |
| `CALENDLY_WEBHOOK_SECRET` | Clave de firma del webhook de Calendly (la misma que usa el script de suscripción). Secreto | `POST /api/calendly` responde 503 y registra `recordatorios_sin_config` |
| `N8N_HMAC_SECRET` | Secreto compartido con n8n para firmar las rutas de recordatorios y de email (también va en n8n); de él se deriva la clave de los enlaces de los correos. Secreto | Las rutas de recordatorios y de email responden 503 y registran `recordatorios_sin_config` o `email_sin_config` |
| `BREVO_WEBHOOK_TOKEN` | Token que Brevo manda como Bearer en su webhook (se genera en Railway con `${{secret(48)}}` y se pega en Brevo). Secreto | `POST /api/email/brevo` responde 503 y registra `email_sin_config` |
| `SITIO_URL` | Dirección pública para los enlaces de los correos. Opcional: sin ella se usa `sitioUrl` de `src/config/publico.ts` y, si está vacío, el dominio de Railway (`RAILWAY_PUBLIC_DOMAIN`) | Las secuencias de correo esperan: la cola de salida registra `secuencia_sin_config` y no encola ningún correo |
| `CALENDLY_TOKEN` | Token personal de Calendly. La app lo usa al arrancar para suscribir el webhook a `POST /api/calendly` de su propio dominio (Spec RF-95); también lo usa el script de suscripción manual. Va solo en production. Secreto | La app no llama a Calendly al arrancar y registra `calendly_webhook_sin_token`; el script no corre |
| `CRM_PROVEEDOR` | A qué CRM va la cola de salida `crm`: `hubspot` (por defecto), `espejo` (solo en dev: la copia de pruebas, Spec RF-93) o `ninguno` (no se le manda nada). No es secreta | Se usa `hubspot` |
| `CRM_ESPEJO_URL` | Dirección `https://` de la función `hubspot-espejo` del Supabase de pruebas. Solo dev y solo con `CRM_PROVEEDOR=espejo`. No es secreta | Con `espejo`, la cola `crm` no manda nada (sus salidas esperan `pendiente`) y registra `crm_espejo_invalido`; lo mismo si no empieza por `https://`. Nunca se vuelve a HubSpot |
| `NEXT_PUBLIC_CALENDLY_URL` | Enlace del evento de Calendly | El paso de agenda muestra "La agenda está en configuración" |
| `NEXT_PUBLIC_META_PIXEL_ID` | ID del Meta Pixel. Solo se carga si la persona acepta cookies | No se envía nada a Meta |
| `NEXT_PUBLIC_VIDEO_GRACIAS_YOUTUBE_ID` | ID del video de YouTube para `/gracias` | No aparece la sección del video |
| `PORT` | Puerto del servidor (Railway lo define solo) | 3000 |

Las variables `NEXT_PUBLIC_*` quedan fijadas al compilar: si las cambias, vuelve a desplegar.

## Despliegue en Railway

1. Crea un proyecto en Railway desde este repositorio de GitHub.
2. En **Variables** del servicio, agrega las variables de la tabla de arriba (basta con `HUBSPOT_TOKEN`: los valores públicos ya están en `src/config/publico.ts`).
3. Railway detecta pnpm y Next.js: compila con `pnpm build` y arranca con `pnpm start` (`next start`, que usa la variable `PORT`).
4. En **Settings → Networking**, genera el dominio público. Más adelante se apunta `go.iapro.cl` a este servicio.
5. Recordatorios de la cita (una sola vez): agrega `CALENDLY_TOKEN`, `CALENDLY_WEBHOOK_SECRET` y `N8N_HMAC_SECRET` en **Variables** (el token, solo en production). La app suscribe el webhook al arrancar (Spec RF-95): si ya existe una suscripción hacia `https://<dominio>/api/calendly` no hace nada y registra `calendly_webhook_ok`; si no, la crea con los eventos `invitee.created` e `invitee.canceled` y registra `calendly_webhook_creado`; sin el token o sin el secreto no llama a Calendly y registra `calendly_webhook_sin_token`; si Calendly falla, registra `calendly_webhook_error` y lo vuelve a intentar en el siguiente arranque. El camino manual sigue siendo el script: en la consola del servicio, `node scripts/calendly-suscribir.mjs https://<dominio>/api/calendly`, que muestra la dirección de la suscripción creada o el código de respuesta si Calendly lo rechaza. La app nunca borra una suscripción: si cambia el dominio, la vieja se borra a mano en Calendly.

Si HubSpot falla, busca en los logs de Railway los eventos `lead_sin_hubspot` o `lead_hubspot_fallido`: cada línea trae el payload completo en JSON para cargarlo a mano. Con las citas pasa lo mismo con `cita_sin_hubspot` y `cita_hubspot_fallida`. Si falta `CALENDLY_WEBHOOK_SECRET` o `N8N_HMAC_SECRET`, aparece `recordatorios_sin_config` con la ruta; si HubSpot no responde a las rutas de recordatorios, `recordatorios_hubspot_fallido` (sin datos personales: n8n reintenta en su próxima pasada). Las rutas de email registran igual `email_sin_config` y `email_hubspot_fallido`, y cada baja, `email_baja` (sin datos personales).

6. Email marketing (secuencia S1, Spec §2.6): agrega `BREVO_WEBHOOK_TOKEN` en **Variables**, crea en Brevo el webhook hacia `https://<dominio>/api/email/brevo` con ese token como Bearer, y sigue los pasos de `docs/email/secuencia-s1.md` §6. El workflow de n8n y sus variables están en `infra/n8n/README.md`.

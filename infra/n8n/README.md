# n8n de iapro en Railway

Decisión del 26-nov-2026: iapro tiene **su propio n8n**, separado del de VProperty, que es un cliente con su propio
dominio. Diseño en `docs/decisiones-celular-recordatorios-email.md` §2. Reglas de la fábrica: ficha n8n («n8n nunca
decide, solo transporta»).

Va en el **mismo proyecto «embudo-iapro»** de Railway, como un servicio «n8n» más, en cada ambiente. Es liviano: un
solo servicio con un disco y **SQLite**, sin base de datos aparte. Con el volumen de iapro, de unos pocos correos al
día, SQLite basta y cuesta menos.

| Carpeta | Ambiente de Railway | Rama que despliega | Riesgo de un cambio |
|---|---|---|---|
| `pruebas/` | dev | `dev` | lo calcula `scripts/fabrica/riesgo.mjs` (un Dockerfile sube el riesgo) |
| `prd/` | production | `main` | alto (`infra/n8n/prd/**`, ficha n8n) |

`prd/Dockerfile` usa **la misma versión** que `pruebas/Dockerfile`.

## Cómo se arma cada instancia

1. En el proyecto «embudo-iapro», en el ambiente que corresponda: **New → GitHub Repo → smorales-ia/sitio_embudo_venta**.
   Servicio «n8n» con *Root Directory* = la carpeta de la tabla y la rama de la tabla.
2. **Volumen** montado en `/home/node/.n8n` (1 GB).
3. **Dominio** de Railway (`*.up.railway.app`), puerto 5678.
4. Variables (abajo). Después del primer arranque, Sergio crea la cuenta de dueño de n8n: el email y la contraseña los
   escribe él.

## Variables del servicio n8n (los valores nunca van al repo)

| Variable | Valor | Nota |
|---|---|---|
| `N8N_ENCRYPTION_KEY` | 32 o más caracteres al azar, **distinta en cada instancia** | Se genera en Railway con `${{secret(48)}}`. Si se pierde, las credenciales quedan ilegibles |
| `N8N_HOST` | `${{RAILWAY_PUBLIC_DOMAIN}}` | |
| `N8N_PROTOCOL` | `https` | |
| `N8N_PORT` y `PORT` | `5678` | `PORT` lo usa Railway para el chequeo de salud |
| `WEBHOOK_URL` | `https://${{RAILWAY_PUBLIC_DOMAIN}}/` | |
| `N8N_PROXY_HOPS` | `1` | |
| `NODE_FUNCTION_ALLOW_BUILTIN` | `crypto` | Sin esto, el nodo Code no puede verificar la firma HMAC |
| `GENERIC_TIMEZONE` y `TZ` | `America/Santiago` | |
| `EXECUTIONS_DATA_PRUNE` y `EXECUTIONS_DATA_MAX_AGE` | `true` y `336` | Guarda 14 días de ejecuciones |
| `N8N_DIAGNOSTICS_ENABLED` | `false` | Regla de la ficha |
| `N8N_RUNNERS_ENABLED` | `true` | |

### Variables de los correos (workflows `embudo-email-envios`, Spec §2.6, y `embudo-recordatorios`, Spec RF-28)

Los nodos Code de los dos workflows leen estas variables con `$env`. Ninguna va en el JSON exportado. Los dos envían
con la API transaccional de Brevo: una sola cuenta y una sola clave para todos los correos de iapro.

| Variable | Valor | Nota |
|---|---|---|
| `N8N_BLOCK_ENV_ACCESS_IN_NODE` | `false` | Sin esto, el nodo Code no puede leer `$env` |
| `APP_URL` | `https://${{<servicio de la app>.RAILWAY_PUBLIC_DOMAIN}}` | La app del mismo ambiente |
| `N8N_HMAC_SECRET` | `${{<servicio de la app>.N8N_HMAC_SECRET}}` | Referencia a la variable de la app: el mismo valor sin copiarlo |
| `BREVO_API_KEY` | La clave de API de Brevo | La crea Sergio en Brevo («SMTP y API → Claves API») y la pega aquí, solo en production |
| `EMAIL_REMITENTE` | `contacto@iapro.cl` | Recibe las respuestas de la secuencia y de los recordatorios, y los avisos de `supabase-despierto`. Debe ser un remitente verificado en Brevo |
| `EMAIL_REMITENTE_MARKETING` | `hola@correo.iapro.cl` | Remitente de la secuencia S1 y de los recordatorios de la cita. Sale del subdominio `correo.iapro.cl`, autenticado en Brevo, para no arriesgar la reputación del correo diario de iapro.cl |

Para cargar el workflow: en n8n, **Workflows → Import from File** con `n8n/workflows/pruebas/embudo-email-envios.json`, y
después **Active**. Antes tienen que existir las propiedades `iapro_email_*` en HubSpot (Spec §2.1.1): sin ellas, la
app responde 502 y no sale ningún correo.

Los recordatorios de la cita se cargan igual, con `n8n/workflows/pruebas/embudo-recordatorios.json`. Necesitan el
webhook de Calendly suscrito (README de la raíz, «Despliegue en Railway») y las mismas variables de arriba; las
propiedades `iapro_cita_*` e `iapro_recordatorio_*` ya existen en HubSpot.

### Workflow `supabase-despierto` (aviso diario para que Supabase no se pause, TBD-15)

Los proyectos gratis de Supabase se pausan tras 7 días sin consultas a la base. Este workflow llama a la app del
embudo **todos los días a las 8:00 de Chile**, y la app hace una consulta mínima a `leads` (RF-33). Si `/api/salud`
no responde `ok`, manda un correo con qué pasó (el estado HTTP), a qué hora de Chile y qué hacer, nunca con el cuerpo
de la respuesta. Solo mira el embudo. No decide nada: no tiene nodos IF, Switch, Filter ni Code. La app responde 503 en
todo lo que no es `ok` (Supabase caído o sin sus variables), el nodo de la llamada reintenta 3 veces con 5 s de
espera y, si sigue fallando, su salida de error lleva al correo.

| Nodo | Qué hace | Variable del servicio n8n |
|---|---|---|
| `Cada día a las 8:00` | Dispara el flujo, en hora de Chile (`America/Santiago`) | — |
| `embudo-iapro (app)` | `GET <APP_URL>/api/salud`; su salida de error va al correo | `APP_URL` (ya existe) |
| `Avisar por correo` | API de Brevo, de `EMAIL_REMITENTE` a `EMAIL_REMITENTE` | `BREVO_API_KEY` y `EMAIL_REMITENTE` (ya existen) |

- Va **solo en el n8n iapro · PRODUCCIÓN** (`n8n-production-8d8d4569…`): ahí `APP_URL` apunta a la app de producción
  y está la clave de Brevo. No necesita ninguna variable nueva.
- Mientras el servicio cron `supabase-despierto` del hosting siga encendido, el proyecto recibe dos llamadas al día:
  no hace daño.

Pasos del responsable, una vez y en este orden:

1. Abre el n8n **iapro** · **PRODUCCIÓN** (`n8n-production-8d8d4569.up.railway.app`; no confundir con el de VProperty
   pruebas, que también empieza con `n8n-production-`) y crea un workflow **nuevo y vacío** (**Workflows → Create
   Workflow**). Importar sobre un flujo abierto agrega los nodos en vez de reemplazarlos.
2. En ese flujo vacío: menú **⋯ → Import from File** con `n8n/workflows/pruebas/supabase-despierto.json`, y guárdalo.
3. Pulsa **Execute workflow** y revisa que `embudo-iapro (app)` quede en verde y que no salga correo.
4. Prueba el aviso antes de publicar: abre el nodo `embudo-iapro (app)`, cambia `/api/salud` por `/api/salud-prueba`
   al final de la URL (esa dirección no existe, así que la llamada falla a propósito) y pulsa **Execute workflow**.
   Tras los 3 intentos, revisa que llegue el correo «Supabase sin respuesta» a `EMAIL_REMITENTE`. Después devuelve la
   URL a `/api/salud` y guarda. Si el correo no llega, no sigas: revisa el nodo `Avisar por correo` y su ejecución.
5. Publícalo con el interruptor **Active**. Al día siguiente, en **Executions**, revisa que la de las 8:00 terminó en
   verde.
6. Recién después apaga el servicio cron `supabase-despierto` del hosting: en Railway, proyecto «embudo-iapro»,
   ambiente production, servicio `supabase-despierto` → **Settings** → **Delete Service** (o quítale el
   «Cron Schedule» si prefieres dejarlo guardado). Si lo apagas antes de publicar el flujo, el proyecto queda sin
   llamada diaria.
7. Si llega el correo de aviso: entra al panel de Supabase con la cuenta **@iapro.cl**, abre el proyecto
   `embudo-iapro` y, si aparece pausado, usa **Resume project**. Si está activo, revisa que la app tenga
   `SUPABASE_URL` y `SUPABASE_SECRET_KEY` en sus variables del hosting.

## Credenciales dentro de n8n (las crea Sergio, una vez por instancia)

- **Clave de la API de n8n** (Settings → n8n API). La de pruebas va a GitHub como `N8N_API_KEY_PRUEBAS`; la de prd,
  como `N8N_API_KEY_PRD`, solo en el environment de producción.
- **Correo:** no hay credencial en n8n. Los correos salen por la API de Brevo con `BREVO_API_KEY` (variable del
  servicio, arriba). Desde el 29-nov-2026 los recordatorios también; antes se pensaba en SMTP de Gmail.
- **`N8N_HMAC_SECRET`:** no se copia. Es una referencia a la variable de la app del mismo ambiente (tabla de arriba).

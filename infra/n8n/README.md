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

## Credenciales dentro de n8n (las crea Sergio, una vez por instancia)

- **Clave de la API de n8n** (Settings → n8n API). La de pruebas va a GitHub como `N8N_API_KEY_PRUEBAS`; la de prd,
  como `N8N_API_KEY_PRD`, solo en el environment de producción.
- **Correo:** credencial SMTP de Gmail con una **contraseña de aplicación** de la cuenta de Google Workspace
  (smtp.gmail.com, 465, SSL). Es gratis y evita crear un cliente OAuth en Google Cloud.
- **`N8N_HMAC_SECRET`:** el mismo valor en la credencial de n8n y en la variable de Railway de la app, en el mismo ambiente.

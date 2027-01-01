# Tus pasos para lanzar el Peldaño 1

Son 5 pasos y se hacen en una sola sentada de unos 40 minutos. Todo lo demás lo hace el equipo.

Regla de seguridad: el token de HubSpot y la clave secreta de Supabase van **directo a Railway**. No los pegues en el chat ni en ningún archivo.

---

## Paso 1. Autorizar los conectores ✅ Hecho el 25/11/2026

- Meta: Pixel **iapro-embudo** (ID `1647056123539279`) creado en el negocio `iapro.cl` y ya cargado en la app.
- HubSpot: las 12 propiedades creadas en el grupo "Información del contacto", con nombres que empiezan por "Embudo iapro:".

---

## Paso 2. Railway y el token de HubSpot (15 min)

### 2a. Crear el token en HubSpot

> **Dónde está hoy (comprobado el 30-dic-2026).** HubSpot migró esta pantalla: en el portal `52065410`, **«Aplicaciones privadas» ya no existe** («Las aplicaciones anteriores no están disponibles en esta cuenta»). Lo que antes era una *app privada* ahora es una **clave de servicio**, y la de este proyecto **ya está creada**: `Embudo iapro`, en `https://app.hubspot.com/service-keys/52065410`. Los pasos 1 a 5 son para **crear una nueva**; para revisar la que existe, entra a esa dirección y ábrela.

1. Entra a HubSpot → menú **Desarrollo** (si no lo ves, abre `https://app.hubspot.com/developer-overview/52065410`).
2. En el menú de la izquierda: **Claves → Claves de servicio**.
3. **Crear clave de servicio**, arriba a la derecha. Nombre: `Embudo iapro`.
4. En los **Permisos** marca `crm.objects.contacts.read`, `crm.objects.contacts.write`, `crm.objects.deals.read`, `crm.objects.deals.write` y `crm.schemas.contacts.read`. Nada más. (La clave que ya existe tiene además `crm.schemas.deals.read`, que HubSpot suma solo al marcar los de negocios.)
   - Los dos de `deals` (negocios) son los que dejan a la app crear y mover el negocio de cada lead en el pipeline «Escritura en un clic» (Spec RF-51 y RF-52). Sin ellos, los contactos llegan igual, pero la pasada horaria de etapas falla con 502 (pasó el 22-dic-2026, issue #117).
   - `crm.schemas.contacts.read` solo lee la lista de propiedades de contactos: sirve para que `GET /api/salud` diga si falta alguna de las `iapro_*` (Spec RF-94). No deja crear ni cambiar nada. Sin él, los leads llegan igual y la salud dice `no_verificable` en `crm_propiedades`.
   - **Paso de Sergio (clave que ya existe):** en `https://app.hubspot.com/service-keys/52065410` → abre `Embudo iapro` → **Editar** → marca `crm.schemas.contacts.read` → **Guardar**.
5. Crea la clave y luego **Mostrar**. Déjala copiada; la pegas en el paso 2c. El valor se ve una sola vez.

Para **agregarle un permiso a la clave que ya existe**: se abre la clave, **Editar**, se marca el permiso y se guarda. El valor de la clave se cambia con **Rotar**, que es un botón aparte, así que editar permisos no debería obligar a pegar nada nuevo en Railway — pero eso **no está comprobado**: si al guardar HubSpot muestra un valor distinto, hay que pegarlo en Railway y anotarlo acá.

### 2b. Crear el proyecto en Railway

1. Entra a [railway.com](https://railway.com) e inicia sesión con tu cuenta de GitHub.
2. Activa el plan **Hobby** (US$5 al mes) en **Account → Billing**.
3. **New Project → Deploy from GitHub repo**. Si no aparece el repo, haz clic en **Configure GitHub App** y da acceso a la cuenta `smorales-ia`, al repo `sitio_embudo_venta` (el repo se transfirió ahí el 25-nov-2026 para que lo trabaje la fábrica; los ambientes dev y producción están en [docs/brain/puesta-en-marcha.md](../brain/puesta-en-marcha.md)).
4. Elige `smorales-ia/sitio_embudo_venta`, rama `main`.

### 2c. Pegar el token

1. En el servicio recién creado: pestaña **Variables → New Variable**.
2. Nombre: `HUBSPOT_TOKEN`. Valor: el token del paso 2a.
3. **Add** y luego **Deploy** si Railway lo pide.

### 2d. Generar el enlace público

1. Pestaña **Settings → Networking → Generate Domain**.
2. Copia el dominio que te da (termina en `.up.railway.app`) y pégalo en el chat. Ese enlace no es secreto.

---

## Paso 3. Calendly (5 min)

1. Abre el evento **Diagnóstico Gratuito iapro**.
2. **Duración:** 30 minutos.
3. **Ubicación:** Google Meet (o Zoom), para que la invitación lleve el enlace de la videollamada.
4. **Preguntas del invitado:** deja solo nombre y email. Las demás ya las hace la landing.
5. **Disponibilidad:** los bloques en que de verdad puedes atender. Recomendado: margen de 15 min entre reuniones y aviso mínimo de 4 horas.
6. Copia el enlace del evento (por ejemplo `https://calendly.com/tu-usuario/diagnostico`) y pégalo en el chat.

---

## Paso 4. Datos legales (2 min)

Pega en el chat estos cuatro datos. Van en la política de privacidad, como exige la ley 21.719:

- Razón social
- RUT de la empresa
- Domicilio
- Correo para solicitudes de datos personales (recomendado: uno genérico, como `privacidad@`)

---

## Paso 5. Supabase, la fuente principal de los leads (10 min)

Decidido el 28-nov-2026. El código ya está listo: guarda cada lead primero en Supabase y después en HubSpot. Mientras no hagas este paso, todo sigue funcionando igual que hoy: los leads llegan a HubSpot y Supabase se salta. 🔴 marca lo único que pegas tú.

### 5a. Crear el proyecto (lo haces tú: es tu cuenta)

1. Entra a [supabase.com/dashboard](https://supabase.com/dashboard) → **Continue with GitHub** (cuenta `smorales-ia`).
2. Si te pide una organización: nombre `iapro`, tipo **Company**, plan **Free**.
3. **New project:** nombre `embudo-iapro` · región **South America (São Paulo)** · en **Database Password**, clic en **Generate a password** (no la necesitas para el embudo; si quieres, guárdala en tu gestor de contraseñas) → **Create new project**. Tarda unos 2 minutos.
4. Avísanos en el chat. El equipo crea las tablas desde el navegador de Claude (abre **SQL Editor**, pega `supabase/migrations/20261128200000_leads.sql` y lo corre). Si prefieres hacerlo tú: **SQL Editor → New query**, pega el archivo completo → **Run**.

### 5b. Pegar las dos variables en Railway (production)

En Railway → proyecto **embudo-iapro** → servicio del sitio → ambiente **production** → **Variables → New Variable**:

| Nombre (lo escribe el equipo si estás en el navegador de Claude) | 🔴 Valor que pegas tú | Dónde lo copias en Supabase |
|---|---|---|
| `SUPABASE_URL` | 🔴 La **Project URL** (termina en `.supabase.co`) | **Project Settings → Data API → Project URL** |
| `SUPABASE_SECRET_KEY` | 🔴 La clave secreta (empieza por `sb_secret_`) | **Project Settings → API Keys → Secret keys → default → copiar** |

Después **Deploy** si Railway lo pide. Nunca pegues la clave secreta en el chat ni en un archivo, y **no** la cargues en el ambiente dev.

### 5c. Comprobar (lo hace el equipo)

- `https://sitioembudoventa-production.up.railway.app/api/salud` responde `{"ok":true,"supabase":"ok"}`.
- Un lead de prueba responde `guardadoEnSupabase: true` y `guardadoEnHubSpot: true`, y aparece en la tabla `leads` (**Table Editor**).

---

## Para el enlace de la bio: sacar el dominio de HostGator

Es lo que permite que la bio muestre **`iapro.cl/ig`** en vez del dominio largo de Railway. Hoy el DNS de `iapro.cl` está en HostGator y esa cuenta está suspendida, así que no se puede agregar ahí.

**Tu correo no se toca:** los correos `@iapro.cl` están en Google Workspace (registros MX de Google). Cloudflare copia esos registros solo; antes del paso 3 el equipo revisa que estén los MX y los TXT de Google.

1. Crea una cuenta gratis en [cloudflare.com](https://dash.cloudflare.com) → **Add a domain** → `iapro.cl` → plan **Free**.
2. Cloudflare te da dos servidores de nombres (por ejemplo `ana.ns.cloudflare.com`). Avísanos aquí para revisar los registros de correo antes de seguir.
3. Entra a [nic.cl](https://www.nic.cl) con tu cuenta, abre el dominio `iapro.cl` → **Modificar servidores de nombre** y reemplaza `ns10.hostgator.cl` y `ns11.hostgator.cl` por los de Cloudflare.
4. Avísanos. El equipo agrega `iapro.cl` como dominio propio en Railway (production) y te deja listos los registros en Cloudflare para que apunte a la app. Desde ese momento el enlace de la bio es `https://iapro.cl/ig`.

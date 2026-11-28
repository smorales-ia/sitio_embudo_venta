# Tus pasos para lanzar el Peldaño 1

Son 4 pasos y se hacen en una sola sentada de unos 30 minutos. Todo lo demás lo hace el equipo.

Regla de seguridad: el token de HubSpot va **directo de HubSpot a Railway**. No lo pegues en el chat ni en ningún archivo.

---

## Paso 1. Autorizar los conectores ✅ Hecho el 25/11/2026

- Meta: Pixel **iapro-embudo** (ID `1647056123539279`) creado en el negocio `iapro.cl` y ya cargado en la app.
- HubSpot: las 12 propiedades creadas en el grupo "Información del contacto", con nombres que empiezan por "Embudo iapro:".

---

## Paso 2. Railway y el token de HubSpot (15 min)

### 2a. Crear el token en HubSpot

1. Entra a HubSpot → ícono de engranaje (Configuración).
2. En el menú izquierdo: **Integraciones → Aplicaciones privadas**. En cuentas nuevas puede aparecer como **Desarrollo → Apps heredadas → Crear app heredada → Privada**.
3. Nombre: `Embudo iapro`.
4. Pestaña **Alcances**: marca `crm.objects.contacts.read` y `crm.objects.contacts.write`. Nada más.
5. **Crear app** y luego **Mostrar token**. Déjalo copiado; lo pegas en el paso 2c.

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

## Para el enlace de la bio: sacar el dominio de HostGator

Es lo que permite que la bio muestre **`iapro.cl/ig`** en vez del dominio largo de Railway. Hoy el DNS de `iapro.cl` está en HostGator y esa cuenta está suspendida, así que no se puede agregar ahí.

**Tu correo no se toca:** los correos `@iapro.cl` están en Google Workspace (registros MX de Google). Cloudflare copia esos registros solo; antes del paso 3 el equipo revisa que estén los MX y los TXT de Google.

1. Crea una cuenta gratis en [cloudflare.com](https://dash.cloudflare.com) → **Add a domain** → `iapro.cl` → plan **Free**.
2. Cloudflare te da dos servidores de nombres (por ejemplo `ana.ns.cloudflare.com`). Avísanos aquí para revisar los registros de correo antes de seguir.
3. Entra a [nic.cl](https://www.nic.cl) con tu cuenta, abre el dominio `iapro.cl` → **Modificar servidores de nombre** y reemplaza `ns10.hostgator.cl` y `ns11.hostgator.cl` por los de Cloudflare.
4. Avísanos. El equipo agrega `iapro.cl` como dominio propio en Railway (production) y te deja listos los registros en Cloudflare para que apunte a la app. Desde ese momento el enlace de la bio es `https://iapro.cl/ig`.

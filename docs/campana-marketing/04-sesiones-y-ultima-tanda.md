# Campaña de email marketing · Sesiones del navegador y última tanda

> **Qué es:** lo único que Sergio tiene que preparar, y cómo se abre la última tanda, la que se corre en su PC.
> **Antes de leer:** las tres tandas de construcción ([02-plan-construccion-tandas.md](02-plan-construccion-tandas.md))
> no necesitan ninguna sesión abierta: las corre la fábrica sola en la nube.

---

## 1. Sesiones que Sergio deja abiertas en el navegador de Claude, antes de la última tanda

Son **cuatro**, y dos de ellas solo para mirar. Todo lo que el pedido original pedía crear (cuenta de Brevo, clave de
API, registros DNS, remitente verificado) ya está hecho desde diciembre de 2026.

| Sesión | Para qué la usa la sesión | Qué no podrá hacer sin ella |
|---|---|---|
| **Supabase** (`supabase.com/dashboard`, cuenta @iapro.cl, proyecto `embudo-iapro`) | Aplicar la migración `20261230120000_campana_segmentos.sql` en producción y comprobar que el estado de S1 quedó copiado en `leads.correo_*` | Nada de la campaña funciona: los correos no salen y el estado de S1 queda donde estaba |
| **n8n de iapro, PRODUCCIÓN** (`n8n-production-8d8d4569.up.railway.app`) ⚠️ no confundir con el de VProperty, que también empieza con `n8n-production-` | Comprobar que `embudo-salidas` está activo y, cuando la pasada nueva responda bien, **despublicar** `embudo-email-envios` (el motor viejo de S1) | El motor viejo queda publicado llamando a rutas que ya no existen: no manda nada, pero deja errores en el registro |
| **Hosting de la app** (panel de Railway, proyecto `embudo-iapro`, servicio `production`) | Comprobar que `EMAIL_AVISOS_DUENO` tiene el correo de Sergio y redeployar después del merge | El aviso de asistencia no llega a nadie y S2 nunca sabe si la persona asistió |
| **Brevo** (`app.brevo.com`, cuenta de iapro) | Solo mirar: que el remitente `hola@correo.iapro.cl` siga «Verificado» y el dominio «Autentificado», y que el webhook de eventos siga apuntando a `https://iapro.cl/api/email/brevo` | Si algo caducó, los correos caen en spam o los clics no se registran |

**No hacen falta:** HubSpot (no se crea ninguna propiedad), Cloudflare (no hay DNS nuevo), Meta, Calendly ni v0.

Lo que la sesión le pedirá **en rojo** durante la tanda (lo único que no puede hacer con su identidad): pegar la
migración en el editor SQL de Supabase y apretar «Run», y confirmar uno por uno los casos reales de S3 y del boletín
(«real» o «no»). Nada más.

---

## 2. La última tanda: qué hace

Se abre **una sesión de Claude Code en el PC de Sergio**, no en la nube, porque toca servicios reales. La sesión hace
todo sola y solo se detiene en lo que está marcado en rojo arriba.

| # | Paso | Quién |
|---|---|---|
| 1 | Comprobar que las tandas A, B y C están en `main` y que el gate quedó en verde | La sesión |
| 2 | Dejar la migración lista y marcada, y pegarla en el editor SQL de Supabase | 🔴 Sergio pega y aprieta «Run»; la sesión le dice dónde |
| 3 | Comprobar en Supabase que cada lead que estaba en S1 quedó con su `correo_paso` y su `correo_estado` correctos, y que nadie volvió al paso 0 | La sesión |
| 4 | Esperar una pasada de `embudo-salidas` (10 minutos) y revisar en los registros del sitio que la cola se vacía y que `/api/email/brevo` responde 200 | La sesión |
| 5 | Despublicar `embudo-email-envios` en el n8n de iapro · **PRODUCCIÓN** | La sesión, con el OK de Sergio en el chat |
| 6 | Confirmar los casos de S3 y del boletín, uno por uno | 🔴 Sergio responde «real» o «no» |
| 7 | Prueba de punta a punta con un lead de prueba: marcar la casilla de marketing, calificar, no agendar, y ver que llega `s1-e1`; agendar y ver que pasa a S2 y no llega nada antes de la cita; marcar asistencia con el clic y ver que llega `s2-e1` | La sesión |
| 8 | Dejar el resultado en `docs/campana-marketing/01-diseno-construccion.md` §9 y en `docs/brain/infra-y-cuentas.md` §4.1, y abrir el PR | La sesión |

**Desde ahí, para siempre:** después de cada reunión le llega un correo con dos botones. Un clic, y la campaña sigue
sola.

---

## 3. Prompt para abrir esa sesión

Para pegar en una sesión nueva de Claude Code en el PC, con esta carpeta abierta:

```
Corre la última tanda de la campaña de email marketing: docs/campana-marketing/04-sesiones-y-ultima-tanda.md §2,
de punta a punta y sin preguntarme nada que esté resuelto en docs/campana-marketing/01-diseno-construccion.md.
Tengo abiertas las sesiones de §1. Márcame en rojo, con la ruta y el botón exacto, solo lo que tengo que pegar yo.
No mergees ningún PR ni subas nada a dev o main sin mi OK en el chat.
```

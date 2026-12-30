# Réplica autónoma · Sesiones del navegador y última tanda

> **Qué es:** lo único que Sergio tiene que preparar, y cómo se abre la última tanda, la que se corre en su PC.
> **Antes de leer:** las seis tandas de construcción ([02-plan-construccion-tandas.md](02-plan-construccion-tandas.md))
> **no necesitan ninguna sesión abierta ni ninguna cuenta**: las corre la fábrica sola en la nube, con `fetch`, reloj y
> navegador simulados. Todo lo que hay que crear está acá, junto, al final.

---

## 1. Sesiones que Sergio deja abiertas en el navegador de Claude, antes de la última tanda

Son **cuatro**, y dos de ellas solo para mirar.

| Sesión | Dónde | Para qué la usa la sesión | Qué no podrá hacer sin ella |
|---|---|---|---|
| **Supabase** | `supabase.com/dashboard`, cuenta **@iapro.cl** (no la de Gmail), organización `iapro-embudo` | Crear el proyecto `embudo-iapro-pruebas`, aplicar las migraciones, desplegar la función de borde `hubspot-espejo`, crear el bucket `replica` y dejar la fila centinela y el lead de ejemplo | Nada de la réplica funciona: el runner no tiene qué releer y el espejo no existe (TBD-22) |
| **Hosting de la app** | Panel del hosting, proyecto `embudo-iapro`, ambiente **`dev`** | Crear el servicio `replica` desde la rama `dev` con `replica/Dockerfile`, dejar su cron horario y su tope de 20 minutos, y pegar las variables de `dev` en los dos servicios (sitio y `replica`) | El runner no corre y `dev` sigue sin guardar nada (TBD-23) |
| **n8n de iapro · PRODUCCIÓN** ⚠️ `n8n-production-**8d8d4569**.up.railway.app` — no confundir con el de VProperty, que también empieza con `n8n-production-` y termina en **6852f3** | Railway, proyecto `embudo-iapro` · `production`, servicio `n8n` | **Solo mirar y crear una clave:** generar la clave de API de **solo lectura** para el verificador (TBD-25) y comprobar que `embudo-salidas` y `embudo-recordatorios` siguen publicados | Los pasos del inventario que miran los flujos quedan `no_verificable` (no se cae nada; se ve menos) |
| **Calendly** | `calendly.com`, cuenta de iapro | **Solo mirar:** que después del despliegue aparezca la suscripción del webhook hacia `/api/calendly` creada sola por RF-95, y que el evento del Diagnóstico siga en 30 minutos con videollamada | No se puede confirmar que H-05 quedó automatizado |

**No hacen falta:** HubSpot (no se crea ninguna propiedad ni se toca el portal), Brevo (el runner no entrega correos,
decisión D5), Cloudflare (no hay DNS nuevo), Meta, v0 ni ninguna cuenta nueva de pago.

**Lo único que no se puede hacer sin Sergio** —y que la sesión le va a marcar en rojo, con la ruta y el botón exacto—
son cinco cosas:

| 🔴 | Qué pega o aprieta | Dónde |
|---|---|---|
| 1 | Crear el proyecto `embudo-iapro-pruebas` (nombre, región São Paulo, plan gratis) y **guardar su contraseña de base de datos** | Panel de Supabase, organización `iapro-embudo` |
| 2 | Pegar `SUPABASE_URL` y `SUPABASE_SECRET_KEY` del proyecto nuevo en el ambiente `dev`, en los **dos** servicios | Panel del hosting → `dev` → Variables |
| 3 | Pegar las migraciones en el editor SQL y apretar «Run» | Panel de Supabase → SQL Editor del proyecto de pruebas |
| 4 | Generar y pegar `N8N_HMAC_SECRET` y `CALENDLY_WEBHOOK_SECRET` **de `dev`** (valores nuevos, distintos de los de producción) en los dos servicios de `dev` | Panel del hosting → `dev` → Variables |
| 5 | Crear la clave de API de **solo lectura** del n8n de producción y pegarla como `N8N_API_KEY_LECTURA` en el servicio `replica` | n8n de iapro · PRODUCCIÓN → Settings → API |

Ningún valor de esos pasa por el chat ni queda en el repo: Sergio los pega directo en el panel (RN-32, innegociable 2).

---

## 2. La última tanda: qué hace

Se abre **una sesión de Claude Code en el PC de Sergio**, no en la nube, porque toca servicios reales. La sesión hace
todo sola y solo se detiene en lo que está marcado en rojo arriba.

| # | Paso | Quién |
|---|---|---|
| 1 | Comprobar que las tandas A a F están en `main` y que el gate quedó en verde | La sesión |
| 2 | Crear el proyecto `embudo-iapro-pruebas` en la organización `iapro-embudo`, región São Paulo, plan gratis | 🔴 Sergio aprieta; la sesión le dice el nombre, la región y dónde |
| 3 | Dejar las migraciones listas y marcadas (las de `supabase/migrations/`, en orden, más las tablas de la réplica) y pegarlas en el editor SQL | 🔴 Sergio pega y aprieta «Run»; la sesión le dice dónde |
| 4 | Desplegar la función de borde `hubspot-espejo` y crear el bucket `replica` | La sesión, en el panel |
| 5 | Dejar la fila centinela y el lead de ejemplo en `leads`, que nunca se borran | La sesión |
| 6 | Pegar `SUPABASE_URL` y `SUPABASE_SECRET_KEY` en el ambiente `dev`, servicio del sitio y servicio `replica` | 🔴 Sergio pega; la sesión le dice el nombre exacto de cada variable |
| 7 | Generar y pegar `N8N_HMAC_SECRET` y `CALENDLY_WEBHOOK_SECRET` de `dev`, y `CRM_PROVEEDOR=espejo` con `CRM_ESPEJO_URL` | 🔴 Sergio pega los dos secretos; la sesión pone los dos valores que no son secretos |
| 8 | Crear el servicio `replica` en `dev` desde la rama `dev`, con `replica/Dockerfile`, cron horario y tope de 20 minutos | La sesión, en el panel del hosting |
| 9 | Redesplegar el servicio del sitio de `dev` y comprobar que `GET /api/salud` de `dev` responde `supabase: ok`, con su `commit` y su objeto `configuracion` | La sesión |
| 10 | Crear la clave de solo lectura del n8n de producción y pegarla como `N8N_API_KEY_LECTURA` | 🔴 Sergio |
| 11 | Lanzar a mano la primera corrida completa del caso vigente y leer su resumen | La sesión |
| 12 | Revisar los hallazgos de esa primera corrida: lo que sea dato de la ficha se corrige en el kit; lo demás queda en el primer pedido | La sesión |
| 13 | Comprobar en Calendly que la suscripción del webhook la creó sola la app al arrancar (RF-95) y marcar H-05 como automatizado | La sesión; Sergio solo mira |
| 14 | Dejar el primer pedido listo en GitHub, sin etiqueta | La sesión |
| 15 | Poner la etiqueta `fabrica` a ese primer pedido | 🔴 Sergio, un clic |
| 16 | Anotar lo que quedó en `docs/brain/infra-y-cuentas.md` (§3 y §4), en `docs/brain/migraciones-aplicadas.md` (RO-02) y en el registro de decisiones, y abrir el PR | La sesión |

**Desde ahí, para siempre:** cada vez que `dev` publique algo que no se probó, una hora después hay una corrida
completa con su comparación; todos los días hay una fila por cada paso humano; y a Sergio le llega, cuando hay algo que
arreglar, un pedido listo al que solo le pone la etiqueta.

---

## 3. Prompt para abrir esa sesión

Para pegar en una sesión nueva de Claude Code en el PC, con este repositorio abierto:

```
Corre la última tanda de la réplica autónoma: docs/replica-autonoma/04-sesiones-y-ultima-tanda.md §2, de punta a
punta y sin preguntarme nada que esté resuelto en docs/replica-autonoma/01-diseno-construccion.md.
Tengo abiertas las sesiones de §1. Márcame en rojo, con la ruta y el botón exacto, solo lo que tengo que pegar yo,
y no me muestres ningún valor de secreto en el chat.
No mergees ningún PR ni subas nada a dev o main sin mi OK en el chat.
```

---

## 4. Qué pasa si algo no se puede

| Si no se puede… | Qué queda igual | Qué se pierde |
|---|---|---|
| Crear el Supabase de pruebas (el plan gratis solo deja dos proyectos activos por organización) | Todo lo construido sigue pasando el gate con la vía por fixture | La corrida real sobre `dev`: la réplica queda en modo fixture hasta que haya base |
| Crear el servicio `replica` | El runner se puede lanzar a mano desde el PC contra `dev` | La corrida automática y la verificación diaria |
| Crear la clave de solo lectura del n8n | Todo lo demás del inventario | Los pasos que miran los flujos quedan `no_verificable` |
| Pegar los secretos de `dev` | El recorrido por pantalla hasta la agenda | Las tres acciones fuera de pantalla: cita, recordatorios y cola |

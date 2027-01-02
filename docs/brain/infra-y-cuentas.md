# Infraestructura y cuentas de Embudo iapro

> Dónde vive cada pieza del embudo, con sus identificadores públicos. **Aquí no va ningún secreto**: solo nombres, IDs
> y rutas. Los tokens viven en las variables del hosting y los pega Sergio.
> Lo que está fechado se comprobó ese día: si pasó tiempo, verifícalo antes de confiar.

## 1. Regla al nombrar una plataforma

Cada vez que se nombre un n8n, un Supabase, un hosting o un GitHub (en un resumen, en un botón, en una pregunta o en
una lista de pasos), se dicen siempre **de quién es** y **qué ambiente es**, con su dirección:
«n8n **iapro** · **PRODUCCIÓN** (`n8n-production-8d8d4569…`)». Nunca «el n8n» a secas.

Se identifica por la **dirección**, nunca por la palabra «production» del nombre ni por el ambiente del hosting. Si la
dirección no está en la tabla de §4, no se sabe de quién es: no se toca.

## 2. Dominio y DNS · `iapro.cl`

| Qué | Dónde |
|---|---|
| Registrador | **GoDaddy** (vía Key-Systems, por eso NIC Chile no lo muestra). Renovación: 28-jul-2027 |
| DNS | **Cloudflare**, solo DNS (nube gris), plan Free. NS `kami.ns.cloudflare.com` y `terry.ns.cloudflare.com`. Sin DNSSEC |
| Cuenta de Cloudflare | `sergio.morales@iapro.cl` · account `708a1c8c52abf86ba2dfb9d55130a6f3` · zona `iapro.cl` `a4a1af936ac730d6f3659cf372113f4c` |
| Correo | Google: 5 MX, SPF `include:_spf.google.com`, verificación y DKIM `google._domainkey`. **No se tocan**: de ahí depende el correo de iapro |
| Apuntar al hosting | CNAME `@` → `wdf0bgbh.up.railway.app` (Cloudflare lo aplana) y CNAME `www` → `9tszbzvb.up.railway.app`, más los TXT `_railway-verify` |
| Certificado | Emitido el 4-dic-2026 (`CN=iapro.cl`), válido hasta el 4-mar-2027 |

Historia (4-dic-2026): el sitio vivía en un WordPress de HostGator que quedó suspendido por no pago, con archivos
comprometidos y sin respaldo posible. Se rehízo en el hosting actual y el DNS pasó a Cloudflare; no quedó copia del
WordPress. Si el certificado de un dominio nuevo falla, suele bastar «Try Again» en Settings → Networking del hosting
(le pasó a `iapro.cl` por haberlo pedido mientras el DNS todavía estaba en HostGator).

## 3. Hosting y Supabase

| Qué | Dónde |
|---|---|
| Proyecto del hosting | `embudo-iapro` (`77f79c27-4108-4c66-867b-ad33d64bf168`), en la cuenta de la fábrica |
| `production` | Desde `main` → https://sitioembudoventa-production.up.railway.app y `iapro.cl` (puerto 8080) |
| `dev` | Desde `dev` → https://sitioembudoventa-dev.up.railway.app. **No tiene las variables de Supabase** (16-dic-2026): su `GET /api/salud` responde `"supabase":"sin_configurar"` con estado 503 (desde la tarea #119; antes, 200) y, desde la tanda #161, el cuerpo trae además `commit` (RF-92) y `configuracion` (RF-94) (verificado 2027-01-01 · código en `dev`: `src/lib/supabase.ts:235` y `src/lib/salud.ts`), así que en `dev` el lead se va solo a HubSpot y el embudo no se puede probar de punta a punta. Se arregla pegando `SUPABASE_URL` y `SUPABASE_SECRET_KEY` en el servicio `dev` |
| Supabase del embudo | Cuenta con el correo **@iapro.cl** (no la de Gmail: esa es del trading y está en el tope de 2 proyectos gratis) → organización `iapro-embudo` → proyecto `embudo-iapro`, región sa-east-1 (São Paulo) |
| Tabla y migración | `leads`, en [supabase/migrations/20261128200000_leads.sql](../../supabase/migrations/20261128200000_leads.sql). RLS activo y sin políticas: solo el servidor escribe |
| Que no se pause | El plan gratis se pausa a los 7 días sin uso; el flujo `supabase-despierto` del n8n **iapro** · **PRODUCCIÓN** llama a `GET /api/salud` todos los días a las 8:00 de Chile y manda un correo a `EMAIL_REMITENTE` si no responde `ok` (§4.1). Hasta que Sergio lo publique, la llamada la sigue haciendo el servicio cron `supabase-despierto` del hosting (21:00 de Chile), que se apaga recién después |

**Si se pausa** (pasó el 15-dic-2026): su dirección deja de resolver en DNS y `GET /api/salud` de production devuelve
`{"ok":false,"supabase":"error"}`, aunque la app y sus variables estén bien. Mientras tanto el lead igual se guarda en
HubSpot y la fila completa queda en los registros del hosting (evento `lead_supabase_fallido`), así que no se pierde
nada. Se arregla en el panel de Supabase con **«Resume project»**: los datos quedan intactos, la dirección y la clave
no cambian, y a los ~4 minutos `/api/salud` vuelve a `{"ok":true,"supabase":"ok"}`. Entrar con la cuenta @iapro.cl.
Un ping no despierta un proyecto ya pausado: solo evita que se pause. Si se vuelve a pausar, revisa antes que nada
que el flujo `supabase-despierto` esté publicado y que sus ejecuciones diarias terminen en verde.

**El cron no alcanzó.** Se pausó tres veces en una semana (15, 21 y 22-dic-2026) con el servicio cron
`supabase-despierto` del hosting corriendo todos los días: desde el 8-dic-2026 sus llamadas devolvían
`curl: (22) … error: 503` sin que nadie se enterara. Lo que quedó pendiente el 15-dic-2026 está cerrado en el repo
(tarea #119): el ping pasa al n8n **iapro** · **PRODUCCIÓN** con el flujo
[n8n/workflows/pruebas/supabase-despierto.json](../../n8n/workflows/pruebas/supabase-despierto.json), que manda un
correo cuando `/api/salud` no responde `ok` (la app responde 503 en todo lo que no es `ok`, también sin
configuración). Falta que Sergio lo publique y después apague el cron (pasos en
[infra/n8n/README.md](../../infra/n8n/README.md)). Importa porque `/escritura` ya está publicada: un lead que llegue
con Supabase caído no se guarda en la fuente principal.

## 4. n8n

Visto el 30-nov-2026 en la cuenta `smorales-ia`.

| n8n | Ambiente real | Dirección | Proyecto | ¿Se toca desde el embudo? |
|---|---|---|---|---|
| **iapro** | **PRODUCCIÓN** | `n8n-production-8d8d4569.up.railway.app` | `embudo-iapro` · `production` (servicio `n8n`, SQLite con disco) | Sí |
| **iapro** | **PRUEBAS** | no existe todavía | `embudo-iapro` · `dev` (ahí solo está el sitio) | — |
| **VProperty** (otro cliente) | **PRODUCCIÓN** | `n8n.valueproperty.cl` | `n8n-prd` | Nunca |
| **VProperty** (otro cliente) | **PRUEBAS** | `n8n-production-6852f3.up.railway.app` ⚠️ | `n8n-pruebas` (su ambiente se llama `production`) | Nunca |

- ⚠️ La trampa: las dos direcciones empiezan con `n8n-production-`. La de iapro termina en **8d8d4569**; la de
  VProperty pruebas, en **6852f3**.
- `wholesome-growth` no tiene n8n: es la app if-ejecutiva, de otro proyecto.
- Cómo se arma el n8n de iapro: [infra/n8n/README.md](../../infra/n8n/README.md). Qué puede y qué no puede hacer n8n:
  skill `plataforma-automatizacion`.

### 4.1 Qué está publicado en el n8n de iapro · PRODUCCIÓN (22-dic-2026)

| Flujo | Qué hace | Estado |
|---|---|---|
| `embudo-recordatorios` | Recordatorios de la cita (Spec §2.4) | Publicado |
| `embudo-email-envios` | Envíos de la secuencia de correo (Spec §2.6) | Publicado |
| `embudo-salidas` | Vacía la cola de salida cada 10 min (RF-44) | Publicado el 22-dic-2026 |
| `embudo-crm-etapas` | Dispara la pasada de etapas del CRM cada hora (RF-52) | Publicado el 22-dic-2026, **pero la pasada falla con 502** |
| `ig-comentarios-prueba` | Spike de §5 | Sin publicar |
| `supabase-despierto` | Llama a `GET /api/salud` todos los días a las 8:00 de Chile y avisa por correo si no responde `ok` (§3) | Sin publicar: lo importa y lo publica Sergio; después apaga el servicio cron del hosting |

`embudo-salidas` existía en el repo desde el PR #66 y **nunca se había subido**: hasta el 22-dic-2026 nada vaciaba la
cola de salida. Las variables del
servicio ya están puestas: `APP_URL` = `https://iapro.cl` y `N8N_HMAC_SECRET` existe (el valor, solo ahí).

**Dos trampas del editor de n8n, comprobadas el 22-dic-2026:** importar un archivo **agrega** los nodos al flujo que
esté abierto en vez de reemplazarlos, así que se importa siempre sobre un flujo nuevo y vacío; y «Execute step» guarda
los cambios del nodo, así que una prueba escrita en el editor queda persistida aunque se recargue la página.

## 5. Meta · comentario de Instagram → DM (RF-59)

Spike del 5-dic-2026, hecho en el n8n **iapro** · **PRODUCCIÓN**: un comentario con la palabra clave recibió respuesta
pública y el DM con el enlace a `/empezar`. El workflow quedó despublicado después de la prueba.

| Qué | ID |
|---|---|
| App de Meta «iapro comentarios» | `3546548535516322` (publicada, login con Facebook legacy, sin portfolio) |
| Página de Facebook | `797784636755918` |
| Cuenta de Instagram business | `17841471757652361` |

Trampas comprobadas: `me/accounts` vuelve vacío (hay que consultar la página directo); el primer DM con una URL nueva
puede dar 500 hasta que esa URL pasa por el Sharing Debugger de Meta; no hizo falta Advanced Access para mandarle el DM
a una cuenta sin rol en la app (le llega como solicitud de mensaje).

Para llevarlo a producción faltan: token de larga duración con su renovación, verificar `X-Hub-Signature-256`,
`og:image` en `/empezar` y pasar por el Sharing Debugger cada URL nueva que vaya en un DM.

## 6. Segunda oferta · «Escritura en un clic»

El embudo vende además el SaaS jurídico de `smorales-ia/SASS` como oferta `escritura`. Todo el diseño, los textos
literales y el plan de 5 tandas están en el repo: [docs/embudo-escritura/01-diseno-construccion.md](../embudo-escritura/01-diseno-construccion.md)
y [docs/embudo-escritura/02-plan-construccion-tandas.md](../embudo-escritura/02-plan-construccion-tandas.md); los
requisitos, en la §6 de la Spec.

**El pipeline del CRM (22-dic-2026).** El plan gratis de HubSpot (portal `52065410`, zona horaria `America/Santiago`)
**incluye un solo pipeline por tipo de objeto**: crear uno nuevo falla con `LIMIT_EXCEEDED`. Por eso se reusó el de
negocios por defecto — se renombró `Sales Pipeline` → **`Escritura en un clic`** (el `pipelineId` sigue siendo
`default`) y se reemplazaron sus 7 etapas de fábrica por las 6 que la app busca **por etiqueta literal**
(`ETIQUETA_ETAPA` en [src/lib/proveedores/crm.ts](../../src/lib/proveedores/crm.ts)): Lead, Demo agendada, Demo hecha,
Prueba, Cliente y Perdido. `calificado` no es etapa del pipeline. No se perdió nada: el portal no tenía ningún negocio.
Un nombre distinto rompe el movimiento de etapas sin que ninguna prueba lo avise. Si alguna vez hace falta un segundo
pipeline (por ejemplo para el Diagnóstico), hay que subir a Starter; y no se crean propiedades nuevas, que el plan
gratis va en 9 de 10 usadas.

**La clave del CRM (comprobado el 30-dic-2026).** El `HUBSPOT_TOKEN` de la app **ya no vive donde dice la pantalla vieja**: HubSpot migró las *aplicaciones privadas* a **claves de servicio** y en este portal «Aplicaciones anteriores» responde «no están disponibles en esta cuenta». La clave es `Embudo iapro` (`https://app.hubspot.com/service-keys/52065410`, id `63842655`) y tiene **cinco** permisos: `crm.objects.contacts.read`, `crm.objects.contacts.write`, `crm.objects.deals.read`, `crm.objects.deals.write` y `crm.schemas.deals.read`. Los de negocios **ya están desde el 22-dic-2026**, el mismo día del 502 de la tarea #117: la causa de ese incidente está cerrada y no hay que volver a marcarla como pendiente (RO-05). HubSpot avisa en esa misma pantalla que la clave llamó a **versiones de la API que dejan de estar disponibles después de septiembre de 2027**: hay tiempo, pero queda anotado. El valor de la clave no se mira desde una sesión; los pasos, en [../guias/tus-pasos.md](../guias/tus-pasos.md) §2a.

Decisiones ya tomadas: el cerebro es Supabase, n8n solo transporta, ManyChat queda
descartado (RF-59 usa la API de Meta), un solo pipeline de HubSpot sin propiedades nuevas, y el embudo nunca cobra ni
crea cuentas.

## 7. Lo que nunca entra al repo

La carpeta `Plan iapro/` del PC de Sergio (textos del sitio viejo y logos) **no está en git y no se commitea**: trae su
cédula de identidad.

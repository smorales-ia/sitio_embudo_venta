# Videos, sesiones del navegador y la última tanda

> **Para Sergio.** Lo único que el embudo de la oferta «Escritura en un clic» necesita de ti, cuándo y dónde. Regla 0
> de la orden: los videos se entregan en la tanda final; esta es la lista. Regla 3: todo lo que haya que configurar
> lo hace una sesión en tu PC con tus sesiones abiertas; tú solo pegas donde te lo marque.

## 1. Los videos (regla 0)

Todos se graban con la pantalla real del SaaS (`juridico.iapro.cl` o `dev`, con la operación de ejemplo de
`muestras/`), tu voz, sin música fuerte, sin nombrar proveedores de IA. Formato: `.mp4`, 1080p. Los subtítulos los
pone YouTube. Nombre del archivo tal cual la tabla.

| # | Archivo | Qué es | Duración | Formato | Dónde se usa | Guion |
|---|---|---|---|---|---|---|
| V1 | `v1-publicidad-e01.mp4` | Video de publicidad, variante «esto ya se automatiza»: dolor en 3 s, prueba de valor, un CTA | 45 a 60 s | vertical 9:16 | Reel de Instagram, video de Facebook, video de LinkedIn (`utm_content=e01`) | 01-diseno-construccion.md §12.9 |
| V1b | `v1-publicidad-e02.mp4` | Variante «antes y después» (abre con un cronómetro: 20 minutos vs. menos de 5) | 45 a 60 s | vertical 9:16 | Igual, `utm_content=e02` | §12.9, variante e02 |
| V1c | `v1-publicidad-e03.mp4` | Variante «los tres errores de tipeo que más devuelve la notaría» | 45 a 60 s | vertical 9:16 | Igual, `utm_content=e03` | §12.9, variante e03 |
| V2 | `v2-como-funciona.mp4` | «Cómo funciona Escritura en un clic»: crear la operación, subir los documentos, revisar campo a campo, descargar en Word, visto bueno e informe final en una pasada | 3 min | horizontal 16:9 | `/escritura/videos` (tarjeta 1, RF10.1), `/escritura/gracias`, correo `se-e1`, publicación larga en LinkedIn | Estructura: 0:00 qué resuelve · 0:20 crear operación · 1:00 revisión · 1:50 Word · 2:20 visto bueno e informe · 2:50 cierre con los dos botones |
| V3 | `v3-como-hacer-una-escritura.mp4` | «Cómo hacer una escritura»: tutorial completo del flujo, pensado para quien ya está decidiendo (y para Google Ads) | 6 a 8 min | horizontal 16:9 | `/escritura/videos` (tarjeta 2, RF10.2) | Todo el flujo con la operación de ejemplo, incluida la carga de la matriz en Word y el cambio de un párrafo del mantenedor |

Si grabas solo uno de publicidad, graba `e01`: las variantes se agregan después como filas nuevas de la tabla de
publicaciones. V2 reemplaza al video de `/gracias` para esta oferta (el del Diagnóstico, `docs/guion-video-gracias.md`,
sigue pendiente aparte, TBD-08).

**Cómo se entregan:** en la última tanda, en la carpeta que la sesión te indique (fuera del repo). La sesión los sube
a YouTube (visibilidad «No listado» para V2 y V3; público para V1), copia los IDs en `src/config/publico.ts` y deja las
publicaciones programadas.

## 2. Sesiones que debes dejar abiertas en el navegador de Claude antes de la última tanda

| Sesión | Para qué la usa la sesión | Qué no podrá hacer sin ella |
|---|---|---|
| **Calendly** (`calendly.com`, tu cuenta) | Crear el evento «Demo Escritura en un clic» (30 min, videollamada, mismo calendario) y copiar su enlace a `calendlyUrlEscritura`. La API de Calendly no permite crear eventos | La agenda de `/escritura/empezar` queda «en configuración» |
| **HubSpot** (`app.hubspot.com`, portal 52065410) | Renombrar el pipeline de negocios a «Escritura en un clic» y crear sus etapas (Lead · Demo agendada · Demo hecha · Prueba · Cliente · Perdido). Si el conector de HubSpot de tu cuenta de Claude está activo, lo hace por ahí. **Y en la app privada «Embudo iapro», sumar los alcances `crm.objects.deals.read` y `crm.objects.deals.write`**: sin ellos la pasada de etapas falla con 502 (issue #117) | El CRM no muestra los negocios (los contactos sí llegan igual) |
| **Supabase** (`supabase.com/dashboard`, cuenta @iapro.cl, proyecto `embudo-iapro`) | Aplicar la migración `20261214120000_embudo_escritura.sql` en producción y comprobar las tablas | Nada de la oferta se guarda: la app responde 202 y deja todo en los logs |
| **Hosting de la app** (panel de Railway, proyecto `embudo-iapro`, servicio production) | Crear las variables nuevas de 01 §14 y redeployar | Avisos, webhook de Meta y conversión apagados |
| **Meta for Developers** (`developers.facebook.com`) y **Meta Business** (`business.facebook.com`), con la página de Facebook de iapro y la cuenta de Instagram @iapro.cl conectada | Antes de suscribir el webhook, abrir `/legal/privacidad` en el sitio publicado y comprobar que la tabla de proveedores ya muestra la fila «Meta (Instagram y Facebook)» para comentarios y mensajes (RN-23, RF-60); si no está, no se suscribe. Reutilizar la app del spike (3546548535516322): webhook `/api/social/meta`, suscripciones `comments`, `messages` y `feed`, token de página de larga duración, permisos `pages_manage_engagement`, `instagram_manage_comments`, `instagram_manage_messages`, `pages_messaging`. Si la app sigue en modo desarrollo, pedir la revisión de permisos o dejarla en modo desarrollo con tu cuenta como administradora (sirve para responder en tus propias páginas) | Comentarios y mensajes sin respuesta; publicación automática en IG/FB apagada |
| **n8n de iapro, PRODUCCIÓN** (`n8n-production-8d8d4569.up.railway.app`) | Importar `embudo-salidas`, `embudo-crm-etapas` y `embudo-publicaciones`, crear las credenciales (`N8N_HMAC_SECRET`, `BREVO_API_KEY`, `META_PAGE_TOKEN`) y activarlos | Nada sale de la cola: ni correos, ni CRM, ni respuestas |
| **Brevo** (`app.brevo.com`, cuenta de iapro) | Comprobar el remitente `correo.iapro.cl` y el webhook de eventos ya existente (RF-36); no hace falta nada nuevo salvo verificar | Los correos de la oferta no se envían |
| **YouTube Studio** (`studio.youtube.com`, canal de iapro) | Subir V1, V2 y V3, copiar los IDs | Las secciones de video quedan ocultas |
| **LinkedIn** (`linkedin.com`, tu perfil y la página de iapro si existe) | Publicar V1 y V2 con el enlace con UTM en el primer comentario (publicación asistida, TBD-18) y poner el enlace de `/escritura` en «Sitio web» del perfil | Las publicaciones de LinkedIn quedan `asistidas` con el texto listo para que las pegues tú |
| **GitHub** (ya la tiene la sesión por `gh`) | Abrir el PR con los IDs y la configuración, crear el issue del lado del SaaS en `smorales-ia/SASS` | — |
| **Doppler** (`dashboard.doppler.com`, proyecto `sass-juridico`) | Poner `CONVERSION_HMAC_SECRET` y `EMBUDO_URL` en `dev` y `prd` del SaaS | El SaaS no avisa al embudo que la cuenta se creó |
| **v0** (`v0.app`, ya abierta) | Solo para la tanda de prompts (04), antes de la tanda B | Las pantallas se construyen sin fuente visual |

Lo que te pedirá en rojo durante la tanda (lo único que no puede hacer con tu identidad): el código por SMS o
WhatsApp si Meta o Mercado Pago lo piden; un «Aceptar» de condiciones de la API de Meta; iniciar sesión si alguna
sesión caducó.

## 3. La última tanda: cómo se abre

Cuando las tandas A a E estén mezcladas en `dev` y desplegadas, los videos grabados y las sesiones de §2 abiertas:

1. Abre una sesión nueva de Claude Code en `C:\proyectos\GitHub\sitio_embudo_venta`, permisos en automático.
2. Pega:

```text
Última tanda del embudo «Escritura en un clic». Lee docs/embudo-escritura/06-videos-y-sesiones.md y
docs/embudo-escritura/01-diseno-construccion.md §14 y §17, y la Spec 0.4.0 §6 por el mapa. Con mis sesiones
abiertas en el navegador de Claude configura TODO lo de la tabla §2 en este orden: Supabase (migración) →
hosting (variables) → Calendly (evento) → HubSpot (pipeline) → Brevo (verificar) → Meta (app, webhook, token) →
n8n de iapro PRODUCCIÓN (workflows y credenciales) → YouTube (subir los videos de la carpeta que te indico y
pegar los IDs en src/config/publico.ts) → LinkedIn (perfil y publicación asistida) → Doppler del SaaS (secreto).
Nunca escribas un secreto en el repo, en el chat ni en un log. Al final: prueba de punta a punta con un lead de
prueba (landing → demo agendada → avisos → negocio en el CRM → conversión simulada desde el SaaS) y PR a dev con
los IDs públicos. Dime siempre si estás en n8n de iapro u otro y si es PRODUCCIÓN o PRUEBAS. Lo que no puedas
hacer con mi identidad, márcamelo en rojo con el botón exacto; yo solo pego. Los videos están en: <carpeta>.
```

3. Responde lo que te marque en rojo. Al cerrar, mezcla el PR.

## 4. Qué no te pedirá nunca

Tokens o claves por el chat (los crea y los pega ella misma en el hosting, n8n o Doppler), tu contraseña, decidir
textos (están en 01 §12), decidir precios (están en el SaaS), configurar ManyChat (ya no se usa).

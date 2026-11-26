# Plan de construcción del Peldaño 1 (MVP)

> **Actualizado el 25/11/2026:** las etapas 1 y 2 quedaron resueltas por el equipo en [decisiones-equipo.md](decisiones-equipo.md), que además recorta Supabase, Doppler, Sentry y GA4 del MVP. Lo que te toca hacer ahora está en [guias/tus-pasos.md](guias/tus-pasos.md).

Construye el Peldaño 1 de [arquitectura-peldanos.md](arquitectura-peldanos.md): landing `/empezar` con formulario por pasos, descarte, agenda con el widget de Calendly, lead a Supabase y HubSpot, página `/gracias`, legales y medición. Corresponde a la Fase 1 de [roadmap-80-20.md](roadmap-80-20.md).

**Regla de reparto:** yo escribo el código, los borradores y las instrucciones paso a paso. Tú creas las cuentas, cargas las claves y los secretos, decides los textos y haces las pruebas reales con Calendly. Yo no veo ni escribo claves en ningún sitio: van directo de tu cuenta a Doppler.

## Etapas

| # | Etapa | Resultado | Qué necesito | Lo hago yo (Claude) | Lo haces tú |
|---|---|---|---|---|---|
| 1 | Decisiones de arranque | Alcance cerrado, sin dudas que frenen el código | Duración de la llamada (30 o 45 min), cliente ideal, regla de descarte, subdominio (`go.iapro.cl`) | Te paso un cuestionario corto con opciones recomendadas | Respondes el cuestionario |
| 2 | Mensaje y textos | Titular, subtítulo, etiquetas de público, 4 preguntas, textos de descarte y de `/gracias` | Respuestas de la etapa 1, logo y colores de marca | Redacto dos variantes de cada texto | Eliges, corriges y apruebas |
| 3 | Cuentas e infraestructura | Repo en `smorales-ia/sitio_embudo_venta`, proyectos en Railway y Supabase (workspace `iapro`), Doppler y Sentry listos | Cuentas creadas y acceso por CLI (`gh`, `railway`, `supabase`, `doppler`) | Creo el repo, la tabla `leads` (migración), conecto Doppler con Railway y Sentry con la app | Creas las cuentas, inicias sesión en las CLI y cargas los secretos en Doppler |
| 4 | Esqueleto de la app | Next.js + TypeScript con rutas vacías, estilos de marca y CI en GitHub | Logo y colores (etapa 2) | Todo: proyecto, estructura, design tokens, lint, tests y CI | Revisas y apruebas el PR |
| 5 | Formulario `/empezar` | Formulario por pasos con contacto y 4 preguntas, pantallas de descarte y campo trampa antispam | Textos aprobados (etapa 2) | Todo el desarrollo y las pruebas automáticas | Lo pruebas en la vista previa y das feedback |
| 6 | Lead a Supabase y HubSpot | `POST /api/lead` guarda el lead y lo crea en HubSpot al terminar el primer paso | Token de app privada de HubSpot (permiso de escritura de contactos) en Doppler | Código, pruebas, lista exacta de propiedades de HubSpot y guía para crear la app privada | Creas la app privada en HubSpot, creas las propiedades y cargas el token en Doppler |
| 7 | Paso de agenda | Widget de Calendly con nombre y email precargados; al reservar pasa a `/gracias` | Enlace del evento "Diagnóstico Gratuito iapro", calendario conectado y videollamada configurada | Integración del widget y detección de la reserva | Ajustas el evento en Calendly (duración, videollamada, preguntas) y me pasas el enlace |
| 8 | Página `/gracias` | Video previo a la llamada, logos de clientes, evento `Schedule` | Video en YouTube (no listado) y logos con permiso de uso | Guion del video (sin cara: pantalla + voz IA) y la página | Produces el video con tu editor, lo subes y consigues los permisos de los logos |
| 9 | Legales y consentimiento | `/legal/privacidad`, `/legal/cookies`, banner de cookies y casilla aparte para email marketing | Razón social, RUT, domicilio y correo para solicitudes de datos | Borradores alineados con la ley 21.719 y su implementación en la app | Completas los datos y los validas (idealmente con un abogado) |
| 10 | Medición | GA4 y Meta Pixel cargados solo con consentimiento; eventos `Lead` y `Schedule` | ID de medición de GA4 e ID del Pixel | Implementación y verificación con las herramientas de depuración | Creas la propiedad de GA4 y el Pixel en Meta Business y me pasas los IDs |
| 11 | Dominio y despliegue | `go.iapro.cl` sirviendo la app en Railway con HTTPS | Acceso al DNS de `iapro.cl` | Configuro el dominio en Railway y te doy el registro DNS exacto | Agregas el registro CNAME en tu proveedor de DNS |
| 12 | Pruebas de punta a punta | Flujo completo verificado en producción | Etapas 1 a 11 terminadas | Pruebas automáticas y en local con datos de prueba; reviso Supabase, HubSpot, Sentry y los eventos | Haces una reserva real desde el celular (también desde el navegador de Instagram) y la cancelas |
| 13 | Lanzamiento | Enlace en la bio y el embudo recibiendo tráfico | Etapa 12 aprobada | Te doy los enlaces con UTM (bio, DM, sitio web) y una lista de revisión de la primera semana | Pones el enlace en la bio de IG y en FB |

## Lo que necesito de ti, por orden de urgencia

Estos insumos frenan el trabajo si llegan tarde:

1. **Etapa 1:** respuestas al cuestionario.
2. **Etapa 3:** cuentas de GitHub (`smorales-ia`), Railway, Supabase, Doppler y Sentry, con sesión iniciada en las CLI.
3. **Etapa 2:** logo y colores.
4. **Etapa 6:** token de HubSpot cargado en Doppler.
5. **Etapa 7:** enlace del evento de Calendly.
6. **Etapa 10:** IDs de GA4 y de Meta Pixel.
7. **Etapa 9:** datos legales de la empresa.
8. **Etapa 11:** acceso al DNS de `iapro.cl`.
9. **Etapa 8:** video previo a la llamada y logos con permiso. Puede llegar al final; mientras tanto, `/gracias` sale sin ellos.

## Qué se puede hacer en paralelo

- Las etapas 4, 5 y 9 avanzan con textos provisionales mientras apruebas los definitivos.
- La etapa 8 (video) la produces tú mientras yo hago las etapas 5 a 7.
- Las etapas 10 y 11 solo necesitan los IDs y el acceso al DNS; pueden hacerse en cualquier momento antes de la 12.

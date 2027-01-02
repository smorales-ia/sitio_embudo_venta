# Índice del brain de Embudo iapro

Punto de entrada para los agentes de la fábrica. Lo propio del proyecto está en `factory.config.json` y en las 4 skills
de proyecto; aquí, dónde está cada cosa.

| Tema | Dónde |
|---|---|
| Spec (única y normativa) y su mapa por líneas | [spec-mapa.md](spec-mapa.md) → `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` |
| Qué estado lleva un requisito («construido» = en `main`; «pendiente» = aún no existe): solo la nota de la cabecera de la Spec; lo que está en `dev` sin llegar a `main` espera la decisión del issue #51, y la fábrica no edita la Spec (candado) | cabecera de la Spec (ver [spec-mapa.md](spec-mapa.md)) |
| Oferta `escritura` (Spec §6): diseño, orden del embudo, textos literales, plan de tandas con issues listos, prompts de v0, videos y sesiones de Sergio | [../embudo-escritura/README.md](../embudo-escritura/README.md) |
| Tandas ya hechas de la oferta `escritura` y su carpeta de tarea: A #66, B #74, C `escritura-c` (sin número), D #125 y E #142 | `.fabrica/tareas/<número o nombre>/` |
| Infraestructura y cuentas: dominio y DNS, hosting, Supabase, los n8n y sus ambientes y qué tienen publicado, el pipeline de HubSpot, IDs de Meta, y cómo se nombra cada plataforma | [infra-y-cuentas.md](infra-y-cuentas.md) |
| Puesta en marcha: los pasos para que la fábrica trabaje en este repo, con su botón exacto | [puesta-en-marcha.md](puesta-en-marcha.md) |
| Comandos del proyecto | [reglas/comandos.md](reglas/comandos.md) |
| Al cambiar la Spec: qué más se revisa en el mismo PR (RO-01) | [reglas/spec.md](reglas/spec.md) |
| Migraciones de Supabase: cuáles están aplicadas en producción (registro) | [migraciones-aplicadas.md](migraciones-aplicadas.md) |
| Al agregar una migración o promover `dev` → `main`: anotarla y revisar el registro (RO-02) | [reglas/migraciones.md](reglas/migraciones.md) |
| Al agregar textos a `src/content/` con su prueba «tal cual»: de qué documento sale cada pantalla (RO-03) | [reglas/tests.md](reglas/tests.md) |
| Un test que lee un archivo del repo como texto (`readFileSync(…, "utf8")`): normalizar `\r\n` a `\n` al leer, o miente en Windows con CRLF (#148); qué lecturas quedan sin normalizar lo dice el guardián | `src/lib/fin-de-linea.test.ts` |
| Al tocar una salida de la cola que crea algo que no se deshace (el negocio del CRM): cerrarla y dejar rastro (RO-04) | [reglas/salidas.md](reglas/salidas.md) |
| Al escribir un webhook que responde 502 para que el emisor reintente: qué va antes de qué y qué se prueba (RO-06) | [reglas/salidas.md](reglas/salidas.md) |
| Al armar la `clave` de una salida nueva o cambiar lo que la arma: que cambie con cada evento que debe contar (RO-08) | [reglas/salidas.md](reglas/salidas.md) |
| Al escribir una columna de `leads` que otra secuencia ya lee, o cambiar un trigger de `lead_eventos`: buscar cada lector y darle su caso (RO-07) | [reglas/datos.md](reglas/datos.md) |
| Al hacer que la app use un objeto de HubSpot que no usaba (negocios, pipelines): revisar los alcances del token (RO-05) | [reglas/hubspot.md](reglas/hubspot.md) |
| Bitácora de aprendizajes (historia, nunca fuente de un dato actual) | [../aprendizajes.md](../aprendizajes.md) |
| Decisiones del proyecto | [decisiones/README.md](decisiones/README.md) |
| Decisiones del equipo del Peldaño 1: cliente ideal, descarte, textos, propiedades de HubSpot, medición, recorte del stack | [../decisiones-equipo.md](../decisiones-equipo.md) |
| Decisiones del 26-nov-2026: celular después de calificar, recordatorios con n8n y diseño del email marketing (tanda aparte) | [../decisiones-celular-recordatorios-email.md](../decisiones-celular-recordatorios-email.md) |
| Arquitectura del embudo por peldaños | [../arquitectura-peldanos.md](../arquitectura-peldanos.md) |
| Roadmap 80/20 (fases y lo que no se hace ahora) | [../roadmap-80-20.md](../roadmap-80-20.md) |
| Plan original del Peldaño 1 (reemplazado en parte por las decisiones del equipo) | [../plan-peldano-1.md](../plan-peldano-1.md) |
| Perfil de Instagram y Facebook (roadmap fase 2): bio, posts fijados, destacadas, comentario → DM (hoy con n8n + Meta, RF-59; el documento aún dice ManyChat), enlaces con UTM y pasos de Sergio | [../contenido/perfil-instagram.md](../contenido/perfil-instagram.md) |
| Sitio iapro.cl (Home y /documentos): copy v3.0 literal y las decisiones donde choca con el embudo | [../contenido/sitio-iapro-v3.md](../contenido/sitio-iapro-v3.md) |
| Email marketing: secuencia S1 de 7 correos, textos, seguimiento en HubSpot y medición | [../email/secuencia-s1.md](../email/secuencia-s1.md) |
| Campaña de email marketing (S1 a S4, asistencia en un clic, boletín): diseño, plan de 3 tandas, sesiones de la última tanda | [../campana-marketing/README.md](../campana-marketing/README.md) |
| Código de la campaña: textos de S2 y del aviso de asistencia, motor común, S2, la marca de asistencia (pantalla `/cita/asistencia` y `POST /api/cita/asistencia`); el aviso de asistencia al dueño (RF-63) es `pasadaAvisoAsistencia` de `correos/asistencia.ts` y guarda `asistio_aviso_en` (`src/lib/avisos.ts` es otro: los avisos de la demo de escritura, RF-48; #181); un código de correo nuevo (`<seg>-e<n>`) también lo tiene que reconocer el aviso de Brevo (RF-36, RF-97) | `src/content/email-campana.ts`, `src/lib/correos/` (`motor.ts`, `secuencia-diagnostico.ts`, `asistencia.ts`; `codigoCorreoDelEvento` en `secuencia-escritura.ts`), `src/app/cita/asistencia/page.tsx` y `src/app/api/cita/asistencia/route.ts` |
| Réplica autónoma del embudo (Spec §7): el runner que recorre el embudo en `dev`, el verificador diario de lo que configura una persona, diseño, plan de 6 tandas y sesiones de la última tanda | [../replica-autonoma/README.md](../replica-autonoma/README.md) |
| Código de la réplica (Spec §7: runner, barreras, navegador, limpiador, kit y casos, y el `Dockerfile` de su servicio de Railway, riesgo alto): sus pruebas son node:test y las corre `pnpm replica:check`, paso de `gate.completo` desde #162, no `pnpm test` | `replica/` (pruebas `replica/*.test.mjs`) |
| Espejo del CRM de `dev` (RF-93, `CRM_PROVEEDOR=espejo`): el adaptador, la función de borde `hubspot-espejo` (sin JWT: solo en el proyecto de pruebas) y su SQL solo de pruebas, fuera de `supabase/migrations/` (RO-02; #161) | `src/lib/proveedores/espejo.ts`, `supabase/functions/hubspot-espejo/index.ts` y `supabase/replica/` |
| Guion del video de `/gracias` | [../guion-video-gracias.md](../guion-video-gracias.md) |
| Pasos de Sergio para lanzar el Peldaño 1 (HubSpot, Railway, Calendly) | [../guias/tus-pasos.md](../guias/tus-pasos.md) |
| Rutas, variables de entorno y despliegue de la app | [../../README.md](../../README.md) |
| Producto, tono, descarte, ley 21.719 | skill `reglas-proyecto` |
| Textos legales (`content/legal/`): quién los aprueba, proveedor nuevo antes de usarlo y riesgo alto (sin auto-merge) | skill `reglas-proyecto` §Ley 21.719, `CLAUDE.md` Innegociable 1 y `riesgo.reglas_proyecto` de `factory.config.json` |
| Supabase (fuente principal de leads, tabla `leads`) y HubSpot con sus 12 propiedades | skill `plataforma-datos` |
| Automatización (n8n transporta: recordatorios §2.4, correos §2.6, cola de salida §6; comentarios y mensajes con n8n + API de Meta, RF-59) | skill `plataforma-automatizacion` |
| Next.js 16, Railway, Calendly, Meta Pixel y consentimiento | skill `stack-app` |
| Capa de servidor (Route Handlers y `src/lib/` sin `"use client"`): no tiene RO propia | skill `stack-app` §Pantalla y servidor y skill `plataforma-datos` |
| Flujo de cada oferta en el navegador y qué lleva cada `POST /api/lead` (`flujoDiagnostico`, `leadDel*`; la oferta `escritura` en `flujoEscritura`) | `src/lib/embudo.ts` y `src/lib/ofertas/escritura.ts` |
| Workflows de n8n: el JSON de cada uno, su bloque puro y su prueba de copia idéntica (la pasada de etapas del CRM, RF-52: `embudo-crm-etapas.json`, `crm-etapas.mjs`, `src/lib/crm-etapas-n8n.test.ts`; la lógica, en `src/lib/crm-etapas.ts`, sin ADR propio) | `n8n/workflows/pruebas/<nombre>.json`, `n8n/codigo/<nombre sin «embudo-»>.mjs` y `src/lib/*n8n*.test.ts` |
| Chequeo de salud `GET /api/salud` (RF-33: 503 en todo lo que no es `ok`) y que Supabase no se pause (TBD-15: flujo `supabase-despierto` del n8n iapro · PRODUCCIÓN, con aviso por correo; el cron del hosting solo hasta que Sergio lo publique) | `src/app/api/salud/route.ts`, `estadoSalud` en `src/lib/supabase.ts`, [infra-y-cuentas.md](infra-y-cuentas.md) §3 y §4.1 e `infra/n8n/README.md` |
| La salud desde la réplica A (#161): `commit` del despliegue (RF-92) y `configuracion` con booleanos y estados cerrados, con caché de un día (RF-94; «suscrito» solo si la suscripción de Calendly está activa); el arranque del servidor (`register`, capa de servidor aunque no sea ruta) suscribe el webhook de Calendly (RF-95) y escribe en la cuenta real si hay token | `src/lib/salud.ts`, `src/instrumentation.ts` y `src/lib/calendly-suscripcion.ts` |
| Encabezado y pie del sitio: a qué oferta lleva el logo (`inicioDeLaOferta`, Spec §6.1) y qué rutas son del sitio (`esRutaDelSitio`) | `src/components/SiteHeader.tsx`, `src/components/SiteFooter.tsx` y `src/lib/sitio.ts` (prueba en `src/lib/sitio.test.ts`) |
| Firma HMAC compartida (`X-Iapro-Firma`, Calendly, n8n y el aviso de conversión del SaaS) y su prueba | `src/lib/firma.ts` y `src/lib/firma.test.ts` |
| Cierre en línea con el SaaS (Spec §6, RF-54, RF-55, RN-21): el enlace con token `l` (se firma solo en el servidor) y el aviso `POST /api/conversion`; `lead_por_email` no trae `crm_negocio_id`, que se lee con un GET a `leads` por id; los botones de gracias y descarte usan `utmSitio` | `src/lib/enlaces-saas.ts`, `src/lib/conversion.ts`, `src/app/api/conversion/route.ts` y `src/lib/sitio.ts` |
| Redes de la oferta `escritura` (Spec §6.9, RF-57 a RF-59 y RN-23): publicaciones programadas, respuesta automática a comentarios y mensajes de Meta (solo a los que traen ESCRITURA, R7 de #142) y purga a 90 días que pide `embudo-salidas` a diario | `src/lib/publicaciones.ts`, `src/lib/social.ts`, `src/lib/interacciones.ts`, `n8n/workflows/pruebas/embudo-publicaciones.json` y skill `plataforma-automatizacion` |
| Adaptadores de las herramientas (Spec RNF-08) y cola de salida (RF-44): qué pasa con las salidas `crm` sin `HUBSPOT_TOKEN`; la cola **no** guarda el orden de las salidas de un mismo lead si una falla (`pasadaCrm` las trata por separado; issue pedido `api/cola-orden-por-lead`); una salida `fallida` (5 intentos, `MAX_INTENTOS`) se reintenta a mano volviendo `estado` a `pendiente` e `intentos` a menos de 5: la pasada solo lee esas (#181) | `src/lib/proveedores/` (elige `elegir.ts`) y `src/lib/salidas.ts` |
| Cuándo la app mueve el negocio del CRM (RF-51): prueba, cliente y perdido, y además la cancelación de la demo, que lo vuelve a «Lead» y al reagendar a «Demo agendada» (decisión del issue #100; RF-51 todavía no lo nombra) | Spec §6.1, fila «Demo cancelada: el negocio vuelve a «Lead»» (ver [spec-mapa.md](spec-mapa.md)), `src/lib/calendly-webhook.ts` y `src/lib/salidas.ts` |
| Al cambiar qué se encola en `salidas` o qué escribe un webhook: las pruebas de integración de tandas anteriores cuentan las salidas y claves exactas; buscar el tipo o la función con Grep y sumar cada una a la §4 de la spec (#151, #152, #173) | `src/lib/integracion-*.test.ts` (sobre todo `integracion-escritura`, `integracion-seguimiento` e `integracion-cerebro`) |

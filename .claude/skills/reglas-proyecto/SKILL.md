---
name: reglas-proyecto
description: Reglas de producto de este proyecto (Embudo iapro · landing /empezar del Diagnóstico de automatización con IA) — quién decide, scope de commits, una RF por tarea, textos literales en src/content/landing.ts, reglas de descarte, ley 21.719, tono, decisiones de producto que ninguna tarea cambia, y cómo es la Spec. La cargan todos los agentes de la fábrica (skill de proyecto de nombre fijo); si choca con la spec de una tarea, gana esta skill.
---

# Reglas del proyecto · producto

Skill de proyecto de nombre fijo: lo propio de Embudo iapro que los agentes de la fábrica no nombran. Si choca con la
spec de la tarea, **gana esta skill** y lo reportas. Lectura de fondo: `docs/decisiones-equipo.md` (decisiones y textos
del 25-nov-2026), `docs/arquitectura-peldanos.md` y `docs/roadmap-80-20.md`.

## Producto y quién decide
- Embudo de captación del **Diagnóstico de automatización con IA** de iapro (gratis, 30 min, videollamada): la persona
  llega desde Instagram o Facebook a `/empezar`, deja su contacto, responde 4 preguntas y, si califica, agenda en
  Calendly; el lead queda primero en Supabase (fuente principal) y después en HubSpot (CRM). Es el **Peldaño 1**: no se le suman piezas del Peldaño 2 sin su disparador.
- **Segunda oferta (Spec 0.4.0 §6, pendiente): `escritura`**, la venta del SaaS jurídico «Escritura en un clic»
  (`juridico.iapro.cl`) en la misma app: landing `/escritura`, flujo `/escritura/empezar` con sus propias 4 preguntas y
  calificación (RN-17), demo de 30 min o prueba gratis en el SaaS, Supabase como cerebro y herramientas reemplazables.
  Decisiones y textos: `docs/embudo-escritura/01-diseno-construccion.md`. Posicionamiento fijo: «el software del
  estudio escriturador»: la IA solo lee, la plantilla es del estudio, nada sale sin la firma del abogado; nunca «IA que
  redacta», nunca proveedores de IA, nunca cifras sin validar. La oferta `diagnostico` no cambia de comportamiento.
- **Sergio** es el dueño del producto y no es técnico: lo que él lee (PR, dudas, cierres) va en español simple.
  Una decisión de producto es suya: `BLOQUEADO: decisión de producto — <pregunta>`; nunca la toma un agente.
- **Principio rector** (decisiones del equipo): a Sergio se le pide solo lo que nadie más puede hacer (iniciar sesión con
  su identidad, pagar, aceptar condiciones, dar datos legales). Una tarea que necesite eso lo deja como paso suyo, con
  su botón exacto, nunca lo intenta.
- **Scope de commits:** `embudo-iapro` para todo (app, fábrica, brain, CI). Es `interfaces[].scope` de `factory.config.json`.
- **Una RF por tarea**, salvo que el issue pida una tanda.

## La Spec
- Única y normativa: `docs/_md/Embudo_iapro_Especificacion_v*.md`; el nombre exacto está en la cabecera de
  `docs/brain/spec-mapa.md`. Se lee por el mapa (skill `leer-spec`).
- Zonas: §1 la app (rutas, RF-01 a RF-13, reglas RN-01 a RN-05) · §2 integraciones (HubSpot con sus propiedades,
  Calendly, Meta Pixel, n8n y, desde la 0.3.0, Supabase en §2.5) · §3 privacidad y consentimiento · §4 RNF · §5 pendientes (TBD-xx) ·
  §6 (desde la 0.4.0) el embudo de venta de la oferta `escritura` (RF-42 a RF-59, RN-15 a RN-23), al final del documento.
- Un TBD no se construye sin su issue. Al terminar uno, la tarea actualiza su fila y regenera el mapa (`pnpm spec:mapa`).

## Textos y tono
- Los textos de la interfaz son **literales** de `docs/decisiones-equipo.md` (y, desde la Spec 0.2.0, de `docs/decisiones-celular-recordatorios-email.md`: pantalla del celular y recordatorios; desde la 0.4.0, de `docs/embudo-escritura/01-diseno-construccion.md` §12 para la oferta `escritura`) y viven en `src/content/`: un
  componente nunca escribe un texto propio. Cambiar un texto es cambiar ese archivo (y, si es de producto, el documento).
- Tuteo, español de Chile neutro, sin jerga técnica, sin exclamaciones, sin culpar a la persona. Nunca se muestra un
  error técnico, el nombre de una variable ni la respuesta de un servicio.
- Si algo falla del lado del servidor, la persona **sigue avanzando**: el lead queda en los logs (Spec RF-17).

## Reglas de descarte (decisión de producto)
- Viven solo en `src/lib/calificacion.ts` y se calculan en el navegador: rol «Estudiante…» → «no es para ti» (gana);
  tamaño «Solo yo» o plazo «Solo estoy explorando» → «todavía no es el momento»; el proceso principal nunca descarta.
- Quien es descartado **igual queda en Supabase y en HubSpot** con el motivo. Cambiar una regla es decisión de Sergio.
- La oferta `escritura` tiene las suyas (Spec RN-17, en `src/lib/ofertas/escritura.ts`, que aún no existe): rol «Estudiante u otro» o
  «No hago escrituras con mutuo hipotecario» → «no es para ti»; «Ninguna todavía» o «Solo estoy mirando» → «todavía no
  es el momento». Su descarte ofrece los videos y la prueba gratis, no Instagram.

## Ley 21.719 (datos personales, Chile)
- Sin la casilla de privacidad aceptada no se guarda nada (Spec RN-05). La casilla de marketing va sin marcar.
- El Pixel se carga solo tras aceptar cookies (Spec RF-18). Ningún dato personal va en la URL ni a Meta.
- Los textos legales (`content/legal/`) y los datos de la empresa (`src/config/empresa.ts`) los aprueba Sergio: el RUT
  no se publica (su decisión, 25-nov-2026). Cambiar un legal es riesgo alto.

## Decisiones de producto que ninguna tarea cambia
- MVP recortado: sin gestor de secretos, sin Sentry ni GA4 (variables y logs de Railway, Meta Pixel). Sumar una pieza
  así es decisión de Sergio. La base propia sí entró: Supabase es la fuente principal de leads desde el 28-nov-2026
  (decisión de Sergio, Spec §2.5; skill `plataforma-datos`).
- Se lanza con el dominio de Railway; `iapro.cl` (enlace de la bio `iapro.cl/ig`) llega cuando el DNS salga de HostGator. El sitio viejo no se revive.
- La llamada la hace Sergio (opción A del roadmap); el diagnóstico automatizado es otra fase.

## Qué mira cada agente aquí
- **recepción:** Interfaz = `APP` (todo); scope `embudo-iapro`.
- **redactor · probador:** criterio verificable con prueba vitest co-ubicada; el camino de error deja al usuario avanzar.
- **revisor-ux:** textos solo desde `src/content/landing.ts`, tuteo, móvil a 375 px, foco al título de cada paso.
- **auditor:** `docs/decisiones-equipo.md` y `content/legal/` sin cambios salvo que el alcance lo pida.

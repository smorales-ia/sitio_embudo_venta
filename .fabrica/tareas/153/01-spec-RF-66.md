BLOQUEADO: decisión de producto — ¿El formulario del boletín del pie pide además la casilla obligatoria de privacidad de RN-05, qué textos lleva (casilla de marketing, «enviando», «listo» y error) y qué pasa si el email ya es un lead del embudo?

# Spec · tarea 153 · RF-66 · Segmento S4 y boletín mensual, con su alta desde el pie del sitio

Estado: BLOQUEADO — decisión de producto (P1 a P4 de §7, todas juntas para Sergio; FA-189)

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #153 · **Bloque:** 3 de 5 (tanda)

> Esta spec queda en borrador: §3 y §4 dicen lo que ya está decidido y medido. Los criterios C1..Cn se escriben cuando
> Sergio conteste en el issue (sección «Respuestas», DF-047). Las otras RF de la tanda siguen igual.

## 1. Objetivo
Quien quedó «no es para ti» (S4) y quien se suscribe desde el pie del sitio reciben un solo correo al mes, con un caso
y una idea, sin venta ni botón de agenda. El pie del sitio suma el formulario del boletín, que guarda el lead por
`POST /api/lead` sin preguntas ni teléfono. Así se cierra TBD-16 y S4 deja de quedar sin correos.

## 2. Contexto (fuentes)
- Spec RF-66 (§2.7) · RN-24 («`s4` quien tiene `calificacion = no_es_para_ti` o se suscribió al boletín») · RN-25
  (un correo de marketing cada 2 días, sumando todo) · RN-11 (horario hábil) · RN-13 (tokens) · RN-27 (la baja manda) ·
  §2.7.1 (textos en `src/content/email-campana.ts`, UTM `utm_source=email`, `utm_medium=<segmento>`,
  `utm_content=<código>`; «un caso real solo se usa con `confirmado: true`; mientras tanto va el bloque genérico»).
- Spec RN-05 (§1.3): «Sin aceptar la política de privacidad no se guarda ningún dato de contacto». RN-04: `lifecyclestage
  = lead` solo en el paso de contacto. RF-22: consentimiento de marketing con su fecha y hora. RF-14: zod en `POST /api/lead`.
- Spec TBD-16 (§5), cerrado: «Pasa a RF-66 … el formulario pide la casilla de marketing».
- Spec RF-01 (§1.2, construido): la Home es la de `docs/contenido/sitio-iapro-v3.md` §2 «sin widget de Calendly ni boletín».
- Diseño `docs/campana-marketing/01-diseno-construccion.md` §3 (tabla de segmentos, fila S4), §4 (`boletin_ultimo_envio`:
  «que el boletín salga una vez al mes»), §6 (reglas de lectura de los textos), §6.6 (asunto, vista previa, cuerpo con
  «[El caso del mes]» y «[Para copiar]», `utm_content = boletin-<aaaa-mm>`, «nunca lleva botón de agenda ni oferta»), §8.
- Copy literal del pie: `docs/contenido/sitio-iapro-v3.md` §2.10 (líneas 374–382): título «Un caso real de IA aplicada a
  PyMEs, cada mes en tu correo.» y botón «Suscribirme». La fila de la línea 17 («Boletín del footer … No se construye.
  Queda pendiente (Spec TBD-16)») quedó vieja con el cierre de TBD-16.
- Lo que otras specs dejan a esta (Grep `→ #153`): `.fabrica/tareas/151/01-spec-RF-62.md:123` (el alta del boletín con
  `correo_secuencia = 's4'`), `.fabrica/tareas/152/01-spec-RF-64.md:59` (los textos de S4 y del boletín, diseño §6.6),
  `.fabrica/tareas/151/01-spec-RN-25.md:208-211` S5 (sumar `boletin_ultimo_envio` a la lista de `puedeRecibirMarketing`)
  y `.fabrica/tareas/151/01-spec-RN-24.md:360-363` P1 (quien está en `s4` con `oferta = escritura` sigue recibiendo el
  boletín; supuesto: sí).
- RO-03 (`docs/brain/reglas/tests.md`): prueba «tal cual» de los textos contra su documento.
- Sin ⚠ en el mapa para RF-66.

## 3. Alcance (borrador: lo ya decidido)
**SÍ**
- El correo del boletín (`boletin-<aaaa-mm>`) armado en `src/content/email-campana.ts` con el asunto, la vista previa y el
  cuerpo de diseño §6.6, el saludo, la firma, el pie legal, la baja en un clic y el escape de HTML de §2.6.1, **sin**
  botón de agenda ni enlace a `/agendar` (handoff de `152/01-spec-RF-64.md:59`).
- Su pasada dentro de `pasadaSecuenciaDiagnostico` (`src/lib/correos/secuencia-diagnostico.ts`): a quien está en
  `correo_secuencia = 's4'` con `consentimiento_marketing = true` y sin estado de salida (`ESTADOS_FUERA`), una vez por mes
  calendario, en horario hábil (RN-11) y con RN-25 sumando `boletin_ultimo_envio` y `correo_ultimo_envio`. Sale por la
  cola (salida `correo`, tipo `secuencia`, etiqueta `boletin-<aaaa-mm>`), con clave idempotente
  `secuencia:<lead>:boletin-<aaaa-mm>`, y deja `boletin_ultimo_envio` y su fila `enviado` en `correo_eventos`.
- UTM del boletín: `utm_source=email`, `utm_medium=s4`, `utm_content=boletin-<aaaa-mm>` (§2.7.1).
- El formulario del pie del sitio (rama `esRutaDelSitio` de `SiteFooter.tsx`) con el título y el botón literales de
  `sitio-iapro-v3.md` §2.10, que hace `POST /api/lead` sin teléfono ni preguntas y guarda `calificacion = no_es_para_ti`
  y `correo_secuencia = 's4'` (RF-66), con el campo trampa de RF-12 y Regla D (botón deshabilitado en vuelo).
- `POST /api/lead` acepta el alta del boletín y `toLeadRow` escribe `correo_secuencia = 's4'` solo en ese caso.
- La prueba `src/lib/sitio.test.ts` «sin boletín, sin /seguridad y sin Términos» (líneas 195–198) deja de prohibir
  «Suscribirme»: TBD-16 pasó a RF-66.

**NO**
- La baja definitiva y la vuelta con la casilla marcada otra vez: RN-27, bloque 1 de esta misma tanda (Spec §2.7). Este
  bloque solo respeta `ESTADOS_FUERA`.
- S3, su rotación de casos y la invitación bimestral (RF-65, bloque 2 de esta tanda · Spec §2.7).
- La medición `boletin-*` en `POST /api/email/brevo` (RF-97, bloque 4 de esta tanda · Spec §2.7). Ojo: RF-97 nombra
  `s2-e<n>`, `s3-e<n>` y `s4-e<n>`, no `boletin-<aaaa-mm>` (P5).
- `content/legal/privacidad.md` (Brevo ya está, TBD-12), `src/lib/salidas.ts`, `n8n/**`, migraciones (la columna
  `boletin_ultimo_envio` ya existe en `20261230120000_campana_segmentos.sql`), propiedades de HubSpot, evento del Pixel.
- El formulario en el pie del embudo (`/empezar`, `/escritura/*`): el pie del sitio es el del copy §2.10.
- Editar la Spec (RF-01 «ni boletín») o `docs/contenido/sitio-iapro-v3.md:17`: lo hace una sesión local (§8).

## 4. Archivos a tocar (provisional, se confirma con las respuestas)
| Ruta | Acción | Qué |
|---|---|---|
| `src/content/email-campana.ts` | modificar | textos de diseño §6.6 y `armarCorreoBoletin` |
| `src/content/email-campana.test.ts` | modificar | prueba «tal cual» del boletín y sin botón de agenda |
| `src/content/sitio.ts` | modificar | textos del formulario del pie (copy §2.10 y los que fije P2) |
| `src/components/BoletinPie.tsx` | crear | formulario del boletín (email, casilla(s), trampa, Regla D) |
| `src/components/SiteFooter.tsx` | modificar | monta el formulario en el pie del sitio |
| `src/lib/lead.ts` | modificar | el alta del boletín en `leadSchema` (sin teléfono ni preguntas) |
| `src/lib/lead.test.ts` | modificar | «el alta del boletín no pide teléfono ni preguntas» (Spec RF-66) |
| `src/lib/supabase.ts` | modificar | `toLeadRow`: `correo_secuencia = 's4'` en el alta del boletín |
| `src/lib/supabase.test.ts` | modificar | la fila del alta del boletín |
| `src/lib/correos/secuencia-diagnostico.ts` | modificar | pasada mensual de S4 |
| `src/lib/correos/secuencia-diagnostico.test.ts` | modificar | «S4 recibe solo el boletín», «el boletín no lleva llamado a agendar» (Spec RF-66) |
| `src/lib/sitio.test.ts` | modificar | la prueba de las líneas 195–198 |

Con la respuesta a P3 pueden sumarse `src/lib/hubspot.ts` y `src/lib/hubspot.test.ts` (qué `paso` y qué
`lifecyclestage` lleva el alta). `src/app/api/lead/route.ts` no cambia si el alta cabe en `leadSchema`.

## 5. Criterios de aceptación
Pendientes de las respuestas de §7. Los estándar CE1 a CE4 no cambian.

## 6. Riesgos y supuestos
- **Riesgo de datos:** el alta del pie hace upsert por email en `leads` (`src/lib/supabase.ts:66-68`, `on_conflict=email`)
  y en el contacto de HubSpot (`src/lib/hubspot.ts`). Sin la respuesta a P3, un lead que ya calificó o que agendó y se
  suscribe quedaría con `calificacion = no_es_para_ti` en Supabase y en `iapro_calificacion`, saldría de S1, S2 o S3, y
  con `paso = contacto` volvería a `iapro_paso_embudo = contacto` y `lifecyclestage = lead` (`hubspot.ts:24`, RN-04).
  Eso no se deshace solo. Cada boletín encolado es un correo real a una persona (cola `salidas`, `embudo-salidas`).
- **Riesgo legal (ley 21.719):** el formulario guarda un email; RN-05 y la casilla de marketing son textos legales que
  aprueba Sergio (skill `reglas-proyecto` §Ley 21.719).
- **Nivel esperado:** **alto** para la tanda: el plan la fija «riesgo alto siempre» (recepción, «Riesgo previsible») y
  manda correos de marketing a personas. Este bloque solo, al menos **medio**: cambia lo que la cola recibe (skill
  `plataforma-automatizacion`) y lo que `POST /api/lead` escribe en HubSpot (skill `plataforma-datos`). Lo subiría tocar
  `src/app/api/lead/route.ts` o `src/lib/registroLead.ts` (medio), `src/lib/salidas.ts` (medio) o `n8n/**` (alto).
- **S1** · «Una vez al mes» = una vez por mes calendario en hora de Chile, porque el código es `boletin-<aaaa-mm>` y la
  clave de la cola lo repite (diseño §4 y §6.6). Fuente: diseño §6.6.
- **S2** · El formulario va solo en el pie del sitio (`esRutaDelSitio`), que es el del copy §2.10. Fuente: RF-66 («el
  formulario del pie»), `sitio-iapro-v3.md` §2.10, `src/components/SiteFooter.tsx:22`.
- **S3** · Quien está en `s4` con `oferta = escritura` (no calificó en SE) recibe el boletín igual: la pasada lee por
  `correo_secuencia`, no por `oferta`. Fuente: `151/01-spec-RN-24.md` P1 (supuesto «sí»).

## 7. Preguntas abiertas
- **P1** · RF-66 dice que el formulario «pide el email y la casilla de marketing», pero RN-05 dice que sin aceptar la
  política de privacidad no se guarda ningún dato de contacto, y hoy `leadSchema` la exige en el paso de contacto
  (`src/lib/lead.ts:131-136`). ¿Cuál de estas va? (a) dos casillas: la de privacidad obligatoria, con el texto que ya usa
  `/empezar` («Acepto la política de privacidad.», `src/content/landing.ts:63-67`), y la de marketing; (b) una sola
  casilla con un texto nuevo que diga las dos cosas; (c) solo la de marketing y una línea «al suscribirte aceptas la
  política de privacidad» sin casilla. La (a) no necesita texto legal nuevo. · **Bloquea:** sí · **Se resuelve con:**
  Spec RN-05 y RF-66; respuesta de Sergio.
- **P2** · Textos del formulario que ningún documento fija (el copy §2.10 solo trae el título y «Suscribirme»): el rótulo
  de la casilla de marketing (¿el mismo de `/empezar`, «Quiero recibir ideas y casos de automatización por email.»
  (`landing.ts:68`), o uno propio del boletín?); el rótulo del email (¿«Email de trabajo» con «nombre@tuempresa.cl»?); el
  botón mientras envía (Regla D, p. ej. «Suscribiendo…»); el aviso al terminar (p. ej. «Listo, te llega el próximo caso
  del mes.»); y el aviso si no se pudo enviar por la red. El error de email mal escrito puede ser el de `landing.ts:74`.
  Los ejemplos son propuestas: el texto final es de Sergio. · **Bloquea:** sí · **Se resuelve con:** respuesta de Sergio
  (y su texto en `docs/contenido/sitio-iapro-v3.md` o en el diseño §6.6).
- **P3** · Si el email ya es un lead (por ejemplo `califica` y en S1, o con cita agendada) y se suscribe desde el pie:
  (a) igual queda `calificacion = no_es_para_ti` y `correo_secuencia = 's4'`, como dice RF-66 al pie de la letra (pisa
  su calificación en Supabase y en HubSpot y lo saca de su segmento); (b) solo se guarda la casilla de marketing con su
  fecha y conserva su calificación y su segmento (y recibe lo de su segmento, no el boletín); o (c) otra. Y para el lead
  nuevo: ¿con qué `paso` entra (`contacto`, que en HubSpot deja `lifecyclestage = lead`)? · **Bloquea:** sí · **Se
  resuelve con:** Spec RF-66, RN-24 y RN-04; respuesta de Sergio.
- **P4** · El contenido del boletín (diseño §6.6, «[El caso del mes]» y «[Para copiar]»): ¿de dónde sale el caso de cada
  mes, del mismo banco `docs/contenido/guiones.md` que rota S3 (¿en qué orden, igual para todos?) o de uno propio? Quien
  se suscribe desde el pie no tiene proceso principal, así que la variante por proceso no le sirve. Y el bloque genérico
  que va mientras ningún caso tiene `confirmado: true` (§2.7.1) no está escrito para el boletín. · **Bloquea:** sí ·
  **Se resuelve con:** diseño §6.6 completado por Sergio o la spec de RF-65 (bloque 2), si fija un banco común.
- **P5** · RF-97 (bloque 4) pide reconocer `s4-e<n>` en el webhook de Brevo, pero el diseño §6.6 nombra el boletín
  `boletin-<aaaa-mm>`. Supuesto: la etiqueta del boletín es `boletin-<aaaa-mm>` (diseño §6.6, que fija el código) y el
  bloque 4 la reconoce también. · **Bloquea:** no · **Se resuelve con:** Spec RF-97 y diseño §6.6; la spec de RF-97.
- **P6** · ¿El primer boletín de quien recién entra a `s4` sale ese mismo mes (en la primera pasada hábil que RN-25
  permita) o desde el mes siguiente? Supuesto: ese mismo mes, porque nada en la Spec lo atrasa. · **Bloquea:** no ·
  **Se resuelve con:** Spec RF-66; diseño §6.6.

## 8. Fuera de la Spec
- Spec RF-01 todavía dice «sin widget de Calendly ni boletín» y `docs/contenido/sitio-iapro-v3.md:17` dice «No se
  construye»: los dos quedaron viejos con TBD-16 cerrado. Los actualiza una sesión local; aquí no se toca `docs/_md/`.
- Un evento del Pixel para el alta del boletín: la Spec no lo pide.
- Un día fijo del mes para enviar el boletín a todos a la vez: la Spec no lo dice.

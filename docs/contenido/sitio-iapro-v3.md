# Sitio iapro.cl · copy v3.0 (fuente literal)

Copia literal de `iapro-copySWeb-consolidado-v3.docx` («Copy consolidado para sitio web v3.0 — sin precios + Calendly»,
agosto de 2026), que vive fuera del repo en la carpeta `Plan iapro/` (no se versiona: tiene documentos personales). Los
textos de la Home (`/`) y de `/documentos` salen de aquí y viven en `src/content/sitio.ts`. Si cambia un texto, cambia
este documento y ese archivo.

## Decisiones del equipo donde el copy choca con el embudo (3-dic-2026)

Sergio decidió rehacer el sitio viejo de `iapro.cl` (WordPress de HostGator, suspendido y sin copia) dentro de la app
del embudo. El copy se escribió para WordPress con Calendly directo; en la app manda el embudo:

| Tema del copy | Decisión | Por qué |
|---|---|---|
| CTA «Agendar diagnóstico gratis» y «Agendar demo gratuita» a Calendly (§1.6, §5.3) | Todos llevan a `/empezar` y conservan los UTM de la visita. Sin UTM, usan `utm_source=sitio_web&utm_medium=referral` y `utm_content=home` o `utm_content=documentos` según la página | El lead pasa por el consentimiento (ley 21.719) y queda en Supabase y HubSpot. El `utm_content` separa en HubSpot lo que llega por cada página |
| Widget de Calendly incrustado (§2.6, §3.7) | No se incrusta. El bloque conserva su etiqueta, título y texto, y en vez del widget lleva el botón principal de la página | La agenda se abre en `/empezar` después de calificar |
| Boletín del footer (§2.10) | No se construye. Queda pendiente (Spec TBD-16) | No tiene proveedor ni consentimiento de marketing propio todavía |
| Caso demo (§2.5) | Se muestra con su etiqueta DEMO, tal como dice el copy | Un testimonio inventado destruye la confianza |
| `/seguridad`, Términos y DPA (§3.6, §3.8, §2.10, Fase 2) | No se crean. El footer enlaza a la política de privacidad que ya existe; el enlace a `/seguridad` y la frase que lo cita en la pregunta 5 no se muestran | Son de la Fase 2 del copy |
| Botón flotante de WhatsApp (§5.4) | No se pone. WhatsApp va como enlace normal con los textos precargados de §5 | Sin script de terceros |
| Video demo de `/documentos` (§3.4) | La sección aparece solo cuando hay video (`videoDocumentosYoutubeId` en `src/config/publico.ts`). Queda pendiente (Spec TBD-17) | El video todavía no existe |
| Imágenes de stock (§4) | No se usan; el logo es `public/iapro-logo.png` (`logo_final-sf.png`) | Sin fotos aprobadas |
| Paleta (§1.7) | Entra a `src/styles/tokens.css` para todo el sitio. El texto suave queda en `#4B5563` en vez de `#6B7280`, y el botón naranjo lleva texto azul marino | Contraste AA: `#6B7280` sobre `#F3F4F6` da 4,4:1 y el blanco sobre `#E88C30`, 2,6:1 |
| URL viejas del WordPress | `/about`, `/services`, `/contact` y `/blog` llevan a `/`; `/abogados` lleva a `/documentos` | Quien llega por un enlace viejo no ve un error |

---

**iapro**

Copy consolidado para sitio web

Versión 3.0 — Cambio de estrategia de producto + sin precios + Calendly

Home + Página /documentos (iapro Generador de Documentos con IA)

Agosto 2026

**1. Principios que rigen este copy**

Todos los textos de este documento respetan los siguientes principios extraídos de tu estrategia comunicacional oficial. Cualquier cambio o adición futura debe respetarlos también.

**1.1 Narrativa paraguas**

**"iapro: IA que trabaja por tu PyME"**

Una sola frase que cubre las dos ofertas sin obligar al público a entender que son dos negocios. "Trabaja por tu PyME" abarca tanto automatizar tareas (servicios) como generar documentos (SaaS multi-industria).

**1.2 Jerarquía de mensajes**

Servicios llave en mano = mensaje principal (financia la operación).

Productos listos para usar = mensaje secundario (prueba de autoridad).

"iapro Documentos" = primer producto del catálogo, presentado en una línea en el home. Su venta a fondo va en /documentos.

**1.3 Regla de oro**

El producto "iapro Documentos" es la prueba de que iapro sabe de IA aplicada, NO una distracción. Cada vez que se menciona en el home refuerza la autoridad de la marca madre ("hacemos IA tan bien que ya tenemos un producto propio para múltiples industrias"). Nunca se presenta al público general de PyMEs como "lo principal".

**1.4 Un público, un mensaje a la vez**

En el Home: al dueño de PyME general nunca le hablas de cláusulas ni de documentos notariales.

En /documentos: al profesional nunca le hablas de automatizar bodega.

El paraguas los une a nivel de marca; cada pieza apunta a UN público.

**1.5 Tono dual dentro de la misma marca**

Home (PyMEs generales): cercano, sin jerga, expresiones como "te quita tiempo", "en piloto automático".

/documentos: serio, preciso, de confianza. Términos como "confidencial", "alineado a la Ley 21.719", "fuentes verificables". Cero emoji en los bloques críticos.

El puente: siempre profesional pero humano.

**1.6 CTAs por página**

Home (servicios): CTA principal a Calendly para agendar diagnóstico gratis. WhatsApp como opción alternativa.

/documentos (producto): CTA principal a Calendly para agendar demo. WhatsApp como opción secundaria.

Nota: No se menciona precio en ningún lugar del sitio. Ni en el home ni en /documentos. El valor económico se conversa en la reunión de diagnóstico/demo.

**1.7 Paleta iapro (basada en tu logo)**

| **Rol** | **HEX** | **Uso** |
|---|---|---|
| Primario | #0B2447 | Azul marino iapro. Títulos, hero, footer. |
| Acento | #E88C30 | Naranja/dorado iapro. Botones CTA, íconos. |
| Texto | #1F2937 | Gris muy oscuro para body copy. |
| Texto suave | #6B7280 | Subtítulos, descripciones secundarias. |
| Fondo claro | #F3F4F6 | Fondo de secciones alternadas. |

---

**2. Copy — Página Home (iapro.cl)**

La home cubre la marca paraguas y bifurca en dos caminos: Servicios (mensaje principal) y Productos (mensaje secundario). Tono: cercano, sin jerga, para dueños de PyMEs.

**2.0 Menú de navegación**

Reemplaza el actual (Home · About · Services · Blog · Contact).

**Inicio · Servicios · Productos · Documentos IA · Contacto**

**Notas:**

"Productos" ancla al bloque de bifurcación en el home.

"Documentos IA" enlaza a la página /documentos.

**2.1 Hero (primera sección visible)**

Reemplaza el bloque actual "Unlock Your Potential In Trading..."

**Titular principal (H1) — Narrativa paraguas oficial**

**IA que trabaja por tu PyME.**

**Subtítulo**

Automatizamos las tareas que te quitan tiempo — ventas, atención y administración — con implementación llave en mano. ¿Prefieres algo listo para usar? También tenemos herramientas por rubro.

**Botones CTA**

**[BOTÓN PRINCIPAL]  Agendar diagnóstico gratis**

Acción: Abre el widget Calendly (ver sección 5.3)

**[BOTÓN SECUNDARIO]  Ver productos listos**

Acción: Ancla a la sección "Productos" del mismo home (bloque 2.3)

Nota: Este H1 y subtítulo son los oficiales de tu estrategia comunicacional. Los mantenemos literales.

**2.2 Propuesta de valor (bloque About)**

Reemplaza el bloque "At David Williams, we're dedicated to revolutionizing..."

**ETIQUETA PEQUEÑA**

Por qué iapro

**TÍTULO DE SECCIÓN**

**IA sin jerga, con ROI que se nota.**

**PÁRRAFO PRINCIPAL**

En iapro ponemos la IA a trabajar por tu PyME: menos tareas manuales, más tiempo para lo que importa. No vendemos tecnología, vendemos horas recuperadas, decisiones más rápidas y equipos que dejan de repetir lo mismo cada semana. Todo llave en mano — nosotros lo dejamos funcionando en tu operación real.

**3 BLOQUES DE VALOR (ÍCONOS + TÍTULO + TEXTO CORTO)**

**Bloque 1 — Título:** Sin jerga técnica

Texto: Te hablamos en el idioma del negocio: horas, plata, decisiones. Nada de "modelos generativos" o "endpoints".

**Bloque 2 — Título:** Llave en mano

Texto: Diagnosticamos, diseñamos e implementamos. No dejamos el proyecto en un powerpoint: lo dejamos operando y capacitamos a tu equipo.

**Bloque 3 — Título:** Impacto medible

Texto: Cada solución se justifica en horas ahorradas o ventas recuperadas. Si no hay caso claro, te lo decimos antes de cotizar.

**2.3 Bifurcación: los dos caminos**

Reemplaza el bloque "Our Services / What we do" — usaremos las 3 columnas para: 2 columnas para servicios (con más peso visual) + 1 columna para productos.

**ETIQUETA PEQUEÑA**

Cómo podemos ayudarte

**TÍTULO DE SECCIÓN**

**Dos caminos, una promesa.**

**Bloque 1 — SERVICIOS A TU MEDIDA (columna grande, mensaje principal)**

**Etiqueta arriba:** SERVICIOS

**Título:** Servicios a tu medida

Descripción: Diagnosticamos, diseñamos e implementamos automatizaciones a la medida de tu empresa. Ventas, atención al cliente, administración, reportes: si es repetitivo, es candidato a automatizarse. Trabajo llave en mano de principio a fin.

Ejemplos (bullets):

Bot de WhatsApp que responde consultas 24/7

Automatización de emisión y seguimiento de facturas

Reportes diarios generados sin intervención manual

Ingreso automático de datos entre sistemas

**[BOTÓN PRINCIPAL]  Agendar diagnóstico gratis**

Acción: Calendly (ver sección 5.3)

**Bloque 2 — PRODUCTOS LISTOS PARA USAR (columna más chica, mensaje secundario)**

**Etiqueta arriba:** PRODUCTOS

**Título:** Productos listos para usar

Descripción: Herramientas de IA por rubro que puedes empezar a usar hoy. Nuestro catálogo de productos crece cada trimestre; el primero está pensado para quienes generan documentos profesionales a diario.

Tarjeta destacada del producto:

**📄 iapro Documentos**

Genera contratos, informes y escritos con IA. Para notarías, abogados, bancos, inmobiliarias y más.

**[BOTÓN PRINCIPAL]  Ver producto**

Acción: Enlace a /documentos

Nota: El producto aparece en el home solo con esta tarjeta. La venta a fondo va en /documentos. Aquí solo demostramos que iapro sabe tanto de IA que ya tiene un producto propio.

**2.4 Proceso en 3 pasos**

Este bloque se agregará con Spectra Blocks. Foco 100% en servicios.

**ETIQUETA**

El proceso iapro

**TÍTULO**

**Automatizar tu PyME, en 3 pasos y sin enredos técnicos.**

**Paso 01 — Título:** Diagnóstico gratuito

Descripción: Agendas 30 minutos en Calendly y revisamos tu operación. Detectamos dónde pierdes tiempo y plata. Sin compromiso.

**Paso 02 — Título:** Diseño

Descripción: Te propongo qué automatizar primero, con impacto claro. Alcance y tiempos definidos antes de que decidas.

**Paso 03 — Título:** Implementación llave en mano

Descripción: Lo dejo funcionando y te capacito. Soporte incluido durante la puesta en marcha. No entrego un powerpoint: entrego algo que opera.

**2.5 Prueba social / Casos (mientras no hay clientes)**

La estrategia recomienda usar un "caso demo" mientras no tengas clientes reales. Un testimonio inventado destruye la confianza (riesgo SERNAC).

**ETIQUETA**

Cómo se ve en la práctica

**TÍTULO**

**Un ejemplo real de lo que hacemos.**

**CASO DEMO (ETIQUETADO COMO DEMOSTRACIÓN)**

**Título:** Un bot de WhatsApp que responde 20 consultas en lo que te tomas un café.

Descripción: Ejemplo construido por iapro para mostrar el resultado. Automatización que reduce el tiempo de respuesta de 3 horas a 30 segundos y libera al equipo comercial para el trabajo que sí requiere criterio humano.

Etiqueta visible: DEMO

**[BOTÓN PRINCIPAL]  ¿Quieres uno así para tu PyME?**

Acción: WhatsApp (ver sección 5.1)

Nota: Alternativa recomendada por la estrategia (oferta de escasez): "Estoy tomando 3 PyMEs para un diagnóstico gratuito y un caso de éxito. ¿Quieres ser una?" — convierte la falta de testimonios en una oferta y te consigue los primeros casos reales.

**2.6 Bloque Calendly — Agenda tu diagnóstico gratis (NUEVO)**

Sección dedicada al agendamiento en línea. Se inserta con un bloque HTML de WordPress. Posición sugerida: después del proceso en 3 pasos (bloque 2.4) y antes de la prueba social.

**ETIQUETA**

Sin costo. Sin compromiso.

**TÍTULO DE SECCIÓN**

**Agenda tu diagnóstico gratuito de 30 minutos.**

**PÁRRAFO INTRODUCTORIO**

Elige el horario que mejor te quede. En 30 minutos revisamos tu operación, detectamos qué se puede automatizar y te damos un camino claro. Sin costo y sin compromiso de ningún tipo.

**WIDGET EMBEBIDO**

**📅  WIDGET CALENDLY — EMBED INLINE**

**CÓDIGO PARA INSERTAR EN WORDPRESS (BLOQUE HTML)**

```html
<div class="calendly-inline-widget"
  data-url="https://calendly.com/[TU_USUARIO]/diagnostico-iapro"
  style="min-width:320px;height:700px;">
</div>
<script type="text/javascript"
  src="https://assets.calendly.com/assets/external/widget.js"
  async></script>
```

Nota: Reemplaza [TU_USUARIO] con tu slug de Calendly. El evento "diagnostico-iapro" debe estar creado previamente con duración de 30 min y confirmación automática.

**2.7 CTA banner intermedio (fondo azul)**

**PRETÍTULO**

¿Aún no sabes por dónde partir?

**TÍTULO GRANDE**

**Cuéntame qué te consume el día. En 30 minutos te digo si la IA te puede ayudar y cómo.**

**[BOTÓN PRINCIPAL]  Agendar diagnóstico gratis**

Acción: Calendly (ver sección 5.3)

**[BOTÓN SECUNDARIO]  Prefiero escribir primero**

Acción: WhatsApp (ver sección 5.1)

**2.8 F.A.Q. (preguntas frecuentes del Home)**

Reemplaza las 4 preguntas actuales de trading. Foco 100% en servicios PyMEs. Sin mención de precios.

**ETIQUETA**

F.A.Q.

**SUBTÍTULO**

Respuestas honestas a las dudas que suelen aparecer antes del primer diagnóstico.

**Pregunta 1:** ¿Qué tan grande tiene que ser mi PyME para que aplique IA?

R: No hay tamaño mínimo. Trabajo con pymes desde 3-5 personas. Lo que importa no es el tamaño, sino que existan tareas repetitivas que consuman tiempo cada semana. Si eso pasa, hay algo que automatizar.

**Pregunta 2:** ¿Necesito tener conocimientos técnicos para usar lo que implementen?

R: No. Las soluciones se integran a las herramientas que ya usa tu equipo: correo, planillas, sistemas contables, WhatsApp. La curva de adopción está incluida en la implementación.

**Pregunta 3:** ¿En cuánto tiempo veo resultados?

R: Una automatización específica opera en 2-4 semanas. Un rediseño integral toma entre 2 y 4 meses. En ambos casos definimos hitos intermedios para que vayas viendo avances concretos.

**Pregunta 4:** ¿También ofrecen productos ya listos?

R: Sí. Tenemos productos por rubro que puedes empezar a usar hoy. El primero es "iapro Documentos": genera contratos, informes, minutas y escritos con IA para múltiples industrias. Si necesitas generación de documentos profesionales, visita iapro.cl/documentos.

Nota: Esta pregunta es el puente al producto, respetando la regla de "una tarjeta máximo" para el producto en el home.

**2.9 CTA final (antes del footer)**

**PRETÍTULO**

El primer paso es una conversación.

**TÍTULO**

**¿Listo para dejar de perder horas en lo repetitivo?**

**PÁRRAFO**

Agenda 30 minutos gratuitos. Revisamos tu operación, detectamos qué se puede automatizar y te damos un camino claro. Sin compromiso.

**[BOTÓN PRINCIPAL]  Agendar diagnóstico gratis**

Acción: Calendly (ver sección 5.3)

**[BOTÓN SECUNDARIO]  Hablemos por WhatsApp**

Acción: WhatsApp (ver sección 5.1)

**2.10 Footer**

**TÍTULO ARRIBA DEL EMAIL INPUT**

Una idea de automatización para tu pyme, cada mes en tu correo.

**BOTÓN DE SUSCRIPCIÓN**

Texto: Suscribirme

**MENSAJE DESPUÉS DE SUSCRIBIRSE** (31-dic-2026)

Listo, quedaste inscrito. Te llega una idea al mes a tu correo.

> Antes decía «Listo, te llega el próximo caso del mes», de la Respuesta RF-66 · P2 del issue #153. Cambió dos veces
> el 31-dic-2026: primero por la promesa nueva del boletín (§6.4 del diseño de la campaña), y después porque «el
> próximo» hacía pensar que había que esperar al mes siguiente, cuando el primer boletín sale apenas la persona
> entra al segmento S4.

**ENLACES DEL MENÚ FOOTER**

Inicio · Servicios · Productos · Documentos IA · Contacto · Política de privacidad · Términos

**DATOS DE CONTACTO**

iapro

IA que trabaja por tu PyME

WhatsApp: +56 9 2685 8947

Email: sergio.morales@iapro.cl

Instagram: @iapro.cl  |  Facebook: iapro.cl

**COPYRIGHT**

© 2026 iapro. Todos los derechos reservados. Santiago, Chile.

---

**3. Copy — Página /documentos  ★ NUEVA ★**

Landing vertical dedicada al producto «iapro Documentos». Reemplaza completamente la anterior página /abogados. Cubre múltiples industrias. Tono: serio, preciso, de confianza. Sin mención de precios. CTA principal: Calendly. WhatsApp es secundario.

**3.1 SEO / Metadatos**

**URL:** iapro.cl/documentos

**Title tag:** iapro Documentos | Genera documentos profesionales con IA

**Meta description:** Genera contratos, informes, minutas y escritos en minutos. iapro Documentos es la solución de IA para notarías, abogados, bancos, inmobiliarias y más. Agenda una demo gratuita.

**Palabras clave:** generador de documentos IA Chile, iapro documentos, automatización documental, documentos profesionales IA, legaltech Chile, proptech Chile

**Menú item:** Documentos IA → iapro.cl/documentos

**3.2 Hero (parte superior)**

**ETIQUETA PEQUEÑA ARRIBA DEL H1**

Generación de Documentos con IA — para tu industria

**TITULAR H1**

**Documentos profesionales en minutos, no en horas.**

**SUBTÍTULO**

iapro Documentos adapta la potencia de la IA a tu industria: genera contratos, informes, minutas, escritos y reportes con la calidad que tu negocio exige — sin depender de un redactor o de horas extra.

**[BOTÓN PRINCIPAL]  Agendar demo gratuita**

Acción: Calendly — sesión de 30 min (ver sección 5.3)

**[BOTÓN SECUNDARIO]  Ver cómo funciona**

Acción: Ancla al bloque 3.5 (Cómo funciona)

**3.3 Industrias — el corazón del producto**

Bloque de tarjetas por industria. Este es el diferencial del producto: no es un generador genérico, se configura para el lenguaje y los documentos de cada rubro.

**ETIQUETA**

Hecho para tu rubro

**TÍTULO DE SECCIÓN**

**Una sola plataforma. Resultados para cada industria.**

**PÁRRAFO INTRODUCTORIO**

iapro Documentos no es un generador genérico. Se configura para el lenguaje, los documentos y los flujos de trabajo de cada industria. Cuéntanos tu rubro y te mostramos cómo.

**⚖️ Abogados y Estudios Jurídicos**

**Documentos:** Contratos, escritos, minutas de audiencia, resúmenes de expediente, extracción de cláusulas críticas, borradores de demanda.

**Propuesta clave:** 60-80% menos tiempo en redacción. Confidencialidad garantizada y alineado a la Ley 21.719.

**📜 Notarías**

**Documentos:** Escrituras de compraventa, poderes notariales, declaraciones juradas, actas de constitución de sociedades, certificados.

**Propuesta clave:** Borradores estructurados desde los datos del cliente. Menos tiempo de preparación antes de cada firma.

**🏦 Bancos e Instituciones Financieras**

**Documentos:** Contratos de crédito, pólizas, informes de riesgo, cartas de oferta, mandatos, acuerdos de confidencialidad.

**Propuesta clave:** Estandarización documental, trazabilidad y consistencia en cada output.

**🏢 Inmobiliarias**

**Documentos:** Promesas de compraventa, contratos de arriendo, mandatos de corretaje, informes de tasación, actas de entrega.

**Propuesta clave:** Documentos listos para firma en minutos desde los datos del proyecto o propiedad.

**🏠 Corredores de Propiedades**

**Documentos:** Contratos de arriendo, mandatos exclusivos, ofertas de compra, actas de entrega, reportes de visita.

**Propuesta clave:** Cada operación documentada correctamente, sin errores ni olvidos.

**🏥 Clínicas y Centros de Salud**

**Documentos:** Consentimientos informados, resúmenes de alta, informes médicos, contratos de atención, certificados.

**Propuesta clave:** Documentación clínica estructurada y conforme a normativa vigente.

**👔 Empresas de RRHH y Contratación**

**Documentos:** Contratos laborales, finiquitos, liquidaciones, anexos de contrato, actas de capacitación, cartas de amonestación.

**Propuesta clave:** Genera contratos y documentos laborales en segundos desde los datos del colaborador.

**📊 Estudios Contables y Tributarios**

**Documentos:** Informes de auditoría, cartas a clientes, memorandos tributarios, actas de junta, declaraciones.

**Propuesta clave:** Documentación técnica precisa y lista para revisión del profesional responsable.

Nota: El listado de industrias es ampliable. Si tu rubro no aparece aquí, la demo gratuita es el punto de partida para evaluar el encaje.

**3.4 Video demo — Abogados y Estudios Jurídicos**

Espacio reservado para el video de simulación del software iapro Documentos, con foco en el flujo para abogados y estudios jurídicos.

**ETIQUETA**

Ve iapro en acción

**TÍTULO**

**Mira cómo un estudio jurídico genera un resumen de contrato en 2 minutos.**

**DESCRIPCIÓN BAJO EL TÍTULO**

Sin instalación. Sin configuración. Solo el resultado que necesitas.

**▶  ESPACIO RESERVADO PARA VIDEO DEMO**

**Especificaciones técnicas del video**

Formato: mp4 embedido o enlace a YouTube/Vimeo (embed sin publicidad).

Resolución mínima: 1280×720px (16:9).

Duración sugerida: 90 a 120 segundos.

Flujo que debe mostrar el video: carga del documento → selección de receta → procesamiento → resultado generado → descarga en Word.

Audio: voz en off en español. Subtítulos opcionales.

Autoplay: OFF. El visitante hace clic para reproducir.

**TEXTO BAJO EL VIDEO**

¿Quieres ver una demo personalizada para tu industria?

**[BOTÓN PRINCIPAL]  Agendar demo gratuita**

Acción: Calendly (ver sección 5.3)

**3.5 Cómo funciona (3 pasos)**

**ETIQUETA**

Cómo empezar

**TÍTULO**

**Del primer clic al primer documento, en menos de 5 minutos.**

**Paso 01 — Título:** Cuéntanos sobre tu industria

Descripción: En la demo de 30 minutos conocemos tu operación y los documentos que más te consumen tiempo. Identificamos las 3 tareas documentales con mayor impacto.

**Paso 02 — Título:** Configuramos iapro para tu rubro

Descripción: Adaptamos plantillas, flujos y recetas a los documentos específicos de tu negocio. El sistema queda calibrado para tu lenguaje y tus formatos.

**Paso 03 — Título:** Generas, revisas y descargas

Descripción: Sube el insumo, elige la receta, descarga el borrador listo para revisión profesional. Tú decides cuándo firmar. Cada output incluye el disclaimer de revisión obligatoria.

**3.6 Bloque de confianza — Confidencialidad y Ley 21.719**

Bloque oficial de la estrategia. Tono serio, sin adjetivos exagerados. Diferenciador clave frente a competidores.

**ETIQUETA**

Confidencialidad y protección de datos

**TÍTULO**

**Tus datos y los de tus clientes están protegidos.**

**PÁRRAFO PRINCIPAL**

Diseñado teniendo en cuenta la Ley 21.719 de protección de datos personales, que entra en vigencia plena el 1 de diciembre de 2026. iapro Documentos opera con los estándares de confidencialidad que cada industria exige — ya sea el secreto profesional del derecho, la normativa bancaria o la privacidad de datos clínicos.

**3 PUNTOS DE GARANTÍA (CON ÍCONO)**

**Punto 1 — Título:** No entrenamos con tus datos

Texto: Los documentos que subes al sistema no se usan para entrenar modelos de terceros. Se procesan en tu espacio cifrado, generan el output y no dejan huella en modelos públicos.

**Punto 2 — Título:** Aislamiento por empresa

Texto: Cada empresa tiene su propio espacio cifrado. Ningún usuario de otra organización puede acceder a tus documentos, plantillas ni datos.

**Punto 3 — Título:** Fuentes verificables

Texto: Cuando iapro cita normativa o referencias técnicas, entrega la fuente exacta para que puedas verificarla. Nada de citas inventadas.

**Enlace secundario:** Ver política completa de seguridad y datos → iapro.cl/seguridad

Nota: El disclaimer "Borrador generado por IA. Debe ser revisado por el profesional responsable antes de firma o presentación." aparece en cada output del producto y en la FAQ. No lo pongas destacado en la landing (baja conversión), pero sí visible.

**3.7 Bloque Calendly — Agenda tu demo gratuita**

Sección de agendamiento en línea dentro de /documentos. Posición sugerida: después del bloque de seguridad (3.6) y antes del FAQ.

**ETIQUETA**

Tu demo gratuita

**TÍTULO**

**Agenda 30 minutos. Te mostramos iapro con documentos de tu propia industria.**

**PÁRRAFO INTRODUCTORIO**

En la sesión de demo: te mostramos el producto en acción con documentos reales de tu industria, identificamos los 3 tipos de documentos con mayor impacto en tu operación, y te dejamos con un camino claro para empezar. Sin compromiso.

**BULLETS DE LA SESIÓN**

30 minutos por videollamada o presencial en Santiago.

Traes un documento tuyo y lo procesamos en vivo.

Sin tarjeta de crédito. Sin instalación previa.

**WIDGET EMBEBIDO**

**📅  WIDGET CALENDLY — EMBED INLINE**

**CÓDIGO PARA INSERTAR EN WORDPRESS (BLOQUE HTML)**

```html
<div class="calendly-inline-widget"
  data-url="https://calendly.com/[TU_USUARIO]/demo-iapro-documentos"
  style="min-width:320px;height:700px;">
</div>
<script type="text/javascript"
  src="https://assets.calendly.com/assets/external/widget.js"
  async></script>
```

Nota: Crear en Calendly el evento "demo-iapro-documentos" con duración 30 min. Agregar campo "¿De qué industria eres?" como pregunta previa al agendamiento (ayuda a preparar la demo). Confirmación automática con recordatorio 24h antes.

**3.8 F.A.Q. — Preguntas frecuentes /documentos**

**ETIQUETA**

Preguntas frecuentes

**Pregunta 1:** ¿Funciona para mi industria si no aparece en la lista?

R: Sí. iapro Documentos trabaja con cualquier tipo de documento de texto profesional. Si tu industria no está en la lista, cuéntanos en la demo gratuita qué documentos necesitas y evaluamos el encaje sin costo.

**Pregunta 2:** ¿Puedo personalizar los documentos con el membrete y logo de mi empresa?

R: Sí. Configuramos plantillas con el membrete, logo y estructura de tu organización. Cada output sale listo con tu marca.

**Pregunta 3:** ¿Los documentos que subo se usan para entrenar modelos de IA?

R: No. Los documentos que subes se procesan en tu espacio cifrado, generan el output solicitado y no dejan huella en modelos públicos.

**Pregunta 4:** ¿Qué tan preciso es el resultado? ¿No inventa datos?

R: Los outputs de iapro son borradores que requieren revisión profesional antes de firma o presentación. Cuando el sistema cita normativa o referencias, entrega la fuente exacta para que puedas verificarla. iapro no reemplaza el criterio profesional: elimina el 70-80% del trabajo mecánico.

**Pregunta 5:** ¿Cumple con la Ley 21.719 de protección de datos?

R: iapro Documentos está diseñado teniendo en cuenta la Ley 21.719, que entra en vigencia plena el 1 de diciembre de 2026. Nuestra política de datos, cifrado y control de acceso está alineada con los estándares de la nueva regulación chilena. Puedes revisar el detalle en iapro.cl/seguridad.

**Pregunta 6:** ¿Cómo sé si iapro sirve para mi operación antes de comprometer algo?

R: Agenda una demo gratuita de 30 minutos. Te mostramos el producto en acción con documentos de tu propia industria. Sin compromiso y sin tarjeta de crédito.

**3.9 CTA final — Página /documentos**

**TÍTULO**

**El siguiente paso es una conversación de 30 minutos.**

**PÁRRAFO**

Cuéntanos qué documentos te consumen más tiempo. Te mostramos si iapro puede resolverlo y cómo. Sin compromiso.

**[BOTÓN PRINCIPAL]  Agendar demo gratuita**

Acción: Calendly (ver sección 5.3)

**[BOTÓN SECUNDARIO]  Prefiero escribir primero**

Acción: WhatsApp (ver sección 5.2)

---

**4. Textos auxiliares**

**4.1 Alt text para imágenes**

Cada imagen debe tener un texto alternativo para accesibilidad y SEO. Sugeridos:

**— Hero home:** Equipo de una pyme trabajando con automatización IA en oficina moderna.

**— About:** Profesional revisando indicadores de negocio automatizados.

**— Bifurcación servicios:** Ícono representando automatización de procesos empresariales.

**— Bifurcación productos:** Ícono representando documentos profesionales generados con IA.

**— Hero /documentos:** Profesional descargando un documento generado por inteligencia artificial.

**— Tarjeta Abogados:** Abogado revisando un contrato generado por IA en su escritorio.

**— Tarjeta Notarías:** Notario preparando una escritura de compraventa asistida por IA.

**— Tarjeta Inmobiliarias:** Agente inmobiliario firmando contrato de arriendo generado digitalmente.

**— Bloque video:** Simulación del software iapro Documentos generando un resumen de contrato.

**4.2 Fuentes de imágenes gratuitas**

Unsplash (unsplash.com) — foto profesional gratis.

Pexels (pexels.com) — buen catálogo de negocios y oficinas.

Búsquedas para Home: "office team", "small business", "modern office chile", "entrepreneur workspace".

Búsquedas para /documentos: "law firm", "notary", "real estate contract", "professional document", "bank meeting", "legal document".

---

**5. Links — WhatsApp y Calendly**

**Número WhatsApp base:** https://wa.me/56926858947?text=[MENSAJE]

**5.1 CTAs del Home — WhatsApp (mensajes cercanos)**

**Botón "¿Quieres uno así para tu PyME?" (caso demo)**

https://wa.me/56926858947?text=Hola%20Sergio%2C%20vi%20el%20caso%20demo%20y%20quiero%20uno%20as%C3%AD%20para%20mi%20PyME.

**Botón "Prefiero escribir primero" (alternativa al Calendly en CTAs del home)**

https://wa.me/56926858947?text=Hola%20Sergio%2C%20quiero%20conversar%20sobre%20c%C3%B3mo%20la%20IA%20puede%20ayudar%20a%20mi%20PyME.

**5.2 CTAs de la página /documentos — WhatsApp (mensajes serios)**

**Botón "Prefiero escribir primero" (CTA final)**

https://wa.me/56926858947?text=Buen%20d%C3%ADa%2C%20me%20interesa%20iapro%20Documentos%20para%20mi%20industria%20y%20prefiero%20conversar%20antes%20de%20agendar.

**Botón "Contactar por industria específica" (si se agrega al footer de /documentos)**

https://wa.me/56926858947?text=Buen%20d%C3%ADa%2C%20soy%20%5BTU%20RUBRO%5D%20y%20quiero%20ver%20c%C3%B3mo%20iapro%20Documentos%20funciona%20para%20mi%20industria.

**5.3 Calendly — Configuración e integración**

Calendly es el canal principal de agendamiento. Reemplaza al WhatsApp como primer CTA en el home y en /documentos.

**Eventos a crear en Calendly**

**Evento 1:** "diagnostico-iapro" — 30 min — Diagnóstico gratuito PyME (usado en el home)

**Evento 2:** "demo-iapro-documentos" — 30 min — Demo del producto /documentos

**Preguntas previas sugeridas por evento**

Evento 1 (diagnóstico): ¿Cuántas personas trabajan en tu empresa? | ¿Cuál es la tarea repetitiva que más te consume?

Evento 2 (demo): ¿De qué industria eres? | ¿Qué tipo de documento generas con más frecuencia?

**Código de embed para Home — widget inline**

```html
<div class="calendly-inline-widget"
  data-url="https://calendly.com/[TU_USUARIO]/diagnostico-iapro"
  style="min-width:320px;height:700px;">
</div>
<script type="text/javascript"
  src="https://assets.calendly.com/assets/external/widget.js"
  async></script>
```

**Código de embed para /documentos — widget inline**

```html
<div class="calendly-inline-widget"
  data-url="https://calendly.com/[TU_USUARIO]/demo-iapro-documentos"
  style="min-width:320px;height:700px;">
</div>
<script type="text/javascript"
  src="https://assets.calendly.com/assets/external/widget.js"
  async></script>
```

**Botón Calendly (pop-up, alternativa al widget inline)**

```html
<!-- Link de texto o botón que abre Calendly en pop-up -->
<link href="https://assets.calendly.com/assets/external/widget.css" rel="stylesheet">
<script src="https://assets.calendly.com/assets/external/widget.js" type="text/javascript" async></script>
<a href="" onclick="Calendly.initPopupWidget(
  {url: 'https://calendly.com/[TU_USUARIO]/diagnostico-iapro'});
  return false;">
  Agendar diagnóstico gratis
</a>
```

Nota: Reemplaza [TU_USUARIO] con tu slug de Calendly en todos los bloques anteriores.

**5.4 Botón flotante de WhatsApp**

Visible en todas las páginas (esquina inferior derecha). Se agrega con plugin gratis "Click to Chat" o similar en un paso posterior. Mantiene WhatsApp como canal de contacto inmediato para quien no quiera agendar.

---

**6. SEO básico**

**6.1 Home (iapro.cl)**

**Title tag:** iapro | IA que trabaja por tu PyME

**Meta description:** Automatizamos las tareas que te quitan tiempo: ventas, atención y administración, con implementación llave en mano. Agenda tu diagnóstico gratis.

**Palabras clave:** automatización PyME, IA para PyMEs Chile, automatización con IA, implementación IA llave en mano

**6.2 Página /documentos**

**Title tag:** iapro Documentos | Genera documentos profesionales con IA

**Meta description:** Genera contratos, informes, minutas y escritos en minutos. iapro Documentos es la plataforma de IA para notarías, abogados, bancos, inmobiliarias y más. Agenda una demo gratuita.

**Palabras clave:** generador documentos IA Chile, iapro documentos, automatización documental, legaltech Chile, proptech documentos, notaría IA

Nota: OG image sugerida: pantalla del software generando un documento, con el logo iapro superpuesto. Dimensiones: 1200×630px.

---

**7. Próximos pasos**

**Paso A — Revisión y aprobación del copy (20-30 min)**

Léelo con calma. Marca lo que quieras ajustar. Los titulares principales del Home y /documentos son los oficiales de tu estrategia, así que sugiero no tocarlos salvo cambio de estrategia. Los textos de industrias, FAQ y casos sí son ajustables.

**Paso B — Crear cuenta Calendly y configurar eventos (30 min)**

Antes de publicar el sitio, crea los dos eventos en Calendly:

"diagnostico-iapro" — 30 min — para el Home.

"demo-iapro-documentos" — 30 min — para /documentos.

Agrega las preguntas previas sugeridas en la sección 5.3. Conecta tu calendario de Google o Outlook para disponibilidad en tiempo real.

**Paso C — Aplicación del copy al Home (60-90 min)**

Entramos al editor de bloques de WordPress y reemplazamos sección por sección con este documento en mano. Yo te guío bloque a bloque.

**Paso D — Aplicación de tu paleta iapro (15 min)**

En Aspecto → Personalizar → Colores globales, cargamos los HEX oficiales. Todos los elementos toman los colores iapro automáticamente.

**Paso E — Reemplazo de imágenes (30-45 min)**

Cambiamos las imágenes de trading por imágenes acordes desde Unsplash/Pexels. Ver alt texts sugeridos en sección 4.1.

**Paso F — Creación de página /documentos (60-90 min)**

Creamos la nueva página /documentos desde cero (o duplicando el home como base). Pegamos el copy de la sección 3 completa. Aspectos clave:

Bloque de industrias (tarjetas): 8 tarjetas con ícono + título + documentos + propuesta.

Espacio para video: bloque de video embebido 16:9 (YouTube/Vimeo o mp4 local). Sin autoplay.

Widget Calendly inline: bloque HTML con el código de la sección 5.3.

Sin sección de precios. El valor se conversa en la demo.

Nota: El tono cambia a serio-profesional desde el hero. Cero emoji en los bloques críticos.

**Paso G — Integración Calendly en el Home (20 min)**

En la sección 2.6 del Home, insertar el widget Calendly con el código de diagnóstico (sección 5.3). Conectar todos los botones CTA principales al evento correspondiente de Calendly.

**Paso H — Conexión de CTAs restantes a WhatsApp + Menú final (20 min)**

Los CTAs secundarios ("Prefiero escribir primero") se conectan a WhatsApp con mensaje prellenado. Ajustamos menú y footer con los nuevos labels ("Documentos IA" en lugar de "Para Abogados").

**Paso I — Botón flotante WhatsApp (15 min)**

Instalación del plugin de botón flotante. Mantiene WhatsApp accesible desde cualquier página.

**Paso J — Publicación y prueba final (30 min)**

Revisamos que todo funcione en desktop y móvil: video, widget Calendly, botones WhatsApp, menú. Sitio listo.

Tiempo total desde aprobación del copy hasta sitio publicado: 5 a 7 horas de trabajo activo. Con acompañamiento paso a paso.

**Fase 2 (después del sitio publicado)**

Página iapro.cl/seguridad con detalle de tenancy, cifrado, subprocesadores y Ley 21.719.

Términos y condiciones, política de privacidad y DPA.

Plugin Chile Consiente para consentimiento cookies (Ley 21.719).

Video de simulación del software para /documentos (ver especificaciones sección 3.4).

Primeros clientes reales → reemplazar caso DEMO por testimonios verificables.

---

— Fin del documento —

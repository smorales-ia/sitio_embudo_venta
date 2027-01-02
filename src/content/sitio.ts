/**
 * Textos del sitio iapro.cl: la Home (/) y /documentos.
 * Fuente literal: docs/contenido/sitio-iapro-v3.md (copy v3.0). Las decisiones del equipo donde el copy choca con el
 * embudo (agendar va a /empezar, sin widget de Calendly, sin boletín ni /seguridad) están al inicio de ese documento.
 */
import { menuEscritura } from "@/content/escritura";
import { INSTAGRAM_URL } from "@/content/landing";

/** Enlaces de WhatsApp con su texto precargado (copy §5). */
export const whatsapp = {
  numero: "https://wa.me/56926858947",
  casoDemo:
    "https://wa.me/56926858947?text=Hola%20Sergio%2C%20vi%20el%20caso%20demo%20y%20quiero%20uno%20as%C3%AD%20para%20mi%20PyME.",
  escribirHome:
    "https://wa.me/56926858947?text=Hola%20Sergio%2C%20quiero%20conversar%20sobre%20c%C3%B3mo%20la%20IA%20puede%20ayudar%20a%20mi%20PyME.",
  escribirDocumentos:
    "https://wa.me/56926858947?text=Buen%20d%C3%ADa%2C%20me%20interesa%20iapro%20Documentos%20para%20mi%20industria%20y%20prefiero%20conversar%20antes%20de%20agendar.",
} as const;

/**
 * Menú de navegación (copy §2.0). «Productos» y «Servicios» anclan a la bifurcación de la Home.
 * «Escritura en un clic» viene de escritura.ts (Spec RF-45, diseño §12), no del copy v3.
 */
export const menuSitio = {
  etiqueta: "Menú de navegación",
  items: [
    { label: "Inicio", href: "/" },
    { label: "Servicios", href: "/#servicios" },
    { label: "Productos", href: "/#productos" },
    { label: "Documentos IA", href: "/documentos" },
    menuEscritura,
    { label: "Contacto", href: "#contacto" },
  ],
} as const;

/** Footer del sitio (copy §2.10, sin «Términos»; el boletín va aparte, en `boletinPie`). */
export const pieSitio = {
  marca: "iapro",
  lema: "IA que trabaja por tu PyME",
  contacto: [
    { etiqueta: "WhatsApp:", texto: "+56 9 2685 8947", href: whatsapp.numero },
    { etiqueta: "Email:", texto: "sergio.morales@iapro.cl", href: "mailto:sergio.morales@iapro.cl" },
    { etiqueta: "Instagram:", texto: "@iapro.cl", href: INSTAGRAM_URL },
    { etiqueta: "Facebook:", texto: "iapro.cl", href: "https://www.facebook.com/iapro.cl" },
  ],
  privacidad: "Política de privacidad",
  copyright: "© 2026 iapro. Todos los derechos reservados. Santiago, Chile.",
} as const;

/**
 * Boletín mensual en el pie del sitio (Spec RF-66, cierra TBD-16). `titulo` y `boton` son del copy §2.10; `enviando` y
 * salen de la Respuesta RF-66 · P2 del issue #153; el título y `listo` están al día en `sitio-iapro-v3.md` §2.10,
 * que manda, porque los dos cambiaron el 31-dic-2026 con la promesa nueva del boletín. El email y las dos casillas usan los textos de `/empezar`
 * (`pasoContacto` de `landing.ts`), que el formulario importa de allá.
 */
export const boletinPie = {
  titulo: "Una idea de automatización para tu pyme, cada mes en tu correo.",
  boton: "Suscribirme",
  enviando: "Suscribiendo…",
  listo: "Listo, quedaste inscrito. Te llega una idea al mes a tu correo.",
} as const;

export interface Pregunta {
  pregunta: string;
  respuesta: string;
}

/** Home de iapro.cl (copy §2 y §6.1). */
export const home = {
  seo: {
    titulo: "iapro | IA que trabaja por tu PyME",
    descripcion:
      "Automatizamos las tareas que te quitan tiempo: ventas, atención y administración, con implementación llave en mano. Agenda tu diagnóstico gratis.",
  },
  hero: {
    titular: "IA que trabaja por tu PyME.",
    subtitulo:
      "Automatizamos las tareas que te quitan tiempo — ventas, atención y administración — con implementación llave en mano. ¿Prefieres algo listo para usar? También tenemos herramientas por rubro.",
    botonPrincipal: "Agendar diagnóstico gratis",
    botonSecundario: "Ver productos listos",
  },
  porQue: {
    etiqueta: "Por qué iapro",
    titulo: "IA sin jerga, con ROI que se nota.",
    parrafo:
      "En iapro ponemos la IA a trabajar por tu PyME: menos tareas manuales, más tiempo para lo que importa. No vendemos tecnología, vendemos horas recuperadas, decisiones más rápidas y equipos que dejan de repetir lo mismo cada semana. Todo llave en mano — nosotros lo dejamos funcionando en tu operación real.",
    bloques: [
      {
        titulo: "Sin jerga técnica",
        texto:
          "Te hablamos en el idioma del negocio: horas, plata, decisiones. Nada de \"modelos generativos\" o \"endpoints\".",
      },
      {
        titulo: "Llave en mano",
        texto:
          "Diagnosticamos, diseñamos e implementamos. No dejamos el proyecto en un powerpoint: lo dejamos operando y capacitamos a tu equipo.",
      },
      {
        titulo: "Impacto medible",
        texto:
          "Cada solución se justifica en horas ahorradas o ventas recuperadas. Si no hay caso claro, te lo decimos antes de cotizar.",
      },
    ],
  },
  caminos: {
    etiqueta: "Cómo podemos ayudarte",
    titulo: "Dos caminos, una promesa.",
    servicios: {
      etiqueta: "SERVICIOS",
      titulo: "Servicios a tu medida",
      descripcion:
        "Diagnosticamos, diseñamos e implementamos automatizaciones a la medida de tu empresa. Ventas, atención al cliente, administración, reportes: si es repetitivo, es candidato a automatizarse. Trabajo llave en mano de principio a fin.",
      ejemplos: [
        "Bot de WhatsApp que responde consultas 24/7",
        "Automatización de emisión y seguimiento de facturas",
        "Reportes diarios generados sin intervención manual",
        "Ingreso automático de datos entre sistemas",
      ],
      boton: "Agendar diagnóstico gratis",
    },
    productos: {
      etiqueta: "PRODUCTOS",
      titulo: "Productos listos para usar",
      descripcion:
        "Herramientas de IA por rubro que puedes empezar a usar hoy. Nuestro catálogo de productos crece cada trimestre; el primero está pensado para quienes generan documentos profesionales a diario.",
      tarjeta: {
        icono: "📄",
        titulo: "iapro Documentos",
        texto: "Genera contratos, informes y escritos con IA. Para notarías, abogados, bancos, inmobiliarias y más.",
      },
      boton: "Ver producto",
    },
  },
  proceso: {
    etiqueta: "El proceso iapro",
    titulo: "Automatizar tu PyME, en 3 pasos y sin enredos técnicos.",
    pasos: [
      {
        numero: "01",
        titulo: "Diagnóstico gratuito",
        descripcion:
          "Agendas 30 minutos en Calendly y revisamos tu operación. Detectamos dónde pierdes tiempo y plata. Sin compromiso.",
      },
      {
        numero: "02",
        titulo: "Diseño",
        descripcion:
          "Te propongo qué automatizar primero, con impacto claro. Alcance y tiempos definidos antes de que decidas.",
      },
      {
        numero: "03",
        titulo: "Implementación llave en mano",
        descripcion:
          "Lo dejo funcionando y te capacito. Soporte incluido durante la puesta en marcha. No entrego un powerpoint: entrego algo que opera.",
      },
    ],
  },
  agenda: {
    etiqueta: "Sin costo. Sin compromiso.",
    titulo: "Agenda tu diagnóstico gratuito de 30 minutos.",
    parrafo:
      "Elige el horario que mejor te quede. En 30 minutos revisamos tu operación, detectamos qué se puede automatizar y te damos un camino claro. Sin costo y sin compromiso de ningún tipo.",
    boton: "Agendar diagnóstico gratis",
  },
  casos: {
    etiqueta: "Cómo se ve en la práctica",
    titulo: "Un ejemplo real de lo que hacemos.",
    demo: {
      etiqueta: "DEMO",
      titulo: "Un bot de WhatsApp que responde 20 consultas en lo que te tomas un café.",
      descripcion:
        "Ejemplo construido por iapro para mostrar el resultado. Automatización que reduce el tiempo de respuesta de 3 horas a 30 segundos y libera al equipo comercial para el trabajo que sí requiere criterio humano.",
    },
    boton: "¿Quieres uno así para tu PyME?",
  },
  ctaIntermedio: {
    pretitulo: "¿Aún no sabes por dónde partir?",
    titulo: "Cuéntame qué te consume el día. En 30 minutos te digo si la IA te puede ayudar y cómo.",
    botonPrincipal: "Agendar diagnóstico gratis",
    botonSecundario: "Prefiero escribir primero",
  },
  faq: {
    etiqueta: "F.A.Q.",
    subtitulo: "Respuestas honestas a las dudas que suelen aparecer antes del primer diagnóstico.",
    preguntas: [
      {
        pregunta: "¿Qué tan grande tiene que ser mi PyME para que aplique IA?",
        respuesta:
          "No hay tamaño mínimo. Trabajo con pymes desde 3-5 personas. Lo que importa no es el tamaño, sino que existan tareas repetitivas que consuman tiempo cada semana. Si eso pasa, hay algo que automatizar.",
      },
      {
        pregunta: "¿Necesito tener conocimientos técnicos para usar lo que implementen?",
        respuesta:
          "No. Las soluciones se integran a las herramientas que ya usa tu equipo: correo, planillas, sistemas contables, WhatsApp. La curva de adopción está incluida en la implementación.",
      },
      {
        pregunta: "¿En cuánto tiempo veo resultados?",
        respuesta:
          "Una automatización específica opera en 2-4 semanas. Un rediseño integral toma entre 2 y 4 meses. En ambos casos definimos hitos intermedios para que vayas viendo avances concretos.",
      },
      {
        pregunta: "¿También ofrecen productos ya listos?",
        respuesta:
          "Sí. Tenemos productos por rubro que puedes empezar a usar hoy. El primero es \"iapro Documentos\": genera contratos, informes, minutas y escritos con IA para múltiples industrias. Si necesitas generación de documentos profesionales, visita iapro.cl/documentos.",
      },
    ] satisfies readonly Pregunta[],
  },
  ctaFinal: {
    pretitulo: "El primer paso es una conversación.",
    titulo: "¿Listo para dejar de perder horas en lo repetitivo?",
    parrafo:
      "Agenda 30 minutos gratuitos. Revisamos tu operación, detectamos qué se puede automatizar y te damos un camino claro. Sin compromiso.",
    botonPrincipal: "Agendar diagnóstico gratis",
    botonSecundario: "Hablemos por WhatsApp",
  },
} as const;

/** /documentos: landing de iapro Documentos (copy §3). */
export const documentos = {
  seo: {
    titulo: "iapro Documentos | Genera documentos profesionales con IA",
    descripcion:
      "Genera contratos, informes, minutas y escritos en minutos. iapro Documentos es la solución de IA para notarías, abogados, bancos, inmobiliarias y más. Agenda una demo gratuita.",
  },
  hero: {
    etiqueta: "Generación de Documentos con IA — para tu industria",
    titular: "Documentos profesionales en minutos, no en horas.",
    subtitulo:
      "iapro Documentos adapta la potencia de la IA a tu industria: genera contratos, informes, minutas, escritos y reportes con la calidad que tu negocio exige — sin depender de un redactor o de horas extra.",
    botonPrincipal: "Agendar demo gratuita",
    botonSecundario: "Ver cómo funciona",
  },
  industrias: {
    etiqueta: "Hecho para tu rubro",
    titulo: "Una sola plataforma. Resultados para cada industria.",
    parrafo:
      "iapro Documentos no es un generador genérico. Se configura para el lenguaje, los documentos y los flujos de trabajo de cada industria. Cuéntanos tu rubro y te mostramos cómo.",
    etiquetaDocumentos: "Documentos:",
    etiquetaPropuesta: "Propuesta clave:",
    lista: [
      {
        icono: "⚖️",
        nombre: "Abogados y Estudios Jurídicos",
        documentos:
          "Contratos, escritos, minutas de audiencia, resúmenes de expediente, extracción de cláusulas críticas, borradores de demanda.",
        propuesta: "60-80% menos tiempo en redacción. Confidencialidad garantizada y alineado a la Ley 21.719.",
      },
      {
        icono: "📜",
        nombre: "Notarías",
        documentos:
          "Escrituras de compraventa, poderes notariales, declaraciones juradas, actas de constitución de sociedades, certificados.",
        propuesta: "Borradores estructurados desde los datos del cliente. Menos tiempo de preparación antes de cada firma.",
      },
      {
        icono: "🏦",
        nombre: "Bancos e Instituciones Financieras",
        documentos:
          "Contratos de crédito, pólizas, informes de riesgo, cartas de oferta, mandatos, acuerdos de confidencialidad.",
        propuesta: "Estandarización documental, trazabilidad y consistencia en cada output.",
      },
      {
        icono: "🏢",
        nombre: "Inmobiliarias",
        documentos:
          "Promesas de compraventa, contratos de arriendo, mandatos de corretaje, informes de tasación, actas de entrega.",
        propuesta: "Documentos listos para firma en minutos desde los datos del proyecto o propiedad.",
      },
      {
        icono: "🏠",
        nombre: "Corredores de Propiedades",
        documentos: "Contratos de arriendo, mandatos exclusivos, ofertas de compra, actas de entrega, reportes de visita.",
        propuesta: "Cada operación documentada correctamente, sin errores ni olvidos.",
      },
      {
        icono: "🏥",
        nombre: "Clínicas y Centros de Salud",
        documentos:
          "Consentimientos informados, resúmenes de alta, informes médicos, contratos de atención, certificados.",
        propuesta: "Documentación clínica estructurada y conforme a normativa vigente.",
      },
      {
        icono: "👔",
        nombre: "Empresas de RRHH y Contratación",
        documentos:
          "Contratos laborales, finiquitos, liquidaciones, anexos de contrato, actas de capacitación, cartas de amonestación.",
        propuesta: "Genera contratos y documentos laborales en segundos desde los datos del colaborador.",
      },
      {
        icono: "📊",
        nombre: "Estudios Contables y Tributarios",
        documentos:
          "Informes de auditoría, cartas a clientes, memorandos tributarios, actas de junta, declaraciones.",
        propuesta: "Documentación técnica precisa y lista para revisión del profesional responsable.",
      },
    ],
    nota: "El listado de industrias es ampliable. Si tu rubro no aparece aquí, la demo gratuita es el punto de partida para evaluar el encaje.",
  },
  video: {
    etiqueta: "Ve iapro en acción",
    titulo: "Mira cómo un estudio jurídico genera un resumen de contrato en 2 minutos.",
    descripcion: "Sin instalación. Sin configuración. Solo el resultado que necesitas.",
    textoBajo: "¿Quieres ver una demo personalizada para tu industria?",
    boton: "Agendar demo gratuita",
  },
  comoFunciona: {
    etiqueta: "Cómo empezar",
    titulo: "Del primer clic al primer documento, en menos de 5 minutos.",
    pasos: [
      {
        numero: "01",
        titulo: "Cuéntanos sobre tu industria",
        descripcion:
          "En la demo de 30 minutos conocemos tu operación y los documentos que más te consumen tiempo. Identificamos las 3 tareas documentales con mayor impacto.",
      },
      {
        numero: "02",
        titulo: "Configuramos iapro para tu rubro",
        descripcion:
          "Adaptamos plantillas, flujos y recetas a los documentos específicos de tu negocio. El sistema queda calibrado para tu lenguaje y tus formatos.",
      },
      {
        numero: "03",
        titulo: "Generas, revisas y descargas",
        descripcion:
          "Sube el insumo, elige la receta, descarga el borrador listo para revisión profesional. Tú decides cuándo firmar. Cada output incluye el disclaimer de revisión obligatoria.",
      },
    ],
  },
  confianza: {
    etiqueta: "Confidencialidad y protección de datos",
    titulo: "Tus datos y los de tus clientes están protegidos.",
    parrafo:
      "Diseñado teniendo en cuenta la Ley 21.719 de protección de datos personales, que entra en vigencia plena el 1 de diciembre de 2026. iapro Documentos opera con los estándares de confidencialidad que cada industria exige — ya sea el secreto profesional del derecho, la normativa bancaria o la privacidad de datos clínicos.",
    puntos: [
      {
        titulo: "No entrenamos con tus datos",
        texto:
          "Los documentos que subes al sistema no se usan para entrenar modelos de terceros. Se procesan en tu espacio cifrado, generan el output y no dejan huella en modelos públicos.",
      },
      {
        titulo: "Aislamiento por empresa",
        texto:
          "Cada empresa tiene su propio espacio cifrado. Ningún usuario de otra organización puede acceder a tus documentos, plantillas ni datos.",
      },
      {
        titulo: "Fuentes verificables",
        texto:
          "Cuando iapro cita normativa o referencias técnicas, entrega la fuente exacta para que puedas verificarla. Nada de citas inventadas.",
      },
    ],
    disclaimer:
      "Borrador generado por IA. Debe ser revisado por el profesional responsable antes de firma o presentación.",
  },
  demo: {
    etiqueta: "Tu demo gratuita",
    titulo: "Agenda 30 minutos. Te mostramos iapro con documentos de tu propia industria.",
    parrafo:
      "En la sesión de demo: te mostramos el producto en acción con documentos reales de tu industria, identificamos los 3 tipos de documentos con mayor impacto en tu operación, y te dejamos con un camino claro para empezar. Sin compromiso.",
    bullets: [
      "30 minutos por videollamada o presencial en Santiago.",
      "Traes un documento tuyo y lo procesamos en vivo.",
      "Sin tarjeta de crédito. Sin instalación previa.",
    ],
    boton: "Agendar demo gratuita",
  },
  faq: {
    etiqueta: "Preguntas frecuentes",
    preguntas: [
      {
        pregunta: "¿Funciona para mi industria si no aparece en la lista?",
        respuesta:
          "Sí. iapro Documentos trabaja con cualquier tipo de documento de texto profesional. Si tu industria no está en la lista, cuéntanos en la demo gratuita qué documentos necesitas y evaluamos el encaje sin costo.",
      },
      {
        pregunta: "¿Puedo personalizar los documentos con el membrete y logo de mi empresa?",
        respuesta:
          "Sí. Configuramos plantillas con el membrete, logo y estructura de tu organización. Cada output sale listo con tu marca.",
      },
      {
        pregunta: "¿Los documentos que subo se usan para entrenar modelos de IA?",
        respuesta:
          "No. Los documentos que subes se procesan en tu espacio cifrado, generan el output solicitado y no dejan huella en modelos públicos.",
      },
      {
        pregunta: "¿Qué tan preciso es el resultado? ¿No inventa datos?",
        respuesta:
          "Los outputs de iapro son borradores que requieren revisión profesional antes de firma o presentación. Cuando el sistema cita normativa o referencias, entrega la fuente exacta para que puedas verificarla. iapro no reemplaza el criterio profesional: elimina el 70-80% del trabajo mecánico.",
      },
      {
        // Sin la frase final que remite a iapro.cl/seguridad: esa página no se crea (decisión del equipo).
        pregunta: "¿Cumple con la Ley 21.719 de protección de datos?",
        respuesta:
          "iapro Documentos está diseñado teniendo en cuenta la Ley 21.719, que entra en vigencia plena el 1 de diciembre de 2026. Nuestra política de datos, cifrado y control de acceso está alineada con los estándares de la nueva regulación chilena.",
      },
      {
        pregunta: "¿Cómo sé si iapro sirve para mi operación antes de comprometer algo?",
        respuesta:
          "Agenda una demo gratuita de 30 minutos. Te mostramos el producto en acción con documentos de tu propia industria. Sin compromiso y sin tarjeta de crédito.",
      },
    ] satisfies readonly Pregunta[],
  },
  ctaFinal: {
    titulo: "El siguiente paso es una conversación de 30 minutos.",
    parrafo:
      "Cuéntanos qué documentos te consumen más tiempo. Te mostramos si iapro puede resolverlo y cómo. Sin compromiso.",
    botonPrincipal: "Agendar demo gratuita",
    botonSecundario: "Prefiero escribir primero",
  },
} as const;

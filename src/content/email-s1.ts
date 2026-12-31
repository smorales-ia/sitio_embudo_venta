/**
 * Textos de la secuencia S1 de email marketing (Spec §2.6.1): 7 correos para quien calificó,
 * aceptó recibir correos y no agendó. Fuente literal: `docs/email/secuencia-s1.md` §3.
 *
 * n8n recibe cada correo ya armado desde POST /api/email/pendientes: no cambia ni decide nada
 * del texto. Lo que viene del lead (nombre, empresa) se escapa al armar el HTML.
 */
import { empresa as datosEmpresa } from "@/config/empresa";
import { pasoContacto } from "@/content/landing";
import type { Proceso, Tamano } from "@/lib/lead";

export const TOTAL_CORREOS_S1 = 7;

export interface DatosCorreo {
  /** Primer nombre ya formateado (ver `primerNombre`); puede venir vacío. */
  nombre: string;
  /** Nombre de la empresa; puede venir vacío. */
  empresa: string;
  proceso?: Proceso;
  tamano?: Tamano;
  /** Enlace a /agendar con su token y sus UTM. */
  enlaceAgenda: string;
  /** Enlace a /email/baja con su token. */
  enlaceBaja: string;
  /** Enlace a /legal/privacidad. */
  enlacePrivacidad: string;
}

export interface CorreoArmado {
  asunto: string;
  vistaPrevia: string;
  texto: string;
  html: string;
}

/** Un bloque del cuerpo. `{empresa}` dentro de un texto se reemplaza por la empresa del lead. */
type Bloque =
  | { p: string; negrita?: string }
  | { lista: readonly string[]; ordenada: boolean }
  | { pregunta: string; respuesta: string }
  | { formula: string }
  | { boton: string };

interface Variante {
  asunto: string;
  bloque: string;
  /** Solo los casos confirmados por Sergio se envían; los demás usan el bloque genérico. */
  confirmado: boolean;
}

/** Primera palabra del nombre con su primera letra en mayúscula («juan pérez» → «Juan»). */
export function primerNombre(valor: string | null | undefined): string {
  const palabra = (valor ?? "").trim().split(/\s+/)[0] ?? "";
  if (!palabra) return "";
  return palabra.charAt(0).toLocaleUpperCase("es-CL") + palabra.slice(1);
}

// ---------------------------------------------------------------------------------------------
// Variantes (docs/email/secuencia-s1.md §3). Para confirmar un caso: completar el
// [DATO REAL] en el texto y poner `confirmado: true`. Sergio confirmó los 6 casos el 4-dic-2026,
// sin cifras: por eso van sin la frase del [DATO REAL].
// ---------------------------------------------------------------------------------------------

const CASOS_CORREO_2: Record<Proceso, Variante> = {
  atencion: {
    asunto: "Lo que pasa con los mensajes de las once de la noche",
    bloque:
      "Una empresa recibía las mismas preguntas por WhatsApp todo el día y también fuera de horario. Hoy un asistente responde lo frecuente con la información del negocio, ofrece horas y deja anotada la reserva. Lo que no sabe responder pasa a una persona, con el caso ordenado para la mañana.",
    confirmado: true,
  },
  documentos: {
    asunto: "El borrador que antes tomaba una mañana",
    bloque:
      "En una notaría, cada escritura partía copiando datos a mano desde varios documentos. Hoy el borrador se arma solo con los datos del cliente y una persona lo revisa antes de firmar. Nadie firma algo que no leyó.",
    confirmado: true,
  },
  datos: {
    asunto: "Los antecedentes que nadie quería juntar",
    bloque:
      "En tasaciones inmobiliarias, juntar los antecedentes de cada propiedad significaba ir de un sistema a otro y copiar en una planilla. Hoy se reúnen solos en una ficha y la persona revisa lo que falta.",
    confirmado: true,
  },
  ventas: {
    asunto: "El segundo mensaje que nunca salía",
    bloque:
      "En prospección, el primer contacto salía y el seguimiento se perdía entre otras tareas. Hoy la lista se arma con criterio, el primer mensaje sale a tiempo y el segundo se envía solo si no hubo respuesta. La persona entra cuando el cliente contesta.",
    confirmado: true,
  },
  contenido: {
    asunto: "Contenido sin partir de la hoja en blanco",
    bloque:
      "Crear contenido para redes suele partir de cero cada semana. Una automatización puede ordenar las ideas en un calendario, preparar borradores con el tono de la marca y dejarlos listos para que una persona los revise y publique. La revisión humana no se salta.",
    confirmado: true,
  },
  otro: {
    asunto: "Lo que tienen en común 4 automatizaciones",
    bloque:
      "Una recepcionista por WhatsApp, borradores de escrituras, antecedentes de tasaciones y seguimiento de ventas. Los cuatro casos parten igual: una tarea que se repite todas las semanas, con pasos claros, que alguien hace copiando y pegando. Si en tu empresa hay una tarea así, es una buena candidata para automatizar.",
    confirmado: true,
  },
};

const GENERICO_CORREO_2: Variante = {
  asunto: "Una tarea repetida, resuelta",
  bloque:
    "Las tareas que mejor se automatizan se parecen: se repiten todas las semanas, siguen casi siempre los mismos pasos y alguien las hace copiando datos de un lugar a otro. Una automatización hace esa parte y deja a una persona revisando el resultado, no armándolo.",
  confirmado: true,
};

export const ERRORES_CORREO_3: Record<Proceso, Omit<Variante, "confirmado">> = {
  atencion: {
    asunto: "El asistente que no deja hablar con nadie",
    bloque:
      "El error: poner un asistente que responde todo y no deja salir. El cliente pregunta algo distinto y queda dando vueltas. La corrección: definir desde el principio qué casos pasan a una persona y cómo se avisa. Un buen asistente sabe cuándo no responder.",
  },
  documentos: {
    asunto: "Mandar sin revisar",
    bloque:
      "El error: automatizar el documento completo y que salga directo al cliente. Un dato mal leído termina en un contrato o una cotización equivocada. La corrección: la automatización arma el borrador y una persona lo aprueba con un clic. Se ahorra el tiempo de copiar, no el de revisar.",
  },
  datos: {
    asunto: "Automatizar el desorden",
    bloque:
      "El error: automatizar una planilla que hoy cada persona llena a su manera. La automatización copia el desorden más rápido. La corrección: primero acordar qué datos van, dónde y en qué formato, y después automatizar.",
  },
  ventas: {
    asunto: "Comprar la herramienta primero",
    bloque:
      "El error: contratar un sistema de ventas antes de saber qué parte del seguimiento se cae. Se paga una herramienta que nadie usa. La corrección: mirar dónde se pierden los clientes de hoy y elegir la herramienta para ese problema.",
  },
  contenido: {
    asunto: "Querer automatizarlo todo de una vez",
    bloque:
      "El error: intentar automatizar ideas, textos, diseño y publicación al mismo tiempo. Nada queda bien y el equipo deja de usarlo. La corrección: partir por un solo paso, medirlo y sumar el siguiente cuando funcione.",
  },
  otro: {
    asunto: "Cuando el proceso vive en la cabeza de una persona",
    bloque:
      "El error: querer automatizar una tarea que solo una persona sabe hacer, sin que esté escrita. La corrección: primero se escribe el paso a paso con quien la hace. Muchas veces eso solo ya ordena el trabajo, y después se automatiza.",
  },
};

const EJEMPLO_POR_TAMANO: Record<Tamano, string> = {
  "1": "Por ejemplo, si 2 personas dedican 45 minutos al día a responder las mismas preguntas o a copiar datos, son 30 horas al mes.",
  "2-10":
    "Por ejemplo, si 2 personas dedican 45 minutos al día a responder las mismas preguntas o a copiar datos, son 30 horas al mes.",
  "11-50":
    "Por ejemplo, si 5 personas dedican 1 hora al día a responder las mismas preguntas o a copiar datos, son 100 horas al mes.",
  "51-200":
    "Por ejemplo, si un equipo de 12 personas dedica 1 hora al día a responder las mismas preguntas o a copiar datos, son 240 horas al mes.",
  "200+":
    "Por ejemplo, si un equipo de 12 personas dedica 1 hora al día a responder las mismas preguntas o a copiar datos, son 240 horas al mes.",
};

/** Bloque del correo 2: el caso del proceso si está confirmado; si no, el genérico. */
export function varianteCorreo2(proceso: Proceso | undefined): Variante {
  const caso = proceso ? CASOS_CORREO_2[proceso] : undefined;
  return caso?.confirmado ? caso : GENERICO_CORREO_2;
}

// ---------------------------------------------------------------------------------------------
// Los 7 correos
// ---------------------------------------------------------------------------------------------

interface Plantilla {
  asunto: (d: DatosCorreo) => string;
  vistaPrevia: string;
  cuerpo: (d: DatosCorreo) => Bloque[];
}

const conEmpresa = (d: DatosCorreo, conNombre: string, sinNombre: string) =>
  d.empresa.trim() ? conNombre : sinNombre;

const PLANTILLAS: Record<number, Plantilla> = {
  1: {
    asunto: (d) => (d.nombre ? `${d.nombre}, te falta elegir la hora` : "Te falta elegir la hora de tu diagnóstico"),
    vistaPrevia: "Tu diagnóstico está a un clic. Son 30 minutos.",
    cuerpo: (d) => [
      {
        p: "Respondiste las preguntas del diagnóstico y tu empresa calza con lo que hacemos. Solo te faltó elegir la hora.",
      },
      {
        p: conEmpresa(
          d,
          "En 30 minutos, por videollamada, revisamos contigo cómo trabaja {empresa} y te vas con un plan concreto:",
          "En 30 minutos, por videollamada, revisamos contigo cómo trabaja tu empresa y te vas con un plan concreto:",
        ),
      },
      {
        lista: [
          "Las 3 tareas que más horas le quitan a tu equipo.",
          "Cómo la IA puede hacer cada una.",
          "Por cuál te conviene partir.",
        ],
        ordenada: true,
      },
      {
        negrita: "Una idea mientras tanto:",
        p: "antes de pensar en herramientas, anota durante una semana qué tareas se repiten todos los días. Esa lista suele ser el mejor punto de partida.",
      },
      { p: "Es gratis y no tienes que preparar nada técnico." },
      { boton: "Elegir mi hora" },
    ],
  },
  2: {
    asunto: (d) => varianteCorreo2(d.proceso).asunto,
    vistaPrevia: "Cómo se ve resuelto lo que hoy te quita horas.",
    cuerpo: (d) => [
      { p: "En el formulario nos contaste qué te quita más horas. Así se ve una automatización de ese tipo." },
      { p: varianteCorreo2(d.proceso).bloque },
      { p: "Cada empresa tiene su forma de trabajar. Por eso partimos con un diagnóstico y no con una herramienta." },
      { boton: conEmpresa(d, "Ver qué se puede hacer en {empresa}", "Ver qué se puede hacer en tu empresa") },
    ],
  },
  3: {
    asunto: (d) => ERRORES_CORREO_3[d.proceso ?? "otro"].asunto,
    vistaPrevia: "Antes de automatizar, conviene revisar esto.",
    cuerpo: (d) => [
      {
        p: "Cuando una empresa intenta automatizar, hay un error que se repite. No es de las personas: es del orden en que se hacen las cosas.",
      },
      { p: ERRORES_CORREO_3[d.proceso ?? "otro"].bloque },
      { p: "En el diagnóstico revisamos tu proceso antes de hablar de herramientas, justamente para no caer en esto." },
      { boton: "Revisar mi proceso en 30 minutos" },
    ],
  },
  4: {
    asunto: () => "¿Cuántas horas al mes se van en esto?",
    vistaPrevia: "Una cuenta de 1 minuto con los números de tu empresa.",
    cuerpo: (d) => [
      { p: "Pocas empresas saben cuánto tiempo les toma de verdad una tarea repetitiva. La cuenta es simple:" },
      { formula: "personas que la hacen × minutos al día × 20 días hábiles ÷ 60 = horas al mes" },
      { p: EJEMPLO_POR_TAMANO[d.tamano ?? "2-10"] },
      {
        p: "Es solo un ejemplo: tus números pueden ser otros. Lo importante es saber cuánto tiempo es, porque así se decide qué conviene automatizar primero.",
      },
      { p: "En el diagnóstico hacemos esa cuenta contigo para las 3 tareas que más horas te quitan." },
      { boton: "Hacer la cuenta con nosotros" },
    ],
  },
  5: {
    asunto: () => "Qué pasa en el diagnóstico (y qué no)",
    vistaPrevia: "Las preguntas que más nos hacen antes de agendar.",
    cuerpo: () => [
      { p: "Antes de agendar, casi todos tienen las mismas dudas. Aquí van las respuestas." },
      {
        pregunta: "¿Tengo que saber de tecnología?",
        respuesta: "No. Hablamos de cómo trabaja tu equipo, no de herramientas ni de código.",
      },
      {
        pregunta: "¿Qué tengo que preparar?",
        respuesta: "Nada. Si quieres, piensa en una o dos tareas que se repiten todas las semanas.",
      },
      {
        pregunta: "¿Me van a vender algo?",
        respuesta:
          "El diagnóstico es gratis y te llevas el plan igual. Si después quieres que te ayudemos a implementarlo, te contamos cómo y cuánto costaría, sin compromiso.",
      },
      {
        pregunta: "¿Tengo que mostrar datos de mis clientes?",
        respuesta:
          "No. Basta con que nos cuentes el proceso. Y una idea que sirve siempre: no pegues datos de clientes en una herramienta de IA sin revisar antes dónde quedan guardados.",
      },
      { pregunta: "¿Cuánto dura?", respuesta: "30 minutos, por videollamada, en el horario que elijas." },
      { boton: "Elegir mi hora" },
    ],
  },
  6: {
    asunto: () => "5 preguntas para saber si una tarea se puede automatizar",
    vistaPrevia: "Si respondes que sí a 3 o más, es una buena señal.",
    cuerpo: () => [
      { p: "Piensa en la tarea que más horas le quita a tu equipo y responde estas 5 preguntas:" },
      {
        lista: [
          "¿Se repite todas las semanas?",
          "¿Se hace casi siempre con los mismos pasos?",
          "¿Alguien copia datos de un lugar a otro para hacerla?",
          "¿Hay clientes esperando mientras se hace?",
          "Si la persona que la hace no está un día, ¿la tarea se atrasa?",
        ],
        ordenada: true,
      },
      {
        p: "Si respondiste que sí a 3 o más, es una buena señal: esa tarea probablemente se puede automatizar, al menos en parte. Es el criterio práctico que usamos para elegir por dónde partir.",
      },
      { p: "En el diagnóstico la revisamos contigo y te decimos por dónde empezar." },
      { boton: "Revisar mi tarea en 30 minutos" },
    ],
  },
  7: {
    asunto: (d) =>
      d.nombre ? `${d.nombre}, ¿lo dejamos para más adelante?` : "¿Dejamos tu diagnóstico para más adelante?",
    vistaPrevia: "Con este correo termina la serie sobre tu diagnóstico.",
    cuerpo: () => [
      {
        p: "Con este correo termina la serie sobre tu diagnóstico. Te dejamos una última idea: si tuvieras que elegir una sola tarea para dejar de hacer a mano este año, ¿cuál sería? Esa es casi siempre la que conviene automatizar primero.",
      },
      { p: "Si quieres revisarla con nosotros, la agenda sigue abierta:" },
      { boton: "Elegir mi hora" },
      {
        p: "Si hoy no es el momento, está bien. Puedes volver a este correo cuando quieras: el botón de arriba sigue funcionando. Si prefieres no recibir más correos nuestros, puedes darte de baja abajo con un clic.",
      },
    ],
  },
};

// ---------------------------------------------------------------------------------------------
// Armado en texto y en HTML
// ---------------------------------------------------------------------------------------------

const FIRMA = "Equipo iapro";

function escapar(texto: string): string {
  return texto
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const conDatos = (texto: string, d: DatosCorreo) => texto.replaceAll("{empresa}", d.empresa.trim());

const saludo = (d: DatosCorreo) => (d.nombre ? `Hola ${d.nombre}:` : "Hola:");

/** Pie legal literal (docs/email/secuencia-s1.md §1, «Remitente y pie»). */
function pieTexto(d: DatosCorreo): string[] {
  return [
    `Recibes este correo porque marcaste «${pasoContacto.marketing}» en el sitio de iapro. Si ya no quieres recibirlos, date de baja con un clic: ${d.enlaceBaja}`,
    `Política de privacidad: ${d.enlacePrivacidad} · Para ejercer tus derechos sobre tus datos, escribe a ${datosEmpresa.emailPrivacidad}.`,
    `${datosEmpresa.razonSocial} · ${datosEmpresa.domicilio}`,
  ];
}

function bloqueTexto(b: Bloque, d: DatosCorreo): string {
  if ("boton" in b) return `${conDatos(b.boton, d)}: ${d.enlaceAgenda}`;
  if ("lista" in b) return b.lista.map((item, i) => (b.ordenada ? `${i + 1}. ${item}` : `- ${item}`)).join("\n");
  if ("pregunta" in b) return `${b.pregunta}\n${b.respuesta}`;
  if ("formula" in b) return b.formula;
  return conDatos(b.negrita ? `${b.negrita} ${b.p}` : b.p, d);
}

const ESTILO_P = "margin:0 0 16px;font-size:16px;line-height:1.55;color:#1f2933";

function bloqueHtml(b: Bloque, d: DatosCorreo): string {
  if ("boton" in b) {
    return `<p style="margin:24px 0"><a href="${escapar(d.enlaceAgenda)}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;padding:12px 20px;border-radius:8px">${escapar(conDatos(b.boton, d))}</a></p>`;
  }
  if ("lista" in b) {
    const etiqueta = b.ordenada ? "ol" : "ul";
    const items = b.lista.map((item) => `<li style="margin:0 0 6px">${escapar(item)}</li>`).join("");
    return `<${etiqueta} style="${ESTILO_P};padding-left:22px">${items}</${etiqueta}>`;
  }
  if ("pregunta" in b) {
    return `<p style="${ESTILO_P}"><strong>${escapar(b.pregunta)}</strong><br>${escapar(b.respuesta)}</p>`;
  }
  if ("formula" in b) return `<p style="${ESTILO_P}"><strong>${escapar(b.formula)}</strong></p>`;
  const negrita = b.negrita ? `<strong>${escapar(b.negrita)}</strong> ` : "";
  return `<p style="${ESTILO_P}">${negrita}${escapar(conDatos(b.p, d))}</p>`;
}

function pieHtml(d: DatosCorreo): string {
  const estilo = "margin:0 0 8px;font-size:13px;line-height:1.5;color:#6b7280";
  return [
    `<p style="${estilo}">Recibes este correo porque marcaste «${escapar(pasoContacto.marketing)}» en el sitio de iapro. Si ya no quieres recibirlos, <a href="${escapar(d.enlaceBaja)}" style="color:#6b7280">date de baja con un clic</a>.</p>`,
    `<p style="${estilo}"><a href="${escapar(d.enlacePrivacidad)}" style="color:#6b7280">Política de privacidad</a> · Para ejercer tus derechos sobre tus datos, escribe a ${escapar(datosEmpresa.emailPrivacidad)}.</p>`,
    `<p style="${estilo}">${escapar(datosEmpresa.razonSocial)} · ${escapar(datosEmpresa.domicilio)}</p>`,
  ].join("");
}

/** Arma el correo `numero` (1 a 7) de la secuencia S1. */
export function armarCorreoS1(numero: number, d: DatosCorreo): CorreoArmado {
  const plantilla = PLANTILLAS[numero];
  if (!plantilla) throw new Error(`La secuencia S1 no tiene el correo ${numero}`);
  const bloques = plantilla.cuerpo(d);
  const asunto = plantilla.asunto(d);

  const texto = [saludo(d), ...bloques.map((b) => bloqueTexto(b, d)), FIRMA, "--", ...pieTexto(d)].join("\n\n");

  const html = [
    '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
    `<title>${escapar(asunto)}</title></head>`,
    '<body style="margin:0;padding:0;background:#f5f7fa">',
    `<div style="display:none;max-height:0;overflow:hidden">${escapar(plantilla.vistaPrevia)}</div>`,
    '<div style="max-width:560px;margin:0 auto;padding:28px 20px;background:#ffffff;font-family:Arial,Helvetica,sans-serif">',
    `<p style="${ESTILO_P}">${escapar(saludo(d))}</p>`,
    ...bloques.map((b) => bloqueHtml(b, d)),
    `<p style="${ESTILO_P}">${FIRMA}</p>`,
    '<hr style="border:none;border-top:1px solid #e5e7eb;margin:28px 0 16px">',
    pieHtml(d),
    "</div></body></html>",
  ].join("");

  return { asunto, vistaPrevia: plantilla.vistaPrevia, texto, html };
}

/**
 * Ayudantes de armado que reutiliza la secuencia SE de la oferta `escritura` (Spec RF-53, `email-escritura.ts`):
 * el escape, el saludo, los bloques y el pie legal son los mismos. Ningún texto de la S1 cambia por esto.
 */
export { ESTILO_P, FIRMA, bloqueHtml, bloqueTexto, escapar, pieHtml, pieTexto, saludo };
export type { Bloque };

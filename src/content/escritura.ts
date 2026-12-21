/**
 * Textos de la oferta «Escritura en un clic» (Spec §6).
 * Fuente literal: docs/embudo-escritura/01-diseno-construccion.md §12. Un texto se cambia allá y aquí, nunca solo aquí.
 * Posicionamiento fijo: el software del estudio escriturador; nunca «IA que redacta» ni proveedores de IA.
 */

import type { Pregunta } from "@/content/landing";
import type { MutuariasEscritura, OperacionesEscritura, PlazoEscritura, RolEscritura } from "@/lib/lead";

/** Ítem del menú del sitio que lleva a la landing (Spec RF-45). */
export const menuEscritura = { label: "Escritura en un clic", href: "/escritura" } as const;

/** Landing /escritura (Spec RF-45, diseño §12.1). */
export const landing = {
  metaTitulo: "Escritura en un clic · el software del estudio escriturador",
  metaDescripcion:
    "De 15 a 20 minutos a menos de 5 por escritura, con tu propia matriz y tu firma. Demo de 30 minutos o prueba gratis 14 días sin tarjeta.",
  titulo: "Tu escritura, con tu matriz, en menos de 5 minutos",
  subtitulo:
    "El sistema lee la ODE, la hoja resumen y la resolución; tú revisas campo a campo y apruebas. La escritura sale en Word con la plantilla de tu estudio. Nada sale sin tu firma.",
  botonDemo: "Agendar una demo de 30 minutos",
  botonPrueba: "Probar gratis 14 días",
  notaPrueba: "Sin tarjeta. Sin instalar nada.",
  entregablesTitulo: "Tres entregables, el mismo día",
  entregables: [
    {
      titulo: "Escritura",
      texto:
        "Crea la operación, sube la ODE, la hoja resumen y la resolución del subsidio. El sistema lee los datos y tú los confirmas uno a uno con el documento al lado.",
      tiempo: "Hoy: 15 a 20 minutos. Con el sistema: menos de 5.",
    },
    {
      titulo: "Visto bueno de notaría",
      texto: "Coteja el borrador que manda la notaría contra los datos que aprobaste y marca cada diferencia.",
      tiempo: "Hoy: 10 minutos. Con el sistema: menos de 5.",
    },
    {
      titulo: "Informe final",
      texto:
        "Al aprobar la escritura queda armado el informe; con el certificado del Conservador se leen fojas, número y año, y tú los confirmas.",
      tiempo: "Hoy: 10 a 15 minutos. Con el sistema: el mismo día en que llega el certificado.",
    },
  ],
  comoFuncionaTitulo: "Cómo funciona",
  pasos: [
    {
      titulo: "Crea la operación y sube los documentos",
      texto: "Mutuaria, proyecto y los archivos que ya tienes en la carpeta del comprador.",
    },
    {
      titulo: "Revisa campo a campo",
      texto: "Cada dato muestra de dónde salió. Lo que no está en los documentos queda en blanco, nunca inventado.",
    },
    {
      titulo: "Descarga tu escritura en Word",
      texto: "Con tu matriz, tus párrafos y tu formato. Queda guardada por comprador.",
    },
  ],
  paraQuienTitulo: "Para quién es",
  paraQuien: [
    "Estudios que escrituran mutuos hipotecarios para mutuarias y bancos",
    "Abogados titulares que quieren recuperar horas sin soltar el control de una cláusula",
    "Procuradores que hoy tipean lo que ya está en la ODE",
  ],
  paraQuienNoTitulo: "Para quién no es",
  paraQuienNo: [
    "Estudios que no hacen escrituras con mutuo hipotecario",
    "Quien busca una IA que redacte por él: aquí la plantilla es tuya y la firma también",
  ],
  resguardosTitulo: "Tu matriz, tu firma, tus datos",
  resguardos: [
    "La plantilla es la de tu estudio: se sube en Word y se valida",
    "Ningún documento sale sin tu aprobación; cada aprobación queda en la bitácora",
    "Tus datos son tuyos: se exportan completos cuando quieras y nada se usa para entrenar modelos",
    "Preparado para la Ley 21.719",
  ],
  preciosTitulo: "Planes desde $49.900 + IVA al mes",
  preciosTexto: "Se elige por operaciones al mes y se puede cambiar. Prueba gratis 14 días, sin tarjeta.",
  preciosBoton: "Ver planes y precios",
  faqTitulo: "Preguntas frecuentes",
  faq: [
    {
      pregunta: "¿La IA se puede equivocar?",
      respuesta:
        "La IA no redacta: lee los documentos y propone cada dato con su cita. Tú confirmas uno a uno, y los campos de criterio (estado civil, deslindes, superficies, resolución del subsidio) siempre exigen tu confirmación. Lo que no está en los documentos queda en blanco.",
    },
    {
      pregunta: "Mis escrituras cambian cada tres meses",
      respuesta:
        "Los párrafos, las mutuarias y los proyectos los edita tu propio estudio. Un cambio de ley o de criterio de un Conservador se aplica en minutos y rige para las operaciones siguientes.",
    },
    {
      pregunta: "¿Qué pasa con los datos de mis clientes?",
      respuesta:
        "Son del estudio. Se exportan completos cuando quieras, con retención configurable, baja y bitácora. Nada se usa para entrenar modelos.",
    },
    {
      pregunta: "Ya tengo mis formatos en Word",
      respuesta:
        "Exactamente. Tu matriz se sube en Word, el sistema la valida y la escritura sale en Word, en tu carpeta por comprador, como siempre.",
    },
    {
      pregunta: "¿Cuánto cuesta por escritura?",
      respuesta:
        "Según el plan, entre $3.500 y $4.300 por operación: menos del 5 % del honorario mínimo y menos que media hora de abogado. La prueba es gratis y sin tarjeta.",
    },
  ],
  cierreTitulo: "Mira tu propia operación en la demo",
  cierreTexto: "Trae una operación tuya y tu matriz: en 30 minutos ves la escritura salir con tu formato.",
} as const;

/**
 * Pantallas de descarte de la oferta (Spec RN-17, diseño §12.4). Misma forma que `descarte` de landing.ts.
 * Ofrecen los videos y la prueba gratis, nunca Instagram; el destino de cada botón lo arma `descarteEscritura`.
 */
export const descarte = {
  noEsParaTi: {
    titulo: "Esto es para estudios que escrituran mutuos hipotecarios",
    texto:
      "Escritura en un clic lee la ODE, la hoja resumen y la resolución de una operación con mutuo. Si tu trabajo es otro, igual puedes ver cómo funciona.",
    boton: "Ver cómo funciona",
  },
  noEsMomento: {
    titulo: "Cuando tengas la primera operación, aquí estamos",
    texto:
      "La demo rinde más con una operación tuya sobre la mesa. Mientras tanto puedes probar el sistema gratis 14 días con la operación de ejemplo.",
    boton: "Probar gratis 14 días",
  },
} as const;

/**
 * Flujo /escritura/empezar (Spec RF-46, diseño §12.2 y §12.5). Solo lo que cambia respecto de /empezar: el contacto,
 * el celular y el aviso «La agenda está en configuración» son los de landing.ts.
 */
export const flujo = {
  encabezado: {
    titulo: "Agenda tu demo de Escritura en un clic",
    texto:
      "Son 30 minutos por videollamada, con tu propia matriz si quieres. Antes, tres datos y cuatro preguntas para preparar la demo a tu medida.",
  },
  etiquetaEmpresa: "Estudio o empresa",
  agenda: {
    titulo: "Elige la hora de tu demo",
    texto: "Son 30 minutos por videollamada. Te llega la invitación a tu correo apenas reserves.",
    sinConfigurarTitulo: "La agenda está en configuración",
    sinConfigurarTexto:
      "Estamos terminando de configurar el calendario. Ya recibimos tus datos y te escribiremos para coordinar la hora de tu demo.",
  },
} as const;

/**
 * /escritura/gracias (Spec RF-49, diseño §12.5; «Cómo funciona» de §12.1 y «Ver el video» de §10). El 3.er paso nombra
 * el video: sin video, `armarGracias` lo quita (como /gracias, RF-10). `metaTitulo` es el título de la pestaña.
 */
export const gracias = {
  metaTitulo: "Listo, tu demo está agendada",
  titulo: "Listo, tu demo está agendada",
  pasos: [
    "Revisa tu correo: ahí está la invitación con el enlace de la videollamada.",
    "Ten a mano una operación tuya: la ODE, la hoja resumen y la resolución. Si quieres, también tu matriz en Word.",
    "Mientras tanto, mira cómo funciona en 3 minutos.",
  ],
  videoTitulo: "Cómo funciona",
  videoBoton: "Ver el video",
  boton: "Probar gratis 14 días mientras esperas",
} as const;

/**
 * /escritura/videos (Spec RF-56). Fuente literal distinta del resto del archivo: docs/embudo-escritura/04-prompts-v0.md
 * §5 (objeto `videos`); el botón de la fachada, «Ver el video», es el del diseño §10. Los botones de decisión usan
 * `landing.botonDemo` y `landing.botonPrueba`.
 */
export const videos = {
  titulo: "Mira Escritura en un clic funcionando",
  texto: "Dos videos con la pantalla real del sistema. Sin registro.",
  boton: "Ver el video",
  videos: [
    {
      titulo: "Cómo funciona Escritura en un clic",
      queVes:
        "Crear la operación, subir los documentos, revisar campo a campo y descargar la escritura en Word con tu matriz. Al final, el visto bueno de notaría y el informe final.",
      duracion: "3 minutos",
    },
    {
      titulo: "Cómo hacer una escritura, de principio a fin",
      queVes:
        "Una operación completa con la ODE, la hoja resumen y la resolución del subsidio, incluida la carga de tu matriz en Word y el cambio de un párrafo del mantenedor.",
      duracion: "7 minutos",
    },
  ],
} as const;

/** Las 4 preguntas de la oferta (Spec RF-46, diseño §12.3). Los `value` son los de `src/lib/lead.ts`. */
export const preguntas = {
  rol: {
    id: "rol",
    titulo: "¿Cuál es tu rol en el estudio?",
    opciones: [
      { value: "titular", label: "Abogado/a titular o socio/a" },
      { value: "abogado", label: "Abogado/a del estudio" },
      { value: "procurador", label: "Procurador/a o asistente" },
      { value: "otro", label: "Estudiante u otro" },
    ],
  } satisfies Pregunta<RolEscritura>,
  operaciones: {
    id: "operaciones",
    titulo: "¿Cuántas escrituras hacen al mes?",
    opciones: [
      { value: "1-5", label: "1 a 5" },
      { value: "6-15", label: "6 a 15" },
      { value: "16-40", label: "16 a 40" },
      { value: "41+", label: "Más de 40" },
      { value: "ninguna", label: "Ninguna todavía" },
    ],
  } satisfies Pregunta<OperacionesEscritura>,
  mutuarias: {
    id: "mutuarias",
    titulo: "¿Trabajan con mutuarias o bancos?",
    opciones: [
      { value: "si", label: "Sí, escrituramos para mutuarias o bancos" },
      { value: "a_veces", label: "A veces" },
      { value: "no", label: "No hago escrituras con mutuo hipotecario" },
    ],
  } satisfies Pregunta<MutuariasEscritura>,
  plazo: {
    id: "plazo",
    titulo: "¿Cuándo te gustaría empezar?",
    opciones: [
      { value: "este_mes", label: "Este mes" },
      { value: "1-3_meses", label: "En 1 a 3 meses" },
      { value: "explorando", label: "Solo estoy mirando" },
    ],
  } satisfies Pregunta<PlazoEscritura>,
} as const;

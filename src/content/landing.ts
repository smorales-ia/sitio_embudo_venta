/**
 * Todos los textos del embudo en un solo lugar.
 * Fuente: docs/decisiones-equipo.md (español de Chile, tuteo).
 * Los valores internos de las opciones deben calzar con las propiedades de HubSpot.
 */
import type { Plazo, Proceso, Rol, Tamano } from "@/lib/lead";

export const INSTAGRAM_URL = "https://instagram.com/iapro.cl";

export interface Opcion<V extends string> {
  value: V;
  label: string;
}

export interface Pregunta<V extends string> {
  id: string;
  titulo: string;
  opciones: readonly Opcion<V>[];
}

export const sitio = {
  nombre: "iapro",
  titulo: "Diagnóstico gratuito de automatización con IA",
  descripcion:
    "Videollamada gratis de 30 minutos: encontramos las 3 tareas que más horas le quitan a tu equipo, cómo la IA puede hacer cada una y por cuál conviene partir.",
} as const;

export const encabezado = {
  etiqueta: "Diagnóstico gratuito · 30 minutos · por videollamada",
  titular: "Descubre qué tareas de tu empresa puede hacer la IA por ti",
  // Variante B para el A/B del Peldaño 3 (todavía no se usa).
  titularVarianteB:
    "Tu equipo pierde horas en tareas que una IA ya puede hacer. Te mostramos cuáles.",
  subtitulo: "Revisamos contigo cómo trabaja tu empresa y te vas con un plan concreto:",
  // Lo que se lleva la persona, en 3 puntos (reemplaza el "te llevas los 3" que no se entendía).
  teLlevas: [
    "Las 3 tareas que más horas le quitan a tu equipo",
    "Cómo la IA puede hacer cada una",
    "Por cuál te conviene partir",
  ],
  publico: [
    "Inmobiliarias",
    "Estudios jurídicos y notarías",
    "Clínicas y consultas",
    "Distribuidoras",
    "Agencias y servicios",
  ],
  publicoLabel: "Para quién es",
} as const;

/**
 * Portada de iapro.cl (ruta /). Textos literales del «Banner en la portada» de
 * docs/contenido/perfil-instagram.md §6; la portada la decide docs/decisiones-equipo.md («Sitio caído»).
 */
export const portada = {
  titulo: "Descubre qué tareas de tu empresa puede hacer la IA por ti",
  texto:
    "En 30 minutos revisamos tus procesos contigo y te llevas los 3 que más horas te quitan, cómo automatizar cada uno y por dónde empezar.",
  boton: "Agendar mi diagnóstico gratis",
  lineaChica: "Gratis · 30 minutos · por videollamada. No es una demo de venta ni un curso.",
} as const;

export const progreso = {
  // "Paso 2 de 7"
  texto: (actual: number, total: number) => `Paso ${actual} de ${total}`,
} as const;

export const pasoContacto = {
  titulo: "¿A quién le enviamos la invitación?",
  campos: {
    nombre: { label: "Nombre", placeholder: "" },
    email: { label: "Email de trabajo", placeholder: "nombre@tuempresa.cl" },
    empresa: { label: "Empresa", placeholder: "" },
  },
  privacidad: {
    antes: "Acepto la ",
    link: "política de privacidad",
    despues: ".",
  },
  marketing: "Quiero recibir ideas y casos de automatización por email.",
  boton: "Continuar",
  // Campo trampa: los humanos no lo ven; los bots suelen llenarlo.
  trampa: "Sitio web (deja este campo vacío)",
  errores: {
    nombre: "Escribe tu nombre.",
    email: "Escribe un email válido, por ejemplo nombre@tuempresa.cl.",
    empresa: "Escribe el nombre de tu empresa.",
    privacidad: "Para continuar debes aceptar la política de privacidad.",
    resumen: "Revisa los campos marcados para continuar.",
  },
} as const;

// Pantalla del celular, solo para quien califica (Spec RF-24).
// Fuente: docs/decisiones-celular-recordatorios-email.md §1.
export const pasoCelular = {
  titulo: "Último paso antes de elegir tu hora",
  etiqueta: "Tu celular (WhatsApp)",
  ayuda:
    "Solo lo usamos para avisarte si hay que mover la reunión o si no logras entrar a la videollamada. Nada de publicidad.",
  boton: "Ver horarios disponibles",
  error: "Escribe un WhatsApp válido con código de país, por ejemplo +56 9 1234 5678.",
  prefijo: "+56 ",
  placeholder: "+56 9 1234 5678",
} as const;

export const preguntas = {
  rol: {
    id: "rol",
    titulo: "¿Cuál es tu rol?",
    opciones: [
      { value: "dueno", label: "Dueño/a o socio/a" },
      { value: "gerente", label: "Gerente o jefe/a de área" },
      { value: "empleado", label: "Trabajo en la empresa, sin decisión de compra" },
      { value: "estudiante", label: "Estudiante o quiero aprender IA para mí" },
    ],
  } satisfies Pregunta<Rol>,
  tamano: {
    id: "tamano",
    titulo: "¿Cuántas personas trabajan en tu empresa?",
    opciones: [
      { value: "1", label: "Solo yo" },
      { value: "2-10", label: "2 a 10" },
      { value: "11-50", label: "11 a 50" },
      { value: "51-200", label: "51 a 200" },
      { value: "200+", label: "Más de 200" },
    ],
  } satisfies Pregunta<Tamano>,
  proceso: {
    id: "proceso",
    titulo: "¿Qué te quita más horas hoy?",
    opciones: [
      { value: "atencion", label: "Responder clientes por WhatsApp o correo" },
      { value: "documentos", label: "Cotizaciones, contratos o documentos" },
      { value: "datos", label: "Ingresar datos y mantener planillas" },
      { value: "ventas", label: "Prospectar y hacer seguimiento de ventas" },
      { value: "contenido", label: "Crear contenido para redes" },
      { value: "otro", label: "Otra cosa" },
    ],
  } satisfies Pregunta<Proceso>,
  plazo: {
    id: "plazo",
    titulo: "¿Cuándo te gustaría tenerlo resuelto?",
    opciones: [
      { value: "este_mes", label: "Este mes" },
      { value: "1-3_meses", label: "En 1 a 3 meses" },
      { value: "3-6_meses", label: "En 3 a 6 meses" },
      { value: "explorando", label: "Solo estoy explorando" },
    ],
  } satisfies Pregunta<Plazo>,
} as const;

export const navegacion = {
  atras: "Atrás",
} as const;

export const pasoAgenda = {
  titulo: "Elige la hora de tu diagnóstico",
  texto: "Son 30 minutos por videollamada. Te llega la invitación a tu correo apenas reserves.",
  cargando: "Cargando la agenda…",
  sinConfigurarTitulo: "La agenda está en configuración",
  sinConfigurarTexto:
    "Estamos terminando de configurar el calendario. Ya recibimos tus datos y te escribiremos para coordinar la hora de tu diagnóstico.",
  iframeTitulo: "Calendario para agendar el diagnóstico",
} as const;

/** `/agendar`: el calendario al que lleva el botón de los correos de la secuencia S1 (Spec RF-38). */
export const agendaCorreo = {
  metaTitulo: "Elige la hora de tu diagnóstico",
  noValidoTitulo: "Este enlace ya no sirve",
  noValidoTexto:
    "Puede que esté incompleto. Responde las preguntas del diagnóstico y eliges tu hora al final: toma 1 minuto.",
  noValidoBoton: "Ir al diagnóstico",
} as const;

/** `/email/baja`: confirmar la baja del email marketing (Spec RF-37). */
export const bajaCorreo = {
  metaTitulo: "Dejar de recibir correos",
  titulo: "¿Dejas de recibir nuestros correos?",
  texto:
    "Te escribimos ideas y casos de automatización porque lo pediste al dejar tus datos. Si ya no te sirven, confírmalo aquí.",
  boton: "Sí, dejar de recibirlos",
  listoTitulo: "Listo, ya no te escribiremos",
  listoTexto:
    "Te sacamos de la lista. Si tienes un diagnóstico agendado, igual te llegan los recordatorios de esa reunión.",
  error: "No pudimos completar la baja. Inténtalo de nuevo en unos minutos o escríbenos a contacto@iapro.cl.",
  enlaceInvalido: "Este enlace no sirve para darte de baja. Escríbenos a contacto@iapro.cl y lo hacemos por ti.",
} as const;

export const descarte = {
  noEsParaTi: {
    titulo: "Este diagnóstico es para empresas",
    texto:
      "Lo diseñamos para dueños y equipos que quieren automatizar procesos de su negocio. Si quieres aprender a usar IA por tu cuenta, en nuestro Instagram publicamos casos y tutoriales cada semana.",
    boton: "Ver @iapro.cl",
  },
  noEsMomento: {
    titulo: "Todavía no es el momento, y está bien",
    texto:
      "El diagnóstico rinde más cuando hay un equipo y un plazo para implementar. Te dejamos ideas y casos para que veas qué es posible; cuando estés listo, vuelves a este mismo enlace.",
    boton: "Ver casos en Instagram",
  },
} as const;

export interface Logo {
  nombre: string;
  src: string;
}

export const gracias = {
  metaTitulo: "Diagnóstico agendado",
  titulo: "Listo, tu diagnóstico está agendado",
  pasos: {
    correo: "Revisa tu correo y acepta la invitación.",
    video: "Mira este video de 2 minutos antes de la llamada.",
    tarea: "Piensa en la tarea que más te gustaría dejar de hacer.",
  },
  videoTitulo: "Video antes de tu diagnóstico",
  pruebaSocial: {
    titulo: "Han automatizado procesos con iapro",
    // Vacío mientras no haya permisos de los clientes: la sección no se muestra.
    logos: [] as readonly Logo[],
  },
} as const;

export const cookies = {
  texto:
    "Usamos cookies de medición (Meta) para saber qué contenidos traen visitas, solo si las aceptas.",
  link: "Más información",
  aceptar: "Aceptar",
  rechazar: "Rechazar",
  regionLabel: "Preferencias de cookies",
} as const;

export const pie = {
  copyright: "© iapro",
  privacidad: "Privacidad",
  cookies: "Cookies",
  configurarCookies: "Configurar cookies",
} as const;

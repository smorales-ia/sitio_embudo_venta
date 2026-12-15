export const flujo = {
  encabezado: {
    titulo: 'Agenda tu demo de Escritura en un clic',
    texto:
      'Son 30 minutos por videollamada, con tu propia matriz si quieres. Antes, tres datos y cuatro preguntas para preparar la demo a tu medida.',
  },
  progreso: {
    prefijo: 'Paso',
    separador: 'de',
    total: 7,
  },
  contacto: {
    campos: {
      nombre: 'Tu nombre',
      email: 'Tu email de trabajo',
      estudio: 'Estudio o empresa',
    },
    privacidad: {
      antes: 'Acepto la ',
      enlace: 'política de privacidad',
      href: '/legal/privacidad',
    },
    novedades: 'Quiero recibir ideas y casos por correo',
    boton: 'Continuar',
  },
  preguntas: {
    rol: {
      titulo: '¿Cuál es tu rol en el estudio?',
      opciones: [
        { valor: 'titular', etiqueta: 'Abogado/a titular o socio/a' },
        { valor: 'abogado', etiqueta: 'Abogado/a del estudio' },
        { valor: 'procurador', etiqueta: 'Procurador/a o asistente' },
        { valor: 'otro', etiqueta: 'Estudiante u otro' },
      ],
    },
    operaciones: {
      titulo: '¿Cuántas escrituras hacen al mes?',
      opciones: [
        { valor: '1-5', etiqueta: '1 a 5' },
        { valor: '6-15', etiqueta: '6 a 15' },
        { valor: '16-40', etiqueta: '16 a 40' },
        { valor: '41+', etiqueta: 'Más de 40' },
        { valor: 'ninguna', etiqueta: 'Ninguna todavía' },
      ],
    },
    mutuarias: {
      titulo: '¿Trabajan con mutuarias o bancos?',
      opciones: [
        { valor: 'si', etiqueta: 'Sí, escrituramos para mutuarias o bancos' },
        { valor: 'a_veces', etiqueta: 'A veces' },
        { valor: 'no', etiqueta: 'No hago escrituras con mutuo hipotecario' },
      ],
    },
    plazo: {
      titulo: '¿Cuándo te gustaría empezar?',
      opciones: [
        { valor: 'este_mes', etiqueta: 'Este mes' },
        { valor: '1-3_meses', etiqueta: 'En 1 a 3 meses' },
        { valor: 'explorando', etiqueta: 'Solo estoy mirando' },
      ],
    },
  },
  navegacion: {
    atras: 'Atrás',
  },
  celular: {
    titulo: 'Último paso antes de elegir tu hora',
    etiqueta: 'Tu celular (WhatsApp)',
    ayuda:
      'Solo lo usamos para avisarte si hay que mover la reunión o si no logras entrar a la videollamada. Nada de publicidad.',
    boton: 'Ver horarios disponibles',
    placeholder: '+56 9 1234 5678',
  },
  agenda: {
    titulo: 'Elige la hora de tu demo',
    texto:
      'Son 30 minutos por videollamada. Te llega la invitación a tu correo apenas reserves.',
    marcador: 'Aquí va el calendario',
  },
  descarte: {
    noEsParaTi: {
      titulo: 'Esto es para estudios que escrituran mutuos hipotecarios',
      texto:
        'Escritura en un clic lee la ODE, la hoja resumen y la resolución de una operación con mutuo. Si tu trabajo es otro, igual puedes ver cómo funciona.',
      boton: 'Ver cómo funciona',
      href: '/escritura/videos',
      variante: 'primario',
    },
    noEsMomento: {
      titulo: 'Cuando tengas la primera operación, aquí estamos',
      texto:
        'La demo rinde más con una operación tuya sobre la mesa. Mientras tanto puedes probar el sistema gratis 14 días con la operación de ejemplo.',
      boton: 'Probar gratis 14 días',
      href: 'https://juridico.iapro.cl/crear-cuenta',
      variante: 'acento',
    },
  },
} as const

export type Opcion = { readonly valor: string; readonly etiqueta: string }

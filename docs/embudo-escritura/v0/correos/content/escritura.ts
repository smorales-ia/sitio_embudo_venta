export const producto = {
  nombre: 'Escritura en un clic',
} as const

export const remitente = {
  nombre: 'iapro',
} as const

export const pieLegal = {
  motivo: 'Recibes este correo porque dejaste tus datos en iapro.cl y aceptaste recibir ideas y casos.',
  dejarDeRecibir: 'Dejar de recibirlos',
  separador: ' · ',
  politicaPrivacidad: 'Política de privacidad',
  firma: 'iapro · Santiago, Chile',
} as const

export const avisoDemoProspecto = {
  asunto: 'Tu demo de Escritura en un clic quedó agendada',
  saludo: 'Hola {nombre}.',
  cuerpo:
    'Nos vemos el {fecha} a las {hora} (hora de Chile). Para que la demo sea con tu caso, ten a mano una operación: la ODE, la hoja resumen y la resolución del subsidio. Si quieres ver tu propia matriz funcionando, tenla en Word.',
  boton: 'Entrar a la videollamada',
  reprogramar: 'Si necesitas mover la hora: {reprogramar}',
} as const

export const avisoDemoDueno = {
  asunto: 'Demo agendada · {estudio} · {fecha} {hora}',
  campos: {
    nombre: 'Nombre',
    estudio: 'Estudio',
    email: 'Email',
    celular: 'Celular',
    rol: 'Rol',
    operacionesAlMes: 'Operaciones al mes',
    mutuarias: 'Mutuarias',
    plazo: 'Plazo',
    origen: 'Origen',
    videollamada: 'Videollamada',
    contactoCrm: 'Contacto en el CRM',
  },
} as const

export const secuenciaE1 = {
  asunto: 'Así sale una escritura en menos de 5 minutos',
  saludo: 'Hola {nombre}.',
  parrafo:
    'Según lo que nos contaste, hacen {operaciones} escrituras al mes. Hoy cada una toma de 15 a 20 minutos de tipeo. Con el sistema, menos de 5: la ODE, la hoja resumen y la resolución se leen solas y tú confirmas cada dato con el documento al lado.',
  boton: 'Agendar una demo',
} as const

export const secuenciaE3 = {
  asunto: 'Pruébalo con tu propia operación, gratis',
  parrafo:
    'Puedes crear tu cuenta y hacer una escritura real con tu matriz, gratis por 14 días y sin tarjeta. Si prefieres que te acompañemos, la demo sigue disponible.',
  botonAcento: 'Crear mi cuenta gratis',
  enlaceSecundario: 'Agendar una demo',
} as const

export const paginaCorreos = {
  titulo: 'Plantillas de correo',
  descripcion: 'Escritura en un clic · cada plantilla en HTML de 600 px y en texto plano.',
  indice: 'Plantillas',
  etiquetaRemitente: 'De',
  etiquetaAsunto: 'Asunto',
  etiquetaHtml: 'Versión HTML',
  etiquetaTextoPlano: 'Texto plano',
  plantillas: {
    avisoDemoProspecto: 'AvisoDemoProspecto',
    avisoDemoDueno: 'AvisoDemoDueno',
    secuenciaE1: 'SecuenciaE1',
    secuenciaE3: 'SecuenciaE3',
  },
} as const

export function rellenar(plantilla: string, valores: Record<string, string | number>): string {
  return plantilla.replace(/\{(\w+)\}/g, (coincidencia, clave: string) =>
    clave in valores ? String(valores[clave]) : coincidencia,
  )
}

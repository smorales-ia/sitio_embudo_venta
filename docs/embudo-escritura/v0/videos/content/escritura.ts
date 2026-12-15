export const marca = {
  nombre: 'iapro',
  producto: 'Escritura en un clic',
  inicioHref: '/escritura',
} as const

export const acciones = {
  agendar: {
    texto: 'Agendar una demo de 30 minutos',
    href: '/escritura/empezar',
  },
  probar: {
    texto: 'Probar gratis 14 días',
    href: 'https://juridico.iapro.cl/crear-cuenta',
  },
} as const

export const reproductor = {
  reproducir: 'Reproducir video',
  cargando: 'Aquí se carga el video',
} as const

export const videos = {
  titulo: 'Mira Escritura en un clic funcionando',
  texto: 'Dos videos con la pantalla real del sistema. Sin registro.',
  videos: [
    {
      titulo: 'Cómo funciona Escritura en un clic',
      queVes:
        'Crear la operación, subir los documentos, revisar campo a campo y descargar la escritura en Word con tu matriz. Al final, el visto bueno de notaría y el informe final.',
      duracion: '3 minutos',
    },
    {
      titulo: 'Cómo hacer una escritura, de principio a fin',
      queVes:
        'Una operación completa con la ODE, la hoja resumen y la resolución del subsidio, incluida la carga de tu matriz en Word y el cambio de un párrafo del mantenedor.',
      duracion: '7 minutos',
    },
  ],
} as const

export const pie = {
  marca: marca.nombre,
  producto: marca.producto,
} as const

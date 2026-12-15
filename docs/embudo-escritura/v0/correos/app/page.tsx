import { Boton, Texto, Titulo } from '@/components/ui'
import { VistaCorreo } from '@/components/escritura/vista-correo'
import {
  AvisoDemoProspecto,
  asuntoAvisoDemoProspecto,
  textoPlanoAvisoDemoProspecto,
  type AvisoDemoProspectoProps,
} from '@/components/correos/aviso-demo-prospecto'
import {
  AvisoDemoDueno,
  asuntoAvisoDemoDueno,
  textoPlanoAvisoDemoDueno,
  type AvisoDemoDuenoProps,
} from '@/components/correos/aviso-demo-dueno'
import {
  SecuenciaE1,
  asuntoSecuenciaE1,
  textoPlanoSecuenciaE1,
  type SecuenciaE1Props,
} from '@/components/correos/secuencia-e1'
import {
  SecuenciaE3,
  asuntoSecuenciaE3,
  textoPlanoSecuenciaE3,
  type SecuenciaE3Props,
} from '@/components/correos/secuencia-e3'
import { paginaCorreos as p, remitente } from '@/content/escritura'

// Datos de ejemplo ficticios: dominios reservados example.com, sin enlaces reales.
const pie = {
  enlaceBaja: 'https://example.com/baja',
  enlacePrivacidad: 'https://example.com/privacidad',
}

const ejemploProspecto: AvisoDemoProspectoProps = {
  ...pie,
  nombre: 'Camila',
  fecha: 'martes 12 de enero',
  hora: '10:30',
  enlace: 'https://example.com/videollamada',
  reprogramar: 'https://example.com/reprogramar',
}

const ejemploDueno: AvisoDemoDuenoProps = {
  ...pie,
  nombre: 'Camila Ejemplo',
  estudio: 'Estudio Ejemplo',
  email: 'camila@example.com',
  celular: '+56 9 0000 0000',
  rol: 'Socia',
  operacionesAlMes: '40',
  mutuarias: 'Banco Ejemplo',
  plazo: 'Este mes',
  origen: 'Formulario del sitio',
  fecha: '12-01',
  hora: '10:30',
  videollamada: 'https://example.com/videollamada',
  contactoCrm: 'https://example.com/crm/contacto',
}

const ejemploE1: SecuenciaE1Props = {
  ...pie,
  nombre: 'Camila',
  operaciones: 40,
  enlaceAgendar: 'https://example.com/agendar',
}

const ejemploE3: SecuenciaE3Props = {
  ...pie,
  nombre: 'Camila',
  enlaceCrearCuenta: 'https://example.com/crear-cuenta',
  enlaceAgendar: 'https://example.com/agendar',
}

const etiquetas = {
  etiquetaRemitente: p.etiquetaRemitente,
  remitente: remitente.nombre,
  etiquetaAsunto: p.etiquetaAsunto,
  etiquetaHtml: p.etiquetaHtml,
  etiquetaTextoPlano: p.etiquetaTextoPlano,
}

const indice = [
  { id: 'aviso-demo-prospecto', nombre: p.plantillas.avisoDemoProspecto },
  { id: 'aviso-demo-dueno', nombre: p.plantillas.avisoDemoDueno },
  { id: 'secuencia-e1', nombre: p.plantillas.secuenciaE1 },
  { id: 'secuencia-e3', nombre: p.plantillas.secuenciaE3 },
] as const

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-8 md:px-8 md:py-12">
      <header className="flex flex-col gap-4">
        <Titulo nivel={1}>{p.titulo}</Titulo>
        <Texto suave>{p.descripcion}</Texto>
        <nav aria-label={p.indice}>
          <ul className="flex flex-wrap gap-2">
            {indice.map((item) => (
              <li key={item.id}>
                <Boton variante="secundario" href={`#${item.id}`}>
                  {item.nombre}
                </Boton>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <VistaCorreo
        id={indice[0].id}
        nombrePlantilla={indice[0].nombre}
        asunto={asuntoAvisoDemoProspecto()}
        textoPlano={textoPlanoAvisoDemoProspecto(ejemploProspecto)}
        {...etiquetas}
      >
        <AvisoDemoProspecto {...ejemploProspecto} />
      </VistaCorreo>

      <VistaCorreo
        id={indice[1].id}
        nombrePlantilla={indice[1].nombre}
        asunto={asuntoAvisoDemoDueno(ejemploDueno)}
        textoPlano={textoPlanoAvisoDemoDueno(ejemploDueno)}
        {...etiquetas}
      >
        <AvisoDemoDueno {...ejemploDueno} />
      </VistaCorreo>

      <VistaCorreo
        id={indice[2].id}
        nombrePlantilla={indice[2].nombre}
        asunto={asuntoSecuenciaE1()}
        textoPlano={textoPlanoSecuenciaE1(ejemploE1)}
        {...etiquetas}
      >
        <SecuenciaE1 {...ejemploE1} />
      </VistaCorreo>

      <VistaCorreo
        id={indice[3].id}
        nombrePlantilla={indice[3].nombre}
        asunto={asuntoSecuenciaE3()}
        textoPlano={textoPlanoSecuenciaE3(ejemploE3)}
        {...etiquetas}
      >
        <SecuenciaE3 {...ejemploE3} />
      </VistaCorreo>
    </main>
  )
}

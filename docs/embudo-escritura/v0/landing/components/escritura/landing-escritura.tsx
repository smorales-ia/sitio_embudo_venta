import { enlaces, landing, sitio } from "@/content/escritura"
import { Encabezado } from "./encabezado"
import { HeroEscritura } from "./hero-escritura"
import { Entregables } from "./entregables"
import { ComoFunciona } from "./como-funciona"
import { ParaQuien } from "./para-quien"
import { Resguardos } from "./resguardos"
import { Precios } from "./precios"
import { PruebaSocial } from "./prueba-social"
import { Faq } from "./faq"
import { Cierre } from "./cierre"
import { Pie } from "./pie"

export function LandingEscritura() {
  const acciones = {
    botonDemo: landing.botonDemo,
    botonPrueba: landing.botonPrueba,
    notaPrueba: landing.notaPrueba,
    hrefDemo: enlaces.demo,
    hrefPrueba: enlaces.prueba,
  }

  return (
    <>
      <Encabezado
        marca={sitio.marca}
        marcaHref={sitio.marcaHref}
        menuEtiqueta={sitio.menuEtiqueta}
        menu={sitio.menu}
        actual="/escritura"
      />
      <main>
        <HeroEscritura
          titulo={landing.titulo}
          subtitulo={landing.subtitulo}
          {...acciones}
        />
        <Entregables
          titulo={landing.entregablesTitulo}
          entregables={landing.entregables}
        />
        <ComoFunciona titulo={landing.comoFuncionaTitulo} pasos={landing.pasos} />
        <ParaQuien
          titulo={landing.paraQuienTitulo}
          lista={landing.paraQuien}
          tituloNo={landing.paraQuienNoTitulo}
          listaNo={landing.paraQuienNo}
        />
        <Resguardos
          titulo={landing.resguardosTitulo}
          resguardos={landing.resguardos}
        />
        <Precios
          titulo={landing.preciosTitulo}
          texto={landing.preciosTexto}
          boton={landing.preciosBoton}
          href={enlaces.precios}
        />
        <PruebaSocial datos={landing.pruebaSocial} />
        <Faq titulo={landing.faqTitulo} preguntas={landing.faq} />
        <Cierre
          titulo={landing.cierreTitulo}
          texto={landing.cierreTexto}
          {...acciones}
        />
      </main>
      <Pie marca={sitio.marca} etiqueta={sitio.pieEtiqueta} enlaces={sitio.pie} />
    </>
  )
}

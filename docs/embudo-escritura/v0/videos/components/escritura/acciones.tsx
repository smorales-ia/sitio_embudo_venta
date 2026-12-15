import { Boton } from '@/components/ui'

type Accion = { texto: string; href: string }

export function Acciones({ agendar, probar }: { agendar: Accion; probar: Accion }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
      <Boton variante="primario" href={agendar.href}>
        {agendar.texto}
      </Boton>
      <Boton variante="acento" href={probar.href}>
        {probar.texto}
      </Boton>
    </div>
  )
}

export function Pie({ marca, producto }: { marca: string; producto: string }) {
  return (
    <footer className="border-t border-borde bg-superficie">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-1 px-4 py-6 text-sm text-texto-suave sm:flex-row sm:justify-between sm:px-6">
        <span className="font-bold text-texto">{marca}</span>
        <span>{producto}</span>
        {/* se muestra cuando exista el dato: enlaces legales y de contacto */}
      </div>
    </footer>
  )
}

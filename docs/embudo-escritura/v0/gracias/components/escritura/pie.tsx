export function Pie({ nombre }: { nombre: string }) {
  return (
    <footer className="border-t border-(--color-borde) bg-(--color-superficie)">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-2 px-4 py-6">
        <p className="text-sm font-semibold text-(--color-texto)">{nombre}</p>
        {/* // se muestra cuando exista el dato: enlaces legales y de contacto del pie de la landing */}
      </div>
    </footer>
  )
}

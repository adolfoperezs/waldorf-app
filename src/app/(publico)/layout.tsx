import { Sprout } from 'lucide-react'
import Link from 'next/link'

/** Marco de las paginas sin sesion: aire, una columna, movil primero. */
export default function LayoutPublico({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-barra px-6 py-4">
        <Link href="/" className="flex items-center gap-2 font-titulo text-xl text-white">
          <Sprout aria-hidden className="size-5 text-salvia-300" />
          Gestión Waldorf
        </Link>
      </header>

      <main className="flex flex-1 items-start justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md rounded-organico border border-borde bg-superficie p-6 shadow-elevado sm:p-8">
          {children}
        </div>
      </main>
    </div>
  )
}

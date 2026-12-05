import { Sprout } from 'lucide-react'

/**
 * Una pantalla entera para decir una sola cosa: no existe, algo fallo.
 * Sin datos de nadie ni detalles tecnicos: docs/PRIVACY.md prohibe datos
 * personales en mensajes de error, y el detalle no le sirve a quien lo lee.
 */
export function PantallaDeAviso({
  titulo,
  children,
  acciones,
}: {
  titulo: string
  children: React.ReactNode
  acciones: React.ReactNode
}) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-5 rounded-organico border border-borde bg-superficie p-8 text-center shadow-elevado">
        <Sprout aria-hidden className="mx-auto size-8 text-salvia-500" />
        <h1 className="font-titulo text-2xl text-primario-oscuro">{titulo}</h1>
        <div className="space-y-2 text-texto-suave">{children}</div>
        <div className="flex flex-wrap justify-center gap-3 pt-2">{acciones}</div>
      </div>
    </div>
  )
}

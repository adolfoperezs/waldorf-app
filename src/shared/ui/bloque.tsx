import { cn } from '@/shared/lib/utils'

/**
 * Una seccion de la pagina como bloque propio: cabecera con el titulo y,
 * debajo, el contenido sobre blanco. Separa visualmente las secciones, que
 * sueltas sobre el lienzo se leian como una sola cosa.
 */
export function Bloque({
  titulo,
  accion,
  sinRelleno = false,
  className,
  children,
}: {
  titulo: string
  /** Un enlace o boton a la derecha del titulo. */
  accion?: React.ReactNode
  /** Para listas que llegan hasta el borde del bloque. */
  sinRelleno?: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <section
      className={cn(
        'overflow-hidden rounded-organico border border-borde bg-superficie shadow-reposo',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-borde bg-crema-50 px-5 py-3.5">
        <h2 className="font-titulo text-lg">{titulo}</h2>
        {accion}
      </div>
      <div className={sinRelleno ? undefined : 'p-5'}>{children}</div>
    </section>
  )
}

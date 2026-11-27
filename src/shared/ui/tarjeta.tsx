import { cn } from '@/shared/lib/utils'

/**
 * Superficie de contenido: blanca sobre el lienzo, con borde y una sombra
 * tenue para que se despegue del fondo. Sin sombras duras ni gradientes.
 */
export function Tarjeta({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'rounded-organico border border-borde bg-superficie p-5 shadow-reposo',
        className,
      )}
      {...props}
    />
  )
}

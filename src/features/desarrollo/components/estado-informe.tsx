import { cn } from '@/shared/lib/utils'

const ESTADO = {
  borrador: { texto: 'Borrador', clase: 'bg-crema-200 text-tierra-700' },
  en_revision: { texto: 'En revisión', clase: 'bg-crema-200 text-tierra-700' },
  emitido: { texto: 'Emitido, sin compartir', clase: 'bg-ocre-100 text-ocre-700' },
  compartido: { texto: 'Compartido con la familia', clase: 'bg-salvia-100 text-salvia-700' },
} as const

/** En que punto de su vida esta un informe. */
export function EstadoInforme({
  estado,
  reemplazado = false,
}: {
  estado: keyof typeof ESTADO
  reemplazado?: boolean
}) {
  const e = reemplazado ? { texto: 'Reemplazado', clase: 'bg-crema-200 text-texto-suave' } : ESTADO[estado]
  return (
    <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-xs font-medium', e.clase)}>
      {e.texto}
    </span>
  )
}

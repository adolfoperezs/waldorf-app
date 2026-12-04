import Link from 'next/link'

/**
 * La franja que acompana a quien recorre la escuela de demostracion: que
 * los datos son inventados y por donde se cambia de vista.
 */
export function AvisoDeDemo() {
  return (
    <p className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-organico border border-ocre-300 bg-ocre-100 px-4 py-3 text-sm">
      <span>
        <strong className="font-semibold">Demostración.</strong> Todo lo que ves aquí es
        inventado: ninguna familia es real.
      </span>
      <Link href="/demostracion" className="font-medium text-primario-oscuro underline">
        Cambiar de vista
      </Link>
    </p>
  )
}

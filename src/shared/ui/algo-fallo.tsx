'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { Boton, clasesBoton } from './boton'
import { PantallaDeAviso } from './pantalla-de-aviso'

/**
 * Lo que se ve cuando una pantalla falla. Lo usan los `error.tsx`.
 *
 * No muestra `error.message`: puede arrastrar datos de una fila. El `digest`
 * es un codigo opaco de Next que permite encontrar el error en los registros
 * del servidor sin revelar nada.
 */
export function AlgoFallo({
  error,
  retry,
  inicio = '/',
}: {
  error: Error & { digest?: string }
  retry: () => void
  inicio?: string
}) {
  useEffect(() => {
    console.error('Error de pantalla', error.digest ?? '(sin codigo)')
  }, [error])

  return (
    <PantallaDeAviso
      titulo="Algo no salió bien"
      acciones={
        <>
          <Boton onClick={() => retry()}>Intentar de nuevo</Boton>
          <Link href={inicio} className={clasesBoton('suave')}>
            Ir al inicio
          </Link>
        </>
      }
    >
      <p>No pudimos mostrar esta pantalla. Lo que ya guardaste sigue guardado.</p>
      <p className="text-sm">
        Si la conexión está débil, espera un momento y vuelve a intentar.
        {error.digest && (
          <>
            {' '}
            Si sigue pasando, avisa a la escuela con este código:{' '}
            <span className="font-medium text-texto">{error.digest}</span>
          </>
        )}
      </p>
    </PantallaDeAviso>
  )
}

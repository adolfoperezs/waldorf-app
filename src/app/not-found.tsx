import Link from 'next/link'
import { clasesBoton } from '@/shared/ui/boton'
import { PantallaDeAviso } from '@/shared/ui/pantalla-de-aviso'

/**
 * "No existe" y "no tienes acceso" se ven igual, a proposito: desde fuera no
 * se debe poder saber si una escuela o una pagina existe (ver cargarEscuela).
 */
export default function NoEncontrado() {
  return (
    <PantallaDeAviso
      titulo="No encontramos esta página"
      acciones={
        <Link href="/" className={clasesBoton('primario')}>
          Ir al inicio
        </Link>
      }
    >
      <p>
        Puede que el enlace esté mal escrito, que la página ya no exista o que no
        tengas acceso a ella con esta cuenta.
      </p>
    </PantallaDeAviso>
  )
}

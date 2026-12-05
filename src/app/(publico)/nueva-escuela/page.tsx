import Link from 'next/link'
import { soyAdminPlataforma } from '@/features/plataforma/queries/plataforma'
import { FormularioNuevaEscuela } from '@/features/tenencia/components/formulario-nueva-escuela'
import { clasesBoton } from '@/shared/ui/boton'

/**
 * Alta de una escuela. Solo la administracion de la plataforma (0017).
 * Esconder el formulario es cortesia: quien decide es crear_escuela.
 */
export default async function PaginaNuevaEscuela() {
  if (!(await soyAdminPlataforma())) {
    return (
      <div className="space-y-6">
        <h1 className="font-titulo text-2xl text-primario-oscuro">Sumar una escuela</h1>
        <p className="text-texto-suave">
          Las escuelas las da de alta la administración de la plataforma. Si tu escuela
          quiere usar el sistema, escríbenos y la creamos contigo.
        </p>
        <p className="text-texto-suave">
          Si tu escuela ya está y te invitaron, abre el enlace que te mandaron.
        </p>
        <Link href="/" className={clasesBoton('suave')}>
          Volver al inicio
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="font-titulo text-2xl text-primario-oscuro">Dar de alta una escuela</h1>
      <p className="text-texto-suave">
        Quedarás como su primer administrador máster. Después invita a las personas de
        la escuela, dale el rol de máster a dos de ellas y, si no vas a operarla,
        retírate: la escuela necesita siempre al menos dos.
      </p>

      <FormularioNuevaEscuela />
    </div>
  )
}

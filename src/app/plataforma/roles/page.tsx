import Link from 'next/link'
import {
  MATRIZ,
  NOMBRE_ALCANCE,
  ORDEN_DE_ROLES,
  type Alcance,
} from '@/features/plataforma/lib/matriz'
import { DESCRIPCION_ROL, NOMBRE_ROL } from '@/features/tenencia/lib/roles'
import { cn } from '@/shared/lib/utils'
import { Bloque } from '@/shared/ui/bloque'
import { Tarjeta } from '@/shared/ui/tarjeta'

const CLASE: Record<Alcance, string> = {
  gestiona: 'bg-salvia-100 text-salvia-700',
  ve: 'bg-crema-200 text-tierra-700',
  propio: 'bg-ocre-100 text-ocre-700',
  no: 'text-tierra-300',
}

/**
 * Roles y permisos: que puede hacer cada rol en una escuela.
 *
 * Se MUESTRA, no se edita. Los permisos son politicas de la base de datos,
 * probadas una por una; volverlos editables desde una pantalla es reescribir
 * la seguridad entera (PRP-005). Lo que cambia en el dia a dia es que rol
 * tiene cada persona, y eso se hace en Personas.
 */
export default function PaginaRoles() {
  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="font-titulo text-3xl">Roles y permisos</h1>
        <p className="text-texto-suave">
          Qué puede hacer cada rol dentro de una escuela. Para cambiar el rol de una
          persona, ve a{' '}
          <Link href="/plataforma/personas" className="text-acento underline">
            Personas
          </Link>
          .
        </p>
      </header>

      <Tarjeta className="space-y-2 border-l-4 border-l-ocre-500">
        <p className="font-titulo text-lg text-primario-oscuro">
          Los permisos se ven aquí, pero no se editan
        </p>
        <p className="text-sm text-texto-suave">
          Cada casilla de esta tabla es una regla escrita en la base de datos y probada:
          es lo que garantiza que una familia no vea los datos de otra. Hacerlas editables
          con un clic permitiría abrir por error los datos de los niños. Lo que sí se
          ajusta por escuela: qué rol tiene cada persona, a qué grupo o familia pertenece,
          y qué comisión ve el panel económico.
        </p>
      </Tarjeta>

      <Bloque titulo="Los roles">
        <dl className="grid gap-4 sm:grid-cols-2">
          {ORDEN_DE_ROLES.map((rol) => (
            <div key={rol}>
              <dt className="font-medium">{NOMBRE_ROL[rol]}</dt>
              <dd className="text-sm text-texto-suave">{DESCRIPCION_ROL[rol]}</dd>
            </div>
          ))}
        </dl>
      </Bloque>

      {MATRIZ.map((seccion) => (
        <Bloque key={seccion.grupo} titulo={seccion.grupo} sinRelleno>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[64rem] border-collapse text-sm">
              <thead>
                <tr className="border-b border-borde text-left">
                  <th scope="col" className="px-5 py-3 font-medium text-texto-suave">
                    Qué
                  </th>
                  {ORDEN_DE_ROLES.map((rol) => (
                    <th
                      key={rol}
                      scope="col"
                      className="px-2 py-3 text-center text-xs font-medium text-texto-suave"
                    >
                      {NOMBRE_ROL[rol]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-borde">
                {seccion.filas.map((fila) => (
                  <tr key={fila.que}>
                    <th scope="row" className="px-5 py-3 text-left font-normal">
                      <span className="font-medium">{fila.que}</span>
                      {fila.nota && (
                        <span className="block text-xs text-texto-suave">{fila.nota}</span>
                      )}
                    </th>
                    {ORDEN_DE_ROLES.map((rol) => {
                      const alcance = fila.alcance[rol]
                      return (
                        <td key={rol} className="px-2 py-3 text-center">
                          <span
                            className={cn(
                              'inline-block rounded-full px-2 py-0.5 text-xs font-medium',
                              CLASE[alcance],
                            )}
                          >
                            {alcance === 'no' ? '—' : NOMBRE_ALCANCE[alcance]}
                          </span>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Bloque>
      ))}

      <p className="text-sm text-texto-suave">
        <strong className="text-texto">Gestiona</strong>: crea, cambia y quita.{' '}
        <strong className="text-texto">Ve</strong>: solo lee.{' '}
        <strong className="text-texto">Lo suyo</strong>: solo lo de su grupo, su familia o
        su comisión.
      </p>
    </div>
  )
}

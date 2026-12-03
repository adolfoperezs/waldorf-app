import Link from 'next/link'
import { escuelasDePlataforma } from '@/features/plataforma/queries/plataforma'
import { Bloque } from '@/shared/ui/bloque'

/** El estado de la plataforma de un vistazo. Conteos, nunca contenido de una escuela. */
export default async function PaginaPlataforma() {
  const escuelas = await escuelasDePlataforma()
  const activas = escuelas.filter((e) => e.activa)
  const suma = (campo: 'miembros' | 'familias' | 'ninos') =>
    activas.reduce((total, e) => total + e[campo], 0)

  const indicadores = [
    { etiqueta: 'Escuelas activas', valor: activas.length },
    { etiqueta: 'Personas en escuelas', valor: suma('miembros') },
    { etiqueta: 'Familias', valor: suma('familias') },
    { etiqueta: 'Niños y niñas', valor: suma('ninos') },
  ]

  return (
    <div className="space-y-6">
      <header className="space-y-2 rounded-organico bg-primario-oscuro p-6 text-white shadow-elevado sm:p-8">
        <p className="text-sm font-semibold tracking-wide text-tierra-200 uppercase">
          Administración de la plataforma
        </p>
        <h1 className="font-titulo text-3xl text-white">Todas las escuelas</h1>
        <p className="max-w-2xl text-sm text-tierra-200">
          Desde aquí se gobiernan las cuentas, los roles y las escuelas. No se ve por
          dentro lo que una escuela guarda: para entrar a una hay que asignarse un rol en
          ella, y eso queda a la vista de su administración.
        </p>
      </header>

      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {indicadores.map((i) => (
          <li
            key={i.etiqueta}
            className="rounded-organico border border-borde bg-superficie p-5 shadow-reposo"
          >
            <p className="font-titulo text-3xl text-primario-oscuro">{i.valor}</p>
            <p className="text-sm text-texto-suave">{i.etiqueta}</p>
          </li>
        ))}
      </ul>

      <Bloque
        titulo="Escuelas"
        sinRelleno
        accion={
          <Link href="/plataforma/escuelas" className="text-sm text-acento underline">
            Gestionar
          </Link>
        }
      >
        <ul className="divide-y divide-borde">
          {escuelas.map((e) => (
            <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-3.5">
              <span className="font-medium">
                {e.nombre}
                {!e.activa && (
                  <span className="ml-2 rounded-full bg-crema-200 px-2 py-0.5 text-xs text-texto-suave">
                    Dada de baja
                  </span>
                )}
              </span>
              <span className="text-sm text-texto-suave">
                {e.miembros} personas · {e.familias} familias · {e.ninos} niños
              </span>
            </li>
          ))}
        </ul>
      </Bloque>
    </div>
  )
}

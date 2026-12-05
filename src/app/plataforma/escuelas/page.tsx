import { Download } from 'lucide-react'
import Link from 'next/link'
import { cambiarEstadoDeEscuela } from '@/features/plataforma/actions/plataforma'
import { escuelasDePlataforma } from '@/features/plataforma/queries/plataforma'
import { cn } from '@/shared/lib/utils'
import { clasesBoton } from '@/shared/ui/boton'
import { BotonAccion } from '@/shared/ui/boton-accion'
import { Tarjeta } from '@/shared/ui/tarjeta'

/**
 * Las escuelas de la plataforma: conteos, respaldo y baja.
 *
 * Dar de baja no borra nada: la escuela deja de existir para sus miembros
 * hasta que se reactive (hay obligaciones de conservacion, docs/PRIVACY.md).
 */
export default async function PaginaEscuelasDePlataforma() {
  const escuelas = await escuelasDePlataforma()

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-titulo text-3xl">Escuelas</h1>
          <p className="text-texto-suave">
            {escuelas.length} {escuelas.length === 1 ? 'escuela' : 'escuelas'} en la plataforma.
            Solo desde aquí se da de alta una nueva.
          </p>
        </div>
        <Link href="/nueva-escuela" className={clasesBoton('primario')}>
          Dar de alta una escuela
        </Link>
      </header>

      <ul className="space-y-4">
        {escuelas.map((e) => (
          <li key={e.id}>
            <Tarjeta className={cn('space-y-4', !e.activa && 'opacity-80')}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-titulo text-xl">{e.nombre}</h2>
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-xs font-medium',
                        e.activa ? 'bg-salvia-100 text-salvia-700' : 'bg-crema-200 text-texto-suave',
                      )}
                    >
                      {e.activa ? 'Activa' : 'Dada de baja'}
                    </span>
                  </div>
                  <p className="text-sm text-texto-suave">
                    /{e.slug} · {e.pais} · creada el{' '}
                    {new Intl.DateTimeFormat('es', { dateStyle: 'long' }).format(new Date(e.creada))}
                  </p>
                </div>
                {e.soy_miembro && e.activa && (
                  <Link href={`/${e.slug}`} className={clasesBoton('suave')}>
                    Entrar
                  </Link>
                )}
              </div>

              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ['Personas', e.miembros],
                  ['Familias', e.familias],
                  ['Niños y niñas', e.ninos],
                  ['Grupos', e.grupos],
                ].map(([etiqueta, valor]) => (
                  <div key={etiqueta} className="rounded-suave bg-crema-50 px-3 py-2">
                    <dd className="font-titulo text-xl text-primario-oscuro">{valor}</dd>
                    <dt className="text-xs text-texto-suave">{etiqueta}</dt>
                  </div>
                ))}
              </dl>

              <div className="flex flex-wrap items-center gap-3 border-t border-borde pt-4">
                <a
                  href={`/plataforma/escuelas/${e.id}/respaldo`}
                  download
                  className={clasesBoton('suave')}
                >
                  <Download aria-hidden className="size-4" />
                  Descargar respaldo
                </a>
                <BotonAccion
                  accion={cambiarEstadoDeEscuela.bind(null, e.id, !e.activa)}
                  variante="fantasma"
                >
                  {e.activa ? 'Dar de baja' : 'Reactivar'}
                </BotonAccion>
              </div>

              {!e.soy_miembro && (
                <p className="text-sm text-texto-suave">
                  No eres parte de esta escuela, así que no ves lo que guarda. Para entrar,
                  asígnate un rol desde Personas: queda en la auditoría de la escuela.
                </p>
              )}
            </Tarjeta>
          </li>
        ))}
      </ul>

      <p className="text-sm text-texto-suave">
        El respaldo es un archivo con todos los datos de la escuela, incluidos los de los
        niños. Cada descarga queda registrada. Guárdalo en un lugar seguro.
      </p>
    </div>
  )
}

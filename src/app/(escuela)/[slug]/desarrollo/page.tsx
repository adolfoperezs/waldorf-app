import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ninosDeMiFamilia } from '@/features/comunidad/queries/comunidad'
import { informesDeMisHijos } from '@/features/desarrollo/queries/informes'
import { formatearDia } from '@/features/ritmo/lib/fechas'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { Bloque } from '@/shared/ui/bloque'

/**
 * La linea de tiempo del desarrollo de cada hijo: todos los informes que sus
 * maestras han compartido, anio tras anio, con el enlace a cada uno. Es la
 * biografia escolar del nino (DOMAIN §3).
 *
 * Solo lo compartido, y solo de los hijos de quien mira: lo decide
 * informes_de_mis_hijos (0013), que tambien registra la consulta.
 */
export default async function PaginaDesarrollo({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { escuela } = await cargarEscuela(slug)

  const [hijos, informes] = await Promise.all([
    ninosDeMiFamilia(escuela.id),
    informesDeMisHijos(escuela.id),
  ])
  if (hijos.length === 0) notFound()

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="font-titulo text-3xl">Su desarrollo</h1>
        <p className="text-texto-suave">
          Los informes que las maestras han compartido, del más reciente al más antiguo.
          Quedan aquí mientras {hijos.length === 1 ? hijos[0].nombre : 'tus hijos'} esté
          {hijos.length === 1 ? '' : 'n'} en la escuela.
        </p>
      </header>

      {hijos.map((hijo) => {
        const suyos = informes.filter((i) => i.nino_id === hijo.id)
        const anios = [...new Set(suyos.map((i) => i.fecha.slice(0, 4)))]

        return (
          <Bloque
            key={hijo.id}
            titulo={hijo.nombre}
            accion={
              <span className="text-sm text-texto-suave">
                {suyos.filter((i) => i.vigente).length}{' '}
                {suyos.filter((i) => i.vigente).length === 1 ? 'informe' : 'informes'}
              </span>
            }
          >
            {suyos.length === 0 ? (
              <p className="text-texto-suave">
                Todavía no hay informes compartidos. Cuando su maestra comparta uno, va a
                aparecer aquí.
              </p>
            ) : (
              <div className="space-y-8">
                {anios.map((anio) => (
                  <section key={anio} aria-label={`Año ${anio}`}>
                    <h3 className="mb-3 font-titulo text-2xl text-primario-oscuro">{anio}</h3>
                    {/* La linea: un borde a la izquierda y un punto por informe. */}
                    <ol className="space-y-4 border-l-2 border-borde pl-6">
                      {suyos
                        .filter((i) => i.fecha.startsWith(anio))
                        .map((informe) => (
                          <li key={informe.id} className="relative">
                            <span
                              aria-hidden
                              className={
                                informe.vigente
                                  ? 'absolute top-5 -left-[1.9rem] size-3 rounded-full border-2 border-superficie bg-ocre-500'
                                  : 'absolute top-5 -left-[1.9rem] size-3 rounded-full border-2 border-superficie bg-tierra-300'
                              }
                            />
                            <Link
                              href={`/${slug}/informes/${informe.id}`}
                              className={
                                informe.vigente
                                  ? 'block rounded-organico border border-borde bg-crema-50 p-4 transition duration-200 hover:-translate-y-0.5 hover:bg-superficie hover:shadow-elevado'
                                  : 'block rounded-organico border border-dashed border-borde p-4 opacity-70 transition hover:opacity-100'
                              }
                            >
                              <p className="text-xs font-semibold tracking-wide text-texto-suave uppercase">
                                {formatearDia(informe.fecha, escuela.idioma, {
                                  day: 'numeric',
                                  month: 'long',
                                })}
                              </p>
                              <p className="font-titulo text-lg text-primario-oscuro">
                                {informe.titulo}
                              </p>
                              <p className="text-sm text-texto-suave">
                                {[informe.grupo, informe.autor].filter(Boolean).join(' · ')}
                                {!informe.vigente && ' · versión anterior, ya corregida'}
                              </p>
                            </Link>
                          </li>
                        ))}
                    </ol>
                  </section>
                ))}
              </div>
            )}
          </Bloque>
        )
      })}
    </div>
  )
}

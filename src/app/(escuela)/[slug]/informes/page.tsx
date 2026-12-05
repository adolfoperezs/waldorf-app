import { Plus } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { IconoCiclo } from '@/features/comunidad/components/chip-ciclo'
import { gruposConCiclo, idsDeMisGrupos } from '@/features/comunidad/queries/comunidad'
import { crearInforme } from '@/features/desarrollo/actions/informes'
import { EstadoInforme } from '@/features/desarrollo/components/estado-informe'
import { FormularioNuevoInforme } from '@/features/desarrollo/components/formularios-informe'
import { informesDeGrupo, ninosDeMiGrupo } from '@/features/desarrollo/queries/informes'
import { formatearDia, hoyEnEscuela } from '@/features/ritmo/lib/fechas'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { clasesAcento } from '@/shared/design/acentos'
import { cn } from '@/shared/lib/utils'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { Bloque } from '@/shared/ui/bloque'
import { PanelLateral } from '@/shared/ui/panel-lateral'
import { Tarjeta } from '@/shared/ui/tarjeta'

/**
 * Informes de desarrollo, para quien los escribe: los ninos del grupo y los
 * informes de cada uno.
 *
 * La maestra ve los grupos donde ensena (un reemplazo no cuenta); el colegio
 * de maestros, todos. Ni el administrador master ni la administracion entran:
 * los informes son nivel Sensible (docs/PRIVACY.md) y lo decide la base, no
 * esta pagina (0013, 0016).
 */
export default async function PaginaInformes({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ grupo?: string }>
}) {
  const { slug } = await params
  const busqueda = await searchParams
  const { escuela, roles } = await cargarEscuela(slug)

  const esColegio = roles.includes('colegio_maestros')
  const esMaestro = roles.some((r) => r === 'maestro_guia' || r === 'maestro_especialidad')
  if (!esColegio && !esMaestro) notFound()

  const supabase = await crearClienteServidor()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) notFound()

  const hoy = hoyEnEscuela(escuela.zona_horaria)
  const [todos, idsMios] = await Promise.all([
    gruposConCiclo(escuela.id),
    idsDeMisGrupos(escuela.id, user.id, hoy, { sinReemplazos: true }),
  ])
  const mios = new Set(idsMios)
  const grupos = esColegio ? todos : todos.filter((g) => mios.has(g.id))

  if (grupos.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="font-titulo text-3xl">Informes de desarrollo</h1>
        <Tarjeta>
          <p className="text-texto-suave">
            Todavía no tienes un grupo a cargo. Cuando te asignen a uno, aquí vas a
            escribir los informes de sus niños.
          </p>
        </Tarjeta>
      </div>
    )
  }

  const grupo = grupos.find((g) => g.id === busqueda.grupo) ?? grupos.find((g) => mios.has(g.id)) ?? grupos[0]
  const ensenoAqui = mios.has(grupo.id)

  // Dos lecturas auditadas: los ninos (solo si ensena aqui) y sus informes.
  const [ninos, informes] = await Promise.all([
    ensenoAqui ? ninosDeMiGrupo(grupo.id) : Promise.resolve([]),
    informesDeGrupo(grupo.id),
  ])

  const ctx = { slug: escuela.slug }
  const anio = hoy.slice(0, 4)

  // Quien ensena en el grupo ve a todos sus ninos, tengan o no informes. El
  // colegio ve solo a los ninos que ya tienen alguno.
  const filas = ensenoAqui
    ? ninos.map((n) => ({ id: n.id, nombre: `${n.nombre} ${n.apellidos}` }))
    : [...new Map(informes.map((i) => [i.nino_id, i.nino])).entries()]
        .map(([id, nombre]) => ({ id, nombre }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="font-titulo text-3xl">Informes de desarrollo</h1>
        <p className="text-texto-suave">
          El relato de cómo crece cada niño. Se escribe, se emite y se comparte con su
          familia, que lo guarda en la línea de tiempo de su hijo.
        </p>
      </header>

      {grupos.length > 1 && (
        <nav aria-label="Grupos" className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1">
          {grupos.map((g) => {
            const activo = g.id === grupo.id
            const clases = clasesAcento(g.ciclo?.acento)
            return (
              <Link
                key={g.id}
                href={`/${slug}/informes?grupo=${g.id}`}
                aria-current={activo ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border-2 px-4 text-sm transition duration-200',
                  activo
                    ? cn('bg-superficie font-semibold shadow-elevado', clases.borde)
                    : 'border-borde text-texto-suave hover:bg-superficie',
                )}
              >
                <IconoCiclo modalidad={g.ciclo?.modalidad} className={activo ? clases.texto : undefined} />
                {g.nombre}
              </Link>
            )
          })}
        </nav>
      )}

      {!ensenoAqui && (
        <p className="rounded-organico border border-borde bg-superficie p-4 text-sm text-texto-suave shadow-reposo">
          Ves este grupo como parte del colegio de maestros: puedes leer sus informes.
          Los escriben las maestras del grupo.
        </p>
      )}

      {filas.length === 0 ? (
        <Tarjeta>
          <p className="text-texto-suave">
            {ensenoAqui
              ? 'Este grupo todavía no tiene niños.'
              : 'Este grupo todavía no tiene informes.'}
          </p>
        </Tarjeta>
      ) : (
        <div className="space-y-4">
          {filas.map((nino) => {
            const suyos = informes.filter((i) => i.nino_id === nino.id)
            return (
              <Bloque
                key={nino.id}
                titulo={nino.nombre}
                sinRelleno
                accion={
                  <span className="flex flex-wrap items-center gap-3">
                    <Link href={`/${slug}/ninos/${nino.id}`} className="text-sm text-acento underline">
                      Perfil
                    </Link>
                    {ensenoAqui && (
                      <PanelLateral
                        titulo="Nuevo informe"
                        descripcion={`${nino.nombre} · ${grupo.nombre}`}
                        variante="suave"
                        disparador={
                          <>
                            <Plus aria-hidden className="size-4" />
                            Nuevo informe
                          </>
                        }
                      >
                        <FormularioNuevoInforme
                          accion={crearInforme.bind(null, ctx, nino.id)}
                          hoy={hoy}
                          tituloSugerido={`Informe de desarrollo ${anio}`}
                        />
                      </PanelLateral>
                    )}
                  </span>
                }
              >
                {suyos.length === 0 ? (
                  <p className="p-5 text-sm text-texto-suave">Todavía sin informes.</p>
                ) : (
                  <ul className="divide-y divide-borde">
                    {suyos.map((informe) => (
                      <li key={informe.id}>
                        <Link
                          href={`/${slug}/informes/${informe.id}`}
                          className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3.5 transition-colors hover:bg-crema-50"
                        >
                          <span>
                            <span className="font-medium">{informe.titulo}</span>
                            {informe.version > 1 && (
                              <span className="text-texto-suave"> · versión {informe.version}</span>
                            )}
                            <span className="block text-sm text-texto-suave">
                              {formatearDia(informe.fecha, escuela.idioma, {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric',
                              })}
                              {informe.autor ? ` · ${informe.autor}` : ''}
                            </span>
                          </span>
                          <EstadoInforme estado={informe.estado} reemplazado={informe.reemplazado} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Bloque>
            )
          })}
        </div>
      )}
    </div>
  )
}

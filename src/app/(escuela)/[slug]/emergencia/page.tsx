import Link from 'next/link'
import { notFound } from 'next/navigation'
import { gruposConCiclo, idsDeMisGrupos } from '@/features/comunidad/queries/comunidad'
import { CHIP_DE_CLASE } from '@/features/cuidado/components/cuidado-de-familia'
import { NOMBRE_CLASE, paraLlamar, type PersonaDeEmergencia } from '@/features/cuidado/lib/cuidado'
import { emergenciaDeGrupo } from '@/features/cuidado/queries/cuidado'
import { formatearDia, hoyEnEscuela } from '@/features/ritmo/lib/fechas'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { cn } from '@/shared/lib/utils'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { Tarjeta } from '@/shared/ui/tarjeta'

function Persona({ persona }: { persona: PersonaDeEmergencia }) {
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-4">
      <span>
        {persona.nombre}
        {persona.relacion && <span className="text-texto-suave"> · {persona.relacion}</span>}
      </span>
      {persona.telefono ? (
        <a
          href={paraLlamar(persona.telefono)}
          className="inline-flex min-h-11 items-center font-medium text-acento underline"
        >
          {persona.telefono}
        </a>
      ) : (
        <span className="text-sm text-texto-suave">Sin teléfono</span>
      )}
    </li>
  )
}

/**
 * La vista de emergencia de un curso (RF-B08; 0024, PRP-010): que cuidado
 * necesita cada nino y a quien llamar, pensada para el telefono.
 *
 * Para el equipo vigente del grupo —tambien un reemplazo— y la
 * administracion. Lo decide emergencia_de_grupo, que registra cada consulta:
 * por eso se abre un curso a la vez, y con un solo curso abre directo.
 */
export default async function PaginaEmergencia({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ grupo?: string }>
}) {
  const { slug } = await params
  const busqueda = await searchParams
  const { escuela, esAdministracion } = await cargarEscuela(slug)

  const supabase = await crearClienteServidor()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const hoy = hoyEnEscuela(escuela.zona_horaria)
  const [todos, mios] = await Promise.all([
    gruposConCiclo(escuela.id),
    user ? idsDeMisGrupos(escuela.id, user.id, hoy) : Promise.resolve<string[]>([]),
  ])
  const grupos = esAdministracion ? todos : todos.filter((g) => mios.includes(g.id))
  // Esconder la pagina es cortesia: quien no es del equipo recibe una lista vacia.
  if (grupos.length === 0 && !esAdministracion) notFound()

  const grupo =
    grupos.find((g) => g.id === busqueda.grupo) ?? (grupos.length === 1 ? grupos[0] : null)
  // Lectura auditada: una fila por curso consultado.
  const ninos = grupo ? await emergenciaDeGrupo(grupo.id) : []

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-titulo text-3xl">Emergencia</h1>
        <p className="text-texto-suave">
          Qué cuidado necesita cada niño y a quién llamar. Cada consulta queda registrada.
        </p>
      </header>

      {grupos.length > 1 && (
        <nav aria-label="Cursos" className="flex flex-wrap gap-2">
          {grupos.map((g) => (
            <Link
              key={g.id}
              href={`/${slug}/emergencia?grupo=${g.id}`}
              aria-current={g.id === grupo?.id ? 'page' : undefined}
              className={cn(
                'inline-flex min-h-11 items-center rounded-full border px-4 text-sm',
                g.id === grupo?.id
                  ? 'border-primario bg-primario text-white'
                  : 'border-borde bg-superficie hover:bg-crema-50',
              )}
            >
              {g.nombre}
            </Link>
          ))}
        </nav>
      )}

      {!grupo ? (
        <Tarjeta>
          <p className="text-texto-suave">
            {grupos.length === 0
              ? 'La escuela todavía no tiene grupos.'
              : 'Elige un curso para ver su lista.'}
          </p>
        </Tarjeta>
      ) : ninos.length === 0 ? (
        <Tarjeta>
          <p className="text-texto-suave">{grupo.nombre} no tiene niños registrados.</p>
        </Tarjeta>
      ) : (
        <ul className="space-y-4">
          {ninos.map((nino) => {
            const llamar = [...nino.apoderados, ...nino.contactos.filter((c) => c.es_emergencia)]
            const retiran = nino.contactos.filter((c) => c.puede_retirar && !c.es_emergencia)
            return (
              <li key={nino.nino_id}>
                <Tarjeta className="space-y-4">
                  <h2 className="font-titulo text-xl">
                    <Link
                      href={`/${slug}/ninos/${nino.nino_id}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {nino.nombre} {nino.apellidos}
                    </Link>
                  </h2>

                  {nino.cuidado === null ? (
                    <p className="text-sm text-texto-suave">
                      Su familia no ha autorizado registrar datos de cuidado: pregúntale
                      directamente.
                    </p>
                  ) : nino.cuidado.length === 0 ? (
                    <p className="text-sm text-texto-suave">
                      {nino.confirmada_en
                        ? 'Sin alergias ni tratamientos: su familia lo confirmó.'
                        : 'Nada anotado, y su familia todavía no lo confirma.'}
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {nino.cuidado.map((antecedente, i) => (
                        <li key={i} className="space-y-1">
                          <p className="flex flex-wrap items-center gap-2">
                            <span
                              className={cn(
                                'rounded-full px-2.5 py-0.5 text-xs font-medium',
                                CHIP_DE_CLASE[antecedente.clase],
                              )}
                            >
                              {NOMBRE_CLASE[antecedente.clase]}
                            </span>
                            <span className="font-medium">{antecedente.descripcion}</span>
                            {antecedente.hasta && (
                              <span className="text-sm text-texto-suave">
                                hasta el {formatearDia(antecedente.hasta, escuela.idioma)}
                              </span>
                            )}
                          </p>
                          {antecedente.que_hacer && (
                            <p className="whitespace-pre-line">
                              <span className="text-texto-suave">Qué hacer: </span>
                              {antecedente.que_hacer}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="space-y-1 border-t border-borde pt-3">
                    <h3 className="text-sm text-texto-suave">A quién llamar</h3>
                    {llamar.length === 0 ? (
                      <p className="text-sm text-atencion">
                        Su familia no ha dejado a quién llamar. Avisa a la administración.
                      </p>
                    ) : (
                      <ul>
                        {llamar.map((persona, i) => (
                          <Persona key={i} persona={persona} />
                        ))}
                      </ul>
                    )}
                  </div>

                  {retiran.length > 0 && (
                    <div className="space-y-1 border-t border-borde pt-3">
                      <h3 className="text-sm text-texto-suave">También pueden retirar</h3>
                      <ul>
                        {retiran.map((persona, i) => (
                          <Persona key={i} persona={persona} />
                        ))}
                      </ul>
                    </div>
                  )}
                </Tarjeta>
              </li>
            )
          })}
        </ul>
      )}

      <p className="text-sm text-texto-suave">
        Los apoderados retiran siempre. Entre los contactos de emergencia, quien además
        puede retirar lo dice su familia en la ficha: si dudas, llama a un apoderado.
      </p>
    </div>
  )
}

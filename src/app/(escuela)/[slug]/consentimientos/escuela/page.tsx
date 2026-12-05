import { Plus } from 'lucide-react'
import { notFound } from 'next/navigation'
import { familiasDeEscuela } from '@/features/comunidad/queries/comunidad'
import {
  activarTipo,
  actualizarTipo,
  borrarTipo,
  crearTipo,
  guardarTexto,
  registrarEnPapel,
} from '@/features/privacidad/actions/consentimientos'
import {
  FormularioPapel,
  FormularioTexto,
  FormularioTipo,
} from '@/features/privacidad/components/formularios-consentimiento'
import {
  EFECTO_CUIDADO,
  EFECTO_LISTA_DEL_CURSO,
  esEfecto,
  estadoDe,
  NOMBRE_EFECTO,
  NOMBRE_ESTADO,
  ultimasRespuestas,
  type EstadoDeConsentimiento,
} from '@/features/privacidad/lib/consentimientos'
import {
  respuestasDeEscuela,
  tiposDeConsentimiento,
} from '@/features/privacidad/queries/consentimientos'
import { hoyEnEscuela } from '@/features/ritmo/lib/fechas'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { cn } from '@/shared/lib/utils'
import { BotonAccion } from '@/shared/ui/boton-accion'
import { PanelLateral } from '@/shared/ui/panel-lateral'
import { Tarjeta } from '@/shared/ui/tarjeta'

const ORDEN: EstadoDeConsentimiento[] = ['pendiente', 'por_renovar', 'no_acepta', 'acepta']

const COLOR: Record<EstadoDeConsentimiento, string> = {
  pendiente: 'text-ocre-700',
  por_renovar: 'text-ocre-700',
  no_acepta: 'text-primario-oscuro',
  acepta: 'text-salvia-700',
}

/**
 * Los consentimientos de la escuela: que se pide, con que texto, y como van
 * las familias (0021, PRP-008).
 *
 * El avance lo ven administracion, gestion y secretaria (app.ve_familias).
 * Tipos, textos y respuestas en papel son de administracion. Esconder los
 * controles es cortesia: lo decide la RLS.
 */
export default async function PaginaConsentimientosDeEscuela({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { escuela, esAdministracion, veFamilias } = await cargarEscuela(slug)
  if (!veFamilias) notFound()

  const ctx = { escuelaId: escuela.id, slug: escuela.slug }
  const hoy = hoyEnEscuela(escuela.zona_horaria)

  const [tipos, respuestas, familias] = await Promise.all([
    tiposDeConsentimiento(escuela.id),
    respuestasDeEscuela(escuela.id),
    familiasDeEscuela(escuela.id),
  ])
  const ultimas = ultimasRespuestas(respuestas)
  const respondidos = new Set(respuestas.map((r) => r.texto_id))
  const conRespuestas = new Set(respuestas.map((r) => r.tipo_id))
  const efectosEnUso = tipos.flatMap((t) => (t.activo && t.efecto ? [t.efecto] : []))
  const hayListaDelCurso = efectosEnUso.includes(EFECTO_LISTA_DEL_CURSO)
  const hayCuidado = efectosEnUso.includes(EFECTO_CUIDADO)

  // Los que se piden hoy primero; al final los que la escuela dejo de pedir.
  const ordenados = [...tipos].sort((a, b) => Number(b.activo) - Number(a.activo))

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-titulo text-3xl">Consentimientos</h1>
          <p className="text-texto-suave">
            Lo que la escuela pide a sus familias, y cómo van las respuestas.
          </p>
        </div>
        {esAdministracion && (
          <PanelLateral
            titulo="Nuevo consentimiento o compromiso"
            disparador={
              <>
                <Plus aria-hidden className="size-4" />
                Nuevo
              </>
            }
          >
            <FormularioTipo
              accion={crearTipo.bind(null, ctx)}
              efectosEnUso={efectosEnUso}
            />
          </PanelLateral>
        )}
      </header>

      {!hayListaDelCurso && (
        <Tarjeta className="border-l-4 border-l-ocre-500">
          <p className="font-medium">La lista del curso está apagada.</p>
          <p className="text-sm text-texto-suave">
            Las familias no ven a los compañeros de sus hijos. Para habilitarla, crea un
            consentimiento que “decide la lista del curso”: aparecerán solo las familias
            que lo acepten.
          </p>
        </Tarjeta>
      )}

      {!hayCuidado && (
        <Tarjeta className="border-l-4 border-l-ocre-500">
          <p className="font-medium">Los datos de cuidado están apagados.</p>
          <p className="text-sm text-texto-suave">
            Las familias no pueden anotar alergias ni tratamientos, y la vista de
            emergencia del curso muestra solo a quién llamar. Para habilitarlos, crea un
            consentimiento que “habilita los datos de cuidado”, con el texto que revisó
            el abogado de la escuela: son datos de salud de niños.
          </p>
        </Tarjeta>
      )}

      {tipos.length === 0 ? (
        <Tarjeta className="space-y-2">
          <p>Todavía no hay consentimientos.</p>
          <p className="text-sm text-texto-suave">
            {esAdministracion
              ? 'Crea el primero con el texto que aprobó la escuela. Las familias lo responden desde su teléfono.'
              : 'Los crea la administración.'}
          </p>
        </Tarjeta>
      ) : (
        <ul className="space-y-4">
          {ordenados.map((tipo) => {
            const porEstado = new Map<EstadoDeConsentimiento, typeof familias>(
              ORDEN.map((estado) => [estado, []]),
            )
            for (const familia of familias) {
              const estado = estadoDe(tipo, ultimas.get(`${familia.id}:${tipo.id}`))
              porEstado.get(estado)?.push(familia)
            }
            const textoRespondido = tipo.texto ? respondidos.has(tipo.texto.id) : false

            return (
              <li key={tipo.id}>
                <Tarjeta className={cn('space-y-4', !tipo.activo && 'opacity-75')}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-titulo text-xl">{tipo.nombre}</h2>
                        <span className="text-xs text-texto-suave">
                          {tipo.es_compromiso ? 'Compromiso' : 'Consentimiento'}
                          {tipo.texto ? ` · versión ${tipo.texto.version}` : ''}
                        </span>
                        {esEfecto(tipo.efecto) && (
                          <span className="rounded-full bg-salvia-100 px-2.5 py-0.5 text-xs text-salvia-700">
                            {NOMBRE_EFECTO[tipo.efecto]}
                          </span>
                        )}
                        {!tipo.activo && (
                          <span className="rounded-full bg-crema-200 px-2.5 py-0.5 text-xs text-primario-oscuro">
                            Ya no se pide
                          </span>
                        )}
                      </div>
                      {tipo.descripcion && (
                        <p className="text-sm text-texto-suave">{tipo.descripcion}</p>
                      )}
                    </div>

                    {esAdministracion && (
                      <div className="flex flex-wrap items-center gap-1">
                        <PanelLateral
                          titulo={textoRespondido ? 'Publicar una versión nueva' : 'El texto'}
                          descripcion={tipo.nombre}
                          variante="suave"
                          disparador="Texto"
                          etiquetaDisparador={`Texto de ${tipo.nombre}`}
                        >
                          <FormularioTexto
                            accion={guardarTexto.bind(
                              null,
                              ctx,
                              tipo.id,
                              tipo.texto && !textoRespondido ? tipo.texto.id : null,
                            )}
                            texto={tipo.texto?.texto ?? ''}
                            esVersionNueva={textoRespondido}
                          />
                        </PanelLateral>
                        <PanelLateral
                          titulo="Editar"
                          variante="fantasma"
                          disparador="Editar"
                          etiquetaDisparador={`Editar ${tipo.nombre}`}
                        >
                          <FormularioTipo
                            accion={actualizarTipo.bind(null, ctx, tipo.id)}
                            tipo={tipo}
                          />
                        </PanelLateral>
                        <BotonAccion
                          accion={activarTipo.bind(null, ctx, tipo.id, !tipo.activo)}
                          variante="fantasma"
                        >
                          {tipo.activo ? 'Dejar de pedir' : 'Volver a pedir'}
                        </BotonAccion>
                        {!conRespuestas.has(tipo.id) && (
                          <BotonAccion accion={borrarTipo.bind(null, ctx, tipo.id)} variante="fantasma">
                            Borrar
                          </BotonAccion>
                        )}
                      </div>
                    )}
                  </div>

                  {!tipo.texto ? (
                    <p className="text-sm text-atencion">
                      Todavía no tiene texto: las familias no lo ven hasta que lo tenga.
                    </p>
                  ) : (
                    <>
                      <details className="rounded-suave border border-borde bg-lienzo">
                        <summary className="min-h-11 cursor-pointer px-4 py-3 text-sm text-acento">
                          Leer el texto vigente
                        </summary>
                        <p className="border-t border-borde px-4 py-3 whitespace-pre-line">
                          {tipo.texto.texto}
                        </p>
                      </details>

                      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {ORDEN.map((estado) => (
                          <div key={estado} className="rounded-suave bg-lienzo px-3 py-2">
                            <dt className="text-xs text-texto-suave">{NOMBRE_ESTADO[estado]}</dt>
                            <dd className={cn('font-titulo text-2xl', COLOR[estado])}>
                              {porEstado.get(estado)?.length ?? 0}
                            </dd>
                          </div>
                        ))}
                      </dl>

                      {ORDEN.map((estado) => {
                        const lista = porEstado.get(estado) ?? []
                        if (lista.length === 0) return null
                        return (
                          <details key={estado} open={estado === 'pendiente'}>
                            <summary className="min-h-11 cursor-pointer py-2 text-sm text-acento">
                              {NOMBRE_ESTADO[estado]}: {lista.length}{' '}
                              {lista.length === 1 ? 'familia' : 'familias'}
                            </summary>
                            <ul className="divide-y divide-borde">
                              {lista.map((familia) => {
                                const ultima = ultimas.get(`${familia.id}:${tipo.id}`)
                                return (
                                  <li
                                    key={familia.id}
                                    className="flex flex-wrap items-center justify-between gap-3 py-2"
                                  >
                                    <span>
                                      {familia.nombre}
                                      {ultima?.medio === 'papel' && (
                                        <span className="text-sm text-texto-suave"> · en papel</span>
                                      )}
                                    </span>
                                    {esAdministracion && tipo.activo && (
                                      <PanelLateral
                                        titulo="Registrar una respuesta en papel"
                                        descripcion={`${familia.nombre} · ${tipo.nombre}`}
                                        variante="fantasma"
                                        disparador="En papel"
                                        etiquetaDisparador={`Registrar en papel la respuesta de ${familia.nombre}`}
                                      >
                                        <FormularioPapel
                                          accion={registrarEnPapel.bind(null, ctx, familia.id, tipo.id)}
                                          hoy={hoy}
                                          soloAcepta={tipo.es_compromiso && !ultima?.otorgado}
                                        />
                                      </PanelLateral>
                                    )}
                                  </li>
                                )
                              })}
                            </ul>
                          </details>
                        )
                      })}
                    </>
                  )}
                </Tarjeta>
              </li>
            )
          })}
        </ul>
      )}

      <p className="text-sm text-texto-suave">
        Una respuesta no se edita ni se borra: si una familia cambia de opinión, se
        agrega la respuesta nueva y la anterior queda en el registro.
      </p>
    </div>
  )
}

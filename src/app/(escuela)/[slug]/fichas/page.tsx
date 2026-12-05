import { Plus } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { borrarRonda, guardarRonda, recordarFichas } from '@/features/comunidad/actions/avance'
import { BotonRecordar } from '@/features/comunidad/components/boton-recordar'
import { FormularioRonda } from '@/features/comunidad/components/formulario-ronda'
import {
  cuidadoPendiente,
  estaAlDia,
  faltantes,
  textoDeRecordatorio,
  type AvanceDeFamilia,
  type RondaConRecordatorio,
} from '@/features/comunidad/lib/avance'
import {
  avanceDeFichas,
  recordatoriosDeRonda,
  rondaVigente,
  rondasDeEscuela,
} from '@/features/comunidad/queries/avance'
import { familiasDeEscuela, gruposConCiclo } from '@/features/comunidad/queries/comunidad'
import { correoConfigurado } from '@/features/correo/lib/configuracion'
import { formatearDia, hoyEnEscuela } from '@/features/ritmo/lib/fechas'
import { origen } from '@/features/tenencia/lib/origen'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { BotonAccion } from '@/shared/ui/boton-accion'
import { Bloque } from '@/shared/ui/bloque'
import { CopiarParaWhatsapp } from '@/shared/ui/copiar-para-whatsapp'
import { PanelLateral } from '@/shared/ui/panel-lateral'
import { Tarjeta } from '@/shared/ui/tarjeta'

// "Recordar ahora" despacha los correos despues de responder (after): necesita
// mas que el tiempo por defecto de una accion.
export const maxDuration = 60

/**
 * El avance de fichas, curso por curso (0025, PRP-011): que le falta a cada
 * familia para estar al dia. Lo ve quien ve familias; las rondas las abren
 * administracion y gestion.
 *
 * Aqui no hay nombres de ninos ni nada de salud: solo si la ficha, los
 * consentimientos y el cuidado estan confirmados.
 */
export default async function PaginaAvanceDeFichas({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { escuela, roles, esAdministracion, veFamilias } = await cargarEscuela(slug)

  // Esconder la pagina es cortesia, no seguridad: lo decide la base.
  if (!veFamilias) notFound()

  const puedeAbrir = esAdministracion || roles.includes('gestion')
  const ctx = { escuelaId: escuela.id, slug: escuela.slug }
  const hoy = hoyEnEscuela(escuela.zona_horaria)
  const dia = (fecha: string) => formatearDia(fecha, escuela.idioma, undefined, true)

  const [rondas, vigente, avance, familias, grupos, sitio] = await Promise.all([
    rondasDeEscuela(escuela.id),
    rondaVigente(escuela.id),
    avanceDeFichas(escuela.id),
    familiasDeEscuela(escuela.id),
    gruposConCiclo(escuela.id),
    origen(),
  ])

  const familiaPorId = new Map(familias.map((f) => [f.id, f]))
  // Solo las familias que la lista de Familias tambien muestra.
  const filas = avance
    .filter((a) => familiaPorId.has(a.familia_id))
    .sort((a, b) =>
      (familiaPorId.get(a.familia_id)?.nombre ?? '').localeCompare(
        familiaPorId.get(b.familia_id)?.nombre ?? '',
        escuela.idioma,
      ),
    )

  const alDia = filas.filter((a) => estaAlDia(a)).length
  const sinFicha = filas.filter((a) => !a.ficha_al_dia).length
  const sinConsentimientos = filas.filter((a) => a.consentimientos_por_responder > 0).length
  const hayCuidado = filas.some((a) => a.cuidado_aplica)
  const sinCuidado = filas.filter((a) => cuidadoPendiente(a) > 0).length

  const cursos = [
    ...grupos.map((grupo) => ({
      id: grupo.id as string | undefined,
      nombre: grupo.nombre,
      filas: filas.filter((a) => a.ninos.some((n) => n.grupo_id === grupo.id)),
    })),
    {
      id: undefined,
      nombre: 'Sin curso',
      filas: filas.filter((a) => a.ninos.every((n) => n.grupo_id === null)),
    },
  ].filter((curso) => curso.filas.length > 0)

  const otras = rondas.filter((r) => r.id !== vigente?.id)
  // La misma ronda, con lo que solo trae la tabla (cada cuanto recuerda).
  const rige = rondas.find((r) => r.id === vigente?.id) ?? null

  // La cola de correos la leen administracion y gestion.
  const hayCorreo = correoConfigurado()
  const recordatorios =
    puedeAbrir && rige ? await recordatoriosDeRonda(escuela.id, rige.id) : null
  const pendientesConCuenta = filas.filter(
    (a) => !estaAlDia(a) && (familiaPorId.get(a.familia_id)?.familia_miembros.length ?? 0) > 0,
  ).length

  const acciones = (ronda: RondaConRecordatorio) =>
    puedeAbrir && (
      <div className="flex flex-wrap items-center gap-1">
        <PanelLateral
          key={`editar-${ronda.id}`}
          titulo="Corregir la ronda"
          descripcion={ronda.nombre}
          variante="suave"
          disparador="Editar"
          etiquetaDisparador={`Editar ${ronda.nombre}`}
        >
          <FormularioRonda
            accion={guardarRonda.bind(null, ctx, ronda.id)}
            ronda={ronda}
            hoy={hoy}
          />
        </PanelLateral>
        <PanelLateral
          key={`borrar-${ronda.id}`}
          titulo="Borrar la ronda"
          descripcion={ronda.nombre}
          variante="fantasma"
          disparador="Borrar"
          etiquetaDisparador={`Borrar ${ronda.nombre}`}
        >
          <div className="space-y-4">
            <p>
              No se borra nada de lo que las familias confirmaron. Solo deja de pedirse
              que confirmen de nuevo: vuelven a contar las confirmaciones anteriores a
              esta ronda.
            </p>
            <BotonAccion accion={borrarRonda.bind(null, ctx, ronda.id)} variante="primario">
              Borrar la ronda
            </BotonAccion>
          </div>
        </PanelLateral>
      </div>
    )

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-titulo text-3xl">Avance de fichas</h1>
          <p className="text-texto-suave">
            Qué le falta a cada familia para estar al día, curso por curso.
          </p>
        </div>
        {puedeAbrir && (
          <PanelLateral
            titulo="Abrir una ronda de fichas"
            descripcion="Para pedir a las familias que revisen y confirmen sus datos."
            disparador={
              <>
                <Plus aria-hidden className="size-4" />
                Abrir una ronda
              </>
            }
          >
            <FormularioRonda accion={guardarRonda.bind(null, ctx, null)} hoy={hoy} />
          </PanelLateral>
        )}
      </header>

      <Tarjeta
        className={`space-y-3 border-l-4 ${vigente ? 'border-l-salvia-500' : 'border-l-ocre-500'}`}
      >
        {vigente ? (
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="font-titulo text-xl">{vigente.nombre}</p>
              <p className="text-sm text-texto-suave">
                Cuentan las confirmaciones hechas desde el {dia(vigente.desde)}.{' '}
                {vigente.plazo
                  ? `Plazo para las familias: ${dia(vigente.plazo)}.`
                  : 'Sin plazo para las familias.'}
              </p>
            </div>
            {rige && acciones(rige)}
          </div>
        ) : (
          <div className="space-y-1">
            <p className="font-medium">No hay una ronda abierta.</p>
            <p className="text-sm text-texto-suave">
              Cuenta cualquier confirmación, por antigua que sea. Al empezar el año, abre
              una ronda para pedir a las familias que revisen sus datos y los confirmen de
              nuevo.
            </p>
          </div>
        )}

        {rige && recordatorios && (
          <div className="space-y-3 border-t border-borde pt-3">
            <div className="space-y-1">
              <p className="font-medium">Recordatorios por correo</p>
              <p className="text-sm text-texto-suave">
                {rige.recordar_cada_dias
                  ? `La ronda recuerda sola cada ${rige.recordar_cada_dias} días, a cada persona con cuenta de una familia a la que le falte algo.`
                  : 'La ronda no recuerda sola: se puede activar al editarla.'}{' '}
                {recordatorios.enviados > 0 && recordatorios.ultimo
                  ? `Van ${recordatorios.enviados} ${recordatorios.enviados === 1 ? 'correo' : 'correos'} a ${recordatorios.personas} ${recordatorios.personas === 1 ? 'persona' : 'personas'}; el último, el ${formatearDia(recordatorios.ultimo.slice(0, 10), escuela.idioma)}.`
                  : 'Todavía no ha salido ninguno.'}
                {recordatorios.enCola > 0 && ` En cola: ${recordatorios.enCola}.`}
                {recordatorios.fallidos > 0 &&
                  ` No se pudieron entregar: ${recordatorios.fallidos}.`}
              </p>
            </div>
            {!hayCorreo ? (
              <p className="text-sm text-ocre-700">
                El correo del sistema todavía no está configurado: falta la cuenta desde la
                que la escuela enviará. Mientras tanto, el recordatorio va por WhatsApp,
                desde cada curso.
              </p>
            ) : pendientesConCuenta === 0 ? (
              <p className="text-sm text-texto-suave">
                No hay a quién escribir: ninguna familia con pendientes tiene a alguien con
                cuenta.
              </p>
            ) : (
              <div className="space-y-1">
                <BotonRecordar accion={recordarFichas.bind(null, ctx)} />
                <p className="text-xs text-texto-suave">
                  Dice qué pasos faltan y dónde hacerlos, sin nombres de niños. Nadie recibe
                  más de uno al día.
                </p>
              </div>
            )}
          </div>
        )}

        {otras.length > 0 && (
          <details>
            <summary className="min-h-11 cursor-pointer py-2 text-sm text-acento">
              Otras rondas: {otras.length}
            </summary>
            <ul className="divide-y divide-borde">
              {otras.map((ronda) => (
                <li
                  key={ronda.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-2"
                >
                  <span>
                    {ronda.nombre}
                    <span className="text-sm text-texto-suave">
                      {' · '}
                      {ronda.desde > hoy
                        ? `empieza el ${dia(ronda.desde)}`
                        : `desde el ${dia(ronda.desde)}`}
                    </span>
                  </span>
                  {acciones(ronda)}
                </li>
              ))}
            </ul>
          </details>
        )}
      </Tarjeta>

      {filas.length === 0 ? (
        <Tarjeta className="space-y-2">
          <p>Todavía no hay familias.</p>
          <p className="text-sm text-texto-suave">
            Cuando la administración las sume, aquí se verá cómo va cada una.
          </p>
        </Tarjeta>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Cifra etiqueta="Familias al día" valor={`${alDia} de ${filas.length}`} bien />
            <Cifra etiqueta="Sin confirmar la ficha" valor={sinFicha} />
            <Cifra etiqueta="Con consentimientos por responder" valor={sinConsentimientos} />
            {hayCuidado && <Cifra etiqueta="Sin confirmar el cuidado" valor={sinCuidado} />}
          </dl>

          <div className="space-y-6">
            {cursos.map((curso) => {
              const pendientes = curso.filas.filter((a) => !estaAlDia(a, curso.id))
              const listas = curso.filas.filter((a) => estaAlDia(a, curso.id))
              const porcentaje = Math.round((listas.length / curso.filas.length) * 100)

              return (
                <Bloque
                  key={curso.id ?? 'sin-curso'}
                  titulo={curso.nombre}
                  accion={
                    <span className="text-sm text-texto-suave">
                      {listas.length} de {curso.filas.length} al día
                    </span>
                  }
                  sinRelleno
                >
                  <div className="px-5 pt-4">
                    <div
                      role="progressbar"
                      aria-label={`Familias al día en ${curso.nombre}`}
                      aria-valuemin={0}
                      aria-valuemax={curso.filas.length}
                      aria-valuenow={listas.length}
                      className="h-2 overflow-hidden rounded-full bg-crema-200"
                    >
                      <div
                        className="h-full rounded-full bg-salvia-500"
                        style={{ width: `${porcentaje}%` }}
                      />
                    </div>
                  </div>

                  {pendientes.length === 0 ? (
                    <p className="px-5 py-4 text-salvia-700">Todas las familias están al día.</p>
                  ) : (
                    <ul className="divide-y divide-borde">
                      {pendientes.map((a) => (
                        <FilaPendiente
                          key={a.familia_id}
                          avance={a}
                          grupoId={curso.id}
                          nombre={familiaPorId.get(a.familia_id)?.nombre ?? ''}
                          sinCuenta={
                            (familiaPorId.get(a.familia_id)?.familia_miembros.length ?? 0) === 0
                          }
                          href={`/${slug}/familias/${a.familia_id}`}
                        />
                      ))}
                    </ul>
                  )}

                  {(listas.length > 0 || pendientes.length > 0) && (
                    <div className="space-y-1 border-t border-borde px-5 py-2">
                      {pendientes.length > 0 && listas.length > 0 && (
                        <details>
                          <summary className="min-h-11 cursor-pointer py-2 text-sm text-acento">
                            Al día: {listas.length} {listas.length === 1 ? 'familia' : 'familias'}
                          </summary>
                          <ul className="pb-2 text-sm text-texto-suave">
                            {listas.map((a) => (
                              <li key={a.familia_id}>{familiaPorId.get(a.familia_id)?.nombre}</li>
                            ))}
                          </ul>
                        </details>
                      )}
                      {pendientes.length > 0 && curso.id && (
                        <details>
                          <summary className="min-h-11 cursor-pointer py-2 text-sm text-acento">
                            Recordar por WhatsApp al grupo del curso
                          </summary>
                          <div className="space-y-2 pb-3">
                            <p className="text-sm text-texto-suave">
                              Un texto general, sin nombres: nadie queda señalado delante de
                              las demás familias.
                            </p>
                            <CopiarParaWhatsapp
                              texto={textoDeRecordatorio({
                                grupo: curso.nombre,
                                faltan: pendientes.length,
                                ronda: vigente?.nombre ?? null,
                                plazo: vigente?.plazo
                                  ? formatearDia(vigente.plazo, escuela.idioma)
                                  : null,
                                enlace: `${sitio}/${slug}`,
                              })}
                            />
                          </div>
                        </details>
                      )}
                    </div>
                  )}
                </Bloque>
              )
            })}
          </div>
        </>
      )}

      <p className="text-sm text-texto-suave">
        Una familia con hijos en dos cursos aparece en los dos. Las que entregan su ficha
        en papel se registran desde la ficha de cada familia.
      </p>
    </div>
  )
}

function Cifra({
  etiqueta,
  valor,
  bien = false,
}: {
  etiqueta: string
  valor: number | string
  bien?: boolean
}) {
  return (
    <div className="rounded-suave border border-borde bg-superficie px-4 py-3">
      <dt className="text-xs text-texto-suave">{etiqueta}</dt>
      <dd
        className={`font-titulo text-2xl ${bien || valor === 0 ? 'text-salvia-700' : 'text-ocre-700'}`}
      >
        {valor}
      </dd>
    </div>
  )
}

function FilaPendiente({
  avance,
  grupoId,
  nombre,
  sinCuenta,
  href,
}: {
  avance: AvanceDeFamilia
  grupoId: string | undefined
  nombre: string
  sinCuenta: boolean
  href: string
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-3.5">
      <Link href={href} className="font-medium underline-offset-4 hover:underline">
        {nombre}
      </Link>
      <span className="flex flex-wrap gap-1.5">
        {faltantes(avance, grupoId).map((falta) => (
          <span key={falta} className="rounded-full bg-ocre-100 px-2.5 py-0.5 text-xs text-ocre-700">
            {falta}
          </span>
        ))}
        {sinCuenta && (
          <span className="rounded-full bg-crema-200 px-2.5 py-0.5 text-xs text-primario-oscuro">
            Nadie con cuenta
          </span>
        )}
      </span>
    </li>
  )
}

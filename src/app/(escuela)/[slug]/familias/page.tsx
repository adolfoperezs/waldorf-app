import { Plus } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  actualizarNino,
  darDeBajaFamilia,
  egresarNino,
  invitarIntegrante,
  quitarDeFamilia,
  reactivarFamilia,
  reincorporarNino,
  renombrarFamilia,
  sumarFamilia,
  sumarNino,
} from '@/features/comunidad/actions/familias'
import { ChipCiclo } from '@/features/comunidad/components/chip-ciclo'
import { FormularioInvitarIntegrante } from '@/features/comunidad/components/formulario-invitar-integrante'
import { FormularioSumarFamilia } from '@/features/comunidad/components/formulario-sumar-familia'
import {
  FormularioEgreso,
  FormularioNino,
  FormularioNombreDeFamilia,
} from '@/features/comunidad/components/formularios-de-familia'
import {
  familiasDeBaja,
  familiasDeEscuela,
  gruposConCiclo,
  invitacionesDeFamilias,
  ninosDeEscuela,
  ninosEgresados,
} from '@/features/comunidad/queries/comunidad'
import { avanceDeFichas } from '@/features/comunidad/queries/avance'
import { formatearDia, formatearInstante, hoyEnEscuela } from '@/features/ritmo/lib/fechas'
import { revocarInvitacion } from '@/features/tenencia/actions/invitaciones'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { cn } from '@/shared/lib/utils'
import { BotonAccion } from '@/shared/ui/boton-accion'
import { PanelLateral } from '@/shared/ui/panel-lateral'
import { Tarjeta } from '@/shared/ui/tarjeta'

/**
 * Las familias de la escuela y sus ninos. Las escribe administracion
 * (docs/DOMAIN.md, H13); gestion y secretaria las consultan (app.ve_familias,
 * 0016). La lectura de ninos pasa por ninos_de_escuela, que queda en la
 * auditoria.
 *
 * Nada se borra desde aqui (0019): un nino egresa con una fecha y una familia
 * se da de baja. Los dos quedan al final de la pagina, desde donde vuelven.
 */
export default async function PaginaFamilias({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { escuela, esAdministracion, veFamilias } = await cargarEscuela(slug)

  // Esconder la pagina es cortesia, no seguridad: lo decide la RLS.
  if (!veFamilias) notFound()

  const ctx = { escuelaId: escuela.id, slug: escuela.slug, escuelaNombre: escuela.nombre }

  const [familias, fichas, ninos, grupos, invitaciones, egresados, deBaja] = await Promise.all([
    familiasDeEscuela(escuela.id),
    avanceDeFichas(escuela.id),
    ninosDeEscuela(escuela.id),
    gruposConCiclo(escuela.id),
    esAdministracion ? invitacionesDeFamilias(escuela.id) : [],
    esAdministracion ? ninosEgresados(escuela.id) : [],
    esAdministracion ? familiasDeBaja(escuela.id) : [],
  ])

  const grupoPorId = new Map(grupos.map((g) => [g.id, g]))
  // Segun la ronda vigente (0025): lo confirmado antes queda "por revisar".
  const fichaPorFamilia = new Map(fichas.map((f) => [f.familia_id, f]))
  const opcionesDeGrupo = grupos.map((g) => ({ id: g.id, nombre: g.nombre }))
  const hoy = hoyEnEscuela(escuela.zona_horaria)

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-titulo text-3xl">Familias</h1>
          <p className="text-texto-suave">
            La familia es la unidad: sus integrantes ven a los mismos niños.
          </p>
        </div>
        {esAdministracion && (
        <PanelLateral
          titulo="Sumar familia"
          descripcion="La familia, sus niños y un enlace de bienvenida para mandar por WhatsApp."
          disparador={
            <>
              <Plus aria-hidden className="size-4" />
              Sumar familia
            </>
          }
        >
          <FormularioSumarFamilia
            accion={sumarFamilia.bind(null, ctx)}
            grupos={opcionesDeGrupo}
          />
        </PanelLateral>
        )}
      </header>

      {familias.length === 0 ? (
        <Tarjeta className="space-y-2">
          <p>Todavía no hay familias.</p>
          {esAdministracion ? (
          <p className="text-sm text-texto-suave">
            Suma la primera: la escuela recibe un enlace para mandarle por WhatsApp,
            y la familia entra viendo ya el ritmo de sus hijos.
            {grupos.length === 0 &&
              ' Conviene crear antes los grupos, para asignar a cada niño el suyo.'}
          </p>
          ) : (
            <p className="text-sm text-texto-suave">Las suma la administración.</p>
          )}
        </Tarjeta>
      ) : (
        <ul className="space-y-4">
          {familias.map((familia) => {
            const hijos = ninos.filter((n) => n.familia_id === familia.id)
            const pendientes = invitaciones.filter((i) => i.familia_id === familia.id)
            const miembros = familia.familia_miembros ?? []
            const nombresHijos = hijos.map((h) => h.nombre_preferido ?? h.nombre)

            return (
              <li key={familia.id}>
                <Tarjeta className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <h2 className="font-titulo text-xl">{familia.nombre}</h2>
                      <Link
                        href={`/${slug}/familias/${familia.id}`}
                        className={cn(
                          'rounded-full px-2.5 py-0.5 text-xs font-medium underline-offset-2 hover:underline',
                          fichaPorFamilia.get(familia.id)?.ficha_al_dia
                            ? 'bg-salvia-100 text-salvia-700'
                            : 'bg-ocre-100 text-ocre-700',
                        )}
                      >
                        {fichaPorFamilia.get(familia.id)?.ficha_al_dia
                          ? 'Ficha confirmada'
                          : fichaPorFamilia.get(familia.id)?.ficha_confirmada_en
                            ? 'Ficha por revisar'
                            : 'Ficha por confirmar'}
                      </Link>
                    </div>
                    {esAdministracion && (
                      <div className="flex flex-wrap items-center gap-1">
                        <PanelLateral
                          titulo="Invitar a otro integrante"
                          descripcion={familia.nombre}
                          variante="suave"
                          disparador="Invitar a alguien más"
                        >
                          <FormularioInvitarIntegrante
                            accion={invitarIntegrante.bind(null, ctx, familia.id, nombresHijos)}
                          />
                        </PanelLateral>
                        <PanelLateral
                          titulo="Sumar un niño o niña"
                          descripcion={familia.nombre}
                          variante="fantasma"
                          disparador="Sumar niño"
                        >
                          <FormularioNino
                            accion={sumarNino.bind(null, ctx, familia.id)}
                            grupos={opcionesDeGrupo}
                            hoy={hoy}
                          />
                        </PanelLateral>
                        <PanelLateral
                          titulo="Renombrar la familia"
                          variante="fantasma"
                          disparador="Renombrar"
                        >
                          <FormularioNombreDeFamilia
                            accion={renombrarFamilia.bind(null, ctx, familia.id)}
                            nombre={familia.nombre}
                          />
                        </PanelLateral>
                        <PanelLateral
                          titulo="Dar de baja a la familia"
                          descripcion={familia.nombre}
                          variante="fantasma"
                          disparador="Dar de baja"
                        >
                          <div className="space-y-4">
                            <p className="text-sm text-texto-suave">
                              La familia deja la escuela: sus niños egresan hoy, sus
                              integrantes dejan de entrar y los enlaces pendientes se
                              revocan.
                            </p>
                            <p className="text-sm text-texto-suave">
                              No se borra nada. Queda en “Familias dadas de baja”, al
                              final de esta página, desde donde se puede reactivar.
                            </p>
                            <BotonAccion
                              accion={darDeBajaFamilia.bind(null, ctx, familia.id)}
                              variante="primario"
                            >
                              Dar de baja a la familia
                            </BotonAccion>
                          </div>
                        </PanelLateral>
                      </div>
                    )}
                  </div>

                  <ul className="space-y-2">
                    {hijos.map((hijo) => {
                      const grupo = hijo.grupo_id ? grupoPorId.get(hijo.grupo_id) : null
                      return (
                        <li key={hijo.id} className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/${slug}/ninos/${hijo.id}`}
                            className="underline-offset-4 hover:underline"
                          >
                            {hijo.nombre_preferido ?? hijo.nombre} {hijo.apellidos}
                          </Link>
                          {grupo ? (
                            <>
                              <span className="text-sm text-texto-suave">· {grupo.nombre}</span>
                              <ChipCiclo ciclo={grupo.ciclo} />
                            </>
                          ) : (
                            <span className="text-sm text-texto-suave">· sin grupo</span>
                          )}
                          {esAdministracion && (
                            <span className="ml-auto flex items-center gap-1">
                              <PanelLateral
                                titulo={`Editar a ${hijo.nombre_preferido ?? hijo.nombre}`}
                                descripcion="Corregir sus datos o cambiarlo de grupo."
                                variante="fantasma"
                                disparador="Editar"
                                etiquetaDisparador={`Editar a ${hijo.nombre} ${hijo.apellidos}`}
                              >
                                <FormularioNino
                                  accion={actualizarNino.bind(null, ctx, hijo.id)}
                                  grupos={opcionesDeGrupo}
                                  nino={hijo}
                                  hoy={hoy}
                                />
                              </PanelLateral>
                              <PanelLateral
                                titulo={`${hijo.nombre_preferido ?? hijo.nombre} deja la escuela`}
                                variante="fantasma"
                                disparador="Egreso"
                                etiquetaDisparador={`Registrar el egreso de ${hijo.nombre} ${hijo.apellidos}`}
                              >
                                <FormularioEgreso
                                  accion={egresarNino.bind(null, ctx, hijo.id)}
                                  hoy={hoy}
                                />
                              </PanelLateral>
                            </span>
                          )}
                        </li>
                      )
                    })}
                  </ul>

                  <div className="space-y-1 border-t border-borde pt-3 text-sm">
                    {miembros.length > 0 && !esAdministracion ? (
                      <p className="text-texto-suave">
                        Entran:{' '}
                        {miembros
                          .map((m) => m.perfiles?.nombre_completo ?? 'Sin nombre')
                          .join(', ')}
                      </p>
                    ) : miembros.length > 0 ? (
                      <ul className="space-y-1">
                        {miembros.map((m) => {
                          const nombre = m.perfiles?.nombre_completo ?? 'Sin nombre'
                          return (
                            <li
                              key={m.id}
                              className="flex flex-wrap items-center justify-between gap-3"
                            >
                              <span className="text-texto-suave">Entra: {nombre}</span>
                              <PanelLateral
                                titulo={`Quitar a ${nombre}`}
                                descripcion={familia.nombre}
                                variante="fantasma"
                                disparador="Quitar"
                                etiquetaDisparador={`Quitar a ${nombre} de ${familia.nombre}`}
                              >
                                <div className="space-y-4">
                                  <p className="text-sm text-texto-suave">
                                    Deja de ver a los niños de esta familia. Su cuenta
                                    no se borra, y si tiene otro papel en la escuela lo
                                    conserva. Para que vuelva, mándale un enlace nuevo.
                                  </p>
                                  <BotonAccion
                                    accion={quitarDeFamilia.bind(null, ctx, m.id)}
                                    variante="primario"
                                  >
                                    Quitar de la familia
                                  </BotonAccion>
                                </div>
                              </PanelLateral>
                            </li>
                          )
                        })}
                      </ul>
                    ) : (
                      <p className="text-texto-suave">Nadie de la familia ha entrado todavía.</p>
                    )}

                    {pendientes.map((inv) => {
                      const { caducada } = inv
                      return (
                        <div
                          key={inv.id}
                          className="flex flex-wrap items-center justify-between gap-3"
                        >
                          <p className="text-texto-suave">
                            Enlace {inv.email ? `para ${inv.email}` : 'sin correo'} ·{' '}
                            {caducada
                              ? 'caducó'
                              : `caduca el ${formatearInstante(inv.expira_en, escuela.zona_horaria, escuela.idioma, { day: 'numeric', month: 'long' })}`}
                          </p>
                          <BotonAccion
                            accion={revocarInvitacion.bind(null, ctx, inv.id)}
                            variante="fantasma"
                          >
                            Revocar
                          </BotonAccion>
                        </div>
                      )
                    })}
                  </div>
                </Tarjeta>
              </li>
            )
          })}
        </ul>
      )}

      {egresados.length > 0 && (
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="font-titulo text-2xl">Egresados</h2>
            <p className="text-sm text-texto-suave">
              Niños que dejaron la escuela. Sus datos se conservan el plazo que fija
              la política de privacidad.
            </p>
          </div>
          <Tarjeta>
            <ul className="divide-y divide-borde">
              {egresados.map((nino) => (
                <li
                  key={nino.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div>
                    <p>
                      {nino.nombre} {nino.apellidos}
                    </p>
                    <p className="text-sm text-texto-suave">
                      Familia {nino.familia_nombre} · egresó el{' '}
                      {formatearDia(nino.egreso, escuela.idioma, undefined, true)}
                    </p>
                  </div>
                  {nino.familia_activa ? (
                    <BotonAccion
                      accion={reincorporarNino.bind(null, ctx, nino.id)}
                      variante="fantasma"
                    >
                      Reincorporar
                    </BotonAccion>
                  ) : (
                    <p className="text-sm text-texto-suave">Su familia está dada de baja</p>
                  )}
                </li>
              ))}
            </ul>
          </Tarjeta>
        </section>
      )}

      {deBaja.length > 0 && (
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="font-titulo text-2xl">Familias dadas de baja</h2>
            <p className="text-sm text-texto-suave">
              Al reactivar una familia, sus integrantes vuelven a entrar. Los niños se
              reincorporan uno a uno desde “Egresados”.
            </p>
          </div>
          <Tarjeta>
            <ul className="divide-y divide-borde">
              {deBaja.map((familia) => (
                <li
                  key={familia.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <p>{familia.nombre}</p>
                  <BotonAccion
                    accion={reactivarFamilia.bind(null, ctx, familia.id)}
                    variante="fantasma"
                  >
                    Reactivar
                  </BotonAccion>
                </li>
              ))}
            </ul>
          </Tarjeta>
        </section>
      )}
    </div>
  )
}

import { Plus } from 'lucide-react'
import { notFound } from 'next/navigation'
import {
  crearInvitacion,
  darRol,
  quitarMiembro,
  revocarInvitacion,
} from '@/features/tenencia/actions/invitaciones'
import { FormularioDarRol } from '@/features/tenencia/components/formulario-dar-rol'
import { FormularioInvitacion } from '@/features/tenencia/components/formulario-invitacion'
import { NOMBRE_ROL } from '@/features/tenencia/lib/roles'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import {
  contactosDeEscuela,
  invitacionesPendientes,
  miembrosDeEscuela,
} from '@/features/tenencia/queries/miembros'
import { formatearInstante } from '@/features/ritmo/lib/fechas'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { clasesBoton } from '@/shared/ui/boton'
import { BotonAccion } from '@/shared/ui/boton-accion'
import { PanelLateral } from '@/shared/ui/panel-lateral'
import { Tarjeta } from '@/shared/ui/tarjeta'

export default async function PaginaMiembros({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { escuela, esMaster, veFamilias } = await cargarEscuela(slug)

  // Esconder la pagina es cortesia, no seguridad. Quienes gestionan la escuela
  // la consultan; los roles del equipo y las invitaciones los escribe solo el
  // administrador master (membresias_admin e invitaciones_admin, 0016).
  if (!veFamilias) notFound()

  const ctx = { escuelaId: escuela.id, slug: escuela.slug, escuelaNombre: escuela.nombre }

  const supabase = await crearClienteServidor()
  const [
    miembros,
    contactos,
    pendientes,
    {
      data: { user },
    },
  ] = await Promise.all([
    miembrosDeEscuela(escuela.id),
    contactosDeEscuela(escuela.id),
    esMaster ? invitacionesPendientes(escuela.id) : [],
    supabase.auth.getUser(),
  ])

  const masters = new Set(
    miembros.filter((m) => m.rol === 'admin_master').map((m) => m.perfil_id),
  ).size

  // Una persona puede tener varios roles: se agrupan por persona.
  const personas = new Map<
    string,
    { nombre: string; email: string | null; roles: { id: string; rol: keyof typeof NOMBRE_ROL }[] }
  >()
  for (const m of miembros) {
    const persona = personas.get(m.perfil_id) ?? {
      nombre: m.perfiles?.nombre_completo ?? 'Sin nombre',
      email: contactos.get(m.perfil_id)?.email ?? null,
      roles: [],
    }
    persona.roles.push({ id: m.id, rol: m.rol })
    personas.set(m.perfil_id, persona)
  }

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-titulo text-3xl">Miembros</h1>
          <p className="text-texto-suave">
            Quiénes forman parte de {escuela.nombre} y con qué rol. Para sumar una
            familia con sus niños, usa Familias.
            {!esMaster && ' Los roles del equipo los da el administrador máster.'}
          </p>
        </div>
        {esMaster && (
        <PanelLateral
          titulo="Invitar a alguien"
          descripcion="Se crea un enlace para mandar por WhatsApp. La persona lo abre, crea su cuenta y entra con el rol que elijas."
          disparador={
            <>
              <Plus aria-hidden className="size-4" />
              Invitar a alguien
            </>
          }
        >
          <FormularioInvitacion accion={crearInvitacion.bind(null, ctx)} />
        </PanelLateral>
        )}
      </header>

      {esMaster && masters < 2 && (
        <Tarjeta className="space-y-1 border-l-4 border-l-ocre-500">
          <p className="font-titulo text-lg text-primario-oscuro">
            Falta un segundo administrador máster
          </p>
          <p className="text-sm text-texto-suave">
            Hoy eres la única persona que puede dar roles, ver la auditoría y descargar el
            respaldo. Si pierdes el acceso, la escuela queda sin quien la administre. Dale
            el rol de administrador máster a otra persona de confianza, o invítala.
          </p>
        </Tarjeta>
      )}

      {esMaster && (
      <Tarjeta className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-titulo text-lg text-primario-oscuro">Respaldo de la escuela</p>
          <p className="text-sm text-texto-suave">
            Un archivo con todos los datos de la escuela. Son suyos y puede llevárselos
            cuando quiera. Cada descarga queda en la auditoría.
          </p>
        </div>
        <a href={`/${escuela.slug}/respaldo`} download className={clasesBoton('suave')}>
          Descargar respaldo
        </a>
      </Tarjeta>
      )}

      {pendientes.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-titulo text-xl">Invitaciones sin aceptar</h2>
          <ul className="space-y-3">
            {pendientes.map((inv) => {
              const { caducada } = inv
              return (
                <li key={inv.id}>
                  <Tarjeta className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-medium">{NOMBRE_ROL[inv.rol]}</p>
                      <p className="text-sm text-texto-suave">
                        {inv.email ?? 'Cualquiera con el enlace'}
                        {' · '}
                        {caducada
                          ? 'caducó'
                          : `caduca el ${formatearInstante(inv.expira_en, escuela.zona_horaria, escuela.idioma, { day: 'numeric', month: 'long' })}`}
                      </p>
                    </div>
                    <BotonAccion
                      accion={revocarInvitacion.bind(null, ctx, inv.id)}
                      variante="fantasma"
                    >
                      Revocar
                    </BotonAccion>
                  </Tarjeta>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="font-titulo text-xl">
          {personas.size} {personas.size === 1 ? 'persona' : 'personas'}
        </h2>
        <ul className="space-y-3">
          {[...personas.entries()].map(([perfilId, persona]) => (
            <li key={perfilId}>
              <Tarjeta className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">
                      {persona.nombre}
                      {perfilId === user?.id ? ' (tú)' : ''}
                    </p>
                    {persona.email && (
                      <p className="text-sm text-texto-suave">{persona.email}</p>
                    )}
                  </div>
                  {esMaster && (
                    <PanelLateral
                      titulo="Dar otro rol"
                      descripcion={persona.nombre}
                      variante="fantasma"
                      disparador="Dar otro rol"
                    >
                      <FormularioDarRol
                        accion={darRol.bind(null, ctx, perfilId)}
                        yaTiene={persona.roles.map((r) => r.rol)}
                      />
                    </PanelLateral>
                  )}
                </div>
                <ul className="space-y-2">
                  {persona.roles.map((r) => (
                    <li
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-3"
                    >
                      <span className="text-sm">{NOMBRE_ROL[r.rol]}</span>
                      {esMaster && perfilId !== user?.id && (
                        <BotonAccion accion={quitarMiembro.bind(null, ctx, r.id)}>
                          Quitar
                        </BotonAccion>
                      )}
                    </li>
                  ))}
                </ul>
              </Tarjeta>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

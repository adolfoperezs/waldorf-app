import {
  agregarAdminDePlataforma,
  asignarRol,
  quitarAdminDePlataforma,
  quitarRol,
  reactivarCuenta,
  suspenderCuenta,
} from '@/features/plataforma/actions/plataforma'
import {
  FormularioAsignarRol,
  FormularioSuspender,
  ListaFiltrable,
} from '@/features/plataforma/components/formularios'
import {
  escuelasDePlataforma,
  personasDePlataforma,
} from '@/features/plataforma/queries/plataforma'
import { NOMBRE_ROL } from '@/features/tenencia/lib/roles'
import { cn } from '@/shared/lib/utils'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { BotonAccion } from '@/shared/ui/boton-accion'
import { PanelLateral } from '@/shared/ui/panel-lateral'
import { Tarjeta } from '@/shared/ui/tarjeta'

const fecha = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat('es', { dateStyle: 'medium' }).format(new Date(iso)) : null

/**
 * Todas las personas de la plataforma, con sus roles en cada escuela.
 *
 * Lleva correos: la consulta queda en la bitacora (plataforma_personas), y
 * por eso vive solo en esta pagina. El buscador filtra en el navegador.
 */
export default async function PaginaPersonasDePlataforma() {
  const supabase = await crearClienteServidor()
  const [
    personas,
    escuelas,
    {
      data: { user },
    },
  ] = await Promise.all([personasDePlataforma(), escuelasDePlataforma(), supabase.auth.getUser()])

  const opcionesEscuela = escuelas.map((e) => ({ id: e.id, nombre: e.nombre }))
  const suspendidas = personas.filter((p) => p.suspendida).length

  const elementos = personas.map((p) => {
    const soyYo = p.perfil_id === user?.id
    const vigentes = p.membresias.filter((m) => m.activa)

    return {
      id: p.perfil_id,
      texto: `${p.nombre} ${p.email ?? ''} ${p.membresias.map((m) => m.escuela).join(' ')}`,
      nodo: (
        <Tarjeta className={cn('space-y-4', p.suspendida && 'border-l-4 border-l-arcilla-500')}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-titulo text-lg">
                  {p.nombre}
                  {soyYo ? ' (tú)' : ''}
                </h2>
                {p.es_admin && (
                  <span className="rounded-full bg-ocre-100 px-2.5 py-0.5 text-xs font-medium text-ocre-700">
                    Administra la plataforma
                  </span>
                )}
                {p.suspendida && (
                  <span className="rounded-full bg-arcilla-100 px-2.5 py-0.5 text-xs font-medium text-arcilla-700">
                    Suspendida
                  </span>
                )}
              </div>
              <p className="text-sm text-texto-suave">
                {p.email ?? 'Sin correo'} · cuenta del {fecha(p.creada)}
                {p.ultimo_ingreso ? ` · último ingreso ${fecha(p.ultimo_ingreso)}` : ' · nunca ha entrado'}
              </p>
              {p.suspendida && p.motivo && (
                <p className="text-sm text-texto-suave">Motivo: {p.motivo}</p>
              )}
            </div>
          </div>

          {vigentes.length === 0 ? (
            <p className="text-sm text-texto-suave">Sin roles vigentes en ninguna escuela.</p>
          ) : (
            <ul className="divide-y divide-borde rounded-suave border border-borde">
              {vigentes.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5">
                  <span className="text-sm">
                    <span className="font-medium">{NOMBRE_ROL[m.rol]}</span>
                    <span className="text-texto-suave"> en {m.escuela}</span>
                  </span>
                  <BotonAccion accion={quitarRol.bind(null, m.id)} variante="fantasma">
                    Quitar
                  </BotonAccion>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap gap-2 border-t border-borde pt-4">
            <PanelLateral
              titulo="Asignar un rol"
              descripcion={p.nombre}
              variante="suave"
              disparador="Asignar rol"
            >
              <FormularioAsignarRol
                accion={asignarRol.bind(null, p.perfil_id)}
                escuelas={opcionesEscuela}
              />
            </PanelLateral>

            {!soyYo &&
              (p.suspendida ? (
                <BotonAccion accion={reactivarCuenta.bind(null, p.perfil_id)} variante="suave">
                  Reactivar la cuenta
                </BotonAccion>
              ) : (
                <PanelLateral
                  titulo="Suspender la cuenta"
                  descripcion={p.nombre}
                  variante="fantasma"
                  disparador="Suspender"
                >
                  <FormularioSuspender accion={suspenderCuenta.bind(null, p.perfil_id)} />
                </PanelLateral>
              ))}

            {!soyYo &&
              (p.es_admin ? (
                <BotonAccion
                  accion={quitarAdminDePlataforma.bind(null, p.perfil_id)}
                  variante="fantasma"
                >
                  Quitar de la plataforma
                </BotonAccion>
              ) : (
                <BotonAccion
                  accion={agregarAdminDePlataforma.bind(null, p.perfil_id)}
                  variante="fantasma"
                >
                  Hacer administrador de plataforma
                </BotonAccion>
              ))}
          </div>
        </Tarjeta>
      ),
    }
  })

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="font-titulo text-3xl">Personas</h1>
        <p className="text-texto-suave">
          {personas.length} {personas.length === 1 ? 'cuenta' : 'cuentas'}
          {suspendidas > 0 ? `, ${suspendidas} suspendidas` : ''}. Cada vez que se abre esta
          lista queda registrado en la bitácora.
        </p>
      </header>

      <ListaFiltrable elementos={elementos} etiqueta="Buscar por nombre, correo o escuela" />
    </div>
  )
}

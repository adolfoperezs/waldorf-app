import 'server-only'
import { notFound, redirect } from 'next/navigation'
import { cache } from 'react'
import { esRutaDeDemo } from '@/features/demostracion/queries/vistas'
import { escuelaPorSlug, misRoles, type Escuela, type Rol } from './escuela'

/**
 * Resuelve la escuela de la ruta y los roles de quien mira.
 *
 * Un 404 y no un 403 cuando no hay acceso: la RLS devuelve cero filas tanto si
 * la escuela no existe como si existe y no eres miembro, y desde fuera esas
 * dos cosas deben ser indistinguibles.
 *
 * Las capacidades son solo para decidir QUE MOSTRAR. Quien autoriza de verdad
 * es la politica de Postgres: esconder un boton no protege nada. Cada una
 * replica una funcion de la base (0016), y si esa cambia, cambia esta:
 *
 *   esMaster          app.es_master
 *   esAdministracion  app.tiene_rol(escuela, '{administracion}')
 *   esGestor          app.es_gestor
 *   veFamilias        app.ve_familias
 *
 * El administrador master vale donde se pide administracion, gestion o
 * secretaria, y nunca donde se pide un rol pedagogico: gestiona todo y no lee
 * los informes de desarrollo.
 */
export type ContextoDeEscuela = {
  escuela: Escuela
  roles: Rol[]
  /** Roles del equipo, invitaciones de cualquier rol, auditoria y respaldo. */
  esMaster: boolean
  /** Familias y ninos (escribe), acuerdos y aportes, invitar familias. */
  esAdministracion: boolean
  /** Configura el anio, los grupos, las comisiones y las campanas. */
  esGestor: boolean
  /** Lee familias, ninos, contactos y miembros. */
  veFamilias: boolean
}

const tiene = (roles: Rol[], ...buscados: Rol[]) => roles.some((rol) => buscados.includes(rol))

/**
 * Con `cache`: el marco y la pagina la llaman en la misma peticion y se
 * resuelve una sola vez. No guarda nada entre peticiones.
 */
export const cargarEscuela = cache(async (slug: string): Promise<ContextoDeEscuela> => {
  const escuela = await escuelaPorSlug(slug)
  if (!escuela) {
    // La escuela de demostracion es publica: quien abre su enlace con la
    // sesion de otra cuenta no encuentra un 404, sino la entrada a la demo.
    // Solo se consulta en este camino, que ya terminaba en "no existe".
    if (await esRutaDeDemo(`/${slug}`)) redirect('/demostracion')
    notFound()
  }

  const roles = await misRoles(escuela.id)
  const esMaster = tiene(roles, 'admin_master')

  return {
    escuela,
    roles,
    esMaster,
    esAdministracion: esMaster || tiene(roles, 'administracion'),
    esGestor: esMaster || tiene(roles, 'administracion', 'gestion', 'colegio_maestros'),
    veFamilias: esMaster || tiene(roles, 'administracion', 'gestion', 'secretaria'),
  }
})

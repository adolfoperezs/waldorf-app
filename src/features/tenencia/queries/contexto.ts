import 'server-only'
import { notFound, redirect } from 'next/navigation'
import { esRutaDeDemo } from '@/features/demostracion/queries/vistas'
import { escuelaPorSlug, misRoles, type Escuela, type Rol } from './escuela'

/**
 * Resuelve la escuela de la ruta y los roles de quien mira.
 *
 * Un 404 y no un 403 cuando no hay acceso: la RLS devuelve cero filas tanto si
 * la escuela no existe como si existe y no eres miembro, y desde fuera esas
 * dos cosas deben ser indistinguibles.
 *
 * `esGestor` es solo para decidir QUE MOSTRAR. Quien autoriza de verdad es la
 * politica de Postgres: esconder un boton no protege nada.
 */
export type ContextoDeEscuela = {
  escuela: Escuela
  roles: Rol[]
  esGestor: boolean
  /** Solo administracion invita y gestiona miembros (membresias_admin). */
  esAdministracion: boolean
}

export async function cargarEscuela(slug: string): Promise<ContextoDeEscuela> {
  const escuela = await escuelaPorSlug(slug)
  if (!escuela) {
    // La escuela de demostracion es publica: quien abre su enlace con la
    // sesion de otra cuenta no encuentra un 404, sino la entrada a la demo.
    // Solo se consulta en este camino, que ya terminaba en "no existe".
    if (await esRutaDeDemo(`/${slug}`)) redirect('/demostracion')
    notFound()
  }

  const roles = await misRoles(escuela.id)
  const esGestor = roles.some(
    (rol) => rol === 'administracion' || rol === 'colegio_maestros',
  )

  const esAdministracion = roles.includes('administracion')

  return { escuela, roles, esGestor, esAdministracion }
}

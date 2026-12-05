import 'server-only'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'

/**
 * Nombre, correo y telefono de quien consulta.
 *
 * Por funcion y no por la tabla: desde 0008 el correo y el telefono de
 * `perfiles` no se leen por la API, ni siquiera los propios.
 */
export async function miPerfil() {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('mi_perfil')
  return data?.[0] ?? null
}

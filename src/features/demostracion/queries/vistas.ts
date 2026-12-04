import 'server-only'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'

/**
 * Las vistas de la escuela de demostracion: con que ojos se puede mirar.
 *
 * Salen de vistas_de_demo (0014), la unica lectura del sistema abierta a
 * quien no tiene sesion. Donde no hay demostracion cargada devuelve vacio,
 * y la interfaz simplemente no la ofrece.
 */
export type VistaDeDemo = {
  escuela_slug: string
  escuela_nombre: string
  papel: string
  etiqueta: string
  descripcion: string
}

export async function vistasDeDemo(): Promise<VistaDeDemo[]> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('vistas_de_demo')
  return data ?? []
}

/** ¿Esta ruta apunta a una escuela de demostracion? Para mandar a su entrada. */
export async function esRutaDeDemo(ruta: string | undefined): Promise<boolean> {
  const slug = ruta?.split('/')[1]
  if (!slug) return false
  const vistas = await vistasDeDemo()
  return vistas.some((vista) => vista.escuela_slug === slug)
}

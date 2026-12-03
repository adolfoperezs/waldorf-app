import 'server-only'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'

/**
 * Informes de desarrollo (0013). Nivel SENSIBLE: la tabla no se lee por la
 * API. Todo pasa por funciones que comprueban quien pregunta y dejan la
 * lectura en la auditoria, sin copiar el texto del informe.
 *
 * Por eso ninguna de estas consultas se llama desde el marco ni desde la
 * portada: solo desde la pagina que muestra lo que trae.
 */

/** Los ninos del grupo, para su maestra. Vacio si no es maestra de ese grupo. */
export async function ninosDeMiGrupo(grupoId: string) {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('ninos_de_mi_grupo', { p_grupo: grupoId })
  return data ?? []
}

/** Los informes de los ninos del grupo, sin el texto. Maestros del grupo y colegio. */
export async function informesDeGrupo(grupoId: string) {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('informes_de_grupo', { p_grupo: grupoId })
  return data ?? []
}

/** Un informe completo, o null si no existe o no se puede leer. */
export async function leerInforme(informeId: string) {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('leer_informe', { p_informe: informeId })
  return data?.[0] ?? null
}

/** La linea de tiempo de la familia: informes compartidos de sus hijos, sin el texto. */
export async function informesDeMisHijos(escuelaId: string) {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('informes_de_mis_hijos', { p_escuela: escuelaId })
  return data ?? []
}
